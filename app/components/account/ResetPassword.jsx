'use client';

import { useState } from 'react';
import Link from 'next/link';
import AccountCard, { buttonClass, Field, Notice } from './AccountCard';
import { callApi } from '@/app/lib/checkout';
import { PASSWORD_HINT, passwordProblem } from '@/app/lib/password-rules';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const problem = passwordProblem(password) || (password !== again && 'Passwords do not match');
    if (problem) return setResult({ error: problem });
    setBusy(true);
    const answer = await callApi('/api/auth/reset-password', { token: window.location.hash.slice(1), password });
    // The link is used up: take it out of the address and the browser history.
    if (!answer.error) window.history.replaceState(null, '', window.location.pathname);
    setResult(answer);
    setBusy(false);
  };

  return (
    <AccountCard title="Choose a new password">
      <Notice result={result} />
      {result && !result.error ? (
        <Link href="/login" className={`${buttonClass} inline-block`}>Log in</Link>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Field label="New password" type="password" autoComplete="new-password" hint={PASSWORD_HINT} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Field label="New password again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
          <button type="submit" disabled={busy} className={buttonClass}>{busy ? 'Saving...' : 'Save password'}</button>
          <p className="text-sm"><Link href="/forgot-password" className="text-[#594B00] font-semibold hover:text-[#173A00]">Ask for a new link</Link></p>
        </form>
      )}
    </AccountCard>
  );
}
