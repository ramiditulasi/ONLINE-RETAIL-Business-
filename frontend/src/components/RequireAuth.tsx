'use client';
import { useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

/** UX guard only – the backend enforces real authorization. */
export default function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, me, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!loading && !session) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [loading, session, router, path]);

  if (loading || !session) return <p className="muted">Loading…</p>;
  if (admin && !me) return <p className="muted">Loading…</p>;
  if (admin && me?.role !== 'admin') return <div className="alert err">Admin access required.</div>;
  return <>{children}</>;
}
