import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { loadCatalogMeta } from '@/services/catalog';
import type { Brand } from '@/types/models';
import { explain } from '@/utils/errors';

export function BrandsPage() {
  useTitle('Brands');
  const [brands, setBrands] = useState<Brand[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCatalogMeta().then((meta) => setBrands(meta.brands)).catch((err: unknown) => setError(explain(err)));
  }, []);

  return (
    <section className="page-wrap py-8">
      <PageHeader title="Brands" subtitle="Shop the catalog by the brand stored on each laptop." />
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {brands.map((brand) => (
          <li key={brand.brandId}>
            <Link to={`/products?brandId=${brand.brandId}`} className="block rounded-2xl bg-white px-5 py-6 font-head text-lg font-bold shadow-soft ring-1 ring-line hover:ring-primary">{brand.brandName}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
