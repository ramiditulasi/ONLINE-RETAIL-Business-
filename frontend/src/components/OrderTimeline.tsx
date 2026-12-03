import { FLOW, OrderStatus, STATUS_LABEL } from '@/lib/types';

export default function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'cancelled') return <span className="tag cancelled">Cancelled</span>;
  const idx = FLOW.indexOf(status);
  return (
    <div className="timeline">
      {FLOW.map((s, i) => (
        <div key={s} className={`step ${i <= idx ? 'done' : ''}`}>
          <div className="dot" />{STATUS_LABEL[s]}
        </div>
      ))}
    </div>
  );
}
