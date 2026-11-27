import { Link } from 'react-router-dom';
import { ProductImage } from '@/components/LaptopArt';
import { Alert, Badge, Button, EmptyState, PageHeader, Price, QuantitySelector } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useTitle } from '@/hooks/useTitle';
import { clearCart } from '@/services/commerce';
import { explain } from '@/utils/errors';

export function CartPage() {
  useTitle('Cart');
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();

  async function change(line: (typeof cart.lines)[number], quantity: number) {
    try {
      await cart.setQuantity(line, quantity);
    } catch (error) {
      toast.push(explain(error), 'error');
    }
  }

  async function remove(line: (typeof cart.lines)[number]) {
    try {
      await cart.remove(line);
    } catch (error) {
      toast.push(explain(error), 'error');
    }
  }

  async function empty() {
    try {
      if (user) {
        await clearCart();
        await cart.refresh();
      } else {
        for (const line of cart.lines) await cart.remove(line);
      }
    } catch (error) {
      toast.push(explain(error), 'error');
    }
  }

  return (
    <section className="page-wrap py-8">
      <PageHeader title="Shopping cart" subtitle={user ? 'This cart is saved to your account.' : 'This cart stays on this device until you sign in.'} />
      {cart.error ? <Alert tone="error">{cart.error}</Alert> : null}
      {cart.loading && cart.lines.length === 0 ? <p className="text-sm text-secondary">Loading cart…</p> : null}
      {!cart.loading && cart.lines.length === 0 ? (
        <EmptyState title="Your cart is empty" message="Browse the catalog and add a laptop when you are ready." action={<Link to="/products" className="font-semibold text-primary">Shop laptops</Link>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <ul className="space-y-3">
            {cart.lines.map((line) => (
              <li key={line.key} className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-line/70 sm:flex-row">
                <Link to={`/products/${line.productId}`} className="w-full sm:w-36">
                  <ProductImage src={line.image} alt="" seed={line.productId} className="aspect-[4/3] rounded-xl" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/products/${line.productId}`} className="font-head text-lg font-bold hover:text-primary">{line.name}{line.model ? ` ${line.model}` : ''}</Link>
                  {line.specs ? <p className="mt-1 text-sm text-secondary">{line.specs}</p> : null}
                  {typeof line.stock === 'number' && line.stock <= 0 ? (
                    <div className="mt-2"><Badge tone="out">Out of stock</Badge></div>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <QuantitySelector value={line.quantity} max={typeof line.stock === 'number' ? Math.max(1, line.stock) : 99} onChange={(quantity) => void change(line, quantity)} />
                    <button type="button" className="text-sm font-semibold text-danger" onClick={() => void remove(line)}>Remove</button>
                  </div>
                </div>
                <Price value={line.unitPrice * line.quantity} className="text-lg" />
              </li>
            ))}
          </ul>
          <aside className="h-fit rounded-2xl bg-white p-5 shadow-card ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Summary</h2>
            <p className="mt-3 flex justify-between text-sm"><span>Subtotal</span><Price value={cart.subtotal} /></p>
            <p className="mt-2 text-xs text-muted">Shipping, tax and coupons are calculated by the server at checkout.</p>
            <Link to={user ? '/checkout' : '/login?next=%2Fcheckout'} className="mt-5 block">
              <Button type="button" className="w-full">Checkout</Button>
            </Link>
            <button type="button" className="mt-3 w-full text-sm font-semibold text-secondary" onClick={() => void empty()}>Clear cart</button>
          </aside>
        </div>
      )}
    </section>
  );
}
