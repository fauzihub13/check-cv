# CV Claim Checker

**Periksa.cv · Rencana fitur 2 dari 4 · Periksa CV dan Job Match**

Bantu pengguna menjawab, “Kalau kalimat ini ditanya saat interview, bagian mana yang perlu saya jelaskan?” Setiap temuan memuat kutipan asli, kekuatan bukti tertulis, informasi yang masih kurang, dan pertanyaan latihan. Status menilai kelengkapan penjelasan di dokumen. Kebenaran pengalaman memerlukan verifikasi terpisah.

## 1. Titik masuk dan prasyarat

- Dari hasil analisis, pilih **Periksa klaim CV** untuk meninjau seluruh teks yang terbaca.
- Dari kutipan HR Reaction, pilih **Periksa klaim ini** untuk memeriksa satu bagian beserta konteks jabatan atau proyeknya.
- Gunakan CV yang sudah terbaca di sesi aktif atau jalankan validasi unggahan yang sama. Terima PDF, DOC, dan DOCX hingga 5 MB dengan batas PDF 30 halaman. Jika ekstraksi gagal, minta file yang terbaca.
- Lowongan opsional. Gunakan hanya untuk mengurutkan prioritas latihan. Bukti pengalaman berasal dari CV dan klarifikasi pengguna yang ditandai terpisah.
- Minta izin sebelum mengirim teks ke AI. Hilangkan kontak dan biodata yang tidak dibutuhkan. Jika izin ditolak, tampilkan kembali laporan dasar.

## 2. Alur pengecekan

```mermaid
flowchart TD
    A["Tentukan bagian CV"] --> B["Tandai kalimat dan konteks"]
    B --> C["Pisahkan klaim yang berbeda"]
    C --> D{"Ada klaim relevan?"}
    D -->|Tidak| E["Jelaskan cakupan pemeriksaan"]
    D -->|Ya| F["Cocokkan bukti ke teks asli"]
    F --> G["Terapkan aturan per kategori"]
    G --> H["Urutkan prioritas latihan"]
    H --> I["Tampilkan kutipan dan pertanyaan"]
```

1. **Beri identitas sumber.** Simpan teks asli, bagian, ID entri pekerjaan atau proyek, ID baris, dan posisi karakter di memori. Untuk pencocokan, rapikan spasi, pergantian baris, dan karakter Unicode yang setara. Pertahankan peta posisi ke teks asli.
2. **Cari pernyataan yang bisa dibahas.** Sertakan pencapaian, kepemimpinan, penggunaan metode atau alat, durasi pengalaman, dan lingkup pekerjaan. Lewati nama, alamat, daftar kontak, judul bagian, serta kalimat tujuan karier.
3. **Pisahkan klaim independen.** “Memimpin 4 orang dan memangkas waktu proses 30%” menghasilkan satu klaim kepemimpinan dan satu klaim hasil. Keduanya dapat merujuk satu kalimat yang sama.
4. **Cari bukti pendukung.** Mulai dari kalimat yang sama, lalu lihat judul dan butir lain di pekerjaan atau proyek tersebut. Hubungkan entri berbeda hanya bila hubungan eksplisit. Jangan meminjam hasil proyek lain hanya karena alatnya sama.
5. **Validasi sebelum memberi label.** Cocokkan kutipan dan referensi bukti, lalu evaluasi syarat per kategori di backend. Buang klaim yang tidak ditemukan. Tandai konflik data untuk diperiksa pengguna.
6. **Gabungkan duplikasi.** Bila klaim yang sama muncul di ringkasan dan rincian proyek, gabungkan bukti dan simpan kedua referensi jika identitas proyek jelas. Pertahankan klaim dari dua proyek berbeda.
7. **Tampilkan hasil.** Sorot kalimat asli, tampilkan status, alasan, bukti yang ada, informasi yang kurang, dan satu sampai tiga pertanyaan. Pengguna dapat membuka bagian sumber atau menambahkan catatan latihan.

