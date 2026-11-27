import { Link } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useSaved } from '@/context/SavedContext';
import { useToast } from '@/context/ToastContext';
import type { ProductListItem } from '@/types/models';
import { specLine, stockLabel } from '@/utils/format';
import { ProductImage } from './LaptopArt';
import { Badge, Button, Price, Rating } from './ui';

export function ProductCard({ product, brandName }: { product: ProductListItem; brandName?: string }) {
  const cart = useCart();
  const saved = useSaved();
  const toast = useToast();
  const stock = stockLabel(product.stockQuantity);
  const wished = saved.wishlist.includes(product.productId);
  const compared = saved.compare.includes(product.productId);

  async function add(event: React.MouseEvent) {
    event.preventDefault();
    try {
      await cart.add({
        productId: product.productId,
        quantity: 1,
        name: product.productName,
        model: product.model,
        specs: specLine(product),
        unitPrice: product.price,
        image: product.mainImage,
        stock: product.stockQuantity,
      });
      toast.push(`${product.productName} added to cart.`, 'success');
    } catch (error) {
      toast.push(error instanceof Error ? error.message : 'Could not add this laptop.', 'error');
    }
  }

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-3 shadow-soft ring-1 ring-line/80">
      <div className="relative">
        <Link to={`/products/${product.productId}`} className="block overflow-hidden rounded-xl bg-canvas">
          <ProductImage src={product.mainImage} alt="" seed={product.productId} className="aspect-[4/3]" />
        </Link>
        <button
          type="button"
          aria-pressed={wished}
          aria-label={wished ? 'Remove from wishlist' : 'Save for later'}
          className={`absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white shadow-soft ${wished ? 'text-danger' : 'text-muted'}`}
          onClick={() => saved.toggleWishlist(product.productId)}
        >
          {wished ? '♥' : '♡'}
        </button>
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{brandName ?? 'Laptop'}</p>
        <h3 className="mt-1 font-head text-base font-bold leading-snug">
          <Link to={`/products/${product.productId}`} className="hover:text-primary">{product.productName}{product.model ? ` ${product.model}` : ''}</Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-secondary">{specLine(product) || 'Specifications available on the product page.'}</p>
        <div className="mt-2"><Rating value={product.averageRating} /></div>
        <div className="mt-2"><Price value={product.price} className="text-lg" /></div>
        <div className="mt-2">
          <Badge tone={stock.tone}>{stock.label}</Badge>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            aria-pressed={compared}
            className={`text-xs font-semibold ${compared ? 'text-primary' : 'text-muted hover:text-primary'}`}
            onClick={() => {
              const before = saved.compare.length;
              const exists = saved.compare.includes(product.productId);
              saved.toggleCompare(product.productId);
              if (!exists && before >= 3) toast.push('Compare holds up to 3 laptops. Remove one first.', 'info');
            }}
          >
            {compared ? 'In compare' : 'Compare'}
          </button>
        </div>
        <Button type="button" className="mt-3 w-full" disabled={product.stockQuantity <= 0} onClick={add}>
          {product.stockQuantity <= 0 ? 'Out of stock' : 'Add to cart'}
        </Button>
      </div>
    </article>
  );
}
