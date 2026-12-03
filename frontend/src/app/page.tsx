'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { inr, Product } from '@/lib/types';

export default function Home() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [err, setErr] = useState('');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('new');
  const { me } = useAuth();
  const router = useRouter();
  useEffect(() => { if (me?.role === 'admin') router.replace('/admin/orders'); }, [me, router]);

  useEffect(() => {
    api<Product[]>('/products').then(setProducts).catch((e) => setErr(e.message));
  }, []);

  const cats = ['All', ...Array.from(new Set((products || []).map((p) => p.category).filter(Boolean) as string[]))];
  const term = q.trim().toLowerCase();
  const shown = (products || [])
    .filter((p) => (cat === 'All' || p.category === cat) && (!term || `${p.name} ${p.category || ''}`.toLowerCase().includes(term)))
    .sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : 0));

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">New collection / 2026</div>
          <h1>Dress<br />sharp.</h1>
          <p>Fresh menswear, picked for Hyderabad. Choose your size and pay when it reaches your door.</p>
          <div className="cta"><a href="#shop" className="btn">Shop now</a></div>
          <ul className="trust">
            <li><b>COD</b><span>Pay on delivery</span></li>
            <li><b>HYD</b><span>Local delivery</span></li>
            <li><b>LIVE</b><span>Order tracking</span></li>
          </ul>
        </div>
        {products && products[0] && (
          <Link href={`/products/${products[0].id}`} className="hero-img">
            {products[0].images[0] && <img src={products[0].images[0]} alt={products[0].name} />}
            <span className="pill">{products[0].name} · {inr(products[0].price)}</span>
          </Link>
        )}
      </section>
      <div id="shop" className="section"><div className="head"><span>01<b>New arrivals</b></span><span>{shown.length} {shown.length === 1 ? 'style' : 'styles'}</span></div></div>
      {cats.length > 2 && (
        <div className="tabs">
          {cats.map((c) => (
            <a key={c} href="#" className={c === cat ? 'on' : ''} onClick={(e) => { e.preventDefault(); setCat(c); }}>{c}</a>
          ))}
        </div>
      )}
      <div className="shopbar">
        <input type="search" placeholder="Search shirts, jeans, shorts" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>
      {err && <div className="alert err">{err}</div>}
      {!products && !err && <p className="muted">Loading…</p>}
      {products && shown.length === 0 && <p className="muted">{term || cat !== 'All' ? 'No products match. Try another search or category.' : 'No products yet — check back soon.'}</p>}
      <div className="grid">
        {shown.map((p) => {
          const stock = p.variants.reduce((n, v) => n + v.stock, 0);
          return (
            <Link key={p.id} href={`/products/${p.id}`} className="card pcard">
              <div className="media">
                {p.images[0] ? <img className="pimg" src={p.images[0]} alt={p.name} /> : <div className="pimg" />}
                {stock === 0 ? <span className="badge out">Sold out</span>
                  : stock <= 5 ? <span className="badge low">Only {stock} left</span>
                  : p.created_at && Date.now() - new Date(p.created_at).getTime() < 14 * 864e5 && <span className="badge">New</span>}
              </div>
              <div className="pad">
                <div style={{ flex: 1 }}>
                  <div className="name">{p.name}</div>
                  {p.category && <div className="sub">{p.category}</div>}
                </div>
                <div className="price">{inr(p.price)}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
