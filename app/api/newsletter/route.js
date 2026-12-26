import { after } from 'next/server';
import { db } from '@/server/db';
import { fail, json, route, serverError } from '@/server/http';
import { cleanEmail } from '@/server/accounts';
import { listPage } from '@/server/list';
import { adminRoute } from '@/server/session';
import { sendConfirm } from '@/server/newsletter';
import { tooMany } from '@/server/rate-limit';

// Saves the address and asks its owner to confirm. The answer does not reveal who is already subscribed.
export const POST = route(async (request) => {
  const limited = await tooMany(request, 'newsletter', 10, 60);
  if (limited) return limited;

  const email = cleanEmail((await request.json()).email);
  if (!email) return fail('Valid email is required');

  const { data: found, error: findError } = await db.from('newsletter_subscribers').select('*').eq('email', email).maybeSingle();
  if (findError) return serverError(findError, 'Checking subscriber');
  let subscriber = found;
  if (!subscriber) {
    const { data, error } = await db.from('newsletter_subscribers').insert({ email }).select().single();
    // 23505: the same address was sent twice at once; the other request sends the email
    if (error && error.code !== '23505') return serverError(error, 'Saving subscriber');
    subscriber = data;
  }

  if (subscriber && !subscriber.confirmed_at && !(await tooMany(request, 'newsletter-mail', 3, 1440, email)))
    after(() => sendConfirm(subscriber).catch((error) => console.error('Newsletter email failed:', error?.message)));
  return json({ success: true, message: 'Almost done: please open the link we have just emailed you.' });
});

export const GET = adminRoute(async (request) => {
  const { rows, more, error } = await listPage(request, db.from('newsletter_subscribers').select('id, email, created_at, confirmed_at'));
  if (error) return serverError(error, 'Reading subscribers');
  return json({ success: true, data: rows, more });
});
