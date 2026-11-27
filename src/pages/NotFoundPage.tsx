import { Link } from 'react-router-dom';
import { EmptyState, PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';

export function NotFoundPage() {
  useTitle('Page not found');
  return (
    <section className="page-wrap py-16">
      <PageHeader title="Page not found" />
      <EmptyState title="That page is not part of LapZone" message="Check the address, or go back to the store." action={<Link to="/" className="font-semibold text-primary">Go home</Link>} />
    </section>
  );
}
