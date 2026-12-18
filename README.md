# Periksa CV

Aplikasi Bahasa Indonesia untuk menilai kualitas CV dan mencocokkan CV dengan lowongan. Kedua analisis dapat digunakan tanpa akun dengan dokumen PDF, DOC, atau DOCX hingga 5 MB.

## Menjalankan aplikasi

Butuh Node.js 24+ dan MySQL 8.0.16+ dengan InnoDB. Frontend menggunakan Next.js App Router dan TypeScript. Express melayani frontend dan API pada alamat yang sama.

```sh
npm ci
cp .env.example .env
```

Buat database dan pengguna khusus aplikasi di MySQL. Untuk instalasi lokal, ganti placeholder kata sandi dengan nilai acak sebelum menjalankan SQL berikut.

```sql
CREATE DATABASE periksa_cv CHARACTER SET utf8mb4;
CREATE USER 'periksa_cv'@'localhost' IDENTIFIED BY '<kata-sandi-acak>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES
  ON `periksa\_cv`.* TO 'periksa_cv'@'localhost';
```

Isi `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` di `.env`. Tabel dibuat otomatis saat aplikasi, seeder, atau migrasi pertama kali dijalankan.

- Untuk MySQL lokal di macOS atau Linux, isi `DB_SOCKET` sesuai hasil `SELECT @@socket;` agar aplikasi memakai soket Unix.
- Untuk TCP, kosongkan `DB_SOCKET` dan atur `DB_HOST` serta `DB_PORT`. Untuk server jarak jauh, gunakan `DB_SSL=true` dengan sertifikat tepercaya dan akun MySQL yang diizinkan dari host aplikasi.

