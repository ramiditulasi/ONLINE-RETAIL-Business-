'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get('next') || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setUnverified(false);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      if (/not confirmed/i.test(error.message)) setUnverified(true);
      else setErr(error.message);
      return;
    }
    router.replace(next);
  };

  const resend = async () => {
    await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/login` } });
    setResent(true);
  };

  return (
    <div className="narrow">
      <h1>Sign in</h1>
      <form className="stack" onSubmit={submit}>
        <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <div className="alert err">{err}</div>}
        {unverified && (
          <div className="alert info">
            Please verify your email first — check your inbox for the link.{' '}
            {resent ? 'Sent again ✔' : <a href="#" onClick={(e) => { e.preventDefault(); resend(); }}><u>Resend email</u></a>}
          </div>
        )}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted"><Link href="/forgot"><u>Forgot password?</u></Link></p>
      <p className="muted">New here? <Link href={`/signup`}><u>Create an account</u></Link></p>
    </div>
  );
}

export default function Login() {
  return <Suspense fallback={null}><LoginForm /></Suspense>;
}
