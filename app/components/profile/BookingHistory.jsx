import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { Download } from 'lucide-react'; // Import the download icon
import { toast } from 'react-toastify';
import { callApi, payForBooking } from '@/app/lib/checkout';
import { CHECK_OUT_TIME, rupees } from '@/app/lib/booking-rules';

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

  if (loading) {
    return (
      <div className="p-4 sm:p-6">
        <p className="text-sm sm:text-base">Loading your bookings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6">
        <p className="text-red-700 text-sm sm:text-base">{error}</p>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4" style={{ color: "#173A00" }}>Your Booking History</h2>
        <p className="text-sm sm:text-base">You haven&apos;t made any bookings yet.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4" style={{ color: "#173A00" }}>Your Booking History</h2>
      <div className="space-y-4">
        {bookings.map((booking) => (
          <div 
            key={booking.id} 
            className="border border-[#594B00]/20 rounded-lg p-3 sm:p-4 bg-white shadow-sm"
          >
            <div className="flex flex-col sm:flex-row justify-between gap-3 sm:gap-0">
              <div className="flex-1">
                <h3 className="font-medium text-base" style={{ color: "#173A00" }}>
                  Booking #{booking.id.substring(0, 8)}
                </h3>
                <p className="text-xs sm:text-sm mt-1" style={{ color: "#173A00" }}>
                  <span className="font-medium">Check-in:</span> {new Date(booking.check_in_date).toLocaleDateString('en-GB')}
                </p>
                <p className="text-xs sm:text-sm" style={{ color: "#173A00" }}>
                  <span className="font-medium">Check-out:</span> {new Date(booking.check_out_date).toLocaleDateString('en-GB')} at {CHECK_OUT_TIME}
                </p>
                <p className="text-xs sm:text-sm" style={{ color: "#173A00" }}>
                  <span className="font-medium">Guests:</span> {booking.total_guests}
                </p>
                <p className="text-xs sm:text-sm" style={{ color: "#173A00" }}>
                  <span className="font-medium">Total:</span> {rupees(booking.total_amount)}
                </p>
                <p className="text-xs sm:text-sm font-medium" style={{ 
                  color: booking.booking_status === 'confirmed' ? '#15803d' : 
                         booking.booking_status === 'pending' ? '#b45309' : 
                         booking.booking_status === 'cancelled' ? '#b91c1c' : '#4b5563' 
                }}>
                  Status: {statusText(booking)}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs sm:text-sm text-gray-600">
                  Booked on: {new Date(booking.created_at).toLocaleDateString('en-GB')}
                </p>
                {/* Download Receipt Button, only for bookings that were paid */}
                {booking.payment_status === 'success' && <button
                  type="button"
                  aria-label={`Download the receipt of booking ${booking.id.substring(0, 8)}`}
                  onClick={() => handleDownloadReceipt(booking)}
                  className="mt-2 flex items-center justify-center sm:justify-start gap-1 px-2 py-1 sm:px-3 sm:py-1.5 text-xs sm:text-sm bg-[#594B00] text-white rounded hover:bg-[#473B00] transition-colors w-full sm:w-auto"
                  title="Download Receipt"
                >
                  <Download size={12} className="sm:size-3" />
                  <span className="text-xs sm:text-sm">Receipt</span>
                </button>}
                
                {/* Complete Payment Button for Pending Bookings */}
                {booking.can_pay && (
                  <button
                    onClick={() => handleCompletePayment(booking)}
                    disabled={payingId !== null}
                    className="mt-2 flex items-center justify-center sm:justify-start gap-1 px-2 py-1 sm:px-3 sm:py-1.5 text-xs sm:text-sm bg-green-700 text-white rounded hover:bg-green-800 transition-colors w-full sm:w-auto"
                    title="Complete Payment"
                  >
                    Complete Payment
                  </button>
                )}
              </div>
            </div>
            {booking.special_requests && (
              <div className="mt-2 pt-2 border-t border-gray-200">
                <p className="text-xs sm:text-sm" style={{ color: "#173A00" }}>
                  <span className="font-medium">Special Requests:</span> {booking.special_requests}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BookingHistory;