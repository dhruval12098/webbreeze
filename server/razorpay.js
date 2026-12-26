import 'server-only';
import crypto from 'crypto';
import Razorpay from 'razorpay';

let client;
const razorpay = () =>
  (client ||= new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET }));

// Razorpay's library never gives up waiting by itself.
async function answer(call) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Razorpay did not answer in time')), 8000);
  });
  try {
    return await Promise.race([call(razorpay()), late]);
  } finally {
    clearTimeout(timer);
  }
}

export const createOrder = (amount, receipt) =>
  answer((r) => r.orders.create({ amount, currency: 'INR', receipt, payment_capture: true }));
export const orderPayments = async (orderId) => (await answer((r) => r.orders.fetchPayments(orderId))).items;
export const paymentRefunds = async (paymentId) => (await answer((r) => r.payments.fetchMultipleRefund(paymentId))).items;
export const createRefund = (paymentId, amount, notes) =>
  answer((r) => r.payments.refund(paymentId, { amount, speed: 'normal', notes }));

// True when Razorpay clearly said no. Anything else (no answer, a fault on their side) leaves the result unknown.
export const wasRefused = (error) => error?.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 429;
export const reasonOf = (error) => error?.error?.description || error?.message || 'unknown error';

export function signatureMatches(text, signature, secret) {
  if (!secret || typeof signature !== 'string') return false;
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(text).digest('hex'));
  const given = Buffer.from(signature);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
