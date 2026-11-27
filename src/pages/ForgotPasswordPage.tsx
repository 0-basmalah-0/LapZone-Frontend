import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, PageHeader, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { forgotPassword } from '@/services/commerce';
import { explain, formErrors } from '@/utils/errors';

export function ForgotPasswordPage() {
  useTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [field, setField] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    setField('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setField('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const result = await forgotPassword(email.trim());
      const text = typeof result === 'string' ? result : 'If that account exists, the server accepted the reset request. Use the token from the response or your email on the reset page.';
      setMessage(text);
    } catch (err) {
      setField(formErrors(err).email ?? '');
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-wrap max-w-xl py-10">
      <PageHeader title="Forgot password" subtitle="We send only the email address to the reset endpoint." />
      <form className="space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line/70" onSubmit={(event) => void submit(event)}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {message ? <Alert tone="success">{message}</Alert> : null}
        <TextField label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} error={field} required />
        <Button type="submit" loading={loading}>Request reset</Button>
        <p className="text-sm"><Link className="font-semibold text-primary" to="/reset-password">I already have a reset token</Link></p>
      </form>
    </section>
  );
}
