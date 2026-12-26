'use client';

import { useState } from 'react';
import AccountCard, { buttonClass, Field, Notice } from './AccountCard';
import { callApi } from '@/app/lib/checkout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(await callApi('/api/auth/forgot-password', { email }));
    setBusy(false);
  };

  return (
    <AccountCard title="Forgot your password?" text="Enter your email address and we will send you a link to choose a new one.">
      <Notice result={result} />
      <form onSubmit={submit} className="space-y-5">
        <Field label="Your email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" disabled={busy} className={buttonClass}>{busy ? 'Sending...' : 'Send the link'}</button>
      </form>
    </AccountCard>
  );
}
