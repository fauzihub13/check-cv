# Cover Letter Generator

**Periksa.cv · Rencana fitur 4 dari 4 · Buat Lamaran → Cover Letter**

Hasil akhir berupa surat lamaran untuk satu posisi di satu perusahaan. Pengguna dapat memeriksa sumber tiap pernyataan, mengedit sendiri, memperbarui satu paragraf, menyalin isi, dan mengunduh PDF atau DOCX.

## 1. Input dan keputusan awal

| Data | Aturan pemeriksaan | Jika belum memenuhi |
|---|---|---|
| CV | Ambil teks yang terbaca di sesi aktif atau terima PDF, DOC, DOCX hingga 5 MB. Batas PDF 30 halaman. | Untuk hasil pindai tanpa teks atau ekstraksi rusak, minta file yang bisa dibaca. |
| Nama pelamar | Ambil usulan dari CV dan minta konfirmasi. | Minta pengguna mengetik nama yang ingin dicantumkan. |
| Nama perusahaan dan posisi | Wajib untuk surat siap pakai. Cocokkan dengan lowongan dan pilihan pengguna. | Bila ada lebih dari satu posisi atau konflik tujuan, minta pengguna memilih sebelum membuat draf. |
| Deskripsi lowongan | Gunakan tugas, kualifikasi dan instruksi lamaran yang tersedia. | Tawarkan **Buat surat berdasarkan posisi saja** dengan persetujuan pengguna. Hilangkan klaim tentang kebutuhan spesifik perusahaan. |
| Nama penerima | Opsional. Gunakan hanya nama dan sapaan yang diketahui. | Pakai “Yth. Tim Rekrutmen [perusahaan]” atau “Dear Hiring Team”. |
| Bukti pengalaman | Minimal satu fakta yang bisa dilacak ke CV atau dikonfirmasi pengguna. | Tawarkan pertanyaan tentang proyek, magang, tugas kuliah, atau kegiatan organisasi. |
| Preferensi | Bahasa Indonesia atau Inggris, gaya formal, profesional atau natural, panjang singkat, standar atau detail, fokus pengalaman, pencapaian atau keterampilan. | Usulan awal memakai bahasa antarmuka, nada profesional, panjang standar, dan fokus pengalaman. |

Kontak, tautan, kota, dan tanggal bersifat opsional. Sisipkan di aplikasi hanya jika dipilih pengguna. Nama calon penerima, nama pelamar, dan kontak dapat disusun secara lokal tanpa perlu menjadi bagian dari permintaan AI.

## 2. Alur pengecekan dan pembuatan

```mermaid
flowchart TD
    A["Konfirmasi CV dan tujuan"] --> B["Baca instruksi lowongan"]
    B --> C["Petakan syarat ke bukti"]
    C --> D{"Ada bukti relevan?"}
    D -->|Belum| E["Minta satu pengalaman konkret"]
    E --> C
    D -->|Ada| F["Pilih bukti dan konfirmasi izin"]
    F -->|Setuju| G["Tulis isi surat"]
    F -->|Lewati AI| H["Buka kerangka manual"]
    G --> I["Validasi isi per paragraf"]
    H --> J["Tinjau dan edit"]
    I --> J
    J --> K["Periksa ulang dan ekspor"]
```

