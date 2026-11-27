import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, PasswordHint, TextField } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTitle } from '@/hooks/useTitle';
import { explain, formErrors, safeNext } from '@/utils/errors';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  useTitle(isRegister ? 'Create account' : 'Sign in');
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'), '/account');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (user) {
    return (
      <section className="page-wrap py-12">
        <Alert tone="info">You are already signed in as {user.fullName}.</Alert>
        <p className="mt-4"><Link className="font-semibold text-primary" to={next}>Continue</Link></p>
      </section>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    if (isRegister && fullName.trim().length < 3) {
      setFields({ fullname: 'Enter your full name (at least 3 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFields({ email: 'Enter a valid email address.' });
      return;
    }
    if (!password) {
      setFields({ password: 'Enter your password.' });
      return;
    }
    if (isRegister && password.length < 8) {
      setFields({ password: 'Use at least 8 characters.' });
      return;
    }
    setLoading(true);
    try {
      if (isRegister) {
        await signUp({ fullName: fullName.trim(), email: email.trim(), password, phone: phone.trim(), address: address.trim() }, remember);
      } else {
        await signIn(email.trim(), password, remember);
      }
      navigate(next, { replace: true });
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-wrap grid items-start gap-8 py-10 lg:grid-cols-[1fr_28rem]">
      <div className="hidden rounded-3xl bg-navy p-10 text-white lg:block">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">LapZone account</p>
        <h1 className="mt-3 text-4xl font-extrabold text-white">Save your cart, addresses and orders.</h1>
        <p className="mt-4 max-w-md text-white/75">Sign in to check out, track an order, or open the staff area when your role is admin.</p>
      </div>
      <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-line/70 sm:p-8">
        <h1 className="text-2xl font-extrabold lg:sr-only">{isRegister ? 'Create account' : 'Sign in'}</h1>
        <div className="mb-6 grid grid-cols-2 rounded-xl bg-canvas p-1 text-sm font-semibold">
          <Link to={`/login?next=${encodeURIComponent(next)}`} className={`rounded-lg px-3 py-2 text-center ${isRegister ? 'text-secondary' : 'bg-white shadow-soft'}`}>Sign in</Link>
          <Link to={`/register?next=${encodeURIComponent(next)}`} className={`rounded-lg px-3 py-2 text-center ${isRegister ? 'bg-white shadow-soft' : 'text-secondary'}`}>Register</Link>
        </div>
        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {isRegister ? (
            <TextField label="Full name" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" error={fields.fullname} required />
          ) : null}
          <TextField label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" error={fields.email} required />
          <div>
            <TextField label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegister ? 'new-password' : 'current-password'} error={fields.password} required />
            {isRegister ? <PasswordHint password={password} /> : null}
          </div>
          {isRegister ? (
            <>
              <TextField label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" hint="Optional. Up to 20 characters." error={fields.phone} />
              <TextField label="Address" value={address} onChange={(event) => setAddress(event.target.value)} autoComplete="street-address" hint="Optional profile address. Delivery addresses are saved separately." error={fields.address} />
            </>
          ) : null}
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            Keep me signed in on this device
          </label>
          <Button type="submit" className="w-full" loading={loading}>{isRegister ? 'Create account' : 'Sign in'}</Button>
        </form>
        <p className="mt-4 text-sm">
          <Link className="font-semibold text-primary" to="/forgot-password">Forgot password?</Link>
        </p>
      </div>
    </section>
  );
}
