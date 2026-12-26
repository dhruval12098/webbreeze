import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json, serverError } from '@/server/http';
import { cleanEmail, sendChangedMail } from '@/server/accounts';
import { adminRoute, createAdminSession, endAllAdminSessions } from '@/server/session';
import { tooMany } from '@/server/rate-limit';
import { MIN_ADMIN_PASSWORD, passwordProblem } from '@/app/lib/password-rules';

export const GET = adminRoute(async (request, context, { admin }) => json({ success: true, admin }));

// PUT { name, email, newPassword, currentPassword }. A new email or password needs the current password.
export const PUT = adminRoute(async (request, context, { admin }) => {
  const input = await request.json();
  const values = {};
  if (input.name !== undefined) {
    values.name = String(input.name).trim();
    if (!values.name || values.name.length > 100) return fail('Please enter a name (up to 100 characters)');
  }
  if (input.email !== undefined && input.email !== admin.email) {
    values.email = cleanEmail(input.email);
    if (!values.email) return fail('Please enter a valid email address');
  }
  if (input.newPassword) {
    const problem = passwordProblem(input.newPassword, { email: values.email || admin.email, min: MIN_ADMIN_PASSWORD });
    if (problem) return fail(problem);
    values.password_hash = await bcrypt.hash(input.newPassword, 10);
  }
  if (!Object.keys(values).length) return json({ success: true, admin });

  const sensitive = values.email || values.password_hash;
  if (sensitive) {
    const limited = await tooMany(request, 'admin-change', 10, 15, admin.id);
    if (limited) return limited;
    const { data: row, error } = await db.from('admins').select('password_hash').eq('id', admin.id).single();
    if (error) throw error;
    if (!(await bcrypt.compare(String(input.currentPassword ?? ''), row.password_hash))) return fail('Your current password is not correct');
  }

  const { data, error } = await db.from('admins').update(values).eq('id', admin.id).select('id, email, name, created_at').single();
  if (error) return serverError(error, 'Updating admin profile');
  if (!sensitive) return json({ success: true, admin: data });

  sendChangedMail(admin.email, values.password_hash ? 'admin password' : 'admin email address');
  await endAllAdminSessions(admin.id);
  const { headers } = await createAdminSession(admin.id);
  return json({ success: true, admin: data }, 200, headers);
});
