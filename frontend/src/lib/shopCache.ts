import { api } from '@/lib/api';
import type { Product } from '@/lib/types';

// Keeps the shop list and the shopper's filters in memory while they browse, so pressing Back
// shows the shop instantly at full height (no empty page, no scroll jump) and refreshes quietly.
let list: Product[] | null = null;
export const shopUi = { cat: 'All', q: '', sort: 'new' };

export const cachedList = () => list;
export const cachedProduct = (id: string) => list?.find((p) => p.id === id) ?? null;

export async function fetchList(): Promise<Product[]> {
  list = await api<Product[]>('/products');
  return list;
}

export async function fetchProduct(id: string): Promise<Product> {
  const p = await api<Product>(`/products/${id}`);
  if (list) list = list.map((x) => (x.id === id ? p : x));
  return p;
}
