# SleepTrack UAP Final - Modul 1 sampai 6

Baca **docs/INTEGRASI_MODUL_1-6.md** terlebih dahulu. Jalankan ulang supabase.sql versi final sebelum login cloud. Versi ini menggunakan SecureStore pada HP; sesi lama dapat memerlukan login ulang. Panduan di bawah masih berlaku untuk penyiapan Modul 6 dan remote notification.

# SleepTrack — DEMO Modul 6 (Expo SDK 58)

Proyek ini melanjutkan SleepTrack Modul 5 yang diberikan. Fitur login/register Supabase,
CRUD catatan tidur, mode lokal, kamera, GPS, pemilih dokumen, penyimpanan foto,
dan haptics tetap ada. Modul 6 menambahkan layar Notifikasi & pengingat serta tujuan
pengingat tidur dan bangun. Tidak ada token palsu atau simulasi pengiriman push.

## 1. Menjalankan demo lokal di Windows / VS Code

1. Ekstrak ZIP. Buka folder SleepTrack_DEMO_Modul6 (yang berisi package.json).
2. Buka Terminal VS Code (Ctrl + `), gunakan Node.js yang kompatibel dengan SDK 58.
3. Jalankan:

```powershell
npm ci
npx expo start --go --clear
```

4. Scan QR dengan Expo Go yang kompatibel SDK 58 di HP. Pastikan HP dan PC satu jaringan.
5. Pilih **Coba mode lokal (tanpa akun)**, lalu **Notifikasi & pengingat**.
   Bisa juga membuka notifikasi langsung dari halaman login.

Jika jaringan bermasalah, coba `npx expo start --go --tunnel`. Untuk pengujian notifikasi,
gunakan HP fisik, bukan web.

**Supabase:** untuk mempertahankan login/register dan data online sebelumnya,
salin file .env dari SleepTrack Modul 5 ke root proyek ini. Alternatifnya, buat .env
dari .env.example dan masukkan URL serta publishable/anon key Supabase milikmu.
Jangan gunakan service_role key. SQL setup sebelumnya disertakan sebagai supabase.sql.
Jalankan SQL tersebut jika tabel dan bucket belum ada. Mode lokal tetap dapat digunakan
tanpa .env. Catatan lokal yang tersimpan di Expo Go tidak otomatis ikut pindah ke development build.

## 2. Urutan penilaian lokal (5%) dan routing (15%)

| No | Aksi di HP | Hasil yang harus terlihat |
|---|---|---|
| 1 | Periksa / minta izin; pilih Allow | Status izin diberikan |
| 2 | Pilih Tidur > Kirim sekarang | Notifikasi muncul tanpa menunggu, data screen=bedtime |
| 3 | Ketuk notifikasi | Layar Pengingat tidur terbuka |
| 4 | Kembali ke Notifikasi; pilih Bangun > 10 detik > Jadwalkan | ID tampil di daftar jadwal; setelah 10 detik notifikasi muncul |
| 5 | Ketuk notifikasi Bangun | Layar Pengingat bangun terbuka |
| 6 | Jadwalkan dua notifikasi 30 dan 60 detik, batalkan salah satu ID | Hanya jadwal yang dipilih hilang; lainnya tetap ada |
| 7 | Jadwalkan 10–30 detik, tekan Home HP, tunggu lalu ketuk | Background: aplikasi aktif dan menuju layar sesuai payload |
| 8 | Jadwalkan 30 detik, tutup aplikasi dari recent apps dan ketuk notifikasi | Cold start: respons terakhir dibaca dan tujuan terbuka jika OS/client mendukung kondisi ini |
| 9 | Pilih Beranda dan kirim, lalu ketuk | Beranda terbuka |
| 10 | Kembali ke Notifikasi, lihat Penerima notifikasi | JSON notification received dan response terakhir terlihat |

Untuk cold start yang paling representatif gunakan development build, bukan Expo Go,
dan jangan Force Stop dari Settings (Android dapat membatalkan alarm/penerimaan push).
Pada development build, Metro harus tersedia untuk memuat JavaScript.
Jangan samakan penutupan aplikasi dari recent apps dengan force stop.
Daftar jadwal dapat di-refresh manual. Pengiriman aktual dipengaruhi izin, pengaturan
channel, penghemat baterai, dan kebijakan sistem operasi.

## 3. Remote push token (5%) dan remote notification (10%) — Android

Expo Go Android sejak SDK 53 tidak mendukung push jarak jauh. Notifikasi lokal tetap
berfungsi. Untuk nilai push jarak jauh di SDK 58 gunakan development build.

### Setup sekali saja

1. Login dan hubungkan proyek ke akun Expo sendiri:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
```

Ini menambahkan extra.eas.projectId ke app.json. Jangan menggunakan project ID random.

2. Di Firebase Console (https://console.firebase.google.com), buat/pilih proyek,
   tambah aplikasi Android dengan package yang sama seperti app.json:
   com.sleeptrack.demo (boleh ganti ke ID unik milik kelompok SEBELUM registrasi Firebase).
   Unduh google-services.json ke folder berisi app.json.
3. Di app.json, di dalam expo.android, tambahkan properti berikut (jangan hapus properti lain):

```json
"googleServicesFile": "./google-services.json"
```

4. Firebase Project settings > Service accounts: buat private key FCM V1.
   Simpan aman di luar repo. Jangan kirim private key lewat chat atau commit.
   Unggah service account key ke dashboard Expo proyek yang sudah ditautkan:
   Credentials > Android > application identifier > Service credentials > FCM V1.
   Alternatif CLI: `npx eas-cli@latest credentials`, pilih Android dan pengaturan Google
   Service Account untuk push FCM V1. Firebase Cloud Messaging API harus aktif.
5. Build:

```powershell
npx eas-cli@latest build --platform android --profile development
```

6. Unduh dan instal APK development build dari hasil build ke HP, lalu jalankan:

```powershell
npx expo start --dev-client --clear
```

Buka aplikasi development build SleepTrack (bukan Expo Go). Sambungkan ke Metro.
Pada iOS, diperlukan konfigurasi APNs dan akun Apple Developer untuk build perangkat.

### Pengujian remote

1. Notifikasi & pengingat > Dapatkan Expo Push Token > izinkan notifikasi.
   Token asli berbentuk ExpoPushToken[...] atau ExponentPushToken[...].
2. Salin token dan buka **Buka Expo Push Tool** (https://expo.dev/notifications).
3. Isi token, judul (mis. SleepTrack), body (mis. Ayo catat tidurmu), dan JSON Data:

```json
{"screen":"wake-up"}
```

Jika tersedia, set channel ID ke sleep-reminders. Klik Send a Notification. Ketuk
notifikasi pada HP dan pastikan layar Pengingat bangun terbuka. Ulangi dengan
{"screen":"bedtime"} dan {"screen":"unknown"} (fallback ke beranda).
Uji foreground, background, dan cold start. Token jangan dibagikan ke orang lain.

Alternatif jika tool web tidak menampilkan kolom payload atau channel: gunakan
Postman POST https://exp.host/--/api/v2/push/send (Content-Type: application/json):

```json
{
  "to": "GANTI_DENGAN_TOKEN_ASLI_HP",
  "title": "SleepTrack",
  "body": "Catat tidurmu",
  "sound": "default",
  "channelId": "sleep-reminders",
  "data": {"screen": "wake-up"}
}
```

Respons ticket status ok menunjukkan Expo menerima permintaan, bukan bukti bahwa
HP telah menerima. Bukti demo: notifikasi muncul dan routing berfungsi.
Jika terjadi error, periksa project ID, package ID, google-services.json,
service credential FCM V1, koneksi, izin dan channel. Jika proyek mengaktifkan
push security, sertakan access token sesuai kebijakan Expo proyek sendiri.

## 4. Penjelasan kode / live coding (35%)

- src/lib/notifications.ts:
  - ensurePermission(): membuat channel Android dan meminta izin.
  - setNotificationHandler(): mengatur tampilan saat foreground.
  - scheduleSleepNotification(): trigger instan atau TIME_INTERVAL (detik), payload screen.
  - registerForPushNotificationsAsync(): memvalidasi perangkat, environment, projectId;
    mengambil token asli dari Expo.
- src/app/notifications.tsx:
  - UI, perintah schedule, getAllScheduledNotificationsAsync, cancelScheduledNotificationAsync(ID),
    salin token dan payload.
- src/app/_layout.tsx:
  - addNotificationReceivedListener: mencatat notifikasi foreground.
  - addNotificationResponseReceivedListener: menangani ketukan.
  - getLastNotificationResponseAsync: menangani cold start.
  - Menunggu root navigation siap, deduplikasi ID, kemudian router.navigate.
  - Membersihkan respons terakhir dan listener.
- src/lib/notification-routing.ts: routeToMissionScreen memetakan data.screen
  bedtime -> /bedtime; wake-up -> /wake-up; nilai lain -> / (beranda).
- src/app/bedtime.tsx, wake-up.tsx: layar tujuan.
- src/app/index.tsx: fitur Modul 5 dengan tombol navigasi baru.

Contoh pertanyaan:
- Lokal vs remote? Lokal dipicu OS perangkat; remote berasal dari server melalui internet.
- Mengapa channel dibuat lebih dulu? Diperlukan sistem Android untuk menata notifikasi serta
  memicu permintaan izin pada versi yang relevan.
- Mengapa ID perlu disimpan? Untuk membatalkan satu jadwal tertentu, bukan semuanya.
- Mengapa dua listener? Received untuk saat pesan diterima, response untuk ketukan pengguna.
- Apa itu cold start? Aplikasi belum berjalan ketika dibuka oleh ketukan notifikasi.
- Mengapa fallback? Data kosong/asing tidak boleh menyebabkan aplikasi salah rute.

Latihan live coding: ubah default delay di notifications.tsx (useState('10'));
ubah judul/body di notifications.ts; ubah mapping layar di notification-routing.ts;
ubah prioritas channel; jelaskan bagaimana cancel berdasarkan ID.

## 5. Pemeriksaan teknis

```powershell
npm run test:routing
npx tsc --noEmit
npx expo lint
```

Tes unit routing mencakup tujuan valid, payload kosong/tidak dikenal, dan nilai tidak valid.
Tidak ada Firebase project ID, kredensial FCM, atau token perangkat yang dibuat-buat.
Uji notifikasi native, remote push, kondisi lifecycle, dan Supabase wajib dilakukan
di perangkat/proyek pengguna; pengujian kode bukan pengganti demo di HP.

Referensi resmi:
- https://docs.expo.dev/versions/v58.0.0/sdk/notifications/
- https://docs.expo.dev/push-notifications/push-notifications-setup/
- https://docs.expo.dev/push-notifications/fcm-credentials/
