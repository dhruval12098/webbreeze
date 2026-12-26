"use client";
import React, { useState, useRef, useEffect, useId } from "react";
import { AiOutlineCalendar, AiOutlineClockCircle } from "react-icons/ai";
import ProgressBar from "./ProgressBar";
import BookingSidebar from "./BookingSidebar";
import { CalendarWindow } from "../home/Calendar";
import TimePicker from "./TimePicker";
import { CHECK_IN_TIME, CHECK_OUT_TIME, GST_PERCENT, MAX_NIGHTS, daysBetween, priceFor, rupees } from '@/app/lib/booking-rules';

const dateText = (date) => (date ? new Date(date).toLocaleDateString('en-GB') : "Select date");

// A label with a button that shows what was chosen and opens the calendar or the clock
const Choice = ({ label, value, icon: Icon, onClick, disabled, expanded, className = '' }) => {
  const id = useId();
  return (
    <div className={className} style={{ fontFamily: "Plus Jakarta Sans", color: "#173A00" }}>
      <span id={`${id}-label`} className="text-sm">{label}</span>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-haspopup={expanded === undefined ? 'dialog' : undefined}
        aria-expanded={expanded}
        className="mt-1 w-full bg-white p-3 rounded-full flex justify-between items-center cursor-pointer border border-[#594B00]/30 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span id={`${id}-value`}>{value}</span>
        <Icon aria-hidden size={20} />
      </button>
    </div>
  );
};

