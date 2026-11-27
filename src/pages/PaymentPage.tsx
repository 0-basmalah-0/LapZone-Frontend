
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, PageHeader, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { confirmMockPayment, getOrder, getPayment } from '@/services/commerce';
import type { Order, PaymentInfo } from '@/types/models';
import { formatMoney } from '@/utils/format';
import { explain } from '@/utils/errors';
import { isPaidStatus } from '@/utils/parse';

export function PaymentPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [holder, setHolder] = useState('');
  const [card, setCard] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  useTitle('Mock payment');

  useEffect(() => {
    if (!Number.isFinite(orderId)) {
      setInitialLoading(false);
      return;
    }

    let cancelled = false;

    setInitialLoading(true);
    setLoadError('');
    setError('');
    setOrder(null);
    setPayment(null);

    Promise.all([
      getOrder(orderId),
      getPayment(orderId).catch(() => null),
    ])
      .then(([nextOrder, nextPayment]) => {
        if (cancelled) return;

        setOrder(nextOrder);
        setPayment(nextPayment ?? nextOrder.payment);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(explain(err));
      })
      .finally(() => {
        if (!cancelled) setInitialLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const paid = isPaidStatus(payment?.paymentStatus);
  const method = payment?.paymentMethod ?? order?.payment?.paymentMethod;

  async function confirm(status: 'Paid' | 'Failed') {
    setError('');

    if (status === 'Paid') {
      const digits = card.replace(/\s/g, '');

      if (
        holder.trim().length < 2 ||
        !/^\d{16}$/.test(digits) ||
        !/^\d{2}\/\d{2}$/.test(expiry) ||
        !/^\d{3}$/.test(cvv)
      ) {
        setError(
          'Enter a name, 16 digits, an expiry like 12/28, and a 3-digit code. These stay in the browser.'
        );
        return;
      }
    }

    if (!payment?.transactionID) {
      setError('Payment transaction details are missing. Please reload the page.');
      return;
    }

    setLoading(true);

    try {
      await confirmMockPayment(
        orderId,
        payment.transactionID,
        status
      );

      navigate(`/orders/${orderId}/confirmation`);
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  if (!Number.isFinite(orderId)) {
    return <p className="page-wrap py-10">That payment link is not valid.</p>;
  }

  return (
    <section className="page-wrap max-w-xl py-8">
      <PageHeader
        title="Mock payment"
        subtitle={`Order #${orderId}${order ? ` · ${formatMoney(order.totalAmount)}` : ''}`}
      />

      {initialLoading ? (
        <p className="mt-4 text-sm text-secondary">
          Loading payment details…
        </p>
      ) : loadError ? (
        <div className="mt-4 space-y-3">
          <Alert tone="error">{loadError}</Alert>
          <Link
            to="/orders"
            className="inline-block text-sm font-semibold text-primary"
          >
            Back to orders
          </Link>
        </div>
      ) : paid ? (
        <div className="mt-4 space-y-3">
          <Alert tone="success">
            This order is already marked paid.
          </Alert>
          <Link
            to={`/orders/${orderId}`}
            className="font-semibold text-primary"
          >
            View order
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-line/70">
          {error ? <Alert tone="error">{error}</Alert> : null}

          <Alert tone="info">
            Card fields are checked in the browser only. The server receives
            the order id, a mock transaction id, and a status of Paid or Failed.
          </Alert>

          {method && method !== 'MockOnline' ? (
            <Alert tone="warning">
              This order uses {method}. You can still send a mock confirmation
              if the payment is open.
            </Alert>
          ) : null}

          <TextField
            label="Name on card"
            value={holder}
            onChange={(event) => setHolder(event.target.value)}
            autoComplete="cc-name"
          />

          <TextField
            label="Card number"
            inputMode="numeric"
            value={card}
            onChange={(event) => setCard(event.target.value)}
            autoComplete="off"
            placeholder="16 digits"
          />

          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Expiry"
              value={expiry}
              onChange={(event) => setExpiry(event.target.value)}
              placeholder="MM/YY"
              autoComplete="off"
            />

            <TextField
              label="CVV"
              value={cvv}
              onChange={(event) => setCvv(event.target.value)}
              autoComplete="off"
            />
          </div>

          <Button
            type="button"
            className="w-full"
            loading={loading}
            onClick={() => void confirm('Paid')}
          >
            Pay now
          </Button>

          <Button
            type="button"
            variant="danger"
            className="w-full"
            loading={loading}
            onClick={() => void confirm('Failed')}
          >
            Simulate a failed payment
          </Button>
        </div>
      )}
    </section>
  );
}
