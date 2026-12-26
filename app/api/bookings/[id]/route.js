import { db } from '@/server/db';
import { fail, json, serverError } from '@/server/http';
import { displayTime, isHeld } from '@/server/bookings';
import { userRoute } from '@/server/session';

// GET - one of the signed-in guest's own bookings.
// Guests cannot change or delete a booking here: payment and cancellation are decided by the server.
export const GET = userRoute(async (request, { params }, { userId }) => {
  const { id } = await params;
  const { data: booking, error } = await db
    .from('bookings')
    .select('*, rooms (title)')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (error && error.code !== '22P02') return serverError(error, 'Reading booking');
  if (!booking) return fail('Booking not found', 404);

  const { data: payments, error: paymentsError } = await db.from('payments').select('status').eq('booking_id', id);
  if (paymentsError) return serverError(paymentsError, 'Reading payments');
  return json({
    success: true,
    data: {
      ...booking,
      room_name: booking.rooms?.title || booking.room_id,
      check_in_time: displayTime(booking.check_in_time),
      can_pay: isHeld(booking),
      refund_coming: booking.booking_status !== 'confirmed' && payments.some((p) => /^refund/.test(p.status)),
    },
  });
});