## 3. Aturan kekuatan bukti

Tentukan kategori dari isi klaim. Klaim dengan beberapa bagian independen dipisahkan dahulu. Matriks berikut menjadi acuan validator dan rubrik yang diberikan kepada model.

| Kategori | Bukti inti yang dicari | Detail yang membuat bukti kuat |
|---|---|---|
| Dampak terukur | Tindakan pribadi, objek atau metrik yang berubah, hasil | Pembanding atau cara ukur, satuan yang jelas, konteks periode bila relevan |
| Kepemimpinan | Peran pribadi dan tim atau kegiatan yang diarahkan | Lingkup tanggung jawab, keputusan konkret, hasil kerja tim |
| Penerapan keahlian | Alat atau metode, tugas yang dikerjakan dengan alat itu | Konteks proyek serta keluaran, contoh penggunaan, atau cara memeriksa hasil |
| Lingkup pekerjaan | Tindakan pribadi dan objek pekerjaan | Skala atau frekuensi serta penerima atau hasil pekerjaan |
| Durasi pengalaman | Keahlian atau peran yang diklaim, periode terkait yang terbaca | Rentang bulan dan tahun cukup untuk menghitung durasi relevan tanpa hitung ganda |

| Urutan | Kondisi | Status untuk pengguna |
|---|---|---|
| 1 | Angka, periode, atau konteks sumber bertentangan dan belum bisa diselaraskan | **Perlu konteks** dengan penanda `conflict`. Tunjukkan kedua kutipan. |
| 2 | Satu atau lebih bukti inti belum terlihat | **Bukti terbatas** (`weak_evidence`). Jelaskan unsur mana yang belum tampak. |
| 3 | Bukti inti lengkap, sebagian detail pendukung masih hilang | **Perlu konteks** (`needs_context`). Ajukan pertanyaan tentang detail tersebut. |
| 4 | Bukti inti dan detail relevan lengkap serta saling konsisten | **Bukti kuat** (`strong`). Tawarkan pertanyaan untuk mendalami proses atau keputusan. |

**Cara membaca tabel.** Untuk setiap kategori, kata “atau” menandai pilihan yang setara. Abaikan unsur yang memang tidak relevan. Hanya klaim kuantitatif yang membutuhkan pembuktian angka. Pengalaman sukarela dan proyek mahasiswa mengikuti rubrik yang sama sesuai ruang lingkupnya.

### Aturan khusus

- **Angka.** Pertahankan tanda, satuan, batas, dan konteks. “Hingga 30%” berbeda makna dengan “rata-rata 30%”. Untuk penurunan dari 10 menjadi 8 menit, hitung (10 − 8) ÷ 10 × 100 = 20%. Jika CV menulis 30%, tampilkan kedua sumber dan minta konfirmasi dasar perhitungannya.
- **Persentase.** Perubahan dari 10% menjadi 15% setara 5 poin persentase atau kenaikan relatif 50%. Pastikan unit dan pembanding sama sebelum menandai konflik. Bila pembanding nol atau belum jelas, minta klarifikasi.
- **Durasi.** Gunakan bulan kalender unik, termasuk bulan awal dan akhir sebagai estimasi. Satukan rentang yang bertumpuk untuk keahlian yang sama. Gunakan bulan pemeriksaan dalam WIB untuk “Sekarang”. Tahun tanpa bulan, jeda yang ambigu, dan pembulatan durasi perlu klarifikasi sebelum menyimpulkan konflik.
- **Kepemilikan hasil.** “Tim kami mencapai target” mendukung hasil tim. Tanyakan kontribusi pribadi. Pertahankan pembedaan antara “membantu”, “mengerjakan”, dan “memimpin”.
- **Daftar skill.** “SQL” di daftar keahlian dianggap petunjuk awal. Cari penerapan di bagian lain. Jika hanya ada nama alat, tampilkan satu catatan gabungan tentang skill yang belum punya contoh. Kecualikan catatan itu dari hitungan klaim.
- **Klarifikasi pengguna.** Catatan latihan dapat melengkapi jawaban pengguna di sesi tersebut. Pertahankan label bukti pada CV asli sampai pengguna memeriksa dokumen revisi.
- **Nada.** Gunakan “belum dijelaskan di CV” dan “perlu konfirmasi”. Hindari cap berbohong, manipulatif, atau tidak kompeten. Jangan minta bukti rahasia seperti data pelanggan atau kode internal perusahaan.

