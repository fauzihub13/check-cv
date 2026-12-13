'use client';

import { useRef } from 'react';

export default function Navigation() {
  const privacy = useRef<HTMLDialogElement>(null);

  return (
    <>
      <nav aria-label="Panduan">
        <a className="text-link" href="#cara-skor">Cara penilaian</a>
        <a className="text-link" href="#faq">FAQ</a>
        <button type="button" className="text-link nav-pill" id="privacy-open" aria-haspopup="dialog"
          onClick={() => privacy.current?.showModal()}>
          <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
            <rect x="5" y="10" width="14" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
          </svg>
          <span>Privasi<span className="privacy-extra"> data</span></span>
        </button>
      </nav>
      <dialog ref={privacy} id="privacy-dialog" aria-labelledby="privacy-title" className="panel">
        <div className="dialog-head">
          <p className="eyebrow">Kebijakan ringkas</p>
          <h2 id="privacy-title">Privasi data</h2>
        </div>
        <p>Server membaca teks CV untuk menghitung skor dan menyusun saran. Aplikasi tidak menyimpan file CV, deskripsi lowongan, atau laporan Anda.</p>
        <p>Jika Anda memilih analisis AI, aplikasi mengirim teks CV dan deskripsi lowongan ke penyedia AI. Saat satu penyedia gagal, aplikasi dapat mencoba penyedia lain.</p>
        <form method="dialog" className="dialog-actions"><button className="secondary">Tutup</button></form>
      </dialog>
    </>
  );
}
