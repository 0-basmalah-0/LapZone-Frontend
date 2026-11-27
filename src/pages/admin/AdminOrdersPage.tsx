import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, PageHeader, Pagination } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { getAdminOrders } from '@/services/admin';
import type { Order } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';
import { explain } from '@/utils/errors';
import { parseOrders } from '@/utils/parse';
import { ORDER_STATUSES, pageCount } from './adminView';

const statuses = ['', ...ORDER_STATUSES];

function statusTone(status: string | null): 'ok' | 'low' | 'out' | 'info' | 'neutral' {
  const value = (status ?? '').toLowerCase();
  if (value.includes('cancel') || value.includes('fail')) return 'out';
  if (value.includes('deliver') || value.includes('paid') || value.includes('complete')) return 'ok';
  if (value.includes('ship') || value.includes('pack')) return 'info';
  return 'neutral';
}

export function AdminOrdersPage() {
  useTitle('Admin orders');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAdminOrders(status, page, 10).then((data) => {
      if (cancelled) return;
      const parsed = parseOrders(data);
      setOrders(parsed);
      setTotalPages(pageCount(data, parsed.length, 10));
      setError('');
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [status, page]);

  return (
    <section>
      <PageHeader title="Orders" subtitle="Filter uses the status query on the admin orders list." />
      <div className="mb-4 flex flex-wrap gap-2">
        {statuses.map((item) => (
          <Button key={item || 'all'} type="button" variant={status === item ? 'primary' : 'secondary'} onClick={() => { setStatus(item); setPage(1); }}>
            {item || 'All'}
          </Button>
        ))}
      </div>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading && orders.length === 0 ? <p className="text-sm text-secondary">Loading orders…</p> : null}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
        <table className="min-w-[40rem] w-full text-left text-sm">
          <thead className="text-xs uppercase text-muted"><tr><th className="p-3">Order</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Total</th><th className="p-3"></th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.orderId} className="border-t border-line">
                <td className="p-3 font-semibold">#{order.orderId}</td>
                <td className="p-3">{formatDate(order.orderDate)}</td>
                <td className="p-3"><Badge tone={statusTone(order.orderStatus)}>{order.orderStatus || 'Unknown'}</Badge></td>
                <td className="p-3">{formatMoney(order.totalAmount)}</td>
                <td className="p-3 text-right"><Link to={`/admin/orders/${order.orderId}`} className="font-semibold text-primary">Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && !loading ? <p className="p-4 text-sm text-secondary">No orders matched this filter.</p> : null}
      </div>
      <div className="mt-4"><Pagination page={page} totalPages={totalPages} onPage={setPage} /></div>
    </section>
  );
}
