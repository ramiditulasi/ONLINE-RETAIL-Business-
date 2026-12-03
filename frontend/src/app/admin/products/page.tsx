'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, json } from '@/lib/api';
import { inr, Product } from '@/lib/types';

const CATEGORIES = ['Shirts', 'Pants', 'T-Shirts', 'Shorts'];
const SIZE_SETS: Record<string, string[]> = {
  Shirts: ['S', 'M', 'L', 'XL', 'XXL'], 'T-Shirts': ['S', 'M', 'L', 'XL', 'XXL'],
  Pants: ['30', '32', '34', '36', '38'], Shorts: ['S', 'M', 'L', 'XL'],
};
const DEFAULT_SIZES = SIZE_SETS.Shirts;
const blankStock = (sizes: string[]) => Object.fromEntries(sizes.map((s) => [s, '0']));

/* ───────── Add new product ───────── */
function NewProduct({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [stock, setStock] = useState<Record<string, string>>(blankStock(DEFAULT_SIZES));
  const [files, setFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const p = await api<Product>('/admin/products', json('POST', {
        name, price: Number(price), category, description: description || undefined,
        variants: Object.entries(stock).map(([size, s]) => ({ size, stock: Math.max(0, parseInt(s) || 0) })),
      }));
      if (files?.length) {
        const fd = new FormData();
        Array.from(files).forEach((f) => fd.append('files', f));
        await api(`/admin/products/${p.id}/images`, { method: 'POST', body: fd });
      }
      setName(''); setPrice(''); setCategory(CATEGORIES[0]); setDescription(''); setFiles(null);
      setStock(blankStock(DEFAULT_SIZES));
      (document.getElementById('new-files') as HTMLInputElement).value = '';
      onDone();
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <form className="card admin-card" onSubmit={submit}>
      <h2>Add product</h2>
      <div className="admin-grid">
        <label className="span2">Name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Price (₹)<input required type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label>Category
          <select value={category} onChange={(e) => { setCategory(e.target.value); setStock(blankStock(SIZE_SETS[e.target.value] || DEFAULT_SIZES)); }}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="span4">Description<textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      </div>
      <div className="admin-block">
        <div className="block-title">Stock per size</div>
        <div className="stock-grid">
          {Object.keys(stock).map((s) => (
            <label key={s}>{s}<input type="number" min="0" value={stock[s]} onChange={(e) => setStock({ ...stock, [s]: e.target.value })} /></label>
          ))}
        </div>
      </div>
      <label>Photos (JPG/PNG/WEBP, up to 8)
        <input id="new-files" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles(e.target.files)} />
      </label>
      {err && <div className="alert err">{err}</div>}
      <div className="admin-actions"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Create product'}</button></div>
    </form>
  );
}

/* ───────── Existing product row ───────── */
function ProductRow({ product, onChange }: { product: Product; onChange: (p: Product) => void }) {
  const [stock, setStock] = useState<Record<string, string>>(
    Object.fromEntries(product.variants.map((v) => [v.size, String(v.stock)])));
  const [newSize, setNewSize] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<Product>, ok = 'Saved ✔') => {
    setBusy(true); setMsg('');
    try {
      const p = await fn();
      onChange(p);
      setStock(Object.fromEntries(p.variants.map((v) => [v.size, String(v.stock)])));
      setMsg(ok);
    } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  };

  const saveStock = () => run(() => api<Product>(`/admin/products/${product.id}/stock`, json('PUT', {
    variants: Object.entries(stock).map(([size, s]) => ({ size, stock: Math.max(0, parseInt(s) || 0) })),
  })));
  const addSize = () => {
    const s = newSize.trim().toUpperCase();
    if (s && !(s in stock)) setStock({ ...stock, [s]: '0' });
    setNewSize('');
  };
  const upload = (files: FileList | null) => {
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('files', f));
    run(() => api<Product>(`/admin/products/${product.id}/images`, { method: 'POST', body: fd }), 'Photos added ✔');
  };
  const removeImg = (url: string) => {
    if (confirm('Remove this photo?')) run(() => api<Product>(`/admin/products/${product.id}/images`, json('DELETE', { url })), 'Photo removed');
  };
  const toggle = () => run(() => api<Product>(`/admin/products/${product.id}`, json('PATCH', { is_active: !product.is_active })),
    product.is_active ? 'Hidden from store' : 'Visible in store');

  return (
    <div className="card admin-card" style={{ opacity: product.is_active ? 1 : 0.6 }}>
      <div className="admin-head">
        <div>
          <div className="admin-title">{product.name}</div>
          <div className="muted">{inr(product.price)}</div>
        </div>
        <div className="admin-head-actions">
          {!product.is_active && <span className="tag cancelled">Hidden</span>}
          <select className="cat-select" value={CATEGORIES.includes(product.category || '') ? product.category! : ''} disabled={busy}
            onChange={(e) => run(() => api<Product>(`/admin/products/${product.id}`, json('PATCH', { category: e.target.value })), 'Category updated ✔')}>
            {!CATEGORIES.includes(product.category || '') && <option value="" disabled>Choose category</option>}
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn ghost sm" disabled={busy} onClick={toggle}>{product.is_active ? 'Hide from store' : 'Show in store'}</button>
        </div>
      </div>

      <div className="admin-block">
        <div className="block-title">Photos</div>
        <div className="muted" style={{ fontSize: '.82rem', marginBottom: 8 }}>The first photo is the product-only picture shown in the shop. Photos after it (worn by a model) appear on the product page.</div>
        <div className="photo-row">
          {product.images.map((u) => (
            <div key={u} className="thumb-edit">
              <img src={u} alt="" />
              <button title="Remove" onClick={() => removeImg(u)}>×</button>
            </div>
          ))}
          <label className="add-photo">
            <span>+ Add photos</span>
            <input type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
          </label>
        </div>
      </div>

      <div className="admin-block">
        <div className="block-title">Stock per size</div>
        <div className="stock-grid">
          {Object.keys(stock).map((s) => (
            <label key={s}>{s}<input type="number" min="0" value={stock[s]} onChange={(e) => setStock({ ...stock, [s]: e.target.value })} /></label>
          ))}
          <div className="new-size">
            <input placeholder="New size" value={newSize} onChange={(e) => setNewSize(e.target.value)} />
            <button type="button" className="btn ghost sm" onClick={addSize}>Add</button>
          </div>
        </div>
      </div>
      <div className="admin-actions">
        <button className="btn sm" disabled={busy} onClick={saveStock}>Save stock</button>
        {msg && <span className="muted">{msg}</span>}
      </div>
    </div>
  );
}

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api<Product[]>('/admin/products').then(setProducts).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <NewProduct onDone={load} />
      {err && <div className="alert err">{err}</div>}
      {!products && !err && <p className="muted">Loading…</p>}
      <div className="admin-list">
        {products?.map((p) => (
          <ProductRow key={p.id + p.variants.length + p.images.length} product={p}
            onChange={(np) => setProducts((cur) => cur!.map((x) => (x.id === np.id ? np : x)))} />
        ))}
      </div>
    </>
  );
}
