import { after } from 'next/server';
import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { notifyOwner, sendWelcome } from '@/server/newsletter';
import { tooMany } from '@/server/rate-limit';

const OLD = 'This link is no longer valid.';

// POST /api/newsletter/confirm or /unsubscribe with { token } from the link in an email
export const POST = route(async (request, { params }) => {
  const { action } = await params;
  if (!['confirm', 'unsubscribe'].includes(action)) return fail('Not found', 404);
  const limited = await tooMany(request, 'newsletter-link', 20, 15);
  if (limited) return limited;
  const { token } = await request.json();
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(token))) return fail(OLD);

  if (action === 'unsubscribe') {
    const { error } = await db.from('newsletter_subscribers').delete().eq('token', token);
    if (error) throw error;
    return json({ success: true, message: 'You have been unsubscribed and your address was deleted.' });
  }

  // Only the first click matches, so the emails go out once.
  const { data, error } = await db.from('newsletter_subscribers').update({ confirmed_at: new Date().toISOString() }).eq('token', token).is('confirmed_at', null).select();
  if (error) throw error;
  if (!data.length) {
    const { data: already, error: findError } = await db.from('newsletter_subscribers').select('id').eq('token', token).limit(1);
    if (findError) throw findError;
    if (!already.length) return fail(OLD);
  } else {
    after(async () => {
      for (const result of await Promise.allSettled([sendWelcome(data[0]), notifyOwner(data[0])]))
        if (result.status === 'rejected') console.error('Newsletter email failed:', result.reason?.message);
    });
  }
  return json({ success: true, message: 'Thank you. You are subscribed to our newsletter.' });
});
