import 'server-only';
import { BUSINESS } from '@/app/lib/site';
import { after } from 'next/server';
import { db } from './db';
import { esc, ownerEmail, sendMail } from './mail';
import { rupees } from '@/app/lib/booking-rules';

async function loadBooking(id) {
  const { data, error } = await db
    .from('bookings')
    .select('*, users (name, full_name, email), rooms (title)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.users) return {};
  const user = {
    account: data.users.email,
    email: data.guest_email || data.users.email,
    name: data.guest_name || data.users.name || data.users.full_name || 'Guest',
  };
  return { booking: data, user };
}

const isPaid = (booking) => booking.payment_status === 'success' && booking.booking_status === 'confirmed';
const day = (date) => new Date(date).toLocaleDateString('en-GB');

// The receipt goes out only when the database says the booking is paid.
async function confirmedGuest({ booking, user }) {
  if (!isPaid(booking)) return false;

  const receipt = await generatePDFBuffer(booking, user);
  await sendMail({
    to: user.email,
    subject: 'Booking Confirmation - Breeze and Grains',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #594B00;">Booking Confirmed!</h2>
        <p>Dear ${esc(user.name)},</p>
        <p>Your booking has been confirmed and payment received successfully.</p>
        <p><strong>Booking ID:</strong> ${booking.id.substring(0, 8).toUpperCase()}</p>
        <p><strong>Total Amount:</strong> ${rupees(booking.total_amount)}</p>
        <p>Please find your receipt attached.</p>
        <p>Thank you for choosing Breeze and Grains!</p>
        <br>
        <p>Best regards,<br>Breeze and Grains Team</p>
      </div>
    `,
    attachments: [{ filename: `receipt-${booking.id.substring(0, 8)}.pdf`, content: receipt, contentType: 'application/pdf' }],
  });
  return true;
}

async function confirmedOwner({ booking, user }) {
  if (!isPaid(booking)) return false;
  await sendMail({
    to: ownerEmail(),
    subject: 'New Booking Received - Breeze and Grains',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #594B00;">New Booking Alert</h2>
        <p>A new booking has been received and payment confirmed.</p>
        <p><strong>Booking ID:</strong> ${booking.id}</p>
        <p><strong>Customer:</strong> ${esc(user.name)} (${esc(user.email)})</p>
        <p><strong>Room:</strong> ${esc(booking.rooms?.title || booking.room_id)}</p>
        <p><strong>Dates:</strong> ${day(booking.check_in_date)} - ${day(booking.check_out_date)}</p>
        <p><strong>Guests:</strong> ${booking.total_guests}</p>
        <p><strong>Phone:</strong> ${esc(booking.phone || '-')}</p>
        <p><strong>Special requests:</strong> ${esc(booking.special_requests || '-')}</p>
        <p><strong>Amount:</strong> ${rupees(booking.total_amount)}</p>
        <p><strong>Payment Status:</strong> ${booking.payment_status}</p>
        <p>Please check the admin dashboard for details.</p>
      </div>
    `,
  });
  return true;
}

// Says only what is true: what was paid, and what is really being sent back.
function refundText(booking) {
  if (!booking.payment_amount) return 'No payment was taken for this booking.';
  if (!Number(booking.refund_amount)) return 'Under the cancellation policy, no refund is due for this booking.';
  return booking.payment_status === 'refunded'
    ? `A refund of ${rupees(booking.refund_amount)} has been sent to your original payment method. It usually takes 5-10 business days to appear.`
    : `A refund of ${rupees(booking.refund_amount)} is being arranged to your original payment method. It usually takes 5-10 business days to appear.`;
}

async function cancelledGuest({ booking, user }) {
  if (booking.booking_status !== 'cancelled') return false;

  await sendMail({
    to: user.email,
    subject: 'Booking Cancellation - Breeze and Grains',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0A3D2E 0%, #1F5F4A 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Booking Cancelled</h1>
          <p style="color: #E8F6EF; margin: 10px 0 0 0; font-size: 16px;">We're sorry to see you go</p>
        </div>

        <div style="background: white; padding: 30px; border: 1px solid #E5E7EB; border-top: none; border-radius: 0 0 10px 10px;">
          <p style="font-size: 16px; line-height: 1.6; color: #374151;">Dear ${esc(user.name)},</p>

          <p style="font-size: 16px; line-height: 1.6; color: #374151;">
            Your booking has been cancelled. Here are the details of your cancelled booking:
          </p>

          <div style="background: #F9FAFB; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 15px 0; color: #0A3D2E; font-size: 18px;">Booking Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-weight: bold; color: #374151;">Room:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #374151;">${esc(booking.rooms?.title || booking.room_id || 'N/A')}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-weight: bold; color: #374151;">Check-in:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #374151;">${day(booking.check_in_date)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-weight: bold; color: #374151;">Check-out:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #374151;">${day(booking.check_out_date)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-weight: bold; color: #374151;">Guests:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #374151;">${booking.total_guests}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Amount Paid:</td>
                <td style="padding: 8px 0; color: #374151;">${rupees(booking.payment_amount)}</td>
              </tr>
            </table>
          </div>

          <p style="font-size: 16px; line-height: 1.6; color: #374151;">${refundText(booking)}</p>

          <p style="font-size: 16px; line-height: 1.6; color: #374151;">
            If you have any questions or need to make a new booking, please don't hesitate to contact us.
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}"
               style="background: linear-gradient(135deg, #0A3D2E 0%, #1F5F4A 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Book Again
            </a>
          </div>

          <p style="font-size: 14px; line-height: 1.6; color: #6B7280; text-align: center; margin: 20px 0 0 0;">
            Best regards,<br>
            <strong>The Breeze and Grains Team</strong>
          </p>
        </div>
      </div>
    `,
  });
  return true;
}

async function cancelledOwner({ booking, user }) {
  if (booking.booking_status !== 'cancelled') return false;
  await sendMail({
    to: ownerEmail(),
    subject: 'Booking Cancelled - Admin Notification',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Booking Cancelled</h1>
          <p style="color: #FECACA; margin: 10px 0 0 0; font-size: 16px;">A booking has been cancelled</p>
        </div>

        <div style="background: white; padding: 30px; border: 1px solid #E5E7EB; border-top: none; border-radius: 0 0 10px 10px;">
          <p style="font-size: 16px; line-height: 1.6; color: #374151;">
            A booking has been cancelled by the admin. Here are the details:
          </p>

          <div style="background: #FEF2F2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #DC2626;">
            <h3 style="margin: 0 0 15px 0; color: #DC2626; font-size: 18px;">Cancelled Booking Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; font-weight: bold; color: #374151;">Customer:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; color: #374151;">${esc(user.name)} (${esc(user.email)})</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; font-weight: bold; color: #374151;">Room:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; color: #374151;">${esc(booking.rooms?.title || booking.room_id || 'N/A')}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; font-weight: bold; color: #374151;">Dates:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; color: #374151;">${booking.check_in_date} - ${booking.check_out_date}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; font-weight: bold; color: #374151;">Amount:</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #FECACA; color: #374151;">${rupees(booking.payment_amount)} paid, ${rupees(booking.refund_amount)} to refund</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Transaction ID:</td>
                <td style="padding: 8px 0; color: #374151;">${esc(booking.transaction_id || 'N/A')}</td>
              </tr>
            </table>
          </div>

          <p style="font-size: 14px; line-height: 1.6; color: #6B7280; text-align: center; margin: 20px 0 0 0;">
            This is an automated notification from the booking system.
          </p>
        </div>
      </div>
    `,
  });
  return true;
}

