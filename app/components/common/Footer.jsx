'use client'

import React, { useState } from 'react'
import Link from 'next/link'

// Toast Notification Component
const Toast = ({ message, type, isVisible, onClose }) => {
  return (
    <div
      role="status"
      inert={!isVisible}
      className={`absolute mt-3 left-0 transform transition-all duration-500 ease-out max-w-xs ${
        isVisible ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 pointer-events-none'
      }`}
    >
      <div
        className={`px-4 py-3 rounded-lg shadow-lg border backdrop-blur-sm ${
          type === 'success'
            ? 'bg-green-700 border-green-300 text-white'
            : 'bg-red-900/90 border-red-600 text-red-100'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="flex-shrink-0">
              {type === 'success' ? (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <p className="text-sm font-medium">{message}</p>
          </div>
          <button
            type="button"
            aria-label="Close this message"
            onClick={onClose}
            className="ml-3 text-white/80 hover:text-white transition-colors duration-200 flex-shrink-0"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};


const Footer = () => {
  // Toast notification state
  const [toast, setToast] = useState({
    message: '',
    type: 'success',
    isVisible: false
  });

  // State for bell icon animation
  const [isRinging, setIsRinging] = useState(false);

  // Function to show toast
  const showToast = (message, type = 'success') => {
    setToast({
      message,
      type,
      isVisible: true
    });

    // Auto hide after 5 seconds
    setTimeout(() => {
      setToast(prev => ({ ...prev, isVisible: false }));
    }, 5000);
  };

  // Function to hide toast
  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const email = formData.get('email');

    // Start ringing animation
    setIsRinging(true);

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        showToast("Almost done: please open the link we have just emailed you.", 'success');
        e.target.reset(); // Reset form
      } else {
        const data = await response.json();
        showToast(data.error || "Something went wrong. Please try again.", 'error');
      }
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    } finally {
      // Stop ringing animation after 2 seconds
      setTimeout(() => {
        setIsRinging(false);
      }, 2000);
    }
  };

  return (
    <footer className="relative bg-[#2d5016] text-white px-4 sm:px-6 md:px-12 lg:px-20 pt-8 sm:pt-12 pb-20 sm:pb-24">
      {/* Top Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start mb-12 sm:mb-16">
        {/* Top Left - Newsletter */}
        <div className="space-y-4 max-w-md mb-8 lg:mb-0">
          <p 
            className="text-base sm:text-lg"
            style={{ fontFamily: "Plus Jakarta Sans" }}
          >
            Sign up for our newsletter <span className="text-xs sm:text-sm">(No spam)</span>
          </p>
          <div className="relative">
            <form
              onSubmit={handleSubmit}
              className="flex items-center border-b border-white/50 max-w-xs"
            >
              <input
                type="email"
                name="email"
                aria-label="Email address for the newsletter"
                autoComplete="email"
                placeholder="Email"
                className="bg-transparent flex-1 py-2 px-2 text-white placeholder-white/60 focus:outline-none text-sm sm:text-base"
                style={{ fontFamily: "Plus Jakarta Sans" }}
                required
              />
              <button 
                type="submit"
                aria-label="Subscribe to the newsletter"
                className={`text-white p-1 transition-all duration-300 ${
                  isRinging ? 'animate-bounce' : 'hover:scale-110'
                }`}
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="16" 
                  height="16" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                  className={isRinging ? 'animate-pulse' : ''}
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
                </svg>
              </button>
            </form>
            
            <p className="mt-2 text-xs text-white/80 max-w-xs" style={{ fontFamily: "Plus Jakarta Sans" }}>
              You get an email to confirm first, and can unsubscribe at any time. See our <Link href="/privacy" className="underline">Privacy Policy</Link>.
            </p>

            {/* Toast Notification */}
            <Toast
              message={toast.message}
              type={toast.type}
              isVisible={toast.isVisible}
              onClose={hideToast}
            />
          </div>
        </div>

        {/* Top Right - Navigation Links */}
        <nav
          aria-label="Footer"
          className="flex flex-col space-y-2 sm:space-y-3 text-base sm:text-lg"
          style={{ fontFamily: "Plus Jakarta Sans" }}
        >
          <Link href="/" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Home
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/room" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Room
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/gallery" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Gallery
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/contact" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Contact
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/reviews" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Reviews
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/about" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            About
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
        </nav>
      </div>

      {/* Bottom Section - Changed from absolute to relative positioning */}
      <div className="mt-8 sm:mt-12">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 sm:gap-12">
          {/* Bottom Left - Brand Name and Description */}
          <div className="max-w-xl">
            {/* Brand Name */}
            <h2 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-3 sm:mb-4 italic"
              style={{ fontFamily: "Playfair Display", fontStyle: "italic" }}
            >
              Breeze & Grains
            </h2>
            
            {/* Description */}
            <p 
              className="text-sm sm:text-base md:text-lg leading-relaxed mb-6 sm:mb-8"
              style={{ fontFamily: "Plus Jakarta Sans" }}
            >
              A peaceful homestay by the backwaters of Kerala, offering calm stays, warm hospitality, and a connection to nature.
            </p>

            {/* Social Links */}
            <div 
              className="flex flex-wrap gap-x-6 sm:gap-x-8 gap-y-2 text-base sm:text-lg"
              style={{ fontFamily: "Plus Jakarta Sans" }}
            >
              <a href="https://wa.me/919961672656" target="_blank" rel="noopener noreferrer" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
                Whatsapp
                <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  ↗
                </span>
              </a>
              <a href="https://www.instagram.com/breezeandgrains/" target="_blank" rel="noopener noreferrer" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
                Instagram
                <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  ↗
                </span>
              </a>
            </div>
          </div>

          {/* Bottom Right - Legal Links with Divider */}
          <div 
            className="flex flex-col items-start lg:items-end space-y-2 text-xs sm:text-sm"
            style={{ fontFamily: "Plus Jakarta Sans" }}
          >
            <div className="w-full lg:w-auto border-t border-white/30 pt-3 sm:pt-4 space-y-2">
              <Link href="/terms" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Terms & Conditions
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/privacy" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Privacy Policy
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
          <Link href="/cancellation" className="text-white hover:text-white group transition-colors duration-300 relative pr-4">
            Cancellation Policy
            <span aria-hidden className="absolute right-0 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              ↗
            </span>
          </Link>
              <p className="text-white/80" suppressHydrationWarning>© {new Date().getFullYear()} Breeze & Grains</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer