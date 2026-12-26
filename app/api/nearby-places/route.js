import { db } from '@/server/db';
import { json, pick, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { PLACE_FIELDS } from '@/server/fields';

export const GET = route(async () => {
  const { data, error } = await db.from('nearby_places').select('*').order('id');
  if (error) return serverError(error, 'Reading nearby places');
  return json({ success: true, data });
});

// The admin page sends its own ID, so the same place is replaced instead of duplicated.
export const POST = adminRoute(async (request) => {
  const values = pick(await request.json(), ['id', ...PLACE_FIELDS]);
  const { data, error } = await db.from('nearby_places').upsert([values], { onConflict: 'id' }).select();
  if (error) return serverError(error, 'Saving nearby place');
  return json({ success: true, data }, 201);
});
