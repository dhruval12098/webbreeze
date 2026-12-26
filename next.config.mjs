import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';
import { IMAGE_SOURCES } from './app/lib/image-sources.js';

// The live database. Not a secret: the address is part of the public website.
const LIVE_DATABASE_HOST = 'chqifmkaufgeqcicduuq.supabase.co';

// Stops `npm run dev` from using live data by accident. Does not affect builds or the live site.
function refuseLiveServices() {
  if (process.env.ALLOW_LIVE_DATABASE === 'true') return;

  if ((process.env.NEXT_PUBLIC_SUPABASE_URL || '').includes(LIVE_DATABASE_HOST)) {
    throw new Error(
      'Stopped: local development is pointing at the LIVE database. ' +
        'Add your test project keys to .env.development.local (see supabase/README.md).'
    );
  }

  const razorpayKeys = [process.env.RAZORPAY_KEY_ID, process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID];
  if (razorpayKeys.some((key) => key?.startsWith('rzp_live_'))) {
    throw new Error('Stopped: local development is using LIVE Razorpay keys. Use rzp_test_ keys.');
  }
}

// What a page may load and where it may send data. Add an address here before using a new outside service;
// the browser console names whatever was blocked.
const RAZORPAY = 'https://*.razorpay.com';
const contentPolicy = (dev) =>
  Object.entries({
    'default-src': "'self'",
    // Next.js puts small scripts inside the page, so 'unsafe-inline' is needed. Development also needs eval.
    'script-src': `'self' 'unsafe-inline' 'wasm-unsafe-eval' ${RAZORPAY}${dev ? " 'unsafe-eval'" : ''}`,
    'style-src': "'self' 'unsafe-inline'",
    'img-src': "'self' data: blob: https:",
    'font-src': "'self' data:",
    'connect-src': `'self' data: blob: ${RAZORPAY}${dev ? ' ws:' : ''}`,
    'worker-src': "'self' blob:",
    'frame-src': `${RAZORPAY} https://www.google.com`,
    'form-action': `'self' ${RAZORPAY}`,
    'frame-ancestors': "'none'",
    'base-uri': "'self'",
    'object-src': "'none'",
  })
    .map(([rule, value]) => `${rule} ${value}`)
    .join('; ');

const securityHeaders = (dev) => [
  { key: 'Content-Security-Policy', value: contentPolicy(dev) },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable react strict mode for improved error handling
  reactStrictMode: true,

  // Do not tell visitors which software the site runs on
  poweredByHeader: false,

  // The offline tests build into their own folder
  distDir: process.env.NEXT_DIST_DIR || '.next',

  // Pictures are resized for the visitor's screen. Uploaded files get a new name each time, so results can be kept for a month.
  images: {
    remotePatterns: IMAGE_SOURCES.map((source) => {
      const { protocol, hostname, port, pathname } = new URL(source); // not the URL itself: that would refuse addresses with a "?"
      return { protocol: protocol.slice(0, -1), hostname, port, pathname: `${pathname}**` };
    }),
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },

  // The offline tests run three servers on one build; pages renewed by one must not show up in another
  experimental: { isrFlushToDisk: !process.env.NEXT_DIST_DIR },
};

export default function config(phase) {
  if (phase === PHASE_DEVELOPMENT_SERVER) refuseLiveServices();
  return {
    ...nextConfig,
    headers: async () => [
      { source: '/(.*)', headers: securityHeaders(phase === PHASE_DEVELOPMENT_SERVER) },
      // Browsers keep the 3D files for a year without asking again. If one changes, give its folder a new number (app/components/canal/files.js).
      { source: '/3d/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ],
  };
}
