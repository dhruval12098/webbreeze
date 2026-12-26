import { BUSINESS, SITE_NAME, SITE_URL } from '@/app/lib/site';

// Facts for search engines (schema.org). "<" is replaced so that text from the database cannot end the script.
export default function StructuredData({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

// The homestay itself. No star rating: Google does not accept ratings a business gives itself on its own site.
export const BusinessData = () => (
  <StructuredData
    data={{
      '@context': 'https://schema.org',
      '@type': 'LodgingBusiness',
      '@id': `${SITE_URL}/#business`,
      name: SITE_NAME,
      description: 'A peaceful homestay by the backwaters of Alappuzha, Kerala',
      url: SITE_URL,
      telephone: BUSINESS.phone,
      email: BUSINESS.email,
      logo: `${SITE_URL}/logo.svg`,
      image: [`${SITE_URL}/image/image8.jpg`, `${SITE_URL}/image/image1.jpg`],
      address: { '@type': 'PostalAddress', streetAddress: BUSINESS.street, addressLocality: BUSINESS.city, addressRegion: BUSINESS.state, postalCode: BUSINESS.postcode, addressCountry: 'IN' },
      sameAs: [BUSINESS.instagram],
    }}
  />
);

// Where a page sits: Home > this page
export const Breadcrumb = ({ name, path }) => (
  <StructuredData
    data={{
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name, item: SITE_URL + path },
      ],
    }}
  />
);
