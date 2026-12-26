import { privatePage } from '@/app/lib/site';
import ForgotPassword from '@/app/components/account/ForgotPassword';

// Reached from an email or the login page, so search engines should leave it out.
export const metadata = privatePage('Forgot password');

export default function Page() {
  return <ForgotPassword />;
}
