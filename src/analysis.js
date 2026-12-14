const EMAIL_RE = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
const EXPERIENCE_RE = /^\s*(?:pengalaman(?:\s+(?:kerja|profesional|organisasi|magang))?|riwayat\s+(?:kerja|pekerjaan)|proyek|projects?|work\s+(?:history|experience)|professional\s+experience|experience|employment(?:\s+history)?)\b/im;
const EDUCATION_RE = /^\s*(?:riwayat\s+pendidikan|pendidikan(?:\s+formal)?|education|academic\s+background)\b/im;
const SKILLS_RE = /^\s*(?:keahlian|keterampilan|kompetensi|(?:technical\s+|core\s+|hard\s+)?skills|competencies)\b/im;
const MONTH_YEAR_RE = /\b(?:jan(?:uari|uary)?|feb(?:ruari|ruary)?|mar(?:et|ch)?|apr(?:il)?|mei|may|jun(?:i|e)?|jul(?:i|y)?|agu(?:stus)?|agt|aug(?:ust)?|sep(?:t(?:ember)?)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|des(?:ember)?|dec(?:ember)?)\.?\s+(?:19|20)\d{2}\b|\b(?:0?[1-9]|1[0-2])[/-](?:19|20)\d{2}\b/i;
const METRIC_RE = /(?:\b\d+(?:[.,]\d+)?\s*(?:%|x\b|kali\b|jam\b|hari\b|minggu\b|bulan\b|hours?\b|days?\b|juta\b|miliar\b|ribu\b|orang\b|anggota\b|tim\b|pelanggan\b|klien\b|pasien\b|siswa\b|mahasiswa\b|pengguna\b|users?\b|clients?\b|customers?\b|accounts?\b|tickets?\b|leads?\b|transaksi\b|pesanan\b|order\b|unit\b|toko\b|cabang\b|proyek\b|projects?\b)|\b(?:Rp|IDR|USD|\$)\s*\d+)/i;

const GARBLED_TEXT_RE = /\uFFFD/;
const RATING_SYMBOL_RE = /(?:[★☆⭐●○◆◇■□▪▫▓▒░]\s*){3,}/;
const SENSITIVE_DATA_RE = /^\s*(?:tempat(?:,?\s*|\s*\/\s*)tanggal\s+lahir|tanggal\s+lahir|ttl|date\s+of\s+birth|dob|agama|religion|status\s+(?:pernikahan|perkawinan)|marital\s+status|jenis\s+kelamin|gender|golongan\s+darah|nik|no\.?\s*ktp|nomor\s+ktp)\s*[:\-]/im;

function cleanAtsFormat(text) {
  return !GARBLED_TEXT_RE.test(text) && !RATING_SYMBOL_RE.test(text) && !SENSITIVE_DATA_RE.test(text);
}

function cleanAtsAdvice(text) {
  const notes = [];
  if (GARBLED_TEXT_RE.test(text)) {
    notes.push('Ada karakter rusak di hasil baca file CV kamu. Coba ekspor ulang ke PDF langsung dari Word atau Google Docs biar teksnya kebaca rapi sama ATS.');
  }
  if (RATING_SYMBOL_RE.test(text)) {
    notes.push('Hapus simbol bintang atau bar rating di daftar skill. Sistem ATS nggak bisa baca simbol kayak gitu, cukup tulis nama skill-nya langsung.');
  }
  if (SENSITIVE_DATA_RE.test(text)) {
    notes.push('Hapus data pribadi kayak tanggal lahir, agama, status pernikahan, jenis kelamin, atau NIK. Di format CV ATS modern, info kayak gini nggak diperlukan.');
  }
  return notes.join(' ') || 'Pastikan teks CV bersih tanpa karakter rusak, simbol rating skill, atau data pribadi yang nggak perlu.';
}

const sections = [
  ['Kontak', 15, EMAIL_RE,
    'Tulis alamat email aktif yang jelas di bagian atas CV (boleh tambah nomor HP atau link LinkedIn juga) biar rekruter gampang menghubungi kamu.'],
  ['Pengalaman', 25, EXPERIENCE_RE,
    'Pakai judul standar kayak "Pengalaman Kerja", "Proyek", atau "Work Experience" di awal baris supaya sistem ATS langsung mengenali pengalamanmu.'],
  ['Pendidikan', 15, EDUCATION_RE,
    'Tambahkan judul "Pendidikan" atau "Education" di awal baris, lalu tulis nama kampus atau sekolah, jurusan, dan tahun lulusnya.'],
  ['Keahlian', 15, SKILLS_RE,
    'Buat bagian "Keahlian" atau "Skills" sendiri biar sistem ATS bisa langsung menangkap skill utamamu tanpa harus mencari-cari di paragraf.'],
  ['Format tanggal', 10, MONTH_YEAR_RE,
    'Tulis periode kerja atau pendidikan pakai format Bulan Tahun yang jelas (contoh: "Jan 2023 - Sekarang") biar sistem ATS bisa menghitung lama pengalamanmu dengan akurat.'],
  ['Pencapaian terukur', 10, METRIC_RE,
    'Tambahkan angka nyata yang bisa kamu buktikan, misalnya persentase kenaikan, jumlah pelanggan yang ditangani, atau waktu kerja yang berhasil dihemat.'],
  ['Format teks ATS', 10, cleanAtsFormat, cleanAtsAdvice]
];

