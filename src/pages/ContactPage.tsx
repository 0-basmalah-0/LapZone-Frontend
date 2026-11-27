import { useState } from 'react';
import { Alert, Button, PageHeader, TextArea, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';

export function ContactPage() {
  useTitle('Contact');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setNotice('');
    setError('');
    if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.trim().length < 10) {
      setError('Enter your name, a valid email, and a message of at least 10 characters.');
      return;
    }
    setName('');
    setEmail('');
    setMessage('');
    setNotice('The LapZone API has no contact endpoint, so this message was not sent. Use the help center for order, delivery and return questions.');
  }

  return (
    <section className="page-wrap grid gap-8 py-10 lg:grid-cols-2">
      <div>
        <PageHeader title="Contact us" subtitle="Questions about an order are handled from your account." />
        <ul className="space-y-3 text-sm text-secondary">
          <li><span className="font-semibold text-ink">Orders:</span> sign in and open Track order.</li>
          <li><span className="font-semibold text-ink">Delivery and returns:</span> see the help center and the legal documents in the footer.</li>
          <li><span className="font-semibold text-ink">Staff:</span> use Staff sign-in with an admin account.</li>
        </ul>
      </div>
      <form className="space-y-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-line/70" onSubmit={submit}>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {notice ? <Alert tone="info">{notice}</Alert> : null}
        <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} required />
        <TextField label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <TextArea label="Message" value={message} onChange={(event) => setMessage(event.target.value)} required />
        <Button type="submit">Write message</Button>
      </form>
    </section>
  );
}
