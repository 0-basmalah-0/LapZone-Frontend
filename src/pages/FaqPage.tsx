import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';

const items = [
  { id: 'orders', title: 'How do I track an order?', body: 'Sign in and open Track order. Each order shows the status returned by the API, plus invoice details when the server provides them.' },
  { id: 'delivery', title: 'How does delivery work?', body: 'Checkout offers Standard or Express shipping. The shipping cost on the confirmation is the amount the server calculated. LapZone does not invent a delivery fee in the browser.' },
  { id: 'payment', title: 'Which payment methods are available?', body: 'Cash on delivery, or the mock online payment. The mock form checks a card shape locally and then sends only an order id, a transaction id, and Paid or Failed.' },
  { id: 'returns', title: 'How do returns work?', body: 'Read the return and refund policy. If an order can be cancelled, the order page sends that request to the server. Refunds are confirmed by staff.' },
  { id: 'account', title: 'What is saved on my account?', body: 'Your profile, password, delivery addresses, cart and orders are stored by the API. The wishlist and compare list stay in this browser.' },
  { id: 'coupons', title: 'Where do I enter a coupon?', body: 'On checkout. The server accepts or rejects the code. A code that works in a prototype is not guaranteed to exist in the live catalog.' },
];

export function FaqPage() {
  useTitle('Help');
  return (
    <section className="page-wrap max-w-3xl py-10">
      <PageHeader title="Help center" subtitle="Answers for shopping, delivery, payment and your account." />
      <div className="space-y-3">
        {items.map((item) => (
          <details key={item.id} id={item.id} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-line/70" open>
            <summary className="cursor-pointer font-head text-lg font-bold">{item.title}</summary>
            <p className="mt-2 text-sm leading-6 text-secondary">{item.body}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm">
        <Link className="font-semibold text-primary" to="/legal/return-refund-policy">Returns and refunds</Link>
        <span className="mx-2 text-muted">·</span>
        <Link className="font-semibold text-primary" to="/contact">Contact</Link>
      </p>
    </section>
  );
}
