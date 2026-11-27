import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { ProductFilters, type FilterState } from '@/components/ProductFilters';
import { ProductCard } from '@/components/ProductCard';
import { Alert, Breadcrumbs, EmptyState, PageHeader, Pagination, ProductGridSkeleton } from '@/components/ui';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useTitle } from '@/hooks/useTitle';
import { getProducts, loadCatalogMeta } from '@/services/catalog';
import type { Brand, Category, ProductListItem } from '@/types/models';

const PAGE_SIZE = 9;

function readFilters(params: URLSearchParams, deals: boolean): FilterState {
  return {
    categoryId: params.get('categoryId') ?? '',
    brandId: params.get('brandId') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    inStock: params.get('inStock') === 'true',
    minRating: params.get('minRating') ?? '',
    ram: params.get('ram') ?? '',
    gpu: params.get('gpu') === 'true',
    sort: params.get('sort') ?? (deals ? 'priceAsc' : 'newest'),
  };
}

export function ProductsPage() {
  const location = useLocation();
  const deals = location.pathname.endsWith('/deals');
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params, deals);
  const searchParam = params.get('search') ?? '';
  const [draft, setDraft] = useState(searchParam);
  const debounced = useDebouncedValue(draft, 350);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
  const clientFilter = Boolean(filters.minRating || filters.ram || filters.gpu);

  useTitle(deals ? 'Deals' : searchParam ? `Search: ${searchParam}` : 'Laptops');

  useEffect(() => { setDraft(searchParam); }, [searchParam]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  useEffect(() => {
    if (debounced === searchParam) return;
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (debounced.trim()) next.set('search', debounced.trim());
      else next.delete('search');
      next.delete('page');
      return next;
    }, { replace: true });
  }, [debounced, searchParam, setParams]);

  useEffect(() => {
    void loadCatalogMeta().then((meta) => {
      setCategories(meta.categories);
      setBrands(meta.brands);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const sortBy = filters.sort === 'newest' ? undefined : filters.sort;
    getProducts({
      search: searchParam || undefined,
      categoryId: filters.categoryId ? Number(filters.categoryId) : undefined,
      brandId: filters.brandId ? Number(filters.brandId) : undefined,
      minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
      maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
      inStock: filters.inStock || undefined,
      sortBy,
      page: clientFilter ? 1 : page,
      pageSize: clientFilter ? 100 : PAGE_SIZE,
    }).then((result) => {
      if (cancelled) return;
      setProducts(result.products);
      setTotal(result.totalCount);
      setTotalPages(result.totalPages);
      setError(null);
    }).catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load products.');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [searchParam, filters.categoryId, filters.brandId, filters.minPrice, filters.maxPrice, filters.inStock, filters.sort, filters.minRating, filters.ram, filters.gpu, page, clientFilter]);

  const visible = useMemo(() => {
    let items = products;
    if (filters.minRating) items = items.filter((item) => item.averageRating >= Number(filters.minRating));
    if (filters.ram) items = items.filter((item) => (item.ram ?? '').toLowerCase().includes(filters.ram.toLowerCase()));
    if (filters.gpu) items = items.filter((item) => {
      const gpu = (item.graphicsCard ?? '').toLowerCase();
      return gpu && !gpu.includes('integrated') && gpu !== 'none';
    });
    if (!clientFilter) return { items, pages: totalPages, count: total, page };
    const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const safePage = Math.min(page, pages);
    const start = (safePage - 1) * PAGE_SIZE;
    return { items: items.slice(start, start + PAGE_SIZE), pages, count: items.length, page: safePage };
  }, [products, filters.minRating, filters.ram, filters.gpu, clientFilter, page, total, totalPages]);

  function update(patch: Partial<FilterState>) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      const merged = { ...filters, ...patch };
      const write = (key: string, value: string) => { if (value) next.set(key, value); else next.delete(key); };
      const defaultSort = deals ? 'priceAsc' : 'newest';
      write('categoryId', merged.categoryId);
      write('brandId', merged.brandId);
      write('minPrice', merged.minPrice);
      write('maxPrice', merged.maxPrice);
      write('minRating', merged.minRating);
      write('ram', merged.ram);
      if (merged.inStock) next.set('inStock', 'true'); else next.delete('inStock');
      if (merged.gpu) next.set('gpu', 'true'); else next.delete('gpu');
      write('sort', merged.sort === defaultSort ? '' : merged.sort);
      next.delete('page');
      return next;
    });
  }

  function clear() {
    setDraft('');
    setParams(deals ? {} : {});
  }

  const categoryName = categories.find((item) => String(item.categoryId) === filters.categoryId)?.categoryName;
  const title = deals ? 'Deals' : categoryName ? categoryName : searchParam ? `Results for “${searchParam}”` : 'All laptops';

  return (
    <div className="page-wrap py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
      <div className="mt-4">
        <PageHeader
          title={title}
          subtitle={loading ? 'Loading laptops…' : `${visible.count} laptop${visible.count === 1 ? '' : 's'}`}
          aside={(
            <label className="text-sm font-semibold">
              <span className="mr-2">Sort</span>
              <select
                value={filters.sort}
                onChange={(event) => update({ sort: event.target.value })}
                className="rounded-xl border border-line bg-white px-3 py-2"
                aria-label="Sort products"
              >
                <option value="newest">Newest</option>
                <option value="priceAsc">Price: low to high</option>
                <option value="priceDesc">Price: high to low</option>
                <option value="name">Name</option>
              </select>
            </label>
          )}
        />
      </div>
      <div className="mb-4 lg:hidden">
        <button type="button" className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold" onClick={() => setDrawer(true)}>Filters</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden rounded-2xl bg-white p-4 shadow-soft lg:block">
          <ProductFilters categories={categories} brands={brands} value={filters} onChange={update} onClear={clear} />
        </aside>
        <div>
          <label className="mb-4 block lg:hidden">
            <span className="sr-only">Search by name</span>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Search by product name" className="w-full rounded-xl border border-line px-3 py-2" />
          </label>
          <label className="mb-4 hidden lg:block">
            <span className="sr-only">Search this listing</span>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Search by product name" className="w-full rounded-xl border border-line bg-white px-3 py-2" />
          </label>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {loading ? <ProductGridSkeleton /> : null}
          {!loading && !error && visible.items.length === 0 ? (
            <EmptyState title="No laptops found" message="Try another name, category, or price range." action={<button type="button" className="text-sm font-semibold text-primary" onClick={clear}>Clear filters</button>} />
          ) : null}
          {!loading && visible.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.items.map((product) => (
                <ProductCard key={product.productId} product={product} brandName={brands.find((brand) => brand.brandId === product.brandId)?.brandName} />
              ))}
            </div>
          ) : null}
          <div className="mt-8">
            <Pagination page={visible.page} totalPages={visible.pages} onPage={(next) => setParams((current) => {
              const copy = new URLSearchParams(current);
              copy.set('page', String(next));
              return copy;
            })} />
          </div>
          {clientFilter && total > 100 ? <p className="mt-3 text-center text-xs text-muted">Rating, memory, and graphics filters use the first 100 matches from the API.</p> : null}
        </div>
      </div>
      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-navy/50" aria-label="Close filters" onClick={() => setDrawer(false)} />
          <div className="absolute bottom-0 max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5">
            <ProductFilters categories={categories} brands={brands} value={filters} onChange={update} onClear={clear} />
            <button type="button" className="mt-4 w-full rounded-xl bg-primary py-3 text-sm font-bold text-white" onClick={() => setDrawer(false)}>Show results</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
