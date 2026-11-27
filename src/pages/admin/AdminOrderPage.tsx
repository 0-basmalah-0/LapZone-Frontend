import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Button, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { confirmRefund, getAdminOrders, getOrderHistory, updateOrderStatus } from '@/services/admin';
import { getOrder } from '@/services/commerce';
import type { Order } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';
import { explain } from '@/utils/errors';
import { parseOrders } from '@/utils/parse';
import { ORDER_STATUSES, historyEntries, pageCount } from './adminView';

const knownStatuses: string[] = [...ORDER_STATUSES];

function statusTone(status: string | null): 'ok' | 'low' | 'out' | 'info' | 'neutral' {
  const value = (status ?? '').toLowerCase();
  if (value.includes('cancel') || value.includes('fail')) return 'out';
  if (value.includes('deliver') || value.includes('paid') || value.includes('complete')) return 'ok';
  if (value.includes('ship') || value.includes('pack')) return 'info';
  return 'neutral';
}

export function AdminOrderPage() {
  const { id } = useParams();
  const orderId = Number(id);
  useTitle(Number.isFinite(orderId) ? `Order ${orderId}` : 'Order');
  const [order, setOrder] = useState<Order | null>(null);
  const [history, setHistory] = useState<{ id: string; title: string; detail: string }[]>([]);
  const [status, setStatus] = useState('Packed');
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [refundBusy, setRefundBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  function applyOrder(nextOrder: Order) {
    setOrder(nextOrder);
    setStatus(nextOrder.orderStatus && knownStatuses.includes(nextOrder.orderStatus) ? nextOrder.orderStatus : knownStatuses[0]);
  }

  async function findAdminOrder(): Promise<Order | null> {
    let page = 1;
    let pages = 1;
    while (page <= pages && page <= 8) {
      const data = await getAdminOrders('', page, 20);
      const parsed = parseOrders(data);
      const found = parsed.find((item) => item.orderId === orderId);
      if (found) return found;
      pages = pageCount(data, parsed.length, 20);
      if (parsed.length === 0) break;
      page += 1;
    }
    return null;
  }

  async function load() {
    const [orderResult, historyResult] = await Promise.allSettled([
      getOrder(orderId),
      getOrderHistory(orderId),
    ]);
    if (historyResult.status === 'fulfilled') setHistory(historyEntries(historyResult.value));
    if (orderResult.status === 'fulfilled') {
      applyOrder(orderResult.value);
      setError('');
      return;
    }
    const fallback = await findAdminOrder().catch(() => null);
    if (fallback) {
      applyOrder(fallback);
      setError('');
      return;
    }
    setError(explain(orderResult.reason));
  }

  useEffect(() => {
    if (!Number.isFinite(orderId)) {
      setLoaded(true);
      return;
    }
    let cancelled = false;
    setLoaded(false);
    setOrder(null);
    setHistory([]);
    setError('');
    setNotice('');
    load().catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [orderId]);

  async function saveStatus(event: React.FormEvent) {
    event.preventDefault();
    if (statusBusy) return;
    setStatusBusy(true);
    setError('');
    setNotice('');
    try {
      await updateOrderStatus(orderId, status);
      setNotice(`Status sent as ${status}.`);
      await load();
    } catch (err) {
      setError(explain(err));
    } finally {
      setStatusBusy(false);
    }
  }

  async function refund(event: React.FormEvent) {
    event.preventDefault();
    if (refundBusy) return;
    if (reference.trim().length < 5 || reason.trim().length < 5) {
      setError('A refund needs a reference and a reason of at least 5 characters.');
      return;
    }
    setRefundBusy(true);
    setError('');
    setNotice('');
    try {
      await confirmRefund(orderId, reference.trim(), reason.trim());
      setReference('');
      setReason('');
      setNotice('Refund confirmation was sent.');
      await load();
    } catch (err) {
      setError(explain(err));
    } finally {
      setRefundBusy(false);
    }
  }

  const options = order?.orderStatus && !knownStatuses.includes(order.orderStatus)
    ? [order.orderStatus, ...knownStatuses]
    : knownStatuses;

  if (!Number.isFinite(orderId)) {
    return (
      <section className="max-w-3xl">
        <PageHeader title="Order" aside={<Link to="/admin/orders" className="text-sm font-semibold text-primary">All orders</Link>} />
        <EmptyState title="Order not found" message="That order link is not valid." />
      </section>
    );
  }

  return (
    <section className="max-w-3xl">
      <PageHeader title={`Order #${orderId}`} aside={<Link to="/admin/orders" className="text-sm font-semibold text-primary">All orders</Link>} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <div className="mb-4"><Alert tone="success">{notice}</Alert></div> : null}
      {order ? (
        <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-secondary">{formatDate(order.orderDate)}</p>
            <Badge tone={statusTone(order.orderStatus)}>{order.orderStatus || 'Unknown'}</Badge>
          </div>
          <p className="mt-3 text-sm">{order.shippingAddress || 'No shipping address was returned.'}</p>
          <p className="mt-1 text-sm text-secondary">{[order.shippingMethod, order.couponCode].filter(Boolean).join(' · ') || 'No shipping method was returned.'}</p>
          <ul className="mt-4 divide-y divide-line text-sm">
            {order.items.map((item) => (
              <li key={`${item.orderItemId}-${item.productId}`} className="flex justify-between gap-3 py-2">
                <span>{item.productName} × {item.quantity}{item.variantLabel ? ` · ${item.variantLabel}` : ''}</span>
                <span>{formatMoney(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-right font-head text-lg font-bold">{formatMoney(order.totalAmount)}</p>
          {order.payment ? <p className="mt-2 text-sm text-secondary">{order.payment.paymentMethod} · {order.payment.paymentStatus || 'No payment status'}</p> : null}
        </section>
      ) : loaded ? (
        <p className="text-sm text-secondary">This order was not in the customer order response. Status, history and refund still use the admin endpoints.</p>
      ) : <p className="text-sm text-secondary">Loading order…</p>}

      <form className="mt-6 grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:grid-cols-[1fr_auto] sm:items-end" onSubmit={(event) => void saveStatus(event)}>
        <SelectField label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          {options.map((item) => <option key={item} value={item}>{item}</option>)}
        </SelectField>
        <Button type="submit" loading={statusBusy}>Update status</Button>
      </form>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
        <h2 className="text-lg font-bold">History</h2>
        {history.length === 0 ? <p className="mt-3 text-sm text-secondary">No history entries were returned.</p> : (
          <ul className="mt-3 space-y-3 text-sm">
            {history.map((entry) => (
              <li key={entry.id}>
                <p className="font-semibold">{entry.title}</p>
                {entry.detail ? <p className="text-secondary">{entry.detail}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <form className="mt-6 grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70" onSubmit={(event) => void refund(event)}>
        <h2 className="text-lg font-bold">Confirm refund</h2>
        <TextField label="External refund reference" value={reference} onChange={(event) => setReference(event.target.value)} minLength={5} maxLength={300} />
        <TextField label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} />
        <div><Button type="submit" variant="secondary" loading={refundBusy}>Confirm refund</Button></div>
      </form>
    </section>
  );
}
