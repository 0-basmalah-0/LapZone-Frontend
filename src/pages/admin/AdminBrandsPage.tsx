import { useEffect, useState } from 'react';
import { Alert, Button, ConfirmDialog, PageHeader, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { createBrand, deleteBrand, getAdminBrands, updateBrand } from '@/services/admin';
import { invalidateCatalogMeta } from '@/services/catalog';
import type { Brand } from '@/types/models';
import { explain } from '@/utils/errors';
import { listFrom, parseBrand } from '@/utils/parse';

export function AdminBrandsPage() {
  useTitle('Admin brands');
  const [brands, setBrands] = useState<Brand[]>([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pending, setPending] = useState<Brand | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  async function load() {
    const data = await getAdminBrands();
    const list = Array.isArray(data) ? data : listFrom(data, ['brands', 'items', 'data']);
    setBrands(list.map(parseBrand).filter((item): item is Brand => !!item));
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

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const brandName = name.trim();
    if (brandName.length < 2) {
      setError('Enter a brand name of at least 2 characters.');
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    try {
      if (editingId) await updateBrand(editingId, brandName);
      else await createBrand(brandName);
      invalidateCatalogMeta();
      setName('');
      setEditingId(null);
      setNotice(editingId ? 'Brand updated.' : 'Brand created.');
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
      await deleteBrand(pending.brandId);
      invalidateCatalogMeta();
      setPending(null);
      if (editingId === pending.brandId) {
        setEditingId(null);
        setName('');
      }
      await load();
    } catch (err) {
      setPending(null);
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <PageHeader title="Brands" subtitle="Names are saved through the admin brands endpoints." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <div className="mt-3"><Alert tone="success">{notice}</Alert></div> : null}
      <form className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:flex-row sm:items-end" onSubmit={(event) => void save(event)}>
        <div className="min-w-0 flex-1">
          <TextField label="Brand name" value={name} onChange={(event) => setName(event.target.value)} required />
        </div>
        <Button type="submit" loading={loading}>{editingId ? 'Save brand' : 'Add brand'}</Button>
        {editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setName(''); }}>Cancel</Button> : null}
      </form>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
        {brands.map((brand) => (
          <li key={brand.brandId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="font-semibold">{brand.brandName}</span>
            <span className="space-x-3">
              <button type="button" className="font-semibold text-primary" onClick={() => { setEditingId(brand.brandId); setName(brand.brandName); }}>Edit</button>
              <button type="button" className="font-semibold text-danger" onClick={() => setPending(brand)}>Delete</button>
            </span>
          </li>
        ))}
        {initialLoading ? <li className="px-4 py-6 text-sm text-secondary">Loading brands…</li> : null}
        {!initialLoading && brands.length === 0 ? <li className="px-4 py-6 text-sm text-secondary">No brands were returned.</li> : null}
      </ul>
      <ConfirmDialog open={!!pending} title="Delete brand?" message={pending ? `Delete ${pending.brandName}? The server may reject a brand that still has products.` : ''} confirmLabel="Delete" danger loading={loading} onConfirm={() => void remove()} onClose={() => { if (!loading) setPending(null); }} />
    </section>
  );
}
