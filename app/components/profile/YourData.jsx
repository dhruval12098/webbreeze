import Link from 'next/link';
import { BUSINESS } from '@/app/lib/site';

const REQUESTS = [
  ['Ask for a copy', 'Copy of my data', 'Please send me a copy of the information you have about me.'],
  ['Ask us to delete my account', 'Delete my account', 'Please delete my account and the information you have about me.'],
];

// The requests promised in the privacy policy. They open an email to the owner; README.md says how to handle them.
export default function YourData() {
  return (
    <section className="space-y-3">
      <h3 className="text-xs sm:text-sm font-semibold text-[#173A00]">Your data</h3>
      <div className="p-3 sm:p-4 bg-[#FFFBE6] rounded-lg border border-[#594B00]/30 text-sm sm:text-base text-[#594B00] space-y-3">
        <p>
          Our <Link href="/privacy" className="underline font-semibold">Privacy Policy</Link> says what we store and why. To get a copy, or to have your
          account deleted, write to {BUSINESS.email} from the email address of this account:
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          {REQUESTS.map(([name, subject, body]) => (
            <a key={name} href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} className="font-semibold underline">{name}</a>
          ))}
        </p>
      </div>
    </section>
  );
}
