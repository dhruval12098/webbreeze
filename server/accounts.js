import 'server-only';
import crypto from 'crypto';
import { after } from 'next/server';
import { db } from './db';
import { esc, sendMail, siteUrl } from './mail';

const HOUR = 60 * 60 * 1000;
const hash = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// The same address in capitals is the same person. Gives back null when it is not one email address.
export function cleanEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 255 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email) ? email : null;
}

export const publicUser = (user) => ({
  id: user.id,
  email: user.email,
  name: user.name || user.full_name,
  created_at: user.created_at,
  is_verified: user.is_verified === true,
  auth_method: user.auth_method,
});

// ---- One-time links ----
// verify: the address someone registered with. email: a new address. reset: a forgotten password.
const LINKS = {
  verify: { hours: 48, page: 'confirm-email' },
  email: { hours: 24, page: 'confirm-email' },
  reset: { hours: 1, page: 'reset-password' },
};

// The code comes after "#", so it is never sent to a server, a log or another website.
async function makeLink(userId, purpose, email) {
  const token = crypto.randomBytes(32).toString('base64url');
  // Only the newest link of each kind works.
  const { error: oldError } = await db.from('account_tokens').delete().eq('user_id', userId).eq('purpose', purpose);
  if (oldError) throw oldError;
  const expires_at = new Date(Date.now() + LINKS[purpose].hours * HOUR).toISOString();
  const { error } = await db.from('account_tokens').insert({ token_hash: hash(token), user_id: userId, purpose, email, expires_at });
  if (error) throw error;
  return `${siteUrl()}/${LINKS[purpose].page}#${token}`;
}

export async function findLink(token, purposes) {
  const { data, error } = await db
    .from('account_tokens')
    .select('*')
    .eq('token_hash', hash(token))
    .in('purpose', purposes)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data;
}

// True for one caller only, also when the link is used twice at the same moment.
export async function useUpLink(link) {
  const { data, error } = await db.from('account_tokens').delete().eq('token_hash', link.token_hash).select('token_hash');
  if (error) throw error;
  return data.length === 1;
}

export const dropLinks = (userId) => db.from('account_tokens').delete().eq('user_id', userId);

// ---- Emails ----
// They never repeat a name or text that a visitor typed, so nobody can use them to send a message to a stranger.
const page = (title, lines, button) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
    <h2 style="color: #594B00;">${title}</h2>
    ${lines.map((line) => `<p>${line}</p>`).join('\n    ')}
    ${button ? `<p><a href="${esc(button.href)}" style="display: inline-block; padding: 12px 24px; background: #594B00; color: #fff; text-decoration: none; border-radius: 8px;">${button.text}</a></p>
    <p style="font-size: 13px;">If the button does not work, copy this address into your browser:<br>${esc(button.href)}</p>` : ''}
    <p>Breeze and Grains</p>
  </div>`;
const IGNORE = 'If this was not you, you can ignore this email. Nothing changes.';

// Sent after the reply, so its speed does not show whether an account exists.
const later = (what, job) => after(() => job().catch((error) => console.error(`${what} email failed:`, error?.message)));

export const sendVerifyMail = (user) =>
  later('Confirm address', async () =>
    sendMail({
      to: user.email,
      subject: 'Please confirm your email address - Breeze and Grains',
      html: page('Confirm your email address', ['An account was made on our website with this email address. Please confirm that it is yours. The link works for 48 hours.', IGNORE], {
        text: 'Confirm my email',
        href: await makeLink(user.id, 'verify', user.email),
      }),
    })
  );

export const sendEmailChangeMail = (user, email) =>
  later('Change address', async () =>
    sendMail({
      to: email,
      subject: 'Please confirm your new email address - Breeze and Grains',
      html: page('Confirm your new email address', ['Someone asked to use this email address for their account on our website. The link works for 24 hours.', IGNORE], {
        text: 'Use this email address',
        href: await makeLink(user.id, 'email', email),
      }),
    })
  );

export const sendResetMail = (user) =>
  later('Reset password', async () =>
    user.auth_method === 'google'
      ? sendMail({
          to: user.email,
          subject: 'Logging in to Breeze and Grains',
          html: page('You log in with Google', ['Someone asked for a new password for this email address. Your account has no password: please use the "Continue with Google" button on our login page.', IGNORE]),
        })
      : sendMail({
          to: user.email,
          subject: 'Choose a new password - Breeze and Grains',
          html: page('Choose a new password', ['Someone asked for a new password for your account. The link works once, for one hour.', IGNORE], {
            text: 'Choose a new password',
            href: await makeLink(user.id, 'reset', user.email),
          }),
        })
  );

export const sendChangedMail = (to, what) =>
  later('Account changed', () =>
    sendMail({
      to,
      subject: `Your ${what} was changed - Breeze and Grains`,
      html: page(`Your ${what} was changed`, [`The ${what} of your account on our website was just changed.`, 'If this was not you, please contact us straight away.']),
    })
  );

// Part of the daily check: keep no more than is needed.
export async function tidyAccounts() {
  const now = new Date().toISOString();
  const week = new Date(Date.now() - 7 * 24 * HOUR).toISOString();
  const results = await Promise.all([
    db.from('user_sessions').delete().lt('expires_at', now),
    db.from('admin_sessions').delete().lt('expires_at', now),
    db.from('account_tokens').delete().lt('expires_at', now),
    db.from('newsletter_subscribers').delete().is('confirmed_at', null).lt('created_at', week),
  ]);
  const failed = results.find((r) => r.error);
  if (failed) throw failed.error;
  return 'done';
}
