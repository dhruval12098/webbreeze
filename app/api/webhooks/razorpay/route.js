import { db } from '@/server/db';
import { fail, json, route } from '@/server/http';
import { queueEmails } from '@/server/booking-emails';
import { recordRefund, settlePayment } from '@/server/payments';
import { signatureMatches } from '@/server/razorpay';

// POST - Razorpay reports payments and refunds here. In the Razorpay dashboard, turn on:
// payment.captured, payment.failed, order.paid, refund.processed, refund.failed.
// If anything goes wrong the answer is an error, and Razorpay sends the message again later.
export const POST = route(async (request) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error('RAZORPAY_WEBHOOK_SECRET is not set');
    return fail('Not configured', 500);
  }
  const body = await request.text();
  if (!signatureMatches(body, request.headers.get('x-razorpay-signature'), secret)) return fail('Invalid signature', 400);

  const { event, payload } = JSON.parse(body);
  const payment = payload?.payment?.entity;
  const refund = payload?.refund?.entity;

  if ((event === 'payment.captured' || event === 'order.paid') && payment) {
    console.warn('Webhook', event, payment.id, await settlePayment(payment));
  } else if (event === 'payment.failed' && payment?.order_id) {
    // One failed attempt does not end the booking: Razorpay lets the guest try again on the same order.
    const { data, error } = await db.from('payments').select('booking_id').eq('razorpay_order_id', payment.order_id).maybeSingle();
    if (error) throw error;
    if (data) queueEmails(data.booking_id, ['payment_failed']);
  } else if (event?.startsWith('refund.') && refund) {
    await recordRefund(refund);
  }
  return json({ received: true });
});
