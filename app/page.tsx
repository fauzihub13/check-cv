import type { Metadata } from 'next';
import Header from './_components/Header';
import Navigation from './_components/Navigation';
import Workspace from './_analysis/Workspace';
import Faq from './_guide/Faq';
import './_analysis/analysis.css';
import './_guide/guide.css';

export const metadata: Metadata = {
  title: 'Periksa CV · Cek CV sebelum melamar',
  description: 'Periksa struktur CV dan cari tahu seberapa relevan CV Anda dengan lowongan yang dituju.',
  alternates: { canonical: 'https://periksa.cv/' },
};

export default function HomePage() {
  return (
    <>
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
          <a className="text-link footer-admin" href="/admin">Akses admin</a>
        </div>
      </footer>
    </>
  );
}
