"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import FadingPhotos from "@/components/common/FadingPhotos";
import Photo from "@/components/common/Photo";
import { PauseButton, useSlideshow } from "@/components/common/slideshow";

const Hero = ({ title, subtitle, images, faces }) => {
  const { index, playing, toggle } = useSlideshow(images.length, 3500);

  return (
    <section className="w-[98%] mx-auto rounded-3xl h-screen flex relative overflow-hidden mt-6">
      {/* BACKGROUND SLIDER */}
      <div className="absolute inset-0">
        <FadingPhotos images={images} index={index} sizes="98vw" alt="Breeze & Grains Homestay in Kerala backwaters" />
      </div>

      {/* DARK FADE AT BOTTOM-LEFT ONLY */}
      <div className="absolute inset-0 bg-gradient-to-tr from-black/95 via-black/70 to-transparent pointer-events-none"></div>

      {/* LEFT TEXT */}
      <div className="absolute bottom-12 left-10 text-white max-w-[60%] md:max-w-[40%]">
        <p className="text-sm opacity-90 font-sans">Welcome To</p>

        <h1
          className="text-4xl md:text-5xl italic mt-1"
          style={{ fontFamily: "Playfair Display" }}
        >
          {title}
        </h1>

        <p className="text-sm font-sans mt-2 opacity-80">
          {subtitle}
        </p>

        {/* BUTTONS */}
        <div className="flex gap-4 mt-6 flex-wrap">
          <Link href="/room" className="px-6 py-2.5 rounded-full bg-white text-black flex items-center gap-2 text-sm hover:bg-gray-200 transition">
            Book Now <ArrowUpRight size={16} />
          </Link>

          <Link href="/reviews" className="px-5 py-2.5 bg-white/20 backdrop-blur-md border border-gray-300 rounded-full text-sm flex items-center gap-2">
            {faces.length > 0 && (
              <span className="flex -space-x-2">
                {faces.map((src, i) => (
                  <Photo key={i} src={src} width={24} height={24} className="w-6 h-6 rounded-full border border-white" />
                ))}
              </span>
            )}
            Reviews
          </Link>
        </div>
      </div>

      {images.length > 1 && <PauseButton playing={playing} toggle={toggle} what="the pictures" className="absolute top-5 right-5" />}

      {/* PREVIEW SLIDE INDICATORS */}
      <div className="hidden lg:flex absolute bottom-12 right-10 gap-3 items-center">
        {images.map((url, i) => (
          <Photo
            key={i}
            src={url}
            width={96}
            height={64}
            className={`rounded-md border transition-all duration-300 w-24 h-16 ${
              index === i ? "scale-110 border-white shadow-lg" : "opacity-60"
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;
