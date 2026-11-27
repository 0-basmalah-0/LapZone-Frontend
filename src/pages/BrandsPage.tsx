import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, EmptyState, PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { loadCatalogMeta } from '@/services/catalog';
import type { Brand } from '@/types/models';
import { explain } from '@/utils/errors';

export function BrandsPage() {
  useTitle('Brands');
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadCatalogMeta()
      .then((meta) => {
        if (!cancelled) {
          setBrands(meta.brands);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(explain(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="page-wrap py-8">
      <PageHeader title="Brands" subtitle="Shop the catalog by the brand stored on each laptop." />
      {loading ? <p className="text-sm text-secondary">Loading brands…</p> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {!loading && !error && brands.length === 0 ? (
        <EmptyState title="No brands found" message="No brands are available in the catalog yet." action={<Link to="/products" className="font-semibold text-primary">Browse laptops</Link>} />
      ) : null}
      {!loading && brands.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {brands.map((brand) => (
            <li key={brand.brandId}>
              <Link to={`/products?brandId=${brand.brandId}`} className="block rounded-2xl bg-white px-5 py-6 font-head text-lg font-bold shadow-soft ring-1 ring-line hover:ring-primary">{brand.brandName}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
