import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { and, desc, eq, gt, gte, isNull, sql } from 'drizzle-orm';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { DB, type Db } from '../db/db.module';
import { consents, phoneOtps, users, type ConsentKind } from '../db/schema';
import { SmsService } from '../sms/sms.service';
import { normalizePhone } from './phone';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_RESEND_MS = 60 * 1000;
export const OTP_MAX_PER_HOUR = 5;
export const OTP_MAX_ATTEMPTS = 5;

const CONSENT_KINDS: ConsentKind[] = ['TERMS', 'PERSONAL_DATA'];

export interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly sms: SmsService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashCode(phone: string, code: string): string {
    const secret = this.config.getOrThrow<string>('JWT_SECRET');
    return createHmac('sha256', secret).update(`${phone}:${code}`).digest('hex');
  }

  private phoneOrThrow(raw: string): string {
    const phone = normalizePhone(raw);
    if (!phone) throw new BadRequestException({ code: 'INVALID_PHONE' });
    return phone;
  }

  currentVersions(): Record<ConsentKind, string> {
    return {
      TERMS: this.config.getOrThrow<string>('TERMS_VERSION'),
      PERSONAL_DATA: this.config.getOrThrow<string>('PRIVACY_VERSION'),
    };
  }

  async requestOtp(
    rawPhone: string,
  ): Promise<{ expiresInSec: number; demoCode?: string }> {
    const phone = this.phoneOrThrow(rawPhone);
    const now = Date.now();

    const recent = await this.db
      .select({ createdAt: phoneOtps.createdAt })
      .from(phoneOtps)
      .where(
        and(
          eq(phoneOtps.phone, phone),
          gte(phoneOtps.createdAt, new Date(now - 60 * 60 * 1000)),
        ),
      )
      .orderBy(desc(phoneOtps.createdAt));

    if (recent[0] && now - recent[0].createdAt.getTime() < OTP_RESEND_MS) {
      throw new HttpException({ code: 'OTP_TOO_SOON' }, HttpStatus.TOO_MANY_REQUESTS);
    }
    if (recent.length >= OTP_MAX_PER_HOUR) {
      throw new HttpException({ code: 'OTP_LIMIT' }, HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.db.insert(phoneOtps).values({
      phone,
      codeHash: this.hashCode(phone, code),
      expiresAt: new Date(now + OTP_TTL_MS),
    });
    await this.sms.send(phone, `webmegamoll: ваш код ${code}`);
    // ДЕМО-РЕЖИМ: код повертається у відповіді, щоб показати його на сторінці входу.
    // Лише для демонстрації! У продакшні DEMO_SHOW_OTP має бути вимкнено.
    if (this.config.get<string>('DEMO_SHOW_OTP') === 'true') {
      return { expiresInSec: OTP_TTL_MS / 1000, demoCode: code };
    }
    return { expiresInSec: OTP_TTL_MS / 1000 };
  }

  async verifyOtp(
    input: {
      phone: string;
      code: string;
      acceptTerms?: boolean;
      acceptPersonalData?: boolean;
    },
    meta: RequestMeta,
  ): Promise<{ accessToken: string; isNewUser: boolean }> {
    const phone = this.phoneOrThrow(input.phone);

    const [otp] = await this.db
      .select()
      .from(phoneOtps)
      .where(
        and(
          eq(phoneOtps.phone, phone),
          isNull(phoneOtps.consumedAt),
          gt(phoneOtps.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(phoneOtps.createdAt))
      .limit(1);
    if (!otp) throw new BadRequestException({ code: 'CODE_EXPIRED' });
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      throw new BadRequestException({ code: 'TOO_MANY_ATTEMPTS' });
    }

    const expected = Buffer.from(otp.codeHash, 'hex');
    const actual = Buffer.from(this.hashCode(phone, input.code), 'hex');
    if (!timingSafeEqual(expected, actual)) {
      await this.db
        .update(phoneOtps)
        .set({ attempts: sql`${phoneOtps.attempts} + 1` })
        .where(eq(phoneOtps.id, otp.id));
      throw new BadRequestException({ code: 'INVALID_CODE' });
    }

    const [existing] = await this.db
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);
    if (existing?.status === 'BLOCKED') {
      throw new ForbiddenException({ code: 'USER_BLOCKED' });
    }

    // Яких згод поточної версії бракує цьому користувачу
    const versions = this.currentVersions();
    const active = existing
      ? await this.db
          .select({ kind: consents.kind, version: consents.version })
          .from(consents)
          .where(and(eq(consents.userId, existing.id), isNull(consents.revokedAt)))
      : [];
    const missing = CONSENT_KINDS.filter(
      (kind) => !active.some((c) => c.kind === kind && c.version === versions[kind]),
    );
    const accepted: Record<ConsentKind, boolean> = {
      TERMS: input.acceptTerms === true,
      PERSONAL_DATA: input.acceptPersonalData === true,
    };
    const notAccepted = missing.filter((kind) => !accepted[kind]);
    if (notAccepted.length > 0) {
      // Код правильний, але не витрачається: фронтенд покаже чекбокси і надішле його ще раз
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        required: notAccepted,
        versions,
      });
    }

    const user = await this.db.transaction(async (tx) => {
      await tx
        .update(phoneOtps)
        .set({ consumedAt: new Date() })
        .where(eq(phoneOtps.id, otp.id));
      const u =
        existing ??
        (
          await tx
            .insert(users)
            .values({ phone, phoneVerifiedAt: new Date() })
            .returning()
        )[0];
      if (missing.length > 0) {
        await tx.insert(consents).values(
          missing.map((kind) => ({
            userId: u.id,
            kind,
            version: versions[kind],
            ip: meta.ip,
            userAgent: meta.userAgent?.slice(0, 500),
          })),
        );
      }
      return u;
    });

    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { accessToken, isNewUser: !existing };
  }
}
