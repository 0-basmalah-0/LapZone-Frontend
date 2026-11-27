import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, PageHeader, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { adjustStock, getAdminProducts, getLowStock, getStockHistory, setLowStockThreshold } from '@/services/admin';
import type { ProductListItem } from '@/types/models';
import { explain } from '@/utils/errors';
import { asRecord, listFrom, num, parseProduct, parseProductPage, text } from '@/utils/parse';
import { historyEntries } from './adminView';

interface StockRow {
  productId: number;
  name: string;
  stock: number;
  threshold: number | null;
}

function stockRows(data: unknown): StockRow[] {
  const list = Array.isArray(data) ? data : listFrom(data, ['products', 'items', 'data']);
  return list.flatMap((item) => {
    const product = parseProduct(item);
    const record = asRecord(item);
    const productId = product?.productId || (record ? num(record.productId) || num(record.id) : 0);
    if (!productId) return [];
    const threshold = record && (record.lowStockThreshold !== undefined && record.lowStockThreshold !== null)
      ? num(record.lowStockThreshold)
      : null;
    return [{
      productId,
      name: product?.productName ?? (record ? text(record.productName) : null) ?? `Product ${productId}`,
      stock: product?.stockQuantity ?? (record ? num(record.stockQuantity) : 0),
      threshold,
    }];
  });
}

