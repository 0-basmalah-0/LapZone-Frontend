import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, EmptyState, PageHeader } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { getLegalDocument } from '@/services/catalog';
import type { LegalDocument } from '@/types/models';
import { explain } from '@/utils/errors';

export function LegalPage() {
  const { slug = '' } = useParams();
  const [doc, setDoc] = useState<LegalDocument | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useTitle(doc?.title ?? 'Legal');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDoc(null);
    setError('');
    getLegalDocument(slug).then((next) => {
      if (!cancelled) {
        setDoc(next);
        setError('');
      }
    }).catch((err: unknown) => {
      if (!cancelled) {
        setDoc(null);
        setError(explain(err));
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [slug]);

  return (
    <section className="page-wrap max-w-3xl py-10">
      {loading ? <p className="text-sm text-secondary">Loading document…</p> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {doc ? (
        <>
          <PageHeader title={doc.title} subtitle={doc.version ? `Version ${doc.version}` : undefined} />
          <article className="whitespace-pre-wrap rounded-3xl bg-white p-6 text-sm leading-6 text-secondary shadow-soft ring-1 ring-line/70">{doc.content}</article>
        </>
      ) : null}
      {!loading && !doc && !error ? <EmptyState title="Document not found" message="The legal API did not return this page." /> : null}
    </section>
  );
}
