import { privatePage } from '@/app/lib/site';
import ResetPassword from '@/app/components/account/ResetPassword';

// Reached from an email or the login page, so search engines should leave it out.
export const metadata = privatePage('Choose a new password');

export default function Page() {
  return <ResetPassword />;
}
