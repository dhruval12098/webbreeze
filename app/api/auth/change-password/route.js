import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json } from '@/server/http';
import { dropLinks, sendChangedMail } from '@/server/accounts';
import { createUserSession, endAllUserSessions, userRoute } from '@/server/session';
import { tooMany } from '@/server/rate-limit';
import { passwordProblem } from '@/app/lib/password-rules';

// POST { currentPassword, newPassword }. Logs out every other device.
export const POST = userRoute(async (request, context, { user }) => {
  if (user.auth_method === 'google') return fail('You log in with Google, so your account has no password');
  const limited = await tooMany(request, 'change-password', 10, 15, user.id);
  if (limited) return limited;

  const { currentPassword, newPassword } = await request.json();
  if (!user.password_hash || !(await bcrypt.compare(String(currentPassword ?? ''), user.password_hash))) return fail('Your current password is not correct');
  const problem = passwordProblem(newPassword, { email: user.email });
  if (problem) return fail(problem);

  const { error } = await db.from('users').update({ password_hash: await bcrypt.hash(newPassword, 10), updated_at: new Date().toISOString() }).eq('id', user.id);
  if (error) throw error;
  await dropLinks(user.id);
  await endAllUserSessions(user.id);
  const { headers } = await createUserSession(request, user.id, 12);
  sendChangedMail(user.email, 'password');
  return json({ success: true, message: 'Your password was changed. Other devices have been logged out.' }, 200, headers);
});
