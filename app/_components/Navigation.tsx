'use client';

import { useRef } from 'react';
import { PixelLockIcon } from './PixelIcons';

export default function Navigation() {
  const privacy = useRef<HTMLDialogElement>(null);

  return (
    <>
      <nav aria-label="Panduan">
        <a className="text-link" href="#cara-skor">Cara penilaian</a>
        <a className="text-link nav-flow" href="/cara-kerja">Alur kerja</a>
        <a className="text-link" href="#faq">FAQ</a>
        <button type="button" className="text-link nav-pill" id="privacy-open" aria-haspopup="dialog"
          onClick={() => privacy.current?.showModal()}>
          <PixelLockIcon />
          <span>Privasi<span className="privacy-extra"> data</span></span>
        </button>
      </nav>
      <dialog ref={privacy} id="privacy-dialog" aria-labelledby="privacy-title" className="panel frame-ticks">
        <div className="dialog-head">
          <p className="eyebrow">KEBIJAKAN RINGKAS</p>
          <h2 id="privacy-title">Privasi data</h2>
        </div>
        <p>Server membaca CV di memori untuk menghitung skor dan menyusun saran. File, isi CV, lowongan, dan laporan tidak disimpan di database.</p>
        <p>Jika tab Reaksi HR tersedia, teks CV, lowongan, dan reaksi disimpan sementara di memori server hingga sesi ditutup atau 15 menit tanpa aktivitas. Simulasi meminta izin terpisah sebelum mengirim potongan teks yang telah disaring ke penyedia AI. Catatan revisi tetap di halaman ini.</p>
        <p>Jika Anda memilih analisis AI, aplikasi mengirim teks CV dan deskripsi lowongan ke penyedia AI. Saat satu penyedia gagal, aplikasi dapat mencoba penyedia lain.</p>
        <form method="dialog" className="dialog-actions"><button className="secondary">Tutup</button></form>
      </dialog>
    </>
  );
}
