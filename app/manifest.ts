import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Morning Glow AI — Pembantu Pagi & Keluarga',
    short_name: 'Morning Glow',
    description:
      'Pembantu Pagi, Keluarga & Rumah Tangga AI dengan jadual dinamik, trafik Peta Live, 10 modul keluarga & penyelidikan AI terbuka.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FDF7EE',
    theme_color: '#EE855E',
    orientation: 'portrait',
    icons: [
      {
        src: '/pwa-192x192.png?v=5',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/pwa-512x512.png?v=5',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/pwa-maskable-512x512.png?v=5',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Ritual Pagi & Utama',
        short_name: 'Utama',
        url: '/?tab=ringkasan',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Jadual & Kalendar',
        short_name: 'Jadual',
        url: '/?tab=jadual',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Keluarga & Rumah',
        short_name: 'Keluarga',
        url: '/?tab=rutin_keluarga',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
      },
    ],
  };
}
