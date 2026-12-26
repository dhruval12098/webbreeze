import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { googleClient, googleProfile, OAUTH_COOKIE, OAUTH_PATH } from '@/server/google';
import { siteUrl } from '@/server/mail';
import { createUserSession, makeCookie, readCookie } from '@/server/session';

const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Google sends people back here. The login is set as a cookie; nothing secret goes into the page address.
export async function GET(request) {
  const go = (path, headers = {}) => {
    const response = NextResponse.redirect(siteUrl() + path);
    response.headers.append('Set-Cookie', makeCookie(OAUTH_COOKIE, '', 0, OAUTH_PATH));
    if (headers['Set-Cookie']) response.headers.append('Set-Cookie', headers['Set-Cookie']);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  };

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const [state, verifier] = readCookie(request, OAUTH_COOKIE).split('.');
    const client = googleClient();
    if (!client || !code || !state || !verifier || !same(searchParams.get('state') || '', state)) return go('/login?error=google_auth_failed');

    const person = await googleProfile(client, code, verifier);
    if (!person) return go('/login?error=google_auth_failed');

    const details = { full_name: person.name, avatar_url: person.picture, is_verified: true };
    const { data: existing, error: findError } = await db.from('users').select('*').eq('email', person.email).maybeSingle();
    if (findError) throw findError;
    let user = existing;
    if (user) {
      if (user.auth_method && user.auth_method !== 'google') return go('/login?error=wrong_auth_method');
      if (user.is_active === false) return go('/login?error=account_inactive');
      const { error } = await db.from('users').update(details).eq('id', user.id);
      if (error) console.error('Error updating user info:', error.message);
    } else {
      const { data, error } = await db.from('users').insert({ email: person.email, auth_method: 'google', ...details }).select().single();
      if (error) throw error;
      user = data;
    }

    const { headers } = await createUserSession(request, user.id, 7 * 24);
    return go('/auth/google-success', headers);
  } catch (error) {
    // Only the message: the full error holds the one-time code and the client secret.
    console.error('Google sign-in failed:', error?.message);
    return go('/login?error=google_auth_failed');
  }
}
