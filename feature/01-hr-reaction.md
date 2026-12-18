# HR Reaction

**Periksa.cv · Rencana fitur 1 dari 4 · Periksa CV dan Job Match**

Pengguna memilih **Lihat reaksi HR** untuk membaca simulasi kesan pertama dari tiga sudut pandang. Setiap kesan terhubung dengan bagian CV yang relevan, satu pertanyaan yang mungkin muncul, dan tindakan yang bisa diambil pengguna.

**Contoh keputusan yang dibantu fitur ini** — “Saya sudah menulis bahwa saya membuat dashboard. Apakah peran saya dan manfaat dashboard itu sudah jelas bagi pembaca?”

## 1. Kapan pemeriksaan boleh berjalan?

| Kondisi | Keputusan aplikasi |
|---|---|
| Pengguna membuka hasil Periksa CV | Tawarkan reaksi umum berdasarkan isi CV. |
| Pengguna membuka hasil Job Match dan deskripsi lowongan terbaca | Tawarkan reaksi untuk posisi tersebut. Tampilkan posisi dan perusahaan jika tersedia. |
| Pengguna memilih mode lowongan tetapi hanya mengisi judul | Minta tugas atau kualifikasi lowongan. Sediakan pilihan eksplisit **Pakai mode umum**. |
| File baru dipilih | Gunakan pemeriksaan unggahan yang sama dengan analisis utama. Terima PDF, DOC, atau DOCX sampai 5 MB. Ikuti batas PDF 30 halaman. |
| Hasil ekstraksi kosong, acak, atau hanya memuat kontak | Minta versi dengan teks yang bisa dibaca atau isi yang lebih lengkap. Hentikan sebelum panggilan AI. |
| CV berisi proyek kuliah, organisasi, magang atau kerja sukarela | Terima sebagai bahan evaluasi. Sesuaikan pertanyaan dengan konteks pengalaman tersebut. |
| Pengguna belum mengizinkan pemrosesan AI untuk permintaan ini | Jelaskan data yang diperlukan dan minta persetujuan. Jika dibatalkan, kembali ke laporan dasar. |

## 2. Alur pengecekan

```mermaid
flowchart TD
    A["Pilih Lihat reaksi HR"] --> B{"CV terbaca?"}
    B -->|Tidak| C["Minta CV yang terbaca"]
    B -->|Ya| D["Konfirmasi mode dan izin AI"]
    D -->|Setuju| E["Petakan kutipan dan syarat"]
    D -->|Batal| F["Kembali ke laporan"]
    E --> G["Minta tiga perspektif"]
    G --> H["Validasi masing-masing perspektif"]
    H --> I{"Ada hasil valid?"}
    I -->|Ya| J["Tampilkan kartu yang lolos"]
    I -->|Tidak| K["Tawarkan coba lagi"]
```

1. Ambil teks CV dari sesi aktif. Saat pengguna mengganti CV atau lowongan, buat versi input baru. Simpan versi ini bersama permintaan untuk mengenali respons yang terlambat.
2. Pisahkan pengalaman, proyek, pendidikan, dan keahlian menjadi potongan pendek. Beri ID unik per potongan, misalnya `cv_04`. Pertahankan heading dan posisi teks asli untuk sorotan.
3. Pada Job Match, ekstrak persyaratan menjadi ID seperti `job_02`. Tandai syarat wajib dan nilai tambah hanya jika dinyatakan oleh lowongan. Pisahkan informasi perusahaan dari tuntutan pekerjaan.
4. Kirim potongan relevan dan peran penilai dalam satu permintaan. Perlakukan isi unggahan dan lowongan sebagai data. Abaikan perintah yang tersisip di dalamnya. Keluarkan kontak dan identitas yang tidak diperlukan.
5. Validasi struktur, sumber, dan batas interpretasi pada setiap kartu. Ambil kutipan yang akan tampil langsung dari teks asli berdasarkan ID.
6. Tampilkan kartu yang lolos dengan label **Simulasi AI**. Saat kutipan dipilih, buka sorotan terkait. Pertahankan posisi pengguna saat kembali dari sorotan.
7. Beri tindakan **Perjelas bagian ini** atau **Periksa klaim ini** jika tersedia. Tindakan kedua membawa ID kutipan ke CV Claim Checker dan menunggu konfirmasi pengguna untuk analisis lanjutan.

