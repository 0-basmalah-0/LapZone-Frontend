import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, PageHeader, PasswordHint, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { resetPassword } from '@/services/commerce';
import { explain, formErrors } from '@/utils/errors';

export function ResetPasswordPage() {
  useTitle('Reset password');
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    if (!email.trim() || !token.trim() || password.length < 8) {
      setError('Email, token, and a new password of at least 8 characters are required.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim(), token.trim(), password);
      setDone(true);
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-wrap max-w-xl py-10">
      <PageHeader title="Reset password" subtitle="Use the email and token from the forgot-password response." />
      <form className="space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line/70" onSubmit={(event) => void submit(event)}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {done ? <Alert tone="success">Password updated. You can sign in with the new password.</Alert> : null}
        <TextField label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} error={fields.email} required />
        <TextField label="Reset token" value={token} onChange={(event) => setToken(event.target.value)} error={fields.token} required />
        <div>
          <TextField label="New password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" error={fields.newpassword} required />
          <PasswordHint password={password} />
        </div>
        <Button type="submit" loading={loading}>Update password</Button>
        <p className="text-sm"><Link className="font-semibold text-primary" to="/login">Back to sign in</Link></p>
      </form>
    </section>
  );
}
