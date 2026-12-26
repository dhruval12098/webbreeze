import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { dropLinks, findLink, sendChangedMail, useUpLink } from '@/server/accounts';
import { endAllUserSessions } from '@/server/session';
import { tooMany } from '@/server/rate-limit';
import { passwordProblem } from '@/app/lib/password-rules';

const OLD = 'This link has expired or was already used. Please ask for a new one.';

// POST { token, password } from the link in the email
export const POST = route(async (request) => {
  const limited = await tooMany(request, 'reset', 20, 15);
  if (limited) return limited;
  const { token, password } = await request.json();
  const link = token && (await findLink(token, ['reset']));
  if (!link) return fail(OLD);
  // A refused password does not use up the link.
  const problem = passwordProblem(password, { email: link.email });
  if (problem) return fail(problem);
  if (!(await useUpLink(link))) return fail(OLD);

  // The link arrived at this address, so the address is confirmed as well.
  const { data, error } = await db
    .from('users')
    .update({ password_hash: await bcrypt.hash(password, 10), is_verified: true, updated_at: new Date().toISOString() })
    .eq('id', link.user_id)
    .eq('email', link.email)
    .select('id');
  if (error) throw error;
  if (!data.length) return fail(OLD);
  await dropLinks(link.user_id);
  await endAllUserSessions(link.user_id);
  sendChangedMail(link.email, 'password');
  return json({ success: true, message: 'Your password was changed. Please log in with the new one.' });
});
