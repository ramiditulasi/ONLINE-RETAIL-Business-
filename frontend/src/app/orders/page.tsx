'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import RequireAuth from '@/components/RequireAuth';
import OrderTimeline from '@/components/OrderTimeline';
import { api, json } from '@/lib/api';
import { inr, Order, STATUS_LABEL } from '@/lib/types';

function MyOrders() {
  const placed = useSearchParams().get('placed');
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => api<Order[]>('/orders').then(setOrders).catch((e) => setErr(e.message)), []);
  // Poll so the customer sees admin status changes without refreshing.
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const cancel = async (id: string) => {
    setBusyId(id); setErr('');
    try { await api(`/orders/${id}/cancel`, json('PATCH', {})); setConfirming(null); await load(); }
    catch (e: any) { setErr(e.message); }
    setBusyId(null);
  };

  return (
    <>
      <h1>My orders</h1>
      {placed && <div className="alert ok" style={{ marginBottom: 16 }}>🎉 Order placed! We've emailed you a confirmation. Pay cash on delivery.</div>}
      {err && <div className="alert err">{err}</div>}
      {!orders && !err && <p className="muted">Loading…</p>}
      {orders?.length === 0 && <p className="muted">You haven't placed any orders yet.</p>}
      <div className="stack">
        {orders?.map((o) => (
          <div key={o.id} className="card pad">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>Order #{o.order_number}</b>
              <span className="muted">{new Date(o.created_at).toLocaleString('en-IN')}</span>
              <span className={`tag ${o.status}`} style={{ flex: 'none' }}>{STATUS_LABEL[o.status]}</span>
            </div>
            <OrderTimeline status={o.status} />
            {o.items.map((i) => (
              <div key={i.id} className="row" style={{ flexWrap: 'nowrap' }}>
                <span>{i.product_name} ({i.size}) × {i.quantity}</span><span style={{ textAlign: 'right', flex: 'none' }}>{inr(i.price * i.quantity)}</span>
              </div>
            ))}
            <div className="muted" style={{ marginTop: 8 }}>
              Deliver to: {o.address_line}{o.landmark ? `, ${o.landmark}` : ''}, {o.city} – {o.pincode} · 📞 {o.phone}
            </div>
            <div style={{ marginTop: 4 }}><b>Total: {inr(o.total)}</b> <span className="muted">· Cash on delivery</span></div>
            {(o.status === 'placed' || o.status === 'packed') && (
              <div className="row" style={{ marginTop: 12 }}>
                {confirming === o.id ? (
                  <>
                    <span>Cancel this order?</span>
                    <button className="btn" disabled={busyId === o.id} onClick={() => cancel(o.id)}>{busyId === o.id ? 'Cancelling…' : 'Yes, cancel'}</button>
                    <button className="btn ghost" onClick={() => setConfirming(null)}>Keep order</button>
                  </>
                ) : (
                  <button className="btn ghost" onClick={() => setConfirming(o.id)}>Cancel order</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default function Orders() {
  return <RequireAuth><Suspense fallback={null}><MyOrders /></Suspense></RequireAuth>;
}
