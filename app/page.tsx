import type { Metadata } from 'next';
import Header from './_components/Header';
import Navigation from './_components/Navigation';
import Workspace from './_analysis/Workspace';
import Faq from './_guide/Faq';
import { faqQuestions } from './_guide/faq-data';
import './_analysis/analysis.css';
import './_guide/guide.css';

const pageTitle = 'Periksa CV · Cek Skor CV ATS & Cocokkan Lowongan Gratis';
const pageDescription =
  'Cek CV online gratis tanpa login di Periksa CV. Dapatkan skor CV 1–100, evaluasi struktur ATS, dan analisis kecocokan kata kunci dengan lowongan kerja.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  keywords: [
    'cek CV online gratis',
    'cek CV ATS',
    'periksa CV',
    'review CV gratis',
    'skor CV',
    'cocokkan CV dengan lowongan',
    'ATS resume checker Indonesia',
  ],
  alternates: { canonical: 'https://periksa.cv/' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://periksa.cv/',
    siteName: 'Periksa CV',
    title: pageTitle,
    description: pageDescription,
    images: [
      {
        url: '/og-image.png?v=2',
        width: 1200,
        height: 630,
        alt: 'Periksa CV: Cek skor kualitas CV ATS dan kecocokan lowongan kerja gratis',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
    images: ['/og-image.png?v=2'],
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://periksa.cv/#website',
      name: 'Periksa CV',
      alternateName: 'periksa.cv',
      url: 'https://periksa.cv/',
      inLanguage: 'id',
      description: pageDescription,
    },
    {
      '@type': 'WebApplication',
      '@id': 'https://periksa.cv/#app',
      name: 'Periksa CV',
      url: 'https://periksa.cv/',
      inLanguage: 'id',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      description: pageDescription,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'IDR',
      },
      featureList: [
        'Cek skor kualitas CV 1 sampai 100 berbasis struktur ATS',
        'Cocokkan kata kunci CV dengan deskripsi lowongan kerja',
        'Dukungan unggah file PDF, DOC, dan DOCX hingga 5 MB',
        'Tanpa login dan tanpa menyimpan file CV pengguna',
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://periksa.cv/#faq',
      inLanguage: 'id',
      mainEntity: faqQuestions.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer,
        },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Header><Navigation /></Header>
      <main className="workspace" id="main">
        <Workspace />
        <Faq />
      </main>
      <footer className="site-footer">
        <div className="shell footer-row">
          <div className="footer-brand">
            <a className="footer-domain" href="/">periksa.cv</a>
            <span className="footer-note">Pemeriksaan struktur CV dan kecocokan lowongan tanpa menyimpan file.</span>
          </div>
          <div className="footer-links">
            <a className="text-link footer-admin" href="/cara-kerja">Alur kerja</a>
            <a className="text-link footer-admin" href="/admin">Akses admin</a>
          </div>
        </div>
      </footer>
    </>
  );
}
