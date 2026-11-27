import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, EmptyState, PageHeader, Price, SelectField, TextField } from '@/components/ui';
import { useCart } from '@/context/CartContext';
import { useTitle } from '@/hooks/useTitle';
import { checkout, createAddress, getAddresses } from '@/services/commerce';
import type { Address, PaymentMethod, ShippingMethod } from '@/types/models';
import { explain, formErrors } from '@/utils/errors';

const emptyAddress = { recipientName: '', phone: '', addressLine: '', city: '', isDefault: true };

export function CheckoutPage() {
  useTitle('Checkout');
  const cart = useCart();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<number | ''>('');
  const [draft, setDraft] = useState(emptyAddress);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('Standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [couponCode, setCouponCode] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAddresses().then((list) => {
      if (cancelled) return;
      setAddresses(list);
      const preferred = list.find((item) => item.isDefault) ?? list[0];
      if (preferred) setAddressId(preferred.id);
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => { cancelled = true; };
  }, []);

  async function place(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    if (cart.lines.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    setLoading(true);
    try {
      let selected = addressId;
      if (!selected) {
        if (draft.recipientName.trim().length < 2 || draft.addressLine.trim().length < 5 || draft.city.trim().length < 2 || !draft.phone.trim()) {
          setError('Add a delivery address before placing the order.');
          setLoading(false);
          return;
        }
        await createAddress({
          recipientName: draft.recipientName.trim(),
          phone: draft.phone.trim(),
          addressLine: draft.addressLine.trim(),
          city: draft.city.trim(),
          isDefault: true,
        });
        const list = await getAddresses();
        setAddresses(list);
        const created = list.find((item) => item.addressLine === draft.addressLine.trim()) ?? list[list.length - 1];
        if (!created) throw new Error('The address was saved, but it could not be selected.');
        selected = created.id;
        setAddressId(created.id);
      }
      const result = await checkout({
        addressID: Number(selected),
        shippingMethod,
        paymentMethod,
        couponCode: couponCode.trim() || null,
      });
      await cart.refresh();
      if (!result.orderId) {
        navigate('/orders');
        return;
      }
      navigate(paymentMethod === 'MockOnline' ? `/orders/${result.orderId}/pay` : `/orders/${result.orderId}/confirmation`);
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  if (!ready || (cart.loading && cart.lines.length === 0)) return <p className="text-sm text-secondary">Loading checkout…</p>;
  if (cart.lines.length === 0) {
    return (
      <div className="space-y-4">
        {cart.error ? <Alert tone="error">{cart.error}</Alert> : null}
        <EmptyState title="Nothing to check out" message="Add a laptop to the cart first." action={<Link to="/products" className="font-semibold text-primary">Shop laptops</Link>} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Checkout" subtitle="Shipping, tax and the coupon are confirmed by the server." />
      <form className="grid gap-6 lg:grid-cols-[1fr_20rem]" onSubmit={(event) => void place(event)}>
        <div className="space-y-4">
          {cart.error ? <Alert tone="error">{cart.error}</Alert> : null}
          {error ? <Alert tone="error">{error}</Alert> : null}
          <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Delivery address</h2>
            {addresses.length > 0 ? (
              <div className="mt-3 space-y-2">
                {addresses.map((address) => (
                  <label key={address.id} className="flex cursor-pointer gap-3 rounded-xl border border-line p-3">
                    <input type="radio" name="address" checked={addressId === address.id} onChange={() => setAddressId(address.id)} />
                    <span className="text-sm">
                      <span className="block font-semibold">{address.recipientName} · {address.phone}</span>
                      <span className="text-secondary">{address.addressLine}, {address.city}</span>
                      {address.isDefault ? <span className="ml-2 text-xs font-semibold text-primary">Default</span> : null}
                    </span>
                  </label>
                ))}
                <button type="button" className="text-sm font-semibold text-primary" onClick={() => setAddressId('')}>Use a new address</button>
              </div>
            ) : null}
            {addressId === '' ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <TextField label="Recipient name" value={draft.recipientName} onChange={(event) => setDraft({ ...draft, recipientName: event.target.value })} error={fields.recipientname} required />
                <TextField label="Phone" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} error={fields.phone} required />
                <TextField label="Address line" className="sm:col-span-2" value={draft.addressLine} onChange={(event) => setDraft({ ...draft, addressLine: event.target.value })} error={fields.addressline} required />
                <TextField label="City" value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} error={fields.city} required />
              </div>
            ) : null}
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Shipping and payment</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <SelectField label="Shipping method" value={shippingMethod} onChange={(event) => setShippingMethod(event.target.value as ShippingMethod)}>
                <option value="Standard">Standard</option>
                <option value="Express">Express</option>
              </SelectField>
              <SelectField label="Payment method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
                <option value="COD">Cash on delivery</option>
                <option value="MockOnline">Mock online payment</option>
              </SelectField>
              <TextField label="Coupon code" value={couponCode} onChange={(event) => setCouponCode(event.target.value)} hint="Optional. The server accepts or rejects it." error={fields.couponcode} />
            </div>
          </section>
        </div>
        <aside className="h-fit rounded-2xl bg-white p-5 shadow-card ring-1 ring-line/70">
          <h2 className="text-lg font-bold">Order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {cart.lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-3">
                <span>{line.quantity} × {line.name}</span>
                <Price value={line.unitPrice * line.quantity} className="text-sm" />
              </li>
            ))}
          </ul>
          <p className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span>Subtotal</span><Price value={cart.subtotal} /></p>
          <Button type="submit" className="mt-5 w-full" loading={loading}>Place order</Button>
        </aside>
      </form>
    </div>
  );
}
