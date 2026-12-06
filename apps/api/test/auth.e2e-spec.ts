import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { SmsService } from '../src/sms/sms.service';

/** Підміняє SMS: запам'ятовує останній код для кожного номера */
class FakeSms {
  codes = new Map<string, string>();
  send(phone: string, text: string) {
    const code = /(\d{6})/.exec(text)?.[1];
    if (code) this.codes.set(phone, code);
    return Promise.resolve();
  }
}

describe('Реєстрація по телефону (e2e)', () => {
  let app: INestApplication<App>;
  const sms = new FakeSms();
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const PHONE = '+37369123456';

  beforeAll(async () => {
    await pool.query('TRUNCATE consents, phone_otps, users CASCADE');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SmsService)
      .useValue(sms)
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
  });

  const http = () => request(app.getHttpServer());

  it('відхиляє некоректний номер', async () => {
    const res = await http().post('/api/auth/otp/request').send({ phone: '+3731' });
    expect(res.status).toBe(400);
  });

  it('надсилає код і не дає надіслати повторно раніше ніж за хвилину', async () => {
    const res = await http().post('/api/auth/otp/request').send({ phone: '+373 69 123 456' }); // пробіли допускаються
    expect(res.status).toBe(200);
    expect(sms.codes.get(PHONE)).toMatch(/^\d{6}$/);

    const again = await http().post('/api/auth/otp/request').send({ phone: PHONE });
    expect(again.status).toBe(429);
    expect(again.body.code).toBe('OTP_TOO_SOON');
  });

  it('неправильний код → INVALID_CODE', async () => {
    const res = await http()
      .post('/api/auth/otp/verify')
      .send({ phone: PHONE, code: '000000' === sms.codes.get(PHONE) ? '111111' : '000000' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_CODE');
  });

  it('новий користувач без згод → CONSENT_REQUIRED, код не витрачається', async () => {
    const res = await http()
      .post('/api/auth/otp/verify')
      .send({ phone: PHONE, code: sms.codes.get(PHONE), acceptTerms: true });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('CONSENT_REQUIRED');
    expect(res.body.required).toEqual(['PERSONAL_DATA']);
  });

  let token = '';

  it('з обома згодами → створює користувача і повертає JWT', async () => {
    const res = await http()
      .post('/api/auth/otp/verify')
      .set('User-Agent', 'jest')
      .send({
        phone: PHONE,
        code: sms.codes.get(PHONE),
        acceptTerms: true,
        acceptPersonalData: true,
      });
    expect(res.status).toBe(200);
    expect(res.body.isNewUser).toBe(true);
    token = res.body.accessToken;
    expect(token).toBeTruthy();
  });

  it('використаний код повторно не працює', async () => {
    const res = await http()
      .post('/api/auth/otp/verify')
      .send({ phone: PHONE, code: sms.codes.get(PHONE) });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('CODE_EXPIRED');
  });

  it('/me повертає профіль із двома згодами, без токена — 401', async () => {
    expect((await http().get('/api/me')).status).toBe(401);
    const res = await http().get('/api/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.phone).toBe(PHONE);
    expect(res.body.consents.map((c: { kind: string }) => c.kind).sort()).toEqual([
      'PERSONAL_DATA',
      'TERMS',
    ]);
  });

  it('PATCH /me оновлює імʼя', async () => {
    const res = await http()
      .patch('/api/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Іван' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Іван');
  });

  it('повторний вхід: згоди вже є, чекбокси не потрібні', async () => {
    await pool.query('UPDATE phone_otps SET created_at = now() - interval \'2 minutes\'');
    await http().post('/api/auth/otp/request').send({ phone: PHONE }).expect(200);
    const res = await http()
      .post('/api/auth/otp/verify')
      .send({ phone: PHONE, code: sms.codes.get(PHONE) });
    expect(res.status).toBe(200);
    expect(res.body.isNewUser).toBe(false);
  });

  it('після 5 неправильних спроб код блокується', async () => {
    await pool.query('UPDATE phone_otps SET created_at = now() - interval \'2 minutes\'');
    await http().post('/api/auth/otp/request').send({ phone: PHONE }).expect(200);
    const wrong = sms.codes.get(PHONE) === '999999' ? '888888' : '999999';
    for (let i = 0; i < 5; i++) {
      await http().post('/api/auth/otp/verify').send({ phone: PHONE, code: wrong });
    }
    const res = await http()
      .post('/api/auth/otp/verify')
      .send({ phone: PHONE, code: sms.codes.get(PHONE) });
    expect(res.body.code).toBe('TOO_MANY_ATTEMPTS');
  });
});
