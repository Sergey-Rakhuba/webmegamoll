'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { api, tokenStore, type Me } from '@/lib/api';

const CONSENT_LABEL = {
  TERMS: 'Правила користування сайтом',
  PERSONAL_DATA: 'Обробка персональних даних',
} as const;

export default function CabinetPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!tokenStore.get()) {
      router.replace('/login');
      return;
    }
    api<Me>('/me')
      .then((u) => {
        setMe(u);
        setName(u.name ?? '');
      })
      .catch(() => {
        tokenStore.clear();
        router.replace('/login');
      });
  }, [router]);

  async function save(e: FormEvent) {
    e.preventDefault();
    const u = await api<Me>('/me', { method: 'PATCH', body: JSON.stringify({ name }) });
    setMe(u);
    setSaved(true);
  }

  function logout() {
    tokenStore.clear();
    router.push('/');
  }

  if (!me) return <p className="container muted" style={{ padding: 56 }}>Завантаження…</p>;

  return (
    <div className="container" style={{ maxWidth: 720, padding: '56px 20px', display: 'grid', gap: 24 }}>
      <h1 style={{ margin: 0 }}>Мій кабінет</h1>

      <section className="card" style={{ display: 'grid', gap: 16 }}>
        <h2 style={{ margin: 0 }}>Профіль</h2>
        <p style={{ margin: 0 }}>
          <span className="muted">Телефон:</span> {me.phone}
        </p>
        <form onSubmit={save} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: '1 1 240px' }}>
            <label htmlFor="name">Імʼя</label>
            <input id="name" className="input" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
          </div>
          <button className="btn">Зберегти</button>
        </form>
        {saved && <p className="muted" role="status" style={{ margin: 0 }}>Збережено.</p>}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Мої оголошення</h2>
        <p className="muted" style={{ margin: 0 }}>Тут зʼявляться ваші оголошення (наступний спринт).</p>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Мої згоди</h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {me.consents.map((c) => (
            <li key={c.kind}>
              {CONSENT_LABEL[c.kind]} — версія {c.version}, прийнято{' '}
              {new Date(c.acceptedAt).toLocaleDateString('uk-UA')}
            </li>
          ))}
        </ul>
      </section>

      <button className="btn btn-ghost" onClick={logout} style={{ justifySelf: 'start' }}>Вийти</button>
    </div>
  );
}
