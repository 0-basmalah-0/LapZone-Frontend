import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AccountNav } from '@/components/AccountNav';
import { Alert, Badge, Button, ConfirmDialog, EmptyState, PageHeader, Price } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { cancelOrder, downloadInvoicePdf, getInvoiceDetails, getOrder, getPayment } from '@/services/commerce';
import type { Order, PaymentInfo } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';
import { explain } from '@/utils/errors';
import { asRecord, isPaidStatus } from '@/utils/parse';

function statusTone(status: string | null): 'ok' | 'low' | 'out' | 'info' | 'neutral' {
  const value = (status ?? '').toLowerCase();
  if (value.includes('cancel') || value.includes('fail')) return 'out';
  if (value.includes('deliver') || value.includes('paid') || value.includes('complete')) return 'ok';
  if (value.includes('ship') || value.includes('pack')) return 'info';
  return 'neutral';
}

export function OrderDetailsPage({ confirmation = false }: { confirmation?: boolean }) {
  const { id } = useParams();
  const orderId = Number(id);
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [invoice, setInvoice] = useState<unknown>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  useTitle(confirmation ? 'Order confirmation' : `Order ${Number.isFinite(orderId) ? orderId : ''}`);

  useEffect(() => {
    if (!Number.isFinite(orderId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setOrder(null);
    setPayment(null);
    setInvoice(null);
    setError('');
    Promise.all([
      getOrder(orderId),
      getPayment(orderId).catch(() => null),
      getInvoiceDetails(orderId).catch(() => null),
    ]).then(([nextOrder, nextPayment, nextInvoice]) => {
      if (cancelled) return;
      setOrder(nextOrder);
      setPayment(nextPayment ?? nextOrder.payment);
      setInvoice(nextInvoice);
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [orderId]);

  async function cancel() {
    setBusy(true);
    try {
      await cancelOrder(orderId);
      setOrder(await getOrder(orderId));
      setConfirmCancel(false);
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    setBusy(true);
    try {
      const blob = await downloadInvoicePdf(orderId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lapzone-invoice-${orderId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  }

  if (!Number.isFinite(orderId)) {
    return <div className="page-wrap py-10"><EmptyState title="Order not found" message="That order link is not valid." /></div>;
  }

  const paid = isPaidStatus(payment?.paymentStatus) || isPaidStatus(order?.payment?.paymentStatus);
  const method = payment?.paymentMethod ?? order?.payment?.paymentMethod;
  const invoiceRecord = asRecord(invoice);
  const status = (order?.orderStatus ?? '').toLowerCase();
  const canCancel = !!order && !status.includes('cancel') && !status.includes('deliver');

  return (
    <section className="page-wrap py-8">
      <AccountNav />
      {confirmation ? <Alert tone="success">Order #{orderId} was placed. The totals below come from the server.</Alert> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}
      {loading ? <p className="mt-4 text-sm text-secondary">Loading order…</p> : null}
      {order ? (
        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_18rem]">
          <div className="space-y-4">
            <PageHeader title={confirmation ? 'Order confirmed' : `Order #${order.orderId}`} subtitle={formatDate(order.orderDate)} aside={<Badge tone={statusTone(order.orderStatus)}>{order.orderStatus || 'Unknown'}</Badge>} />
            <ul className="divide-y divide-line rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
              {order.items.map((item) => (
                <li key={`${item.orderItemId}-${item.productId}`} className="flex justify-between gap-3 px-4 py-3 text-sm">
                  <span>
                    <span className="font-semibold">{item.productName}</span>
                    {item.variantLabel ? <span className="block text-muted">{item.variantLabel}</span> : null}
                    <span className="block text-secondary">Qty {item.quantity}</span>
                  </span>
                  <Price value={item.unitPrice * item.quantity} className="text-sm" />
                </li>
              ))}
              {order.items.length === 0 ? <li className="px-4 py-3 text-sm text-muted">Line items were not included in this response.</li> : null}
            </ul>
            {invoiceRecord ? (
              <section className="rounded-2xl bg-white p-4 text-sm shadow-soft ring-1 ring-line/70">
                <h2 className="font-bold">Invoice details</h2>
                <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                  {Object.entries(invoiceRecord).filter(([, value]) => typeof value === 'string' || typeof value === 'number').map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-xs uppercase text-muted">{key}</dt>
                      <dd>{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
          <aside className="h-fit space-y-3 rounded-2xl bg-white p-5 shadow-card ring-1 ring-line/70">
            <Row label="Subtotal" value={order.subtotal} />
            <Row label="Discount" value={order.discountAmount} />
            <Row label="Tax" value={order.taxAmount} />
            <Row label="Shipping" value={order.shippingCost} />
            <p className="flex justify-between border-t border-line pt-3 font-bold"><span>Total</span><Price value={order.totalAmount} /></p>
            <p className="text-sm text-secondary">{order.shippingMethod || 'Shipping'} · {order.shippingAddress || 'Address on file'}</p>
            {order.couponCode ? <p className="text-sm">Coupon {order.couponCode}</p> : null}
            <p className="text-sm">Payment: {method || '—'} · {payment?.paymentStatus || order.payment?.paymentStatus || '—'}</p>
            {method === 'MockOnline' && !paid ? <Link to={`/orders/${order.orderId}/pay`} className="block"><Button type="button" className="w-full">Complete mock payment</Button></Link> : null}
            <Button type="button" variant="secondary" className="w-full" loading={busy} onClick={() => void download()}>Download invoice PDF</Button>
            {canCancel ? <Button type="button" variant="danger" className="w-full" onClick={() => setConfirmCancel(true)}>Cancel order</Button> : null}
            <Link to="/orders" className="block text-center text-sm font-semibold text-primary">All orders</Link>
          </aside>
        </div>
      ) : null}
      <ConfirmDialog open={confirmCancel} title="Cancel this order?" message="The server decides whether this status can still be cancelled." confirmLabel="Cancel order" danger loading={busy} onConfirm={() => void cancel()} onClose={() => setConfirmCancel(false)} />
    </section>
  );
}

function Row({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  return <p className="flex justify-between text-sm"><span>{label}</span><span>{formatMoney(value)}</span></p>;
}