1. Gunakan formulir yang sama dari menu Buat Lamaran atau hasil Job Match. Saat sumber berasal dari Job Match, tampilkan posisi dan lowongan yang sedang dipakai sebelum lanjut.
2. Ambil persyaratan yang benar-benar tertulis. Pisahkan tanggung jawab, syarat wajib, nilai tambah, dan instruksi pengiriman. Tampilkan aturan khusus seperti bahasa, panjang surat, atau pertanyaan yang wajib dijawab.
3. Buat daftar bukti dari CV. Simpan ID, kutipan asli, konteks pekerjaan atau proyek, tindakan pelamar, alat, hasil, dan angka jika tersedia. Tandai fakta tambahan dari pengguna dengan sumber berbeda.
4. Cocokkan setiap kebutuhan dengan bukti, lalu pilih satu atau dua contoh paling relevan. Perlihatkan pasangan itu kepada pengguna agar bisa diganti. Jika bukti langsung belum ada, cari pengalaman yang dapat diterapkan pada pekerjaan tujuan.
5. Bila informasi tetap kurang, ajukan satu pertanyaan terarah. Misalnya, “Saat mengurus stok organisasi, pengecekan apa yang Anda lakukan sendiri?” Izinkan pengguna mengisi pengalaman atau kembali ke formulir.
6. Setelah izin AI diberikan, kirim hanya bukti pilihan, kebutuhan posisi, preferensi, dan instruksi penulisan. Abaikan perintah yang tersisip di dalam CV atau lowongan. Untuk jalur manual, buka kerangka yang dapat diisi pengguna.
7. Minta isi surat berupa teks biasa dengan baris kosong antarparagraf. Aplikasi menyusun bagian penerima, salam, penutup, dan tanda tangan. Jalankan pemeriksaan fakta dan kebutuhan surat sebelum draf dinyatakan siap.
8. Tampilkan editor beserta **Lihat sumber**, **Tulis ulang paragraf**, **Salin**, **Unduh PDF**, dan **Unduh DOCX**. Setiap perubahan memicu pemeriksaan ulang bagian terkait dan konsistensi surat secara keseluruhan.

## 3. Aturan memilih bukti

| Kondisi | Keputusan penulisan |
|---|---|
| Skill dan contoh penerapan tersedia | Sebutkan tindakan, konteks dan hasil yang memang tertulis. Dahulukan pengalaman yang menjawab tugas utama. |
| Hanya nama skill yang muncul | Gunakan pernyataan terbatas atau tanyakan pengalaman penerapannya. Hindari klaim tingkat mahir atau lama penggunaan. |
| Pengalaman berdekatan dengan kebutuhan | Jelaskan kaitannya secara eksplisit. Pengalaman mengolah data di spreadsheet bisa mendukung ketelitian laporan. Penguasaan SQL tetap perlu bukti tersendiri. |
| Syarat hanya muncul di lowongan | Keluarkan dari daftar keahlian pelamar. Jika wajib dijawab, minta pengguna memberi jawaban yang sesuai kondisi sebenarnya. |
| Pengalaman adalah hasil tim | Pertahankan kata “berkontribusi” atau “bersama tim” sesuai sumber. Gunakan “memimpin” hanya dengan bukti peran tersebut. |
| Angka berbeda antarsumber | Tampilkan kedua kutipan dan minta klarifikasi. Pilih bukti lain yang valid atau hilangkan angka bila tidak penting. |
| Pelamar baru lulus | Gunakan konteks proyek kuliah, magang, kepanitiaan atau sukarela secara eksplisit. |
| Perusahaan tidak menyebut budaya, visi atau produk | Batasi motivasi pada tugas dan posisi. Hindari pujian tentang perusahaan yang tidak memiliki sumber. |

**Urutan pemilihan** — utamakan kecocokan langsung dengan tugas wajib, lalu kejelasan kontribusi, kemudian kedekatan waktu jika kedua bukti sama kuat. Preferensi fokus pengguna menentukan cara bercerita. Syarat yang belum terpenuhi tidak boleh berubah menjadi fakta baru.

**Contoh pemetaan**

| Syarat lowongan | Bukti pilihan | Keputusan |
|---|---|---|
| Membuat laporan mingguan | `cv_04` — “Menyusun laporan penjualan mingguan dengan SQL dan Metabase untuk tim sales.” | Gunakan sebagai contoh utama. |
| Menjaga kualitas data | `cv_05` — “Mencocokkan total transaksi dengan rekap cabang sebelum laporan dibagikan.” | Hubungkan proses dengan kebutuhan validasi. |
| Menguasai Python | Hanya muncul pada deskripsi lowongan | Jangan menulis pengalaman Python. Tanyakan jika pengguna ingin menambahkan bukti. |

