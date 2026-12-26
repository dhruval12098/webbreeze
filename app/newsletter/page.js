import { privatePage } from '@/app/lib/site';
import { NewsletterLink } from '@/app/components/account/LinkPage';

// Reached from an email or the login page, so search engines should leave it out.
export const metadata = privatePage('Newsletter');

export default function Page() {
  return <NewsletterLink />;
}
