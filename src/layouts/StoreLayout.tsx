import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';

export function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-navy text-white">
        <div className="page-wrap flex h-16 items-center justify-between">
          <a href="#/">
            <span className="font-head text-xl font-extrabold">Lap<span className="text-accent">Zone</span></span>
          </a>
          <p className="text-sm text-success-tint">Secure checkout</p>
          <a href="#/cart" className="text-sm">Back to cart</a>
        </div>
      </header>
      <main id="main" className="page-wrap py-8">{children}</main>
    </div>
  );
}
