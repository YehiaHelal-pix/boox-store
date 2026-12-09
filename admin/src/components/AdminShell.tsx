import Link from 'next/link';
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <strong>بوكس ستور</strong>
        <nav>
          <Link href="/">الرئيسية</Link>
          <Link href="/products">المنتجات</Link>
          <Link href="/orders">الطلبات</Link>
          <Link href="/support">الدعم</Link>
        </nav>
      </aside>
      <main>{children}</main>
    </div>
  );
}
