import MapCard from "@/components/common/MapCard";
import Photo from "@/components/common/Photo";
import { Breadcrumb, BusinessData } from "@/components/common/StructuredData";
import { getAboutText, getHosts, getOurStory } from "@/server/site-content";
import { pageMeta } from "../lib/site";

export const revalidate = 300;

export const metadata = pageMeta({
  path: "/about",
  title: "About",
  description: "Learn about Breeze & Grains, a peaceful homestay tucked along the calm backwaters of Kerala. Discover our story and meet your hosts.",
});

export default async function Page() {
  const [aboutText, story, hosts] = await Promise.all([getAboutText(), getOurStory(), getHosts()]);

  return (
    <div>
      <Breadcrumb name="About" path="/about" />
      <BusinessData />

      {/* ========================= ABOUT SECTION ========================= */}
      <section className="w-full min-h-screen flex flex-col justify-center px-4 sm:pl-24 py-12">
        <div>
          <h1 
            className="text-5xl sm:text-[70px] leading-none font-jakarta font-medium"
            style={{ color: "#173A00" }}
          >
            About
          </h1>

          <h2 
            className="text-6xl sm:text-[115px] leading-tight font-serif italic font-normal"
            style={{ color: "#173A00" }}
          >
            {aboutText?.heading || "Breeze & Grains"}
          </h2>

          <p 
            className="mt-4 sm:mt-6 max-w-[620px] text-base sm:text-[18px] font-jakarta leading-relaxed"
            style={{ color: "#173A00" }}
          >
            {aboutText?.subheading ||
              "A peaceful homestay tucked along the calm backwaters of Kerala. At Breeze & Grains, we believe a stay should feel like a slow breath — warm, natural, and unhurried."}
          </p>
        </div>
      </section>

      {/* ========================= OUR STORY SECTION ========================= */}
      <section className="w-[98%] mx-auto min-h-[500px] md:h-screen rounded-3xl relative mt-12 sm:mt-16 overflow-hidden">
        {/* Background Image - matching enquiry image style */}
        <Photo src={story?.image_url || "/image/image5.jpg"} sizes="98vw" />

        {/* Gradient overlay - dark bottom-left */}
        <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-black/40 to-transparent"></div>

        <div className="absolute bottom-6 sm:bottom-10 left-6 sm:left-10">
          <h3 
            className="text-2xl sm:text-[32px] font-serif italic font-normal"
            style={{ color: "#FFFBE6" }}
          >
            {story?.title || "Our Story"}
          </h3>

          <p 
            className="mt-3 sm:mt-4 max-w-[900px] text-sm sm:text-[16px] font-jakarta leading-relaxed"
            style={{ color: "#FFFBE6" }}
          >
            {story?.description || 
              "Breeze & Grains began as a small family home surrounded by coconut trees, rice fields, and quiet mornings filled with birdsong. What started as a place for our friends and family to unwind slowly grew into a homestay where travelers from all over India come to reconnect with nature."}
          </p>
        </div>
      </section>

      {/* ========================= MEET YOUR HOSTS SECTION ========================= */}
      <section className="w-[98%] mx-auto min-h-screen mt-12 sm:mt-20 flex flex-col sm:flex-row items-center justify-between py-8">
        
        {/* LEFT TEXT */}
        <div className="w-full sm:w-1/2 pl-0 sm:pl-10 mb-8 sm:mb-0">
          <h3 
            className="text-2xl sm:text-[32px] font-serif italic font-normal"
            style={{ color: "#173A00" }}
          >
            {hosts?.title || "Meet Your Hosts"}
          </h3>

          <p 
            className="mt-3 sm:mt-4 max-w-[420px] text-sm sm:text-[16px] font-jakarta leading-relaxed"
            style={{ color: "#173A00" }}
          >
            {hosts?.description || 
              "We are a small family from Alappuzha who has lived here for generations. Hosting guests is not a business for us — it's sharing a piece of our home and our culture with you."}
          </p>
        </div>

        {/* RIGHT IMAGE BOX - square with darker green styling */}
        <div className="w-full sm:w-1/2 flex justify-center">
          <div 
            className="w-[80%] sm:w-[75%] rounded-3xl border-2 flex items-center justify-center"
            style={{ 
              borderColor: "#173A00",
              aspectRatio: "1/1" // Makes it square
            }}
          >
            <div className="w-full h-full rounded-3xl relative overflow-hidden" style={{ backgroundColor: "#173A00" }}>
              <Photo src={hosts?.image_url || "/image/image8.jpg"} sizes="(min-width: 640px) 37vw, 80vw" alt="Your hosts" />
            </div>
          </div>
        </div>

      </section>

      {/* ========================= LOCATION SECTION ========================= */}
      <section className="w-[98%] mx-auto h-[400px] sm:h-[500px] mt-12 sm:mt-20 rounded-3xl overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.15)] relative">
        {/* Map container with professional styling */}
        <div className="absolute inset-0 bg-[#173A00] rounded-3xl overflow-hidden">
          <MapCard />
        </div>
        {/* Subtle border effect */}
        <div className="absolute inset-0 rounded-3xl border border-white/20 pointer-events-none"></div>
      </section>

      {/* Spacer after map section */}
      <div className="h-20"></div>

    </div>
  );
}
