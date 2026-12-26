import { db } from '@/server/db';
import { fail, json, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { removeImage, saveImage } from '@/server/storage';

const LIMITS = { guest: 20, homestay: 30 };

export const GET = route(async (request) => {
  const type = new URL(request.url).searchParams.get('type');
  let query = db.from('gallery_images').select('*').order('sort_order', { ascending: true });
  if (type) query = query.eq('gallery_type', type);
  const { data, error } = await query;
  if (error) return serverError(error, 'Reading gallery');
  return json({ success: true, images: data });
});

export const POST = adminRoute(async (request) => {
  const form = await request.formData();
  const image = form.get('image');
  const type = form.get('galleryType');
  if (!image || !type) return fail('Image file and gallery type are required');
  if (!Object.hasOwn(LIMITS, type)) return fail('Invalid gallery type');
  if (image.size > 1024 * 1024) return fail('Image file size must be less than 1MB');

  const { count, error: countError } = await db.from('gallery_images').select('*', { count: 'exact', head: true }).eq('gallery_type', type);
  if (countError) return serverError(countError, 'Counting gallery');
  if (count >= LIMITS[type]) return fail(`Cannot add more than ${LIMITS[type]} images to ${type} gallery`);

  const saved = await saveImage(image, `gallery/${type}`);
  if (saved.error) return fail(saved.error);

  const order = parseInt(form.get('sortOrder'), 10);
  const { data, error } = await db
    .from('gallery_images')
    .insert({ image_url: saved.url, gallery_type: type, sort_order: Number.isNaN(order) ? null : order, file_size_kb: Math.round(image.size / 1024) })
    .select()
    .single();
  if (error) {
    await removeImage(saved.url);
    return serverError(error, 'Saving gallery image');
  }
  return json({ success: true, image: data });
});

export const DELETE = adminRoute(async (request) => {
  const { imageUrl } = await request.json();
  if (!imageUrl) return fail('Image URL is required');
  const { error } = await db.from('gallery_images').delete().eq('image_url', imageUrl);
  if (error) return serverError(error, 'Deleting gallery image');
  const storageDeleted = await removeImage(imageUrl);
  return json({ success: true, message: 'Image deleted successfully', storageDeleted });
});
