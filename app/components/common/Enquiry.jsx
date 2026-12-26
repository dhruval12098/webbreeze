"use client";
import React, { useState } from "react";
import Link from "next/link";
import { CalendarWindow } from "../home/Calendar";
import Photo from "@/components/common/Photo";
import { toast } from 'react-toastify';

const Enquiry = () => {
  const [selectedDate, setSelectedDate] = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [guests, setGuests] = useState("");
  const [ownNumber, setOwnNumber] = useState(false); // true while the visitor types a number instead of picking one
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          selected_date: selectedDate,
          number_of_guests: guests ? `${guests} ${guests === "1" ? "Guest" : "Guests"}` : null
        })
      });
      
      const result = await response.json();
      
      if (response.ok) {
        toast.success('Enquiry submitted successfully!');
        // Reset form
        setFormData({
          name: '',
          email: '',
          phone: '',
          message: ''
        });
        setSelectedDate(null);
        setGuests("");
        setOwnNumber(false);
      } else {
        toast.error(result.error || 'Failed to submit enquiry');
      }
    } catch (error) {
      console.error('Error submitting enquiry:', error);
      toast.error('An error occurred while submitting your enquiry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="section">
      <div className="w-full border rounded-3xl p-3 md:p-4 lg:p-5">
        <div className="flex flex-col md:flex-row gap-6">

          {/* LEFT IMAGE */}
          <div className="rounded-2xl min-h-64 md:min-h-0 flex-1 relative overflow-hidden" style={{ margin: "3px" }}>
            <Photo src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80" sizes="(min-width: 768px) 45vw, 92vw" />
            <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-black/40 to-transparent" />

            <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-8 text-white max-w-xs">
              <h2
                className="section-title mb-3"
                style={{ color: "#fff" }}
              >
                Enquire Now
              </h2>
              <p
                className="text-sm leading-relaxed opacity-90"
                style={{ fontFamily: "Plus Jakarta Sans" }}
              >
                Have questions or ready to plan your stay? Reach out to us and
                we&apos;ll help you create a peaceful getaway.
              </p>
            </div>
          </div>

          {/* RIGHT FORM */}
          <div className="flex-1 mt-2 md:mt-0">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">

              <input
                type="text"
                name="name"
                aria-label="Name"
                autoComplete="name"
                placeholder="Name"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full border-b pb-2 focus:outline-none"
                style={{ fontFamily: "Plus Jakarta Sans" }}
                required
              />

              <div className="flex gap-4">
                <input
                  type="email"
                  name="email"
                  aria-label="E-mail"
                  autoComplete="email"
                  placeholder="E-mail"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-1/2 border-b pb-2 focus:outline-none"
                  style={{ fontFamily: "Plus Jakarta Sans" }}
                  required
                />
                <input
                  type="tel"
                  name="phone"
                  aria-label="Phone number (optional)"
                  autoComplete="tel"
                  placeholder="Number"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-1/2 border-b pb-2 focus:outline-none"
                  style={{ fontFamily: "Plus Jakarta Sans" }}
                />
              </div>

              {/* DATE PICKER */}
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Date of your stay (optional): ${selectedDate || 'not chosen'}`}
                onClick={() => setShowCalendar(true)}
                className={`w-full border-b pb-2 text-left cursor-pointer ${selectedDate ? '' : 'text-gray-500'}`}
                style={{ fontFamily: "Plus Jakarta Sans" }}
              >
                {selectedDate || 'Select Date'}
              </button>

              <div className="flex gap-4">
                <select
                  name="guests"
                  aria-label="Number of guests (optional)"
                  value={ownNumber ? "own" : guests}
                  onChange={(e) => {
                    const own = e.target.value === "own";
                    setOwnNumber(own);
                    setGuests(own ? "" : e.target.value);
                  }}
                  className={`flex-1 min-w-0 border-b pb-2 bg-transparent cursor-pointer ${guests || ownNumber ? '' : 'text-gray-500'}`}
                  style={{ fontFamily: "Plus Jakarta Sans" }}
                >
                  <option value="">Number of Guests</option>
                  {["1", "2", "3", "4", "5", "6"].map((n) => <option key={n} value={n} className="text-black">{n === "1" ? "1 Guest" : `${n} Guests`}</option>)}
                  <option value="own" className="text-black">Other number</option>
                </select>
                {ownNumber && (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={500}
                    step={1}
                    aria-label="Your number of guests"
                    placeholder="How many?"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    // eslint-disable-next-line jsx-a11y/no-autofocus -- it appears because the visitor just asked for it
                    autoFocus
                    className="w-2/5 border-b pb-2 focus:outline-none"
                    style={{ fontFamily: "Plus Jakarta Sans" }}
                    required
                  />
                )}
              </div>

              <textarea
                name="message"
                aria-label="Message"
                placeholder="Message"
                value={formData.message}
                onChange={handleInputChange}
                rows={3}
                className="w-full border-b pb-2 resize-none focus:outline-none"
                style={{ fontFamily: "Plus Jakarta Sans" }}
                required
              />

              <p className="text-xs text-gray-600 text-center" style={{ fontFamily: "Plus Jakarta Sans" }}>
                We use these details only to answer you. See our <Link href="/privacy" className="underline">Privacy Policy</Link>.
              </p>

              <div className="w-full flex justify-center">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`bg-black text-white px-6 py-2 rounded-full hover:opacity-90 transition ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                  style={{ fontFamily: "Plus Jakarta Sans" }}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Enquiry'}
                </button>
              </div>

            </form>
            {showCalendar && (
              <CalendarWindow
                label="Choose the date of your stay"
                selectedDate={selectedDate}
                onDateSelect={(date) => {
                  setSelectedDate(date);
                  setShowCalendar(false);
                }}
                onClose={() => setShowCalendar(false)}
              />
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Enquiry;