import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';

export function AboutPage() {
  useTitle('About');
  return (
    <section className="page-wrap max-w-3xl py-10">
      <PageHeader title="About LapZone" subtitle="A laptop storefront for students, professionals and gamers." />
      <div className="space-y-4 text-sm leading-6 text-secondary">
        <p>LapZone lists live products, prices and stock from the LapZone API. The catalog, cart, checkout, payments and staff tools on this site call that API directly.</p>
        <p>Customers can compare up to three laptops, save a wishlist on this device, and check out with cash on delivery or the mock online payment. Staff with an admin role can manage products, orders, brands, categories, coupons and stock.</p>
        <p>This is a university project. Card numbers typed into the mock payment form stay in the browser and are not sent to the server.</p>
        <p><Link className="font-semibold text-primary" to="/contact">Contact</Link> · <Link className="font-semibold text-primary" to="/faq">Help center</Link></p>
      </div>
    </section>
  );
}
