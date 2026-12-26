import PolicyPage, { ContactSection, Section, TextLink } from '../components/common/PolicyPage';
import { CHECK_IN_TIME, CHECK_OUT_TIME, GST_PERCENT, HOLD_MINUTES, TERMS_VERSION } from '../lib/booking-rules';
import { BUSINESS, pageMeta } from '../lib/site';

export const metadata = pageMeta({
  path: '/terms',
  title: 'Terms & Conditions',
  description: 'Read our terms and conditions for booking at Breeze & Grains homestay in Alappuzha, Kerala. Understand our policies before making a reservation.',
});

// When a rule changes here or on the cancellation page, also change TERMS_VERSION in app/lib/booking-rules.js.
export default function TermsAndConditions() {
  return (
    <PolicyPage title="Terms and Conditions" date={TERMS_VERSION}>
      <p>
        Welcome to Breeze & Grains. These terms and conditions outline the rules and regulations
        for the use of the Breeze & Grains website, located at www.breezeandgrains.com.
      </p>
      <p>
        By accessing this website, we assume you accept these terms and conditions. Do not
        continue to use Breeze & Grains if you do not agree to all of the terms and
        conditions stated on this page.
      </p>

      <Section
        title="Booking Terms"
        items={[
          'You are at least 18 years old and legally capable of entering into binding contracts',
          'All information provided during the booking process is accurate and complete',
          'You will comply with all house rules and policies during your stay',
          'You are responsible for any damage caused by you or your guests during the stay',
          'You acknowledge that your booking is subject to availability and confirmation',
          `We hold your dates for ${HOLD_MINUTES} minutes while you pay. The booking is confirmed only once the payment has arrived`,
        ]}
      >
        <p>When you make a booking with Breeze & Grains, you agree to the following:</p>
      </Section>

      <Section
        title="Payment Terms"
        items={[
          'Full payment is required at the time of booking unless otherwise specified',
          'Online payments are handled by Razorpay. You can pay by card or any other method offered at checkout',
          `Room prices are quoted in Indian Rupees (INR) without tax. GST of ${GST_PERCENT}% is added, and you see the total before you pay`,
          'Additional charges may apply for extra services or damages',
          'Prices are subject to change without prior notice',
        ]}
      >
        <p>Payment for your stay is due according to the following schedule:</p>
      </Section>

      <Section
        title="Check-in and Check-out"
        items={[
          `Check-in time is from ${CHECK_IN_TIME} on your arrival date`,
          `Check-out time is by ${CHECK_OUT_TIME} on your departure date`,
          'Late check-out may be available upon request and subject to availability',
          'Early check-in may be available upon request and subject to availability',
          'Guests must present valid identification at check-in',
        ]}
      >
        <p>Please observe the following check-in and check-out policies:</p>
      </Section>

      <Section title="Cancellation Policy">
        <p>
          Our rules for cancelling and for refunds are in our <TextLink href="/cancellation">Cancellation Policy</TextLink>.
          By booking with us, you acknowledge and agree to the terms specified in that policy.
        </p>
      </Section>

      <Section
        title="Guest Responsibilities"
        items={[
          'Respect the property and other guests',
          'Not smoke inside the accommodation (unless specifically permitted)',
          'Not host parties or events without prior approval',
          'Not engage in illegal activities',
          'Not bring pets without prior arrangement',
          'Comply with all local laws and regulations',
        ]}
      >
        <p>During your stay, you agree to:</p>
      </Section>

      <Section
        title="Property Rules"
        items={[
          'Quiet hours are from 10:00 PM to 7:00 AM',
          'No loud music or disruptive behavior',
          'Dispose of waste in designated areas',
          'Do not move or rearrange furniture',
          'Report any maintenance issues immediately',
        ]}
      >
        <p>All guests must adhere to the following property rules:</p>
      </Section>

      <Section title="Your Personal Information">
        <p>What we store about you, and why, is explained in our <TextLink href="/privacy">Privacy Policy</TextLink>.</p>
      </Section>

      <Section title="Limitation of Liability">
        <p>
          Breeze & Grains and its owners, employees, and agents shall not be liable for any
          indirect, incidental, special, or consequential damages arising out of or in
          connection with your stay, including but not limited to loss of revenue, profits,
          data, or business opportunities.
        </p>
      </Section>

      <Section title="Force Majeure">
        <p>
          Breeze & Grains shall not be held responsible for delays or failures in performance
          due to circumstances beyond our reasonable control, including but not limited to
          natural disasters, government actions, or other unforeseeable events.
        </p>
      </Section>

      <Section title="Governing Law">
        <p>
          These terms and conditions shall be governed by and construed in accordance with
          the laws of India, and any disputes shall be subject to the exclusive jurisdiction
          of the courts located in {BUSINESS.city}, {BUSINESS.state}.
        </p>
      </Section>

      <Section title="Changes to Terms">
        <p>
          We reserve the right to modify these terms and conditions at any time. Changes
          will be effective immediately upon posting on this page. Your continued use of
          the website and services constitutes acceptance of the modified terms.
        </p>
      </Section>

      <ContactSection>If you have any questions about these Terms and Conditions, please contact us:</ContactSection>
    </PolicyPage>
  );
}
