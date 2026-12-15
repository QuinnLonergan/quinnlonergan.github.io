import type { Metadata, Viewport } from "next";
import { Archivo, DM_Mono, Instrument_Serif } from "next/font/google";
import { PROFILE } from "@/content/experience";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "600", "700", "800"],
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400"],
  style: ["italic"],
  display: "swap",
});

const SITE_URL = "https://quinnlonergan.github.io";
const DESCRIPTION = `${PROFILE.name} — ${PROFILE.role}. ${PROFILE.tagline} ${PROFILE.signoff}`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d0b09",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${PROFILE.name} — ${PROFILE.role}`,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: PROFILE.name,
    description: DESCRIPTION,
    siteName: PROFILE.name,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: `${PROFILE.name} — a CRT TV in a dark room` }],
  },
  twitter: {
    card: "summary_large_image",
    title: PROFILE.name,
    description: DESCRIPTION,
    images: ["/og.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PROFILE.name,
  jobTitle: PROFILE.role,
  url: SITE_URL,
  email: `mailto:${PROFILE.email}`,
  alumniOf: ["Denison University", "Flatiron School"],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${dmMono.variable} ${instrumentSerif.variable}`}
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
