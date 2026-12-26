import { db } from '@/server/db';
import { json, route, serverError } from '@/server/http';
import { isHeld } from '@/server/bookings';

// GET - dates that cannot be booked: confirmed stays, and unpaid ones still being held
export const GET = route(async (request) => {
  const roomId = new URL(request.url).searchParams.get('room_id');
  let query = db
    .from('bookings')
    .select('check_in_date, check_out_date, booking_status, hold_expires_at')
    .in('booking_status', ['pending', 'confirmed']);
  if (roomId) query = query.eq('room_id', roomId);
  const { data, error } = await query;
  if (error && error.code !== '22P02') return serverError(error, 'Reading availability');
  return json({
    success: true,
    data: (data || [])
      .filter((b) => b.booking_status === 'confirmed' || isHeld(b))
      .map(({ check_in_date, check_out_date, booking_status }) => ({ check_in_date, check_out_date, booking_status })),
  });
});
