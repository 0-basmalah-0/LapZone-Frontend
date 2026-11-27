import { useEffect, useState } from 'react';
import { Alert, Button, ConfirmDialog, PageHeader, SelectField, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { createCategory, createSubcategory, deleteCategory, getAdminCategories, updateCategory } from '@/services/admin';
import { invalidateCatalogMeta } from '@/services/catalog';
import type { Category } from '@/types/models';
import { explain } from '@/utils/errors';
import { listFrom, parseCategory } from '@/utils/parse';

export function AdminCategoriesPage() {
  useTitle('Admin categories');
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pending, setPending] = useState<Category | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  async function load() {
    const data = await getAdminCategories();
    const list = Array.isArray(data) ? data : listFrom(data, ['categories', 'items', 'data']);
    setCategories(list.map(parseCategory).filter((item): item is Category => !!item));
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

  function parentName(id: number | null) {
    if (!id) return 'Top level';
    return categories.find((item) => item.categoryId === id)?.categoryName ?? `Category ${id}`;
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const categoryName = name.trim();
    if (categoryName.length < 2) {
      setError('Enter a category name of at least 2 characters.');
      return;
    }
    const parent = parentId ? Number(parentId) : null;
    if (editingId && parent === editingId) {
      setError('A category cannot be its own parent.');
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    try {
      if (editingId) await updateCategory(editingId, categoryName, parent);
      else if (parent) await createSubcategory(parent, categoryName);
      else await createCategory(categoryName);
      invalidateCatalogMeta();
      setName('');
      setParentId('');
      setEditingId(null);
      setNotice(editingId ? 'Category updated.' : 'Category created.');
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
      await deleteCategory(pending.categoryId);
      invalidateCatalogMeta();
      setPending(null);
      if (editingId === pending.categoryId) {
        setEditingId(null);
        setName('');
        setParentId('');
      }
      await load();
    } catch (err) {
      setPending(null);
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  const parents = categories.filter((item) => item.categoryId !== editingId);

  return (
    <section>
      <PageHeader title="Categories" subtitle="Parent categories are optional. The server rejects a parent that would create a loop." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <div className="mt-3"><Alert tone="success">{notice}</Alert></div> : null}
      <form className="mt-4 grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:grid-cols-2" onSubmit={(event) => void save(event)}>
        <TextField label="Category name" value={name} onChange={(event) => setName(event.target.value)} required />
        <SelectField label="Parent" value={parentId} onChange={(event) => setParentId(event.target.value)}>
          <option value="">None</option>
          {parents.map((item) => <option key={item.categoryId} value={item.categoryId}>{item.categoryName}</option>)}
        </SelectField>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" loading={loading}>{editingId ? 'Save category' : 'Add category'}</Button>
          {editingId ? <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setName(''); setParentId(''); }}>Cancel</Button> : null}
        </div>
      </form>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
        {categories.map((category) => (
          <li key={category.categoryId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>
              <span className="font-semibold">{category.categoryName}</span>
              <span className="ml-2 text-muted">{parentName(category.parentCategoryID)}</span>
            </span>
            <span className="space-x-3">
              <button type="button" className="font-semibold text-primary" onClick={() => { setEditingId(category.categoryId); setName(category.categoryName); setParentId(category.parentCategoryID ? String(category.parentCategoryID) : ''); }}>Edit</button>
              <button type="button" className="font-semibold text-danger" onClick={() => setPending(category)}>Delete</button>
            </span>
          </li>
        ))}
        {initialLoading ? <li className="px-4 py-6 text-sm text-secondary">Loading categories…</li> : null}
        {!initialLoading && categories.length === 0 ? <li className="px-4 py-6 text-sm text-secondary">No categories were returned.</li> : null}
      </ul>
      <ConfirmDialog open={!!pending} title="Delete category?" message={pending ? `Delete ${pending.categoryName}? The server may reject a category that still has products or subcategories.` : ''} confirmLabel="Delete" danger loading={loading} onConfirm={() => void remove()} onClose={() => { if (!loading) setPending(null); }} />
    </section>
  );
}
