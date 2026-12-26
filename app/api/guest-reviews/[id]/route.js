import { db } from '@/server/db';
import { fail, json, pick, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { REVIEW_FIELDS } from '@/server/fields';
import { removeImage } from '@/server/storage';

export const GET = route(async (request, { params }) => {
  const { id } = await params;
  const { data, error } = await db.from('guest_reviews').select('*').eq('id', id).maybeSingle();
  if (error || !data) return fail('Review not found', 404);
  return json({ success: true, data });
});

export const PUT = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const values = pick(await request.json(), REVIEW_FIELDS);
  if (values.rating !== undefined) {
    values.rating = Number(values.rating);
    if (!Number.isInteger(values.rating) || values.rating < 1 || values.rating > 5) return fail('Rating must be a number between 1 and 5');
  }
  const { data, error } = await db.from('guest_reviews').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id).select();
  if (error) return serverError(error, 'Updating review');
  if (!data.length) return fail('Review not found', 404);
  return json({ success: true, data });
});

export const DELETE = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const { data, error } = await db.from('guest_reviews').delete().eq('id', id).select('image_url');
  if (error) return serverError(error, 'Deleting review');
  if (data[0]?.image_url) await removeImage(data[0].image_url);
  return json({ success: true, message: 'Guest review deleted successfully' });
});
