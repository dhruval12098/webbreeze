import { json } from '@/server/http';
import { sendVerifyMail } from '@/server/accounts';
import { userRoute } from '@/server/session';
import { tooMany } from '@/server/rate-limit';

export const POST = userRoute(async (request, context, { user }) => {
  if (user.is_verified) return json({ success: true, message: 'Your email address is already confirmed.' });
  const limited = await tooMany(request, 'resend', 3, 60, user.id);
  if (limited) return limited;
  sendVerifyMail(user);
  return json({ success: true, message: 'We have sent you a new link. Please also look in the spam folder.' });
});
