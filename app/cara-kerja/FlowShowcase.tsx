'use client';

import { useEffect, useState } from 'react';
import LottieStage from './LottieStage';
import type { StageId } from './lottieAnimations';

type StageSpec = {
  id: StageId;
  num: string;
  code: string;
  eyebrow: string;
  title: string;
  lead: string;
  details: string;
  caption: string;
  stillFrame: number;
  specs: { label: string; value: string }[];
};

const stages: StageSpec[] = [
  {
    id: 'ingest',
    num: '01',
    code: 'STAGE 01 // IN-MEMORY WORKER',
    eyebrow: '01 / Ekstraksi dokumen',
    title: 'Unggah CV lalu baca teks langsung di memori',
    lead: 'Saat file PDF, DOC, atau DOCX (maksimal 5 MB) dikirim ke server, berkas langsung diproses di dalam worker terisolasi menggunakan PDF.js dan word-extractor tanpa pernah menyentuh disk atau database.',
    details: 'Setelah lapisan teks selesai diekstrak, buffer file segera dibebaskan dari memori. PDF hasil pindai gambar tanpa lapisan teks otomatis ditolak dengan pesan jelas agar tidak menghasilkan skor semu.',
    caption: 'Dokumen dipindai di ruang memori worker, keluar sebagai paket teks bersih tanpa simpan file.',
    stillFrame: 78,
    specs: [
      { label: 'Input', value: '1 file PDF, DOC, atau DOCX (maks. 5 MB, PDF <= 30 hal.)' },
      { label: 'Proses', value: 'Worker terisolasi di RAM via PDF.js & word-extractor' },
      { label: 'Output', value: 'Teks polos terurut siap evaluasi ATS & AI' },
      { label: 'Privasi', value: '0 byte file CV disimpan ke disk atau database' },
    ],
  },
  {
    id: 'rules',
    num: '02',
    code: 'STAGE 02 // ATS RULE ENGINE',
    eyebrow: '02 / Evaluasi aturan dasar',
    title: 'Validasi 7 kriteria format ATS atau pencocokan kata kunci',
    lead: 'Pada mode cek kualitas CV, mesin aturan deterministik memeriksa 7 indikator ATS yang terverifikasi dari teks: Kontak (15), Pengalaman (25), Pendidikan (15), Keahlian (15), Format tanggal Bulan Tahun (10), Pencapaian terukur (10), dan Kebersihan teks ATS (10).',
    details: 'Pada mode cocokkan lowongan, sistem menyaring kata umum lalu mengekstrak hingga 24 kata kunci utama dari deskripsi kerja dan membandingkannya langsung dengan teks CV.',
    caption: '7 baris kriteria ATS dievaluasi berurutan sambil menyusun meter skor pixel secara langsung.',
    stillFrame: 126,
    specs: [
      { label: 'Mode review', value: '7 aturan bobot total 100 poin (skor minimum 1)' },
      { label: 'Mode match', value: 'Hingga 24 kata kunci lowongan + cek durasi pengalaman' },
      { label: 'Kebersihan ATS', value: 'Deteksi karakter rusak, simbol bintang skill, & biodata sensitif' },
      { label: 'Sifat mesin', value: 'Deterministik lokal, selalu tersedia tanpa jaringan eksternal' },
    ],
  },
  {
    id: 'ai',
    num: '03',
    code: 'STAGE 03 // AI ROUTER & FAILOVER',
    eyebrow: '03 / Inferensi AI paralel',
    title: 'Review AI, pemetaan kata kunci paralel, dan failover otomatis',
    lead: 'Jika opsi Gunakan AI aktif dan disetujui pengguna, server memanggil penyedia OpenAI/Anthropic berdasarkan urutan prioritas. Pada mode cocokkan lowongan, review konten CV dan pemetaan kata kunci paralel dijalankan serentak lewat Promise.all.',
    details: 'Setiap permintaan mengirim acuan waktu server WIB agar pengalaman berjalan (Present/Sekarang) akurat, memakai response_format json_object, serta dilindungi parser perbaikan & salvage JSON 3 lapis. Bila penyedia utama gagal atau timeout, router otomatis berpindah ke penyedia cadangan hingga fallback aman ke aturan dasar.',
    caption: 'Sinyal bercabang paralel (review + kata kunci), failover otomatis dari P1 ke P2, lalu lolos perisai JSON.',
    stillFrame: 108,
    specs: [
      { label: 'Rumus skor', value: '40% skor dasar atau kata kunci AI + 60% skor review AI' },
      { label: 'Ketahanan JSON', value: 'response_format json_object + repair 3 lapis + salvage truncation' },
      { label: 'Failover', value: 'Urutan prioritas penyedia dengan batas total 120 detik' },
      { label: 'Telemetri admin', value: 'Hanya mencatat status, latensi, dan skor (tanpa teks CV)' },
    ],
  },
  {
    id: 'output',
    num: '04',
    code: 'STAGE 04 // ROAST & LOCAL PDF',
    eyebrow: '04 / Output diagnostik',
    title: 'Roasting terpisah, sorotan koreksi, dan unduh PDF di browser',
    lead: 'Laporan utama tampil terlebih dahulu lengkap dengan meter skor pixel, sorotan stabilo bernomor pada kutipan CV, serta daftar saran perbaikan. Bila opsi Roasting CV dicentang, proses roasting dijalankan lewat jalur terpisah secara asinkron agar analisis utama tetap ringan.',
    details: 'Tombol Unduh laporan PDF membangun dokumen PDF 1.4 vektor penuh langsung di memori browser tanpa permintaan tambahan ke server, mengikuti tema terang/gelap aktif dan menyertakan hasil roasting jika sudah selesai.',
    caption: 'Laporan utama bercabang ke kanal roasting asinkron dan generator PDF vektor lokal di browser.',
    stillFrame: 102,
    specs: [
      { label: 'Jalur roasting', value: 'Diproses terpisah dengan batas laju sendiri dan fallback aturan' },
      { label: 'Sorotan CV', value: 'Pencocokan kutipan tahan beda spasi/baris hasil ekstraksi PDF' },
      { label: 'Ekspor PDF', value: '100% vektor lokal di browser (0 request & 0 simpan server)' },
      { label: 'Tema laporan', value: 'Otomatis mengikuti mode terang atau gelap pilihan pengguna' },
    ],
  },
];

