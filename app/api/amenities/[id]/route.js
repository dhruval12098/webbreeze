import { db } from '@/server/db';
import { fail, json, pick, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { AMENITY_FIELDS } from '@/server/fields';

export const PUT = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const { data, error } = await db.from('amenities').update(pick(await request.json(), AMENITY_FIELDS)).eq('id', id).select();
  if (error) return serverError(error, 'Updating amenity');
  if (!data.length) return fail('Amenity not found', 404);
  return json({ success: true, data });
});

export const DELETE = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const { error } = await db.from('amenities').delete().eq('id', id);
  if (error) return serverError(error, 'Deleting amenity');
  return json({ success: true });
});
