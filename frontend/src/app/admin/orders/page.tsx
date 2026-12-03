'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, json } from '@/lib/api';
import { FLOW, inr, Order, OrderStatus, STATUS_LABEL } from '@/lib/types';

const FILTERS: (OrderStatus | 'all')[] = ['all', ...FLOW, 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState('');
  const [pending, setPending] = useState<{ id: string; status: OrderStatus } | null>(null);

  const load = useCallback(() =>
    api<Order[]>('/admin/orders').then(setOrders).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  const change = async (o: Order, status: OrderStatus) => {
    setPending(null);
    setBusyId(o.id); setErr('');
    try {
      const updated = await api<Order>(`/admin/orders/${o.id}/status`, json('PATCH', { status }));
      setOrders((cur) => cur!.map((x) => (x.id === o.id ? updated : x)));
    } catch (e: any) { setErr(e.message); }
    setBusyId('');
  };

  const shown = (orders || []).filter((o) => filter === 'all' || o.status === filter);
  const nextOf = (s: OrderStatus) => FLOW[FLOW.indexOf(s) + 1] as OrderStatus | undefined;

  return (
    <>
      <div className="tabs">
        {FILTERS.map((f) => (
          <a key={f} href="#" className={f === filter ? 'on' : ''} onClick={(e) => { e.preventDefault(); setFilter(f); }}>
            {f === 'all' ? 'All' : STATUS_LABEL[f]}
            {orders && ` (${f === 'all' ? orders.length : orders.filter((o) => o.status === f).length})`}
          </a>
        ))}
      </div>
      {err && <div className="alert err" style={{ marginBottom: 12 }}>{err}</div>}
      {!orders && !err && <p className="muted">Loading…</p>}
      {orders && shown.length === 0 && <p className="muted">No orders here.</p>}
      <div className="stack">
        {shown.map((o) => {
          const next = nextOf(o.status);
          const closed = o.status === 'delivered' || o.status === 'cancelled';
          return (
            <div key={o.id} className="card pad">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <b>#{o.order_number} · {o.customer_name}</b>
                <span className="muted">{new Date(o.created_at).toLocaleString('en-IN')}</span>
                <span className={`tag ${o.status}`} style={{ flex: 'none' }}>{STATUS_LABEL[o.status]}</span>
              </div>
              <div className="muted" style={{ margin: '6px 0' }}>
                📞 <a href={`tel:${o.phone}`}><u>{o.phone}</u></a> · ✉️ {o.customer_email}<br />
                📍 {o.address_line}{o.landmark ? `, ${o.landmark}` : ''}, {o.city} – {o.pincode}
              </div>
              {o.items.map((i) => (
                <div key={i.id} className="row" style={{ flexWrap: 'nowrap' }}>
                  <span>{i.product_name} ({i.size}) × {i.quantity}</span><span style={{ textAlign: 'right', flex: 'none' }}>{inr(i.price * i.quantity)}</span>
                </div>
              ))}
              <div style={{ margin: '8px 0' }}><b>Collect on delivery: {inr(o.total)}</b></div>
              {!closed && (
                pending?.id === o.id ? (
                  <div className="row" style={{ justifyContent: 'flex-start' }}>
                    <span>
                      {pending.status === 'cancelled'
                        ? `Cancel order #${o.order_number}? Stock will be restored.`
                        : `Mark as "${STATUS_LABEL[pending.status]}" and email ${o.customer_email}?`}
                    </span>
                    <button className="btn sm" style={{ flex: 'none' }} disabled={busyId === o.id} onClick={() => change(o, pending.status)}>Confirm</button>
                    <button className="btn ghost sm" style={{ flex: 'none' }} onClick={() => setPending(null)}>Back</button>
                  </div>
                ) : (
                  <div className="row" style={{ justifyContent: 'flex-start' }}>
                    {next && (
                      <button className="btn sm" style={{ flex: 'none' }} disabled={busyId === o.id} onClick={() => setPending({ id: o.id, status: next })}>
                        Mark as: {STATUS_LABEL[next]}
                      </button>
                    )}
                    <button className="btn ghost sm" style={{ flex: 'none' }} disabled={busyId === o.id} onClick={() => setPending({ id: o.id, status: 'cancelled' })}>Cancel order</button>
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
