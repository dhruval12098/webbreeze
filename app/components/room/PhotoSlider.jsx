"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Dialog from "@/components/common/Dialog";
import Photo from "@/components/common/Photo";
import styles from "./PhotoSlider.module.css";

// All pictures of the room, large, one at a time: swipe, use the arrows, or the arrow keys.
export default function PhotoSlider({ images, start, onClose }) {
  const strip = useRef(null);
  const [index, setIndex] = useState(start);

  const go = (to, behavior) => {
    const next = (to + images.length) % images.length;
    strip.current.scrollTo({ left: next * strip.current.clientWidth, behavior });
  };
  useEffect(() => {
    strip.current.scrollTo({ left: start * strip.current.clientWidth, behavior: "instant" });
  }, [start]);

  const onKeyDown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(index + step);
  };

  return (
    <Dialog label="Pictures of the room" onClose={onClose} onKeyDown={onKeyDown} className={styles.window}>
      <div ref={strip} className={styles.strip} onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {images.map((src, i) => (
          <div key={src} className={styles.slide}>
            <Photo src={src} alt={`Room at Breeze & Grains, picture ${i + 1}`} sizes="100vw" loading={Math.abs(i - index) < 2 ? "eager" : "lazy"} className="!object-contain" />
          </div>
        ))}
      </div>
      <p className={styles.count} role="status">{index + 1} / {images.length}</p>
      <button type="button" aria-label="Close the pictures" className={`${styles.button} ${styles.close}`} onClick={onClose}><X aria-hidden /></button>
      <button type="button" aria-label="Previous picture" className={`${styles.button} ${styles.previous}`} onClick={() => go(index - 1)}><ChevronLeft aria-hidden /></button>
      <button type="button" aria-label="Next picture" className={`${styles.button} ${styles.next}`} onClick={() => go(index + 1)}><ChevronRight aria-hidden /></button>
    </Dialog>
  );
}
