# SleepTrack — UAP Pemrograman Mobile
Bima Satryo Wicaksono (202410370110286)
Julianda Wardojo (202410370110416)

## Run
1. Ekstrak ZIP, buka folder proyek di VS Code.
2. Salin .env.example menjadi .env. Isi URL dan publishable/anon key Supabase milik kelompok, jalankan supabase.sql versi final di SQL Editor setelah backup, termasuk bila sudah ada tabel/policy. Jangan masukkan service_role key.
3. npm ci
4. npx expo start --go --clear (atau --tunnel jika diperlukan).
5. Uji pada HP fisik. Mode lokal dapat dipakai tanpa Supabase. Untuk login/daftar harus mengonfigurasi Supabase dan konfirmasi email bila diaktifkan.

## Build APK standalone
1. npx eas-cli@latest login
2. npx eas-cli@latest init
3. Pastikan variabel publik Supabase tersedia di environment build. Konfigurasi Firebase FCM sesuai README bila ingin menguji remote notification.
4. npx eas-cli@latest build -p android --profile preview
5. Unduh APK dan instal di Android. Uji login, CRUD, restart, izin, notifikasi.
6. Salin tautan unduhan APK yang benar-benar dapat diakses publik. Buat QR dari tautan tersebut dan masukkan pada slide terakhir. Uji dengan perangkat lain sebelum mengumpulkan.

## Demo (maks. 4 menit)
0:00–0:40: pembukaan, masalah dan solusi. Bima.
0:40–1:25: login/register atau mode tamu, tambah catatan 22:00–06:00, durasi 8 jam, edit/hapus. Bima.
1:25–2:10: riwayat, penyimpanan setelah restart, akses data milik akun, cuaca Malang. Julianda.
2:10–3:15: GPS/kamera/dokumen/haptics; notifikasi lokal, pilih Bangun, jadwal 10 detik lalu ketuk notifikasi. Julianda.
3:15–3:45: dua mode akses, keamanan RLS, arsitektur dan link APK.
3:45–4:00: penutup dan ajakan mencoba. Jika demo perlu waktu lebih, pastikan isi presentasi tetap <=4 menit.

## Catatan validasi
Tujuh pengujian otomatis fungsi durasi, rata-rata, pemetaan JSON cuaca, error, SecureStore dan routing notifikasi tersedia di tests/. Jalankan node --experimental-strip-types --test tests/*.test.mjs.
Lint, TypeScript, tujuh tes otomatis dan ekspor bundle Android telah lulus. APK belum dibuat. Tes fisik dan layanan cloud belum dinyatakan lulus. Jalankan npm run lint dan npx tsc --noEmit setelah dependensi terinstal.
Aplikasi punya mode tamu dan akun terautentikasi; belum memiliki dashboard admin. RLS membatasi akses antar pengguna.
