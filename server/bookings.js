import 'server-only';
import { after } from 'next/server';
import { db } from './db';
import { sendOnce } from './booking-emails';
import { DATES_TAKEN, refundPayment, syncBooking } from './payments';
import * as rules from '@/app/lib/booking-rules';

const now = () => new Date().toISOString();
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export const isHeld = (booking) => booking.booking_status === 'pending' && new Date(booking.hold_expires_at) > new Date();

export function displayTime(time) {
  if (!time) return time;
  const [hours, minutes] = time.split(':');
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
}

// Checks what the guest typed. Status, price and owner are never read from the request.
function readForm(input) {
  const form = {
    room_id: text(input.room_id, 40),
    check_in_date: text(input.check_in_date, 10),
    check_out_date: text(input.check_out_date, 10),
    check_in_time: text(input.check_in_time, 5) || '12:00',
    total_guests: Number(input.total_guests),
    guest_name: text(input.guest_name, 100),
    guest_email: text(input.guest_email, 254).toLowerCase(),
    phone: text(input.phone, 20),
    special_requests: text(input.special_requests, 1000),
  };
  const today = rules.todayInIndia();
  const nights = rules.daysBetween(form.check_in_date, form.check_out_date);
  const problem =
    (!form.room_id && 'Please choose a room') ||
    (!(rules.isDate(form.check_in_date) && rules.isDate(form.check_out_date)) && 'Please choose valid dates') ||
    (form.check_in_date < today && 'The check-in date has already passed') ||
    (nights < 1 && 'The check-out date must be after the check-in date') ||
    (nights > rules.MAX_NIGHTS && `Online bookings are for up to ${rules.MAX_NIGHTS} nights. Please contact us for longer stays.`) ||
    (rules.daysBetween(today, form.check_in_date) > rules.MAX_DAYS_AHEAD && 'Bookings are open for the next 12 months only') ||
    (!/^(1[2-9]|2[0-3]):[0-5]\d$/.test(form.check_in_time) && 'Check-in is possible from 12:00 PM') ||
    (!(Number.isInteger(form.total_guests) && form.total_guests >= 1 && form.total_guests <= rules.MAX_GUESTS) &&
      `The number of guests must be between 1 and ${rules.MAX_GUESTS}`) ||
    (!form.guest_name && 'Please enter your name') ||
    (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(form.guest_email) && 'Please enter a valid email address') ||
    (!/^\+?[\d\s()-]{7,20}$/.test(form.phone) && 'Please enter a valid phone number') ||
    (input.terms_accepted !== true && 'Please accept the terms and the cancellation policy');
  return problem ? { problem } : { form, nights };
}

const cancelHold = (id, reason) =>
  db
    .from('bookings')
    .update({ booking_status: 'cancelled', payment_status: 'failed', cancel_reason: reason, cancelled_at: now(), updated_at: now() })
    .eq('id', id)
    .eq('booking_status', 'pending')
    .select('id');

// Frees dates whose hold has run out, but only once Razorpay says they were not paid for.
async function release(bookings, reason) {
  for (const { id } of bookings) {
    if ((await syncBooking(id)) !== 'unpaid') continue;
    const { error } = await cancelHold(id, reason);
    if (error) throw error;
  }
}

export async function releaseOldHolds() {
  const { data, error } = await db
    .from('bookings')
    .select('id')
    .eq('booking_status', 'pending')
    .lt('hold_expires_at', now())
    .limit(50);
  if (error) throw error;
  await release(data, 'expired');
  return data.length;
}

