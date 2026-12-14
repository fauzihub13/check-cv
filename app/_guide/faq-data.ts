export type FaqItem = {
  question: string;
  answer: string;
};

export const faqQuestions: FaqItem[] = [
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
    answer: "CV yang lengkap bisa memakai istilah berbeda dari lowongan. Tempel deskripsi sepanjang 30–3.000 karakter yang memuat tugas dan persyaratan utama. Tanpa AI, pencocokan dasar hanya mengecek kata yang sama persis sehingga bisa melewatkan sinonim. Jika AI tersedia dan kamu aktifkan, pemetaan kata kunci dilakukan oleh AI secara paralel antara lowongan dan CV.",
  },
  {
    question: "Apakah AI selalu digunakan?",
    answer: "Analisis dasar berjalan tanpa AI. Jika opsi “Gunakan AI” tersedia dan kamu memilihnya, AI menilai isi CV dan di mode cocokkan lowongan juga memetakan kata kunci lowongan dan CV secara paralel. Bobotnya 60% untuk review AI dan 40% untuk skor dasar atau pemetaan kata kunci. Jika semua penyedia gagal, laporan menampilkan skor aturan dasar beserta pemberitahuan.",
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
