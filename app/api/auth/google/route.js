import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { googleClient, OAUTH_COOKIE, OAUTH_PATH } from '@/server/google';
import { makeCookie } from '@/server/session';
import { siteUrl } from '@/server/mail';

// Starts Google sign-in. The cookie ties Google's answer to this browser, so nobody can slip in their own login.
export async function GET() {
  const client = googleClient();
  if (!client) return NextResponse.redirect(`${siteUrl()}/login?error=google_auth_failed`);
  const state = crypto.randomBytes(24).toString('base64url');
  const verifier = crypto.randomBytes(48).toString('base64url');

  const response = NextResponse.redirect(
    client.generateAuthUrl({
      scope: ['profile', 'email'],
      response_type: 'code',
      prompt: 'select_account', // Ensures the account chooser appears
      state,
      code_challenge_method: 'S256',
      code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
    })
  );
  response.headers.append('Set-Cookie', makeCookie(OAUTH_COOKIE, `${state}.${verifier}`, 600, OAUTH_PATH));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
