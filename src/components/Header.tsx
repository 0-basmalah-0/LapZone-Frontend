import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useSaved } from '@/context/SavedContext';
import { loadCatalogMeta } from '@/services/catalog';
import type { Category } from '@/types/models';
import { isAdminRole } from '@/utils/parse';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="LapZone home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-white">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="12" rx="2" fill="currentColor" opacity="0.9" />
          <path d="M2 18h20l-2 2H4z" fill="#FFB224" />
        </svg>
      </span>
      <span className={`font-head text-xl font-extrabold ${light ? 'text-white' : 'text-navy'}`}>
        Lap<span className="text-accent">Zone</span>
      </span>
    </Link>
  );
}

export function Header() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const cart = useCart();
  const saved = useSaved();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [laptopsOpen, setLaptopsOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    void loadCatalogMeta().then((meta) => setCategories(meta.categories)).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!open && !laptopsOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setLaptopsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, laptopsOpen]);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/products?search=${encodeURIComponent(term)}` : '/products');
    setOpen(false);
  }

  const firstName = user?.fullName?.split(' ')[0];

  return (
    <header className="sticky top-0 z-40">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <div className="bg-navy text-xs text-white">
        <div className="page-wrap flex h-9 items-center justify-between gap-3">
          <p className="truncate">Free delivery messaging follows store policy · Pay on delivery available</p>
          <div className="hidden items-center gap-4 sm:flex">
            <Link to="/orders" className="hover:text-accent">Track order</Link>
            <Link to="/faq" className="hover:text-accent">Help</Link>
          </div>
        </div>
      </div>
      <div className="border-b border-line bg-white">
        <div className="page-wrap flex items-center gap-3 py-3">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-line lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
          <Logo />
          <form onSubmit={submitSearch} className="hidden min-w-0 flex-1 items-center gap-2 md:flex" role="search">
            <label className="sr-only" htmlFor="site-search">Search laptops</label>
            <input
              id="site-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search laptops, brands or specs"
              className="h-11 min-w-0 flex-1 rounded-full border border-line bg-canvas px-4 text-sm"
            />
            <button className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover" type="submit">Search</button>
          </form>
          <nav className="ml-auto flex items-center gap-1 sm:gap-3" aria-label="Account">
            {user ? (
              <>
                <Link to="/account" className="hidden items-center gap-1 text-sm font-semibold hover:text-primary sm:inline-flex">{firstName}</Link>
                {isAdminRole(user.role) ? (
                  <Link to="/admin" className="hidden rounded-full bg-primary-tint px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white sm:inline-flex">
                    Admin
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="hidden items-center rounded-full px-2.5 py-1.5 text-xs font-semibold text-secondary hover:bg-canvas hover:text-ink sm:inline-flex"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="hidden items-center gap-1 text-sm font-semibold sm:inline-flex">Sign in</Link>
            )}
            <Link to="/wishlist" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-canvas" aria-label={`Wishlist, ${saved.wishlist.length} items`}>♡
              {saved.wishlist.length > 0 ? <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] text-white">{saved.wishlist.length}</span> : null}
            </Link>
            <Link to="/cart" className="relative inline-flex items-center gap-1 rounded-full px-2 py-2 text-sm font-semibold hover:bg-canvas" aria-label={`Cart, ${cart.count} items`}>
              <span aria-hidden="true">🛒</span>
              <span className="hidden sm:inline">Cart</span>
              {cart.count > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-navy">{cart.count}</span> : null}
            </Link>
          </nav>
        </div>
        <form onSubmit={submitSearch} className="page-wrap flex gap-2 pb-3 md:hidden" role="search">
          <label className="sr-only" htmlFor="mobile-search">Search laptops</label>
          <input id="mobile-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search laptops" className="h-11 min-w-0 flex-1 rounded-full border border-line bg-canvas px-4 text-sm" />
          <button className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-white" type="submit">Search</button>
        </form>
        <div className="hidden border-t border-line lg:block">
          <div className="page-wrap flex h-12 items-center gap-6 text-sm font-semibold">
            <div className="relative" onMouseLeave={() => setLaptopsOpen(false)}>
              <button type="button" className="inline-flex items-center gap-1" aria-expanded={laptopsOpen} onClick={() => setLaptopsOpen((value) => !value)}>
                Laptops <span aria-hidden="true">▾</span>
              </button>
              {laptopsOpen ? (
                <div className="absolute left-0 top-full z-20 w-64 rounded-xl bg-white p-2 shadow-card ring-1 ring-line">
                  <Link to="/products" className="block rounded-lg px-3 py-2 hover:bg-canvas" onClick={() => setLaptopsOpen(false)}>All laptops</Link>
                  {categories.map((category) => (
                    <Link key={category.categoryId} to={`/products?categoryId=${category.categoryId}`} className="block rounded-lg px-3 py-2 hover:bg-canvas" onClick={() => setLaptopsOpen(false)}>
                      {category.categoryName}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <NavLink to="/brands" className={({ isActive }) => isActive ? 'text-primary' : ''}>Brands</NavLink>
            <NavLink to="/deals" className={({ isActive }) => isActive ? 'text-primary' : ''}>Deals</NavLink>
            <NavLink to="/compare" className={({ isActive }) => isActive ? 'text-primary' : ''}>Compare</NavLink>
            <NavLink to="/faq" className={({ isActive }) => isActive ? 'text-primary' : ''}>Help</NavLink>
            <p className="ml-auto text-xs font-medium text-muted">Coupons are checked by the server at checkout</p>
          </div>
        </div>
      </div>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <button className="absolute inset-0 bg-navy/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <nav className="absolute left-0 top-0 flex h-full w-[min(100%,20rem)] flex-col gap-1 overflow-y-auto bg-white p-5" aria-label="Mobile">
            <div className="mb-3 flex items-center justify-between">
              <Logo />
              <button type="button" aria-label="Close" onClick={() => setOpen(false)}>✕</button>
            </div>
            <Link className="rounded-lg px-3 py-2 font-semibold hover:bg-canvas" to="/products" onClick={() => setOpen(false)}>All laptops</Link>
            {categories.map((category) => (
              <Link key={category.categoryId} className="rounded-lg px-3 py-2 hover:bg-canvas" to={`/products?categoryId=${category.categoryId}`} onClick={() => setOpen(false)}>{category.categoryName}</Link>
            ))}
            <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/brands" onClick={() => setOpen(false)}>Brands</Link>
            <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/deals" onClick={() => setOpen(false)}>Deals</Link>
            <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/compare" onClick={() => setOpen(false)}>Compare</Link>
            <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/faq" onClick={() => setOpen(false)}>Help</Link>
            <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/orders" onClick={() => setOpen(false)}>Track order</Link>
            {user ? (
              <>
                <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/account" onClick={() => setOpen(false)}>My account</Link>
                {isAdminRole(user.role) ? <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/admin" onClick={() => setOpen(false)}>Admin</Link> : null}
                <button type="button" className="rounded-lg px-3 py-2 text-left hover:bg-canvas" onClick={() => { void signOut(); setOpen(false); }}>Sign out</button>
              </>
            ) : (
              <Link className="rounded-lg px-3 py-2 hover:bg-canvas" to="/login" onClick={() => setOpen(false)}>Sign in</Link>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
