import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#087a46',
  colorScheme: 'light',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://periksa.cv'),
  applicationName: 'Periksa CV',
  authors: [{ name: 'Periksa CV', url: 'https://periksa.cv' }],
  creator: 'Periksa CV',
  publisher: 'Periksa CV',
  manifest: '/manifest.webmanifest',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  preload('/fonts/geist-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  preload('/fonts/jetbrains-mono-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
