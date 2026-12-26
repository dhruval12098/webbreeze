import 'server-only';
import { db } from './db';

const BUCKET = 'homestay-images';
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // Vercel refuses requests above 4.5 MB
export const IMAGE_FOLDERS = ['about/meet-hosts', 'about/our-story', 'hero', 'nearby-places', 'guest-reviews', 'amenities', 'rooms'];

// Decide the type from the file's own bytes; the name and type sent by a browser can be faked.
function imageType(bytes, allowSvg) {
  const ascii = (from, to) => bytes.subarray(from, to).toString('latin1');
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return ['png', 'image/png'];
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return ['webp', 'image/webp'];
  if (/^GIF8[79]a/.test(ascii(0, 6))) return ['gif', 'image/gif'];
  if (ascii(4, 12) === 'ftypavif') return ['avif', 'image/avif'];
  if (allowSvg && /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(bytes.toString('utf8'))) return ['svg', 'image/svg+xml'];
  return null;
}

// Returns { url } or { error } with a message that is safe to show.
export async function saveImage(file, folder, { allowSvg = false } = {}) {
  if (!file || typeof file.arrayBuffer !== 'function') return { error: 'Please choose an image' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'Image must be smaller than 4 MB' };
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = imageType(bytes, allowSvg);
  if (!type) return { error: 'Please upload a JPG, PNG, WebP or GIF image' };

  const [extension, contentType] = type;
  const name = String(file.name || 'image').replace(/\.[^.]*$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 60) || 'image';
  const path = `${folder}/${Date.now()}-${name}.${extension}`;
  const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType, cacheControl: '3600' });
  if (error) {
    console.error('Image upload failed:', error.message);
    return { error: 'The image could not be saved. Please try again.' };
  }
  return { url: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}

// Deletes only files in our own bucket. Any other address is left alone.
export async function removeImage(url) {
  const base = db.storage.from(BUCKET).getPublicUrl('').data.publicUrl;
  if (!String(url).startsWith(base)) return true;
  const path = decodeURIComponent(String(url).slice(base.length).split('?')[0]).replace(/^\/+/, '');
  if (!path) return true;
  const { error } = await db.storage.from(BUCKET).remove([path]);
  if (error) console.error('Image delete failed:', error.message);
  return !error;
}