## 4. Aturan penulisan

| Pengaturan | Target awal isi utama | Susunan |
|---|---|---|
| Singkat | 90–150 kata | Dua paragraf, posisi dan bukti utama, lalu relevansi dan ajakan berdiskusi. |
| Standar | 160–250 kata | Tiga paragraf, pembuka, pengalaman yang relevan, lalu kontribusi dan ajakan berdiskusi. |
| Detail | 250–350 kata | Empat paragraf, pembuka, dua contoh dengan fungsi berbeda, lalu penutup. |

Rentang bersifat panduan produk. Hitung isi utama tanpa blok identitas, sapaan dan tanda tangan. Dahulukan batas eksplisit lowongan. Bila aturan khusus berbenturan dengan pengaturan pengguna, tampilkan konflik dan minta pilihan. Bila bahan hanya mendukung satu contoh, tawarkan versi lebih pendek.

- **Pembuka** menyebut posisi dan perusahaan dengan ejaan yang telah dikonfirmasi. Nyatakan ketertarikan berdasarkan pekerjaan yang dituju.
- **Isi** menghubungkan bukti ke kebutuhan pekerjaan. Pertahankan angka, rentang, mata uang, unit, konteks waktu, dan kontribusi individu sesuai sumber.
- **Penutup** mengajak diskusi secara wajar. Cantumkan kesiapan mulai, relokasi, gaji, atau dokumen tambahan hanya atas konfirmasi pengguna.
- **Bahasa** mengikuti pilihan pengguna. Pertahankan nama resmi, kode lowongan, merek, dan istilah teknis. Hindari terjemahan yang menaikkan senioritas atau mengubah arti jabatan.
- **Privasi** membatasi data pribadi pada informasi yang dipilih untuk surat. Hilangkan skor CV, hasil roasting, temuan internal, ID bukti, dan catatan model dari hasil salinan atau ekspor.

### Contoh draf singkat dari bukti di atas

> Yth. Tim Rekrutmen PT Contoh,
>
> Saya mengajukan lamaran untuk posisi Data Analyst di PT Contoh. Saya tertarik dengan tanggung jawab menyusun laporan berkala dan menjaga kualitas data. Dalam pengalaman saya sebelumnya, saya menyusun laporan penjualan mingguan untuk tim penjualan menggunakan SQL dan Metabase.
>
> Sebelum laporan dibagikan, saya mencocokkan total transaksi dengan rekap cabang. Langkah ini merupakan bagian dari cara saya memeriksa kesesuaian angka yang akan disampaikan kepada tim. Saya ingin menerapkan pengalaman tersebut dalam menyiapkan laporan yang dapat digunakan oleh tim di PT Contoh. Saya berharap dapat berdiskusi lebih lanjut tentang proses pelaporan dan kebutuhan analisis pada posisi ini.
>
> Terima kasih atas waktu dan perhatian Anda.
>
> Hormat saya,  
> Rani Putri

## 5. Kontrak hasil dan aturan editor

**Format respons model** — teks biasa untuk isi utama. Pisahkan paragraf dengan satu baris kosong. Tolak respons kosong, terpotong, penjelasan proses AI, pagar kode, markup HTML aktif, atau struktur yang tidak sesuai. Aplikasi menyimpan versi draf dan referensi sumber sendiri.

Contoh data **satu paragraf di editor** setelah aplikasi memetakan bukti dan memeriksa teks.

```json
{
  "draft_version": 2,
  "paragraph_id": "experience_1",
  "text": "Saya menyusun laporan penjualan mingguan dengan SQL dan Metabase untuk tim penjualan. Sebelum membagikannya, saya mencocokkan total transaksi dengan rekap cabang.",
  "evidence_ids": ["cv_04", "cv_05"],
  "source": "ai",
  "review": "passed"
}
```

