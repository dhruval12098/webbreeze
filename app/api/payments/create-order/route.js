import { db } from '@/server/db';
import { fail, json, serverError } from '@/server/http';
import { isHeld } from '@/server/bookings';
import { startPayment } from '@/server/payments';
import { tooMany } from '@/server/rate-limit';
import { userRoute } from '@/server/session';

// POST - gives the guest's own unpaid booking an order to pay. The amount comes from the saved booking.
export const POST = userRoute(async (request, context, { userId }) => {
  const { booking_id } = await request.json();
  if (typeof booking_id !== 'string' || !booking_id) return fail('Booking ID is required');
  const blocked = await tooMany(request, 'pay', 30, 60, userId);
  if (blocked) return blocked;

  const { data: booking, error } = await db.from('bookings').select('*').eq('id', booking_id).eq('user_id', userId).maybeSingle();
  if (error && error.code !== '22P02') return serverError(error, 'Reading booking');
  if (!booking) return fail('Booking not found', 404);
  if (booking.booking_status === 'confirmed') return json({ success: true, paid: true });
  if (!isHeld(booking)) return fail('The time to pay for these dates has ended. Please book again.', 409);

  const { error: problem, status, ...order } = await startPayment(booking);
  return problem ? fail(problem, status) : json({ success: true, ...order });
});
