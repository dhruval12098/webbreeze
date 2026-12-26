import 'server-only';
import { revalidatePath } from 'next/cache';
import { db } from './db';

// What the public pages show. The pages are built once and kept; they are made again when the admin saves
// something (refreshPages) or after `revalidate` seconds. A failed read throws on purpose: the last good page
// then stays online, and a new release that cannot read the database is not published.
async function read(what, query) {
  const { data, error } = await query;
  if (error) throw new Error(`Reading ${what} for the website failed: ${error.message}`);
  return data;
}

export const refreshPages = () => revalidatePath('/', 'layout');

const firstRow = (table, fields) => async () => (await read(table, db.from(table).select(fields).limit(1)))[0] || null;

export const getHero = firstRow('hero_section', 'title, subtitle, image_urls');
export const getAboutText = firstRow('about_section', 'heading, subheading');
export const getOurStory = firstRow('our_story_section', 'title, description, image_url');
export const getHosts = firstRow('meet_hosts_section', 'title, description, image_url');
export const getDescription = firstRow('descriptions', 'title, content');

export async function getRoom() {
  const room = await firstRow('rooms', 'id, title, label, price, description, image1_url, image2_url, image3_url, image4_url, image5_url')();
  return room && { ...room, price: Number(room.price) };
}

export const getAmenities = () => read('amenities', db.from('amenities').select('id, title, description, icon_url'));
export const getNearbyPlaces = () => read('nearby places', db.from('nearby_places').select('id, title, description, image_url').order('id'));

export async function getGallery() {
  const images = await read('gallery', db.from('gallery_images').select('image_url, gallery_type').order('sort_order', { ascending: true }));
  const of = (type) => images.filter((image) => image.gallery_type === type).map((image) => image.image_url);
  return { guest: of('guest'), homestay: of('homestay') };
}

const AVATARS = ['avatar.jpg', 'avatar2.jpg', 'avatar3.jpg'];

// The newest reviews, and the average of all of them
export async function getReviews(limit) {
  const [rows, ratings] = await Promise.all([
    read('reviews', db.from('guest_reviews').select('id, reviewer_name, designation, review_text, rating, image_url')
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit)),
    read('ratings', db.from('guest_reviews').select('rating')),
  ]);
  const average = ratings.length ? (ratings.reduce((sum, row) => sum + row.rating, 0) / ratings.length).toFixed(1) : null;
  return { average, reviews: rows.map((row, i) => ({ ...row, image_url: row.image_url || `/image/review/${AVATARS[i % AVATARS.length]}` })) };
}
