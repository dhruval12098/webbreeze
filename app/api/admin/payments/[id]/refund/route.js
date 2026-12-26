import { db } from '@/server/db';
import { fail, json } from '@/server/http';
import { refundPayment } from '@/server/payments';
import { adminRoute } from '@/server/session';

// POST - refunds a payment that has no booking to go with it, or tries a failed refund again.
export const POST = adminRoute(async (request, { params }) => {
  const { data: payment, error } = await db.from('payments').select('*').eq('id', (await params).id).maybeSingle();
  if (error && error.code !== '22P02') throw error;
  if (!payment) return fail('Payment not found', 404);
  if (!['refund_due', 'refund_failed', 'refunding'].includes(payment.status)) return fail('This payment has nothing left to refund', 409);
  const saved = await refundPayment(payment, payment.refund_amount_paise ?? payment.amount_paise);
  return json({ success: true, refund: { status: saved.status, amount: saved.refund_amount_paise / 100 } });
});
