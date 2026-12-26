import { db } from '@/server/db';
import { fail, json, pick, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { PLACE_FIELDS } from '@/server/fields';

export const GET = route(async (request, { params }) => {
  const { id } = await params;
  const { data, error } = await db.from('nearby_places').select('*').eq('id', id).maybeSingle();
  if (error || !data) return fail('Place not found', 404);
  return json({ success: true, data });
});

// Changes only the fields that were sent; creates the place if the ID does not exist yet.
export const PUT = adminRoute(async (request, { params }) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return fail('Invalid place ID');
  const values = pick(await request.json(), PLACE_FIELDS);
  let { data, error } = await db.from('nearby_places').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id).select();
  if (!error && !data.length) ({ data, error } = await db.from('nearby_places').insert([{ ...values, id }]).select());
  if (error) return serverError(error, 'Saving nearby place');
  return json({ success: true, data });
});

export const DELETE = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const { error } = await db.from('nearby_places').delete().eq('id', id);
  if (error) return serverError(error, 'Deleting nearby place');
  return json({ success: true, message: 'Nearby place deleted successfully' });
});
