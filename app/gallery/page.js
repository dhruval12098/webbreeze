import GalleryView from "../components/gallery/GalleryView";
import { Breadcrumb } from "@/components/common/StructuredData";
import { getGallery } from "@/server/site-content";
import { pageMeta } from "../lib/site";

export const revalidate = 300;

export const metadata = pageMeta({
  path: "/gallery",
  title: "Gallery",
  description: "View photos of Breeze & Grains homestay in Alappuzha, Kerala. See our rooms, amenities, and beautiful backwater surroundings.",
});

export default async function Page() {
  return (
    <>
      <Breadcrumb name="Gallery" path="/gallery" />
      <GalleryView gallery={await getGallery()} />
    </>
  );
}
