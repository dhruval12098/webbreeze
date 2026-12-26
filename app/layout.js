import "./globals.css";
import SmoothScroll from "./components/SmoothScroll";
import ConditionalNavbar from "./components/common/ConditionalNavbar";
import ConditionalFooter from "./components/common/ConditionalFooter";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from './context/AuthContext';
import { SITE_NAME, SITE_URL } from './lib/site';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Breeze & Grains - Kerala Homestay",
    template: `%s | ${SITE_NAME}`
  },
  description: "Your peaceful Kerala retreat by the backwaters of Alappuzha",
  openGraph: {
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
  manifest: "/manifest.json",
  other: {
    "google-site-verification": "-FXNG3dM3tOez9IV10shtu59vZtng_EptxTUBcIqMOI"
  }
};

// Tells the browser before the styles arrive that there is no dark version
export const viewport = { colorScheme: "only light" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className="antialiased"
      >
        <AuthProvider>
          <SmoothScroll>
            <a href="#content" className="skip-link">Skip to the content</a>
            <ConditionalNavbar />
            <main id="content" tabIndex={-1}>{children}</main>
            <ConditionalFooter />
            <ToastContainer position="top-right" autoClose={5000} />
          </SmoothScroll>
        </AuthProvider>
      </body>
    </html>
  );
}