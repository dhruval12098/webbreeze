import Image from 'next/image';
import { canResize } from '@/app/lib/image-sources';

// A picture, sent in the size the screen needs. Without width and height it fills its parent, which must be `relative`.
// `sizes` says how wide the picture is on screen. Pictures from other places are shown as they are.
export default function Photo({ src, alt = '', width, height, className = '', ...props }) {
  const box = width ? { width, height } : { fill: true, sizes: '100vw' };
  return <Image src={src} alt={alt} {...box} {...props} className={`object-cover ${className}`} unoptimized={!canResize(src)} />;
}
