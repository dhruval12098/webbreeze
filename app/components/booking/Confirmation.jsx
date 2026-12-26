"use client";
import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock } from 'lucide-react';
import BookingSidebar from './BookingSidebar';
import ProgressBar from './ProgressBar';
import { useAuth } from '@/app/context/AuthContext';
import { callApi } from '@/app/lib/checkout';

const TEXT = {
  checking: ['Checking your payment...', 'Please keep this page open for a moment. Do not pay again.'],
  confirmed: ['Booking Confirmed!', 'Thank you for choosing our homestay. You will receive a confirmation email with your receipt shortly.'],
  waiting: ['Your payment is still being processed', 'This can take a few minutes. Please do not pay again. Your profile shows the booking as confirmed, and we email you, as soon as it arrives.'],
  refund: ['We could not confirm this booking', 'Your payment arrived, but the dates were no longer available. We have been told and will arrange your refund. We are sorry about this.'],
};

const Confirmation = ({ goToStep }) => {
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState('checking');
  const [title, text] = TEXT[state];

  // Only the server knows whether the booking is paid. Ask it for about a minute.
  useEffect(() => {
    const bookingId = sessionStorage.getItem('bookingId');
    if (!isAuthenticated || !bookingId) return;
    let stopped = false;
    (async () => {
      for (let i = 0; i < 12 && !stopped; i++) {
        const { data } = await callApi(`/api/bookings/${bookingId}`);
        if (stopped) return;
        if (data?.booking_status === 'confirmed') return setState('confirmed');
        if (data?.refund_coming) return setState('refund');
        await callApi('/api/payments/reconcile', {});
        await new Promise((resolve) => setTimeout(resolve, i ? 5000 : 500));
      }
      if (!stopped) setState('waiting');
    })();
    return () => {
      stopped = true;
    };
  }, [isAuthenticated]);

  const leaveTo = (page) => {
    sessionStorage.removeItem('bookingData');
    sessionStorage.removeItem('bookingId');
    window.location.href = page;
  };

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
          <ProgressBar active={4} onBack={goToStep} />

          {state === 'confirmed' ? (
            <CheckCircle className="mx-auto text-green-500 w-16 h-16 md:w-20 md:h-20 mb-6 mt-6" />
          ) : (
            <Clock className="mx-auto text-[#594B00] w-16 h-16 md:w-20 md:h-20 mb-6 mt-6" />
          )}

          {/* Thank You Message */}
          <h1 
            className="text-2xl md:text-3xl font-sans-serif font-bold mb-2 text-center"
            style={{ fontFamily: "Plus Jakarta Sans", fontStyle: "semibold", color: "#594B00" }}
          >
            {title}
          </h1>
          <p 
            role="status"
            className="mb-6 text-center text-sm md:text-base max-w-2xl"
            style={{ fontFamily: "Plus Jakarta Sans", fontWeight: 600, color: "#173A00" }}
          >
            {text}
          </p>

          {/* Action Buttons */}
          <button 
            className="w-full max-w-2xl bg-[#594B00] text-white p-3 rounded-full font-sans text-base md:text-lg mb-3 hover:bg-[#594B00]/90 transition"
            style={{ fontFamily: "Plus Jakarta Sans" }}
            onClick={() => leaveTo('/profile')}
          >
            View Your Booking
          </button>
          <button 
            className="w-full max-w-2xl bg-[#FFFBE6] text-[#594B00] p-3 rounded-full font-sans text-base md:text-lg hover:bg-[#594B00]/10 transition border border-[#594B00]/30"
            style={{ fontFamily: "Plus Jakarta Sans" }}
            onClick={() => leaveTo('/')}
          >
            Back to Home
          </button>
        </div>
      </section>
    </div>
  );
};

export default Confirmation;