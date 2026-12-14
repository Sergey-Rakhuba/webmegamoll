'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ApiError, tokenStore } from '@/lib/api';

const ERRORS: Record<string, string> = {
  INVALID_PHONE: 'Перевірте номер: вкажіть його з кодом країни, напр. +373 69 123 456.',
  OTP_TOO_SOON: 'Код уже надіслано. Повторно можна через хвилину.',
  OTP_LIMIT: 'Забагато запитів. Спробуйте пізніше.',
  INVALID_CODE: 'Неправильний код.',
  CODE_EXPIRED: 'Код застарів. Запросіть новий.',
  TOO_MANY_ATTEMPTS: 'Забагато спроб. Запросіть новий код.',
  USER_BLOCKED: 'Обліковий запис заблоковано. Зверніться в підтримку.',
};

function message(e: unknown) {
  if (e instanceof ApiError) return ERRORS[e.body.code ?? ''] ?? 'Сталася помилка. Спробуйте ще раз.';
  return 'Немає звʼязку з сервером.';
}

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [needConsent, setNeedConsent] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPersonalData, setAcceptPersonalData] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoCode, setDemoCode] = useState('');

  async function requestCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{ demoCode?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setDemoCode(res.demoCode ?? '');
      setStep('code');
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{ accessToken: string }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code, acceptTerms, acceptPersonalData }),
      });
      tokenStore.set(res.accessToken);
      router.push('/cabinet');
    } catch (err) {
      if (err instanceof ApiError && err.body.code === 'CONSENT_REQUIRED') {
        setNeedConsent(true);
        setError('Щоб завершити реєстрацію, підтвердьте обидві згоди.');
      } else {
        setError(message(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 460, padding: '56px 20px' }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Вхід і реєстрація</h1>

        {step === 'phone' ? (
          <form onSubmit={requestCode} style={{ display: 'grid', gap: 16 }}>
            <div className="field">
              <label htmlFor="phone">Номер телефону</label>
              <input
                id="phone"
                className="input"
                type="tel"
                autoComplete="tel"
                placeholder="+373 69 123 456"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn" disabled={busy}>Отримати код в SMS</button>
          </form>
        ) : (
          <form onSubmit={verify} style={{ display: 'grid', gap: 16 }}>
            <p className="muted" style={{ margin: 0 }}>
              Код надіслано на {phone}.{' '}
              <button type="button" className="btn-ghost" style={{ border: 0, background: 'none', color: 'var(--gold)', cursor: 'pointer', padding: 0 }} onClick={() => setStep('phone')}>
                Змінити номер
              </button>
            </p>
            {demoCode && (
              <p role="status" style={{ margin: 0, padding: '10px 14px', borderRadius: 10, border: '1px dashed var(--gold)', color: 'var(--gold)' }}>
                Демо-режим: SMS не надсилаються. Ваш код: <strong>{demoCode}</strong>
              </p>
            )}
            <div className="field">
              <label htmlFor="code">Код із SMS</label>
              <input
                id="code"
                className="input"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            {needConsent && (
              <fieldset style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 14, display: 'grid', gap: 10 }}>
                <legend className="muted" style={{ padding: '0 6px' }}>Обовʼязкові згоди</legend>
                <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
                  <span>Я приймаю <Link href="/terms" target="_blank">Правила користування сайтом</Link></span>
                </label>
                <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={acceptPersonalData} onChange={(e) => setAcceptPersonalData(e.target.checked)} />
                  <span>Я даю згоду на <Link href="/privacy" target="_blank">обробку персональних даних</Link></span>
                </label>
              </fieldset>
            )}

            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn" disabled={busy || (needConsent && !(acceptTerms && acceptPersonalData))}>
              Увійти
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
