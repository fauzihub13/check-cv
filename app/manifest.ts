import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Periksa CV',
    short_name: 'Periksa CV',
    description: 'Cek skor kualitas CV ATS dan kecocokan kata kunci dengan lowongan kerja secara gratis tanpa login.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f9fafb',
    theme_color: '#087a46',
    lang: 'id',
    icons: [
      {
        src: '/logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
