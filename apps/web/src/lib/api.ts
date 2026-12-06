export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

const TOKEN_KEY = 'wmm_token';

// TODO(безпека): перенести токен у httpOnly cookie перед запуском у продакшн
export const tokenStore = {
  get: () => (typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: { code?: string; [k: string]: unknown },
  ) {
    super(body.code ?? `HTTP ${status}`);
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export interface Me {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  accountType: 'PERSON' | 'BUSINESS';
  locale: string;
  createdAt: string;
  consents: { kind: 'TERMS' | 'PERSONAL_DATA'; version: string; acceptedAt: string }[];
}
