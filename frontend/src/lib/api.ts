import { supabase } from './supabase';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const res = await fetch(`${API}${path}`, { ...init, headers, cache: 'no-store' });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return body as T;
}

export const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

/** Same rule as the backend (500001–500100). Backend is the source of truth. */
export const isHyderabadPincode = (p: string) => /^\d{6}$/.test(p) && +p >= 500001 && +p <= 500100;
