"use client";

import { useState } from "react";
import { BiSolidQuoteLeft } from "react-icons/bi";
import Photo from "@/components/common/Photo";
import { Dots } from "@/components/common/slideshow";

const TestimonialCard = ({ review, isFirstRow = false, isMobile = false, variant = "wide" }) => {
  // variant: "wide" or "small"
  // isFirstRow: true for first row cards
  // isMobile: true for mobile view
  
  // Define color schemes
  const firstRowBg = "#BFA000";     // Dark yellow
  const secondRowBg = "#E7F1E7";    // Light green
  
  const bgColor = isFirstRow ? firstRowBg : secondRowBg;
  
  return (
    <div
      className={`rounded-xl p-6 flex flex-col ${
        isMobile 
          ? "min-w-full h-auto" 
          : variant === "wide" 
            ? "flex-1 h-auto" 
            : "w-[40%] h-auto"
      }`}
      style={{ backgroundColor: bgColor }}
    >
      {/* Profile */}
      <div className="flex flex-col items-center mb-4">
        <Photo
          src={review.image_url}
          alt={review.reviewer_name}
          width={56}
          height={56}
          className="w-14 h-14 bg-gray-600 rounded-full"
        />
        {isFirstRow ? (
          <>
            <p className="font-medium mt-2 text-black">{review.reviewer_name}</p>
            <p className="text-sm text-black/80">{review.designation}</p>
          </>
        ) : (
          <>
            <p className="font-medium mt-2">{review.reviewer_name}</p>
            <p className="text-sm text-gray-600">{review.designation}</p>
          </>
        )}
      </div>

      {/* Testimonial box */}
      <div className="bg-white p-6 rounded-xl relative flex-1 flex flex-col">
        <BiSolidQuoteLeft
          className="absolute -top-3 left-4 text-gray-400"
          size={36}
          aria-hidden
        />
        {isFirstRow ? (
          <p className="pt-4 text-sm leading-relaxed text-gray-800 flex-grow">
            {review.review_text}
          </p>
        ) : (
          <p className="pt-4 text-sm leading-relaxed text-gray-800 flex-grow">
            {review.review_text}
          </p>
        )}
      </div>
    </div>
  );
};

const CardTestimonial = ({ testimonials }) => {
  // Mobile slider states
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const totalSlides = Math.ceil(testimonials.length / 2); // 2 testimonials per slide

  // Mobile slider functions
  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % totalSlides);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goToSlide = (index) => setCurrentSlide(index);

  const handleTouchStart = (e) => setTouchStart(e.targetTouches[0].clientX);
  const handleTouchMove = (e) => setTouchEnd(e.targetTouches[0].clientX);
  const handleTouchEnd = () => {
    if (touchStart - touchEnd > 75) nextSlide();
    if (touchStart - touchEnd < -75) prevSlide();
  };

  // Show empty state
  if (testimonials.length === 0) {
    return (
      <section className="w-[90%] sm:w-[85%] md:w-[80%] mx-auto my-8 md:my-12">
        <div className="text-center py-12">
          <p>No testimonials available yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-[90%] sm:w-[85%] md:w-[80%] mx-auto my-8 md:my-12">
      {/* Desktop Grid View */}
      <div className="hidden md:block">
        {/* Row 1: All cards with dark yellow scheme */}
        <div className="flex flex-col sm:flex-row gap-6 mb-6">
          {testimonials.slice(0, 2).map((testimonial, index) => (
            <TestimonialCard 
              key={testimonial.id} 
              review={testimonial} 
              variant={index === 0 ? "wide" : "small"} 
              isFirstRow={true} 
            />
          ))}
        </div>

        {/* Row 2: All cards with light green scheme */}
        <div className="flex flex-col sm:flex-row gap-6 mb-6">
          {testimonials.slice(2, 4).map((testimonial, index) => (
            <TestimonialCard 
              key={testimonial.id} 
              review={testimonial} 
              variant={index === 1 ? "wide" : "small"} 
              isFirstRow={false} 
            />
          ))}
        </div>

        {/* Row 3: All cards with dark yellow scheme */}
        <div className="flex flex-col sm:flex-row gap-6 mb-6">
          {testimonials.slice(4, 6).map((testimonial, index) => (
            <TestimonialCard 
              key={testimonial.id} 
              review={testimonial} 
              variant={index === 0 ? "wide" : "small"} 
              isFirstRow={true} 
            />
          ))}
        </div>

        {/* Row 4: All cards with light green scheme */}
        <div className="flex flex-col sm:flex-row gap-6">
          {testimonials.slice(6, 8).map((testimonial, index) => (
            <TestimonialCard 
              key={testimonial.id} 
              review={testimonial} 
              variant={index === 1 ? "wide" : "small"} 
              isFirstRow={false} 
            />
          ))}
        </div>
      </div>

      {/* Mobile Carousel View */}
      <div className="md:hidden relative">
        {/* SWIPE AREA */}
        <div
          className="overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {/* Render testimonials in pairs (2 per slide) */}
            {Array.from({ length: totalSlides }).map((_, slideIndex) => (
              <div key={slideIndex} inert={slideIndex !== currentSlide} className="min-w-full px-2">
                <div className="flex flex-col gap-6">
                  <TestimonialCard 
                    review={testimonials[slideIndex * 2]} 
                    isMobile={true} 
                    variant={testimonials[slideIndex * 2]?.id % 2 === 0 ? "wide" : "small"}
                    isFirstRow={slideIndex % 2 === 0}
                  />
                  {testimonials[slideIndex * 2 + 1] && (
                    <TestimonialCard 
                      review={testimonials[slideIndex * 2 + 1]} 
                      isMobile={true} 
                      variant={testimonials[slideIndex * 2 + 1]?.id % 2 === 1 ? "wide" : "small"}
                      isFirstRow={slideIndex % 2 === 0}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center mt-4">
          <Dots count={totalSlides} current={currentSlide} onPick={goToSlide} what="Reviews, page" on="w-8 bg-[#594B00]" />
        </div>
      </div>
    </section>
  );
};

export default CardTestimonial;