import { fail, json } from '@/server/http';
import { adminRoute } from '@/server/session';
import { IMAGE_FOLDERS, removeImage, saveImage } from '@/server/storage';

// POST - store an image for the admin content pages
export const POST = adminRoute(async (request) => {
  const form = await request.formData();
  const folder = form.get('folder');
  if (!IMAGE_FOLDERS.includes(folder)) return fail('Unknown image folder');
  const saved = await saveImage(form.get('image'), folder, { allowSvg: true });
  if (saved.error) return fail(saved.error);
  return json({ success: true, publicUrl: saved.url }, 201);
});

export const DELETE = adminRoute(async (request) => {
  const { imageUrl } = await request.json();
  if (!imageUrl) return fail('Image URL is required');
  if (!(await removeImage(imageUrl))) return fail('The image could not be deleted', 500);
  return json({ success: true, message: 'Image deleted successfully' });
});
