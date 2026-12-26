import { fail, json } from '@/server/http';
import { adminRoute } from '@/server/session';
import { sendEmail } from '@/server/booking-emails';

// POST - an admin sends the confirmation of a paid booking again.
export const POST = adminRoute(async (request) => {
  const { booking_id } = await request.json();
  if (!booking_id) return fail('Booking ID is required');
  if (!(await sendEmail(booking_id, 'confirmed_guest'))) return fail('This booking is not confirmed and paid', 409);
  await sendEmail(booking_id, 'confirmed_owner');
  return json({ success: true });
});
