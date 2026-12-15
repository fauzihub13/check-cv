import type { Metadata } from 'next';
import Header from '../_components/Header';
import FlowShowcase from './FlowShowcase';
import '../_guide/guide.css';
import './flow.css';

const pageTitle = 'Cara Kerja · Arsitektur & Alur Logika Periksa CV';
const pageDescription =
  'Pelajari alur logika Periksa CV dengan ilustrasi 2D animasi Lottie: ekstraksi CV di memori tanpa simpan file, 7 aturan ATS, inferensi AI paralel dengan failover, roasting terpisah, dan ekspor PDF lokal.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: 'https://periksa.cv/cara-kerja' },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://periksa.cv/cara-kerja',
    siteName: 'Periksa CV',
    title: pageTitle,
    description: pageDescription,
    images: [{ url: '/og-image.png?v=2', width: 1200, height: 630, alt: pageTitle }],
  },
};

export default function CaraKerjaPage() {
  return (
    <>
      <Header>
        <nav aria-label="Navigasi cara kerja">
          <a className="text-link" href="/">Cek CV</a>
          <a className="text-link" href="#bandingkan-mode">Jalur AI</a>
        </nav>
      </Header>
      <main className="workspace flow-main" id="main">
        <FlowShowcase />
      </main>
      <footer className="site-footer">
        <div className="shell footer-row">
          <div className="footer-brand">
            <a className="footer-domain" href="/">periksa.cv</a>
            <span className="footer-note">Pemeriksaan struktur CV dan kecocokan lowongan tanpa menyimpan file.</span>
          </div>
          <a className="text-link footer-admin" href="/">Kembali ke cek CV</a>
        </div>
      </footer>
    </>
  );
}
