import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ListrikKu',
    short_name: 'ListrikKu',
    description: 'Token listrik prabayar untuk banyak meter. Bukan aplikasi resmi PLN.',
    lang: 'id',
    start_url: '/dasbor',
    display: 'standalone',
    background_color: '#f7f9fc',
    theme_color: '#284bd1',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
