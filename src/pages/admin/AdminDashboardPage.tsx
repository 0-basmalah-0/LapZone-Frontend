import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { getDashboard, getLowStock } from '@/services/admin';
import { listFrom, parseProduct } from '@/utils/parse';
import { explain } from '@/utils/errors';
import { statCards } from './adminView';

export function AdminDashboardPage() {
  useTitle('Admin dashboard');
  const [stats, setStats] = useState<{ label: string; value: string }[]>([]);
  const [lowStock, setLowStock] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([getDashboard(), getLowStock().catch(() => [])]).then(([dashboard, stock]) => {
      if (cancelled) return;
      setStats(statCards(dashboard));
      const products = listFrom(stock, ['products', 'items', 'data']).map(parseProduct).filter((item) => !!item);
      setLowStock(products.map((item) => `${item.productName} · ${item.stockQuantity} left`));
      setError('');
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <section>
      <PageHeader title="Dashboard" subtitle="Figures come from the admin dashboard response." aside={<Link to="/admin/products/new" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white">Add product</Link>} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <p className="text-sm text-secondary">Loading dashboard…</p> : null}
      {!loading && !error && stats.length === 0 ? <p className="text-sm text-secondary">No dashboard metrics were returned.</p> : null}
      {stats.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article key={stat.label} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-line/70">
              <p className="text-xs uppercase tracking-wide text-muted">{stat.label}</p>
              <p className="mt-2 font-head text-2xl font-extrabold">{stat.value}</p>
            </article>
          ))}
        </div>
      ) : null}
      <section className="mt-8 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Low stock</h2>
          <Link to="/admin/stock" className="text-sm font-semibold text-primary">Manage stock</Link>
        </div>
        {lowStock.length === 0 ? <p className="mt-3 text-sm text-secondary">No low-stock products were returned.</p> : (
          <ul className="mt-3 space-y-2 text-sm">{lowStock.map((line) => <li key={line}>{line}</li>)}</ul>
        )}
      </section>
    </section>
  );
}
