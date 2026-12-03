'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: name }, emailRedirectTo: `${location.origin}/login` },
    });
    setBusy(false);
    if (error) return setErr(error.message);
    // Existing, already-verified emails come back with no identities.
    if (data.user && data.user.identities?.length === 0) return setErr('An account with this email already exists. Please sign in.');
    setSent(true);
  };

  if (sent)
    return (
      <div className="narrow">
        <h1>Check your email ✉️</h1>
        <div className="alert ok">We sent a verification link to <b>{email}</b>. Click it to activate your account, then sign in.</div>
        <p><Link href="/login" className="btn">Go to sign in</Link></p>
      </div>
    );

  return (
    <div className="narrow">
      <h1>Create account</h1>
      <form className="stack" onSubmit={submit}>
        <label>Full name<input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <div className="alert err">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      </form>
      <p className="muted">Already have an account? <Link href="/login"><u>Sign in</u></Link></p>
    </div>
  );
}
