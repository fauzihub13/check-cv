const questions = [
  {
    question: "Apakah skor tinggi berarti CV pasti lolos ATS?",
    answer: "Skor tinggi tidak menjamin kelulusan. Setiap perusahaan punya kriteria seleksi sendiri. Periksa CV menilai teks yang terbaca secara terpisah dari sistem rekrutmen (ATS) perusahaan. Gunakan skor 1–100 untuk menentukan prioritas revisi. Periksa juga tata letak, ejaan, dan kebenaran informasi secara manual.",
  },
  {
    question: "Mengapa file CV saya gagal dibaca?",
    answer: "Unggah satu PDF, DOC, atau DOCX berukuran maksimal 5 MB. Untuk PDF, batasnya 30 halaman. Coba salin beberapa kalimat dari file Anda. Jika teks tidak bisa dipilih, ekspor ulang dari dokumen asli atau gunakan pengenalan teks (OCR) pada hasil pindai. Lepaskan proteksi kata sandi sebelum mengunggah.",
  },
  {
    question: "Mengapa bagian yang sudah saya tulis belum terdeteksi?",
    answer: "Aturan dasar mencari judul di awal baris. Pakai judul yang jelas seperti “Pengalaman Kerja”, “Pendidikan”, dan “Keahlian”. Judul bahasa Inggris seperti “Work Experience”, “Education”, dan “Skills” juga dikenali. Pastikan judul berupa teks yang bisa disalin.",
  },
  {
    question: "Bagaimana jika saya belum pernah bekerja?",
    answer: "Gunakan bagian “Proyek” atau “Pengalaman Organisasi”. Jelaskan tugas Anda, cara mengerjakannya, dan hasil yang bisa dibuktikan. Misalnya, sebutkan jumlah peserta yang Anda koordinasikan dalam kegiatan kampus.",
  },
  {
    question: "Mengapa skor kualitas tinggi tetapi kecocokan rendah?",
    answer: "CV yang lengkap bisa memakai istilah berbeda dari lowongan. Tempel deskripsi sepanjang 30–3.000 karakter yang memuat tugas dan persyaratan utama. Periksa daftar istilah yang belum ditemukan. Pencocokan dasar bisa melewatkan sinonim, jadi gunakan istilah lowongan hanya jika sesuai dengan pengalaman Anda.",
  },
  {
    question: "Apakah AI selalu digunakan?",
    answer: "Analisis dasar berjalan tanpa AI. Jika opsi “Gunakan AI” tersedia dan Anda memilihnya, AI menilai isi CV dan bukti pengalaman sesuai mode. Bobotnya 60% untuk AI dan 40% untuk aturan dasar. Jika semua penyedia gagal, laporan menampilkan skor dasar beserta pemberitahuan.",
  },
  {
    question: "Siapa yang menerima data CV saya?",
    answer: "Server Periksa CV memproses dokumen di memori tanpa menyimpan file atau laporan. Jika Anda mengaktifkan AI, aplikasi mengirim teks CV, hasil pemeriksaan dasar, dan deskripsi lowongan jika ada ke penyedia AI. Permintaan dapat diteruskan ke penyedia cadangan saat terjadi gangguan.",
  },
  {
    question: "Bisakah saya memeriksa ulang CV setelah revisi?",
    answer: "Bisa, tanpa membuat akun. Catat hasil sebelumnya, pilih “Ganti file CV”, lalu unggah versi baru. Gunakan mode dan deskripsi lowongan yang sama agar hasilnya mudah dibandingkan.",
  },
];

export default function Faq() {
  return (
    <section className="method faq" id="faq" aria-labelledby="faq-title">
      <div className="shell faq-grid">
        <div className="faq-rail">
          <p className="eyebrow">02 / Tanya jawab</p>
          <h2 id="faq-title">Pertanyaan umum</h2>
          <p className="faq-lead">
            Detail mengenai pembacaan dokumen, cara kerja bobot skor, dan penanganan privasi saat analisis berlangsung.
          </p>
          <a className="secondary faq-cta" href="#main">Kembali ke unggah CV</a>
        </div>
        <div className="questions">
          {questions.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
