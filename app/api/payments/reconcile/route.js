import { db } from '@/server/db';
import { json, serverError } from '@/server/http';
import { syncBooking } from '@/server/payments';
import { userRoute } from '@/server/session';

// POST - asks Razorpay about the signed-in guest's recent unpaid bookings.
// The safety net for when the payment webhook did not arrive. It never cancels anything.
export const POST = userRoute(async (request, context, { userId }) => {
  const { data: bookings, error } = await db
    .from('bookings')
    .select('id')
    .eq('user_id', userId)
    .in('booking_status', ['pending', 'cancelled'])
    .gt('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .limit(10);
  if (error) return serverError(error, 'Reading unpaid bookings');
  const results = await Promise.all(bookings.map((b) => syncBooking(b.id)));
  return json({ success: true, updated: results.filter((r) => r === 'paid').length });
});
