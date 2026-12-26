import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { cleanEmail, sendResetMail } from '@/server/accounts';
import { tooMany } from '@/server/rate-limit';

// POST { email }. The answer is always the same, so it does not reveal who has an account.
export const POST = route(async (request) => {
  const email = cleanEmail((await request.json()).email);
  if (!email) return fail('Please enter your email address');
  const limited = (await tooMany(request, 'forgot', 5, 60, email)) || (await tooMany(request, 'forgot-ip', 20, 60));
  if (limited) return limited;

  const { data: user, error } = await db.from('users').select('*').eq('email', email).eq('is_active', true).maybeSingle();
  if (error) throw error;
  if (user) sendResetMail(user);
  return json({ success: true, message: 'If there is an account with this email address, we have sent it a link. Please also look in the spam folder.' });
});
