const sections = [
  ['Kontak', 15, /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i, 'Cantumkan alamat email profesional yang aktif.'],
  ['Ringkasan', 10, /^\s*(?:profil(?: profesional)?|tentang saya|ringkasan(?: profesional)?|summary|about me|professional summary|profile)\b/im,
    'Tambahkan ringkasan singkat yang menyebut peran, keahlian utama, dan fokus karier.'],
  ['Pengalaman', 25, /^\s*(?:pengalaman(?: kerja| profesional| organisasi)?|proyek|projects?|work history|(?:work |professional )?experience)\b/im,
    'Buat bagian Pengalaman atau Proyek dan tulis peran serta kontribusi Anda.'],
  ['Pendidikan', 10, /^\s*(?:riwayat pendidikan|pendidikan|education|academic background)\b/im,
    'Buat bagian Pendidikan dan cantumkan institusi serta program yang relevan.'],
  ['Keahlian', 15, /^\s*(?:keahlian|keterampilan|kompetensi|(?:technical |core )?skills)\b/im,
    'Kelompokkan keterampilan yang relevan di bagian Keahlian.'],
  ['Pencapaian terukur', 15, /(?:\b\d+(?:[.,]\d+)?\s*(?:%|kali\b|jam\b|hours?\b|pelanggan\b|users?\b|clients?\b|proyek\b|projects?\b)|\b(?:Rp|USD)\s*\d+)/i,
    'Tambahkan angka yang bisa Anda buktikan, seperti jumlah pelanggan, waktu yang dihemat, atau perubahan persentase.'],
  ['Panjang isi', 10, (text) => {
    const words = text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
    return words >= 100 && words <= 900;
  }, 'Ringkas bagian yang berulang atau tambahkan detail relevan agar isi CV cukup informatif.']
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
    label, weight, met: typeof rule === 'function' ? rule(text) : rule.test(text), advice
  }));
  return {
    score: Math.max(1, checks.reduce((score, check) => score + (check.met ? check.weight : 0), 0)),
    summary: checks.filter(check => check.met).length + ' dari ' + checks.length + ' kriteria dasar ditemukan dalam teks CV.',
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
    advice: 'Lowongan menyebut ' + [...new Set(years)].join(' atau ') + ' tahun pengalaman. Tulis rentang tanggal dan durasi yang sesuai dengan riwayat Anda.'
  } : null;
  const improvements = [];
  if (!keywords.length) improvements.push({
    label: 'Lengkapi deskripsi lowongan',
    advice: 'Tempel tanggung jawab utama, nama keterampilan, dan kualifikasi yang disebutkan pada lowongan asli.'
  });
  if (missing.length) improvements.push({
    label: 'Kata kunci yang belum terlihat',
    advice: 'Jika sesuai pengalaman, jelaskan penggunaan ' + missing.slice(0, 6).join(', ') + ' dalam proyek atau tanggung jawab yang konkret.'
  });
  if (matched.length) improvements.push({
    label: 'Perjelas bukti pengalaman',
    advice: 'Hubungkan ' + matched.slice(0, 4).join(', ') + ' dengan kontribusi dan hasil yang bisa diverifikasi.'
  });
  if (experienceNote) improvements.push(experienceNote);
  return {
    score: Math.max(1, Math.round(100 * matched.length / (keywords.length || 1))),
    summary: keywords.length ? matched.length + ' dari ' + keywords.length + ' kata kunci lowongan ditemukan dalam CV.'
      : 'Tambahkan tanggung jawab dan kualifikasi yang lebih spesifik agar pencocokan kata kunci berguna.',
    matched, missing, improvements
  };
}

export function analyze(cv, mode, job) {
  return mode === 'match' ? keywordMatch(cv, job) : quality(cv);
}
