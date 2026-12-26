import { privatePage } from '@/app/lib/site';

export const metadata = privatePage('Your profile');

export default function Layout({ children }) {
  return children;
}
