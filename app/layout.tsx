import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import Script from 'next/script';
import { PwaSwRegister } from '@/components/PwaSwRegister';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plus-jakarta',
});

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-bricolage',
});

const ibmMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-ibm-mono',
});

export const viewport: Viewport = {
  themeColor: '#EE855E',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://morningglowai.fzhab.online'),
  title: 'Morning Glow AI — Pembantu Pagi dan Rutin',
  description:
    'Pembantu pagi, rutin harian & keluarga AI (BM & EN) untuk pelajar, profesional & keluarga: jadual dinamik, tenaga, cuaca, trafik live dan penyelidikan AI. Smart AI morning assistant for schedules, energy, weather & deep research.',
  alternates: {
    canonical: '/',
    languages: {
      'ms-MY': '/',
      en: '/',
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Morning Glow AI',
  },
  icons: {
    icon: [
      { url: '/pwa-192x192.png?v=5', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png?v=5', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png?v=5', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Morning Glow AI — Pembantu Pagi dan Rutin (BM / EN)',
    description:
      'Susun rutin pagi, jadual harian, tenaga & keluarga anda dengan AI. Plan your morning, school/work routine, energy & family effortlessly with AI.',
    type: 'website',
    url: 'https://morningglowai.fzhab.online',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ms"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${bricolage.variable} ${ibmMono.variable}`}
    >
      <body className="font-sans antialiased bg-[#FDF7EE] text-[#3B2E26] dark:bg-[#171311] dark:text-[#F6EEE4] selection:bg-[#FAD4BE] selection:text-[#3B2E26] transition-colors">
        <PwaSwRegister />
        {children}
        <footer className="border-t border-[#EFE3D1] dark:border-[#2C241E] bg-[#FDF7EE] dark:bg-[#171311] px-4 py-4 text-center text-xs text-[#7A6A5E] dark:text-[#A99A8D]">
          <nav
            aria-label="Pautan Rasmi Morning Glow AI"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5"
          >
            <a href="/" className="hover:underline">Utama / Home</a>
            <a href="/privacy" className="hover:underline">Dasar Privasi / Privacy Policy</a>
            <a href="/terms" className="hover:underline">Terma / Terms</a>
            <a href="/delete-account" className="hover:underline">Padam Akaun / Delete Account</a>
            <a href="/offline" className="hover:underline">Mod Luar Talian / Offline</a>
            <a href="https://fzhab.online" className="hover:underline">Bersama FZ (fzhab.online)</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