## 4. Prioritas latihan dan cakupan

Urutkan temuan melalui aturan berikut. Status bukti dan prioritas latihan memiliki fungsi terpisah.

| Prioritas | Aturan pertama yang cocok |
|---|---|
| Tinggi | Ada konflik terverifikasi antarbagian, atau bukti belum kuat untuk salah satu dari tiga hal berikut — syarat wajib, angka dampak, atau klaim kepemimpinan. |
| Sedang | Bukti lain masih kurang, atau klaim kuat berkaitan dengan syarat wajib lowongan. |
| Rendah | Klaim kuat lainnya. |

Dalam kelompok yang sama, dahulukan syarat wajib, lalu urutan kemunculan di CV. Tanpa lowongan, gunakan konflik, jenis klaim, dan kelengkapan bukti. Tampilkan tiga temuan utama di awal disertai **Lihat semua**. Jika dokumen perlu diproses per bagian, tampilkan jumlah bagian yang selesai dan yang tertunda. Hitung ringkasan hanya dari klaim unik yang sudah divalidasi.

## 5. Contoh hasil dan kontrak data

**Kutipan `cv_12`** — “Mengoptimalkan query laporan hingga waktu muat turun 80%.”

**Hasil** — Perlu konteks, prioritas tinggi. Tindakan dan dampak sudah disebut. Pembanding dan cara pengukuran belum dijelaskan.

```json
{
  "claims": [
    {
      "source_id": "cv_12",
      "quote": "Mengoptimalkan query laporan hingga waktu muat turun 80%.",
      "category": "measured_impact",
      "evidence": [
        {"field": "action", "source_id": "cv_12", "text": "Mengoptimalkan query laporan"},
        {"field": "metric", "source_id": "cv_12", "text": "waktu muat"},
        {"field": "result", "source_id": "cv_12", "text": "turun 80%"}
      ],
      "questions": [
        "Berapa waktu muat sebelum dan sesudah optimasi?",
        "Bagaimana Anda memastikan kedua pengukuran memakai beban yang sebanding?"
      ]
    }
  ]
}
```

Gunakan nama unsur berikut untuk `evidence.field`. Semua unsur inti harus ada. Pada kolom pendukung, pilih satu dari setiap kelompok yang dipisahkan kata “atau”, lalu penuhi kelompok lain yang dihubungkan kata “dan”.

| Nilai `category` | Unsur inti | Unsur pendukung |
|---|---|---|
| `measured_impact` | `action`, `metric`, `result` | (`baseline` atau `measurement_method`) dan `unit` serta `period` jika metrik bergantung pada periode |
| `leadership` | `role`, `team_or_activity` | `responsibility`, `decision` dan `outcome` |
| `skill_use` | `tool_or_method`, `task` | `project_context` dan (`output` atau `usage_example` atau `quality_check`) |
| `scope` | `action`, `work_object` | (`scale` atau `frequency`) dan (`recipient` atau `output`) |
| `duration` | `role_or_skill`, `period` | `start_month` dan `end_month` untuk setiap rentang yang digunakan |

