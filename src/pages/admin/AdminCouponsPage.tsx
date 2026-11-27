import { useEffect, useState } from 'react';
import { Alert, Button, ConfirmDialog, PageHeader, SelectField, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { createCoupon, deleteCoupon, getCoupons, updateCoupon, type CouponInput } from '@/services/admin';
import { explain } from '@/utils/errors';
import { formatDate, formatMoney } from '@/utils/format';
import { parseCoupons, type CouponRow } from './adminView';

const blank: CouponInput = {
  code: '',
  discountType: 'Percentage',
  discountValue: 10,
  minimumOrderAmount: 0,
  usageLimit: null,
  isActive: true,
};

function toInputDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIso(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function AdminCouponsPage() {
  useTitle('Admin coupons');
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [form, setForm] = useState<CouponInput>(blank);
  const [start, setStart] = useState('');
  const [expiry, setExpiry] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pending, setPending] = useState<CouponRow | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  async function load() {
    setCoupons(parseCoupons(await getCoupons()));
  }

  useEffect(() => {
    let cancelled = false;
    setInitialLoading(true);
    load()
      .catch((err: unknown) => {
        if (!cancelled) setError(explain(err));
      })
      .finally(() => {
        if (!cancelled) setInitialLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  function reset() {
    setForm(blank);
    setStart('');
    setExpiry('');
    setEditingId(null);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const code = form.code.trim();
    if (code.length < 3 || form.discountValue < 0.01) {
      setError('A coupon needs a code of at least 3 characters and a discount of at least 0.01.');
      return;
    }
    if (form.discountType === 'Percentage' && form.discountValue > 100) {
      setError('A percentage discount cannot be more than 100.');
      return;
    }
    const body: CouponInput = {
      code,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minimumOrderAmount: Number(form.minimumOrderAmount) || 0,
      startDate: toIso(start),
      expiryDate: toIso(expiry),
      usageLimit: form.usageLimit && form.usageLimit > 0 ? Number(form.usageLimit) : null,
      isActive: form.isActive,
    };
    setLoading(true);
    setError('');
    setNotice('');
    try {
      if (editingId) await updateCoupon(editingId, body);
      else await createCoupon(body);
      setNotice(editingId ? 'Coupon updated.' : 'Coupon created.');
      reset();
      await load();
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function remove() {
    if (!pending) return;
    setLoading(true);
    setError('');
    try {
      await deleteCoupon(pending.couponId);
      if (editingId === pending.couponId) reset();
      setPending(null);
      await load();
    } catch (err) {
      setPending(null);
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  function edit(coupon: CouponRow) {
    setEditingId(coupon.couponId);
    setForm({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minimumOrderAmount: coupon.minimumOrderAmount,
      usageLimit: coupon.usageLimit,
      isActive: coupon.isActive,
    });
    setStart(toInputDate(coupon.startDate));
    setExpiry(toInputDate(coupon.expiryDate));
  }

  return (
    <section>
      <PageHeader title="Coupons" subtitle="Discount type is Percentage or Fixed, matching the coupon contract." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <div className="mt-3"><Alert tone="success">{notice}</Alert></div> : null}
      <form className="mt-4 grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:grid-cols-2" onSubmit={(event) => void save(event)}>
        <TextField label="Code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} minLength={3} maxLength={50} required />
        <SelectField label="Discount type" value={form.discountType} onChange={(event) => setForm({ ...form, discountType: event.target.value === 'Fixed' ? 'Fixed' : 'Percentage' })}>
          <option value="Percentage">Percentage</option>
          <option value="Fixed">Fixed</option>
        </SelectField>
        <TextField label="Discount value" type="number" min="0.01" step="0.01" value={form.discountValue} onChange={(event) => setForm({ ...form, discountValue: Number(event.target.value) })} required />
        <TextField label="Minimum order" type="number" min="0" step="0.01" value={form.minimumOrderAmount ?? 0} onChange={(event) => setForm({ ...form, minimumOrderAmount: Number(event.target.value) })} />
        <TextField label="Starts" type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} />
        <TextField label="Expires" type="datetime-local" value={expiry} onChange={(event) => setExpiry(event.target.value)} />
        <TextField label="Usage limit" type="number" min="1" step="1" value={form.usageLimit ?? ''} onChange={(event) => setForm({ ...form, usageLimit: event.target.value ? Number(event.target.value) : null })} hint="Leave empty for no limit." />
        <label className="flex items-end gap-2 pb-2 text-sm font-medium">
          <input type="checkbox" checked={form.isActive !== false} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
          Active
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" loading={loading}>{editingId ? 'Save coupon' : 'Add coupon'}</Button>
          {editingId ? <Button type="button" variant="secondary" onClick={reset}>Cancel</Button> : null}
        </div>
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
        <table className="min-w-[40rem] w-full text-left text-sm">
          <thead className="text-xs uppercase text-muted"><tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Expires</th><th className="p-3">Active</th><th className="p-3"></th></tr></thead>
          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon.couponId} className="border-t border-line">
                <td className="p-3 font-semibold">{coupon.code}</td>
                <td className="p-3">{coupon.discountType === 'Percentage' ? `${coupon.discountValue}%` : formatMoney(coupon.discountValue)}</td>
                <td className="p-3">{formatDate(coupon.expiryDate)}</td>
                <td className="p-3">{coupon.isActive ? 'Yes' : 'No'}</td>
                <td className="p-3 text-right">
                  <button type="button" className="font-semibold text-primary" onClick={() => edit(coupon)}>Edit</button>
                  <button type="button" className="ml-3 font-semibold text-danger" onClick={() => setPending(coupon)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {initialLoading ? <p className="p-4 text-sm text-secondary">Loading coupons…</p> : null}
        {!initialLoading && coupons.length === 0 ? <p className="p-4 text-sm text-secondary">No coupons were returned.</p> : null}
      </div>
      <ConfirmDialog open={!!pending} title="Delete coupon?" message={pending ? `Delete ${pending.code}?` : ''} confirmLabel="Delete" danger loading={loading} onConfirm={() => void remove()} onClose={() => { if (!loading) setPending(null); }} />
    </section>
  );
}
