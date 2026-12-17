import assert from 'node:assert/strict';
import test from 'node:test';
import { parseKeywordMapping, parseReview, parseRoast } from '../src/providers.js';

test('parseReview memperbaiki newline mentah, backslash invalid, trailing comma, dan kutip ganda tak ter-escape', () => {
  // Simulates DeepSeek large JSON output with raw newlines inside quote, unescaped quotes in reason, and trailing comma.
  const raw = `{
    "score": "84",
    "summary": "CV kamu udah rapi secara ATS, tapi beberapa poin pengalaman masih terlalu umum.",
    "improvements": [
      {
        "label": "Dampak: Perjelas metrik",
        "quote": "Mengelola laporan harian tim
dengan Excel dan C:\\Data\\Report",
        "replacement": "Menyusun laporan operasional harian berbasis Excel untuk 4 tim sehingga memangkas waktu rekap sebesar [sebutkan %].",
        "reason": "Frasa "Mengelola laporan harian" terlalu normatif; tambahkan angka supaya rekruter langsung lihat dampaknya."
      },
      {
        "label": "Kronologi: Format tanggal",
        "quote": "2023 - Sekarang",
        "replacement": "Jan 2023 - Sekarang",
        "reason": "Gunakan format "Jan 2023 - Sekarang" agar ATS bisa menghitung durasi pengalamanmu.",
      },
    ]
  }`;

  const { review, error } = parseReview(raw);
  assert.equal(error, null);
  assert.equal(review.score, 84);
  assert.equal(review.improvements.length, 2);
  assert.match(review.improvements[0].quote, /C:\\Data\\Report/);
  assert.match(review.improvements[0].reason, /Mengelola laporan harian/);
  assert.match(review.improvements[1].reason, /Jan 2023 - Sekarang/);
});

test('parseReview menyelamatkan item utuh saat respons terpotong oleh finish_reason length', () => {
  // Simulates Agnes response truncated mid-item #3 without closing brackets.
  const truncated = `\`\`\`json
{
  "score": 87,
  "summary": "Struktur ATS sudah kuat, tinggal pertajam dampak angka di pengalaman terbaru.",
  "improvements": [
    {
      "label": "Dampak: Tambah angka",
      "quote": "Membantu tim produk merilis fitur baru.",
      "replacement": "Berkontribusi merilis 4 fitur produk utama bersama tim lintas fungsi dengan tingkat adopsi [sebutkan %].",
      "reason": "Kata membantu kurang menunjukkan peran spesifik kamu."
    },
    {
      "label": "ATS: Perjelas judul",
      "quote": "Pengalaman Lainnya",
      "replacement": "Pengalaman Proyek",
      "reason": "Judul standar lebih mudah dikenali sistem ATS."
    },
    {
      "label": "Bahasa: Hindari klise",
      "quote": "Pekerja keras dan detail-oriented",
      "replacement": "Terpotong di tengah jalan`;

  const { review, error } = parseReview(truncated);
  assert.equal(error, null);
  assert.equal(review.score, 87);
  assert.equal(review.improvements.length, 2);
  assert.equal(review.improvements[0].label, 'Dampak: Tambah angka');
  assert.equal(review.improvements[1].label, 'ATS: Perjelas judul');
});

test('parseKeywordMapping dan parseRoast menyelamatkan JSON terpotong serta menolak payload invalid', () => {
  const truncatedMap = `{
    "jobKeywords": ["SQL", "Tableau", "Power BI"],
    "cvKeywords": ["SQL", "Tableau"],
    "mappings": [
      {"jobKeyword": "SQL", "cvKeyword": "SQL", "status": "matched", "note": "Sudah jelas tertulis di CV."},
      {"jobKeyword": "Power BI", "cvKeyword": null, "status": "missing", "note": "Belum terlihat di CV kamu."},
      {"jobKeyword": "Python", "cvKeyword": "Pyth`;

  const mapRes = parseKeywordMapping(truncatedMap);
  assert.equal(mapRes.error, null);
  assert.equal(mapRes.keywordMap.mappings.length, 2);

  const truncatedRoast = `{
    "headline": "CV lo bagus tapi masih kering angka bro.",
    "heatLevel": "Menohok",
    "summary": "Format ATS aman tapi isi bullet masih kayak daftar piket.",
    "points": [
      {"topic": "Kering metrik", "roast": "Gak ada angka sama sekali, rekruter disuruh nebak hasil kerja lo."},
      {"topic": "Terpotong`;

  const roastRes = parseRoast(truncatedRoast);
  assert.equal(roastRes.error, null);
  assert.equal(roastRes.roast.points.length, 1);
  assert.ok(roastRes.roast.closing.length > 10);

  // Genuine invalid payloads must still fail cleanly.
  assert.equal(parseReview('{"score": 101, "summary": "ok", "improvements": []}').review, null);
  assert.equal(parseKeywordMapping('{"mappings": []}').keywordMap, null);
  assert.equal(parseRoast('{"points": []}').roast, null);
  assert.equal(parseReview('Maaf saya tidak bisa memproses permintaan ini.').review, null);
});

test('parseRoast mempertahankan semua poin valid dalam urutan respons AI', () => {
  const points = Array.from({ length: 15 }, (_, i) => ({
    topic: `Poin ${i + 1}`, roast: `Kritik ${i + 1}`
  }));
  const { roast, error } = parseRoast(JSON.stringify({
    headline: 'Evaluasi CV',
    summary: 'Beberapa bagian perlu diperbaiki.',
    points: points.map((point, i) => i % 2 ? point.roast : point)
  }));
  assert.equal(error, null);
  assert.deepEqual(roast.points, points);
});

test('parseReview menerima quote/replacement opsional (kasus hapus atau bagian hilang) dan alias key', () => {
  const flexible = JSON.stringify({
    score: 86,
    summary: 'CV kamu sudah rapi, tinggal hapus biodata sensitif dan lengkapi skill lowongan.',
    improvements: [
      {
        label: 'ATS: Hapus biodata sensitif',
        quote: 'Agama: Islam | Status: Belum Menikah',
        replacement: '',
        reason: 'Biodata pribadi tidak diperlukan pada CV ATS modern dan sebaiknya dihapus.',
      },
      {
        label: 'Kata kunci: Tambahkan Power BI',
        quote: null,
        replacement: 'Mengembangkan dasbor pelaporan manajemen menggunakan Power BI.',
        reason: 'Lowongan mensyaratkan Power BI, tapi belum disebut di CV kamu.',
      },
      {
        title: 'Dampak: Kuantifikasi hasil',
        original: 'Meningkatkan penjualan cabang.',
        suggestion: 'Meningkatkan penjualan cabang sebesar [sebutkan %] dalam 6 bulan.',
        advice: 'Tambahkan angka nyata agar dampak kerjamu lebih meyakinkan.',
      },
    ],
  });

  const { review, error } = parseReview(flexible);
  assert.equal(error, null);
  assert.equal(review.score, 86);
  assert.equal(review.improvements.length, 3);
  assert.equal(review.improvements[0].quote, 'Agama: Islam | Status: Belum Menikah');
  assert.equal(review.improvements[0].replacement, undefined);
  assert.equal(review.improvements[1].quote, undefined);
  assert.equal(review.improvements[2].label, 'Dampak: Kuantifikasi hasil');
  assert.match(review.improvements[2].reason, /angka nyata/);
});
