import Link from "next/link";
import { Star } from "lucide-react";
import { ReviewDeck } from "../reviews/ReviewCards";

const ReviewSection = ({ reviews, average }) => {
  if (reviews.length === 0) return null;

  return (
    <section className="section overflow-hidden">
      <div className="section-head">
        <h2 className="section-title">Our Reviews</h2>
        <div className="flex items-center gap-3 text-sm text-[#594B00]">
          <p className="flex items-center gap-1.5 font-semibold">
            <Star aria-hidden className="w-4 h-4 fill-[#FFD21F] text-[#B88A00]" />
            {average}<span className="sr-only"> out of 5 stars on average</span>
          </p>
          <Link href="/reviews" className="px-5 py-2.5 rounded-full bg-[#594B00] text-white hover:bg-[#122D00] transition-colors">View all</Link>
        </div>
      </div>
      <ReviewDeck reviews={reviews} />
    </section>
  );
};

export default ReviewSection;
