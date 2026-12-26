import bcrypt from 'bcryptjs';
import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { createAdminSession } from '@/server/session';
import { tooMany } from '@/server/rate-limit';

const DUMMY_HASH = bcrypt.hashSync('no such account', 10);

export const POST = route(async (request) => {
  const { email, password } = await request.json();
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) return fail('Email and password are required');

  const limited = (await tooMany(request, 'admin-login', 10, 15, email)) || (await tooMany(request, 'admin-login-ip', 30, 15));
  if (limited) return limited;

  const { data: admin, error } = await db.from('admins').select('*').in('email', [email.trim(), email.trim().toLowerCase()]).limit(1).maybeSingle();
  if (error) throw error;
  const matches = await bcrypt.compare(password, admin?.password_hash || DUMMY_HASH);
  if (!admin || !matches) return fail('Invalid admin email or password', 401);

  const { headers } = await createAdminSession(admin.id);
  return json({ success: true, admin: { id: admin.id, email: admin.email, name: admin.name, created_at: admin.created_at } }, 200, headers);
});
