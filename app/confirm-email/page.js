import { privatePage } from '@/app/lib/site';
import { ConfirmEmail } from '@/app/components/account/LinkPage';

// Reached from an email or the login page, so search engines should leave it out.
export const metadata = privatePage('Confirm your email');

export default function Page() {
  return <ConfirmEmail />;
}
