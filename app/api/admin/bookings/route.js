import { db } from '@/server/db';
import { json, serverError } from '@/server/http';
import { displayTime } from '@/server/bookings';
import { listPage } from '@/server/list';
import { adminRoute } from '@/server/session';
import { refundPercent } from '@/app/lib/booking-rules';

const COLUMNS =
  'id, room_id, guest_name, guest_email, phone, check_in_date, check_out_date, check_in_time, total_guests, special_requests, ' +
  'total_amount, booking_status, payment_status, transaction_id, razorpay_order_id, payment_method, payment_amount, payment_date, refund_amount, created_at';

// GET - all bookings, newest first, each with any payment that has to be, or is being, refunded
export const GET = adminRoute(async (request) => {
  const [bookings, payments] = await Promise.all([
    listPage(request, db.from('bookings').select(`${COLUMNS}, users (name, full_name, email), rooms (title)`)),
    db.from('payments').select('id, booking_id, status, refund_reason, refund_amount_paise, amount_paise').in('status', ['refund_due', 'refunding', 'refund_pending', 'refund_failed']),
  ]);
  if (bookings.error || payments.error) return serverError(bookings.error || payments.error, 'Reading bookings');

  return json({
    success: true,
    more: bookings.more,
    data: bookings.rows.map(({ users, rooms, ...b }) => {
      const refund = payments.data.find((p) => p.booking_id === b.id);
      return {
        ...b,
        room_name: rooms?.title || b.room_id,
        user_name: b.guest_name || users?.name || users?.full_name || 'Unknown User',
        user_email: b.guest_email || users?.email || 'N/A',
        check_in_time: displayTime(b.check_in_time),
        policy_refund_percent: refundPercent(b.check_in_date),
        refund: refund && {
          payment_id: refund.id,
          status: refund.status,
          reason: refund.refund_reason,
          amount: (refund.refund_amount_paise ?? refund.amount_paise) / 100,
        },
      };
    }),
  });
});
