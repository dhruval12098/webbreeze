import PolicyPage, { ContactSection, EmailLink, Section } from '../components/common/PolicyPage';
import { TERMS_VERSION } from '../lib/booking-rules';
import { pageMeta } from '../lib/site';

export const metadata = pageMeta({
  path: '/cancellation',
  title: 'Cancellation Policy',
  description: 'Read our cancellation policy for bookings at Breeze & Grains homestay in Alappuzha, Kerala. Understand our refund and cancellation terms.',
});

// The percentages below are also in refundPercent() in app/lib/booking-rules.js. Change both together, and TERMS_VERSION with them.
export default function CancellationPolicy() {
  return (
    <PolicyPage title="Cancellation Policy" date={TERMS_VERSION}>
      <p>
        This Cancellation Policy governs the cancellation of reservations made through
        Breeze & Grains. By booking with us, you acknowledge and agree to these terms.
      </p>

      <Section
        title="Standard Cancellation Policy"
        items={[
          'More than 7 days before arrival: Full refund (100%)',
          '3-7 days before arrival: 50% refund of the total booking amount',
          'Less than 3 days before arrival: No refund (0%)',
          'No-show: No refund (0%)',
        ]}
      >
        <p>Our standard cancellation policy is as follows:</p>
      </Section>

      <Section
        title="Special Events and Peak Seasons"
        items={[
          'More than 14 days before arrival: Full refund (100%)',
          '7-14 days before arrival: 50% refund of the total booking amount',
          'Less than 7 days before arrival: No refund (0%)',
          'No-show: No refund (0%)',
        ]}
      >
        <p>
          For arrivals during special events, festivals, and peak seasons, the following policy applies. Peak seasons
          include: December 20 - January 10, March 15 - April 15, and local festivals such as Onam and Vishu.
        </p>
      </Section>

      <Section
        title="Cancellation Process"
        items={[
          <>Write to us at <EmailLink />, if possible from the email address used for the booking</>,
          'Include your booking number. You find it in your profile under Bookings, and in your confirmation email',
          'Provide your full name and contact information',
          'Write as early as you can: the refund depends on the day we receive your request',
          'We cancel the booking for you and send you a confirmation by email',
        ]}
      >
        <p>To cancel your reservation:</p>
      </Section>

      <Section
        title="Refund Processing"
        items={[
          'We start the refund when we cancel your booking. It goes back to the original payment method',
          'Refunds typically take 5-10 business days to appear in your account',
          'Credit card refunds may take up to two billing cycles',
          'We are not responsible for bank fees related to refunds',
        ]}
      >
        <p>Refunds will be processed as follows:</p>
      </Section>

      <Section
        title="Modification Policy"
        items={[
          'Changes to dates are subject to availability',
          'A modification fee of ₹500 may apply',
          'Price differences will be charged or refunded accordingly',
          'Modified reservations are subject to the same cancellation policy',
          'Modifications must be made at least 48 hours before arrival',
        ]}
      >
        <p>You may ask us to change your reservation instead of canceling. Please email or call us:</p>
      </Section>

      <Section title="Force Majeure Cancellations">
        <p>
          In the event of circumstances beyond our control (natural disasters, government
          restrictions, pandemics, etc.), we will offer a full refund or credit for future
          stays at the guest&apos;s discretion. This policy may be adjusted based on specific
          circumstances.
        </p>
      </Section>

      <Section title="Early Departure">
        <p>
          If you choose to check out earlier than your scheduled departure date, no refund
          will be provided for unused nights. However, we may offer a credit toward a future
          stay at our discretion.
        </p>
      </Section>

      <Section
        title="Special Circumstances"
        items={[
          'Medical emergencies with proper documentation',
          'Travel restrictions imposed by government authorities',
          'Flight cancellations or delays beyond your control',
          'Family emergencies requiring immediate attention',
        ]}
      >
        <p>
          We may make exceptions to our cancellation policy in special circumstances. Requests for exceptions must be
          made in writing and are subject to our approval. Examples are:
        </p>
      </Section>

      <Section title="Group Bookings">
        <p>
          For group bookings (3 or more rooms), a separate cancellation policy may apply.
          Group bookings typically require a 50% deposit at the time of booking, which is
          non-refundable if cancelled within 14 days of arrival.
        </p>
      </Section>

      <ContactSection>If you have questions about this Cancellation Policy or need to cancel your reservation, please contact us:</ContactSection>
    </PolicyPage>
  );
}