// One attempt failed. The dates are still held, so the guest can simply try again.
async function paymentFailed({ booking, user }) {
  if (booking.booking_status !== 'pending' || new Date(booking.hold_expires_at) < new Date()) return false;
  const until = new Date(booking.hold_expires_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
  await sendMail({
    to: user.account,
    subject: 'Payment not completed - Breeze and Grains',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #594B00;">Your payment did not go through</h2>
        <p>Dear ${esc(user.name)},</p>
        <p>Your booking for ${day(booking.check_in_date)} - ${day(booking.check_out_date)} is not confirmed yet.</p>
        <p>We are holding the dates until ${until} (India time). To try again, open your profile on our website and choose "Complete Payment".</p>
        <p>If money left your account, please check your profile first: a slow payment can still arrive and confirm the booking. If it does not, your bank normally returns it by itself.</p>
        <p>Best regards,<br>Breeze and Grains Team</p>
      </div>
    `,
  });
  return true;
}

const REFUND_REASONS = {
  dates_taken: 'The payment arrived after the 15-minute hold had ended and the dates had been booked by someone else.',
  paid_twice: 'The guest paid twice for the same booking.',
  booking_cancelled: 'The payment arrived after the booking had been cancelled.',
  wrong_amount: 'The amount paid does not match the booking.',
};

async function refundDue({ booking, user }, paymentId) {
  const { data: payment, error } = await db.from('payments').select('*').eq('id', paymentId).single();
  if (error) throw error;
  if (payment.status !== 'refund_due') return false;
  await sendMail({
    to: ownerEmail(),
    subject: 'ACTION NEEDED: a payment has to be refunded - Breeze and Grains',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #DC2626;">A guest's payment has to be refunded</h2>
        <p>${REFUND_REASONS[payment.refund_reason] || ''}</p>
        <p><strong>Guest:</strong> ${esc(user.name)} (${esc(user.email)}, ${esc(booking.phone || '-')})</p>
        <p><strong>Dates:</strong> ${day(booking.check_in_date)} - ${day(booking.check_out_date)}</p>
        <p><strong>Amount:</strong> ${rupees(payment.amount_paise / 100)}</p>
        <p><strong>Razorpay payment:</strong> ${esc(payment.razorpay_payment_id)}</p>
        <p>Open this booking in the admin panel and choose "Refund this payment". Nothing is sent back until you do.</p>
      </div>
    `,
  });
  return true;
}

const EMAILS = {
  confirmed_guest: confirmedGuest,
  confirmed_owner: confirmedOwner,
  cancelled_guest: cancelledGuest,
  cancelled_owner: cancelledOwner,
  payment_failed: paymentFailed,
  refund_due: refundDue,
};

// Sends one email about a booking. Returns false when it no longer applies.
export async function sendEmail(bookingId, kind) {
  const [name, id] = kind.split(':');
  const loaded = await loadBooking(bookingId);
  return loaded.booking ? EMAILS[name](loaded, id) : false;
}

// As sendEmail, but only the first caller sends it. A failed one is tried again by the daily check.
export async function sendOnce(bookingId, kind) {
  try {
    const { error } = await db.from('booking_emails').insert({ booking_id: bookingId, kind });
    if (error?.code === '23505') return;
    if (error) throw error;
    await deliver(bookingId, kind);
  } catch (error) {
    console.error('Email', kind, 'was not sent for booking', bookingId, error?.message);
  }
}

async function deliver(bookingId, kind) {
  const mark = (status) =>
    db.from('booking_emails').update({ status, updated_at: new Date().toISOString() }).eq('booking_id', bookingId).eq('kind', kind);
  try {
    await sendEmail(bookingId, kind);
  } catch (error) {
    await mark('failed');
    throw error;
  }
  await mark('sent');
}

// Sent after the reply, so nobody waits for the mail server.
export const queueEmails = (bookingId, kinds) => after(() => Promise.all(kinds.map((kind) => sendOnce(bookingId, kind))));

export async function retryEmails() {
  // An email still "sending" after ten minutes was cut off.
  await db.from('booking_emails').update({ status: 'failed' }).eq('status', 'sending').lt('updated_at', new Date(Date.now() - 6e5).toISOString());
  const { data, error } = await db.from('booking_emails').select('*').eq('status', 'failed').lt('attempts', 5).limit(20);
  if (error) throw error;
  for (const { booking_id, kind, attempts } of data) {
    const { data: mine } = await db
      .from('booking_emails')
      .update({ status: 'sending', attempts: attempts + 1, updated_at: new Date().toISOString() })
      .eq('booking_id', booking_id)
      .eq('kind', kind)
      .eq('status', 'failed')
      .select('kind');
    if (mine?.length) await deliver(booking_id, kind).catch((e) => console.error('Email', kind, 'failed again:', e?.message));
  }
  return data.length;
}

// Server-side PDF generation
async function generatePDFBuffer(booking, user) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();

  // Set document properties
  doc.setProperties({
    title: `Booking Receipt - ${booking.id.substring(0, 8)}`,
    subject: 'Booking Receipt',
    author: 'Breeze & Grains',
    creator: 'Breeze & Grains Booking System'
  });

  // Brand colors
  const brandPrimary = [89, 75, 0]; // Gold/Brown
  const brandSecondary = [23, 58, 0]; // Dark Green
  const accentGold = [218, 165, 32]; // Lighter gold for accents
  const textPrimary = [31, 41, 55];
  const textSecondary = [107, 114, 128];
  const borderColor = [229, 231, 235];
  const lightBg = [252, 252, 250];

  // Page margins
  const margin = 20;
  const pageWidth = 210;
  const contentWidth = pageWidth - (margin * 2);

  // Header Section
  doc.setFillColor(...lightBg);
  doc.rect(0, 0, pageWidth, 50, 'F');
  
  doc.setDrawColor(...brandPrimary);
  doc.setLineWidth(3);
  doc.line(margin, 48, pageWidth - margin, 48);

  // Company name instead of logo (server-side limitation)
  doc.setFontSize(16);
  doc.setTextColor(...brandPrimary);
  doc.setFont(undefined, 'bold');
  doc.text('BREEZEAND GRAINS', margin, 22);

  // Receipt Title Box
  doc.setFillColor(...brandPrimary);
  doc.roundedRect(pageWidth - margin - 50, 12, 50, 24, 2, 2, 'F');
  
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text('RECEIPT', pageWidth - margin - 25, 21, { align: 'center' });
  
  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.text(`#${booking.id.substring(0, 8).toUpperCase()}`, pageWidth - margin - 25, 28, { align: 'center' });
  doc.text(new Date().toLocaleDateString('en-GB'), pageWidth - margin - 25, 32, { align: 'center' });

  let y = 58;

  // Customer Information Box
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(1);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, contentWidth * 0.58, 36, 3, 3, 'FD');

  y += 7;
  doc.setFontSize(8);
  doc.setTextColor(...brandPrimary);
  doc.setFont(undefined, 'bold');
  doc.text('CUSTOMER INFORMATION', margin + 5, y);

  y += 7;
  doc.setFontSize(11);
  doc.setTextColor(...textPrimary);
  doc.setFont(undefined, 'bold');
  doc.text(user?.name || 'N/A', margin + 5, y);

  y += 5;
  doc.setFontSize(8);
  doc.setTextColor(...textSecondary);
  doc.setFont(undefined, 'normal');
  doc.text(user?.email || 'N/A', margin + 5, y);

  // Status Badge Box
  y = 65;
  let statusColor = [34, 197, 94]; // Green for confirmed
  let statusText = 'CONFIRMED';

  const statusBoxX = margin + (contentWidth * 0.58) + 8;
  const statusBoxWidth = contentWidth * 0.42 - 8;

  doc.setDrawColor(...statusColor);
  doc.setLineWidth(1);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(statusBoxX, y, statusBoxWidth, 29, 3, 3, 'FD');

  y += 7;
  doc.setFontSize(7);
  doc.setTextColor(...textSecondary);
  doc.setFont(undefined, 'normal');
  doc.text('STATUS', statusBoxX + (statusBoxWidth / 2), y, { align: 'center' });

  y += 7;
  doc.setFillColor(...statusColor);
  doc.roundedRect(statusBoxX + 8, y - 4, statusBoxWidth - 16, 11, 2, 2, 'F');
  
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text(statusText, statusBoxX + (statusBoxWidth / 2), y + 2, { align: 'center' });

  // Booking Details Section
  y = 106;
  
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(1);
  doc.setFillColor(...lightBg);
  doc.roundedRect(margin, y, contentWidth, 76, 3, 3, 'FD');

  y += 7;
  doc.setFontSize(10);
  doc.setTextColor(...brandPrimary);
  doc.setFont(undefined, 'bold');
  doc.text('BOOKING DETAILS', margin + 5, y);
  
  doc.setDrawColor(...accentGold);
  doc.setLineWidth(0.8);
  doc.line(margin + 5, y + 1.5, margin + 42, y + 1.5);

  y += 9;
  const detailsY = y;
  const col1X = margin + 5;
  const col2X = margin + (contentWidth / 2) + 5;

  const addDetail = (label, value, x, yPos, maxWidth = 75) => {
    doc.setFontSize(7);
    doc.setTextColor(...textSecondary);
    doc.setFont(undefined, 'normal');
    doc.text(label, x, yPos);

    doc.setFontSize(9);
    doc.setTextColor(...textPrimary);
    doc.setFont(undefined, 'bold');
    const lines = doc.splitTextToSize(String(value), maxWidth);
    doc.text(lines, x, yPos + 4.5);
    return yPos + 4.5 + ((lines.length - 1) * 4);
  };

  y = detailsY;
  y = addDetail('Room', booking.rooms?.title || booking.room_id || 'N/A', col1X, y, 75);
  y += 10;
  y = addDetail('Check-in Date', new Date(booking.check_in_date).toLocaleDateString('en-GB'), col1X, y, 75);
  y += 10;
  y = addDetail('Check-out Date', new Date(booking.check_out_date).toLocaleDateString('en-GB'), col1X, y, 75);

  y = detailsY;
  y = addDetail('Number of Guests', String(booking.total_guests || 1), col2X, y, 75);
  y += 10;
  y = addDetail('Check-in Time', (booking.check_in_time || 'Flexible').slice(0, 8), col2X, y, 75);
  y += 10;
  y = addDetail('Booking Date', new Date(booking.created_at).toLocaleDateString('en-GB'), col2X, y, 75);

  // Payment Summary Box
  y = 194;
  doc.setFillColor(...brandPrimary);
  doc.setDrawColor(...brandPrimary);
  doc.setLineWidth(1);
  doc.roundedRect(margin, y, contentWidth, 32, 3, 3, 'FD');

  y += 8;
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'normal');
  doc.text('TOTAL AMOUNT', margin + 5, y);

  y += 2;
  doc.setFontSize(20);
  doc.setFont(undefined, 'bold');
  const amountText = 'Rs. ' + booking.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  doc.text(amountText, pageWidth - margin - 5, y + 4, { align: 'right' });

  y += 12;
  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.text(`Payment Status: Paid`, margin + 5, y);

  // Footer
  y = 265;
  doc.setDrawColor(...accentGold);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);

  y += 5;
  doc.setFontSize(10);
  doc.setTextColor(...brandPrimary);
  doc.setFont(undefined, 'bold');
  doc.text('Thank you for choosing Breeze & Grains', pageWidth / 2, y, { align: 'center' });
  
  y += 5;
  doc.setFontSize(8);
  doc.setTextColor(...textSecondary);
  doc.setFont(undefined, 'normal');
  doc.text(`${BUSINESS.email} | ${BUSINESS.phone} | ${BUSINESS.city}, ${BUSINESS.state}, India`, pageWidth / 2, y, { align: 'center' });

  y += 4;
  doc.setFontSize(7);
  doc.setFont(undefined, 'italic');
  doc.setTextColor(...textSecondary);
  doc.text('This is a computer-generated receipt and does not require a signature.', pageWidth / 2, y, { align: 'center' });

  const arrayBuffer = doc.output('arraybuffer');
  // Convert ArrayBuffer to Buffer for nodemailer
  return Buffer.from(arrayBuffer);
}
