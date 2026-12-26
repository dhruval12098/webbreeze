"use client";
import React, { useState, useEffect } from "react";
import BookingSidebar from "./BookingSidebar";
import ProgressBar from "./ProgressBar";
import { callApi, payForBooking } from "@/app/lib/checkout";
import { GST_PERCENT, HOLD_MINUTES, priceFor, rupees } from "@/app/lib/booking-rules";

// "2:30 PM" -> "14:30"
const to24Hours = (time) => {
  const [, hours, minutes, period] = /^(\d+):(\d+) (AM|PM)$/.exec(time) || [null, 12, '00', 'PM'];
  return `${String((hours % 12) + (period === 'PM' ? 12 : 0)).padStart(2, '0')}:${minutes}`;
};

const StepThree = ({ goToStep }) => {
  const [bookingData, setBookingData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const saved = sessionStorage.getItem('bookingData');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved booking exists only in the browser
    if (saved) setBookingData(JSON.parse(saved));
  }, []);

  const handleBookingSubmit = async () => {
    setIsSubmitting(true);
    setMessage('');

    // The server works out the price and holds the dates. Pressing the button again keeps the same booking.
    const result = await callApi('/api/bookings', {
      room_id: bookingData.room_id,
      check_in_date: bookingData.checkInDate,
      check_out_date: bookingData.checkOutDate,
      check_in_time: to24Hours(bookingData.checkInTime),
      total_guests: Number(bookingData.totalGuests) || 1,
      guest_name: bookingData.fullName,
      guest_email: bookingData.email,
      phone: bookingData.phone,
      special_requests: bookingData.specialRequests || '',
      terms_accepted: bookingData.termsAccepted === true,
      expected_total: bookingData.totalAmount,
    });

    if (result.error) {
      if (result.total) {
        const updated = { ...bookingData, totalAmount: result.total, roomPrice: null };
        sessionStorage.setItem('bookingData', JSON.stringify(updated));
        setBookingData(updated);
      }
      setMessage(result.error);
      setIsSubmitting(false);
      return;
    }

    const payment = await payForBooking(result.data);
    setIsSubmitting(false);
    if (payment.status === 'confirmed' || payment.status === 'checking') {
      sessionStorage.setItem('bookingId', result.data.id);
      goToStep(4);
    } else {
      setMessage(payment.error || `You have not paid yet. We are holding the dates for ${HOLD_MINUTES} minutes, so you can try again here or from your profile.`);
    }
  };

  const nights = bookingData?.nights || 1;
  const roomCharge = bookingData?.roomPrice
    ? priceFor(bookingData.roomPrice, nights).room
    : (bookingData?.totalAmount || 0) / (1 + GST_PERCENT / 100);

  if (!bookingData) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center">
        <p>Loading booking details...</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen flex justify-center items-start py-8 md:py-12 bg-gray-50">
      {/* WRAPPER */}
      <section className="w-[95%] md:w-[90%] min-h-screen flex flex-col md:flex-row rounded-2xl overflow-hidden border border-[#594B00]/20 shadow-sm bg-white">
        {/* LEFT SIDEBAR */}
        <BookingSidebar>
          {/* You can add static content like "Book Your Stay" here */}
        </BookingSidebar>

        {/* RIGHT SIDE */}
        <div className="w-full md:w-[70%] p-6 md:p-12 flex flex-col items-center">
          {/* PROGRESS BAR */}
          <ProgressBar active={3} onBack={goToStep} />

          {/* TITLE */}
          <h2 
            className="text-2xl md:text-3xl font-serif text-center mb-6 md:mb-8"
            style={{ fontFamily: "Playfair Display", fontStyle: "italic", color: "#173A00" }}
          >
            Booking Summary
          </h2>

          {/* SUMMARY CARD */}
          <div className="border border-[#594B00]/20 rounded-2xl p-6 md:p-10 w-full max-w-2xl bg-white shadow-[0_2px_6px_rgba(0,0,0,0.05)]">
            {/* STAY DETAILS */}
            <div className="mb-6">
              <span 
                className="text-xs bg-[#FFFBE6] px-2 py-1 rounded font-sans uppercase"
                style={{ fontFamily: "Plus Jakarta Sans", color: "#173A00" }}
              >
                Stay Details
              </span>
              <div className="mt-2 space-y-1">
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>Check-in</span>
                  <span style={{ color: "#173A00" }}>{new Date(bookingData.checkInDate).toLocaleDateString('en-GB')}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>Check-out</span>
                  <span style={{ color: "#173A00" }}>{new Date(bookingData.checkOutDate).toLocaleDateString('en-GB')}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>Guests</span>
                  <span style={{ color: "#173A00" }}>{bookingData.totalGuests || 1}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>Check-in Time</span>
                  <span style={{ color: "#173A00" }}>{bookingData.checkInTime || 'Flexible'}</span>
                </div>
              </div>
            </div>

            {/* PAYMENT DETAILS */}
            <div>
              <span 
                className="text-xs bg-[#FFFBE6] px-2 py-1 rounded font-sans uppercase"
                style={{ fontFamily: "Plus Jakarta Sans", color: "#173A00" }}
              >
                Payment Details
              </span>
              <div className="mt-2 space-y-1">
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>Room Charge</span>
                  <span style={{ color: "#173A00" }}>{rupees(roomCharge)}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>Nights</span>
                  <span style={{ color: "#173A00" }}>{bookingData.nights || 1}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "#173A00" }}>GST</span>
                  <span style={{ color: "#173A00" }}>{GST_PERCENT}%</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span style={{ color: "#173A00" }}>Total Amount</span>
                  <span style={{ color: "#173A00" }}>{rupees(bookingData.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* SPECIAL REQUESTS */}
            {bookingData.specialRequests && (
              <div className="mt-6">
                <span 
                  className="text-xs bg-[#FFFBE6] px-2 py-1 rounded font-sans uppercase"
                  style={{ fontFamily: "Plus Jakarta Sans", color: "#173A00" }}
                >
                  Special Requests
                </span>
                <div className="mt-2">
                  <p style={{ color: "#173A00" }}>{bookingData.specialRequests}</p>
                </div>
              </div>
            )}

            {message && (
              <p role="alert" className="mt-6 p-3 rounded-lg bg-[#FFFBE6] border border-[#594B00]/30 text-sm text-center" style={{ color: "#173A00" }}>
                {message}
              </p>
            )}

            {/* BUTTON */}
            <button 
              className="mt-6 w-full bg-[#594B00] text-white p-3 rounded-full font-sans text-base md:text-lg hover:bg-[#594B00]/90 transition"
              style={{ fontFamily: "Plus Jakarta Sans" }}
              onClick={handleBookingSubmit}
            disabled={isSubmitting}
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </div>
              ) : `Proceed To Pay ${rupees(bookingData.totalAmount)}`}
            </button>

            {/* FOOTNOTE */}
            <p 
              className="mt-4 text-xs text-[#173A00] font-sans text-center"
              style={{ fontFamily: "Plus Jakarta Sans" }}
            >
              *Your booking will be confirmed upon successful payment.*
            </p>
            
            {/* PAYMENT NOTE */}
            <div className="mt-6 p-4 bg-[#FFFBE6] rounded-lg border border-[#594B00]/30">
              <p className="text-xs text-[#173A00] font-sans text-center" style={{ fontFamily: "Plus Jakarta Sans" }}>
                <strong>Note:</strong><br />
                • In case of payment issues, connect to the owner with payment screenshot or call them<br />
                • If payment stops and you&apos;re back to steps, complete payment from the profile page
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default StepThree;