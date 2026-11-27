import { useEffect, useState } from 'react';
import { AccountNav } from '@/components/AccountNav';
import { Alert, Button, ConfirmDialog, PageHeader, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { createAddress, deleteAddress, getAddresses, setDefaultAddress, updateAddress } from '@/services/commerce';
import type { Address } from '@/types/models';
import { explain, formErrors } from '@/utils/errors';

const blank = { recipientName: '', phone: '', addressLine: '', city: '', isDefault: false };

export function AddressesPage() {
  useTitle('Addresses');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null);

  async function load() {
    setAddresses(await getAddresses());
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

  function valid() {
    return draft.recipientName.trim().length >= 2 && draft.phone.trim().length > 0 && draft.addressLine.trim().length >= 5 && draft.city.trim().length >= 2;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    if (!valid()) {
      setError('Name, phone, an address line of at least 5 characters, and a city are required.');
      return;
    }
    const body = {
      recipientName: draft.recipientName.trim(),
      phone: draft.phone.trim(),
      addressLine: draft.addressLine.trim(),
      city: draft.city.trim(),
      isDefault: draft.isDefault,
    };
    setLoading(true);
    try {
      if (editing) await updateAddress(editing, body);
      else await createAddress(body);
      setDraft(blank);
      setEditing(null);
      await load();
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function remove() {
    if (!pendingDelete) return;
    setLoading(true);
    try {
      await deleteAddress(pendingDelete.id);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setPendingDelete(null);
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function makeDefault(address: Address) {
    setError('');
    try {
      await setDefaultAddress(address.id);
      await load();
    } catch (err) {
      setError(explain(err));
    }
  }

  return (
    <section className="page-wrap py-8">
      <AccountNav />
      <PageHeader title="Addresses" subtitle="These addresses are the ones checkout can select." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ul className="space-y-3">
          {addresses.map((address) => (
            <li key={address.id} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-line/70">
              <p className="font-semibold">{address.recipientName} · {address.phone}</p>
              <p className="text-sm text-secondary">{address.addressLine}, {address.city}</p>
              {address.isDefault ? <p className="mt-1 text-xs font-semibold text-primary">Default</p> : null}
              <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
                <button type="button" className="text-primary" onClick={() => { setEditing(address.id); setDraft(address); }}>Edit</button>
                {!address.isDefault ? <button type="button" className="text-primary" onClick={() => void makeDefault(address)}>Make default</button> : null}
                <button type="button" className="text-danger" onClick={() => setPendingDelete(address)}>Delete</button>
              </div>
            </li>
          ))}
          {initialLoading ? <li className="text-sm text-secondary">Loading addresses…</li> : null}
          {!initialLoading && addresses.length === 0 ? <li className="text-sm text-secondary">No saved addresses yet.</li> : null}
        </ul>
        <form className="h-fit space-y-3 rounded-2xl bg-white p-5 shadow-card ring-1 ring-line/70" onSubmit={(event) => void submit(event)}>
          <h2 className="text-lg font-bold">{editing ? 'Edit address' : 'New address'}</h2>
          <TextField label="Recipient name" value={draft.recipientName} onChange={(event) => setDraft({ ...draft, recipientName: event.target.value })} error={fields.recipientname} required />
          <TextField label="Phone" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} error={fields.phone} required />
          <TextField label="Address line" value={draft.addressLine} onChange={(event) => setDraft({ ...draft, addressLine: event.target.value })} error={fields.addressline} required />
          <TextField label="City" value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} error={fields.city} required />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.isDefault} onChange={(event) => setDraft({ ...draft, isDefault: event.target.checked })} />
            Default address
          </label>
          <Button type="submit" loading={loading}>{editing ? 'Save address' : 'Add address'}</Button>
          {editing ? <button type="button" className="ml-3 text-sm font-semibold text-secondary" onClick={() => { setEditing(null); setDraft(blank); }}>Cancel</button> : null}
        </form>
      </div>
      <ConfirmDialog open={!!pendingDelete} title="Delete address?" message="This removes the address from your account." confirmLabel="Delete" danger loading={loading} onConfirm={() => void remove()} onClose={() => { if (!loading) setPendingDelete(null); }} />
    </section>
  );
}
