import type { Metadata } from "next";
import { Jost } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { OrganizationSchema } from "@/lib/seo/schema";

// Fuente para títulos: Lumiflora (identidad de marca, solo peso regular)
const lumiflora = localFont({
  src: "./fonts/Lumiflora.otf",
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

// Fuente para cuerpo de texto. Reemplazo de Glacial Indifference (la tipografía de marca)
// hasta tener el archivo con licencia web: al tenerlo, solo cambia este bloque.
const bodyFont = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3002'),
  title: {
    default: "comoelmusguito - Terrarios Artesanales y Cursos Online",
    template: "%s | comoelmusguito",
  },
  description:
    "Descubre terrarios artesanales únicos y aprende a crear ecosistemas autosustentables con el Musguito. Cursos online, talleres presenciales y terrarios hechos a mano en Chile.",
  keywords: [
    "terrarios Chile",
    "terrarios artesanales",
    "curso terrarios online",
    "taller terrarios Santiago",
    "ecosistemas en frasco",
    "musgo terrarios",
    "comoelmusguito",
    "Tomás Barrera",
  ],
  authors: [{ name: "Tomás Barrera (comoelmusguito)" }],
  creator: "Tomás Barrera",
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: "https://comoelmusguito.cl",
    siteName: "comoelmusguito",
    title: "comoelmusguito - Crea Vida en Cualquier Lugar",
    description:
      "Terrarios artesanales únicos y cursos para aprender a crear ecosistemas autosustentables.",
    images: [
      {
        url: "/og/home.jpg",
        width: 1200,
        height: 630,
        alt: "Terrarios artesanales comoelmusguito",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "comoelmusguito - Terrarios Artesanales",
    description: "Crea vida en cualquier lugar. Terrarios únicos y cursos online.",
    images: ["/og/home.jpg"],
    creator: "@comoelmusguito",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#233529", // --bosque
};

import { Header, Footer } from "@/components/shared";
import { PrefetchLinks } from "@/components/shared/PrefetchLinks";
import { AddToCartModal } from "@/components/cart/AddToCartModal";
import { SessionProvider } from "@/components/auth/SessionProvider";
import { LazyRecaptchaProvider } from "@/components/auth/LazyRecaptchaProvider";
import { Analytics } from "@vercel/analytics/next";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { CookieBanner } from "@/components/analytics/CookieBanner";
import { UtmCapture } from "@/components/analytics/UtmCapture";
import { SpeedInsights } from "@vercel/speed-insights/next";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${lumiflora.variable} ${bodyFont.variable}`}>
      <head>
        {/* Preconnect a CDNs críticos para mejorar FCP */}
        <link rel="preconnect" href="https://cdn.sanity.io" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
        
        {/* Preload imagen hero crítica para mejorar LCP */}
        <link
          rel="preload"
          href="/images/hero/hero-musguito.jpg"
          as="image"
          type="image/jpeg"
        />
        
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <OrganizationSchema />
      </head>
      <body className="antialiased">
        <LazyRecaptchaProvider>
          <SessionProvider>
            <PrefetchLinks />
            <Header />
            <main className="min-h-screen">
              {children}
            </main>
            <Footer />
            
            {/* Modal global del carrito */}
            <AddToCartModal />
          </SessionProvider>
        </LazyRecaptchaProvider>
        {/* Analytics y Speed Insights al final para no bloquear render */}
        <Analytics />
        <SpeedInsights />
        <MetaPixel pixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID} />
        <CookieBanner enabled={Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID)} />
        <UtmCapture />
      </body>
    </html>
  );
}
