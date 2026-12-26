// The facts about the business and the site address, in one place.
// Search engines read these, so everything here must be true and must match the Contact page.

// The live site answers at www; the address without www sends visitors here.
export const SITE_URL = 'https://www.breezeandgrains.com';
export const SITE_NAME = 'Breeze & Grains';

export const BUSINESS = {
  phone: '+91 99616 72656',
  email: 'breezegrains@gmail.com',
  street: 'Paruvaparamplil House, Post, Chennamkary',
  city: 'Alappuzha',
  state: 'Kerala',
  postcode: '688501',
  instagram: 'https://www.instagram.com/breezeandgrains/',
};

// Pages for search engines, in the order of the sitemap.
export const PUBLIC_PAGES = ['/', '/room', '/gallery', '/about', '/reviews', '/contact', '/terms', '/privacy', '/cancellation'];

// Title, description and address of a public page. The title gets "| Breeze & Grains" added by app/layout.js.
export function pageMeta({ path, title, fullTitle, description, image = '/image/image8.jpg' }) {
  const shown = fullTitle || `${title} | ${SITE_NAME}`;
  return {
    title: { absolute: shown },
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_IN', title: shown, description, url: path, images: [image] },
    twitter: { card: 'summary_large_image', title: shown, description, images: [image] },
  };
}

// Pages that belong to one person (login, booking, profile) stay out of search results.
export const privatePage = (title) => ({ title, robots: { index: false, follow: false } });
