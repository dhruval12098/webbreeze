"use client";

import { Component, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Photo from "@/components/common/Photo";

// The 3D code and model are large, so they are fetched only when the visitor gets near this section
const BoatScene = dynamic(() => import("./BoatScene"), { ssr: false });

const textStages = [
  {
    title: "Breeze & Grains Homestay",
    subtitle:
      "Experience the perfect blend of comfort and nature in our serene lakeside retreat.",
  },
  {
    title: "Where Nature Meets Comfort",
    subtitle:
      "Relax in our peaceful homestay surrounded by gentle breezes and tranquil waters.",
  },
  {
    title: "Your Lakeside Sanctuary",
    subtitle:
      "A perfect getaway where you can unwind and connect with nature's rhythm.",
  },
  {
    title: "Gentle Breezes & Grains",
    subtitle: "Enjoy the calming atmosphere and authentic homestay experience by the water.",
  },
  {
    title: "Authentic Homestay Experience",
    subtitle: "Warm hospitality and cozy accommodations in a beautiful natural setting.",
  },
  {
    title: "Create Memories",
    subtitle: "Book your stay at our charming homestay for an unforgettable lakeside experience.",
  },
  {
    title: "Book Your Stay",
    subtitle:
      "Reserve your peaceful retreat at Breeze & Grains Homestay today.",
      
  },
];

// Phones with little memory, slow or metered connections, and people who ask for less motion get the still picture
function suitsThisDevice() {
  const { connection, deviceMemory, hardwareConcurrency } = navigator;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (connection?.saveData || /2g|3g/.test(connection?.effectiveType || "")) return false;
  if (deviceMemory < 4 || hardwareConcurrency < 4) return false; // unknown in some browsers, and then not a reason to refuse
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(gl);
}

// If the 3D scene fails (lost connection, graphics driver), the still picture behind it is shown
class StillOnError extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function BoatHero() {
  const [stage, setStage] = useState(0);
  const [near, setNear] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const [ready, setReady] = useState(false);
  const sceneReady = useCallback(() => setReady(true), []);
  const containerRef = useRef();
  const progress = useRef(0);

  /* ---- SCROLL ---- */
  useEffect(() => {
    const handleScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const distance = el.offsetHeight - window.innerHeight;
      progress.current = Math.max(0, Math.min(1, -el.getBoundingClientRect().top / distance));
      setStage(Math.min(Math.floor(progress.current * textStages.length), textStages.length - 1));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ---- LOAD ONE SCREEN BEFORE IT IS NEEDED ---- */
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (entry.isIntersecting && suitsThisDevice()) setShow3D(true);
      },
      { rootMargin: "100% 0px" }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const content = textStages[stage];

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: "700vh" }}
    >
      <div className="sticky top-0 w-full h-screen overflow-hidden">
        <Photo src="/3d/boat-still.webp" sizes="100vw" alt="A wooden houseboat on calm water" className={ready ? "invisible" : ""} />
        {show3D && (
          <div className="absolute inset-0">
            <StillOnError onError={() => setReady(false)}>
              <BoatScene progress={progress} running={near} onReady={sceneReady} />
            </StillOnError>
          </div>
        )}

        {/* TEXT */}
        <div className="absolute bottom-0 left-0 z-10 pb-20 pl-12 max-w-xl pointer-events-none">
          <div className="backdrop-blur-md bg-white/30 border border-white/20 rounded-xl p-6 w-96 h-48 flex flex-col justify-center">
            {/* The key starts the entrance again for each new text */}
            <div key={stage}>
              <div className="overflow-hidden">
                <h2
                  className="rise-in text-2xl md:text-3xl lg:text-4xl italic tracking-wide drop-shadow-lg mb-3"
                  style={{
                    fontFamily: "Playfair Display",
                    fontStyle: "italic",
                    color: "#062805",
                  }}
                >
                  {content.title}
                </h2>
              </div>
              <div className="overflow-hidden">
                <p
                  className="rise-in text-sm max-w-md drop-shadow-md leading-relaxed"
                  style={{
                    fontFamily: "Plus Jakarta Sans",
                    color: "#062805",
                    animationDelay: "0.4s",
                  }}
                >
                  {content.subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
