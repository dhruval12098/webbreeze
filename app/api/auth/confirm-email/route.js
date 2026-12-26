import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { dropLinks, findLink, sendChangedMail, useUpLink } from '@/server/accounts';
import { tooMany } from '@/server/rate-limit';

const OLD = 'This link has expired or was already used. You can ask for a new one in your profile.';

// POST { token } from the link in the email, for a new account or a new address
export const POST = route(async (request) => {
  const limited = await tooMany(request, 'confirm-email', 20, 15);
  if (limited) return limited;
  const { token } = await request.json();
  const link = token && (await findLink(token, ['verify', 'email']));
  if (!link || !(await useUpLink(link))) return fail(OLD);

  const { data: user, error: userError } = await db.from('users').select('id, email').eq('id', link.user_id).maybeSingle();
  if (userError) throw userError;
  if (!user || (link.purpose === 'verify' && user.email !== link.email)) return fail(OLD);

  const { error } = await db.from('users').update({ email: link.email, is_verified: true, updated_at: new Date().toISOString() }).eq('id', user.id);
  if (error?.code === '23505') return fail('This email address is already used by another account', 409);
  if (error) throw error;
  if (link.purpose === 'email') {
    // Links sent to the old address must stop working.
    await dropLinks(user.id);
    sendChangedMail(user.email, 'email address');
  }
  return json({ success: true, message: 'Thank you. Your email address is confirmed.' });
});
