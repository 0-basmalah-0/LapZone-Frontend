import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductImage } from '@/components/LaptopArt';
import { Alert, Button, EmptyState, PageHeader, Price } from '@/components/ui';
import { useSaved } from '@/context/SavedContext';
import { useTitle } from '@/hooks/useTitle';
import { getProduct } from '@/services/catalog';
import type { ProductDetail } from '@/types/models';
import { specLine } from '@/utils/format';
import { explain } from '@/utils/errors';

const rows = [
  { label: 'Price', value: (product: ProductDetail) => <Price value={product.price} /> },
  { label: 'Processor', value: (product: ProductDetail) => product.processor || '—' },
  { label: 'Memory', value: (product: ProductDetail) => product.ram || '—' },
  { label: 'Storage', value: (product: ProductDetail) => product.storage || '—' },
  { label: 'Graphics', value: (product: ProductDetail) => product.graphicsCard || '—' },
  { label: 'Stock', value: (product: ProductDetail) => String(product.stockQuantity) },
  { label: 'Rating', value: (product: ProductDetail) => product.averageRating ? product.averageRating.toFixed(1) : 'New' },
];

export function ComparePage() {
  useTitle('Compare');
  const saved = useSaved();
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(saved.compare.map((id) => getProduct(id).catch(() => null))).then((items) => {
      if (!cancelled) setProducts(items.filter((item): item is ProductDetail => !!item));
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [saved.compare]);

  return (
    <section className="page-wrap py-8">
      <PageHeader
        title="Compare laptops"
        subtitle="Choose up to three laptops from the catalog. The list stays on this device."
        aside={saved.compare.length ? <Button type="button" variant="secondary" onClick={saved.clearCompare}>Clear</Button> : undefined}
      />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <p className="text-sm text-secondary">Loading comparison…</p> : null}
      {!loading && products.length === 0 ? (
        <EmptyState title="Nothing to compare" message="Open a laptop and add it to compare." action={<Link to="/products" className="font-semibold text-primary">Browse laptops</Link>} />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-soft ring-1 ring-line/70">
          <table className="min-w-[40rem] w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-4 text-muted">Spec</th>
                {products.map((product) => (
                  <th key={product.productId} className="p-4 align-top">
                    <ProductImage src={product.mainImage} alt="" seed={product.productId} className="mb-3 aspect-[4/3] rounded-xl" />
                    <Link to={`/products/${product.productId}`} className="font-head text-base font-bold hover:text-primary">{product.productName}</Link>
                    <p className="mt-1 font-normal text-muted">{specLine(product)}</p>
                    <button type="button" className="mt-2 text-xs font-semibold text-danger" onClick={() => saved.toggleCompare(product.productId)}>Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-line">
                  <th className="p-4 font-semibold">{row.label}</th>
                  {products.map((product) => <td key={product.productId} className="p-4">{row.value(product)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
