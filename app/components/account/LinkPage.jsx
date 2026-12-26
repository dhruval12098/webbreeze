'use client';

import { useState } from 'react';
import AccountCard, { buttonClass, Notice } from './AccountCard';
import { callApi } from '@/app/lib/checkout';

// A page opened from an email. It waits for a click, because mail programs open links by themselves to check them.
function LinkPage({ title, text, button, send }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    const answer = await send(window.location.hash.slice(1));
    if (!answer.error) window.history.replaceState(null, '', window.location.pathname);
    setResult(answer);
    setBusy(false);
  };

  return (
    <AccountCard title={title} text={result ? null : text}>
      <Notice result={result} />
      {(!result || result.error) && <button type="button" onClick={go} disabled={busy} className={buttonClass}>{busy ? 'One moment...' : button}</button>}
    </AccountCard>
  );
}

export const ConfirmEmail = () => (
  <LinkPage title="Confirm your email address" text="Please press the button to confirm that this email address is yours." button="Confirm my email" send={(token) => callApi('/api/auth/confirm-email', { token })} />
);

export const NewsletterLink = () => (
  <LinkPage
    title="Newsletter"
    text="Please press the button to finish."
    button="Continue"
    send={(hash) => {
      const [action, token] = hash.split('=');
      return ['confirm', 'unsubscribe'].includes(action) ? callApi(`/api/newsletter/${action}`, { token }) : { error: 'This link is not complete. Please copy the whole address from the email.' };
    }}
  />
);
