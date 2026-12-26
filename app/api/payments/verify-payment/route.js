import { db } from '@/server/db';
import { fail, json, serverError } from '@/server/http';
import { syncBooking } from '@/server/payments';
import { signatureMatches } from '@/server/razorpay';
import { userRoute } from '@/server/session';

// POST - called by the checkout page right after paying. The signature shows the message comes from Razorpay;
// the amount and result are then read from Razorpay itself.
export const POST = userRoute(async (request, context, { userId }) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = await request.json();
  if (!orderId || !paymentId) return fail('Order and payment are required');
  if (!signatureMatches(`${orderId}|${paymentId}`, signature, process.env.RAZORPAY_KEY_SECRET)) return fail('Payment could not be verified', 400);

  const { data: payment, error } = await db.from('payments').select('booking_id').eq('razorpay_order_id', String(orderId)).maybeSingle();
  if (error) return serverError(error, 'Reading payment');
  const mine = () => db.from('bookings').select('booking_status').eq('id', payment.booking_id).eq('user_id', userId).maybeSingle();
  if (!payment || !(await mine()).data) return fail('Booking not found', 404);

  await syncBooking(payment.booking_id);
  const { data: booking, error: readError } = await mine();
  if (readError) return serverError(readError, 'Reading booking');
  return json({ success: true, confirmed: booking.booking_status === 'confirmed' });
});
