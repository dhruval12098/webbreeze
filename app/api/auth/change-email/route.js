import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json } from '@/server/http';
import { cleanEmail, sendEmailChangeMail } from '@/server/accounts';
import { userRoute } from '@/server/session';
import { tooMany } from '@/server/rate-limit';

// POST { email, password }. Nothing changes until the link sent to the new address is used.
export const POST = userRoute(async (request, context, { user }) => {
  if (user.auth_method === 'google') return fail('You log in with Google, so your email address comes from your Google account');
  const limited = await tooMany(request, 'change-email', 5, 60, user.id);
  if (limited) return limited;

  const input = await request.json();
  const email = cleanEmail(input.email);
  if (!email) return fail('Please enter a valid email address');
  if (email === user.email) return fail('This is already your email address');
  if (!user.password_hash || !(await bcrypt.compare(String(input.password ?? ''), user.password_hash))) return fail('Your current password is not correct');

  const { data: taken, error } = await db.from('users').select('id').eq('email', email).limit(1);
  if (error) throw error;
  if (taken.length) return fail('This email address is already used by another account', 409);
  sendEmailChangeMail(user, email);
  return json({ success: true, message: 'We have sent a link to the new address. Your email address changes when you open it.' });
});