Untuk instalasi baru, siapkan akun di bagian [Admin dan penyedia AI](#admin-dan-penyedia-ai). Jika sudah memiliki data SQLite, lakukan migrasi dahulu.

```sh
npm run dev
```

Buka http://127.0.0.1:3000. Skor dan saran dasar langsung tersedia.

### Ekstraksi PDF dan OCR di server

Pasang Poppler dan Tesseract 5 beserta data bahasa Indonesia dan Inggris pada host yang menjalankan Node.js. Untuk Debian atau Ubuntu gunakan perintah berikut.

```sh
sudo apt-get update
sudo apt-get install -y poppler-utils tesseract-ocr tesseract-ocr-ind tesseract-ocr-eng
```

Di macOS gunakan `brew install poppler tesseract tesseract-lang`. Pastikan pengguna yang menjalankan service punya akses ke semua perintah berikut dan daftar bahasa mencakup `ind` serta `eng`.

```sh
command -v pdfinfo pdftotext pdftoppm tesseract
tesseract --list-langs
npm run test:unit
```

PDF.js membaca teks dan isian formulir. Poppler mencoba halaman dengan teks minim atau rusak. Untuk halaman yang masih memerlukan OCR, server merender satu per satu dalam skala abu-abu dan menjalankan Tesseract melalui stdin/stdout. PDF maksimal 30 halaman, termasuk maksimal 5 halaman yang memerlukan OCR. Dokumen melebihi batas OCR ditolak. DOC dan DOCX menggunakan word-extractor dengan pembacaan XML tambahan untuk DOCX. Untuk Word berisi gambar, ekspor ke PDF terlebih dahulu.

Setiap proses Node.js menjalankan satu tugas OCR dengan `OMP_THREAD_LIMIT=1`, maksimal 5 dokumen menunggu, batas tunggu 45 detik dan batas eksekusi 45 detik per dokumen. Gunakan satu proses pada VPS kecil. Atur timeout reverse proxy agar mencakup antrean, OCR, dan analisis AI bila aktif (misalnya 240 detik). Jika alat sistem belum tersedia, dokumen teks tetap dapat diproses. Uji integrasi OCR dilewati bila alat atau data bahasa tidak tersedia.

Server mendeteksi kolom `analysis_logs.extraction` saat startup. Pada tabel lama tanpa kolom itu, statistik ekstraksi disimpan bersama rincian AI di JSON `ai_attempts`. Tidak perlu migrasi atau hak `ALTER`. Log mencatat metode, jumlah kata dan karakter, serta statistik OCR tanpa isi CV. Jika roasting dipilih, server menyimpan sementara teks di RAM maksimal 60 detik untuk token sekali pakai, hingga 50 permintaan per proses. Jika token tidak tersedia, browser mengunggah ulang file.

## Migrasi dari SQLite

1. Hentikan server lama dan cadangkan direktori data. Pertahankan `PROVIDER_ENCRYPTION_KEY` yang lama di `.env`.
2. Siapkan database MySQL kosong dan isi konfigurasi koneksi di atas.
3. Jalankan `npm run migrate:sqlite`. Sumber bawaan adalah `data/app.sqlite` atau `app.sqlite` dalam `DATA_DIR` lama. Lokasi lain bisa diberikan dengan `npm run migrate:sqlite -- /lokasi/app.sqlite`.
4. Periksa jumlah data yang dilaporkan, lalu jalankan aplikasi. Gunakan akun admin lama. Menjalankan seeder kembali akan mengganti kredensial dan mengakhiri semua sesi.

Migrasi membuka SQLite hanya untuk dibaca. Akun, hash sesi, waktu kedaluwarsa, dan konfigurasi model beserta kunci terenkripsi disalin dalam satu transaksi MySQL. Migrasi dibatalkan jika tabel tujuan sudah berisi data atau kunci model gagal didekripsi.

## Build dan produksi

```sh
npm run build
npm start
```

Next.js mengekspor halaman publik dan admin ke `out/`. Sertakan direktori ini bersama `src/` dan dependensi aplikasi saat deployment. Jalankan ulang build dan mulai ulang server setelah mengubah frontend. Express membaca HTML hasil build saat mulai untuk menetapkan kebijakan eksekusi skrip tiap halaman.

Komponen bersama berada di `app/_components/`, alur pemeriksaan di `app/_analysis/`, contoh dan FAQ di `app/_guide/`, serta panel admin di `app/admin/`. Gunakan `app/globals.css` untuk tema dan kontrol bersama. Gaya tiap fitur berada di direktori fiturnya.

## Admin dan penyedia AI

1. Isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `.env`. Gunakan kata sandi unik sepanjang 12–128 karakter.
2. Buat kunci dengan `openssl rand -hex 32` dan simpan hasilnya sebagai `PROVIDER_ENCRYPTION_KEY`.
3. Jalankan `npm run seed:admin`. Seeder menyiapkan satu akun admin dan mengakhiri sesi lama setiap kali dijalankan. Hapus `ADMIN_PASSWORD` dari lingkungan runtime setelah seeding.
4. Mulai ulang aplikasi agar konfigurasi enkripsi dibaca, lalu masuk di http://127.0.0.1:3000/admin.
5. Tambahkan protokol, URL dasar API HTTPS, ID model, kunci API, dan prioritas. Gunakan basis seperti `https://api.openai.com/v1` atau `https://api.anthropic.com/v1`. Aplikasi menambahkan `/chat/completions` atau `/messages`.

Model aktif dicoba dari angka prioritas terkecil dalam batas waktu total 120 detik, dengan minimal 60 detik untuk satu percobaan agar model reasoning sempat menyelesaikan penilaian. Khusus penyedia di `api.subq.ai`, aplikasi mengirim `reasoning_effort: low` (bawaan Savant adalah `high`) agar penilaian reasoning tetap cepat. Pengguna memilih sendiri apakah teks CV dan lowongan boleh dikirim ke penyedia. Skor dengan AI memakai bobot 40% aturan dan 60% AI. Jika semua penyedia gagal atau waktu habis, aplikasi mengembalikan skor dan saran berbasis aturan. File CV dan laporan diproses dalam memori. MySQL menyimpan akun, sesi, dan konfigurasi penyedia. Kunci API dienkripsi dengan AES-256-GCM.

Untuk penggunaan di server, gunakan HTTPS melalui reverse proxy dengan `NODE_ENV=production`. Cadangkan database MySQL dan simpan kunci enkripsi secara terpisah. Jika memakai `TRUST_PROXY_HOPS`, sesuaikan jumlah hop dengan topologi proxy.

### Reaksi HR

Aktifkan minimal satu model di admin dan gunakan konfigurasi AI di atas. Tidak perlu tabel, kunci, atau layanan tambahan. Setelah mengganti kode backend, mulai ulang proses Node.js. Untuk produksi, bangun ulang frontend dengan `npm run build` sebelum `npm start`.

Tab **Reaksi HR** tersedia pada hasil Periksa CV dan Job Match saat AI tersedia, termasuk ketika skor utama menggunakan aturan. Pengguna memberi izin terpisah untuk setiap aksi. Tanpa deskripsi tugas atau kualifikasi yang terbaca, pengguna dapat memilih **Pakai mode umum**. Reaksi merupakan simulasi yang tidak memengaruhi skor dan PDF utama.

- Form mengirim `hr=true` ke `POST /api/analyze` untuk meminta token sesi. Teks dan hasil reaksi berada dalam RAM proses, maksimal 50 sesi dan 15 menit tanpa aktivitas. Reset atau menutup halaman memicu `DELETE /api/hr-session`. Sesi dapat berakhir lebih awal saat kapasitas penuh atau proses dimulai ulang. Browser dapat mengirim ulang file yang masih dipilih setelah HTTP 410.
- `POST /api/hr-reaction` menerima multipart `consent=true`, `mode=review|match`, dan token sesi atau file `cv` dengan `job` untuk mode lowongan. Token terikat ke satu versi input. Jangan mencatat token, isi permintaan, atau respons di proxy. Jika menjalankan beberapa proses, gunakan afinitas sesi agar percobaan ulang bisa memakai hasil parsial.
- Satu aksi memulai hingga tiga panggilan AI paralel, satu per perspektif yang belum tersedia. Setiap peran mendapat maksimal 40 potongan CV tersaring dengan total 6.000 karakter dan fokus penilaian tersendiri. Biaya token dan jumlah permintaan per menit dapat meningkat karena sebagian konteks dikirim beberapa kali. Dalam batas waktu 120 detik, satu panggilan tambahan dapat memperbaiki semua peran yang gagal sekaligus, kecuali yang ditolak eksplisit oleh penyedia. Batas ini juga mencakup penggantian format atau penyedia.
- Validator membandingkan angka dan satuan serta mengenali penulisan durasi yang setara seperti `1.5 months` dan `1,5 bulan`. Untuk istilah atau durasi, validator dapat melengkapi kutipan dari satu potongan pendukung yang jelas dalam pengalaman atau proyek yang sama. Jika bukti tetap kurang, `issues` berisi kode `facts` dan `factIssues` menunjukkan kolom serta jenis fakta yang perlu diperbaiki tanpa menyertakan teks yang ditolak.
- Browser meminta `Accept: application/x-ndjson`. Setiap baris memuat kumpulan kartu yang sudah lolos validasi. Teks CV dikirim pada baris pertama dan baris terakhir memiliki `done: true`. Nonaktifkan buffering respons di proxy untuk endpoint ini agar kartu pertama muncul segera. Klien yang meminta JSON biasa tetap menerima satu laporan akhir. Pemeriksaan otomatis tidak menjamin seluruh informasi pribadi atau kekeliruan model terdeteksi.
- Panel log menampilkan status, durasi, jumlah perspektif dan kode kegagalan. Catatan revisi hanya ada di halaman pengguna.

## Pengujian

Siapkan MySQL lokal untuk tes. Secara bawaan tes terhubung ke `127.0.0.1:3306` sebagai `root` tanpa kata sandi. Gunakan `.env.test.local` untuk mengatur akun pengujian terpisah melalui `TEST_DB_USER`, `TEST_DB_PASSWORD`, `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_SOCKET`, dan `TEST_DB_SSL`. Akun tes perlu hak membuat dan menghapus database berawalan `periksacvtest`, membuat tabel dan relasi, serta membaca dan mengubah isinya. Nama database dibuat acak untuk tiap pengujian. Tes mengabaikan `DB_NAME` aplikasi.

```sh
npx playwright install chromium
npm test
```

`npm test` membangun frontend, menguji migrasi serta seeder, lalu menjalankan Playwright. Jalankan `npm run test:db` untuk menguji migrasi dan seeder saja. Suite menyiapkan server dan database sementara serta penyedia AI lokal tiruan. Alurnya mencakup analisis CV, pencocokan lowongan, validasi file, navigasi keyboard, tampilan ponsel, akses admin, pengelolaan model, dan fallback AI.

Alur unggah dan struktur laporan mengacu pada pola penggunaan di [Enhancv](https://enhancv.com/resources/resume-checker/) dan [Cake](https://www.cake.me/ai-resume-checker). Format permintaan model mengikuti [OpenAI Chat Completions](https://developers.openai.com/api/reference/resources/chat) dan [Anthropic Messages](https://platform.claude.com/docs/en/api/messages).
