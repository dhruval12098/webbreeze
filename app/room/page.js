import RoomView from "../components/room/RoomView";
import Description from "../components/room/Description";
import ReviewSection from "../components/home/ReviewSection";
import { Breadcrumb } from "@/components/common/StructuredData";
import { getAmenities, getDescription, getReviews, getRoom } from "@/server/site-content";
import { pageMeta } from "../lib/site";

export const revalidate = 300;

export const metadata = pageMeta({
  path: "/room",
  title: "Our Room: Photos, Price and Free Dates",
  description: "Book our room at Breeze & Grains, a peaceful Kerala retreat by the backwaters of Alappuzha. See photos, amenities, price and free dates.",
});

export default async function Page() {
  const [room, amenities, description, { reviews, average }] = await Promise.all([getRoom(), getAmenities(), getDescription(), getReviews(20)]);

  return (
    <div className="page-flow">
      <Breadcrumb name="Room" path="/room" />
      <RoomView room={room} amenities={amenities} />
      <Description {...description} />
      <ReviewSection reviews={reviews} average={average} />
    </div>
  );
}
