import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '@/context/ToastContext';
import { Logo } from './Header';

export function Footer() {
  const toast = useToast();
  const [email, setEmail] = useState('');

  function subscribe(event: React.FormEvent) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.push('Enter a valid email address.', 'error');
      return;
    }
    setEmail('');
    toast.push('There is no newsletter endpoint, so this address was not sent to the server.', 'info');
  }

  return (
    <footer className="mt-16 bg-navy text-sm text-white">
      <div className="page-wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-white/75">Clear specs, live prices and delivery you can track. Pay on delivery or with the mock online payment.</p>
          <form onSubmit={subscribe} className="mt-4 flex max-w-sm gap-2">
            <label className="sr-only" htmlFor="newsletter">Email address</label>
            <input id="newsletter" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email address" className="h-11 min-w-0 flex-1 rounded-xl px-3 text-ink" />
            <button type="submit" className="h-11 rounded-xl bg-accent px-4 font-semibold text-navy">Subscribe</button>
          </form>
        </div>
        <FooterColumn title="Shop" links={[
          ['/products?categoryId=3', 'Student'],
          ['/products?categoryId=2', 'Business'],
          ['/products?categoryId=1', 'Gaming'],
          ['/products?categoryId=4', 'Professional'],
          ['/deals', 'Deals'],
          ['/compare', 'Compare laptops'],
        ]} />
        <FooterColumn title="Customer care" links={[
          ['/faq', 'Help center'],
          ['/faq#delivery', 'Shipping and delivery'],
          ['/legal/return-refund-policy', 'Returns and refunds'],
          ['/orders', 'Track order'],
          ['/contact', 'Contact us'],
        ]} />
        <FooterColumn title="Company" links={[
          ['/about', 'About us'],
          ['/contact', 'Contact us'],
          ['/legal/terms-and-conditions', 'Terms of use'],
          ['/legal/privacy-policy', 'Privacy policy'],
          ['/login?next=/admin', 'Staff sign-in'],
        ]} />
      </div>
      <div className="border-t border-white/10">
        <div className="page-wrap flex flex-col gap-2 py-4 text-xs text-white/60 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} LapZone. University project. Product data comes from the LapZone API.</p>
          <p>Cash on delivery · Mock online payment · No card data is stored</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map(([to, label]) => (
          <li key={to + label}><Link className="text-white/85 hover:text-accent" to={to}>{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
