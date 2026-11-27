import { NavLink } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const links = [
  ['/admin', 'Dashboard'],
  ['/admin/products', 'Products'],
  ['/admin/orders', 'Orders'],
  ['/admin/brands', 'Brands'],
  ['/admin/categories', 'Categories'],
  ['/admin/coupons', 'Coupons'],
  ['/admin/stock', 'Stock'],
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="bg-navy text-white lg:min-h-screen">
        <div className="flex items-center justify-between px-5 py-5">
          <a href="#/" className="font-head text-lg font-extrabold">Lap<span className="text-accent">Zone</span></a>
          <div className="flex items-center gap-2">
            <a href="#/" className="rounded-full border border-white/20 px-3 py-1 text-xs">View store</a>
            <button type="button" className="rounded-full border border-white/20 px-3 py-1 text-xs lg:hidden" onClick={() => void signOut()}>Sign out</button>
          </div>
        </div>
        <p className="px-5 text-[11px] uppercase tracking-wider text-white/40">Manage</p>
        <nav className="mt-2 flex gap-1 overflow-x-auto px-3 pb-4 lg:block lg:space-y-1 lg:overflow-visible" aria-label="Admin">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              className={({ isActive }) => `block whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? 'bg-primary text-white' : 'text-white/80 hover:bg-white/10'}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden items-center justify-between px-5 py-5 text-sm lg:flex">
          <div>
            <p className="font-semibold">{user?.fullName}</p>
            <p className="text-xs text-white/50">{user?.role || 'Staff'}</p>
          </div>
          <button type="button" className="text-xs underline" onClick={() => void signOut()}>Sign out</button>
        </div>
      </aside>
      <div className="min-w-0">
        <main id="main" className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
