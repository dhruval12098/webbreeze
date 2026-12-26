"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import Photo from "@/components/common/Photo";
import { Dots, PauseButton, useSlideshow } from "@/components/common/slideshow";
import { useRouter } from "next/navigation";

const ReviewSection = ({ reviews, average }) => {
  const router = useRouter();
  const { index: currentReview, setIndex: setCurrentReview, playing, toggle, reduced } = useSlideshow(reviews.length, 5000);
  const [revealedChars, setRevealedChars] = useState(0);

  useEffect(() => {
    if (reviews.length > 0 && !reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the typing effect again for the next review
      setRevealedChars(0);
      const fullText = reviews[currentReview]?.review_text || "";

      let charIndex = 0;
      let wordPause = 0;

      const interval = setInterval(() => {
        const currentChar = fullText[charIndex];
        if (wordPause > 0) {
          wordPause--;
          return;
        }

        charIndex++;
        setRevealedChars(charIndex);

        if (currentChar === "." || currentChar === "!" || currentChar === "?") {
          wordPause = 8;
        } else if (currentChar === "," || currentChar === ";") {
          wordPause = 4;
        }

        if (charIndex >= fullText.length) {
          clearInterval(interval);
        }
      }, 25);

      return () => clearInterval(interval);
    }
  }, [currentReview, reviews, reduced]);

  const revealed = reduced ? Infinity : revealedChars;

  const nextReview = () => {
    setCurrentReview((prev) => (prev + 1) % reviews.length);
  };

  const prevReview = () => {
    setCurrentReview((prev) => (prev - 1 + reviews.length) % reviews.length);
  };

  // Show empty state
  if (reviews.length === 0) {
    return (
      <div className="w-full bg-white px-4 pt-6 pb-12 md:py-16 min-h-screen flex items-center border border-neutral-50 rounded-lg">
        <div className="mx-auto w-full" style={{ width: "98%", maxWidth: "1400px" }}>
          <div className="text-center py-12">
            <p>No reviews available yet.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white px-4 pt-6 pb-12 md:py-16 min-h-screen flex items-center border border-neutral-50 rounded-lg">
      <div className="mx-auto w-full" style={{ width: "98%", maxWidth: "1400px" }}>
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-16 gap-4">
          <h2
            className="text-4xl md:text-5xl italic"
            style={{ fontFamily: "Playfair Display, serif", color: "#594B00" }}
          >
            Our Reviews
          </h2>

          <div className="flex items-center">
            <button 
              onClick={() => router.push('/reviews')}
              className="bg-[#594B00] text-white px-4 md:px-5 py-2 text-sm font-normal hover:bg-[#594B00]/90 transition-colors rounded-l-md border-r border-[#594B00]"
            >
              View All
            </button>
            <div
              className="bg-white border border-[#122D00] border-l-0 px-4 py-2 rounded-r-md text-sm font-medium"
              style={{ color: "#594B00" }}
            >
              {average}
            </div>
          </div>
        </div>

        {/* Review Carousel */}
        <div className="relative flex items-center justify-center gap-4 md:gap-8 mb-6 md:mb-12">
          
          {/* Left Arrow */}
          <button
            type="button"
            aria-label="Previous review"
            onClick={prevReview}
            className="flex-shrink-0 w-9 h-9 md:w-12 md:h-12 bg-[#122D00] rounded-full flex items-center justify-center hover:bg-[#122D00]/90 transition-colors"
            disabled={reviews.length <= 1}
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 text-white" />
          </button>

          {/* Review Text Content */}
          <div className="flex-1 text-center max-w-3xl px-2 md:px-0">
            <p
              className="text-lg md:text-xl leading-relaxed mb-4 md:mb-8 font-semibold"
              style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "#594B00" }}
            >
              &quot;
              <span style={{ color: "#122D00" }}>
                {reviews[currentReview]?.review_text?.slice(0, revealed) || ""}
              </span>
              <span style={{ color: "#767676" }}>
                {reviews[currentReview]?.review_text?.slice(revealed) || ""}
              </span>
              &quot;
            </p>

            {/* User Card */}
            <div className="inline-flex items-center gap-3 bg-neutral-200 rounded-full px-5 py-2">
              <Photo
                src={reviews[currentReview].image_url}
                alt={reviews[currentReview].reviewer_name}
                width={40}
                height={40}
                className="w-9 h-9 md:w-10 md:h-10 bg-neutral-400 rounded-full flex-shrink-0"
              />
              <div className="text-left">
                <p className="text-xs md:text-sm font-medium text-neutral-800">
                  {reviews[currentReview]?.reviewer_name || "Anonymous"}
                </p>
                <div className="flex gap-0.5" role="img" aria-label={`${reviews[currentReview]?.rating || 0} out of 5 stars`}>
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${
                        i < (reviews[currentReview]?.rating || 0)
                          ? "fill-yellow-400 text-yellow-400"
                          : "fill-neutral-300 text-neutral-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            aria-label="Next review"
            onClick={nextReview}
            className="flex-shrink-0 w-9 h-9 md:w-12 md:h-12 bg-[#122D00] rounded-full flex items-center justify-center hover:bg-[#122D00]/90 transition-colors"
            disabled={reviews.length <= 1}
          >
            <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-white" />
          </button>
        </div>

        {/* Dots */}
        <div className="flex flex-wrap items-center justify-center">
          <Dots count={reviews.length} current={currentReview} onPick={setCurrentReview} what="Review" on="w-2 bg-[#122D00]" />
          {reviews.length > 1 && <PauseButton playing={playing} toggle={toggle} what="the reviews" />}
        </div>
      </div>
    </div>
  );
};

export default ReviewSection;