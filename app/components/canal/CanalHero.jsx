"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Photo from "@/components/common/Photo";
import { PauseButton } from "@/components/common/slideshow";
import { FOLDER, fetchAhead } from "./files";

// Checked facts: the boat's name, coir instead of nails and the 30 tons to Kochi are from Kerala Tourism and Wikipedia
// ("Kettuvallam"); rice below sea level is from the FAO ("Kuttanad Below Sea Level Farming System").
const STORY = [
  { words: ["Slow", "Water"], line: "Morning mist, coconut palms and nowhere to be. This is Alappuzha." },
  { words: ["No", "Nails"], line: "A traditional kettuvallam is tied together with coconut rope. Its name says so: kettu, tied. Vallam, boat." },
  { words: ["Rice", "Road"], line: "Before there were good roads, boats like this carried rice and spices from here to Kochi." },
  { words: ["Land", "Below"], line: "Around these waters, farmers grow rice below sea level. Nowhere else in India does." },
  { words: ["Come", "Home"], line: "Breeze & Grains, a peaceful homestay by the backwaters of Alappuzha.", book: true },
];

// Phones with little memory, very slow or metered connections, and people who ask for less motion get the still picture
function suitsThisDevice() {
  const { connection, deviceMemory, hardwareConcurrency } = navigator;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (connection?.saveData || /2g/.test(connection?.effectiveType || "")) return false;
  if (deviceMemory < 4 || hardwareConcurrency < 4) return false; // unknown in some browsers, and then not a reason to refuse
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(gl);
}

/** A houseboat travels through the backwaters. Scrolling changes the time of day and the words, which stand behind the boat. */
export default function CanalHero() {
  const section = useRef(null);
  const canvas = useRef(null);
  const words = useRef([]);
  const scene = useRef(null);
  const [stage, setStage] = useState(0);
  const [sailing, setSailing] = useState(true);
  const [show3D, setShow3D] = useState(false);
  const [ready, setReady] = useState(false);

  // The files are fetched quietly once the page itself is done, so they are usually there before the visitor is
  useEffect(() => {
    let timer;
    const start = () => { timer = setTimeout(() => suitsThisDevice() && fetchAhead(), 1500); };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => { clearTimeout(timer); window.removeEventListener("load", start); };
  }, []);

  // The graphics card needs a few seconds to get ready, so that starts with the visitor's first scroll
  useEffect(() => {
    const begin = () => suitsThisDevice() && setShow3D(true);
    if (window.scrollY > 0) begin();
    else window.addEventListener("scroll", begin, { once: true, passive: true });
    return () => window.removeEventListener("scroll", begin);
  }, []);

  // Which words belong to this place on the page, with or without the 3D scene
  useEffect(() => {
    const follow = () => {
      const { top, height } = section.current.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, -top / (height - window.innerHeight)));
      const number = Math.min(STORY.length - 1, Math.floor(t * STORY.length));
      setStage(number);
      scene.current?.progress(t, number);
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, [ready]);

  useEffect(() => {
    if (!show3D) return;
    let stopped = false;
    const surface = canvas.current;
    const fail = () => { setReady(false); scene.current?.run(false); };
    const seen = new IntersectionObserver(([entry]) => scene.current?.run(entry.isIntersecting));
    const size = new ResizeObserver(() => scene.current?.resize());
    import("./scene").then(({ createCanal }) => {
      if (stopped) return;
      scene.current = createCanal(surface, { titles: () => words.current, onReady: () => setReady(true), onError: fail });
      if (process.env.NODE_ENV === "development") window.canal = scene.current;
      seen.observe(surface);
      size.observe(surface);
    }).catch(fail);
    surface.addEventListener("webglcontextlost", fail);
    return () => {
      stopped = true;
      surface.removeEventListener("webglcontextlost", fail);
      seen.disconnect();
      size.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [show3D]);

  const toggle = () => { scene.current?.sail(!sailing); setSailing(!sailing); };

  return (
    <section ref={section} className="relative h-[600vh] w-full" aria-label="The backwaters of Alappuzha">
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#c9b8a6]">
        <div className="absolute inset-0">
          {["still", "still-tall"].map((name, tall) => (
            <Photo key={name} src={`${FOLDER}${name}.webp`} sizes="100vw" alt="A Kerala houseboat on a misty canal between coconut palms at sunrise" className={`${tall ? "landscape:hidden" : "portrait:hidden"} ${ready ? "invisible" : ""}`} />
          ))}
        </div>
        {show3D && <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} />}

        {/* Once the 3D scene shows, it draws the titles itself, behind the boat. Here they stay for screen readers. */}
        {STORY.map(({ words: [first, second], line, book }, i) => (
          <div key={first} className="pointer-events-none">
            <h2 className={`canal-title canal-change ${stage === i && !ready ? "" : "canal-away"}`}>
              <span ref={(el) => { (words.current[i] ??= [])[0] = el; }}>{first}</span>{" "}
              <span ref={(el) => { (words.current[i] ??= [])[1] = el; }}>{second}</span>
            </h2>
            <div className={`canal-line canal-change ${stage === i ? "" : "canal-away"}`}>
              <p>{line}</p>
              {book && stage === i && (
                <Link href="/room" className="pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm text-black transition hover:bg-gray-200">
                  Book Now <ArrowUpRight size={16} />
                </Link>
              )}
            </div>
          </div>
        ))}
        {ready && <PauseButton playing={sailing} toggle={toggle} what="the boat" className="absolute bottom-5 right-5" />}
      </div>
    </section>
  );
}
