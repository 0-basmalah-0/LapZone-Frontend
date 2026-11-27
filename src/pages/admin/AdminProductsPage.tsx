import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, ConfirmDialog, PageHeader, Pagination } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { deleteProduct, getAdminProducts } from '@/services/admin';
import type { ProductListItem } from '@/types/models';
import { formatMoney } from '@/utils/format';
import { parseProductPage } from '@/utils/parse';
import { explain } from '@/utils/errors';

export function AdminProductsPage() {
  useTitle('Admin products');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<ProductListItem | null>(null);
  const [loading, setLoading] = useState(false);

  function computeTotalPages(parsed: ReturnType<typeof parseProductPage>): number {
    const size = parsed.pageSize || 10;
    return Math.max(1, parsed.totalPages || 1, Math.ceil((parsed.totalCount || parsed.products.length) / size));
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAdminProducts(query, page, 10).then((data) => {
      if (cancelled) return;
      const parsed = parseProductPage(data);
      setProducts(parsed.products);
      setTotalPages(computeTotalPages(parsed));
      setError('');
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [query, page]);

  async function remove() {
    if (!pending) return;
    setLoading(true);
    setError('');
    try {
      await deleteProduct(pending.productId);
      setPending(null);
      const data = await getAdminProducts(query, page, 10);
      const parsed = parseProductPage(data);
      const nextTotalPages = computeTotalPages(parsed);
      setTotalPages(nextTotalPages);
      if (parsed.products.length === 0 && page > 1) {
        setPage(Math.max(1, Math.min(page - 1, nextTotalPages)));
        return;
      }
      setProducts(parsed.products);
    } catch (err) {
      setPending(null);
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <PageHeader title="Products" subtitle="Search and edit the catalog." aside={<Link to="/admin/products/new" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white">Add product</Link>} />
      <form className="mb-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(search.trim()); }}>
        <label className="sr-only" htmlFor="admin-product-search">Search products</label>
        <input id="admin-product-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name" className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm" />
        <Button type="submit">Search</Button>
      </form>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading && products.length === 0 ? <p className="text-sm text-secondary">Loading products…</p> : null}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
        <table className="min-w-[40rem] w-full text-left text-sm">
          <thead className="text-xs uppercase text-muted"><tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3"></th></tr></thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.productId} className="border-t border-line">
                <td className="p-3 font-semibold">{product.productName}{product.model ? ` ${product.model}` : ''}</td>
                <td className="p-3">{formatMoney(product.price)}</td>
                <td className="p-3">{product.stockQuantity}</td>
                <td className="p-3 text-right">
                  <Link to={`/admin/products/${product.productId}`} className="font-semibold text-primary">Edit</Link>
                  <button type="button" className="ml-3 font-semibold text-danger" onClick={() => setPending(product)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && products.length === 0 ? <p className="p-4 text-sm text-secondary">No products matched this search.</p> : null}
      </div>
      <div className="mt-4"><Pagination page={page} totalPages={totalPages} onPage={setPage} /></div>
      <ConfirmDialog open={!!pending} title="Delete product?" message={pending ? `Delete ${pending.productName}? The server may reject a product that is still in use.` : ''} confirmLabel="Delete" danger loading={loading} onConfirm={() => void remove()} onClose={() => { if (!loading) setPending(null); }} />
    </section>
  );
}
