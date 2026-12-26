import { db } from '@/server/db';
import { fail, json, pick, route, serverError } from '@/server/http';
import { adminRoute } from '@/server/session';
import { ROOM_FIELDS } from '@/server/fields';

export const GET = route(async (request, { params }) => {
  const { id } = await params;
  const { data, error } = await db.from('rooms').select('*').eq('id', id).maybeSingle();
  if (error || !data) return fail('Room not found', 404);
  return json({ success: true, data });
});

export const PUT = adminRoute(async (request, { params }) => {
  const { id } = await params;
  const { data, error } = await db.from('rooms').update(pick(await request.json(), ROOM_FIELDS)).eq('id', id).select();
  if (error) return serverError(error, 'Updating room');
  if (!data.length) return fail('Room not found', 404);
  return json({ success: true, data });
});

export const DELETE = adminRoute(async (request, { params }) => {
  const { id } = await params;
  // The live database deletes a room's bookings together with the room, so a room that was ever booked stays
  const { data: booked, error: lookupError } = await db.from('bookings').select('id').eq('room_id', id).limit(1);
  if (lookupError) return serverError(lookupError, 'Checking bookings of room');
  if (booked.length) return fail('This room has bookings, so it cannot be deleted', 409);
  const { error } = await db.from('rooms').delete().eq('id', id);
  if (error) return serverError(error, 'Deleting room');
  return json({ success: true, message: 'Room deleted successfully' });
});
