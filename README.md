# Periksa CV

Aplikasi Bahasa Indonesia untuk menilai kualitas CV dan mencocokkan CV dengan lowongan. Kedua analisis dapat digunakan tanpa akun dengan dokumen PDF, DOC, atau DOCX hingga 5 MB.

## Menjalankan aplikasi

Butuh Node.js 24 atau lebih baru. Frontend menggunakan Next.js App Router dan TypeScript. Express melayani frontend dan API pada alamat yang sama.

```sh
npm ci
cp .env.example .env
npm run dev
```

Buka http://127.0.0.1:3000. Skor dan saran dasar langsung tersedia. PDF hasil pindai perlu dikonversi menjadi dokumen dengan teks yang dapat disalin terlebih dahulu.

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

Model aktif dicoba dari angka prioritas terkecil dalam batas waktu total 24 detik. Pengguna memilih sendiri apakah teks CV dan lowongan boleh dikirim ke penyedia. Skor dengan AI memakai bobot 40% aturan dan 60% AI. Jika semua penyedia gagal atau waktu habis, aplikasi mengembalikan skor dan saran berbasis aturan. File CV dan laporan diproses dalam memori. SQLite menyimpan akun, sesi, dan konfigurasi penyedia. Kunci API dienkripsi dengan AES-256-GCM.

Untuk penggunaan di server, gunakan HTTPS melalui reverse proxy dengan `NODE_ENV=production`. Simpan `DATA_DIR` dan kunci enkripsi di lokasi persisten. Jika memakai `TRUST_PROXY_HOPS`, sesuaikan jumlah hop dengan topologi proxy.

## Pengujian

```sh
npx playwright install chromium
npm test
```

`npm test` membangun frontend sebelum menjalankan Playwright. Suite menyiapkan server dan database sementara serta penyedia AI lokal tiruan. Alurnya mencakup analisis CV, pencocokan lowongan, validasi file, navigasi keyboard, tampilan ponsel, akses admin, pengelolaan model, dan fallback AI.

Alur unggah dan struktur laporan mengacu pada pola penggunaan di [Enhancv](https://enhancv.com/resources/resume-checker/) dan [Cake](https://www.cake.me/ai-resume-checker). Format permintaan model mengikuti [OpenAI Chat Completions](https://developers.openai.com/api/reference/resources/chat) dan [Anthropic Messages](https://platform.claude.com/docs/en/api/messages).
