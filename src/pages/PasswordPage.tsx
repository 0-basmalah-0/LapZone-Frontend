import { useState } from 'react';
import { AccountNav } from '@/components/AccountNav';
import { Alert, Button, PageHeader, PasswordHint, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { changePassword } from '@/services/commerce';
import { explain, formErrors } from '@/utils/errors';

export function PasswordPage() {
  useTitle('Change password');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSaved(false);
    setFields({});
    if (!currentPassword || newPassword.length < 8) {
      setError('Enter your current password and a new password of at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setSaved(true);
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-wrap max-w-xl py-8">
      <AccountNav />
      <PageHeader title="Password" subtitle="The current and new passwords are sent to the account endpoint." />
      <form className="space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line/70" onSubmit={(event) => void submit(event)}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {saved ? <Alert tone="success">Password updated.</Alert> : null}
        <TextField label="Current password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" error={fields.currentpassword} required />
        <div>
          <TextField label="New password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" error={fields.newpassword} required />
          <PasswordHint password={newPassword} />
        </div>
        <Button type="submit" loading={loading}>Update password</Button>
      </form>
    </section>
  );
}