const stop = new Set(
  ('akan adalah agar atau bagi bahwa baru baik bisa dan dalam dari dapat dengan di dia dicari diperlukan harus ini itu jika juga kami kamu ke kerja karena mencari ' +
   'lebih melakukan membuat mampu memiliki menjadi menggunakan mereka oleh pada para pekerjaan perusahaan posisi saja salah sangat sebagai seperti serta sudah ' +
   'tahun tanpa telah terkait tidak tim untuk wajib yang anda min minimal pengalaman pengetahuan keahlian kemampuan memahami menguasai terbiasa ' +
   'and are as at be been being but by can com e g each for from has have how in into is it its may must of on or our per role so than ' +
   'that the their them these they this through to up us use was we were what when where who will with would you your about able ' +
   'company hiring job responsibilities responsible candidate qualifications requirements preferred required skills experience years team strong excellent ' +
   'knowledge ability using working looking minimum plus benefit benefits salary apply').split(' ')
);

function quality(text) {
  const checks = sections.map(([label, weight, rule, advice]) => ({
    label,
    weight,
    met: typeof rule === 'function' ? rule(text) : rule.test(text),
    advice: typeof advice === 'function' ? advice(text) : advice
  }));
  return {
    score: Math.max(1, checks.reduce((score, check) => score + (check.met ? check.weight : 0), 0)),
    summary: checks.filter(check => check.met).length + ' dari ' + checks.length + ' kriteria format ATS terpenuhi di CV kamu.',
    checks,
    improvements: checks.filter(check => !check.met).map(({ label, advice }) => ({ label, advice }))
  };
}

function terms(text) {
  const normalized = text.normalize('NFKC').toLowerCase()
    .replace(/\bpower[\s-]*bi\b/g, 'power-bi')
    .replace(/\bgoogle[\s-]+analytics\b/g, 'google-analytics')
    .replace(/\bmachine[\s-]+learning\b/g, 'machine-learning')
    .replace(/\bproject[\s-]+management\b/g, 'project-management');
  return normalized.match(/\.[a-z][\p{L}\p{N}]*|[\p{L}\p{N}]+(?:[./'-][\p{L}\p{N}]+)*(?:\+\+|#)?/gu) ?? [];
}

function keywordMatch(cv, job) {
  const cvTerms = new Set(terms(cv));
  const frequency = new Map();
  for (const word of terms(job)) {
    if (!stop.has(word) && /\p{L}/u.test(word) && word.length >= 2) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }
  const keywords = [...frequency].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([keyword]) => keyword);
  const display = word => /^(power-bi|google-analytics|machine-learning|project-management)$/.test(word) ? word.replace('-', ' ') : word;
  const matched = keywords.filter(word => cvTerms.has(word)).map(display);
  const missing = keywords.filter(word => !cvTerms.has(word)).map(display);
  const years = [...job.matchAll(/\b(\d{1,2})(?:\s*[–-]\s*\d{1,2})?\+?\s*(?:tahun|years?)\b/gi)]
    .map(match => Number(match[1]));
  const experienceNote = years.length ? {
    label: 'Durasi pengalaman',
    advice: 'Lowongan ini menyebut ' + [...new Set(years)].join(' atau ') + ' tahun pengalaman. Pastikan rentang tanggal di CV kamu ditulis jelas biar lama pengalamanmu langsung kelihatan.'
  } : null;
  const improvements = [];
  if (!keywords.length) improvements.push({
    label: 'Lengkapi deskripsi lowongan',
    advice: 'Coba tempel bagian tugas utama, skill yang dicari, dan kualifikasi langsung dari lowongan aslinya biar pencocokan kata kuncinya jalan.'
  });
  if (missing.length) improvements.push({
    label: 'Kata kunci yang belum terlihat',
    advice: 'Kalau memang sesuai pengalamanmu, coba masukin kata kunci ' + missing.slice(0, 6).join(', ') + ' ke proyek atau pengalaman kerja yang nyata.'
  });
  if (matched.length) improvements.push({
    label: 'Perjelas bukti pengalaman',
    advice: 'Kata kunci ' + matched.slice(0, 4).join(', ') + ' sudah ada di CV, tapi bakal makin kuat kalau dikaitkan sama kontribusi dan hasil konkretmu.'
  });
  if (experienceNote) improvements.push(experienceNote);
  return {
    score: Math.max(1, Math.round(100 * matched.length / (keywords.length || 1))),
    summary: keywords.length ? matched.length + ' dari ' + keywords.length + ' kata kunci lowongan sudah ketemu di CV kamu.'
      : 'Tambahkan detail tugas dan kualifikasi yang lebih spesifik dari lowongannya biar pencocokan kata kuncinya lebih akurat.',
    matched, missing, improvements
  };
}

export function analyze(cv, mode, job) {
  return mode === 'match' ? keywordMatch(cv, job) : quality(cv);
}