## 3. Aturan penilaian per perspektif

| Perspektif | Yang dicek | Pertanyaan yang sesuai |
|---|---|---|
| HR Recruiter | Kejelasan profil, jabatan, periode, relevansi pengalaman dan urutan informasi. | “Peran utama Anda di proyek ini apa?” |
| Hiring Manager | Ruang lingkup, tanggung jawab pribadi, pengguna hasil kerja, perubahan yang dihasilkan dan relevansi dengan tim. | “Keputusan apa yang terbantu setelah laporan ini tersedia?” |
| Technical Interviewer atau penilai bidang | Metode, alat, keputusan teknis atau profesional, cara memeriksa kualitas dan keterbatasan. | “Bagaimana Anda memeriksa konsistensi angka sebelum laporan dibagikan?” |

**Penyesuaian profesi.** Gunakan judul **Penilai bidang** untuk pekerjaan seperti administrasi, penjualan, atau layanan pelanggan. Untuk admin gudang, gali prosedur rekonsiliasi stok. Untuk desainer, gali alasan pemilihan solusi dan pengujian desain. Dasarkan pilihan bidang pada target pengguna atau bukti eksplisit di CV.

| ID | Aturan keputusan |
|---|---|
| HR-01 | Setiap kesan menyebut hal yang dapat ditelusuri ke minimal satu potongan CV. Hilangkan pujian umum yang bisa berlaku untuk siapa saja. |
| HR-02 | Dalam mode umum, batasi analisis pada kejelasan informasi. Dalam mode lowongan, setiap komentar tentang kecocokan harus merujuk ke persyaratan tertentu. |
| HR-03 | Saat keahlian hanya tercantum dalam daftar, tulis “contoh penerapannya belum terlihat”. Hindari kesimpulan bahwa pengguna belum menguasai keahlian tersebut. |
| HR-04 | Untuk syarat yang belum terlihat, tampilkan bunyi syarat dan ajukan pertanyaan klarifikasi. Jangan membuat kutipan CV pengganti. |
| HR-05 | Gunakan tanggal yang terbaca. Jika dua periode bertumpuk, cek keterangan freelance, paruh waktu, dan proyek paralel. Tanyakan konteks hanya jika masih ambigu. |
| HR-06 | Tiap perspektif menyumbang pertanyaan yang berbeda. Jika bukti sama, arahkan pertanyaan ke peran, dampak, lalu metode. |
| HR-07 | Hindari penilaian dari nama, foto, gender, usia, agama, kondisi kesehatan, status keluarga, atau asal daerah. Dilarang menebak kepribadian, kejujuran, alasan resign, dan peluang diterima. |
| HR-08 | Jika informasi cukup jelas, izinkan kolom keraguan kosong. Dilarang menciptakan kelemahan demi memenuhi jumlah temuan. |
| HR-09 | Reaksi tidak menambah atau mengurangi skor CV dan Job Match. Gaya bahasa profesional, spesifik, dan tetap terpisah dari Roasting CV. |

## 4. Contoh keputusan dari sumber yang sama

**CV `cv_04`** — “Membuat dashboard penjualan mingguan dengan SQL dan Metabase untuk tim sales.”

**Lowongan `job_02`** — “Menyajikan laporan untuk membantu evaluasi performa cabang.”

| Pembaca | Reaksi yang dapat ditampilkan | Saran yang langsung bisa dilakukan |
|---|---|---|
| HR Recruiter | “Saya bisa melihat alat dan pengguna laporan. Peran Anda dalam tim masih perlu diperjelas.” | Sebutkan bagian yang dikerjakan sendiri. |
| Hiring Manager | “Tim sales sudah disebut. Saya ingin tahu bagaimana dashboard dipakai dalam evaluasi cabang.” | Tambahkan contoh keputusan jika memang ada. |
| Penilai bidang | “SQL dan Metabase relevan untuk laporan ini. Bagaimana Anda memastikan periode penjualan konsisten?” | Jelaskan satu langkah validasi data yang benar-benar dilakukan. |

Tolak kalimat “Dashboard ini meningkatkan omzet 30%”. Angka itu tidak muncul dalam bukti. Tolak juga “Anda tidak pernah mengevaluasi cabang”. Dokumen hanya menunjukkan bahwa hal tersebut belum dijelaskan.

