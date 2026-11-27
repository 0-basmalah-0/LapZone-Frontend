import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductImage } from '@/components/LaptopArt';
import { ProductCard } from '@/components/ProductCard';
import { Alert, Badge, Breadcrumbs, Button, EmptyState, QuantitySelector, Rating, Skeleton, StarPicker, TextArea } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useSaved } from '@/context/SavedContext';
import { useToast } from '@/context/ToastContext';
import { useTitle } from '@/hooks/useTitle';
import { createReview, getProduct, getProductImages, getProducts, getReviews, loadCatalogMeta } from '@/services/catalog';
import type { Brand, Category, ProductDetail, ProductListItem, ReviewPage } from '@/types/models';
import { ApiError } from '@/services/http';
import { formatDate, formatMoney, specLine, stockLabel } from '@/utils/format';
import { fieldErrorMap } from '@/utils/parse';

export function ProductDetailsPage() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const cart = useCart();
  const saved = useSaved();
  const toast = useToast();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [reviews, setReviews] = useState<ReviewPage | null>(null);
  const [related, setRelated] = useState<ProductListItem[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageIndex, setImageIndex] = useState(0);
  const [variantId, setVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  useTitle(product?.productName ?? 'Product');

  useEffect(() => {
    if (!Number.isFinite(productId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setProduct(null);
    setReviews(null);
    setRelated([]);
    setImageIndex(0);
    setVariantId(null);
    setQty(1);
    setReviewError('');

    Promise.all([
      getProduct(productId),
      getProductImages(productId).catch(() => []),
      getReviews(productId).catch(() => ({ averageRating: 0, totalReviews: 0, reviews: [] })),
      loadCatalogMeta().catch(() => ({ brands: [], categories: [] })),
    ]).then(([detail, images, reviewPage, meta]) => {
      if (cancelled) return;
      const merged = images.length ? { ...detail, images: detail.images.length ? detail.images : images, mainImage: detail.mainImage ?? images[0]?.imageUrl ?? null } : detail;
      setProduct(merged);
      setReviews(reviewPage);
      setBrands(meta.brands);
      setCategories(meta.categories);
      setVariantId(merged.variants[0]?.productVariantID ?? null);
      setError(null);

      void getProducts({ categoryId: merged.categoryId, page: 1, pageSize: 8 })
        .then((relatedPage) => {
          if (!cancelled) {
            setRelated(relatedPage.products.filter((item) => item.productId !== productId).slice(0, 4));
          }
        })
        .catch(() => {
          if (!cancelled) setRelated([]);
        });
    }).catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load this laptop.');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [productId]);

  if (!Number.isFinite(productId)) {
    return <div className="page-wrap py-10"><EmptyState title="Product not found" message="That product link is not valid." /></div>;
  }

  const variant = product?.variants.find((item) => item.productVariantID === variantId) ?? null;
  const price = variant?.price || product?.price || 0;
  const stock = variant?.stockQuantity ?? product?.stockQuantity ?? 0;
  const stockInfo = stockLabel(stock);
  const gallery = product?.images.length ? product.images : [];
  const activeImage = gallery[imageIndex]?.imageUrl ?? product?.mainImage;
  const brand = brands.find((item) => item.brandId === product?.brandId);
  const category = categories.find((item) => item.categoryId === product?.categoryId);

  const compared = product ? saved.compare.includes(product.productId) : false;

  async function add(goCheckout = false) {
    if (!product) return;
    try {
      await cart.add({
        productId: product.productId,
        productVariantId: variant?.productVariantID,
        quantity: qty,
        name: product.productName,
        model: product.model,
        specs: [specLine(product), variant?.color, variant?.size].filter(Boolean).join(' · '),
        unitPrice: price,
        image: product.mainImage,
        stock,
      });
      toast.push('Added to cart.', 'success');
      if (goCheckout) navigate('/checkout');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Could not add to cart.', 'error');
    }
  }

  function toggleCompare() {
    if (!product) return;
    const wasCompared = saved.compare.includes(product.productId);
    const added = saved.toggleCompare(product.productId);
    if (wasCompared) {
      toast.push(`${product.productName} removed from compare.`, 'info');
    } else if (added) {
      toast.push(`${product.productName} added to compare.`, 'success');
    } else {
      toast.push('Compare holds up to 3 laptops. Remove one first.', 'info');
    }
  }

  async function submitReview(event: React.FormEvent) {
    event.preventDefault();
    if (!user) {
      navigate(`/login?next=/products/${productId}`);
      return;
    }
    setReviewLoading(true);
    setReviewError('');
    try {
      await createReview(productId, rating, reviewText.trim());
      setReviewText('');
      setReviews(await getReviews(productId));
      toast.push('Review submitted.', 'success');
    } catch (err) {
      const body = err instanceof ApiError ? err.body : null;
      setReviewError(fieldErrorMap(body).rating || (err instanceof Error ? err.message : 'Could not submit the review.'));
    } finally {
      setReviewLoading(false);
    }
  }

  return (
    <div className="page-wrap py-6">
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {!loading && !product && !error ? <EmptyState title="Product not found" message="This laptop is not in the catalog." /> : null}
      {product ? (
        <>
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: category?.categoryName ?? 'Laptops', to: category ? `/products?categoryId=${category.categoryId}` : '/products' }, { label: product.productName }]} />
          <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <div className="overflow-hidden rounded-3xl bg-white shadow-soft">
                <ProductImage src={activeImage} alt={`${product.productName} product photo`} seed={product.productId + imageIndex} className="aspect-[4/3]" />
              </div>
              {gallery.length > 1 ? (
                <div className="mt-3 flex gap-2 overflow-x-auto" aria-label="Product images">
                  {gallery.map((image, index) => (
                    <button key={`${image.productImageID}-${index}`} type="button" className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl ring-2 ${index === imageIndex ? 'ring-primary' : 'ring-transparent'}`} onClick={() => setImageIndex(index)} aria-label={`Show image ${index + 1}`}>
                      <ProductImage src={image.imageUrl} alt="" seed={product.productId + index} />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{[brand?.brandName, category?.categoryName].filter(Boolean).join(' · ')}</p>
              <h1 className="mt-1 text-3xl font-extrabold">{product.productName}</h1>
              <p className="text-secondary">{product.model}</p>
              <div className="mt-2"><Rating value={reviews?.averageRating || product.averageRating} count={reviews?.totalReviews || product.reviewCount} /></div>
              <p className="mt-4 text-3xl font-extrabold">{formatMoney(price)}</p>
              <div className="mt-2"><Badge tone={stockInfo.tone}>{stockInfo.label}</Badge></div>
              <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[['Processor', product.processor], ['Memory', product.ram], ['Storage', product.storage], ['Graphics', product.graphicsCard]].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-white px-3 py-2 shadow-soft">
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className="text-sm font-semibold">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
              {product.variants.length > 0 ? (
                <fieldset className="mt-5">
                  <legend className="mb-2 text-sm font-semibold">Options</legend>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((item) => (
                      <button
                        key={item.productVariantID}
                        type="button"
                        onClick={() => { setVariantId(item.productVariantID); setQty(1); }}
                        className={`rounded-xl px-3 py-2 text-left text-sm ring-1 ${item.productVariantID === variantId ? 'bg-primary-tint ring-primary' : 'bg-white ring-line'}`}
                      >
                        <span className="block font-semibold">{[item.color, item.size].filter(Boolean).join(' · ') || `Option ${item.productVariantID}`}</span>
                        <span className="text-xs text-muted">{formatMoney(item.price)} · {item.stockQuantity} in stock</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold">Quantity</p>
                <QuantitySelector value={qty} max={Math.max(1, stock)} onChange={setQty} />
              </div>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button type="button" className="flex-1" disabled={stock <= 0} onClick={() => void add(false)}>Add to cart</Button>
                <Button type="button" variant="secondary" className="flex-1" disabled={stock <= 0} onClick={() => void add(true)}>Buy now</Button>
              </div>
              <div className="mt-3 flex gap-4 text-sm font-semibold">
                <button type="button" className="text-primary" aria-pressed={saved.wishlist.includes(product.productId)} onClick={() => saved.toggleWishlist(product.productId)}>
                  {saved.wishlist.includes(product.productId) ? 'Saved' : 'Save for later'}
                </button>
                <button type="button" className="text-primary" aria-pressed={compared} onClick={toggleCompare}>
                  {compared ? 'In compare' : 'Add to compare'}
                </button>
              </div>
              <ul className="mt-6 space-y-2 text-sm text-secondary">
                <li>Delivery cost and tax are confirmed when the order is placed.</li>
                <li>Cash on delivery and mock online payment are available at checkout.</li>
                <li>Returns follow the published return policy.</li>
              </ul>
            </div>
          </div>

          <section className="mt-12" id="reviews">
            <h2 className="text-2xl font-extrabold">Reviews</h2>
            {reviews && reviews.reviews.length === 0 ? <p className="mt-3 text-sm text-muted">No reviews yet.</p> : null}
            <ul className="mt-4 space-y-3">
              {reviews?.reviews.map((review) => (
                <li key={review.reviewId} className="rounded-2xl bg-white p-4 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{review.customerName}</p>
                    <Rating value={review.rating} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{formatDate(review.reviewDate)}</p>
                  {review.reviewText ? <p className="mt-2 text-sm text-secondary">{review.reviewText}</p> : null}
                </li>
              ))}
            </ul>
            <form onSubmit={submitReview} className="mt-6 max-w-xl rounded-2xl bg-white p-4 shadow-soft">
              <h3 className="font-bold">Write a review</h3>
              {!user ? <p className="mt-1 text-sm text-muted">Sign in to submit a review. It is sent to the reviews endpoint.</p> : null}
              <div className="mt-3"><StarPicker value={rating} onChange={setRating} /></div>
              <div className="mt-3">
                <TextArea label="Comments" value={reviewText} maxLength={1000} onChange={(event) => setReviewText(event.target.value)} />
              </div>
              {reviewError ? <div className="mt-3"><Alert tone="error">{reviewError}</Alert></div> : null}
              <Button type="submit" className="mt-3" loading={reviewLoading}>{user ? 'Submit review' : 'Sign in to review'}</Button>
            </form>
          </section>

          {related.length > 0 ? (
            <section className="mt-12">
              <h2 className="mb-4 text-2xl font-extrabold">You may also like</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {related.map((item) => <ProductCard key={item.productId} product={item} brandName={brands.find((entry) => entry.brandId === item.brandId)?.brandName} />)}
              </div>
            </section>
          ) : null}
          <p className="mt-8 text-sm"><Link to="/products" className="font-semibold text-primary">Continue shopping</Link></p>
        </>
      ) : null}
    </div>
  );
}
