'use client';

import { useEffect, useState } from 'react';
import Photo from './Photo';

// Pictures on top of each other; the one at `index` is visible. The first loads right away.
// The others wait until the page has loaded, and are shown only once they have arrived.
export default function FadingPhotos({ images, index, sizes, alt, fade = 'duration-[1200ms]' }) {
  const [loadRest, setLoadRest] = useState(false);
  const [arrived, setArrived] = useState({});

  useEffect(() => {
    let timer;
    const later = () => { timer = setTimeout(() => setLoadRest(true), 500); };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', later);
    };
  }, []);

  const visible = arrived[index] ? index : 0;
  return images.map((src, i) => (i === 0 || loadRest) && (
    <Photo
      key={i}
      src={src}
      alt={i === visible ? alt : ''}
      sizes={sizes}
      {...(i === 0 ? { loading: 'eager', fetchPriority: 'high' } : {})}
      onLoad={() => setArrived((done) => ({ ...done, [i]: true }))}
      className={`transition-opacity ${fade} ${i === visible ? 'opacity-100' : 'opacity-0'}`}
    />
  ));
}
