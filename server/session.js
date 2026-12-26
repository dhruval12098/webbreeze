import 'server-only';
import { refreshPages } from './site-content';
import crypto from 'crypto';
import { db } from './db';
import { fail, route } from './http';
import { clientIp } from './rate-limit';

const HOUR = 60 * 60 * 1000;
const GUEST_COOKIE = 'bg_session';
const ADMIN_COOKIE = 'bg_admin';
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// HttpOnly: scripts on the page can never read it. Lax: other websites cannot send it with their forms.
export function makeCookie(name, value, seconds, path = '/') {
  const secure = process.env.NODE_ENV === 'production' && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(process.env.NEXT_PUBLIC_APP_URL || '');
  return `${name}=${value}; Path=${path}; Max-Age=${Math.max(0, Math.floor(seconds))}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}
const sessionCookie = (name, token, expiresAt) => makeCookie(name, token, (new Date(expiresAt) - Date.now()) / 1000);
export const readCookie = (request, name) => request.cookies.get(name)?.value || '';

// Only a hash is stored, so reading the sessions table does not let anyone sign in.
export async function createUserSession(request, userId, hours) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + hours * HOUR).toISOString();
  await db.from('user_sessions').delete().eq('user_id', userId).lt('expires_at', new Date().toISOString());
  const { error } = await db.from('user_sessions').insert({
    user_id: userId,
    token: hashToken(token),
    expires_at: expiresAt,
    ip_address: clientIp(request),
    user_agent: request.headers.get('user-agent'),
  });
  if (error) throw error;
  return { expiresAt, headers: { 'Set-Cookie': sessionCookie(GUEST_COOKIE, token, expiresAt) } };
}

export async function createAdminSession(adminId, hours = 12) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + hours * HOUR).toISOString();
  await db.from('admin_sessions').delete().eq('admin_id', adminId).lt('expires_at', new Date().toISOString());
  const { error } = await db.from('admin_sessions').insert({
    admin_id: adminId,
    session_token: hashToken(token),
    expires_at: expiresAt,
  });
  if (error) throw error;
  return { expiresAt, headers: { 'Set-Cookie': sessionCookie(ADMIN_COOKIE, token, expiresAt) } };
}

// Each ends the login in this browser and gives back the header that removes the cookie.
export async function endUserSession(request) {
  const { error } = await db.from('user_sessions').delete().eq('token', hashToken(readCookie(request, GUEST_COOKIE)));
  if (error) throw error;
  return { 'Set-Cookie': makeCookie(GUEST_COOKIE, '', 0) };
}
export async function endAdminSession(request) {
  const { error } = await db.from('admin_sessions').delete().eq('session_token', hashToken(readCookie(request, ADMIN_COOKIE)));
  if (error) throw error;
  return { 'Set-Cookie': makeCookie(ADMIN_COOKIE, '', 0) };
}

// After a password change nobody who knew the old one may stay logged in.
export async function endAllUserSessions(userId) {
  const { error } = await db.from('user_sessions').delete().eq('user_id', userId);
  if (error) throw error;
}
export async function endAllAdminSessions(adminId) {
  const { error } = await db.from('admin_sessions').delete().eq('admin_id', adminId);
  if (error) throw error;
}

// Each returns { response } when access is refused.
export async function requireUser(request) {
  const token = readCookie(request, GUEST_COOKIE);
  if (!token) return { response: fail('Please log in', 401) };
  const hashed = hashToken(token);

  const { data: session, error } = await db
    .from('user_sessions')
    .select('user_id, expires_at, users(*)')
    .eq('token', hashed)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  if (!session?.users) return { response: fail('Session has expired. Please log in again.', 401) };
  if (!session.users.is_active) return { response: fail('This account is inactive', 401) };

  // Keep someone who is still active signed in, for example in the middle of a payment.
  let expiresAt = session.expires_at;
  let cookie = null;
  if (new Date(expiresAt) - Date.now() < 10 * 60 * 1000) {
    expiresAt = new Date(Date.now() + 12 * HOUR).toISOString();
    await db.from('user_sessions').update({ expires_at: expiresAt }).eq('token', hashed);
    cookie = sessionCookie(GUEST_COOKIE, token, expiresAt);
  }
  return { user: session.users, userId: session.user_id, expiresAt, cookie };
}

export async function requireAdmin(request) {
  const token = readCookie(request, ADMIN_COOKIE);
  if (!token) return { response: fail('Please log in as an admin', 401) };

  const { data: session, error } = await db
    .from('admin_sessions')
    .select('admin_id, expires_at')
    .eq('session_token', hashToken(token))
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  if (!session) return { response: fail('Session has expired. Please log in again.', 401) };

  const { data: admin, error: adminError } = await db
    .from('admins')
    .select('id, email, name, created_at')
    .eq('id', session.admin_id)
    .maybeSingle();
  if (adminError) throw adminError;
  if (!admin) return { response: fail('Session has expired. Please log in again.', 401) };
  return { admin, expiresAt: session.expires_at };
}

// Route wrappers: the handler runs only for a signed-in guest or admin, in every environment.
export const userRoute = (handler) =>
  route(async (request, context) => {
    const auth = await requireUser(request);
    if (auth.response) return auth.response;
    const response = await handler(request, context, auth);
    if (auth.cookie && !response.headers.has('Set-Cookie')) response.headers.append('Set-Cookie', auth.cookie);
    return response;
  });

export const adminRoute = (handler) =>
  route(async (request, context) => {
    const auth = await requireAdmin(request);
    if (auth.response) return auth.response;
    const response = await handler(request, context, auth);
    if (request.method !== 'GET' && response.ok) refreshPages(); // the public pages show what the admin just saved
    return response;
  });
