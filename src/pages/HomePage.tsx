import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LaptopArt } from '@/components/LaptopArt';
import { ProductCard } from '@/components/ProductCard';
import { Alert, ProductGridSkeleton } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { getProducts, loadCatalogMeta } from '@/services/catalog';
import type { Brand, Category, ProductListItem } from '@/types/models';

const categoryCopy: Record<string, string> = {
  Student: 'Light machines for lectures and everyday study.',
  Business: 'Secure, durable laptops for work.',
  Gaming: 'High refresh rates and dedicated graphics.',
  Professional: 'More power for demanding work.',
};

export function HomePage() {
  useTitle('Home');
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [deals, setDeals] = useState<ProductListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getProducts({ page: 1, pageSize: 8 }),
      getProducts({ page: 1, pageSize: 4, sortBy: 'priceAsc' }),
      loadCatalogMeta(),
    ]).then(([popular, priced, meta]) => {
      if (cancelled) return;
      setProducts(popular.products);
      setDeals(priced.products);
      setCategories(meta.categories);
      setBrands(meta.brands);
      setError(null);
    }).catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the store.');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const brandName = (id: number) => brands.find((brand) => brand.brandId === id)?.brandName;

  return (
    <div>
      <section className="page-wrap pt-6">
        <div className="grid items-center gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1B3F] to-[#1D4ED8] px-6 py-10 text-white md:grid-cols-[1.2fr_.8fr] md:px-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Laptops for students, professionals and gamers</p>
            <h1 className="mt-3 max-w-xl font-head text-4xl font-extrabold leading-tight text-white sm:text-5xl">Find the right laptop.</h1>
            <p className="mt-4 max-w-lg text-white/80">Compare live specs and prices from the LapZone catalog, then pay on delivery or with the mock online payment.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/products" className="rounded-xl bg-accent px-5 py-3 text-sm font-bold text-navy">Shop laptops</Link>
              <Link to="/compare" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold">Compare laptops</Link>
            </div>
          </div>
          <LaptopArt seed={2} className="mx-auto w-full max-w-md rounded-2xl" />
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Warranty support', 'Manufacturer warranty details on each product page'],
            ['Delivery', 'Shipping cost is confirmed on the order'],
            ['Pay on delivery', 'Cash when the laptop arrives'],
            ['Returns', 'See the return policy before you buy'],
          ].map(([title, copy]) => (
            <li key={title} className="rounded-2xl bg-white px-4 py-3 shadow-soft">
              <p className="text-sm font-bold">{title}</p>
              <p className="text-xs text-muted">{copy}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="page-wrap mt-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold">Shop by need</h2>
          <Link to="/products" className="text-sm font-semibold text-primary">View all</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link key={category.categoryId} to={`/products?categoryId=${category.categoryId}`} className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 hover:ring-primary">
              <h3 className="font-head text-lg font-bold">{category.categoryName}</h3>
              <p className="mt-2 text-sm text-secondary">{categoryCopy[category.categoryName] ?? 'Browse laptops in this category.'}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="page-wrap mt-12">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold">Today's picks</h2>
            <p className="text-sm text-muted">Lowest prices currently returned by the catalog. The API has no discount field.</p>
          </div>
          <Link to="/deals" className="text-sm font-semibold text-primary">See all deals</Link>
        </div>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {loading ? <ProductGridSkeleton count={4} /> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {deals.map((product) => <ProductCard key={product.productId} product={product} brandName={brandName(product.brandId)} />)}
          </div>
        )}
      </section>

      <section className="page-wrap mt-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold">Popular laptops</h2>
          <Link to="/products" className="text-sm font-semibold text-primary">Browse all</Link>
        </div>
        {loading ? <ProductGridSkeleton /> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {products.map((product) => <ProductCard key={product.productId} product={product} brandName={brandName(product.brandId)} />)}
          </div>
        )}
      </section>

      <section className="page-wrap mt-12">
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-accent-tint px-6 py-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent-text">Coupon</p>
            <h2 className="text-2xl font-extrabold">Have a coupon code?</h2>
            <p className="text-sm text-secondary">Enter it at checkout. The discount appears only after the order response includes it.</p>
          </div>
          <Link to="/products" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white">Shop laptops</Link>
        </div>
      </section>

      <section className="page-wrap mt-12">
        <h2 className="text-2xl font-extrabold">Shop by brand</h2>
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
          {brands.map((brand) => (
            <Link key={brand.brandId} to={`/products?brandId=${brand.brandId}`} className="shrink-0 rounded-2xl bg-white px-6 py-4 font-head font-bold shadow-soft ring-1 ring-line">
              {brand.brandName}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
