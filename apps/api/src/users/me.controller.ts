import {
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';
import { and, eq, isNull } from 'drizzle-orm';
import { JwtGuard, type AuthedRequest } from '../auth/jwt.guard';
import { DB, type Db } from '../db/db.module';
import { consents, users } from '../db/schema';

class UpdateMeDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @Length(2, 5)
  locale?: string;
}

@Controller('me')
@UseGuards(JwtGuard)
export class MeController {
  constructor(@Inject(DB) private readonly db: Db) {}

  private async load(userId: string) {
    const [user] = await this.db
      .select({
        id: users.id,
        phone: users.phone,
        name: users.name,
        email: users.email,
        role: users.role,
        accountType: users.accountType,
        locale: users.locale,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new NotFoundException();
    const userConsents = await this.db
      .select({
        kind: consents.kind,
        version: consents.version,
        acceptedAt: consents.acceptedAt,
      })
      .from(consents)
      .where(and(eq(consents.userId, userId), isNull(consents.revokedAt)));
    return { ...user, consents: userConsents };
  }

  @Get()
  me(@Req() req: AuthedRequest) {
    return this.load(req.user.sub);
  }

  @Patch()
  async update(@Req() req: AuthedRequest, @Body() dto: UpdateMeDto) {
    if (Object.keys(dto).length > 0) {
      await this.db.update(users).set(dto).where(eq(users.id, req.user.sub));
    }
    return this.load(req.user.sub);
  }
}