const StepOne = ({ goToStep }) => {
  const [checkInDate, setCheckInDate] = useState(null);
  const [checkOutDate, setCheckOutDate] = useState(null);
  const [checkInTime, setCheckInTime] = useState(null);
  const [showCheckInCalendar, setShowCheckInCalendar] = useState(false);
  const [showCheckOutCalendar, setShowCheckOutCalendar] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isProceeding, setIsProceeding] = useState(false);
  const [room, setRoom] = useState(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [problem, setProblem] = useState('');
  const [acceptedCancellation, setAcceptedCancellation] = useState(false);
  
  const timeRef = useRef(null);

  // Load what was chosen before, and today's price for the room
  useEffect(() => {
    const saved = JSON.parse(sessionStorage.getItem('bookingData') || '{}');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice exists only in the browser
    setCheckInDate(saved.checkInDate || null);
    setCheckOutDate(saved.checkOutDate || null);
    setCheckInTime(saved.checkInTime || null);

    const chosen = JSON.parse(sessionStorage.getItem('selectedRoom') || '{}').id || saved.room_id;
    fetch('/api/rooms')
      .then((response) => response.json())
      .then(({ data = [] }) => setRoom(data.find((r) => r.id === chosen) || data[0] || null))
      .catch((error) => console.error('Could not load the room:', error));
  }, []);
  
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (timeRef.current && !timeRef.current.contains(event.target)) {
        setShowTimePicker(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Format time string for display
  const formatTime = (timeString) => {
    if (!timeString) return `${CHECK_IN_TIME} (earliest)`;
    
    // Check if the time is already in 12-hour format (HH:MM AM/PM)
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    // If it's in 24-hour format, convert to 12-hour
    const [hours24, minutes] = timeString.split(":");
    let hours = parseInt(hours24, 10);
    let period = 'AM';
    
    if (hours >= 12) {
      period = 'PM';
      if (hours > 12) {
        hours -= 12;
      }
    }
    
    if (hours === 0) {
      hours = 12;
    }
    
    return `${hours}:${minutes.toString().padStart(2, "0")} ${period}`;
  };

  const closeTimePicker = () => {
    setShowTimePicker(false);
    timeRef.current?.querySelector('button')?.focus();
  };

  const nights = checkInDate && checkOutDate ? Math.max(daysBetween(checkInDate, checkOutDate), 0) : 0;
  const total = room ? priceFor(room.price, nights).total : 0;

  const handleProceed = () => {
    const wrong =
      (!checkInDate && 'Please choose your check-in date') ||
      (!checkOutDate && 'Please choose your check-out date') ||
      (nights < 1 && 'The check-out date must be after the check-in date') ||
      (nights > MAX_NIGHTS && `Online bookings are for up to ${MAX_NIGHTS} nights. Please contact us for longer stays.`) ||
      ((!acceptedTerms || !acceptedCancellation) && 'Please accept the terms and the cancellation policy') ||
      (!room && 'The room could not be loaded. Please reload the page and try again.');
    setProblem(wrong || '');
    if (wrong) return;

    setIsProceeding(true);
    const saved = JSON.parse(sessionStorage.getItem('bookingData') || '{}');
    sessionStorage.setItem('bookingData', JSON.stringify({
      ...saved,
      room_id: room.id,
      room_title: room.title,
      roomPrice: room.price,
      checkInDate,
      checkOutDate,
      checkInTime: checkInTime || CHECK_IN_TIME,
      checkOutTime: CHECK_OUT_TIME,
      nights,
      totalAmount: total,
      termsAccepted: true,
    }));
    goToStep(2);
  };

  return (
    <div className="w-full min-h-[80vh] flex justify-center items-start py-8 md:py-12">
      {/* WRAPPER */}
      <section className="w-[95%] md:w-[90%] min-h-[80vh] flex flex-col md:flex-row rounded-2xl overflow-hidden border border-[#594B00]/20 shadow-sm">
        {/* LEFT SIDEBAR (REUSABLE) */}
        <BookingSidebar />

        {/* RIGHT CONTENT */}
        <div className="w-full md:w-[70%] p-6 md:p-12 flex flex-col items-center bg-white">
          {/* PROGRESS BAR */}
          <ProgressBar active={1} onBack={goToStep} />

          {/* TITLE */}
          <h2 
            className="text-2xl md:text-3xl font-serif text-center mb-6 md:mb-8"
            style={{ fontFamily: "Playfair Display", fontStyle: "italic", color: "#173A00" }}
          >
            Select Your Check-in Date <br /> & Time
          </h2>

          {/* FORM CARD */}
          <div className="mt-6 md:mt-10 border border-[#594B00]/20 rounded-2xl p-6 md:p-8 w-full max-w-2xl bg-[#FFFBE6]">
            <Choice label="*Select Check-In Date" value={dateText(checkInDate)} icon={AiOutlineCalendar} onClick={() => setShowCheckInCalendar(true)} />
            {showCheckInCalendar && (
              <CalendarWindow
                label="Choose your check-in date"
                selectedDate={checkInDate}
                roomId={room?.id}
                onDateSelect={(date) => {
                  // The days free for leaving depend on the day of arrival, so they are chosen again
                  if (date !== checkInDate) setCheckOutDate(null);
                  setCheckInDate(date);
                  setShowCheckInCalendar(false);
                }}
                onClose={() => setShowCheckInCalendar(false)}
              />
            )}

            <Choice
              label="*Select Check-Out Date"
              value={checkInDate ? dateText(checkOutDate) : "Choose the check-in date first"}
              icon={AiOutlineCalendar}
              onClick={() => setShowCheckOutCalendar(true)}
              disabled={!checkInDate}
              className="mt-4"
            />
            {showCheckOutCalendar && (
              <CalendarWindow
                label="Choose your check-out date"
                selectedDate={checkOutDate}
                arrival={checkInDate}
                roomId={room?.id}
                onDateSelect={(date) => {
                  setCheckOutDate(date);
                  setShowCheckOutCalendar(false);
                }}
                onClose={() => setShowCheckOutCalendar(false)}
              />
            )}

            {/* Check-in Time. Escape closes it and gives the focus back to the button. */}
            {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- only listens for Escape from the controls inside */}
            <div
              className="mt-4 relative"
              ref={timeRef}
              onKeyDown={(e) => {
                if (e.key !== 'Escape' || !showTimePicker) return;
                closeTimePicker();
              }}
            >
              <Choice label="*Preferred Check-In Time" value={formatTime(checkInTime)} icon={AiOutlineClockCircle} onClick={() => setShowTimePicker(!showTimePicker)} expanded={showTimePicker} />

              {/* Time Picker Dropdown */}
              {showTimePicker && (
                <div className="absolute top-full left-0 mt-2 z-10 w-full md:w-auto">
                  <TimePicker 
                    selectedTime={checkInTime}
                    onTimeSelect={(time) => {
                      setCheckInTime(time);
                      closeTimePicker();
                    }}
                    isCheckInTime={true}
                  />
                </div>
              )}
            </div>

            {/* CHECKBOXES */}
            <div className="mt-6 space-y-2">
              <label 
                className="flex items-center gap-2 text-sm font-sans text-[#594B00]"
                style={{ fontFamily: "Plus Jakarta Sans" }}
              >
                <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="rounded text-[#594B00] focus:ring-[#594B00]" />
                <span>I have read and accept the <a href="/terms" target="_blank" className="underline">Terms and Conditions</a></span>
              </label>

              <label 
                className="flex items-center gap-2 text-sm font-sans text-[#594B00]"
                style={{ fontFamily: "Plus Jakarta Sans" }}
              >
                <input type="checkbox" checked={acceptedCancellation} onChange={(e) => setAcceptedCancellation(e.target.checked)} className="rounded text-[#594B00] focus:ring-[#594B00]" />
                <span>I have read and accept the <a href="/cancellation" target="_blank" className="underline">Cancellation Policy</a></span>
              </label>
            </div>

            {problem && <p role="alert" className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{problem}</p>}

            {/* BUTTON */}
            <button
              className="mt-6 w-full bg-[#594B00] text-white p-3 rounded-full font-sans hover:bg-[#594B00]/90 transition"
              style={{ fontFamily: "Plus Jakarta Sans" }}
              onClick={handleProceed}
              disabled={isProceeding}
            >
              {isProceeding ? (
                <span className="flex items-center justify-center">
                  <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                  Proceeding...
                </span>
              ) : 'Proceed'}
            </button>

            {/* TEXT BOTTOM LEFT */}
            <p 
              className="mt-4 text-xs text-[#594B00] font-sans text-center md:text-left"
              style={{ fontFamily: "Plus Jakarta Sans" }}
            >
              *Choose your stay dates. GST of {GST_PERCENT}% is added to the room price. We use your details to handle your booking, as explained in our <a href="/privacy" target="_blank" className="underline">Privacy Policy</a>.*
            </p>
            
            {/* Display calculated nights and total */}
            {nights > 0 && room && (
              <div role="status" className="mt-4 p-3 bg-white rounded-lg border border-[#594B00]/30">
                <p style={{ color: "#594B00", fontFamily: "Plus Jakarta Sans" }}>
                  Nights: {nights} | Total: {rupees(total)} (with GST)
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default StepOne;