'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { inr, Product } from '@/lib/types';
import { useCart } from '@/context/CartContext';

const ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const bySize = (a: string, b: string) =>
  (ORDER.indexOf(a) === -1 ? +a : ORDER.indexOf(a)) - (ORDER.indexOf(b) === -1 ? +b : ORDER.indexOf(b));

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { add } = useCart();
  const [p, setP] = useState<Product | null>(null);
  const [err, setErr] = useState('');
  const [img, setImg] = useState(0);
  const [variantId, setVariantId] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => { api<Product>(`/products/${id}`).then(setP).catch((e) => setErr(e.message)); }, [id]);

  if (err) return <div className="alert err">{err}</div>;
  if (!p) return <p className="muted">Loading…</p>;

  // First photo is the product-only shot (shown on the shop grid). On this page the worn-by-model photos lead.
  const gallery = p.images.length > 1 ? [...p.images.slice(1), p.images[0]] : p.images;
  const variants = [...p.variants].sort((a, b) => bySize(a.size, b.size));
  const sel = variants.find((v) => v.id === variantId);
  const addToCart = () => {
    if (!sel) return;
    add({ variantId: sel.id, productId: p.id, name: p.name, size: sel.size, price: p.price, image: p.images[0] || null, maxStock: sel.stock });
    setAdded(true);
  };

  return (
    <div className="pdp">
      <div className="pdp-info">
        <div className="eyebrow">{p.category || 'Menswear'}</div>
        <div className="pdp-title"><h1>{p.name}</h1><span className="price mprice">{inr(p.price)}</span></div>
        {p.description && <p className="muted" style={{ maxWidth: 320 }}>{p.description}</p>}
        <div className="section">
          <div className="head"><span>01<b>Size</b></span><span>{sel ? sel.size : 'Select'}</span></div>
          <div className="sizes">
            {variants.map((v) => (
              <button key={v.id} disabled={v.stock === 0} className={`size ${v.id === variantId ? 'sel' : ''}`}
                onClick={() => { setVariantId(v.id); setAdded(false); }}>{v.size}</button>
            ))}
          </div>
          {sel && sel.stock <= 5 && <div className="muted">Only {sel.stock} left</div>}
        </div>
      </div>

      <div className="pdp-stage panel">
        {gallery[img] ? <img src={gallery[img]} alt={p.name} /> : <div className="pimg" />}
      </div>

      <div className="pdp-side">
        {gallery.length > 1 && (
          <div className="section">
            <div className="head"><span>02<b>View</b></span><span>{img + 1} / {gallery.length}</span></div>
            <div className="thumbgrid">
              {gallery.map((u, i) => (
                <button key={u} className={i === img ? 'sel' : ''} onClick={() => setImg(i)}><img src={u} alt="" /></button>
              ))}
            </div>
          </div>
        )}
        <div className="look panel">
          <div>
            <div className="eyebrow">Your look</div>
            <div style={{ fontSize: '.85rem' }}>{p.name}{sel ? ` · ${sel.size}` : ''}</div>
          </div>
          <div className="row" style={{ flexWrap: 'nowrap', gap: 10 }}>
            <span className="price" style={{ flex: 'none', minWidth: 0 }}>{inr(p.price)}</span>
            {added
              ? <button className="btn" style={{ flex: 'none', minWidth: 0 }} onClick={() => router.push('/cart')}>View bag →</button>
              : <button className="btn" style={{ flex: 'none', minWidth: 0 }} disabled={!sel} onClick={addToCart}>{sel ? 'Get it' : 'Pick size'}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
