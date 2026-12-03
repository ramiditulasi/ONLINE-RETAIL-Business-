'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset` });
    setBusy(false);
    if (error) return setErr(error.message);
    setSent(true); // same message whether or not the email has an account
  };

  return (
    <div className="narrow">
      <h1>Forgot password</h1>
      {sent ? (
        <div className="alert ok">If an account exists for {email}, we have sent a link to reset the password. Check your inbox.</div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p className="muted">Enter your email and we will send you a link to choose a new password.</p>
          <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          {err && <div className="alert err">{err}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p className="muted"><Link href="/login"><u>Back to sign in</u></Link></p>
    </div>
  );
}
