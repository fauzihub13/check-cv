import { useState } from 'react';
import type { Mode } from '../_analysis/types';
import ModePicker from '../_components/ModePicker';
import { Keywords, Score } from '../_components/Score';

const criteria = [
  { label: 'Kontak', description: 'Alamat email aktif', weight: 15, met: true },
  { label: 'Pengalaman', description: 'Judul pengalaman atau proyek', weight: 25, met: true },
  { label: 'Pendidikan', description: 'Judul bagian pendidikan', weight: 15, met: true },
  { label: 'Keahlian', description: 'Judul bagian keterampilan', weight: 15, met: true },
  { label: 'Format tanggal', description: 'Bulan Tahun (mis. Jan 2023)', weight: 10, met: false },
  { label: 'Pencapaian terukur', description: 'Misalnya, efisiensi naik 25%', weight: 10, met: true },
  { label: 'Format teks ATS', description: 'Bersih dari simbol rating & biodata sensitif', weight: 10, met: true },
];

function QualityExample() {
  return (
    <>
      <div className="sample-report panel frame-ticks">
        <div className="sample-head">
          <span className="sample-kicker">SPECIMEN // REVIEW</span>
          <h3>Contoh hasil kualitas CV</h3>
        </div>
        <Score score={90} label="Contoh skor kualitas" />
        <p className="sample-meta">6 dari 7 kriteria terpenuhi</p>
        <table>
          <thead><tr><th scope="col">Kriteria</th><th scope="col">Poin</th></tr></thead>
          <tbody>
            {criteria.map(({ label, description, met, weight }) => (
              <tr key={label} className={met ? undefined : 'unmet'}>
                <th scope="row">{label} <small>{description}</small></th>
                <td>{met ? weight : 0} / {weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="explanation">
        <div className="explain-block">
          <h3>Apa yang diperiksa?</h3>
          <p>Periksa CV mengecek standar format ATS yang bisa diverifikasi langsung dari teks: alamat email aktif, judul bagian standar (Pengalaman, Pendidikan, Keahlian), format tanggal Bulan Tahun, angka pencapaian nyata, serta kebersihan teks dari karakter rusak, simbol rating skill, atau data pribadi yang tidak perlu. Setiap kriteria yang terpenuhi mendapat poin penuh sesuai bobotnya, dengan skor minimum 1.</p>
        </div>
        <div className="explain-block">
          <h3>Apa yang perlu diperbaiki?</h3>
          <p>CV contoh sudah punya kontak, judul bagian standar, teks bersih, dan angka efisiensi 25%. Skornya berkurang 10 poin karena belum ada periode tanggal format Bulan Tahun di bagian pengalaman atau pendidikan.</p>
          <p>Tulis rentang tanggal seperti "Jan 2023 - Sekarang" di setiap pengalaman supaya sistem ATS bisa menghitung lama pengalamanmu dengan tepat.</p>
        </div>
        <div className="explain-quote">
          <h4>CONTOH PENULISAN PENGALAMAN</h4>
          <blockquote>Data Analyst, PT Contoh (Jan 2023 - Sekarang). Mengembangkan dasbor visualisasi data menggunakan SQL dan Tableau sehingga meningkatkan efisiensi pelaporan mingguan sebesar 25%.</blockquote>
        </div>
      </div>
    </>
  );
}

function MatchExample() {
  return (
    <>
      <div className="sample-report panel frame-ticks">
        <div className="sample-head">
          <span className="sample-kicker">SPECIMEN // MATCH</span>
          <h3>Contoh hasil kecocokan</h3>
        </div>
        <Score score={71} label="Contoh skor kecocokan" />
        <p className="sample-meta">5 dari 7 kata kunci ditemukan</p>
        <Keywords title="Ditemukan" words={['Data', 'Dashboard', 'Tableau', 'SQL', 'Python']} variant="matched" />
        <Keywords title="Belum ditemukan" words={['Analis', 'Power BI']} variant="missing" />
        <div className="sample-advice">
          <h4>Saran perbaikan</h4>
          <p>Kalau memang sesuai pengalamanmu, sebutkan peran analis data secara langsung. Jika pernah pakai Power BI, ceritakan laporan apa yang kamu buat dan dampaknya ke keputusan tim.</p>
        </div>
      </div>
      <div className="explanation">
        <div className="explain-block">
          <h3>Bagaimana CV dicocokkan?</h3>
          <p>Tempel tanggung jawab dan kualifikasi dari lowongan. Pada mode aturan dasar, Periksa CV menyaring kata umum lalu memilih hingga 24 kata kunci utama dan menghitung persentase yang muncul di CV.</p>
          <p>Kalau kamu mengaktifkan AI, sistem menjalankan pemetaan kata kunci paralel antara lowongan target dan CV kamu sehingga sinonim dan konteks pengalaman ikut terbaca.</p>
        </div>
        <div className="explain-quote">
          <h4>CONTOH LOWONGAN</h4>
          <blockquote>Dicari analis data untuk membuat dashboard Tableau dengan SQL, Python, dan Power BI.</blockquote>
        </div>
      </div>
    </>
  );
}

export default function ScoringGuide({ aiAvailable }: { aiAvailable: boolean }) {
  const [mode, setMode] = useState<Mode>('review');

  return (
    <section className="method" id="cara-skor" aria-labelledby="method-title">
      <div className="shell">
        <div className="guide-header">
          <div className="guide-heading">
            <p className="eyebrow">01 / Transparansi skor</p>
            <h2 id="method-title">Cara penilaian</h2>
            <p>Unggah CV untuk memeriksa isinya. Tambahkan deskripsi lowongan untuk menilai kecocokan. Bandingkan kedua hasilnya lewat contoh berikut.</p>
          </div>
          <ModePicker name="example" value={mode} onChange={setMode}
            labels={{ review: 'Kualitas CV', match: 'Kecocokan lowongan' }} />
        </div>
        <div className="example" id="sample-review" hidden={mode !== 'review'}><QualityExample /></div>
        <div className="example" id="sample-match" hidden={mode !== 'match'}><MatchExample /></div>
        {aiAvailable && (
          <p className="ai-method" id="ai-method">
            Contoh di atas memakai aturan dasar. Jika Anda memilih AI, pemetaan kata kunci lowongan dan CV berjalan paralel dengan evaluasi AI, lalu skor akhir menggabungkan 40% skor dasar atau kata kunci dan 60% skor AI.
          </p>
        )}
      </div>
    </section>
  );
}
