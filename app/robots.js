import { SITE_URL } from './lib/site';

// Login, booking and similar pages are not listed here: search engines must be able to open them to see "noindex".
export default function robots() {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE_URL}/sitemap.xml` };
}
