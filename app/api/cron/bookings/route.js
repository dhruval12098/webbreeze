import { json, route, fail } from '@/server/http';
import { retryEmails } from '@/server/booking-emails';
import { releaseOldHolds } from '@/server/bookings';
import { syncRefunds } from '@/server/payments';
import { tidyAccounts } from '@/server/accounts';
import crypto from 'crypto';

// GET - the daily check, started by Vercel (see "crons" in vercel.json), which sends CRON_SECRET.
// It finds payments and refunds we were not told about, frees unpaid dates, resends failed emails
// and deletes old logins, used-up links and newsletter addresses that were never confirmed.
export const GET = route(async (request) => {
  const secret = process.env.CRON_SECRET;
  const given = (request.headers.get('authorization') || '').replace(/^bearer /i, '');
  const hash = (value) => crypto.createHash('sha256').update(value).digest();
  if (!secret || !crypto.timingSafeEqual(hash(given), hash(secret))) return fail('Not allowed', 401);

  const result = {};
  for (const [name, job] of Object.entries({ holds: releaseOldHolds, refunds: syncRefunds, emails: retryEmails, accounts: tidyAccounts })) {
    try {
      result[name] = await job();
    } catch (error) {
      console.error('Daily check failed:', name, error?.message);
      result[name] = 'failed';
    }
  }
  return json({ success: !Object.values(result).includes('failed'), ...result });
});
