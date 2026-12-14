// Rule-based Bahasa Gaul CV roasting fallback when AI is unavailable or fails.

function pickHeatLevel(score) {
  if (score < 55) return 'Bakar';
  if (score < 80) return 'Menohok';
  return 'Pedas';
}

export function buildRuleRoast(rules, mode) {
  const score = rules.score ?? 1;
  const heatLevel = pickHeatLevel(score);
  const points = [];

  if (mode === 'match') {
    const matched = rules.matched ?? [];
    const missing = rules.missing ?? [];
    const total = matched.length + missing.length;

    const headline = score < 50
      ? 'CV lo sama lowongannya kayak jalan beda arah, nyambungnya tipis banget.'
      : score < 80
        ? 'Udah lumayan nyambung, tapi masih banyak syarat lowongan yang lo skip.'
        : 'Lumayan cocok sih, tapi jangan gede kepala dulu, masih ada celah buat dipoles.';

    const summary = total > 0
      ? `Dari ${total} kata kunci penting di lowongan, CV lo baru nyangkut ${matched.length} doang (${score}/100). Kalau dikirim polos begini, rekruter bisa mikir lo cuma asal klik lamar tanpa baca requirement.`
      : `Deskripsi lowongannya kelewat generik atau CV lo belum nunjukin bukti teknis yang nyambung (${score}/100). Susah buat lolos screening kalau gak ada kata kunci yang bisa dikaitin.`;

    if (missing.length) {
      const sample = missing.slice(0, 5).join(', ');
      points.push({
        topic: 'Syarat lowongan bolong',
        roast: `Lowongan jelas-jelas nyari ${sample}, eh di CV lo malah gak kelihatan batang hidungnya. Kalau emang pernah megang, tulis terang-terangan dong, jangan disuruh nebak.`,
      });
    }
    if (matched.length) {
      const sample = matched.slice(0, 4).join(', ');
      points.push({
        topic: 'Modal yang udah ada',
        roast: `Oke lah, ${sample} udah muncul di CV lo. Tapi jangan cuma dipajang di daftar skill kayak menu warteg, pastiin ada cerita hasil nyatanya di pengalaman kerja.`,
      });
    }
    const durationIssue = (rules.improvements ?? []).find(item => item.label === 'Durasi pengalaman');
    if (durationIssue) {
      points.push({
        topic: 'Durasi pengalaman gak jelas',
        roast: 'Lowongan butuh patokan jam terbang, tapi tanggal kerja di CV lo masih samar. Gimana ATS mau ngitung lama pengalaman lo kalau format Bulan Tahun aja absen.',
      });
    }
    if (points.length < 2) {
      points.push({
        topic: 'Kurang spesifik ke posisi',
        roast: 'CV serba bisa buat semua lowongan itu biasanya berujung gak cocok di mana-mana. Sesuain istilah pengalaman lo sama bahasa yang dipakai di deskripsi kerja.',
      });
    }

    return {
      mode: 'match',
      source: 'rules',
      aiFallback: false,
      headline,
      heatLevel,
      summary,
      points,
      closing: 'Sebelum pencet tombol lamar, cocokin dulu kata kunci dan bukti pengalaman lo sama syarat lowongannya biar gak langsung kena auto-skip.',
    };
  }

  const checks = rules.checks ?? [];
  const unmet = checks.filter(check => !check.met);

  const headline = score < 55
    ? 'Jujur aja ya, CV lo masih mentah banget buat dilempar ke ATS.'
    : score < 85
      ? 'Udah kebaca sih niatnya, tapi masih ada bagian bolong yang bikin skor melorot.'
      : unmet.length
        ? 'Skor lo udah tinggi, tapi satu dua detail sepele ini masih ganggu banget.'
        : 'Format dasar ATS lo aman, tapi awas jangan sampai isinya cuma klise doang.';

  const summary = unmet.length
    ? `Dari 7 aturan dasar ATS, ${unmet.length} masih merah dan skor lo mentok di ${score}/100. Sayang banget kalau skill lo sebenernya oke tapi gagal duluan gara-gara hal teknis CV.`
    : `Struktur dasar ATS lo emang udah dapet ${score}/100 dan lolos semua cek dasar. Tapi inget, lolos mesin belum tentu lolos mata rekruter kalau isi pengalamannya masih hambar.`;

  const roastByLabel = {
    Kontak: 'Alamat email aktif aja gak kedeteksi. Rekruter mau ngundang wawancara pake apa, merpati pos?',
    Pengalaman: 'Judul bagian Pengalaman atau Proyek belum kebaca jelas. Kalau gak ada bukti kerja nyata, CV lo cuma jadi brosur kosong.',
    Pendidikan: 'Bagian Pendidikan hilang atau ketutup format aneh. Kasih judul standar biar sistem ATS gak bingung nyari latar belakang lo.',
    Keahlian: 'Daftar Keahlian gak kebaca sebagai bagian sendiri. Skill jago tapi ngumpet itu sama aja bohong di depan ATS.',
    'Format tanggal': 'Periode kerja gak pakai format Bulan Tahun yang jelas. Rekruter sama ATS bakal bingung lo kerja dua bulan apa dua tahun.',
    'Pencapaian terukur': 'Pengalaman lo kering banget dari angka. Cuma nulis tugas harian tanpa hasil nyata bikin lo kelihatan sama aja kayak pelamar lain.',
    'Format teks ATS': 'Teks CV lo masih ketempelan simbol rating, karakter aneh, atau biodata sensitif. Bintang lima di skill gak bikin HRD terkesan, malah bikin parsing ATS error.',
  };

  for (const item of unmet) {
    points.push({
      topic: item.label,
      roast: roastByLabel[item.label] || `Bagian ${item.label} masih bolong dan langsung motong ${item.weight} poin skor lo.`,
    });
  }

  if (!points.length) {
    points.push({
      topic: 'Struktur aman, cek isi lagi',
      roast: 'Secara format dasar udah rapi sih, tapi pastiin tiap poin pengalaman lo punya dampak nyata, bukan cuma copas jobdesk biar kelihatan sibuk.',
    });
    points.push({
      topic: 'Sesuaikan per lowongan',
      roast: 'Jangan pakai satu CV sakti buat semua posisi. Coba mode cocokkan lowongan biar ketahuan seberapa nyambung CV lo sama incaran lo.',
    });
  }

  return {
    mode: 'review',
    source: 'rules',
    aiFallback: false,
    headline,
    heatLevel,
    summary,
    points: points.slice(0, 6),
    closing: unmet.length
      ? 'Beresin dulu poin merah di atas sebelum sebar CV ke mana-mana, perbaikan 10 menit bisa nyelametin peluang wawancara lo.'
      : 'Pondasi ATS udah beres, sekarang pastiin tiap kalimat di CV lo punya bukti dampak yang kuat pas ditanya wawancara.',
  };
}
