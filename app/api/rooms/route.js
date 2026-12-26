import { db } from '@/server/db';
import { json, pick, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { ROOM_FIELDS } from '@/server/fields';

export const GET = route(async () => {
  const { data, error } = await db.from('rooms').select('*');
  if (error) return serverError(error, 'Reading rooms');
  return json({ success: true, data });
});

export const POST = adminRoute(async (request) => {
  const { data, error } = await db.from('rooms').insert([pick(await request.json(), ROOM_FIELDS)]).select();
  if (error) return serverError(error, 'Creating room');
  return json({ success: true, data }, 201);
});
