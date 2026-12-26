import 'server-only';
import { google } from 'googleapis';
import { siteUrl } from './mail';

export const OAUTH_PATH = '/api/auth/callback/google';
export const OAUTH_COOKIE = 'bg_oauth';

export function googleClient() {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) {
    console.error('Google sign-in is not set up');
    return null;
  }
  return new google.auth.OAuth2({ clientId: id, clientSecret: secret, redirectUri: siteUrl() + OAUTH_PATH, transporterOptions: { timeout: 8000 } });
}

// Who Google says this is, or null when Google has not confirmed the address.
export async function googleProfile(client, code, codeVerifier) {
  const { tokens } = await client.getToken({ code, codeVerifier });
  client.setCredentials(tokens);
  const { data } = await google.oauth2({ version: 'v2', auth: client }).userinfo.get({}, { timeout: 8000 });
  return data.email && data.verified_email ? { email: data.email.toLowerCase(), name: data.name, picture: data.picture } : null;
}
