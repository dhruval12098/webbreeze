import Hero from "./components/home/Hero";
import ReviewSection from "./components/home/ReviewSection";
import OverviewSection from "./components/home/OverviewSection";
import NearbyPlace from "./components/home/NearbyPlace";
import CanalHero from "./components/canal/CanalHero";
import Enquiry from "./components/common/Enquiry";
import { BusinessData } from "@/components/common/StructuredData";
import { getHero, getNearbyPlaces, getReviews } from "@/server/site-content";
import { pageMeta } from "./lib/site";

export const revalidate = 300;

export const metadata = pageMeta({
  path: "/",
  fullTitle: "Breeze & Grains - Kerala Homestay",
  description: "Your peaceful Kerala retreat by the backwaters of Alappuzha",
});

export default async function Home() {
  const [hero, places, { reviews, average }] = await Promise.all([getHero(), getNearbyPlaces(), getReviews(20)]);

  return (
    <div className="page-flow">
      <BusinessData />
      <Hero
        title={hero?.title || "Breeze & Grains"}
        subtitle={hero?.subtitle || "Your peaceful Kerala retreat by the backwaters of Alappuzha"}
        images={hero?.image_urls?.length ? hero.image_urls : ["/image/image8.jpg"]}
        faces={reviews.slice(0, 3).map((review) => review.image_url)}
      />
      <OverviewSection />
      <ReviewSection reviews={reviews} average={average} />
      {places.length > 0 && <NearbyPlace places={places} />}
      <CanalHero />
      <Enquiry />
    </div>
  );
}
