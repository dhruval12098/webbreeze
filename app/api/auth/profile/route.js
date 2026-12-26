import { db } from '@/server/db';
import { fail, json, serverError } from '@/server/http';
import { publicUser } from '@/server/accounts';
import { userRoute } from '@/server/session';

export const GET = userRoute(async (request, context, { user }) => json({ success: true, user: publicUser(user) }));

// PUT { name }. The email address is changed through /api/auth/change-email, which checks the new address first.
export const PUT = userRoute(async (request, context, { user, userId }) => {
  const input = await request.json();
  if (input.email !== undefined && input.email !== user.email) return fail('Please change your email address under Security');
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 100) return fail('Please enter your name (up to 100 characters)');

  const { data, error } = await db.from('users').update({ name, updated_at: new Date().toISOString() }).eq('id', userId).select().single();
  if (error) return serverError(error, 'Updating profile');
  return json({ success: true, user: publicUser(data) });
});
