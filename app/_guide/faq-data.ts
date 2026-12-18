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
    answer: "Unggah satu PDF, DOC, atau DOCX berukuran maksimal 5 MB. PDF boleh berisi hingga 30 halaman. Server mencoba membaca hasil pindai dengan OCR lokal untuk maksimal 5 halaman PDF yang memerlukannya. Untuk hasil terbaik, ekspor dokumen dengan teks yang bisa disalin dan lepaskan proteksi kata sandi.",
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
    question: "Bagaimana cara melihat reaksi HR?",
    answer: "Jika AI tersedia, buka tab Reaksi HR di hasil pemeriksaan, beri izin untuk permintaan tersebut, lalu pilih Lihat reaksi HR. Tiga pembaca simulasi meninjau kejelasan CV atau kaitannya dengan lowongan. Pilih kutipan untuk memeriksa sumbernya. Simulasi ini tidak mengubah skor, tidak memprediksi kelulusan, dan tidak masuk ke PDF laporan utama.",
  },
  {
    question: "Siapa yang menerima data CV saya?",
    answer: "File CV diproses di memori. Jika Reaksi HR tersedia, teks CV dan lowongan disimpan sementara di memori server hingga sesi ditutup atau 15 menit tanpa aktivitas. Analisis AI utama dapat mengirim teks CV, hasil pemeriksaan dasar dan lowongan ke penyedia AI. Reaksi HR meminta izin terpisah sebelum mengirim potongan CV dan persyaratan yang relevan. Permintaan bisa diteruskan ke penyedia cadangan.",
  },
  {
    question: "Bisakah saya memeriksa ulang CV setelah revisi?",
    answer: "Bisa, tanpa membuat akun. Catat hasil sebelumnya, pilih “Ganti file CV”, lalu unggah versi baru. Gunakan mode dan deskripsi lowongan yang sama agar hasilnya mudah dibandingkan.",
  },
];
