import { db } from '@/server/db';
import { fail, json, route, serverError } from '@/server/http';
import { listPage } from '@/server/list';
import { adminRoute } from '@/server/session';
import { tooMany } from '@/server/rate-limit';

export const POST = route(async (request) => {
  const limited = await tooMany(request, 'enquiry', 10, 60);
  if (limited) return limited;

  const { name, email, phone, selected_date, number_of_guests, message } = await request.json();
  if (!name || !email || !message) return fail('Name, email, and message are required');
  if ([name, email, phone, number_of_guests].some((v) => String(v ?? '').length > 200) || String(message).length > 5000) return fail('Your message is too long');

  const { error } = await db.from('enquiries').insert([{ name, email, phone, selected_date: selected_date || null, number_of_guests, message }]);
  if (error) return serverError(error, 'Saving enquiry');
  return json({ success: true, message: 'Enquiry submitted successfully' });
});

export const GET = adminRoute(async (request) => {
  const { rows, more, error } = await listPage(request, db.from('enquiries').select('id, name, email, phone, selected_date, number_of_guests, message, created_at'));
  if (error) return serverError(error, 'Reading enquiries');
  return json({ success: true, data: rows, more });
});
