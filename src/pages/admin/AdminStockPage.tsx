import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, PageHeader, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { adjustStock, getLowStock, getStockHistory, setLowStockThreshold } from '@/services/admin';
import { explain } from '@/utils/errors';
import { asRecord, listFrom, num, parseProduct, text } from '@/utils/parse';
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
  const [productId, setProductId] = useState('');
  const [change, setChange] = useState('1');
  const [reason, setReason] = useState('');
  const [threshold, setThreshold] = useState('4');
  const [history, setHistory] = useState<{ id: string; title: string; detail: string }[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    setRows(stockRows(await getLowStock()));
  }

  useEffect(() => {
    let cancelled = false;
    load().catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    });
    return () => { cancelled = true; };
  }, []);

  function selectedId(): number | null {
    const id = Number(productId);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  async function adjust(event: React.FormEvent) {
    event.preventDefault();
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
      await load();
      setHistory(historyEntries(await getStockHistory(id)));
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function saveThreshold(event: React.FormEvent) {
    event.preventDefault();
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
      await load();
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
    setLoading(true);
    setError('');
    try {
      setHistory(historyEntries(await getStockHistory(id)));
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <PageHeader title="Stock" subtitle="Low-stock products come from the stock endpoint. Adjustments use a product id." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <div className="mt-3"><Alert tone="success">{notice}</Alert></div> : null}
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
        <table className="min-w-[36rem] w-full text-left text-sm">
          <thead className="text-xs uppercase text-muted"><tr><th className="p-3">Product</th><th className="p-3">Stock</th><th className="p-3">Threshold</th><th className="p-3"></th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.productId} className="border-t border-line">
                <td className="p-3 font-semibold">{row.name}</td>
                <td className="p-3">{row.stock}</td>
                <td className="p-3">{row.threshold ?? '—'}</td>
                <td className="p-3 text-right">
                  <button type="button" className="font-semibold text-primary" onClick={() => { setProductId(String(row.productId)); if (row.threshold !== null) setThreshold(String(row.threshold)); }}>Use</button>
                  <Link to={`/admin/products/${row.productId}`} className="ml-3 font-semibold text-primary">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p className="p-4 text-sm text-secondary">No low-stock products were returned.</p> : null}
      </div>

      <form className="mt-6 grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:grid-cols-2" onSubmit={(event) => void adjust(event)}>
        <TextField label="Product id" type="number" min="1" step="1" value={productId} onChange={(event) => setProductId(event.target.value)} required />
        <TextField label="Quantity change" type="number" step="1" value={change} onChange={(event) => setChange(event.target.value)} hint="Use a negative number to remove stock." />
        <div className="sm:col-span-2"><TextField label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={300} /></div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" loading={loading}>Adjust stock</Button>
          <Button type="button" variant="secondary" loading={loading} onClick={() => void showHistory()}>Load history</Button>
        </div>
      </form>

      <form className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:flex-row sm:items-end" onSubmit={(event) => void saveThreshold(event)}>
        <div className="min-w-0 flex-1">
          <TextField label="Low-stock threshold" type="number" min="0" max="100000" step="1" value={threshold} onChange={(event) => setThreshold(event.target.value)} />
        </div>
        <Button type="submit" variant="secondary" loading={loading}>Save threshold</Button>
      </form>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
        <h2 className="text-lg font-bold">History</h2>
        {history.length === 0 ? <p className="mt-3 text-sm text-secondary">Load history for the product id above.</p> : (
          <ul className="mt-3 space-y-3 text-sm">
            {history.map((entry) => (
              <li key={entry.id}>
                <p className="font-semibold">{entry.title}</p>
                {entry.detail ? <p className="text-secondary">{entry.detail}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
