import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json, route, serverError } from '@/server/http';
import { cleanEmail, publicUser, sendVerifyMail } from '@/server/accounts';
import { createUserSession } from '@/server/session';
import { tooMany } from '@/server/rate-limit';
import { passwordProblem } from '@/app/lib/password-rules';

export const POST = route(async (request) => {
  const limited = await tooMany(request, 'register', 10, 60);
  if (limited) return limited;

  const input = await request.json();
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || !input.email || !input.password) return fail('Name, email, and password are required');
  if (name.length > 100) return fail('Please use a shorter name');
  const email = cleanEmail(input.email);
  if (!email) return fail('Invalid email format');
  const problem = passwordProblem(input.password, { email });
  if (problem) return fail(problem);

  const exists = 'We could not create an account with this email. If you already have one, please log in.';
  const { data: existing, error: findError } = await db.from('users').select('id').eq('email', email).limit(1);
  if (findError) return serverError(findError, 'Checking email');
  if (existing.length) return fail(exists, 409);

  const { data: user, error } = await db
    .from('users')
    .insert({ name, email, password_hash: await bcrypt.hash(input.password, 10), auth_method: 'password' })
    .select()
    .single();
  if (error?.code === '23505') return fail(exists, 409);
  if (error) return serverError(error, 'Creating user');

  sendVerifyMail(user);
  const { headers } = await createUserSession(request, user.id, (input.rememberMe ? 30 : 7) * 24);
  return json({ success: true, user: publicUser(user) }, 201, headers);
});
