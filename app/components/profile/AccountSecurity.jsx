'use client';

import { useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { PASSWORD_HINT, passwordProblem } from '@/app/lib/password-rules';
import { buttonClass, Field, Notice } from '@/app/components/account/AccountCard';
import { callApi } from '@/app/lib/checkout';

function Form({ title, button, fields, send }) {
  const [values, setValues] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const answer = await send(values);
    if (!answer.error) setValues({});
    setResult(answer);
    setBusy(false);
  };

  return (
    <details className="p-3 sm:p-4 rounded-lg border border-[#594B00]/30">
      <summary className="cursor-pointer font-semibold text-[#173A00] text-sm sm:text-base">{title}</summary>
      <form onSubmit={submit} className="space-y-4 mt-4 max-w-md">
        <Notice result={result} />
        {fields.map(({ name, ...field }) => (
          <Field key={name} {...field} value={values[name] || ''} onChange={(e) => setValues({ ...values, [name]: e.target.value })} />
        ))}
        <button type="submit" disabled={busy} className={buttonClass}>{busy ? 'One moment...' : button}</button>
      </form>
    </details>
  );
}

const current = { label: 'Current password', type: 'password', autoComplete: 'current-password' };

export default function AccountSecurity() {
  const { user } = useAuth();
  const [sent, setSent] = useState(null);
  if (!user) return null;

  return (
    <section className="space-y-3">
      <h3 className="text-xs sm:text-sm font-semibold text-[#173A00]">Security</h3>

      {user.is_verified === false && (
        <div className="p-3 sm:p-4 bg-yellow-50 border border-yellow-300 rounded-lg text-sm sm:text-base text-[#594B00] space-y-3">
          <p>Your email address is not confirmed yet. Please open the link we emailed to you.</p>
          <Notice result={sent} />
          <button type="button" onClick={async () => setSent(await callApi('/api/auth/resend-verification', {}))} className="font-semibold underline">Send the link again</button>
        </div>
      )}

      {user.auth_method === 'google' ? (
        <p className="p-3 sm:p-4 bg-[#FFFBE6] rounded-lg border border-[#594B00]/30 text-sm sm:text-base text-[#594B00]">You log in with Google. Your email address and password are managed in your Google account.</p>
      ) : (
        <>
          <Form
            title="Change password"
            button="Save password"
            fields={[
              { name: 'currentPassword', ...current },
              { name: 'newPassword', label: 'New password', type: 'password', autoComplete: 'new-password', hint: PASSWORD_HINT },
              { name: 'again', label: 'New password again', type: 'password', autoComplete: 'new-password' },
            ]}
            send={({ again, ...values }) => {
              const problem = passwordProblem(values.newPassword, { email: user.email }) || (values.newPassword !== again && 'Passwords do not match');
              return problem ? { error: problem } : callApi('/api/auth/change-password', values);
            }}
          />
          <Form
            title="Change email address"
            button="Send the link"
            fields={[{ name: 'email', label: 'New email address', type: 'email', autoComplete: 'email' }, { name: 'password', ...current }]}
            send={(values) => callApi('/api/auth/change-email', values)}
          />
        </>
      )}
    </section>
  );
}
