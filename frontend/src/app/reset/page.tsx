'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Reset() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // The emailed link signs the visitor in for password recovery only.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true); });
    supabase.auth.getSession().then(({ data: s }) => { if (s.session) setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (pw.length < 8) return setErr('Use at least 8 characters.');
    if (pw !== pw2) return setErr('The two passwords do not match.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    setDone(true);
    setTimeout(() => router.replace('/'), 1500);
  };

  return (
    <div className="narrow">
      <h1>Choose a new password</h1>
      {done ? (
        <div className="alert ok">Password changed. Taking you to the shop…</div>
      ) : !ready ? (
        <div className="alert info">Open this page from the link in your reset email. <Link href="/forgot"><u>Send a new link</u></Link></div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <label>New password<input type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          <label>Repeat password<input type="password" required minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
          {err && <div className="alert err">{err}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
        </form>
      )}
    </div>
  );
}
