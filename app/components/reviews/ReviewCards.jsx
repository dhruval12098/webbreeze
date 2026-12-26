"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import Dialog from "@/components/common/Dialog";
import Photo from "@/components/common/Photo";
import { PauseButton, useSlideshow } from "@/components/common/slideshow";

const LONGEST = 170; // letters shown on a card; the rest opens in a window
const FIRST = 9; // cards on the reviews page before "Show more"

// A text that is only a little too long stays whole
const shorten = (text) => (text.length <= LONGEST + 40 ? text : `${text.slice(0, LONGEST).replace(/[\s.,;:!?]*\s\S*$/, "")}…`);

const LOOKS = [
  { card: "bg-[#0C550B] text-white", quote: "text-[#FFF9D9]/30", soft: "text-white/85", line: "border-white/20" },
  { card: "bg-[#FFF9D9] text-[#173A00]", quote: "text-[#594B00]/25", soft: "text-[#173A00]/85", line: "border-[#594B00]/20" },
];

const Guest = ({ review, soft }) => (
  <div className="flex items-center gap-3">
    <Photo src={review.image_url} width={44} height={44} className="w-11 h-11 rounded-full bg-neutral-300 shrink-0" />
    <div className="min-w-0">
      <p className="text-sm font-semibold truncate">{review.reviewer_name || "Guest"}</p>
      {review.designation && <p className={`text-xs truncate ${soft}`}>{review.designation}</p>}
    </div>
  </div>
);

const Stars = ({ rating }) => (
  <div className="flex gap-1" role="img" aria-label={`${rating || 0} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={`w-4 h-4 ${n <= rating ? "fill-[#FFD21F] text-[#B88A00]" : "fill-transparent text-current opacity-40"}`} />)}
  </div>
);

const ReviewCard = ({ review, look, onOpen }) => {
  const { card, quote, soft, line } = LOOKS[look % 2];
  const text = review.review_text || "";
  const short = shorten(text);

  return (
    <article className={`relative h-full rounded-3xl p-5 md:p-7 flex flex-col overflow-hidden ${card}`}>
      <span aria-hidden className={`absolute right-5 top-1 font-serif text-[7rem] leading-none select-none ${quote}`}>”</span>
      <Stars rating={review.rating} />
      <p className="mt-4 text-[0.95rem] md:text-base leading-relaxed break-words">{short}</p>
      {short !== text && (
        <button type="button" onClick={() => onOpen(review)} aria-label={`Read the whole review by ${review.reviewer_name || "a guest"}`} className="self-start py-1.5 text-sm font-semibold underline underline-offset-4 cursor-pointer">
          Read more
        </button>
      )}
      <div className={`mt-auto pt-5`}>
        <div className={`border-t pt-4 ${line}`}>
          <Guest review={review} soft={soft} />
        </div>
      </div>
    </article>
  );
};

const WholeReview = ({ review, onClose }) => (
  <Dialog label={`Review by ${review.reviewer_name || "a guest"}`} onClose={onClose} className="w-[92vw] max-w-xl">
    <div className="relative rounded-3xl bg-[#FFF9D9] text-[#173A00] p-6 md:p-8 max-h-[80vh] overflow-y-auto">
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 w-9 h-9 rounded-full bg-[#594B00] text-white flex items-center justify-center cursor-pointer">
        <X size={18} aria-hidden />
      </button>
      <Stars rating={review.rating} />
      <p className="mt-5 mb-6 leading-relaxed whitespace-pre-line break-words">{review.review_text}</p>
      <Guest review={review} soft="text-[#173A00]/85" />
    </div>
  </Dialog>
);

const Arrow = ({ label, onClick, children }) => (
  <button type="button" aria-label={label} onClick={onClick} className="w-11 h-11 rounded-full bg-[#122D00] text-white flex items-center justify-center hover:bg-[#594B00] transition-colors cursor-pointer">
    {children}
  </button>
);

// One card at a time. The next one slides in and pushes the old one out; see `.deck` in globals.css.
export function ReviewDeck({ reviews }) {
  const [open, setOpen] = useState(null);
  const [held, setHeld] = useState(false); // while the pointer or the keyboard is on the cards
  const { index, setIndex, playing, toggle } = useSlideshow(reviews.length, 5000, open !== null || held);
  const [back, setBack] = useState(false);
  const startX = useRef(null);
  const count = reviews.length;

  const go = (by) => {
    setBack(by < 0);
    setIndex((i) => (i + by + count) % count);
  };

  // How many cards to the right (+) or left (-) of the one in front
  const placeOf = (i) => {
    const place = (i - index + count) % count;
    return place > (count - (back ? 0 : 1)) / 2 ? place - count : place;
  };

  return (
    <div>
      <div
        className="deck"
        data-back={back || undefined}
        role="group"
        aria-roledescription="carousel"
        aria-label="Guest reviews"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - startX.current;
          if (count > 1 && Math.abs(moved) > 45) go(moved < 0 ? 1 : -1);
        }}
      >
        {reviews.map((review, i) => {
          const place = placeOf(i);
          return (
            <div key={review.id} className="deck-card" data-place={Math.max(-2, Math.min(2, place))} inert={place !== 0}>
              <ReviewCard review={review} look={i} onOpen={setOpen} />
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6">
          <Arrow label="Previous review" onClick={() => go(-1)}><ChevronLeft aria-hidden /></Arrow>
          <p className="text-sm tabular-nums min-w-14 text-center text-[#594B00]"><span className="sr-only">Review </span>{index + 1} / {count}</p>
          <Arrow label="Next review" onClick={() => go(1)}><ChevronRight aria-hidden /></Arrow>
          <PauseButton playing={playing} toggle={toggle} what="the reviews" />
        </div>
      )}
      {open && <WholeReview review={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

// All reviews: the cards above on phones, a grid on wider screens
export function ReviewGrid({ reviews }) {
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  if (reviews.length === 0) return <p>No reviews yet. Be the first to write one.</p>;

  return (
    <>
      <div className="md:hidden"><ReviewDeck reviews={reviews} /></div>
      <div className="hidden md:block">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
          {(all ? reviews : reviews.slice(0, FIRST)).map((review, i) => <ReviewCard key={review.id} review={review} look={i} onOpen={setOpen} />)}
        </div>
        {!all && reviews.length > FIRST && (
          <div className="text-center mt-8">
            <button type="button" onClick={() => setAll(true)} className="px-6 py-2.5 rounded-full bg-[#594B00] text-white text-sm cursor-pointer">Show all {reviews.length} reviews</button>
          </div>
        )}
      </div>
      {open && <WholeReview review={open} onClose={() => setOpen(null)} />}
    </>
  );
}
