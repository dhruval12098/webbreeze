import 'server-only';
import crypto from 'crypto';
import net from 'net';
import { db } from './db';
import { fail } from './http';

// On Vercel this header is set by the platform, so a visitor cannot fake it.
export function clientIp(request) {
  const first = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '').split(',')[0].trim();
  return net.isIP(first) ? first : null;
}

// Counts live in the database because serverless copies of the app share no memory.
// Returns a 429 response once `max` tries are used up within `minutes`, otherwise null.
export async function tooMany(request, action, max, minutes, extra = '') {
  const who = `${clientIp(request) || 'unknown'}|${String(extra).trim().toLowerCase()}`;
  const key = `${action}:${crypto.createHash('sha256').update(who).digest('hex')}`;
  const { data: allowed, error } = await db.rpc('hit_rate_limit', { p_key: key, p_max: max, p_seconds: minutes * 60 });
  if (error) {
    // A counting problem must not lock everyone out.
    console.error('Rate limit check failed:', error.message);
    return null;
  }
  return allowed ? null : fail('Too many attempts. Please wait a few minutes and try again.', 429);
}
