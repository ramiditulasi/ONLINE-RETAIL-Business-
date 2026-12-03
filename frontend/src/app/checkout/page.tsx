'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { api, isHyderabadPincode, json } from '@/lib/api';
import { inr } from '@/lib/types';

function CheckoutForm() {
  const router = useRouter();
  const { me } = useAuth();
  const { lines, total, clear } = useCart();
  const [name, setName] = useState(me?.fullName || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // Prefill with the details used on the last order (stored only in this browser).
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem('gentry.address') || 'null');
      if (a) { setName((n) => n || a.name || ''); setPhone(a.phone || ''); setAddress(a.address || ''); setLandmark(a.landmark || ''); setPincode(a.pincode || ''); }
    } catch {}
  }, []);

  if (!lines.length) return <p className="muted">Your cart is empty.</p>;
  const pinBad = pincode.length === 6 && !isHyderabadPincode(pincode);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!isHyderabadPincode(pincode)) return setErr('We deliver to pincodes 500001 to 500100 only.');
    setBusy(true);
    try {
      await api('/orders', json('POST', {
        fullName: name, phone, addressLine: address, landmark: landmark || undefined, pincode,
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      }));
      try { localStorage.setItem('gentry.address', JSON.stringify({ name, phone, address, landmark, pincode })); } catch {}
      clear();
      router.replace('/orders?placed=1');
    } catch (e: any) { setErr(e.message); setBusy(false); }
  };

  return (
    <div className="two">
      <form className="stack" onSubmit={submit}>
        <h1>Delivery details</h1>
        <label>Full name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Mobile number
          <input required inputMode="numeric" maxLength={10} placeholder="10-digit number" value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} pattern="[6-9][0-9]{9}" title="Valid 10-digit Indian mobile number" />
          {phone.length > 0 && !/^[6-9][0-9]{9}$/.test(phone) && <span className="field-err">Enter a 10-digit mobile number starting with 6, 7, 8 or 9.</span>}
        </label>
        <label>Address (house no., street, area)
          <textarea required rows={3} minLength={8} value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <label>Landmark (optional)<input value={landmark} onChange={(e) => setLandmark(e.target.value)} /></label>
        <div className="row">
          <label>City<input value="Hyderabad" disabled /></label>
          <label>Pincode
            <input required inputMode="numeric" maxLength={6} placeholder="500xxx" value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))} />
          </label>
        </div>
        {pinBad && <div className="alert err">We deliver to pincodes 500001 to 500100 only.</div>}
        {err && <div className="alert err">{err}</div>}
        <p className="muted" style={{ margin: 0 }}>Pay when it arrives.</p>
        <button className="btn" disabled={busy || pinBad}>{busy ? 'Placing order…' : `Place order · ${inr(total)} (COD)`}</button>
      </form>
      <div>
        <h2>Order summary</h2>
        <div className="card pad stack">
          {lines.map((l) => (
            <div key={l.variantId} className="row" style={{ flexWrap: 'nowrap' }}>
              <span>{l.name} ({l.size}) × {l.quantity}</span><span style={{ textAlign: 'right', flex: 'none' }}>{inr(l.price * l.quantity)}</span>
            </div>
          ))}
          <hr style={{ width: '100%', border: 0, borderTop: '1px solid var(--line)' }} />
          <div className="row" style={{ flexWrap: 'nowrap' }}><b>Total</b><b style={{ textAlign: 'right' }}>{inr(total)}</b></div>
          <div className="alert info">Pay when it arrives (cash on delivery)</div>
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  return <RequireAuth><CheckoutForm /></RequireAuth>;
}
