# Hidrologi Nusantara: Analisa Hujan dan Banjir

Aplikasi analisa hidrologi untuk DAS mana pun di Indonesia: hujan satelit GPM IMERG, koreksi bias, hujan rencana,
hidrograf banjir (HSS SCS, Snyder, ITB, Nakayasu), penelusuran waduk, dan debit andalan.
Metode mengikuti SNI 2415:2016 dan Modul Balai Teknik Bendungan 2022, dengan padanan HEC-HMS.

- Aplikasi Android (APK): `hidrologi-nusantara-ver0.M.P.apk` dari rilis GitHub.
- Website (Chrome desktop dan HP): https://aplikasi-hidrologi.web.app
- Panduan lengkap untuk pengguna ada di dalam aplikasi: tab **12. Readme** (Bahasa Indonesia, English, 中文, 日本語).

## Fitur per tab

| Tab | Isi |
|---|---|
| Awal | Masuk akun (email atau Google), Pekerjaan baru: nama, lokasi, sistem koordinat, zona waktu, data awal (kosong atau contoh DAS Way Apu) |
| 1. Data | Impor GPM, stasiun hujan, KML/KMZ DAS dan sungai, DEM, tutupan lahan, jenis tanah, hujan jam-jaman |
| 2. Koreksi bias | Rasio, MAE, per interval, quantile mapping, generator otomatis, status validitas, r bulanan |
| 3. DAS dan hujan wilayah | A, L, Lc, S dari KMZ/DEM; CN TR-55 atau CN Indonesia; λ, AWC, % kedap air; GIUH; sel grid, Thiessen, isohyet |
| 4. Hujan rencana | Uji data (Grubbs-Beck, < 50 mm, Pettitt, SNHT, trend), uji kecocokan, Gumbel, LP III, P III, LN 2/3, GEV, R100/R2, PMP, ARF, IDF |
| 5. Hidrograf banjir | Pola hujan (Mononobe, SCS, Huff, PSA-007 24/48/72 jam, WMO), tc (Kirpich, Kerby, NRCS), aliran dasar Recession, 4 HSS, pasangan Green-Ampt, cek kewajaran, isian HEC-HMS |
| 6. Analisis lanjutan | Sensitivitas, Gama I, φ/Horton/Green-Ampt, sub-DAS Muskingum(-Cunge), Rasional, pembanding SNI 2415 |
| 7. Kalibrasi dan validasi | Kalibrasi otomatis CN dan kT (NSE, PBIAS, KGE), frekuensi debit AWLR, kurva Creager |
| 8. Penelusuran waduk | Modified Puls, pelimpah dan pintu, banjir desain dan tinggi jagaan SNI 3432:2020 |
| 9. Debit andalan | ET0, F.J. Mock, NRECA, Q80/Q90, kurva durasi, perkiraan debit musim BMKG |
| 10. Plotting peta | Peta cetak A4/A3, PDF/PNG/SVG |
| 11. Export dan laporan | Excel berumus, CSV, isian HEC-HMS, laporan Word/PDF |
| 12. Readme | Panduan, rumus, padanan HEC-HMS, referensi, uji acuan |

Di luar tab: simpan otomatis ke perangkat dan cloud, kerja bersama 2–4 orang, Ruang publikasi, Ruang chat,
Globe 3D (MapLibre, 5 peta dasar), Kunci otomatis dan sidik jari, App Check, 4 bahasa.

## Struktur

- `www/` : seluruh aplikasi web (satu sumber untuk APK dan website).
  - `index.html`, `css/` (`app.css`, `desktop.css` untuk layar ≥ 1100 px, `bersama.css`)
  - `js/inti-dasar.js`, `uji-data-arf.js`, `frekuensi.js`, `koreksi-bias.js`, `peta-das.js`, `plotting-peta.js`, `cn-tanah.js`, `laporan-analisa.js`,
    `peta-gis.js`, `readme.js`, `hidrograf.js`, lalu `inti.js` (status dan perintah awal): rumus inti dan tampilan tab utama (asal `gpm_hidrograf.html`,
    dimuat berurutan); bab lain per berkas, mis. `hujan-jam-jaman.js`,
    `sensitivitas-subdas.js`, `idf-rasional.js`, `ketersediaan-air.js`, `kalibrasi-waduk.js`, `pemilihan-hss.js`, `laporan-perhitungan.js`
  - `js/*.js` lain : modul fitur, mis. `cloud.js` (login, sinkron, kunci), `project.js` (Pekerjaan), `bersama.js`, `publik.js`,
    `ruang.js`, `globe.js`, `pasangan.js`, `cek-hidrograf.js`, `bendungan.js`, `sni2415.js`, `gama.js`, `giuh.js`, `musim.js`, `hec-hms.js`, `excel-analisa.js`
  - `js/i18n*.js` : terjemahan; `data/i18n-analisa.js` dibangun dari `tools/i18n/analisa_*.tsv`
  - `data/wayapu.js` : data contoh DAS Way Apu; `lib/` : SheetJS, ExcelJS, Leaflet, MapLibre, Firebase (dibundel, jalan tanpa internet)
