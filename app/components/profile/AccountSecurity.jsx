'use client';

import { useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { PASSWORD_HINT, passwordProblem } from '@/app/lib/password-rules';
import { Field, Notice } from '@/app/components/account/AccountCard';
import { callApi } from '@/app/lib/checkout';
import styles from './profile.module.css';

const Row = ({ name, children }) => (
  <div className={styles.row}>
    <span className={styles.name}>{name}</span>
    <span className={styles.value}>{children}</span>
  </div>
);

// A line that opens into a form
function Form({ name, value, button, fields, send }) {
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
    <details>
      <summary>
        <span className={styles.name}>{name}</span>
        <span className={styles.value}>{value}</span>
        <span className={styles.change} />
      </summary>
      <form onSubmit={submit}>
        <Notice result={result} />
        {fields.map(({ name, ...field }) => (
          <Field key={name} {...field} value={values[name] || ''} onChange={(e) => setValues({ ...values, [name]: e.target.value })} />
        ))}
        <button type="submit" disabled={busy} className={`${styles.button} ${styles.main}`}>{busy ? 'One moment...' : button}</button>
      </form>
    </details>
  );
}

const current = { label: 'Current password', type: 'password', autoComplete: 'current-password' };

const longDate = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function ConfirmEmail() {
  const { user } = useAuth();
  const [sent, setSent] = useState(null);
  if (user?.is_verified !== false) return null;

  return (
    <div className={styles.warning}>
      <p>Your email address is not confirmed yet. Please open the link we emailed to you.</p>
      <Notice result={sent} />
      <button type="button" onClick={async () => setSent(await callApi('/api/auth/resend-verification', {}))}>Send the link again</button>
    </div>
  );
}

export default function AccountSecurity() {
  const { user } = useAuth();
  if (!user) return null;
  const google = user.auth_method === 'google';

  return (
    <>
      <section className={styles.group}>
        <h2>Personal details</h2>
        <div className={styles.box}>
          <Row name="Full name">{user.name || 'Not given'}</Row>
          {user.created_at && <Row name="Member since">{longDate(user.created_at)}</Row>}
        </div>
      </section>

      <section className={styles.group}>
        <h2>Security</h2>
        <div className={styles.box}>
          {google ? (
            <>
              <Row name="Email address">{user.email}</Row>
              <Row name="Login">With Google. Your email address and password are managed in your Google account.</Row>
            </>
          ) : (
            <>
              <Form
                name="Email address"
                value={user.email}
                button="Send the link"
                fields={[{ name: 'email', label: 'New email address', type: 'email', autoComplete: 'email' }, { name: 'password', ...current }]}
                send={(values) => callApi('/api/auth/change-email', values)}
              />
              <Form
                name="Password"
                value="••••••••"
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
            </>
          )}
        </div>
      </section>
    </>
  );
}