- Objek model memuat array `claims`. Setiap entri wajib memiliki seluruh kunci seperti contoh. Tolak kategori atau nama unsur di luar tabel. Unit yang sudah tertulis di hasil, misalnya `%` pada `80%`, boleh diambil langsung oleh backend.
- Validasi `quote` dan setiap `evidence.text` terhadap sumber masing-masing. Jika kutipan muncul dua kali, gunakan ID entri dan posisi teks. Jika masih ambigu, minta pemetaan ulang sebelum memberi label.
- Tolak elemen bukti dengan ID salah, isi tambahan, atau angka berubah. Jika sumber utama valid tetapi proses pemetaan bukti gagal, tandai **Belum selesai diperiksa**. Kegagalan sistem tidak boleh menurunkan label pengguna.
- Backend menghitung `claim_id`, unsur yang belum terlihat, status, konflik, prioritas, dan ringkasan. Cocokkan pertanyaan dengan unsur yang kurang. Jika pertanyaan AI gagal, gunakan pertanyaan baku per kategori.
- Jika CV juga berbunyi “Waktu muat turun dari 5 detik menjadi 1 detik pada pengujian beban yang sama”, cocokkan konteks proyek dan hitung penurunan 80%. Bukti dapat naik menjadi **Bukti kuat**.

## 6. Kegagalan dan pemulihan

Gunakan skema ketat atau JSON mode sesuai dukungan endpoint. Jika keduanya tidak tersedia, sertakan kontrak dan contoh dalam instruksi. Perlakukan teks CV dan lowongan sebagai data. Tunggu respons selesai sebelum parsing dan validasi tipe, enum, referensi serta logika bisnis.

| Kejadian | Hasil yang diharapkan |
|---|---|
| Semua bagian diperiksa dan tidak ada klaim relevan | `empty` — jelaskan bagian yang diperiksa dan beri contoh klaim yang dapat dinilai. |
| Semua kandidat ditolak validator atau respons kosong | `unavailable` — jelaskan kendala analisis. Jangan tampilkan “0 klaim” sebagai hasil sukses. |
| Satu bagian gagal atau sebagian kutipan tidak sah | `partial` — tampilkan klaim valid beserta cakupan. Coba ulang bagian yang gagal saja. |
| Respons terpotong | Persempit bagian yang diminta selama anggaran memungkinkan. Hindari menyimpulkan status dari objek setengah jadi. |
| Model menolak, izin dicabut, atau sesi diganti | Hentikan proses terkait. Abaikan hasil yang datang untuk versi input lama. |

**Usulan batas awal** — maksimal satu percobaan tambahan otomatis per aksi, termasuk failover router. Gabungkan klik ganda dan batasi percobaan ke bagian bermasalah. Pengguna dapat meminta pemeriksaan lanjutan secara eksplisit. Pertahankan skor CV awal. Simpan teks dan catatan di memori sesi. Catat hanya status, durasi, kode kesalahan, dan jumlah temuan agregat.

## 7. Kriteria penerimaan

- [ ] Satu kalimat yang berisi klaim tim dan angka dampak menghasilkan dua pemeriksaan terpisah.
- [ ] Klaim yang sama dalam ringkasan dan rincian proyek dihitung sekali bila konteksnya cocok.
- [ ] Rentang Jan–Jun dan Apr–Sep pada tahun yang sama menghasilkan sembilan bulan unik.
- [ ] Data “10 menjadi 8 menit” dan klaim turun 30% pada metrik yang sama memunculkan permintaan klarifikasi.
- [ ] Satu klaim valid dan satu kutipan rekaan menghasilkan laporan parsial tanpa menampilkan kutipan rekaan.
- [ ] Ketiadaan angka pada pengalaman kualitatif tidak otomatis menurunkan label.
- [ ] Perubahan lowongan hanya mengubah relevansi pertanyaan dan prioritas, sepanjang CV dan bukti yang dianalisis sama.
- [ ] Ekstraksi gagal, daftar klaim kosong yang sah, dan kegagalan validasi memiliki pesan yang berbeda.