type SimMode = 'rules' | 'hybrid';

const modeComparison: Record<SimMode, {
  title: string;
  pipeline: string;
  formula: string;
  dataFlow: string;
  resilience: string;
  steps: string[];
}> = {
  rules: {
    title: 'Mode aturan dasar (tanpa AI)',
    pipeline: 'Satu jalur evaluasi aturan lokal yang ringan',
    formula: '100% skor 7 aturan format ATS atau persentase kata kunci lowongan',
    dataFlow: 'Seluruh ekstraksi dan penilaian berjalan lokal di memori server Periksa CV. Tidak ada teks yang dikirim ke penyedia AI eksternal.',
    resilience: 'Stabil dan cepat tanpa ketergantungan layanan pihak ketiga. Cocok untuk cek format cepat sebelum revisi awal.',
    steps: [
      'Unggah CV -> baca teks di worker memori',
      'Hitung 7 kriteria ATS atau ekstrak hingga 24 kata kunci',
      'Susun laporan skor & saran langsung di browser',
      'Opsional: cetak laporan PDF vektor lokal di browser',
    ],
  },
  hybrid: {
    title: 'Mode Hybrid AI + Roasting CV',
    pipeline: 'Analisis utama (review + kata kunci paralel) diikuti proses roasting terpisah',
    formula: '40% skor aturan dasar atau pemetaan kata kunci AI + 60% skor review AI',
    dataFlow: 'Atas izin eksplisit per permintaan, teks CV dan lowongan dikirim ke penyedia AI berprioritas. File CV dan isi teks tetap tidak disimpan di server.',
    resilience: 'Failover otomatis antar-penyedia AI + perbaikan JSON 3 lapis. Bila seluruh penyedia gagal, laporan tetap tampil memakai aturan dasar.',
    steps: [
      'Unggah CV -> baca teks di worker memori + hitung skor dasar',
      'Jalankan review AI & pemetaan kata kunci paralel dengan acuan waktu WIB',
      'Tampilkan skor hybrid + sorotan kutipan CV, lalu jalankan proses roasting terpisah',
      'Opsional: unduh PDF vektor lokal lengkap dengan hasil roasting',
    ],
  },
};

