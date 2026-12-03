'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import Price from '@/components/Price';
import { Product, salePrice } from '@/lib/types';

export default function Home() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [err, setErr] = useState('');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('new');
  const { me } = useAuth();
  const router = useRouter();
  useEffect(() => { if (me?.role === 'admin') router.replace('/admin/orders'); }, [me, router]);

  const cats = ['All', 'Shirts', 'Pants', 'T-Shirts', 'Shorts'];
  const load = () => { setErr(''); setProducts(null); api<Product[]>('/products').then(setProducts).catch(() => setErr('We could not load the shop. Please try again.')); };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const term = q.trim().toLowerCase();
  const shown = (products || [])
    .filter((p) => (cat === 'All' || p.category === cat) && (!term || `${p.name} ${p.category || ''}`.toLowerCase().includes(term)))
    .sort((a, b) => (sort === 'low' ? salePrice(a.price, a.discount_percent) - salePrice(b.price, b.discount_percent) : sort === 'high' ? salePrice(b.price, b.discount_percent) - salePrice(a.price, a.discount_percent) : 0));

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Dress<br />sharp.</h1>
          <p>Fresh menswear, picked for Hyderabad. Choose your size and pay when it reaches your door.</p>
          <div className="cta"><a href="#shop" className="btn">Shop now</a></div>
          <ul className="trust">
            <li>Pay when it arrives</li>
            <li>Delivery in Hyderabad</li>
            <li>Track your order</li>
          </ul>
        </div>
        {products && products[0] && (
          <Link href={`/products/${products[0].id}`} className="hero-img">
            {(products[0].images[1] || products[0].images[0]) && <img src={products[0].images[1] || products[0].images[0]} alt={products[0].name} />}
          </Link>
        )}
      </section>
      <div id="shop" className="section"><h2 style={{ margin: 0 }}>New arrivals</h2></div>
      <div className="tabs" role="group" aria-label="Categories">
        {cats.map((c) => (
          <button key={c} type="button" aria-pressed={c === cat} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="shopbar">
        <input type="search" placeholder="Search shirts, pants, shorts" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>
      {err && <div className="stack"><div className="alert err">{err}</div><button className="btn" onClick={load}>Try again</button></div>}
      {!products && !err && <div className="grid" aria-busy="true">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skel" />)}</div>}
      {products && shown.length === 0 && <p className="muted">{term || cat !== 'All' ? 'No products match. Try another search or category.' : 'No products yet — check back soon.'}</p>}
      <div className="grid">
        {shown.map((p) => {
          const stock = p.variants.reduce((n, v) => n + v.stock, 0);
          return (
            <Link key={p.id} href={`/products/${p.id}`} className="card pcard">
              <div className="media">
                {p.images[0] ? <img className="pimg" src={p.images[0]} alt="" /> : <div className="pimg" />}
              </div>
              <div className="pad">
                <div className="name">{p.name}</div>
                {p.category && <div className="sub">{p.category}</div>}
                <div className="price"><Price price={p.price} discount={p.discount_percent} /></div>
                {stock === 0 ? <span className="flag out">Sold out</span>
                  : stock <= 5 ? <span className="flag">Only {stock} left</span>
                  : p.created_at && Date.now() - new Date(p.created_at).getTime() < 14 * 864e5 ? <span className="flag">New</span> : null}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
