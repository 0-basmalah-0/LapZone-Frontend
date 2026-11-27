import { useEffect, useState } from 'react';
import { AccountNav } from '@/components/AccountNav';
import { Alert, Button, PageHeader, TextField } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTitle } from '@/hooks/useTitle';
import { getProfile, updateProfile } from '@/services/commerce';
import { explain, formErrors } from '@/utils/errors';

export function AccountPage() {
  useTitle('Account');
  const { updateLocalUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saved, setSaved] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setInitialLoading(true);
    setLoadError('');
    getProfile().then((profile) => {
      if (cancelled) return;
      setFullName(profile.fullName);
      setEmail(profile.email);
      setPhone(profile.phone ?? '');
      setAddress(profile.address ?? '');
      setRole(profile.role ?? '');
    }).catch((err: unknown) => {
      if (!cancelled) setLoadError(explain(err));
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaved(false);
    setError('');
    setFields({});
    if (fullName.trim().length < 3) {
      setFields({ fullname: 'Enter at least 3 characters.' });
      return;
    }
    setLoading(true);
    try {
      await updateProfile({ fullName: fullName.trim(), phone: phone.trim() || null, address: address.trim() || null });
      updateLocalUser({ fullName: fullName.trim() });
      setSaved(true);
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-wrap max-w-2xl py-8">
      <AccountNav />
      <PageHeader title="Profile" subtitle={role ? `Role: ${role}` : 'Update the name, phone and address stored on your account.'} />
      {initialLoading ? (
        <p className="text-sm text-secondary">Loading profile…</p>
      ) : loadError ? (
        <Alert tone="error">{loadError}</Alert>
      ) : (
        <form className="space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line/70" onSubmit={(event) => void submit(event)}>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {saved ? <Alert tone="success">Profile saved.</Alert> : null}
          <TextField label="Full name" value={fullName} onChange={(event) => setFullName(event.target.value)} error={fields.fullname} required />
          <TextField label="Email" value={email} disabled hint="Email is managed by the account and is not part of the profile update." />
          <TextField label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} error={fields.phone} />
          <TextField label="Address" value={address} onChange={(event) => setAddress(event.target.value)} error={fields.address} hint="This is the profile address. Delivery addresses are saved on the next page." />
          <Button type="submit" loading={loading}>Save profile</Button>
        </form>
      )}
    </section>
  );
}
