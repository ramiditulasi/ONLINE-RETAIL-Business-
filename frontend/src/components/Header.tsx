'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import Logo from '@/components/Logo';

export default function Header() {
  const { session, me, signOut } = useAuth();
  const { count } = useCart();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isAdmin = me?.role === 'admin';
  return (
    <header className="top">
      <div className="container">
        <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}><i /><i /><i /></button>
        <Link href={isAdmin ? '/admin/orders' : '/'} className="logo" aria-label="Gentry home"><Logo height={46} /></Link>
        {!isAdmin && <Link href="/cart" className="bagtop">Bag{count > 0 && ` · ${count}`}</Link>}
        <nav className={open ? 'open' : ''} onClick={() => setOpen(false)}>
          {isAdmin ? (
            <Link href="/admin/orders">Admin</Link>
          ) : (
            <>
              <Link href="/">Shop</Link>
              {session && <Link href="/orders">My orders</Link>}
              <Link href="/cart">Bag{count > 0 && ` · ${count}`}</Link>
            </>
          )}
          {session ? (
            <button onClick={async () => { await signOut(); router.push('/'); }}>Sign out</button>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
