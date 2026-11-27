import { Link } from 'react-router-dom';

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
        <Link key={to} to={to} className="whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-primary-tint">{label}</Link>
      ))}
    </nav>
  );
}
