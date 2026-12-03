'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { cachedProduct, fetchProduct } from '@/lib/shopCache';
import { thumb } from '@/lib/img';
import Price from '@/components/Price';
import { Product, salePrice } from '@/lib/types';
import { useCart } from '@/context/CartContext';

const ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const bySize = (a: string, b: string) =>
  (ORDER.indexOf(a) === -1 ? +a : ORDER.indexOf(a)) - (ORDER.indexOf(b) === -1 ? +b : ORDER.indexOf(b));

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { add } = useCart();
  const [p, setP] = useState<Product | null>(cachedProduct(id));
  const [err, setErr] = useState('');
  const [img, setImg] = useState(0);
  const [variantId, setVariantId] = useState('');
  const [added, setAdded] = useState(false);
  const [needSize, setNeedSize] = useState(false);

  useEffect(() => { fetchProduct(id).then(setP).catch((e) => { if (!cachedProduct(id)) setErr(e.message); }); }, [id]);

  if (err) return <div className="alert err">We could not load this product. Please try again.</div>;
  if (!p) return <div className="skel" aria-busy="true" style={{ maxWidth: 480 }} />;

  // First photo is the product-only shot (shown on the shop grid). On this page the worn-by-model photos lead.
  const gallery = p.images.length > 1 ? [...p.images.slice(1), p.images[0]] : p.images;
  const variants = [...p.variants].sort((a, b) => bySize(a.size, b.size));
  const sel = variants.find((v) => v.id === variantId);
  const addToCart = () => {
    if (!sel) return;
    add({ variantId: sel.id, productId: p.id, name: p.name, size: sel.size, price: salePrice(p.price, p.discount_percent), image: p.images[0] || null, maxStock: sel.stock });
    setAdded(true);
  };

  return (
    <div className="pdp">
      <div className="pdp-gallery">
        <div className="pdp-stage">
          {gallery[img] ? <img src={gallery[img]} alt={p.name} /> : <div className="pimg" />}
        </div>
        {gallery.length > 1 && (
          <div className="thumbgrid">
            {gallery.map((u, i) => (
              <button key={u} aria-label={`Photo ${i + 1} of ${gallery.length}`} aria-pressed={i === img} className={i === img ? 'sel' : ''} onClick={() => setImg(i)}><img src={thumb(u, 160)} alt="" loading="lazy" decoding="async" /></button>
            ))}
          </div>
        )}
      </div>

      <div className="pdp-info">
        <div className="eyebrow">{p.category || 'Menswear'}</div>
        <h1>{p.name}</h1>
        <div className="price pdp-price"><Price price={p.price} discount={p.discount_percent} /></div>
        {p.description && <p className="pdp-desc">{p.description}</p>}
        <div className="section">
          <div className="head"><b>Size</b><span>{sel ? sel.size : ''}</span></div>
          {needSize && !sel && <div className="need" role="alert">Choose a size.</div>}
          <div className="sizes" role="group" aria-label="Size">
            {variants.map((v) => (
              <button key={v.id} disabled={v.stock === 0} aria-pressed={v.id === variantId} aria-label={v.stock === 0 ? `${v.size}, sold out` : v.size}
                className={`size ${v.id === variantId ? 'sel' : ''}`}
                onClick={() => { setVariantId(v.id); setAdded(false); setNeedSize(false); }}>{v.size}</button>
            ))}
          </div>
          {sel && sel.stock <= 5 && <div className="muted">Only {sel.stock} left</div>}
        </div>
        <div className="buy">
          <span className="buy-size">{sel ? `Size ${sel.size}` : 'No size'}</span>
          {added
            ? <button className="btn" onClick={() => router.push('/cart')}>View bag</button>
            : <button className="btn" onClick={() => (sel ? addToCart() : setNeedSize(true))}>Add to bag</button>}
        </div>
        {added && <div className="alert ok" role="status">Added to your bag.</div>}
        <p className="muted" style={{ margin: 0 }}>Pay when it arrives.</p>
      </div>
    </div>
  );
}