- `android/` : proyek Capacitor; `capacitor.config.json`
- `firestore.rules`, `firebase.json` : aturan Firestore dan Hosting
- `server/asisten-worker` : server perantara Asisten AI (belum aktif, menu "Segera hadir")
- `tools/` : `uji/` (uji_*.js, `npm test`, angka acuan), `audit/` (audit 4 tingkat, lihat AGENTS.md bagian 3), `ukur/` (kinerja), `bangun/` (manifest aset), `i18n/` (terjemahan), `excel/`, `hec-hms/`, `cn-data/`, `zom/`.
  Folder kerja uji (tangkapan layar, unduhan) diatur lewat `UJI_TMP` (bawaan `/tmp`).

## Build dan rilis (`.github/workflows/apk.yml`)

- Setiap push membangun APK release (kunci tanda tangan tetap) dan memasang SheetJS 0.20.3 dari cdn.sheetjs.com
  (versi npm 0.18.5 punya CVE-2023-30533 dan CVE-2024-22363).
- Versi `0.M.P`: tiap 100 build, M naik satu (build 1–99 = 0.1.x, 100–199 = 0.2.x, ...).
- Push ke `apk-android` atau `main`: website resmi + `version.json` (pemberitahuan pembaruan APK) + aturan Firestore.
  Push ke cabang lain hanya membuat website pratinjau 14 hari (alamat di Summary GitHub Actions).
- APK resmi diterbitkan ke repo publik `analisa-hidrologi-rilis` (secret `RILIS_TOKEN`), hanya dari cabang utama.
- Kunci tanda tangan APK hanya di secret `KUNCI_APK` (base64). Nomor build = nomor run + 370, melanjutkan repo lama.
- Tanpa GitHub Actions: `npm run bangun:apk` membangun APK di komputer sendiri, tidak menerbitkan apa pun. Panduan: `docs/BUILD-LOKAL.md`.
- Secret `FIREBASE_SERVICE_ACCOUNT` dipakai untuk Hosting. Bila deploy aturan gagal karena izin, tempel `firestore.rules` manual di Firebase Console.

## Firebase (paket Spark gratis)

- Auth (email + Google), Firestore (Pekerjaan, kerja bersama, publikasi, chat), Hosting (website).
- App Check reCAPTCHA Enterprise untuk website (`HIDRO_APPCHECK` di `www/js/firebase-config.js`), masih mode pantau.
  Jangan Enforce sebelum APK juga terdaftar, karena APK akan ditolak.

## Terjemahan

Teks tampilan bab analisa ditulis dalam bahasa Indonesia lalu diterjemahkan saat tampil. Tambahkan baris
`kunci<TAB>English<TAB>中文<TAB>日本語` di `tools/i18n/analisa_NN.tsv` (angka ditulis `#`), lalu jalankan
`node tools/i18n/bangun_kamus.js`. Excel dan laporan Word/PDF tetap bahasa Indonesia.

## Uji

**Pagar uji (wajib lolos sebelum digabung):** `npm test` menyalakan server `www/` sendiri lalu menjalankan 40 uji angka
dan rumus tanpa akun dan tanpa internet (±7 menit), juga otomatis di GitHub Actions (`.github/workflows/uji.yml`).
Salah satunya `tools/uji/uji_angka_kunci.js`: 58 besaran hasil data contoh Way Apu × 4 kondisi harus sama persis dengan
`tools/uji/acuan/angka-kunci.json`. Bila angka berubah karena perbaikan rumus yang disengaja, jalankan
`node tools/uji/uji_angka_kunci.js --perbarui` dan tulis alasannya di pesan commit. Satu uji saja: `npm test -- uji_angka_kunci`.

Uji lain: jalankan `npx http-server www -p 8790`, lalu misalnya `node tools/uji/uji_diagram_alur.js` atau `node tools/uji/uji_p8.js`
(Playwright). Uji yang memakai akun butuh emulator Firebase
(`npx firebase-tools emulators:start --only firestore,auth --project demo-hidro`).

## Catatan

- Peta dasar (Sentinel-2, Esri, OpenStreetMap, OpenTopoMap) butuh internet. Sentinel-2 cloudless (EOX) hanya untuk pemakaian non-komersial. Gambar tutupan lahan 10 m di tab 10 diambil dari layanan publik Terrascope (ESA WorldCover, CC BY 4.0).
- Hasil aplikasi adalah alat bantu analisis; verifikasi dengan data resmi dan penilaian ahli sebelum dipakai untuk desain.
