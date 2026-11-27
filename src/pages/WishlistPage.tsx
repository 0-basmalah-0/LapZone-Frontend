import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '@/components/ProductCard';
import { Alert, Button, EmptyState, PageHeader, ProductGridSkeleton } from '@/components/ui';
import { useSaved } from '@/context/SavedContext';
import { useTitle } from '@/hooks/useTitle';
import { getProduct, loadCatalogMeta } from '@/services/catalog';
import type { ProductDetail } from '@/types/models';
import { explain } from '@/utils/errors';

export function WishlistPage() {
  useTitle('Wishlist');
  const saved = useSaved();
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [brands, setBrands] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      Promise.all(saved.wishlist.map((id) => getProduct(id).catch(() => null))),
      loadCatalogMeta().catch(() => ({ brands: [], categories: [] })),
    ]).then(([items, meta]) => {
      if (cancelled) return;
      setProducts(items.filter((item): item is ProductDetail => !!item));
      setBrands(Object.fromEntries(meta.brands.map((brand) => [brand.brandId, brand.brandName])));
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [saved.wishlist]);

  return (
    <section className="page-wrap py-8">
      <PageHeader title="Wishlist" subtitle="Saved on this device. It is not stored on your account." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <ProductGridSkeleton /> : null}
      {!loading && products.length === 0 ? (
        <EmptyState title="No saved laptops" message="Use the heart on a product to keep it here." action={<Link to="/products" className="font-semibold text-primary">Browse laptops</Link>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.productId} product={product} brandName={brands[product.brandId]} />
          ))}
        </div>
      )}
      {saved.wishlist.length > products.length && !loading ? <Button type="button" variant="ghost" className="mt-4" onClick={() => saved.wishlist.filter((id) => !products.some((product) => product.productId === id)).forEach((id) => saved.toggleWishlist(id))}>Remove missing items</Button> : null}
    </section>
  );
}
