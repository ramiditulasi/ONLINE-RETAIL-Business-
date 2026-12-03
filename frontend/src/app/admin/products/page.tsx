'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, json } from '@/lib/api';
import Price from '@/components/Price';
import { inr, Product, salePrice } from '@/lib/types';

const CATEGORIES = ['Shirts', 'Pants', 'T-Shirts', 'Shorts'];
const SIZE_SETS: Record<string, string[]> = {
  Shirts: ['S', 'M', 'L', 'XL', 'XXL'], 'T-Shirts': ['S', 'M', 'L', 'XL', 'XXL'],
  Pants: ['30', '32', '34', '36', '38'], Shorts: ['S', 'M', 'L', 'XL'],
};
const DEFAULT_SIZES = SIZE_SETS.Shirts;
// 0 = no discount; otherwise 5% to 90% in steps of 5.
const DISCOUNTS = [0, ...Array.from({ length: 18 }, (_, i) => (i + 1) * 5)];
const blankStock = (sizes: string[]) => Object.fromEntries(sizes.map((s) => [s, '0']));

/* ───────── Add new product ───────── */
function NewProduct({ category, onDone, onCancel }: { category: string; onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [discount, setDiscount] = useState(0);
  const [description, setDescription] = useState('');
  const [stock, setStock] = useState<Record<string, string>>(blankStock(SIZE_SETS[category] || DEFAULT_SIZES));
  const [files, setFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const p = await api<Product>('/admin/products', json('POST', {
        name, price: Number(price), discount_percent: discount, category, description: description || undefined,
        variants: Object.entries(stock).map(([size, s]) => ({ size, stock: Math.max(0, parseInt(s) || 0) })),
      }));
      if (files?.length) {
        const fd = new FormData();
        Array.from(files).forEach((f) => fd.append('files', f));
        await api(`/admin/products/${p.id}/images`, { method: 'POST', body: fd });
      }
      onDone();
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <form className="card admin-card" onSubmit={submit}>
      <h2>Add to {category}</h2>
      <div className="admin-grid">
        <label className="span2">Name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Price (₹)<input required type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label>Discount
          <select value={discount} onChange={(e) => setDiscount(Number(e.target.value))}>
            {DISCOUNTS.map((d) => <option key={d} value={d}>{d === 0 ? 'No discount' : `${d}% off`}</option>)}
          </select>
          {discount > 0 && Number(price) > 0 && <span className="muted" style={{ fontSize: '.82rem' }}>Customers pay {inr(salePrice(Number(price), discount))}</span>}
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
      <div className="admin-actions">
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Create product'}</button>
        <button type="button" className="btn ghost" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

/* ───────── Existing product row ───────── */
const LOW_STOCK = 3;
const totalStock = (p: Product) => p.variants.reduce((n, v) => n + v.stock, 0);
const catOf = (p: Product) => (CATEGORIES.includes(p.category || '') ? p.category! : 'Other');

function ProductRow({ product, open, onToggle, onChange, onDelete }: { product: Product; open: boolean; onToggle: () => void; onChange: (p: Product) => void; onDelete: (id: string) => void }) {
  const [stock, setStock] = useState<Record<string, string>>(
    Object.fromEntries(product.variants.map((v) => [v.size, String(v.stock)])));
  const [newSize, setNewSize] = useState('');
  const [editName, setEditName] = useState(product.name);
  const [editPrice, setEditPrice] = useState(String(product.price));
  const [editDiscount, setEditDiscount] = useState(product.discount_percent || 0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  const del = async () => {
    setBusy(true); setMsg('');
    try { await api(`/admin/products/${product.id}`, { method: 'DELETE' }); onDelete(product.id); }
    catch (e: any) { setMsg(e.message); setBusy(false); setConfirmDel(false); }
  };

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

  const detailsChanged = editName.trim() !== product.name || Number(editPrice) !== Number(product.price) || editDiscount !== (product.discount_percent || 0);
  const detailsValid = editName.trim().length >= 2 && Number(editPrice) > 0;
  const saveDetails = () => run(() => api<Product>(`/admin/products/${product.id}`, json('PATCH', {
    name: editName.trim(), price: Number(editPrice), discount_percent: editDiscount,
  })), 'Details saved ✔');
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
      <div className="admin-sum">
        {product.images[0] ? <img className="sum-img" src={product.images[0]} alt="" /> : <div className="sum-img" />}
        <div className="sum-main">
          <div className="admin-title">{product.name} {!product.is_active && <span className="tag cancelled">Hidden</span>}</div>
          <div className="muted"><Price price={product.price} discount={product.discount_percent} /> · {totalStock(product)} in stock</div>
          <div className="chips">
            {product.variants.map((v) => (
              <span key={v.id || v.size} className={`chip${v.stock === 0 ? ' out' : v.stock <= LOW_STOCK ? ' low' : ''}`}>{v.size} <b>{v.stock}</b></span>
            ))}
          </div>
        </div>
        <button className="btn ghost sm" aria-expanded={open} onClick={onToggle}>{open ? 'Close' : 'Edit'}</button>
      </div>

      {open && <>
      <div className="admin-head">
        <div className="admin-head-actions">
          <select className="cat-select" value={CATEGORIES.includes(product.category || '') ? product.category! : ''} disabled={busy}
            onChange={(e) => run(() => api<Product>(`/admin/products/${product.id}`, json('PATCH', { category: e.target.value })), 'Category updated ✔')}>
            {!CATEGORIES.includes(product.category || '') && <option value="" disabled>Choose category</option>}
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn ghost sm" disabled={busy} onClick={toggle}>{product.is_active ? 'Hide from store' : 'Show in store'}</button>
          {confirmDel ? (
            <>
              <span>Delete forever?</span>
              <button className="btn sm" disabled={busy} onClick={del}>{busy ? 'Deleting…' : 'Yes, delete'}</button>
              <button className="btn ghost sm" disabled={busy} onClick={() => setConfirmDel(false)}>Keep</button>
            </>
          ) : (
            <button className="btn ghost sm" disabled={busy} onClick={() => setConfirmDel(true)}>Delete product</button>
          )}
        </div>
      </div>

      <div className="admin-block">
        <div className="block-title">Name, price and discount</div>
        <div className="admin-grid">
          <label className="span2">Name<input value={editName} onChange={(e) => setEditName(e.target.value)} /></label>
          <label>Price (₹)<input type="number" min="1" step="1" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} /></label>
          <label>Discount
            <select value={editDiscount} onChange={(e) => setEditDiscount(Number(e.target.value))}>
              {DISCOUNTS.map((d) => <option key={d} value={d}>{d === 0 ? 'No discount' : `${d}% off`}</option>)}
            </select>
          </label>
        </div>
        {editDiscount > 0 && Number(editPrice) > 0 && (
          <div className="muted" style={{ marginTop: 8 }}>Customers will pay <b>{inr(salePrice(Number(editPrice), editDiscount))}</b> instead of <s>{inr(Number(editPrice))}</s></div>
        )}
        <div className="admin-actions" style={{ marginTop: 12 }}>
          <button className="btn" disabled={busy || !detailsChanged || !detailsValid} onClick={saveDetails}>Save details</button>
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
      </>}
    </div>
  );
}

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api<Product[]>('/admin/products').then(setProducts).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const [tab, setTab] = useState(CATEGORIES[0]);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const all = products || [];
  const tabs = [...CATEGORIES, ...(all.some((p) => catOf(p) === 'Other') ? ['Other'] : [])];
  const inTab = all.filter((p) => catOf(p) === tab);
  const term = q.trim().toLowerCase();
  const shown = term ? inTab.filter((p) => p.name.toLowerCase().includes(term)) : inTab;
  const pieces = inTab.reduce((n, p) => n + totalStock(p), 0);
  const lowCount = inTab.filter((p) => p.variants.some((v) => v.stock <= LOW_STOCK)).length;

  const pick = (c: string) => { setTab(c); setAdding(false); setOpenId(null); setQ(''); };

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Product categories">
        {tabs.map((c) => (
          <button key={c} role="tab" aria-selected={tab === c} className={tab === c ? 'on' : ''} onClick={() => pick(c)}>
            {c} · {all.filter((p) => catOf(p) === c).length}
          </button>
        ))}
      </div>
      {err && <div className="alert err">{err}</div>}
      {!products && !err && <p className="muted">Loading…</p>}
      {products && (
        <>
          <div className="admin-bar">
            <div className="muted">{inTab.length} products · {pieces} pieces in stock{lowCount > 0 && <> · <b>{lowCount} low or out</b></>}</div>
            <div className="admin-head-actions">
              <input type="search" className="admin-search" placeholder={`Search in ${tab}`} aria-label={`Search in ${tab}`} value={q} onChange={(e) => setQ(e.target.value)} />
              {CATEGORIES.includes(tab) && !adding && <button className="btn" onClick={() => setAdding(true)}>+ Add to {tab}</button>}
            </div>
          </div>
          {adding && <NewProduct key={tab} category={tab} onDone={() => { setAdding(false); load(); }} onCancel={() => setAdding(false)} />}
          {shown.length === 0 && !adding && (
            <p className="muted">{term ? 'No product matches that search.' : `No products in ${tab} yet.`}</p>
          )}
          <div className="admin-list">
            {shown.map((p) => (
              <ProductRow key={p.id + p.variants.length + p.images.length} product={p}
                open={openId === p.id} onToggle={() => setOpenId(openId === p.id ? null : p.id)}
                onDelete={(id) => { setProducts((cur) => cur!.filter((x) => x.id !== id)); setOpenId(null); }}
                onChange={(np) => {
                  setProducts((cur) => cur!.map((x) => (x.id === np.id ? np : x)));
                  if (catOf(np) !== tab) setTab(catOf(np));
                }} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
