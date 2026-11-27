import { NavLink } from 'react-router-dom';

const links = [
  ['/account', 'Profile'],
  ['/account/addresses', 'Addresses'],
  ['/account/password', 'Password'],
  ['/orders', 'Orders'],
];

export function AccountNav() {
  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto" aria-label="Account">
      {links.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/account'}
          className={({ isActive }) => `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
            isActive ? 'bg-primary text-white ring-primary' : 'bg-white text-ink ring-line hover:bg-primary-tint'
          }`}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
