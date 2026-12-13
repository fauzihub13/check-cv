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
      <main className="shell workspace" id="main">
        <Workspace />
        <Faq />
      </main>
      <footer className="site-footer">
        <div className="shell footer-row">
          <a className="text-link" href="/">periksa.cv</a>
          <a className="text-link" href="/admin">Akses admin</a>
        </div>
      </footer>
    </>
  );
}
