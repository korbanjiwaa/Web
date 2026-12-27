# SleepTrack UAP Final – integrasi Modul 1–6
Bima Satryo Wicaksono (202410370110286) & Julianda Wardojo (202410370110416)

Project ini melanjutkan ZIP Modul 6 pengguna (SDK 58), lalu mengembalikan fitur terpisah dari Modul 1, codelab Modul 2, Modul 3 dan Modul 4. Modul 5 dan 6 tetap dipertahankan.

## Pemetaan kode
| Modul | Materi | File / cara demo |
|---|---|---|
| 1 | Custom function, loop, type, array of objects, inline & external style | src/lib/sleep-stats.ts, src/lib/entries.ts, src/styles/home.ts, dashboard.tsx; input 22:00 dan 06:00 = 480 menit |
| 2 | useState, useEffect, useContext, Stack, push/back/navigate/replace, dynamic + catch-all route | src/contexts/ThemeContext.tsx, AuthContext.tsx, src/app/_layout.tsx, detail/[id].tsx, guide/[...slug].tsx; ubah tema, buka detail riwayat dan topik panduan |
| 3 | External fetch, interface, object, custom/prebuilt async, .then(), resolve(), reject() | src/lib/weather.ts, src/components/WeatherPanel.tsx; data saat buka dashboard, refresh, error tanpa internet |
| 4 | AsyncStorage, Supabase, SecureStore, AuthContext, protected route, RLS | src/lib/supabase.ts, secure-chunks.ts, AuthContext.tsx, _layout.tsx, supabase.sql; login, logout, restart, 2 akun |
| 5 | GPS, kamera, document picker, haptics, penyimpanan foto | dashboard.tsx, src/lib/photo-storage.ts |
| 6 | Notifikasi instan/jadwal/batal, payload, listener, push token, routing | src/app/notifications.tsx, _layout.tsx, src/lib/notification-routing.ts, notifications.ts |

## Setup
1. Ekstrak ZIP. Buka folder SleepTrack_UAP_Final yang berisi package.json.
2. Isi .env dari .env.example dengan URL/publishable/anon key Supabase milik kelompok (jangan service_role).
3. Supabase SQL Editor: jalankan supabase.sql versi final. Skrip menambah kolom untuk kompatibilitas skema Modul 4 dan 5/6, mempertahankan data sebelumnya. Disarankan backup sebelum migrasi; belum diuji pada database proyek nyata. Migrasi wajib sebelum demo mode akun.
4. npm ci
5. npx expo start --go --clear
6. Pilih mode lokal untuk demo tanpa akun. Login lagi jika sebelumnya memakai versi yang menyimpan sesi tanpa SecureStore. Web memakai sesi memori; validasi SecureStore wajib di HP.
7. Build APK: npx eas-cli@latest login; npx eas-cli@latest init; npx eas-cli@latest build -p android --profile preview. Untuk remote notification, konfigurasi FCM dan Expo sesuai README.md.

## Urutan live demo
1. Sebelum login: tampilkan login; coba mode lokal atau login Supabase.
2. Ubah tema. Input nama (opsional), tanggal (YYYY-MM-DD), jam tidur 22:00 dan jam bangun 06:00, kualitas dan mood, catatan. Simpan.
3. Lihat riwayat dan detail. Edit lalu simpan. Buka panduan, pilih topik Catatan/Penyimpanan dan kembali.
4. Tutup/buka ulang untuk membuktikan local storage atau sesi SecureStore. Untuk data akun, login dua akun dan pastikan tidak silang.
5. Ambil cuaca terbaru. Matikan koneksi untuk uji error tanpa menyebabkan catatan hilang.
6. Di HP, minta izin GPS, dokumen, kamera; simpan foto. Uji getaran sukses.
7. Buka Notifikasi & pengingat, pilih Bangun, jadwalkan 10 detik, tunggu dan ketuk pemberitahuan. Uji pembatalan. Remote push mengikuti README.md.
8. Keluar; layar dashboard dan detail dilindungi Stack.Protected.

## Tests
`npm run lint`, `npx tsc --noEmit`, `node --experimental-strip-types --test tests/*.test.mjs`.
Tes otomatis bukan bukti pengujian pada HP/Supabase/FCM dan bukan APK. Tautan APK aktual baru bisa dibuat setelah EAS build.
