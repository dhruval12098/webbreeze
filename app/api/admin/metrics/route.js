import { db } from '@/server/db';
import { json, serverError } from '@/server/http';
import { displayTime } from '@/server/bookings';
import { adminRoute } from '@/server/session';
import { todayInIndia } from '@/app/lib/booking-rules';

// GET /api/admin/metrics - Get dashboard metrics for admin view
export const GET = adminRoute(async () => {
  // Money received since the 1st of this month, India time, less refunds
  const monthStart = new Date(`${todayInIndia().slice(0, 7)}-01T00:00:00+05:30`).toISOString();
  const count = (table) => db.from(table).select('id', { count: 'exact', head: true });
  const newest = (table, columns) => db.from(table).select(columns).order('created_at', { ascending: false }).limit(5);

  const results = await Promise.all([
    count('bookings'),
    count('enquiries'),
    count('users'),
    db.from('bookings').select('payment_amount, refund_amount, payment_status').gte('payment_date', monthStart).in('payment_status', ['success', 'refunded']),
    newest('bookings', 'id, room_id, guest_name, check_in_date, check_out_date, check_in_time, booking_status, total_amount, created_at, users (name, full_name)'),
    newest('enquiries', 'id, name, email, message, created_at'),
  ]);
  const failed = results.find((r) => r.error);
  if (failed) return serverError(failed.error, 'Reading metrics');
  const [bookings, enquiries, users, paid, recentBookings, recentEnquiries] = results;

  return json({
    success: true,
    data: {
      totalBookings: bookings.count || 0,
      totalEnquiries: enquiries.count || 0,
      totalUsers: users.count || 0,
      totalRevenue: paid.data.reduce((sum, b) => {
        const received = Number(b.payment_amount) || 0;
        // Older bookings marked refunded have no amount saved; they are counted as fully refunded.
        return sum + received - (b.payment_status === 'refunded' ? Number(b.refund_amount ?? received) : 0);
      }, 0),
      recentBookings: recentBookings.data.map(({ users: guest, guest_name, ...b }) => ({
        ...b,
        user_name: guest_name || guest?.name || guest?.full_name || 'Unknown User',
        check_in_time: displayTime(b.check_in_time),
      })),
      recentEnquiries: recentEnquiries.data,
    },
  });
});
