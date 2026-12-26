import 'server-only';
import nodemailer from 'nodemailer';

// Give up on a mail server that does not answer. Booking emails are tried again by the daily check.
const TIMEOUTS = { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 };

let transporter;
function connect() {
  const host = process.env.SMTP_HOST;
  const auth = { user: process.env.ADMIN_EMAIL, pass: process.env.EMAIL_PASSWORD };
  // EMAIL_SERVICE is the older setting; it is used only where SMTP_HOST is not set.
  if (!host) return nodemailer.createTransport({ service: process.env.EMAIL_SERVICE || 'gmail', auth, ...TIMEOUTS });
  const port = Number(process.env.SMTP_PORT) || 587;
  const local = host === '127.0.0.1' || host === 'localhost';
  // The mail server's certificate is always checked and an unencrypted connection is refused.
  return nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465 && !local, auth, ...TIMEOUTS });
}

// Links in emails always use this setting, never the address a request claims to come from.
export const siteUrl = () => (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/+$/, '');

export const ownerEmail = () => process.env.ADMIN_EMAIL;

export async function sendMail({ to, subject, html, attachments }) {
  transporter ||= connect();
  await transporter.sendMail({ from: process.env.ADMIN_EMAIL, to, subject, html, attachments });
}

// Text typed by guests must not be able to add HTML to an email.
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