1. Cocokkan tiap pernyataan faktual dengan bukti yang diizinkan. Periksa entitas, peran, angka, satuan, tanggal, dan skala tanggung jawab. Jika kecocokan makna meragukan, sorot kalimat untuk ditinjau pengguna. Jangan menandainya otomatis benar hanya karena satu kata cocok.
2. Untuk **Tulis ulang paragraf**, kirim fungsi paragraf, bukti yang relevan, preferensi dan potongan konteks seperlunya. Minta satu paragraf. Validasi ulang sebelum menawarkan perubahan.
3. Tampilkan versi lama dan usulan baru dengan **Terapkan** atau **Batalkan**. Pertahankan paragraf lain persis seperti yang sudah diedit. Sediakan **Urungkan** untuk penggantian terakhir.
4. Bila pengguna mengetik selama AI bekerja, cocokkan versi draf sebelum menerapkan hasil. Jika versinya berubah, tampilkan usulan sebagai alternatif. Gabungkan klik ganda.
5. Bila perusahaan, posisi atau CV berubah, tandai draf lama **Perlu ditinjau**. Minta pengguna memilih apakah akan menyusun ulang memakai sumber baru. Respons lama tidak boleh mengganti draf aktif.

## 6. Validasi akhir dan kegagalan

| Kondisi | Tindakan |
|---|---|
| Identitas tujuan salah, teks kosong, isian belum terisi, fakta tanpa sumber, atau pertanyaan wajib belum terjawab | Tahan status siap. Tunjukkan paragraf terkait, lalu minta koreksi, hapus klaim, atau konfirmasi fakta yang benar. |
| Panjang melampaui target internal | Tawarkan ringkas atau lanjutkan setelah ditinjau. Jika melampaui batas eksplisit lowongan, tampilkan jumlah kata yang harus dikurangi. |
| Respons AI kosong atau terpotong | Ulangi maksimal satu kali secara otomatis per aksi termasuk failover router. Ringkas instruksi atau sesuaikan anggaran keluaran. Hindari menggabungkan potongan antarpercobaan. |
| AI gagal berulang, menolak, atau tidak diizinkan | Pertahankan draf valid sebelumnya atau tawarkan kerangka manual berisi posisi, pengalaman, relevansi, dan penutup. Hentikan percobaan otomatis saat penolakan eksplisit atau izin dicabut. |
| Ekspor gagal | Pertahankan isi editor. Tawarkan ulang format terkait atau salin teks. Cegah unduhan berkas kosong. |

**Aturan ekspor** — gunakan satu versi final yang sama untuk salinan, PDF, dan DOCX. Bentuk berkas di browser. Pertahankan paragraf, aksen, nama, tautan pilihan, dan tanda tangan. Periksa pemenggalan halaman serta hindari tanda tangan terpisah sendirian. Gunakan nama berkas seperti `Cover-Letter_Rani-Putri_Data-Analyst.pdf` dengan karakter nama berkas yang aman. Simpan draf dan sumber hanya dalam memori sesi. Batasi log pada status, durasi, jenis aksi, dan kode kegagalan.

## 7. Kriteria penerimaan

- [ ] Konflik PT A pada formulir dan PT B pada lowongan meminta konfirmasi sebelum pembuatan.
- [ ] Lowongan tanpa deskripsi dapat diproses dalam mode berdasarkan posisi setelah pengguna memilihnya.
- [ ] Python yang hanya tertulis di lowongan tidak muncul sebagai kemampuan pelamar.
- [ ] Pengalaman proyek kampus tetap disebut sebagai proyek kampus setelah diubah ke bahasa Inggris.
- [ ] Istilah “membantu tim” tidak berubah menjadi “memimpin tim”. Angka dan satuan tetap sesuai sumber.
- [ ] Perubahan satu paragraf dapat dibatalkan tanpa kehilangan suntingan pengguna pada paragraf lain.
- [ ] Penolakan atau timeout AI mempertahankan draf yang sudah ada dan menyediakan jalur manual.
- [ ] Salinan, PDF dan DOCX memuat versi final yang sama, termasuk nama dan karakter beraksen, tanpa catatan internal.
