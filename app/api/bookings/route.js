import { db } from '@/server/db';
import { json, serverError } from '@/server/http';
import { createBooking, displayTime, isHeld } from '@/server/bookings';
import { listPage } from '@/server/list';
import { tooMany } from '@/server/rate-limit';
import { userRoute } from '@/server/session';

const GUEST_COLUMNS =
  'id, room_id, guest_name, guest_email, phone, check_in_date, check_out_date, check_in_time, total_guests, special_requests, ' +
  'total_amount, booking_status, payment_status, refund_amount, cancel_reason, hold_expires_at, created_at';

// GET - the signed-in guest's own bookings
export const GET = userRoute(async (request, context, { userId }) => {
  const { rows, more, error } = await listPage(request, db.from('bookings').select(`${GUEST_COLUMNS}, rooms (title)`).eq('user_id', userId));
  if (error) return serverError(error, 'Reading bookings');
  return json({
    success: true,
    more,
    data: rows.map((b) => ({
      ...b,
      room_name: b.rooms?.title || b.room_id,
      check_in_time: displayTime(b.check_in_time),
      can_pay: isHeld(b),
    })),
  });
});

// POST - holds the dates for a short time so the guest can pay
export const POST = userRoute(async (request, context, { user }) => {
  const input = await request.json();
  const blocked = await tooMany(request, 'booking', 20, 60, user.id);
  if (blocked) return blocked;
  const { booking, error, status, total } = await createBooking(user, input);
  return error ? json({ success: false, error, total }, status) : json({ success: true, data: booking }, status);
});
