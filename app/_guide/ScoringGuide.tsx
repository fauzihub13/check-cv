import { useState } from 'react';
import type { Mode } from '../_analysis/types';
import ModePicker from '../_components/ModePicker';
import { Keywords, Score } from '../_components/Score';

const criteria = [
  { label: 'Kontak', description: 'Alamat email', weight: 15, met: true },
  { label: 'Ringkasan', description: 'Judul profil atau ringkasan', weight: 10, met: false },
  { label: 'Pengalaman', description: 'Judul pengalaman atau proyek', weight: 25, met: true },
  { label: 'Pendidikan', description: 'Judul bagian pendidikan', weight: 10, met: true },
  { label: 'Keahlian', description: 'Judul bagian keterampilan', weight: 15, met: true },
  { label: 'Pencapaian terukur', description: 'Misalnya, efisiensi naik 25%', weight: 15, met: true },
  { label: 'Panjang isi', description: '100–900 kata', weight: 10, met: false },
];

function QualityExample() {
  return (
    <>
      <div className="sample-report panel">
        <div className="sample-head">
          <span className="sample-kicker">Contoh laporan</span>
          <h3>Contoh hasil kualitas CV</h3>
        </div>
        <Score score={80} label="Contoh skor kualitas" />
        <p className="sample-meta">5 dari 7 kriteria terpenuhi</p>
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
          <p>Periksa CV membaca teks dokumen untuk mencari alamat email, empat judul bagian, dan angka yang menunjukkan hasil kerja. Panjang teks juga ikut dinilai. Setiap kriteria yang terpenuhi mendapat poin penuh sesuai bobotnya. Skor minimum adalah 1.</p>
        </div>
        <div className="explain-block">
          <h3>Apa yang perlu diperbaiki?</h3>
          <p>CV contoh mencantumkan peningkatan efisiensi sebesar 25%. Skornya berkurang 20 poin karena ringkasan belum ada dan panjang isi kurang dari 100 kata.</p>
          <p>Mulai dengan ringkasan dua kalimat. Di bagian pengalaman, jelaskan siapa yang menggunakan laporan tersebut dan bagaimana Anda mengukur peningkatan efisiensi.</p>
        </div>
        <div className="explain-quote">
          <h4>Contoh ringkasan</h4>
          <blockquote>Lulusan Statistika yang membuat dasbor dengan SQL dan Tableau. Melalui otomatisasi data, saya meningkatkan efisiensi pelaporan hingga 25%.</blockquote>
        </div>
      </div>
    </>
  );
}

function MatchExample() {
  return (
    <>
      <div className="sample-report panel">
        <div className="sample-head">
          <span className="sample-kicker">Contoh laporan</span>
          <h3>Contoh hasil kecocokan</h3>
        </div>
        <Score score={71} label="Contoh skor kecocokan" />
        <p className="sample-meta">5 dari 7 kata kunci ditemukan</p>
        <Keywords title="Ditemukan" words={['Data', 'Dashboard', 'Tableau', 'SQL', 'Python']} variant="matched" />
        <Keywords title="Belum ditemukan" words={['Analis', 'Power BI']} variant="missing" />
        <div className="sample-advice">
          <h4>Saran perbaikan</h4>
          <p>Sebutkan peran analis data jika sesuai dengan pengalaman Anda. Jika pernah memakai Power BI, ceritakan laporan yang Anda buat dan keputusan yang terbantu oleh laporan itu.</p>
        </div>
      </div>
      <div className="explanation">
        <div className="explain-block">
          <h3>Bagaimana CV dicocokkan?</h3>
          <p>Tempel tanggung jawab dan kualifikasi dari lowongan. Setelah menyaring kata umum, Periksa CV memilih hingga 24 kata kunci berbeda, mulai dari yang paling sering muncul.</p>
          <p>Skor dasar adalah persentase kata kunci yang ditemukan dalam CV, dibulatkan ke bilangan bulat dengan nilai minimum 1. Mengulang istilah yang sama di CV tidak menambah skor.</p>
        </div>
        <div className="explain-quote">
          <h4>Contoh lowongan</h4>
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
            Contoh di atas memakai aturan dasar. Jika Anda memilih AI, skor akhir menggabungkan 40% skor dasar dan 60% skor AI.
          </p>
        )}
      </div>
    </section>
  );
}
