import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AccountNav } from '@/components/AccountNav';
import { Alert, Badge, EmptyState, PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { getMyOrders } from '@/services/commerce';
import type { Order } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';
import { explain } from '@/utils/errors';

function statusTone(status: string | null): 'ok' | 'low' | 'out' | 'info' | 'neutral' {
  const value = (status ?? '').toLowerCase();
  if (value.includes('cancel') || value.includes('fail')) return 'out';
  if (value.includes('deliver') || value.includes('paid') || value.includes('complete')) return 'ok';
  if (value.includes('ship') || value.includes('pack')) return 'info';
  return 'neutral';
}

export function OrdersPage() {
  useTitle('Orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMyOrders().then((list) => {
      if (!cancelled) setOrders(list);
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="page-wrap py-8">
      <AccountNav />
      <PageHeader title="Your orders" subtitle="Track status, open an invoice, or finish a mock payment." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <p className="text-sm text-secondary">Loading orders…</p> : null}
      {!loading && !error && orders.length === 0 ? (
        <EmptyState title="No orders yet" message="When you place an order it will show up here." action={<Link to="/products" className="font-semibold text-primary">Shop laptops</Link>} />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.orderId} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-line/70 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="font-head text-lg font-bold">Order #{order.orderId}</p>
                <p className="text-sm text-secondary">{formatDate(order.orderDate)} · {formatMoney(order.totalAmount)}</p>
                <div className="mt-2"><Badge tone={statusTone(order.orderStatus)}>{order.orderStatus || 'Unknown'}</Badge></div>
              </div>
              <Link to={`/orders/${order.orderId}`} className="mt-3 inline-block text-sm font-semibold text-primary sm:mt-0">View order</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
