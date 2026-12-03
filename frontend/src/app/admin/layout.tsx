'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import RequireAuth from '@/components/RequireAuth';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <RequireAuth admin>
      <h1>Admin panel</h1>
      <div className="tabs">
        <Link href="/admin/orders" className={path.startsWith('/admin/orders') ? 'on' : ''}>Orders</Link>
        <Link href="/admin/products" className={path.startsWith('/admin/products') ? 'on' : ''}>Products & stock</Link>
      </div>
      {children}
    </RequireAuth>
  );
}
