import './globals.css';
import Script from 'next/script';
import { Cormorant_Garamond } from 'next/font/google';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from '@/components/providers/auth-provider';
import { DeviceProvider } from '@/components/providers/device-provider';
import { SmoothScrollProvider } from '@/components/providers/smooth-scroll-provider';
import { SITE_MEDIA } from '@/lib/data/media';

const brandFont = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-brand',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://deoexoticperfumes.vercel.app';
const gaId = process.env.NEXT_PUBLIC_GA_ID || 'G-DEOEXOTIC01';

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Deo Exotic Perfumers — Handcrafted Luxury Fragrances',
    template: '%s | Deo Exotic Perfumers',
  },
  description: 'Discover handcrafted attars, exotic perfumes, natural dhoop cones, and artisan gift sets from Deo Exotic Perfumers. Centuries of Indian distillation heritage in every drop.',
  keywords: [
    'attar',
    'pure ittar',
    'exotic perfume',
    'oud fragrance',
    'bakhoor',
    'dhoop cones',
    'luxury perfume India',
    'Kannauj attar',
    'alcohol-free perfume',
    'sandalwood attar'
  ],
  authors: [{ name: 'Deo Exotic Atelier' }],
  creator: 'Deo Exotic Perfumes',
  publisher: 'Deo Exotic Perfumes',
  icons: {
    icon: [
      { url: '/favicon.ico?v=2', sizes: 'any' },
      { url: '/favicon-16x16.png?v=2', type: 'image/png', sizes: '16x16' },
      { url: '/favicon-32x32.png?v=2', type: 'image/png', sizes: '32x32' },
      { url: '/icon.png?v=2', type: 'image/png', sizes: '64x64' },
      { url: '/icon-192.png?v=2', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png?v=2', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: ['/favicon.ico?v=2'],
    apple: [
      { url: '/apple-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Deo Exotic Perfumers — Handcrafted Luxury Fragrances',
    description: 'Centuries of Indian distillation heritage. Pure alcohol-free attars, rare perfumes, and exotic incense.',
    url: siteUrl,
    siteName: 'Deo Exotic Perfumers',
    images: [
      {
        url: SITE_MEDIA.treasureBox,
        width: 1200,
        height: 630,
        alt: 'Deo Exotic Handcrafted Luxury Fragrances and Crystal Attar Flacons',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Deo Exotic Perfumers — Handcrafted Luxury Fragrances',
    description: 'Pure alcohol-free attars, rare perfumes, and exotic incense hydro-distilled in traditional copper degs.',
    images: [SITE_MEDIA.treasureBox],
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'gsc_verification_deo_exotic_perfumes',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({ children }) {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Deo Exotic Perfumers',
    alternateName: 'Deo Exotic',
    url: siteUrl,
    logo: `${siteUrl}/logonew.png`,
    image: SITE_MEDIA.treasureBox,
    description: 'Handcrafted luxury attars, rare perfumes, and natural dhoop cones hydro-distilled using centuries-old Indian traditions.',
    email: 'deoexoticattalko@gmail.com',
    telephone: '+91-99999-99999',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kannauj',
      addressRegion: 'Uttar Pradesh',
      addressCountry: 'IN',
    },
    sameAs: [
      'https://instagram.com/deoexoticperfumes',
      'https://facebook.com/deoexoticperfumes',
    ],
  };

  return (
    <html lang="en" className={brandFont.variable}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body>
        {/* Google Analytics 4 */}
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        />
        <Script
          id="google-analytics-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />

        <DeviceProvider>
          <SmoothScrollProvider>
            <CartProvider>
              <AuthProvider>
                {/* Static 0.02 opacity fixed film grain overlay */}
                <div className="film-grain-overlay" aria-hidden="true" />
                <Navbar />
                <main>{children}</main>
                <Footer />
              </AuthProvider>
            </CartProvider>
          </SmoothScrollProvider>
        </DeviceProvider>
      </body>
    </html>
  );
}