export async function createBooking(user, input) {
  const { form, nights, problem } = readForm(input || {});
  if (problem) return { error: problem, status: 400 };

  const { data: room, error: roomError } = await db.from('rooms').select('id, price').eq('id', form.room_id).maybeSingle();
  if (roomError && roomError.code !== '22P02') throw roomError;
  if (!room || !(Number(room.price) > 0)) return { error: 'Room not found', status: 404 };

  const { total } = rules.priceFor(room.price, nights);
  if (input.expected_total !== undefined && Number(input.expected_total) !== total) {
    return { error: 'The price has changed. Please check the new total before paying.', status: 409, total };
  }

  const { data: others, error: othersError } = await db
    .from('bookings')
    .select('*')
    .eq('room_id', room.id)
    .lt('check_in_date', form.check_out_date)
    .gt('check_out_date', form.check_in_date)
    .in('booking_status', ['pending', 'confirmed']);
  if (othersError) throw othersError;

  // The same guest trying again keeps the same booking, and with it the order they may already have opened.
  const same = others.find(
    (b) =>
      b.user_id === user.id && isHeld(b) && Number(b.total_amount) === total &&
      b.check_in_date === form.check_in_date && b.check_out_date === form.check_out_date
  );
  if (same) {
    const { check_in_time, total_guests, guest_name, guest_email, phone, special_requests } = form;
    const { data, error } = await db
      .from('bookings')
      .update({ check_in_time, total_guests, guest_name, guest_email, phone, special_requests, updated_at: now() })
      .eq('id', same.id)
      .eq('booking_status', 'pending')
      .select();
    if (error) throw error;
    if (data.length) return { booking: data[0], status: 200 };
  }

  await release(others.filter((b) => b.booking_status === 'pending' && !isHeld(b)), 'expired');
  await release(others.filter((b) => isHeld(b) && b.user_id === user.id), 'replaced');

  // One guest cannot block the calendar by holding many different dates without paying.
  const { count, error: countError } = await db
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('booking_status', 'pending')
    .gt('hold_expires_at', now());
  if (countError) throw countError;
  if (count >= 3) return { error: 'You already have unpaid bookings. Please pay for those first, or wait 15 minutes.', status: 429 };

  const { data, error } = await db
    .from('bookings')
    .insert({
      ...form,
      user_id: user.id,
      nights,
      room_price: room.price,
      gst_percent: rules.GST_PERCENT,
      total_amount: total,
      booking_status: 'pending',
      payment_status: 'pending',
      hold_expires_at: new Date(Date.now() + rules.HOLD_MINUTES * 60 * 1000).toISOString(),
      terms_version: rules.TERMS_VERSION,
      terms_accepted_at: now(),
    })
    .select()
    .single();
  // The database has the last word, so two guests pressing the button together cannot both get the dates.
  if (error?.code === DATES_TAKEN) return { error: 'These dates are already booked or being paid for. Please choose other dates.', status: 409 };
  if (error) throw error;
  return { booking: data, status: 201 };
}

// The admin cancels a booking. refund: 'policy', 'full' or 'none'.
export async function cancelBooking(id, refund) {
  const { data: booking, error } = await db.from('bookings').select('*').eq('id', id).maybeSingle();
  if (error && error.code !== '22P02') throw error;
  if (!booking) return { error: 'Booking not found', status: 404 };
  if (!['pending', 'confirmed'].includes(booking.booking_status)) return { error: 'This booking is already cancelled or completed', status: 409 };

  const paid = booking.booking_status === 'confirmed' && booking.payment_status === 'success';
  const percent = { full: 100, none: 0, policy: rules.refundPercent(booking.check_in_date) }[refund];
  let payment;
  let amountPaise = 0;
  if (paid) {
    if (percent === undefined) return { error: 'Please choose what to refund', status: 400 };
    amountPaise = Math.round(Number(booking.payment_amount ?? booking.total_amount) * percent);
    if (amountPaise) {
      const found = await db.from('payments').select('*').eq('razorpay_payment_id', booking.transaction_id).maybeSingle();
      if (found.error) throw found.error;
      payment = found.data;
      if (!payment) return { error: 'No payment record was found. Refund it in Razorpay, then cancel here with "No refund".', status: 409 };
    }
  }

  const { data: changed, error: cancelError } = await db
    .from('bookings')
    .update({
      booking_status: 'cancelled',
      ...(paid ? { refund_amount: amountPaise / 100 } : { payment_status: 'failed' }),
      cancel_reason: 'admin',
      cancelled_at: now(),
      updated_at: now(),
    })
    .eq('id', id)
    .eq('booking_status', booking.booking_status)
    .eq('payment_status', booking.payment_status)
    .select('id');
  if (cancelError) throw cancelError;
  if (!changed.length) return { error: 'This booking has just changed. Please reload the page and try again.', status: 409 };

  const refunded = payment ? await refundPayment(payment, amountPaise) : null;
  after(() => Promise.all(['cancelled_guest', 'cancelled_owner'].map((kind) => sendOnce(id, kind))));
  return { refund: refunded && { status: refunded.status, amount: amountPaise / 100 } };
}
