import PolicyPage, { ContactSection, EmailLink, Section, TextLink } from '../components/common/PolicyPage';
import { pageMeta } from '../lib/site';

export const metadata = pageMeta({
  path: '/privacy',
  title: 'Privacy Policy',
  description: 'Read our privacy policy for Breeze & Grains homestay in Alappuzha, Kerala. Understand how we collect, use, and protect your personal information.',
});

// This page describes what the website really does. When the site stores something new, starts using another company's
// service, or sets another cookie, change the text and this date.
const UPDATED = '2026-12-26';

export default function PrivacyPolicy() {
  return (
    <PolicyPage title="Privacy Policy" date={UPDATED}>
      <p>
        Breeze & Grains (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) operates the website located at www.breezeandgrains.com.
        This Privacy Policy explains which information about you we store, why, who else receives it, and what you can ask us to do with it.
      </p>

      <Section
        title="Information We Collect"
        items={[
          <><strong>Account:</strong> your name and email address. If you choose a password, we store it only in a scrambled form that we cannot read. If you use Google to log in, Google gives us your name, email address and the address of your profile picture</>,
          <><strong>Booking:</strong> your dates, arrival time, number of guests, name, email address, phone number, special requests, the price, the payment reference, and which version of our terms you accepted</>,
          <><strong>Payment:</strong> you enter your card or bank details with Razorpay. They do not reach us</>,
          <><strong>Enquiry:</strong> your name, email address, phone number, date, number of guests and message</>,
          <><strong>Newsletter:</strong> your email address</>,
          <><strong>Review:</strong> your name, designation, rating, text and picture. These are shown to everyone on our website</>,
          <><strong>Technical:</strong> the internet (IP) address and browser type of each login, to protect your account. We also count attempts per address to stop misuse. Our hosting company keeps short technical logs</>,
        ]}
      >
        <p>We store what you give us when you use the website:</p>
      </Section>

      <Section
        title="How We Use Your Information"
        items={[
          'To handle your booking, payment, refund and stay',
          'To answer your questions',
          'To send you emails about your booking and your account',
          'To send you the newsletter, only after you have confirmed that you want it. You can unsubscribe at any time with the link in our welcome email, or by writing to us',
          'To protect the website and its visitors from misuse',
          'To meet legal duties, such as tax and accounting rules',
        ]}
      />

      <Section
        title="Who Receives Your Information"
        items={[
          'Supabase, which stores our database and pictures',
          'Vercel, which runs the website',
          'Razorpay, which handles payments and refunds. It receives your name, email address, phone number and the amount',
          'Our email provider, which delivers our emails',
          'Google, if you log in with Google or open the map on our About page',
          'Authorities, when the law requires it',
        ]}
      >
        <p>
          We do not sell, trade, or rent your personal information. We use these companies to run the website, and they receive
          only what they need for it. Some of them may store information outside India.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          We use only cookies that are needed for logging in. We use no advertising or statistics cookies, so we do not ask
          you to accept any.
        </p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>bg_session</strong> keeps you logged in, for 12 hours to 30 days. It is removed when you log out. (Our own staff have a similar one, <strong>bg_admin</strong>.)</li>
          <li><strong>bg_oauth</strong> protects logging in with Google, for up to 10 minutes.</li>
        </ul>
        <p>
          Your browser also remembers your name and email address while you are logged in, and your booking form until you close the tab.
          Razorpay may set its own cookies when you pay, and Google when you log in with Google or open the map. Until you do that, neither is loaded.
        </p>
      </Section>

      <Section
        title="How Long We Keep It"
        items={[
          'Login records: until the login has ended or expired',
          'Newsletter: until you unsubscribe. If you never confirm, about a week',
          'Bookings and payments: as long as tax and accounting law requires',
          'Accounts, enquiries and reviews: until you ask us to delete them, or we no longer need them',
        ]}
      />

      <Section
        title="Your Rights"
        items={[
          'See the information we have about you, or get a copy of it',
          'Correct it. You can change your email address and password yourself in your profile',
          'Delete it, including your account and reviews. We have to keep booking and payment records for as long as the law requires',
          'Stop the newsletter',
          'Object to how we use it, or complain',
        ]}
      >
        <p>You can ask us at any time to:</p>
      </Section>

      <Section title="How to Ask">
        <p>
          Write to <EmailLink /> from the email address you used with us, and tell us what you would like. If you have an account,
          you also find this under &quot;Your data&quot; in your <TextLink href="/profile">profile</TextLink>. We may ask a question to make sure
          that it is really you, and we tell you when it is done.
        </p>
      </Section>

      <Section title="Data Security">
        <p>
          We use measures such as encrypted connections, scrambled passwords and limited access to protect your personal information
          against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the internet is 100% secure.
        </p>
      </Section>

      <Section title="Changes to This Policy">
        <p>We may update this Privacy Policy from time to time. The new version is posted on this page with a new date.</p>
      </Section>

      <ContactSection>If you have questions about this Privacy Policy or a complaint about your information, please contact us:</ContactSection>
    </PolicyPage>
  );
}
