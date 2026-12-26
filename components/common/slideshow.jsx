'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pause, Play } from 'lucide-react';

const QUERY = '(prefers-reduced-motion: reduce)';
const watch = (changed) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

// True when the visitor has asked their device for less movement
export const useReducedMotion = () => useSyncExternalStore(watch, () => window.matchMedia(QUERY).matches, () => false);

// Shows the next item every `ms`. It starts paused for people who asked for less movement.
// While `held` it waits, for example because the visitor is reading.
export function useSlideshow(count, ms, held = false) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const playing = count > 1 && (choice ?? !reduced);

  useEffect(() => {
    if (!playing || held) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), ms);
    return () => clearTimeout(timer);
  }, [playing, held, index, count, ms]);

  return { index, setIndex, playing, toggle: () => setChoice(!playing), reduced };
}

export function PauseButton({ playing, toggle, what, className = '' }) {
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${playing ? 'Pause' : 'Play'} ${what}`}
      className={`w-8 h-8 rounded-full flex items-center justify-center bg-black/50 text-white hover:bg-black/70 transition-colors ${className}`}
    >
      <Icon size={14} aria-hidden />
    </button>
  );
}

// The dots under a slider. Each has room around it, so a finger can hit it.
export function Dots({ count, current, onPick, what, on, off = 'w-2 bg-gray-300' }) {
  return Array.from({ length: count }, (_, i) => (
    <button key={i} type="button" onClick={() => onPick(i)} aria-label={`${what} ${i + 1} of ${count}`} aria-current={i === current || undefined} className="h-6 min-w-6 flex items-center justify-center">
      <span className={`h-2 rounded-full transition-all duration-300 ${i === current ? on : off}`} />
    </button>
  ));
}
