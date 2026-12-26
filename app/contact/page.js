import Enquiry from "../components/common/Enquiry";
import Photo from "@/components/common/Photo";
import { Breadcrumb, BusinessData } from "@/components/common/StructuredData";
import { BUSINESS, pageMeta } from "../lib/site";

export const metadata = pageMeta({
  path: "/contact",
  title: "Contact",
  description: "Get in touch with Breeze & Grains homestay in Alappuzha, Kerala. Reach us by phone, email or visit our peaceful backwater location.",
});

export default function Page() {
  return (
    <>
      <Breadcrumb name="Contact" path="/contact" />
      <BusinessData />
      {/* FIRST SECTION — Image + Bottom-left Gradient */}
      <div className="w-full min-h-[400px] md:min-h-screen relative overflow-hidden rounded-b-3xl">

        {/* Background Image */}
        <Photo src="/image/image5.jpg" sizes="100vw" loading="eager" fetchPriority="high" />

        {/* Gradient (bottom-left dark) */}
        <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-black/40 to-transparent"></div>

        {/* TEXT BOTTOM LEFT */}
        <div className="absolute bottom-12 left-10 md:left-16 text-white">
          <h1
            className="text-3xl md:text-4xl lg:text-5xl italic mb-3"
            style={{ fontFamily: "Playfair Display", fontStyle: "italic" }}
          >
            Contact
          </h1>

          <p
            className="text-sm md:text-base leading-relaxed max-w-md opacity-90"
            style={{ fontFamily: "Plus Jakarta Sans" }}
          >
            Have a question, want to check availability, or <br />
            need help planning your stay?
            <br />
            Reach out anytime — we&apos;re happy to assist.
          </p>
        </div>
      </div>

      {/* SECOND SECTION */}
      <div className="w-full bg-white py-16 px-6 md:px-12 lg:px-24 my-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          
          {/* PHONE */}
          <div>
            <h2
              className="text-xl md:text-2xl font-bold mb-3"
              style={{ fontFamily: "Plus Jakarta Sans", color: "#594B00" }}
            >
              Phone
            </h2>
            <p
              className="text-gray-800"
              style={{ fontFamily: "Plus Jakarta Sans", color: "#594B00" }}
            >
              {BUSINESS.phone} <br />
              Available 8 AM – 10 PM IST
            </p>
          </div>

          {/* EMAIL */}
          <div>
            <h2
              className="text-xl md:text-2xl font-bold mb-3"
              style={{ fontFamily: "Plus Jakarta Sans", color: "#594B00" }}
            >
              Email
            </h2>
            <p
              className="text-gray-800"
              style={{ fontFamily: "Plus Jakarta Sans", color: "#594B00" }}
            >
              {BUSINESS.email} <br />
              We reply within a few hours
            </p>
          </div>

          {/* LOCATION */}
          <div>
            <h2
              className="text-xl md:text-2xl font-bold mb-3"
              style={{ fontFamily: "Plus Jakarta Sans", color: "#594B00" }}
            >
              Location
            </h2>
            <p
              className="text-gray-800 leading-relaxed"
              style={{ fontFamily: "Plus Jakarta Sans", color: "#594B00" }}
            >
              Breeze & Grains <br />
              Alappuzha, Kerala, India <br />
              Peaceful backwater-side <br />
              homestay.
            </p>
          </div>

        </div>
      </div>

      {/* ENQUIRY SECTION */}
      <Enquiry />
    </>
  );
}
