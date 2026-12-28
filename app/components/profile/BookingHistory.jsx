import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/app/context/AuthContext';
import { Download } from 'lucide-react';
import { toast } from 'react-toastify';
import { callApi, payForBooking } from '@/app/lib/checkout';
import { CHECK_IN_TIME, CHECK_OUT_TIME, daysBetween, rupees, todayInIndia } from '@/app/lib/booking-rules';
import { BUSINESS } from '@/app/lib/site';
import styles from './profile.module.css';

// What the guest needs to know about each booking, in words
const statusText = (booking) => {
  if (booking.booking_status === 'pending') return booking.can_pay ? 'Waiting for payment' : 'Not paid in time';
  if (booking.booking_status === 'cancelled') {
    if (booking.payment_status === 'refunded') return `Cancelled, refunded${booking.refund_amount ? ' ' + rupees(booking.refund_amount) : ''}`;
    if (booking.payment_status === 'success' && booking.refund_amount > 0) return `Cancelled, refund of ${rupees(booking.refund_amount)} on its way`;
    return booking.cancel_reason === 'expired' ? 'Not paid in time' : 'Cancelled';
  }
  return booking.booking_status.charAt(0).toUpperCase() + booking.booking_status.slice(1);
};

const day = (date) => new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const time = (moment) => new Date(moment).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const Booking = ({ booking, paying, onPay, onReceipt }) => {
  const number = booking.id.substring(0, 8);
  const nights = daysBetween(booking.check_in_date, booking.check_out_date);
  const receipt = booking.payment_status === 'success'; // only for bookings that were paid
  const lapsed = booking.booking_status === 'pending' && !booking.can_pay;

  return (
    <article className={`${styles.box} ${styles.booking}`}>
      <div className={styles.top}>
        <div>
          <h3>{booking.room_name}</h3>
          <p>Booking #{number}, made on {new Date(booking.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        </div>
        <p className={styles.state} data-state={lapsed ? 'cancelled' : booking.booking_status}>{statusText(booking)}</p>
      </div>
      <dl className={styles.facts}>
        <div><dt>Check-in</dt><dd>{day(booking.check_in_date)}<span>From {booking.check_in_time || CHECK_IN_TIME}</span></dd></div>
        <div><dt>Check-out</dt><dd>{day(booking.check_out_date)}<span>By {CHECK_OUT_TIME}</span></dd></div>
        <div><dt>Nights</dt><dd>{nights}</dd></div>
        <div><dt>Guests</dt><dd>{booking.total_guests}</dd></div>
        <div><dt>Total</dt><dd>{rupees(booking.total_amount)}</dd></div>
      </dl>
      {booking.special_requests && <p className={styles.wish}><b>Special requests:</b> {booking.special_requests}</p>}
      {(booking.can_pay || receipt) && (
        <div className={styles.actions}>
          {booking.can_pay && (
            <>
              {booking.hold_expires_at && <p>Please pay by {time(booking.hold_expires_at)} to keep these dates.</p>}
              <button type="button" onClick={onPay} disabled={paying} className={`${styles.button} ${styles.main}`}>Complete Payment</button>
            </>
          )}
          {receipt && booking.booking_status !== 'cancelled' && <p>Paid</p>}
          {receipt && (
            <button type="button" aria-label={`Download the receipt of booking ${number}`} onClick={onReceipt} className={styles.button}>
              <Download size={16} aria-hidden /> Receipt
            </button>
          )}
        </div>
      )}
    </article>
  );
};

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingId, setPayingId] = useState(null);
  const { user, isUserAuthenticated } = useAuth();

  const loadBookings = useCallback(async () => {
    // First let the server look for payments it has not heard about yet
    await callApi('/api/payments/reconcile', {});
    const result = await callApi('/api/bookings');
    if (result.error) setError(result.error);
    else setBookings(result.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it only changes state after the server has answered
    if (isUserAuthenticated) loadBookings();
  }, [isUserAuthenticated, loadBookings]);

  // Function to handle PDF download
  const handleDownloadReceipt = async (booking) => {
    const { generateReceiptPDF } = await import('@/app/lib/receiptGenerator'); // large, so only when it is needed
    generateReceiptPDF(booking, user);
  };
  
  // Function to complete payment for a pending booking
  const handleCompletePayment = async (booking) => {
    setPayingId(booking.id);
    const payment = await payForBooking(booking);
    await loadBookings();
    setPayingId(null);
    if (payment.error) toast.error(payment.error);
    if (payment.status === 'confirmed') toast.success('Payment completed successfully! Your booking is now confirmed.');
    if (payment.status === 'checking') toast.info('We are checking your payment. Please do not pay again. We email you as soon as the booking is confirmed.', { autoClose: false });
  };

  if (loading) return <p role="status">Loading your bookings...</p>;
  if (error) return <p role="alert" className={`${styles.box} ${styles.error}`}>{error}</p>;

  if (bookings.length === 0) {
    return (
      <div className={`${styles.box} ${styles.empty}`}>
        <h2>You have no bookings yet</h2>
        <p>When you book a stay, you find its dates, payment and receipt here.</p>
        <Link href="/room" className={`${styles.button} ${styles.main}`}>See the room</Link>
      </div>
    );
  }

  const today = todayInIndia();
  const ahead = (b) => b.check_out_date >= today && (b.booking_status === 'confirmed' || b.can_pay);
  // First what still has to be paid, because its dates are only held for a short time
  const groups = [
    ['Upcoming stays', bookings.filter(ahead).sort((a, b) => b.can_pay - a.can_pay || a.check_in_date.localeCompare(b.check_in_date))],
    ['Past and cancelled', bookings.filter((b) => !ahead(b))],
  ];

  return (
    <>
      {groups.map(([title, list]) => list.length > 0 && (
        <section key={title} className={styles.group}>
          <h2>{title}</h2>
          <div className={styles.list}>
            {list.map((booking) => (
              <Booking key={booking.id} booking={booking} paying={payingId !== null} onPay={() => handleCompletePayment(booking)} onReceipt={() => handleDownloadReceipt(booking)} />
            ))}
          </div>
        </section>
      ))}
      <p className={styles.note}>
        To change or cancel a booking, write to <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> with your booking number.
        Our <Link href="/cancellation">Cancellation Policy</Link> says what is refunded.
      </p>
    </>
  );
};

export default BookingHistory;
