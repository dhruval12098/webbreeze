import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { publicUser } from '@/server/accounts';
import { createUserSession } from '@/server/session';
import { tooMany } from '@/server/rate-limit';

// Compared against when there is no account, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('no such account', 10);
// One message for every failure, so it does not reveal which emails have accounts.
const FAILED = 'Invalid email or password. If you signed up with Google, please use the Google button.';

// Password sign-in only. Google sign-in goes through /api/auth/google, where Google confirms the person.
export const POST = route(async (request) => {
  const { email: typed, password, rememberMe } = await request.json();
  if (typeof typed !== 'string' || typeof password !== 'string' || !typed || !password) return fail('Email and password are required');
  const email = typed.trim().toLowerCase();

  const limited = (await tooMany(request, 'login', 10, 15, email)) || (await tooMany(request, 'login-ip', 50, 15));
  if (limited) return limited;

  const { data: user, error } = await db.from('users').select('*').eq('email', email).eq('is_active', true).maybeSingle();
  if (error) throw error;
  const hash = user && user.auth_method !== 'google' ? user.password_hash : null;
  const matches = await bcrypt.compare(password, hash || DUMMY_HASH);
  if (!hash || !matches) return fail(FAILED, 401);

  const { headers } = await createUserSession(request, user.id, rememberMe ? 168 : 12);
  return json({ success: true, user: publicUser(user) }, 200, headers);
});
