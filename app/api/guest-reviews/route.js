import { db } from '@/server/db';
import { fail, json, pick, route, serverError } from '@/server/http';
import { listPage } from '@/server/list';
import { requireAdmin } from '@/server/session';
import { REVIEW_FIELDS } from '@/server/fields';
import { removeImage, saveImage } from '@/server/storage';
import { refreshPages } from '@/server/site-content';
import { tooMany } from '@/server/rate-limit';

export const GET = route(async (request) => {
  const { rows, more, error } = await listPage(request, db.from('guest_reviews').select('id, reviewer_name, designation, review_text, rating, date, image_url, created_at'));
  if (error) return serverError(error, 'Reading reviews');
  return json({ success: true, data: rows, more });
});

// Guests send a form, with their photo if they have one. The photo is stored only with a valid review.
export const POST = route(async (request) => {
  const isForm = (request.headers.get('content-type') || '').includes('multipart/form-data');
  const input = isForm ? Object.fromEntries(await request.formData()) : await request.json();

  const isAdmin = !(await requireAdmin(request)).response;
  if (!isAdmin) {
    const limited = await tooMany(request, 'review', 5, 60);
    if (limited) return limited;
  }

  const review = pick(input, REVIEW_FIELDS);
  for (const field of ['reviewer_name', 'designation', 'review_text']) {
    if (typeof review[field] !== 'string' || !review[field].trim()) return fail('Missing required fields');
    review[field] = review[field].trim();
  }
  if (review.reviewer_name.length > 100 || review.designation.length > 100) return fail('Name or designation is too long');
  if (review.review_text.length > 3000) return fail('Review is too long');
  review.rating = Number(review.rating);
  if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) return fail('Rating must be between 1 and 5');

  // Only an admin may choose the date or point to an image that is already stored.
  if (!isAdmin) {
    delete review.date;
    delete review.image_url;
  }

  if (input.photo?.size) {
    const saved = await saveImage(input.photo, 'guest-reviews');
    if (saved.error) return fail(saved.error);
    review.image_url = saved.url;
  }

  const { data, error } = await db.from('guest_reviews').insert([review]).select();
  if (error) {
    if (input.photo?.size) await removeImage(review.image_url);
    return serverError(error, 'Creating review');
  }
  refreshPages();
  return json({ success: true, data }, 201);
});
