'use client';
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { api } from '@/lib/api';

interface Me { id: string; email: string; fullName: string; role: 'customer' | 'admin' }
interface Ctx { session: Session | null; me: Me | null; loading: boolean; signOut: () => Promise<void> }

const AuthCtx = createContext<Ctx>({ session: null, me: null, loading: true, signOut: async () => {} });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async (s: Session | null) => {
    if (!s) return setMe(null);
    try { setMe(await api<Me>('/me')); } catch { setMe(null); }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadMe(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      // defer: don't call supabase inside its own auth callback
      setTimeout(() => loadMe(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadMe]);

  const signOut = async () => { await supabase.auth.signOut(); setMe(null); };

  return <AuthCtx.Provider value={{ session, me, loading, signOut }}>{children}</AuthCtx.Provider>;
}
