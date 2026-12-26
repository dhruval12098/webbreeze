import 'server-only';
import { db } from './db';
import { queueEmails } from './booking-emails';
import { createOrder, createRefund, orderPayments, paymentRefunds, reasonOf, wasRefused } from './razorpay';
import { HOLD_MINUTES } from '@/app/lib/booking-rules';

// A payment moves through: created -> paid. If money has to go back:
// refund_due -> refunding -> refund_pending -> refunded (or refund_failed, which can be tried again).
//
// Every change below is made only if the row is still in the state we expect. The same payment can be reported
// several times at once (checkout page, webhook, daily check), and only one of them may act on it.

const now = () => new Date().toISOString();
export const DATES_TAKEN = '23P01'; // the database refused two active bookings for the same nights
export const DUPLICATE = '23505';

async function one(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

const changePayment = (id, from, values) =>
  one(db.from('payments').update({ ...values, updated_at: now() }).eq('id', id).in('status', from).select()).then((r) => r[0]);

// The guest has paid, but there is no booking to give them. A person decides on the refund; the owner gets an email.
async function markRefundDue(row, reason) {
  if (await changePayment(row.id, ['paid'], { status: 'refund_due', refund_reason: reason })) {
    console.error('Payment needs a refund:', row.id, reason);
  }
  queueEmails(row.booking_id, [`refund_due:${row.id}`]);
  return 'refund_due';
}

// Records a captured payment and confirms its booking. `payment` must come from Razorpay itself.
// Safe to repeat: if an earlier try stopped half way, this one finishes it.
export async function settlePayment(payment) {
  const row = await one(db.from('payments').select('*').eq('razorpay_order_id', payment.order_id).maybeSingle());
  if (!row) return 'unknown_order';
  if (row.razorpay_payment_id && row.razorpay_payment_id !== payment.id) {
    console.error('A second payment was made on one order, check it in Razorpay:', payment.order_id);
    return 'unknown_order';
  }
  if (row.status === 'created') await changePayment(row.id, ['created'], { status: 'paid', razorpay_payment_id: payment.id });
  else if (row.status === 'refund_due') return markRefundDue(row);
  else if (row.status !== 'paid') return 'settled';

  // Razorpay may add its fee on top, so more is fine; less, or another currency, is not.
  if (!(payment.amount >= row.amount_paise) || payment.currency !== row.currency) return markRefundDue(row, 'wrong_amount');

  const paid = {
    booking_status: 'confirmed',
    payment_status: 'success',
    transaction_id: payment.id,
    razorpay_order_id: payment.order_id,
    payment_method: payment.method || null,
    payment_amount: row.amount_paise / 100,
    payment_date: new Date(payment.created_at ? payment.created_at * 1000 : Date.now()).toISOString(),
    cancel_reason: null,
    cancelled_at: null,
    updated_at: now(),
  };
  const confirm = (from) =>
    db.from('bookings').update(paid).eq('id', row.booking_id).eq('booking_status', from).select('id');
  const done = () => {
    queueEmails(row.booking_id, ['confirmed_guest', 'confirmed_owner']);
    return 'confirmed';
  };

  if ((await one(confirm('pending'))).length) return done();

  const booking = await one(
    db.from('bookings').select('booking_status, cancel_reason, transaction_id').eq('id', row.booking_id).single()
  );
  if (booking.transaction_id === payment.id) return booking.booking_status === 'confirmed' ? done() : 'settled';
  if (booking.booking_status === 'confirmed') return markRefundDue(row, 'paid_twice');
  if (!['expired', 'replaced'].includes(booking.cancel_reason)) return markRefundDue(row, 'booking_cancelled');

  // Paid after the hold ran out: the booking is given back only if nobody has taken the dates since.
  const { data, error } = await confirm('cancelled');
  if (error?.code === DATES_TAKEN) return markRefundDue(row, 'dates_taken');
  if (error) throw error;
  return data.length ? done() : settlePayment(payment);
}

// Asks Razorpay about a booking's open orders.
// 'paid', 'processing', 'unpaid', or 'unknown' when Razorpay did not answer. Unknown never means unpaid.
export async function syncBooking(bookingId) {
  const rows = await one(
    db.from('payments').select('razorpay_order_id').eq('booking_id', bookingId).in('status', ['created', 'paid'])
  );
  let state = 'unpaid';
  for (const { razorpay_order_id } of rows) {
    let payments;
    try {
      payments = await orderPayments(razorpay_order_id);
    } catch (error) {
      console.error('Could not check booking', bookingId, reasonOf(error));
      return 'unknown';
    }
    const captured = payments.find((p) => p.status === 'captured');
    if (captured) {
      await settlePayment(captured);
      state = 'paid';
    } else if (state !== 'paid' && payments.some((p) => p.status === 'authorized')) state = 'processing';
  }
  return state;
}

// Gives the guest's booking an order to pay. An order that is still open is used again, so trying again
// cannot lead to paying twice.
export async function startPayment(booking) {
  const state = await syncBooking(booking.id);
  if (state === 'paid') return { paid: true };
  if (state === 'processing') return { error: 'Your last payment is still being processed. Please wait a few minutes.', status: 409 };
  if (state === 'unknown') return { error: 'The payment service is not answering. Please try again in a moment.', status: 503 };

  const openOrder = () =>
    one(db.from('payments').select('*').eq('booking_id', booking.id).eq('status', 'created').maybeSingle());
  let row = await openOrder();
  if (!row) {
    const amount = Math.round(booking.total_amount * 100);
    const order = await createOrder(amount, booking.id);
    // Saved before checkout opens. If two requests arrive together, both use the order that was saved first.
    const { error } = await db
      .from('payments')
      .insert({ booking_id: booking.id, razorpay_order_id: order.id, amount_paise: amount, currency: order.currency });
    if (error && error.code !== DUPLICATE) throw error;
    row = await openOrder();
    if (!row) return { paid: true };
  }
  const left = Math.floor((new Date(booking.hold_expires_at) - Date.now()) / 1000);
  return { orderId: row.razorpay_order_id, amount: row.amount_paise, currency: row.currency, secondsLeft: Math.min(left, HOLD_MINUTES * 60) };
}

// Saves what Razorpay says about a refund.
export async function recordRefund(refund) {
  const row = await one(db.from('payments').select('*').eq('razorpay_payment_id', refund.payment_id).maybeSingle());
  if (!row || (row.refund_id && row.refund_id !== refund.id)) return null;
  const status = { processed: 'refunded', failed: 'refund_failed' }[refund.status] || 'refund_pending';
  // A late "pending" or "failed" message must not undo a finished refund.
  const from = ['paid', 'refund_due', 'refunding', 'refund_pending', 'refund_failed'];
  const saved = await changePayment(row.id, from, {
    status,
    refund_id: status === 'refund_failed' ? null : refund.id,
    refund_amount_paise: Math.min(refund.amount, row.amount_paise),
  });
  if (status === 'refunded') {
    await one(
      db
        .from('bookings')
        .update({ payment_status: 'refunded', refund_amount: refund.amount / 100, updated_at: now() })
        .eq('id', row.booking_id)
        .eq('transaction_id', refund.payment_id)
        .eq('booking_status', 'cancelled')
        .select('id')
    );
  }
  return saved || row;
}

// Sends money back. Called only from an admin's click. Returns the payment row as it now stands.
export async function refundPayment(row, amountPaise) {
  const from = ['paid', 'refund_due', 'refund_failed'];
  // A refund that was cut off before its result was saved can be picked up again after five minutes.
  if (row.status === 'refunding' && Date.now() - new Date(row.updated_at) > 5 * 60 * 1000) from.push('refunding');
  const claimed = await changePayment(row.id, from, { status: 'refunding', refund_amount_paise: amountPaise });
  if (!claimed) return one(db.from('payments').select('*').eq('id', row.id).single());

  try {
    // First look for a refund made by an earlier try whose answer never reached us.
    const earlier = (await paymentRefunds(row.razorpay_payment_id)).find((r) => r.status !== 'failed');
    const refund = earlier || (await createRefund(row.razorpay_payment_id, amountPaise, { booking_id: row.booking_id }));
    return await recordRefund({ ...refund, payment_id: row.razorpay_payment_id });
  } catch (error) {
    console.error('Refund did not complete for payment', row.id, reasonOf(error));
    if (!wasRefused(error)) return claimed; // result unknown: stays "refunding" and is checked again later
    return changePayment(row.id, ['refunding'], { status: 'refund_failed' });
  }
}

// Catches refunds whose result we have not been told.
export async function syncRefunds() {
  const rows = await one(db.from('payments').select('*').in('status', ['refunding', 'refund_pending']).limit(50));
  for (const row of rows) {
    try {
      const refunds = await paymentRefunds(row.razorpay_payment_id);
      const refund = refunds.find((r) => r.id === row.refund_id) || refunds[0];
      if (refund) await recordRefund({ ...refund, payment_id: row.razorpay_payment_id });
      else if (Date.now() - new Date(row.updated_at) > 5 * 60 * 1000) await changePayment(row.id, ['refunding'], { status: 'refund_failed' });
    } catch (error) {
      console.error('Could not check refund', row.id, reasonOf(error));
    }
  }
  return rows.length;
}