export function AdminStockPage() {
  useTitle('Admin stock');
  const [rows, setRows] = useState<StockRow[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogProducts, setCatalogProducts] = useState<ProductListItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [productId, setProductId] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [change, setChange] = useState('1');
  const [reason, setReason] = useState('');
  const [threshold, setThreshold] = useState('4');
  const [history, setHistory] = useState<{ id: string; title: string; detail: string }[]>([]);
  const [historyProductId, setHistoryProductId] = useState<number | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const activeProductIdRef = useRef<number | null>(null);

  async function loadLowStock() {
    setRows(stockRows(await getLowStock()));
  }

  async function loadCatalog(searchTerm: string) {
    setCatalogLoading(true);
    try {
      const parsed = parseProductPage(await getAdminProducts(searchTerm, 1, 8));
      setCatalogProducts(parsed.products);
    } finally {
      setCatalogLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    setInitialLoading(true);
    loadLowStock()
      .catch((err: unknown) => {
        if (!cancelled) setError(explain(err));
      })
      .finally(() => {
        if (!cancelled) setInitialLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    getAdminProducts(catalogQuery, 1, 8)
      .then((data) => {
        if (!cancelled) setCatalogProducts(parseProductPage(data).products);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(explain(err));
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => { cancelled = true; };
  }, [catalogQuery]);

  function selectedId(): number | null {
    const id = Number(productId);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  function updateSelectedProduct(nextIdValue: string, nextName = '', nextThreshold?: number | null) {
    const parsedId = Number(nextIdValue);
    const validId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;
    activeProductIdRef.current = validId;
    setProductId(nextIdValue);
    setSelectedName(nextName);
    if (nextThreshold !== undefined && nextThreshold !== null) {
      setThreshold(String(nextThreshold));
    }
    setHistory([]);
    setHistoryProductId(null);
    setHistoryLoading(false);
  }

  async function fetchHistoryFor(id: number) {
    activeProductIdRef.current = id;
    setHistoryLoading(true);
    try {
      const entries = historyEntries(await getStockHistory(id));
      if (activeProductIdRef.current !== id) return;
      setHistory(entries);
      setHistoryProductId(id);
    } finally {
      if (activeProductIdRef.current === id) setHistoryLoading(false);
    }
  }

  async function adjust(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    const id = selectedId();
    if (!id) {
      setError('Enter a product id.');
      return;
    }
    if (reason.trim().length < 3) {
      setError('Enter a stock reason of at least 3 characters.');
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    try {
      await adjustStock(id, Number(change) || 0, reason.trim());
      setReason('');
      setNotice('Stock adjustment was sent.');
      await Promise.all([loadLowStock(), loadCatalog(catalogQuery)]);
      await fetchHistoryFor(id);
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function saveThreshold(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    const id = selectedId();
    if (!id) {
      setError('Enter a product id.');
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    try {
      await setLowStockThreshold(id, Math.max(0, Number(threshold) || 0));
      setNotice('Low-stock threshold was saved.');
      await loadLowStock();
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function showHistory() {
    const id = selectedId();
    if (!id) {
      setError('Enter a product id.');
      return;
    }
    setError('');
    try {
      await fetchHistoryFor(id);
    } catch (err) {
      setError(explain(err));
    }
  }

  const currentId = selectedId();
  const visibleHistory = currentId && historyProductId === currentId ? history : [];

  return (
    <section>
      <PageHeader title="Stock" subtitle="Select any product or pick from low-stock items to adjust stock, thresholds, and history." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <div className="mt-3"><Alert tone="success">{notice}</Alert></div> : null}

      <section className="mt-4 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Low-stock products</h2>
        </div>
        {initialLoading ? <p className="mt-3 text-sm text-secondary">Loading low-stock products…</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-[36rem] w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted"><tr><th className="p-3">Product</th><th className="p-3">Stock</th><th className="p-3">Threshold</th><th className="p-3"></th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.productId} className="border-t border-line">
                    <td className="p-3 font-semibold">{row.name}</td>
                    <td className="p-3">{row.stock}</td>
                    <td className="p-3">{row.threshold ?? '—'}</td>
                    <td className="p-3 text-right">
                      <button type="button" className="font-semibold text-primary" onClick={() => updateSelectedProduct(String(row.productId), row.name, row.threshold)}>Use</button>
                      <Link to={`/admin/products/${row.productId}`} className="ml-3 font-semibold text-primary">Edit</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 ? <p className="p-3 text-sm text-secondary">No low-stock products were returned.</p> : null}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
        <h2 className="text-lg font-bold">Find any product</h2>
        <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); setCatalogQuery(catalogSearch.trim()); }}>
          <label className="sr-only" htmlFor="stock-product-search">Search products for stock adjustment</label>
          <input
            id="stock-product-search"
            value={catalogSearch}
            onChange={(event) => setCatalogSearch(event.target.value)}
            placeholder="Search all products by name"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm"
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
        {catalogLoading ? <p className="mt-3 text-sm text-secondary">Loading products…</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-[36rem] w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted"><tr><th className="p-3">ID</th><th className="p-3">Product</th><th className="p-3">Stock</th><th className="p-3"></th></tr></thead>
              <tbody>
                {catalogProducts.map((item) => (
                  <tr key={item.productId} className="border-t border-line">
                    <td className="p-3 text-muted">#{item.productId}</td>
                    <td className="p-3 font-semibold">{item.productName}{item.model ? ` ${item.model}` : ''}</td>
                    <td className="p-3">{item.stockQuantity}</td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        className="font-semibold text-primary"
                        onClick={() => updateSelectedProduct(String(item.productId), item.productName)}
                      >
                        Select
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {catalogProducts.length === 0 ? <p className="p-3 text-sm text-secondary">No products matched this search.</p> : null}
          </div>
        )}
      </section>

      <form className="mt-6 grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:grid-cols-2" onSubmit={(event) => void adjust(event)}>
        {selectedName && currentId ? (
          <p className="text-sm font-semibold text-primary sm:col-span-2">Selected: {selectedName} (#{currentId})</p>
        ) : null}
        <TextField label="Product id" type="number" min="1" step="1" value={productId} onChange={(event) => updateSelectedProduct(event.target.value)} required />
        <TextField label="Quantity change" type="number" step="1" value={change} onChange={(event) => setChange(event.target.value)} hint="Use a negative number to remove stock." />
        <div className="sm:col-span-2"><TextField label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={300} /></div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" loading={loading}>Adjust stock</Button>
          <Button type="button" variant="secondary" loading={historyLoading} onClick={() => void showHistory()}>Load history</Button>
        </div>
      </form>

      <form className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:flex-row sm:items-end" onSubmit={(event) => void saveThreshold(event)}>
        <div className="min-w-0 flex-1">
          <TextField label="Low-stock threshold" type="number" min="0" max="100000" step="1" value={threshold} onChange={(event) => setThreshold(event.target.value)} />
        </div>
        <Button type="submit" variant="secondary" loading={loading}>Save threshold</Button>
      </form>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
        <h2 className="text-lg font-bold">{currentId && historyProductId === currentId ? `History for product #${currentId}` : 'History'}</h2>
        {historyLoading ? <p className="mt-3 text-sm text-secondary">Loading stock history…</p> : null}
        {!historyLoading && visibleHistory.length === 0 ? (
          <p className="mt-3 text-sm text-secondary">
            {currentId && historyProductId === currentId ? 'No stock history entries were returned for this product.' : 'Select a product and press Load history.'}
          </p>
        ) : null}
        {!historyLoading && visibleHistory.length > 0 ? (
          <ul className="mt-3 space-y-3 text-sm">
            {visibleHistory.map((entry) => (
              <li key={entry.id}>
                <p className="font-semibold">{entry.title}</p>
                {entry.detail ? <p className="text-secondary">{entry.detail}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </section>
  );
}
