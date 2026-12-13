import type { Metadata } from 'next';
import Header from '../_components/Header';
import AdminConsole from './AdminConsole';
import './admin.css';

export const metadata: Metadata = {
  title: 'Admin · Periksa CV',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <>
      <Header><a className="text-link" href="/">Kembali ke cek CV</a></Header>
      <main className="shell admin-main" id="main">
        <AdminConsole />
      </main>
    </>
  );
}