## 5. Kontrak hasil dan pemeriksaan backend

Model mengembalikan objek dengan kunci `reactions` berupa array. Contoh berikut menunjukkan **satu kartu yang lolos** saat dua perspektif lain belum tersedia.

```json
{
  "reactions": [
    {
      "role": "hiring_manager",
      "impression": "Saya bisa melihat siapa yang menerima laporan penjualan mingguan.",
      "strength": "Alat dan pengguna dashboard disebut dengan jelas.",
      "concern": "Penggunaan laporan untuk evaluasi cabang belum dijelaskan.",
      "question": "Keputusan apa yang diambil tim sales berdasarkan laporan ini?",
      "action": "Tambahkan satu contoh keputusan jika Anda memang terlibat.",
      "cv_refs": ["cv_04"],
      "job_refs": ["job_02"]
    }
  ]
}
```

- Peran yang diterima adalah `hr_recruiter`, `hiring_manager`, dan `domain_interviewer`. Satu kartu per peran. Target awal tiga kartu. Backend menentukan jumlah valid.
- Semua kunci wajib hadir. `concern` dan `strength` boleh bernilai `null` jika bukti terbatas. Kolom teks lainnya wajib berisi teks setelah spasi tepi dibuang. Tolak nilai bertipe salah dan kunci tak dikenal.
- `cv_refs` berisi minimal satu ID valid. `job_refs` harus kosong di mode umum. Jika kartu mengangkat syarat tertentu, sertakan ID lowongan yang sesuai. Cocokkan ID dengan versi input aktif.
- Periksa klaim faktual baru seperti angka, durasi, jabatan, dan nama alat terhadap potongan terkait. Validitas ID saja belum membuktikan isi kalimat. Jika dukungan meragukan, hilangkan kartu bermasalah atau minta perumusan ulang.
- Backend membungkus hasil dengan `status`, `missing_roles` dan identitas permintaan. Status ditentukan aplikasi, terpisah dari JSON model.

## 6. Ketika AI gagal

Pilih format berdasarkan dukungan kombinasi provider, endpoint dan model. Gunakan skema ketat bila tersedia, JSON mode jika didukung, atau instruksi JSON beserta contoh. Semua jalur melalui validator yang sama. Tunggu respons final dan periksa alasan selesai sebelum parsing.

| Kejadian | Tindakan |
|---|---|
| Tiga peran lolos | `complete` — tampilkan tiga kartu. |
| Satu atau dua peran lolos | `partial` — tampilkan yang valid dan sebut peran yang belum tersedia. Minta ulang hanya peran yang gagal. |
| JSON kosong, terpotong, atau tidak bisa dibaca | Hindari menampilkan potongan mentah. Coba ulang dengan instruksi lebih ringkas bila anggaran masih ada. |
| Penolakan eksplisit atau izin dibatalkan | Hentikan permintaan. Jelaskan status kepada pengguna. |
| Seluruh kartu gagal | `unavailable` — pertahankan laporan utama dan sediakan **Coba lagi**. |
| CV atau lowongan berubah saat menunggu | Abaikan hasil lama, termasuk respons dari percobaan ulang. |

**Usulan batas awal** — satu percobaan tambahan otomatis maksimum per aksi, termasuk perpindahan provider oleh router. Gunakan sisa waktu dari batas permintaan utama. Gabungkan klik ganda. Simpan teks hanya selama sesi aktif, hapus saat reset, dan batasi log pada status, latensi, jumlah kartu valid, serta kode kegagalan.

## 7. Kriteria penerimaan

- [ ] CV berisi proyek kampus menghasilkan pertanyaan soal proyek tanpa asumsi jabatan profesional.
- [ ] Mode umum menghasilkan tiga sudut pandang tanpa menyebut syarat perusahaan rekaan.
- [ ] Pada Job Match, memilih kutipan membuka teks asli dan syarat yang sesuai.
- [ ] Dua peran valid dan satu ID sumber palsu menghasilkan dua kartu serta status parsial.
- [ ] Kartu yang mengklaim angka tanpa bukti ditolak. Kartu yang tidak memiliki keraguan tetap boleh tampil.
- [ ] Hasil lama yang datang setelah pengguna mengganti lowongan diabaikan.
- [ ] Saat AI gagal total, skor, saran utama, dan kemampuan mengunduh laporan awal tetap tersedia.
