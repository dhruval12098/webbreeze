// Where pictures may come from to be resized by the site. next.config.mjs and Photo.jsx both use this list.
const storage = process.env.NEXT_PUBLIC_SUPABASE_URL && new URL('/storage/v1/object/public/', process.env.NEXT_PUBLIC_SUPABASE_URL).href;

export const IMAGE_SOURCES = [storage, 'https://images.unsplash.com/'].filter(Boolean);

export const canResize = (src) => (src.startsWith('/') && !src.startsWith('//')) || IMAGE_SOURCES.some((source) => src.startsWith(source));
