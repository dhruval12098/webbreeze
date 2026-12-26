import Link from 'next/link';
import { BUSINESS } from '@/app/lib/site';

const gold = { color: '#594B00' };
const showDate = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// One block of a policy. `items` become a list under the text.
export function Section({ title, children, items }) {
  return (
    <section className="border-l-4 border-[#594B00] pl-4 py-2 bg-[#FFFBE6]">
      <h2 className="text-xl font-semibold mb-3" style={gold}>{title}</h2>
      {children && <div className="space-y-2">{children}</div>}
      {items && (
        <ul className="list-disc pl-6 mt-2 space-y-1">
          {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      )}
    </section>
  );
}

export const TextLink = ({ href, children }) => <Link href={href} className="underline font-medium" style={gold}>{children}</Link>;
export const EmailLink = () => <a href={`mailto:${BUSINESS.email}`} className="underline font-medium" style={gold}>{BUSINESS.email}</a>;

export const ContactSection = ({ children }) => (
  <Section title="Contact">
    <p>{children}</p>
    <address className="not-italic pl-6">
      <p>Email: <EmailLink /></p>
      <p>Phone: {BUSINESS.phone}</p>
      <p>Address: {BUSINESS.street}, {BUSINESS.city}, {BUSINESS.state} {BUSINESS.postcode}, India</p>
    </address>
  </Section>
);

// The frame shared by the terms, the privacy policy and the cancellation policy
export default function PolicyPage({ title, date, children }) {
  return (
    <div className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl italic mb-4" style={{ ...gold, fontFamily: 'Playfair Display' }}>{title}</h1>
          <div className="w-24 h-1 bg-[#594B00] mx-auto"></div>
        </div>

        <p className="text-2xl font-semibold mb-8" style={{ ...gold, fontFamily: 'Playfair Display' }}>
          Last updated: <time dateTime={date}>{showDate(date)}</time>
        </p>
        <div className="space-y-6 text-gray-700" style={{ fontFamily: 'Plus Jakarta Sans' }}>{children}</div>

        <div className="mt-12 text-center">
          <Link
            href="/"
            className="inline-block px-8 py-3 border border-[#594B00] text-[#594B00] rounded-full font-medium hover:bg-[#594B00] hover:text-white transition-colors duration-300"
            style={{ fontFamily: 'Plus Jakarta Sans' }}
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
