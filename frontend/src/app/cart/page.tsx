'use client';
import { thumb } from '@/lib/img';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { inr } from '@/lib/types';

export default function Cart() {
  const { lines, total, setQty, remove } = useCart();
  if (!lines.length)
    return (<><h1>Your cart</h1><p className="muted">Your cart is empty.</p><Link href="/" className="btn">Continue shopping</Link></>);
  return (
    <>
      <h1>Your cart</h1>
      <div className="stack">
        {lines.map((l) => (
          <div key={l.variantId} className="card pad row" style={{ alignItems: 'center' }}>
            {l.image ? <img src={thumb(l.image, 160)} alt="" loading="lazy" decoding="async" style={{ width: 70, height: 88, objectFit: 'cover', flex: 'none', minWidth: 0 }} /> : null}
            <div style={{ flex: 3 }}>
              <div>{l.name}</div><div className="muted">Size {l.size} · {inr(l.price)}</div>
            </div>
            <div className="row" style={{ flex: 2, flexWrap: 'nowrap' }}>
              <button className="btn ghost sm" style={{ flex: 'none', minWidth: 0 }} onClick={() => setQty(l.variantId, l.quantity - 1)}>−</button>
              <span style={{ flex: 'none', minWidth: 20, textAlign: 'center' }}>{l.quantity}</span>
              <button className="btn ghost sm" style={{ flex: 'none', minWidth: 0 }} onClick={() => setQty(l.variantId, l.quantity + 1)}>+</button>
            </div>
            <div className="price" style={{ flex: 1 }}>{inr(l.price * l.quantity)}</div>
            <button className="btn ghost sm" style={{ flex: 'none', minWidth: 0 }} onClick={() => remove(l.variantId)}>Remove</button>
          </div>
        ))}
      </div>
      <p style={{ textAlign: 'right', fontSize: '1.2rem' }}>Total: <b>{inr(total)}</b> <span className="muted">(Cash on delivery)</span></p>
      <p style={{ textAlign: 'right' }}><Link href="/checkout" className="btn">Proceed to checkout</Link></p>
    </>
  );
}
