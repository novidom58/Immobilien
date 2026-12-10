import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SmoothScroll } from "@/lib/providers/smooth-scroll";
import { Loader } from "@/components/Loader";
import { ScrollProgress } from "@/components/ScrollProgress";
import { StickyContact } from "@/components/StickyContact";
import { CookieConsent } from "@/components/CookieConsent";
import { AuthLinkCatcher } from "@/components/AuthLinkCatcher";
import "./globals.css";
import { OFFICES } from "@/lib/offices";
import { SOCIAL_LINKS } from "@/lib/constants";

// Schriften liegen im Projekt (app/fonts), damit der Build nicht von
// Google Fonts abhängt (dort brach der Vercel-Build schon ab).
const inter = localFont({
  src: "./fonts/inter-latin-var.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const mono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jetbrains-mono-latin-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-mono-tech",
  display: "swap",
});

const siteUrl = "https://www.novidom-immo.ch";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  appleWebApp: { capable: true, title: "NoviDom", statusBarStyle: "default" },
  title: {
    default: "NoviDom Immobilien AG | Ihr Zuhause verdient den besten Preis",
    template: "%s | NoviDom Immobilien AG",
  },
  description:
    "NoviDom Immobilien AG verkauft Ihre Immobilie von der Nordwestschweiz bis zum Vierwaldstättersee transparent, schnell und persönlich, zu einer Provision ab 0.95 %. Jetzt kostenlose Bewertung sichern.",
  keywords: [
    "Immobilienmakler Nordwestschweiz",
    "Immobilienmakler Basel",
    "Immobilienmakler Zürich",
    "Immobilienmakler Zug",
    "Immobilienmakler Luzern",
    "Immobilie verkaufen Basel",
    "Immobilienbewertung Basel",
    "faire Maklerkommission",
    "NoviDom Immobilien AG",
  ],
  authors: [{ name: "NoviDom Immobilien AG" }],
  openGraph: {
    type: "website",
    locale: "de_CH",
    url: siteUrl,
    siteName: "NoviDom Immobilien AG",
    title: "NoviDom Immobilien AG | Ihr Zuhause verdient den besten Preis",
    description:
      "Immobilien verkaufen von der Nordwestschweiz bis zum Vierwaldstättersee: transparent, persönlich, zu einer Provision ab 0.95 %.",
  },
  twitter: {
    card: "summary_large_image",
    title: "NoviDom Immobilien AG | Ihr Zuhause verdient den besten Preis",
    description:
      "Immobilien verkaufen von der Nordwestschweiz bis zum Vierwaldstättersee: transparent, persönlich, zu einer Provision ab 0.95 %.",
  },
  robots: { index: true, follow: true },
  alternates: { canonical: siteUrl },
};

export const viewport: Viewport = {
  themeColor: "#faf9f6",
  colorScheme: "light",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: "NoviDom Immobilien AG",
  description:
    "Moderner Immobilienpartner für den Verkauf von der Nordwestschweiz bis zum Vierwaldstättersee mit einer Provision ab 0.95 %.",
  url: siteUrl,
  areaServed: [
    { "@type": "Place", name: "Nordwestschweiz" },
    { "@type": "Place", name: "Kanton Aargau" },
    { "@type": "Place", name: "Kanton Solothurn" },
    { "@type": "Place", name: "Kanton Zürich" },
    { "@type": "Place", name: "Kanton Zug" },
    { "@type": "Place", name: "Kanton Luzern" },
  ],
  priceRange: "ab 0.95 % Provision",
  email: "verkaufen@novidom-immo.ch",
  sameAs: SOCIAL_LINKS.map((s) => s.href),
  address: OFFICES.map((office) => ({
    "@type": "PostalAddress",
    streetAddress: office.street,
    postalCode: office.postalCode,
    addressLocality: office.city,
    addressCountry: "CH",
  })),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de-CH"
      className={`${inter.variable} ${mono.variable} h-full`}
    >
      <body className="min-h-full bg-ink text-ivory antialiased selection:bg-amber selection:text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SmoothScroll />
        <Loader />
        <ScrollProgress />
        {children}
        <StickyContact />
        <CookieConsent />
        <AuthLinkCatcher />
      </body>
    </html>
  );
}