export default function FlowShowcase() {
  const [globalPaused, setGlobalPaused] = useState(false);
  const [simMode, setSimMode] = useState<SimMode>('hybrid');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setGlobalPaused(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setGlobalPaused(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeSim = modeComparison[simMode];

  return (
    <>
      <section className="flow-hero" aria-labelledby="flow-title">
        <div className="shell flow-hero-inner">
          <div className="flow-hero-copy">
            <p className="eyebrow">Arsitektur · Alur logika sistem</p>
            <h1 id="flow-title">
              Bagaimana Periksa CV memproses dokumen Anda<span className="title-cursor" aria-hidden="true">.</span>
            </h1>
            <p className="flow-lead">
              Penjelasan transparan empat tahap di balik skor CV, pemetaan kata kunci paralel, roasting terpisah, dan ekspor PDF lokal tanpa menyimpan file di server.
            </p>
            <div className="flow-hero-actions">
              <a className="primary" href="/">Coba cek CV sekarang</a>
              <button
                type="button"
                id="toggle-all-motion"
                className="secondary"
                aria-pressed={globalPaused}
                onClick={() => setGlobalPaused(prev => !prev)}
              >
                {globalPaused ? 'Putar semua animasi' : 'Jeda semua animasi'}
              </button>
            </div>
          </div>

          <div className="panel flow-rail frame-ticks">
            <div className="runtime-bar" aria-hidden="true">
              <span className="runtime-state">
                <span className="px-dot" />
                <span>PIPELINE // 4 TAHAP</span>
              </span>
              <span className="runtime-tags">
                <span>INDEX</span>
              </span>
            </div>
            <ol className="flow-rail-list" aria-label="Tahapan alur logika">
              {stages.map(stage => (
                <li key={stage.id}>
                  <a className="flow-rail-item" href={'#stage-' + stage.id}>
                    <span className="flow-rail-num">{stage.num}</span>
                    <span className="flow-rail-text">
                      <span className="flow-rail-title">{stage.title}</span>
                      <span className="flow-rail-sub">{stage.eyebrow.replace(/^\d+\s*\/\s*/, '')}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <div className="flow-stages">
        {stages.map((stage, index) => (
          <section
            key={stage.id}
            id={'stage-' + stage.id}
            className={index % 2 === 1 ? 'flow-stage alt' : 'flow-stage'}
            aria-labelledby={'heading-' + stage.id}
          >
            <div className="shell flow-stage-grid">
              <div className="flow-stage-visual">
                <LottieStage
                  stage={stage.id}
                  code={stage.code}
                  title={stage.title}
                  caption={stage.caption}
                  globalPaused={globalPaused}
                  stillFrame={stage.stillFrame}
                />
              </div>
              <div className="flow-stage-copy">
                <p className="eyebrow">{stage.eyebrow}</p>
                <h2 id={'heading-' + stage.id}>{stage.title}</h2>
                <p className="flow-stage-lead">{stage.lead}</p>
                <p className="flow-stage-body">{stage.details}</p>
                <dl className="stage-specs">
                  {stage.specs.map(spec => (
                    <div key={spec.label}>
                      <dt>{spec.label}</dt>
                      <dd>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="flow-compare" id="bandingkan-mode" aria-labelledby="compare-title">
        <div className="shell">
          <div className="compare-head">
            <div>
              <p className="eyebrow">05 / Jalur eksekusi</p>
              <h2 id="compare-title">Bandingkan jalur aturan dasar dan Hybrid AI</h2>
            </div>
            <fieldset className="example-picker compare-picker" aria-label="Pilih jalur eksekusi">
              <label>
                <input
                  type="radio"
                  name="sim-mode"
                  value="rules"
                  checked={simMode === 'rules'}
                  onChange={() => setSimMode('rules')}
                />
                <span>Aturan dasar</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="sim-mode"
                  value="hybrid"
                  checked={simMode === 'hybrid'}
                  onChange={() => setSimMode('hybrid')}
                />
                <span>Hybrid AI + Roasting</span>
              </label>
            </fieldset>
          </div>

          <div className="panel compare-panel frame-ticks" id="compare-panel">
            <div className="compare-grid">
              <div className="compare-meta">
                <h3>{activeSim.title}</h3>
                <dl className="compare-list">
                  <div>
                    <dt>Jalur proses</dt>
                    <dd className="mono-val">{activeSim.pipeline}</dd>
                  </div>
                  <div>
                    <dt>Rumus skor</dt>
                    <dd>{activeSim.formula}</dd>
                  </div>
                  <div>
                    <dt>Aliran data & privasi</dt>
                    <dd>{activeSim.dataFlow}</dd>
                  </div>
                  <div>
                    <dt>Ketahanan gagal</dt>
                    <dd>{activeSim.resilience}</dd>
                  </div>
                </dl>
              </div>
              <div className="compare-trace">
                <span className="summary-label">URUTAN EKSEKUSI</span>
                <ol className="trace-steps">
                  {activeSim.steps.map((step, idx) => (
                    <li key={step}>
                      <span className="trace-idx">{String(idx + 1).padStart(2, '0')}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <div className="flow-cta-bar">
            <div>
              <h3>Siap menguji CV Anda langsung di pipeline ini?</h3>
              <p>Unggah PDF, DOC, atau DOCX tanpa login dan lihat hasil evaluasi ATS secara langsung.</p>
            </div>
            <a className="primary" href="/">Buka pemeriksa CV</a>
          </div>
        </div>
      </section>
    </>
  );
}
