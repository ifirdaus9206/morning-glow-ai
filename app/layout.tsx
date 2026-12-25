import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#EE855E',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'MorningGlow — Pembantu Pagi, Keluarga & Rumah Tangga AI',
  description:
    'Pembantu Pagi & Keluarga AI dengan jadual dinamik, 10 modul keluarga & rumah tangga, cuaca, pakaian, sarapan, trafik live dan penyelidikan mendalam AI.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'MorningGlow',
  },
  icons: {
    icon: [
      { url: '/pwa-192x192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'MorningGlow — Pembantu Pagi, Keluarga & Rumah Tangga AI',
    description:
      'Susun pagi, anak, keluarga dan rumah tangga anda secara menyeluruh dengan bantuan AI.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-sans antialiased bg-[#FDF7EE] text-[#3B2E26] dark:bg-[#171311] dark:text-[#F6EEE4] selection:bg-[#FAD4BE] selection:text-[#3B2E26] transition-colors">
        {children}
      </body>
    </html>
  );
}
