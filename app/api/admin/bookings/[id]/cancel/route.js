import { fail, json } from '@/server/http';
import { cancelBooking } from '@/server/bookings';
import { adminRoute } from '@/server/session';

// POST - cancels a booking and, for a paid one, refunds through Razorpay: 'policy', 'full' or 'none'.
export const POST = adminRoute(async (request, { params }) => {
  const { refund } = await request.json();
  const { error, status, ...result } = await cancelBooking((await params).id, refund);
  return error ? fail(error, status) : json({ success: true, ...result });
});
