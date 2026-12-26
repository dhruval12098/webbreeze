import { db } from '@/server/db';
import { json, pick, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { AMENITY_FIELDS } from '@/server/fields';

export const GET = route(async () => {
  const { data, error } = await db.from('amenities').select('*');
  if (error) return serverError(error, 'Reading amenities');
  return json({ success: true, data });
});

export const POST = adminRoute(async (request) => {
  const { data, error } = await db.from('amenities').insert([pick(await request.json(), AMENITY_FIELDS)]).select();
  if (error) return serverError(error, 'Creating amenity');
  return json({ success: true, data }, 201);
});
