# AGENTS.md: Hidrologi Nusantara

Panduan untuk agen AI (Codex, Cursor, Gemini CLI, Claude Code, Copilot, dll.) dan pengembang baru.
Baca berkas ini dulu, lalu buka hanya berkas yang relevan dengan tugas (hemat token; berkas besar seperti `laporan-analisa.js` 109 KB jangan dibaca utuh).
Ditulis dari isi branch `apk-android` per 21 Des 2026 (commit ec19f39). Hal yang belum pasti ditandai **[perlu dicek]**.

---

## 1. Ringkasan proyek

- **Nama aplikasi:** Hidrologi Nusantara, subjudul "Analisa Hujan dan Banjir". Paket Android `id.hidrologi.analisa`.
- **Tujuan:** analisa hidrologi yang mudah dan akurat untuk **DAS mana pun di Indonesia**: hujan satelit GPM IMERG, koreksi bias,
  hujan rencana, hidrograf banjir (HSS SCS, Snyder, ITB, Nakayasu, Gama I, GIUH), sub-DAS + Muskingum, penelusuran waduk,
  debit andalan. Acuan: SNI 2415:2016, Modul Balai Teknik Bendungan 2022, padanan HEC-HMS 4.14.
- **Pengguna:** mahasiswa sampai lansia, sebagian besar memakai HP Android. Pemilik/penyusun: engineer hidrologi, berkomunikasi dalam Bahasa Indonesia.
- **Bentuk:** satu sumber web (`www/`) dipakai untuk APK (Capacitor) dan website https://hidrologinusantara.my.id (domain kustom Firebase Hosting; alamat bawaan https://aplikasi-hidrologi.web.app tetap aktif dan dipakai pemeriksa pembaruan APK serta ubin CN).
- **Data contoh:** DAS Way Apu (Pulau Buru, Maluku), menjadi acuan uji angka.
- **Sifat:** gratis dan non-komersial. Semua layanan harus paket gratis (Firebase Spark, Cloudflare Workers gratis).
- **Bahasa tampilan:** Indonesia (bawaan), English, 中文, 日本語.

## 2. Peta struktur

```
www/                 aplikasi web (satu sumber APK + website)
  index.html         memuat ±84 <script> berurutan (urutan penting, banyak fungsi global)
  css/               app.css (dasar), desktop.css (≥1100 px), rapi.css (tampilan bersih, html.rapi),
                     timbul.css (tampilan Timbul, html.timbul), tombol.css (tombol emboss
                     dan sejajar, dimuat terakhir),
                     bersama.css, asisten.css
  js/ (dulu app-01..18, nama baru tahap C)  urutan muat: inti-dasar.js (noJ, tpPat, hyCalc, chart(), CHO, PG) → uji-data-arf.js
                     (uji data, ARF, PMP) → frekuensi.js (HM, distribusi, computeR) → koreksi-bias.js (RAW→GPMALL, koreksi bias,
                     QM, generator) → fungsi per bab: peta-das.js, simpanan-peta.js (IndexedDB hidro-peta: petak citra, elevasi, hitungan banjir terakhir), peta-dasar.js, peta-lahan.js, tema-peta.js, plotting-peta.js, cn-tanah.js, laporan-analisa.js (rpBuild0,
                     rpDocx), peta-gis.js (Leaflet, KMZ, DEM, rivNet, pgRender), readme.js, hidrograf.js (hyHtml, qAll, tc, calc)
                     → inti.js (54 KB: status let/const, HUB impor, perintah saat-buka, pendengar kejadian; urutan asli);
                     kartu-ringkas.js = FORD (urutan subbab), ccNilai; hujan-jam-jaman.js; kalibrasi-waduk.js; selang-kepercayaan.js
                     (bootstrap + tombol Qb Gama); sensitivitas-subdas.js = sub-DAS (sbRows, sdRun, sdDesain) dan sdBanjir (debit banjir untuk semua kartu lain); idf-rasional.js;
                     ketersediaan-air.js (ET0, Mock); uji-acuan.js = benchRun (Validasi rumus); uji-hms.js = kartu Uji dengan HEC-HMS asli (tab 12, Lampiran D); pemilihan-hss.js; durasi-hujan.js
                     (durKritis); tanda-saran.js; saran-distribusi.js; bilah-tab5.js; laporan-perhitungan.js = laporan Word/PDF
  js/<fitur>.js      modul fitur (pola window.HidroXxx):
                     cloud.js (login, sinkron Firestore, kunci layar, natPlug), project.js (HidroProyek simpan/pulihkan),
                     form-proyek.js, kosong.js (Pekerjaan kosong), tahan.js (tahan gambar ulang saat pulihkan),
                     jaga-isian.js (kursor dan posisi kotak saat kartu digambar ulang), angka-lokal.js (koma desimal/titik ribuan; .value tetap angka baku bertitik),
                     bersama.js / publik.js / ruang.js / pesan.js / admin.js (kerja bersama, publikasi, chat, admin),
                     i18n.js (T(), ISTILAH), i18n-dom.js (penerjemah DOM bab analisa), i18n-*.js (kamus per modul),
                     fitur.js (slide Pembaruan fitur), kenal.js (pengenalan), ui.js, tema.js, indikator.js, ringkas.js,
                     tabel.js, alat-grafik.js, globe.js (Peta DAS 2D/3D MapLibre), delineasi.js (batas DAS otomatis D8), profil-sungai.js (elevasi outlet + garis profil halus),
                     cn-otomatis.js, cn-kartu.js (kartu 3.2 Nilai CN: sumber lalu pemakaian), ikut-isian.js (nilai yang mengikuti kartu lain, tombol Samakan), pilihan-hss.js (HSS yang dipakai, satu pilihan di 5.5), data-waduk.js (turunan data waduk 8.1 untuk 8.4 dan 8.3), alur-kartu.js (v dan cara K, X penelusuran sub-DAS di kartu 3.3), giuh.js, gama.js, sni2415.js, bendungan.js, musim.js, hec-hms.js, hms-mesin.js
                     (mesin cara HEC-HMS, tanpa DOM), pembanding.js, skenario.js, statistik-lanjutan.js, cek-hidrograf.js,
                     excel-analisa.js (Excel berumus hidup) + excel-subdas.js (lembar banjir semua kala ulang: sub-DAS + Muskingum) + excel-hujan.js (bobot hujan wilayah, homogenitas, PMP, ARF, IDF, Rasional) + excel-banjir.js (Gama I, GIUH, Creager, Green-Ampt, kehilangan hujan, pasangan metode) + excel-waduk.js (penelusuran waduk, banjir desain, kalibrasi) + excel-harian.js (hujan 24, 48, 72 jam semua kala ulang) + excel-vb.js (lembar Kode VB) + excel-rumus.js (penjelasan rumus oleh AI) + excel-grafik.js (grafik asli Excel) + excel-hitung.js (penghitung rumus untuk uji sebelum diunduh), asisten*.js + ai-melayang.js + pemandu.js (Asisten AI),
                     sumber-lisensi.js (Sumber dan lisensi di Tentang aplikasi; pustaka, peta, atau layanan data baru wajib ditambah di sini, dijaga uji_sumber_lisensi),
                     cuaca.js + cuaca-gambar.js (PNG lembar cuaca, warna dari variabel tema, dijaga uji_cuaca_png), updater.js (cek version.json), firebase-config.js (kunci publik Firebase/App Check)
                     muka.js (halaman muka sebelum masuk, shadow DOM #muka; uji otomatis melewatinya kecuali localStorage hidro-muka-uji=1, dijaga uji_muka_layar) + langit.js (langit 24 jam di kanvas, juga latar layar masuk; DPR maks 2)
  data/              wayapu.js (data contoh, ±800 KB), i18n-analisa.js (DIBANGUN dari TSV, jangan diedit tangan),
                     zom-pmh.json, desa.txt, wilayah-nama.txt, pasut.bin (tetapan pasang surut pantai Indonesia)
  lib/               pustaka dibundel (jalan offline): Firebase, Leaflet, MapLibre (malas), SheetJS (diganti 0.20.3 di CI),
                     ExcelJS (malas)
  img/               ikon tombol halaman masuk (192 px, dirender dari assets/tombol/*.svg; akhiran -gelap untuk tema gelap; robot Android tetap hijau dan atribusi CC BY 3.0 di menu Tentang jangan dihapus)
  version.json       placeholder lokal; versi asli ditulis workflow
  panduan/           halaman panduan publik tanpa login (HTML statis + css/panduan.css, Bahasa Indonesia); angka contoh bertanda `data-n` dijaga `uji_panduan`
  syarat/            Syarat dan Ketentuan 4 bahasa; naskahnya di `tools/i18n/bangun_syarat.js` (jalankan sesudah diubah), dijaga `uji_syarat`. Bila cara menyimpan atau membagikan data berubah, perbarui naskah dan tanggalnya
  robots.txt, sitemap.xml  untuk mesin pencari (dijaga `cek_statis`). Halaman publik baru ditambahkan ke sitemap; jangan memblokir web.app, karena Google harus membaca canonical di sana
  favicon.ico, ikon-192.png, apple-touch-icon.png  logo di tab peramban dan hasil pencarian Google (dari `assets/icon-only.png`, dijaga `cek_statis`); nama berkas jangan diubah, tiap halaman publik baru menyebutnya
android/             proyek Capacitor (kunci tanda tangan APK hanya di Secret KUNCI_APK, tidak boleh masuk repo; SHA-1 24:58:B7…5A:FD harus tetap). Anti-mod: `PemeriksaKunci.java` (dipanggil `MainActivity.load()`), lihat §2 Build butir 8
assets/              sumber ikon dan splash (@capacitor/assets)
cn-data/             ubin 1°×1° tutupan lahan (ESA WorldCover) + HSG (HYSOGs250m) untuk CN otomatis; hanya di Hosting, tidak masuk APK
server/asisten-worker/  Cloudflare Worker perantara Asisten AI (kunci API hanya rahasia Worker)
server/hujan-worker/    Cloudflare Worker perantara hujan GPM IMERG 30 menit dan elevasi/lahan genangan 2D (`GET /medan`; token NASA hanya rahasia Worker; pemasangan .github/workflows/hujan-worker.yml)
server/cadangan-worker/ Worker status cadangan (`GET /status` untuk Panel admin) + `src/inti.js` inti cadangan. Cadangan malam dijalankan GitHub Actions di repo private terpisah (`tools/cadangan/malam.mjs`, contoh repo: `tools/cadangan/repo-cadangan/`). Panduan pemilik: docs/panduan-cadangan.md
server/bersama/         dipakai kedua Worker: penghitung kuota (Durable Object, tahan permintaan serentak) dan pemeriksaan akun terblokir. Worker hanya terpasang dari cabang apk-android
tools/               uji dan pembangun:
  uji/               uji_*.js (150 uji Playwright/Node, lihat §3, §6), jalankan_uji.js (npm test), acuan/angka-kunci.json,
                     folder.js (folder kerja uji: UJI_TMP, bawaan /tmp), banding_hasil.js, lewati_pengenalan.js (prapemuat uji puppeteer lama)
  audit/             audit 4 tingkat (§3): audit.js (perintah satu pintu + laporan), daftar.js (isi tiap tingkat), cek_*.js (pemeriksaan
                     yang belum ada di uji/), bantu.js dan pencatat.js (alat bersama)
  ukur/              ukur kinerja (CPU diperlambat), ukur_buka_pekerjaan.js, ukur_penyimpanan.js
  bangun/            buat_manifest.js (checksum aset, dipakai CI), cap_versi.js (nomor versi ke meta versi-aplikasi di index.html, dipakai CI), periksa_anti_mod.js (sidik kunci resmi ada di APK, dipakai CI), buat_desa.md (asal www/data/desa.txt)
  i18n/              analisa_NN*.tsv (±49 berkas) + bangun_kamus.js → www/data/i18n-analisa.js
  excel/             uji Excel berumus (LibreOffice headless untuk hitung ulang)
  hec-hms/           uji mesin vs HEC-HMS 4.14 asli (uji_mesin.js, jalan_wayapu.py)
  cn-data/           bangun_cn_data.py;  zom/: data ZOM BMKG;  pasut-data/: bangun_pasut.py (www/data/pasut.bin)
firestore.rules      aturan keamanan Firestore
firebase.json, .firebaserc   Hosting (folder `hosting/` dibuat CI), header cache/CORS, port emulator (auth 9099, firestore 8080)
capacitor.config.json        appId, webDir www, plugin SocialLogin (Google)
.github/workflows/   apk.yml (APK + website + rules), cn-data.yml (ubin HSG, secret EARTHDATA_TOKEN),
                     asisten-worker.yml (pasang Worker, secret CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID)
```

### Firestore (ringkas)
`users/{uid}` (profil; `wa` privat) + `users/{uid}/projects/*` (Pekerjaan, dipecah chunk), `tim/{id}` (kerja bersama 2–4 orang,
giliran edit 5 menit) + `data/isi`, `berkas/*`, `pesan/*`; `undangan/{KODE}`; `publik/{uid}_{id}` + `detail/isi`, `reaksi`, `komentar`;
`ruang/` (chat umum); `dm/{uidA}_{uidB}`; `profilPublik/{uid}`; `admin/{uid}` (dibuat manual di Console); `status/aplikasi` {pemeliharaan, at} (pita pemeliharaan; dibaca siapa pun, diubah admin); `status/pengumuman` {judul, isi, habis, at} (pengumuman; dibaca siapa pun sampai `habis`); `blokir/{uid}`; `izin/{uid}` {hari, oleh, at}
(masa pakai + Pekerjaan baru dari Panel admin; tanpa izin aktif, dokumen `projects` baru ditolak, yang lama tetap bisa diubah); `kode/{KODE}` {hari, sampai, aktif, oleh, at} + `pakai/{uid}`
(kode redeem masa pakai, kode-redeem.js: satu kode untuk semua pengguna, sekali per akun; penukaran menulis `izin/{uid}` dalam satu transaksi).
Pemakaian 1 GiB di Panel admin (`pemakaian-cloud.js`, dijaga `uji_pemakaian_cloud`) adalah perkiraan: tiap akun mencatat ukuran datanya di `users/{uid}.cloud` {b, n, at},
pekerjaan bersama pada akun pemilik. Tetapan ukurannya mengikuti bentuk dokumen di `cloud.js`; bila bentuk itu berubah, sesuaikan. Jangan membuka baca `chunks` untuk admin.
Sisa potongan berkas (`sisa-cloud.js`, dijaga `uji_sisa_cloud`): sesudah kiriman, potongan di atas jumlah yang baru dihapus dalam satu transaksi; dibatalkan bila `fileSig` berubah atau potongannya lebih baru dari simpanan sebelumnya (perangkat lain sedang mengirim).
Berkas yang hanya tidak ada di perangkat ini bukan sisa. `{k}_meta` tidak pernah dihapus. Di `tim/` hanya pemilik yang membersihkan.

### Build dan rilis (`.github/workflows/apk.yml`)
1. Jalan pada **push ke cabang mana pun**: `npm ci` → pasang SheetJS 0.20.3 dari cdn.sheetjs.com (npm 0.18.5 kena CVE) →
   tulis `www/version.json` → `tools/bangun/buat_manifest.js` → `npx cap sync android` → `./gradlew assembleRelease` (gagal bila debuggable).
2. Nomor build = nomor run + 370 (melanjutkan repo lama). Versi dari nomor build: M = build/100 + 1, P = build % 100; sampai build 899 `0.M.P`, mulai build 900 `1.(M-10).P` (0.10.53 menjadi 1.0.53 atas persetujuan pengguna 1 Jan 2027). Angka depan (1 ke 2) hanya diubah atas permintaan pengguna. Nama berkas `hidrologi-nusantara-ver<versi>.apk`. versionCode = nomor build.
3. Repo ini publik: APK percobaan hanya menjadi artefak build 3 hari, tidak pernah menjadi rilis.
4. **Hanya `apk-android` / `main`**: APK ke repo publik `galihTejaM/analisa-hidrologi-rilis` (secret `RILIS_TOKEN`, simpan 5 rilis),
   deploy website resmi + `version.json` (berisi url APK; dibaca pemberi tahu pembaruan di APK) + coba deploy `firestore:rules`.
5. Cabang lain (PR): hanya website **pratinjau 14 hari** (alamat di Summary Actions). Tidak boleh terbit ke rilis publik.
   Build satu cabang berjalan **bergiliran** (`concurrency`, tidak dibatalkan), dan sebelum rilis APK dan website build memeriksa
   commitnya masih ujung cabang (`git ls-remote`); bila cabang sudah maju, rilis dan website dilewati (APK tetap artefak). Versi
   `firebase-tools` dikunci (naikkan dengan sengaja). Ketiganya dijaga `cek_statis` (kejadian 30 Des 2026: website mundur ±20 menit).
6. Deploy rules otomatis biasanya **gagal izin** (akun layanan hanya punya izin Hosting): setiap perubahan `firestore.rules`
   harus **ditempel manual** oleh pemilik di Firebase Console > Firestore > Rules. Sebutkan ini di laporan PR.
7. APK tidak boleh di Hosting (Spark melarang executable); APK diunduh dari rilis GitHub.
8. **Anti-mod APK:** saat dibuka, APK mencocokkan sertifikat tanda tangannya dengan sidik yang dicatat gradle dari kunci build (di HP, tanpa internet). Beda = layar
   "bukan versi resmi" dan aplikasi web tidak dimuat; gagal baca = tetap terbuka. Hanya mati di APK tanpa `KUNCI_APK_BERKAS`. `APK_RESMI=1` hanya di cabang utama;
   lainnya bernama "Percobaan Hidrologi" dan menampilkan "Versi percobaan". `apk.yml` berhenti bila sidik resmi tidak ada di APK. Bila nanti memakai Play App Signing,
   sidik kunci Google harus ditambahkan. Diuji di emulator Android 7 dan 14 oleh `uji-anti-mod.yml` (`tools/uji/uji_anti_mod_apk.js`).

## 3. Perintah penting

```bash
npm ci                                   # dependensi Capacitor
npx http-server www -p 8790 -s           # server lokal (atau: python3 -m http.server 8790 -d www)
node tools/uji/uji_<nama>.js             # satu uji (Playwright, butuh server di 8790)
npm test                                 # pagar uji: 63 uji angka/rumus (wajib lulus)
npm run audit:1                          # audit 4 tingkat: audit:1 Cepat … audit:4 Penuh (lihat di bawah)
npm run audit:pasang                     # sekali per mesin: alat audit tambahan (axe-core, emulator Firebase) di luar repositori
node tools/uji/uji_rumus_lanjut.js       # rumus vs acuan independen (334 cek)
node tools/uji/uji_subtab_subdas.js      # memeriksa angka kunci Qp Way Apu (518,9 / 636,7)
node tools/i18n/bangun_kamus.js          # bangun ulang www/data/i18n-analisa.js setelah ubah TSV
node tools/ukur/ukur_kinerja_hp.js       # ukur kinerja dengan CPU diperlambat
npx -y firebase-tools@latest emulators:start --only firestore,auth --project demo-hidro   # untuk uji akun/cloud (butuh Java)
npm run bangun:cek                       # kelengkapan komputer untuk build dan uji lokal
npm run bangun:apk                       # APK release lokal tanpa GitHub Actions → bangun-lokal/ (lihat di bawah)
```
- **Pagar uji `npm test`** (`tools/uji/jalankan_uji.js`): menyalakan server `www/` sendiri lalu menjalankan 73 uji angka dan rumus tanpa akun
  dan internet (±7 menit); juga otomatis di GitHub Actions (`.github/workflows/uji.yml`, dibagi 5 bagian) pada setiap push dan PR. Wajib lulus sebelum digabung.
  Satu uji saja: `npm test -- uji_angka_kunci`. `tools/uji/uji_angka_kunci.js` mencocokkan 58 besaran × 4 kondisi data contoh Way Apu dengan
  `tools/uji/acuan/angka-kunci.json` (toleransi relatif 1e-9); acuan hanya diperbarui (`--perbarui`) bila rumus sengaja diubah dengan persetujuan pengguna.
  Folder kerja uji (tangkapan layar, unduhan) = `UJI_TMP`, bawaan `/tmp`. Uji tampilan dan uji emulator tidak termasuk pagar: jalankan sendiri yang terkait perubahan.
- **Build lokal** (`tools/bangun/apk_lokal.js`, panduan pengguna `docs/BUILD-LOKAL.md`): langkahnya sama dengan `apk.yml` sampai APK jadi, dikerjakan pada
  salinan di `bangun-lokal/kerja` (tidak masuk git). Nomor build = versi resmi terakhir, versi berakhiran `-lokal`. Butuh JDK 21, SDK Platform 36, Build-Tools 35.0.0.
  Kunci resmi lewat `KUNCI_APK_BERKAS`; tanpa itu APK hanya percobaan. Tidak boleh ditambah perintah terbit atau token. Bila `apk.yml`, `uji.yml`, atau versi SDK
  berubah, ubah skrip ini juga; `node tools/uji/uji_bangun_lokal.js` memeriksanya. Di lingkungan awan: izinkan `dl.google.com` dan `cdn.sheetjs.com`,
  dan isi `NODE_USE_ENV_PROXY=1` bila internet lewat proxy.
- Uji emulator mengganti `js/firebase-config.js` lewat `route` dengan `projectId:"demo-hidro", emulator:true` (contoh: `tools/uji/uji_alur_inti.js`).
  Dependensi uji tambahan bila perlu: `npm i axe-core @firebase/rules-unit-testing firebase` di folder terpisah lalu `NODE_PATH`.
- `uji_xss_lanjut.js` menghapus semua akun/dokumen emulator: jangan jalankan paralel dengan uji lain.
- `uji_giuh`, `uji_sajian`, `uji_batas_ekor`, `uji_diagram_alur`, `uji_server`, dan `uji_ruang` diselaraskan 22 Des 2026 (letak kartu, waktu tunggu, aturan arsip) dan kini lulus.
  `uji_tampilan_bersih` kadang gagal acak "4.5" (ulangi). Uji yang sudah gagal sebelum perubahan dilaporkan apa adanya, toleransi dan angka acuan tidak diubah agar lulus.

### Audit 4 tingkat (disetujui pengguna 22 Des 2026)

Tiap tingkat memuat seluruh isi tingkat di bawahnya. Isi persisnya di `tools/audit/daftar.js`.

| Perintah | Tingkat | Kapan wajib | Isi yang ditambahkan |
|---|---|---|---|
| `npm run audit:1` | 1 Cepat | setiap PR | angka kunci Way Apu, uji rumus inti, sintaks, galat konsol dan Validasi rumus di 4 bahasa, rahasia, kata terlarang, kamus sesuai TSV |
| `npm run audit:2` | 2 Standar | sebelum PR digabung | sisa pagar `npm test`, simpan-pulihkan dan lintas versi, HP 360 px dan laptop terang/gelap, kontras 4,5:1, teks yang belum diterjemahkan, hasil ikut berubah antar kartu |
| `npm run audit:3` | 3 Mendalam | setiap rilis | 60 DAS acak lawan hitungan terpisah, paket P1–P8, HEC-HMS asli, ekspor Excel dihitung ulang LibreOffice, laporan, kinerja CPU 4x dan 6x, akun dan cloud di emulator |
| `npm run audit:4` | 4 Penuh | bulanan, atau sebelum desain penting | aturan Firestore, XSS, login, npm audit, App Check, nama fungsi ganda, kode mati, pekerjaan 17 sub-DAS, aksesibilitas, daftar periksa manual |

- **Keparahan temuan:** Kritis (angka hasil salah, rahasia bocor, celah keamanan, data pengguna hilang), Tinggi (fitur utama gagal), Sedang (tampilan,
  terjemahan, kinerja), Rendah (kerapian, pembulatan, uji tidak stabil). Temuan Kritis dan Tinggi diselesaikan atau diputuskan pengguna sebelum PR digabung.
- **Laporan:** `UJI_TMP/audit/laporan-audit-<tingkat>.md` dan `.json` (bawaan `/tmp/audit/`). Kode keluar 0 bersih, 1 ada temuan, 2 tanpa temuan tetapi ada yang tidak dijalankan.
  Sampaikan ke pengguna jumlah lulus, temuan per keparahan, dan yang tidak dijalankan beserta alasannya.
- Uji yang gagal diulang sekali sendirian; bila lulus ditulis "tidak stabil". Mengulang yang gagal saja: `npm run audit:3 -- cek_excel uji_p1`.
- Uji server Asisten AI butuh `npm ci` di `server/asisten-worker`; HEC-HMS asli butuh `HMS=<folder HEC-HMS 4.14>`. Lama ukur (4 inti CPU): tingkat 1 ±1 menit, tingkat 4 ±45 menit.
- Port 8790 harus kosong: audit menolak memakai server lain, karena yang teruji bisa jadi kode dari folder lain. `UJI_PARALEL=1` bila mesin lambat.
- Audit hanya melaporkan. Temuan diperbaiki lewat PR sendiri; jangan mengubah toleransi, keparahan, atau `daftar.js` agar hasilnya bersih.
- Uji baru didaftarkan di `daftar.js` pada tingkat yang sesuai. Skrip puppeteer lama (`uji_menu.js`, `uji_kunci.js`, dan sejenisnya) sengaja tidak didaftarkan: memakai alur login yang sudah diganti.

## 4. ATURAN PEKERJAAN UPDATE APLIKASI (wajib, berlaku untuk semua pekerjaan baru)

### A. Alur kerja
1. Perubahan tampilan atau fitur baru: kirim rencana singkat (maks 10 baris, bahasa sederhana, satu rekomendasi) dan tunggu persetujuan pengguna sebelum menulis kode.
2. Satu PR untuk satu tujuan, berbasis branch `apk-android`. Jangan menggabungkan (merge) tanpa kata "gabung" dari pengguna.
3. Sebelum digabung: selaraskan dengan PR lain yang sudah masuk, jalankan ulang uji, pastikan build APK lulus.
4. Build percobaan dari PR yang belum digabung tidak boleh terbit ke rilis publik APK.

### B. Akurasi hidrologi
1. Angka hasil analisa tidak boleh berubah tanpa persetujuan pengguna. Buktikan dengan uji banding sebelum dan sesudah; angka kunci: Qp Way Apu (SCS T2 per sub-DAS **518,9 m³/s**, DAS utuh **636,7 m³/s**).
2. Dilarang memanipulasi data, parameter, rumus, atau toleransi uji. Bila uji gagal, cari akar masalahnya.
3. Rumus baru wajib diuji terhadap acuan independen (pustaka, SciPy, HEC-HMS, atau hitungan tangan) dan rujukannya dicatat.
4. Data yang belum ada ditandai `[data perlu dilengkapi]`; asumsi ditulis jelas.
5. Hasil akhir mengikuti format: distribusi terpilih, justifikasi, tabel hujan rancangan, kesimpulan kualitas analisa.

### C. Tampilan dan pengalaman pengguna
1. Pengguna: mahasiswa sampai lansia, jadi tampilan segar, ringkas, mudah dibaca, tidak bertele-tele; keterangan panjang dilipat, satu kalimat inti tetap tampil.
2. Uji di HP 360 px dan laptop, tema terang dan gelap, kontras teks cukup (minimal 4,5:1), tombol dapat disentuh.
3. Dukung 4 bahasa (Indonesia, English, Mandarin, Jepang): kamus terjemahan ikut diperbarui; di tampilan Indonesia "proyek" ditulis "Pekerjaan".
4. Tambah entri slide "Pembaruan fitur" untuk setiap fitur baru, satu kalimat pendek per butir.
5. Jangan menampilkan nama software pembanding pihak lain di tampilan atau kode.
6. Fitur baru tidak boleh mengubah pilihan atau isian pekerjaan yang sudah tersimpan; id isian tetap, dan diuji simpan-pulihkan lintas versi.

### D. Kode
1. Nama berkas deskriptif; jangan menambah fungsi global baru tanpa perlu; pisahkan rumus dari tampilan.
2. Beri komentar singkat untuk rumus beserta rujukannya; tidak ada sisa `console.log` atau TODO.
3. Semua layanan dan pustaka harus gratis (Firebase paket Spark); jangan menambah pustaka berat tanpa alasan, dan muat data besar hanya saat dipakai.
4. Jangan memasukkan rahasia (token, kunci) ke kode atau repositori.
5. Kinerja HP: ukur dengan CPU diperlambat 4x dan 6x untuk perubahan yang berpotensi berat; sebutkan hasil ukur.

### E. Pengujian
1. Tambahkan atau perbarui uji otomatis untuk setiap perubahan; uji lama harus tetap lulus.
2. Uji tampilan memeriksa HP 360 px dan laptop dengan data contoh Way Apu dan pekerjaan kosong.
3. Laporkan jumlah uji yang lulus, dan sebutkan uji yang tidak bisa dijalankan beserta alasannya.
4. Jalankan audit sesuai tingkatnya (§3): tingkat 1 setiap PR, 2 sebelum digabung, 3 setiap rilis, 4 bulanan atau sebelum desain penting.

### F. Laporan hasil ke pengguna
1. Satu paragraf: apa yang berubah, angka ukur, apa yang belum selesai atau perlu data tambahan.
2. Bahasa Indonesia sederhana, tanpa uraian cara kerja; sertakan tangkapan layar HP bila berupa tampilan.
3. Sebut tautan PR dan sampaikan bila build APK belum selesai atau gagal.
4. Perubahan yang butuh keputusan pengguna ditanyakan dengan satu rekomendasi.

### G. Catatan proyek
1. Simpan hal baru yang perlu diingat sesi berikutnya ke catatan proyek (memori agen, atau bagian §9 berkas ini lewat PR dokumentasi).
2. Pengingat jadwal (mis. App Check) dihormati sesuai waktunya.

### Gaya analisa (dari aturan proyek)
Bertindak sebagai tenaga ahli hidrologi senior: formal, teknis, sistematis, runtut, gaya laporan hidrologi profesional; bahasa
Indonesia/English/日本語/中文 sesuai kebutuhan. Setiap hasil analisa: (1) distribusi terpilih, (2) justifikasi teknis,
(3) tabel curah hujan rancangan final, (4) `[data perlu dilengkapi]` bila data kurang; sajikan dalam subbagian rapi dengan
tabel + interpretasi, akhiri dengan kesimpulan kualitas analisa yang mengikuti hasil hitungan.

## 5. Konvensi teknis (jebakan yang pernah terjadi)

**Tampilan dan CSS**
- Nama kelas `ok`, `er`, `w`, `nt` punya `::before` (ikon kotak pesan). Jangan dipakai pada wadah grid/flex: muncul item tambahan (kartu 1.1 pernah pecah per kata).
- Nama kelas/id yang sudah terpakai: `.skl` (skeleton loader; pakai nama lain), id `slbox` (kemiringan sungai). Cek `grep` sebelum memberi nama baru.
- Warna tema hanya variabel yang ada: `--sf`, `--tx`, `--c1`, `--ac` (bukan `--card`/`--pri`). Gaya yang disuntik JS perlu selektor `:root[data-theme="dark"]` juga (tema manual menulis ulang media query).
- Huruf aplikasi Plus Jakarta Sans (`@font-face` di `muka.css`, dipakai lewat `body` di `app.css`, `word-spacing:.1em` karena spasinya sempit; dijaga `uji_huruf`). Jangan menulis `font-family` sendiri di kartu. Mandarin, Jepang, dan simbol seperti Δ ≤ memakai huruf perangkat. Gambar ekspor dan lembar cetak tetap memakai huruf masing-masing.
- Kotak hasil di kartu beranda (`hnum` dan `pasKotak` di `ui.js`, dijaga `uji_kotak_beranda`): semua kotak sebaris di HP dan laptop (pilihan pengguna 2 Jan 2027); bila ada teks yang tidak muat (Qp lima angka, huruf diperbesar) kartu itu menjadi tiga sebaris. Jumlah sub-DAS (`hasil.sd`) dan titik GPM berbobot (`hasil.gpm`) dicatat `ringkas` di `project.js`; pekerjaan lama belum memuatnya, jadi kotaknya tidak tampil sampai pekerjaan itu tersimpan lagi. Jangan diisi perkiraan.
- Gaya tampilan bersih di `rapi.css`, semua aturan berawalan `html.rapi`.
- Pilihan tampilan Original (bawaan) atau Timbul (`tampilan-gaya.js`, `timbul.css`, `localStorage hidro-gaya`, tidak ikut Pekerjaan, dijaga `uji_tampilan_timbul`): dipilih lewat ikon palet di kiri ikon info beranda. Di Timbul tidak ada garis tepi pada kartu, tombol, isian, dan kotak apa pun (kecuali kontras tinggi); kedalaman hanya dari bayangan. Aksen biru; hanya tulisan "(dipakai)" (kelas `dpk`) dan tombol Pakai/Terapkan yang hijau. Kartu debit puncak tab 5 hanya menyalin angka dan menggerakkan `#hssp`. Nama di tombolnya pendek dan sama di 4 bahasa (SCS, Snyder, ITB-1/2, Nakayasu; dijaga `uji_tombol_hss`), jangan diambil dari teks `#hssp` yang sudah diterjemahkan. Komponen baru yang bergaris tepi perlu aturan di `timbul.css`.
- Tombol emboss dan sejajar (`tombol.css`, dijaga `uji_tombol`) berlaku di Original dan Timbul, tidak di kontras tinggi. Di HP, tombol di dalam `.mt`, `.gnaksi`, `.lyrtb`, `.nrh`, `.xrh`, `.hubc` otomatis menjadi kolom sama lebar; tombol baru cukup ditaruh di salah satu wadah itu, tanpa gaya sendiri.
- Catatan panjang: 1–3 kalimat inti, rincian di `<details class="nrc"><summary>Rincian…</summary><div>…</div></details>` (jangan di dalam `<p>`).
- Ikon garis SVG `IKW` (inti-dasar.js). Di string kutip tunggal tulis `'+IKW+'`, bukan `${IKW}`; `tools/uji/uji_teks_templat.js` memeriksa sisa `${`.
- Grafik lewat `chart()` (inti-dasar.js; opsi `nolog`, `nopick`, `rank`, `ylog`, `xlo/xhi`); tombol Salin/PNG/skala dipasang otomatis oleh `alat-grafik.js`.
- Desktop ≥1100 px: `desktop.css`; jangan menambah kotak KPI besar di dalam kartu (pengguna menolak), pakai satu baris ringkasan di kepala tab (`indikator.js`, ≤3 butir). Nilai dari kartu lain cukup menyebut nomor kartunya, tanpa tombol lompat antar tab.
- Tab 1–3 berisi 3, 3, dan 6 kartu. Tiap kartu: satu kalimat `.sub.kk`, lalu isian, lipatan `details.lip`, dan paling banyak tiga butir Rincian lewat `rinci(...)` (dijaga `uji_susunan_awal`). Tab 3: 3.1 batas dan sungai (tombol Kirim, `#rvdasar`), 3.2 CN, 3.3 Parameter DAS (tabel per sub-DAS, penelusuran, DAS utuh sebagai pembanding), 3.4 hujan wilayah, 3.5 bobot, 3.6 Ct/Cp; **jangan usulkan subtab lagi** (sudah dicoba dan dibatalkan pengguna).
- Tab 4–5 berisi 7 dan 6 kartu (dijaga `uji_susunan_tab_4_5`). Rincian lama ada di lipatan kartunya (`lip(id,judul,isi)`, digambar ulang lewat `isiUlang` agar tidak menutup); `#out` = 5.3 `#hgbox` + 5.4 `#qabox`, `#hyout` di 5.1, `#tcout` di 5.2 (ditulis `tab5Isi`). HSS dipilih di bilah atas tab 5. Kartu pembanding ada di tab 6, keruntuhan di tab 8, isian HEC-HMS di tab 11 tetapi tetap dilaporkan di bagian hidrograf.
- Kartu 5.5 Skenario HSS 1, 2, 3 harian (`hujan-berurutan.js` mesin tanpa DOM, `skenario-harian-grafik.js` semua gambar dan tabel, `skenario-harian-kartu.js` kartu `#hdbox`, dijaga `uji_skenario_harian` dan `uji_excel_harian`): hujan n hari = analisis frekuensi maksimum tahunan n hari berturut-turut; pembagian antarhari dari kejadian nyata (dipakai kejadian dengan Qp median); SCS-CN menerus dengan laju resapan minimum HSG (`#hdfc`, kosong = otomatis). Hanya pembanding, debit desain tetap 1 hari; PMF 2–3 hari belum tersedia. Grafik semua kala ulang 24/48/72 jam, tabel, dan rinciannya ikut jurnal 11.1, laporan 11.2 (`c.lapor` seperti `#kpbox`), dan Excel. **Jangan menambah isian "urutan hari"** atau menyebar kartunya ke tab lain (ditolak pengguna). Kala ulang yang dirinci = `HidroBerurutan.kalaRinci` (bilah atas, termasuk PMF); grafik semua kala ulang selalu tampil. Warna garisnya `--kt0`..`--kt11` (`app.css`, pilihan pengguna: warna-warni seperti grafik PMF, bukan gradasi), satu warna tetap per urutan kala ulang. PMP 48/72 jam (`B.hujan(n,'PMF')`) = `pmpFull` pada seri maksimum 2/3 hari × 1,05/1,04; taksiran karena Km untuk 24 jam, jadi catatan [data perlu dilengkapi] wajib tetap ada.
- Tab 6, 7, 8, 9, 11 berisi 12/3/3/3/4 kartu (dijaga `uji_susunan_tab_6_11`). Isi lama yang digabung tetap memakai id semula di dalam lipatan: `#snbox` di `#kppbox`, `#rsbox` dan `#snibox` di `#rsgbox`, `#ksbox`/`#mlebox`/`#stlbox` di `#ujlbox`. Laporan 11.2 mencari kartu lewat id, bukan judul; nama dan kalimat formalnya di `RCK` (laporan-perhitungan.js).
- Jangan memakai `alert`, `confirm`, atau `prompt` bawaan peramban (jendela "… says" tidak ikut tema dan bahasa). Pakai `HidroDialog` (`dialog-aplikasi.js`): `kabar(teks)` untuk pemberitahuan (#hptoast), `await tanya(teks,{ok,bahaya})` untuk konfirmasi, `await isian(teks,awal)` untuk nama. Dijaga `cek_statis` dan `uji_dialog_aplikasi`; uji yang mengonfirmasi menekan `#apdlg [data-apd="ok"]`.
- Proses yang perlu ditunggu (ambil data, hitungan panjang, AI) memakai satu bentuk kemajuan: ikon berputar, nama tahap, persen tebal di kanan, garis biru di bawahnya; persen dari pekerjaan yang benar-benar selesai, dan sebelum diketahui tampil waktu tunggu. Contoh: `narasi.js` (`.nrjl`) dan `banjir-kejadian-kartu.js` (`.bkmj`).
- Kartu 6.3 Banjir kejadian nyata: mesin `banjir-kejadian.js` (tanpa DOM, memakai `kvPe` dan `sdRun` dengan `o.P`, jadi tidak ada rumus baru) dan `banjir-kejadian-kartu.js`. Kejadian dan hujannya tersimpan di `#bkdata`; waktu setempat disimpan sebagai tanggal + `z`, GPM memakai UTC. Hujan otomatis lewat `hujan-imerg.js` → `server/hujan-worker` (alamat di `hujan-config.js`; `alir` = kemajuan per titik, `segar` = lewati simpanan server untuk tombol Ambil ulang; kosong = hanya berkas). Batas Final/Late diatur di `wrangler.toml`, bukan di aplikasi. Kolom tanggal yang sama dipakai untuk mencari: rentang > 10 hari atau kosong = daftar hujan langka (`langka`, `kalaUlang` = letak di antara hujan rencana tab 4 tanpa interpolasi). Kelas `norc`: tidak masuk laporan. Dijaga `uji_banjir_kejadian` dan `uji_hujan_server.mjs`.
- Tab 10 berisi 4 kartu: tiga kartu peta (`plotHtml`, dijaga `uji_peta_cetak`) dan 10.4 2D genangan banjir. Lembar cetak disusun dalam mm A4 (`plGeom`); semua teksnya wajib lewat `hurufAman`, karena WebView Android memaksa font-size di bawah 8 menjadi 8 sehingga baris legenda bertumpuk. Teks lembar diterjemahkan (`plTr`) sebelum lebarnya diukur. Peta dasar gratis dan bayangan relief (Horn 1981) ada di `peta-dasar.js`, dipakai juga peta tab 3; citra Esri tidak dipakai untuk cetak.
- Warna teks peringatan memakai `--warn`, galat `--err`, baik `--c3`; `--c2` hanya untuk garis dan bidang karena kontrasnya di bawah 4,5:1 sebagai teks. Contoh isian (placeholder) beberapa baris di TSV ditulis dengan `\n` dan `\t`. Teks di dalam SVG yang memuat nama data diterjemahkan lewat `plTr`. Dijaga `uji_kontras_label`.
- Daftar cek analisa (`daftar-cek.js`, dijaga `uji_daftar_cek`): butir ditambah lewat `add(status, judul, hasil, kunci kartu di K, id bagian, nama bagian, langkah)`. Kunci `K` = awal judul kartu, jadi mengganti nama kartu harus ikut mengubah `K`. Patokan tanpa rujukan baku = `info`, bukan `periksa`. `butir()` hanya membaca hasil dan tidak boleh memicu hitungan; bentuk `s`, `t`, `v` dipakai Excel dan kedua laporan.
- Narasi AI laporan (`narasi.js` tampilan dan fakta, `narasi-periksa.js` pemeriksa tanpa DOM, dijaga `uji_narasi`): AI menulis penanda `{kunci}` dan `[[rujukan]]`, aplikasi mengisi angka dan sitasinya; kalimat dengan angka, rujukan, atau nama tempat di luar hasil ditolak. Hasil hitungan baru yang perlu dinarasikan ditambah di `fakta()`; instruksi tiap bab ada di server (`BAB_NARASI`, `POST /narasi`, urutan `PENYEDIA_NARASI`; model yang dipilih sendiri di kartu 11.1 dikirim sebagai `penyedia` dan tidak pindah ke cadangan). Isi `fakta()` tidak boleh bergantung pada kala ulang yang sedang ditampilkan di tab 5, karena draf akan dianggap basi. Nama Pekerjaan, DAS, stasiun, dan koordinat tidak boleh masuk `fakta()`. Draf tersimpan di `#nrdata` dan tidak dipakai bila sidik faktanya berbeda.
- Tab 8 berisi 4 kartu; 8.1 Geometri bangunan (`#gbbox`, dijaga `uji_geometri_bangunan`) adalah sumber tunggal ukuran bendungan, check dam, dan sabodam: `geometri-bangunan.js` (ukuran, lengkung as, kelengkapan; tanpa DOM), `geometri-gambar.js` (pandangan, SVG, lembar putih, DXF R12 bersatuan meter; tanpa DOM), `geometri-3d.js` (tampak 3D; letak daun, engsel, dan rumah pengangkat dari `pengangkat()` di `geometri-bangunan.js`, sama dengan gambar 2D dan hanya untuk gambar), `geometri-kartu.js` (kartu, geser titik, layar penuh). Isian lama pindah ke sini dengan id tetap (`rvtab`, `rvc`, `rvb`, `rvtop`, `gndas`, `gnatas`, `gnvol`, `krbb`, `krbmode`, …); isian baru ada di JSON `#gbdata` (`name="gb_*"`). Sesudah jenis dipilih, `sjh`, `krbhw`, `krbv`, `krbas` ikut otomatis; nilai lama yang berbeda tetap dipakai sampai Samakan ditekan, dan sebelum jenis dipilih semuanya seperti dulu. Tampak 3D: `geometri-3d.js` (WebGL murni; satu jari memutar, dua jari memperbesar, menggeser, dan memutar di titik yang dijepit, lalu titik tumpu pindah ke permukaan di tengah layar; air bergerak paling cepat 30 gambar/detik, hanya selama tampak, berhenti sendiri bila perangkat lambat atau animasi dimatikan; tanah digambar ulang hanya saat pandangan berubah; nama bagian dan panahnya di `.gb3l` memakai kanvas, jangan SVG, karena kartu mengenali gambar 2D dari adanya `svg`; kisi s, n dengan garis patah di tepi bangunan; konteks dilepas saat pindah tampak; bila WebGL tidak ada, tab 3D tidak tampil). Tulisan gambar diletakkan `letakTeks`, tidak boleh bertumpuk (diuji di semua susunan), menghindari bagian bangunan yang kecil, dan yang tergeser diberi panah putus-putus melengkung (`penunjuk`, dipakai juga tampak 3D, PNG, dan DXF). Letak spillway dan pintu: di tubuh, lengan samping, atau terpisah (di luar sandaran, s < 0 atau s > S), dengan jarak dari sandaran dan serong; hanya memengaruhi gambar. Template Excel: `template-geometri.js`, diunggah di kartu 1.1; kotak berkasnya sengaja tanpa id supaya berkas tidak diputar ulang dan menimpa isian. Ukuran taksiran (tanda *) hanya untuk gambar dan tidak boleh masuk hitungan debit. Label gambar diterjemahkan lewat `plTr`, ditulis dengan huruf biasa di kamus.
- Layar penuh kartu 8.1 (`.gbdlg`): panel "Semua isian" memindahkan elemen isian kartu yang sama (`pinjam()`/`kembali()`), jadi isian baru di kartu otomatis ada di layar penuh asalkan berada di salah satu kelompok `BAGIAN`; kelompok yang dibuka tiap gambar ada di `BUKA`. Warnanya memakai variabel tema.
- Buku panduan geometri (`#pgbuka`, `#pgdlg`, dijaga `uji_panduan_geometri`): `panduan-geometri.js`; panah bernomor ke tiap isian digambar `panduan-penunjuk.js` dari letak di `g.tanda` (`geometri-gambar.js`), nomornya dibagi `tataNomor()`; isian baru yang punya letak di gambar wajib diberi `tanda`; isi di `BAB`, arti isian di `ARTI`, contoh di `CONTOH` (turunan `HG.CONTOH`). Gambarnya dibuat langsung oleh penggambar 8.1, jadi ikut berubah bila penggambarnya berubah. Isian baru di 8.1: tambahkan artinya di sini dan di `analisa_93_panduan_geometri.tsv`.
- Kartu 10.4 2D genangan banjir (`#gnbox`, dijaga `uji_genangan_2d`): `genangan-mesin.js` (inersia lokal, tanpa DOM; inti WebAssembly dari `tools/wasm/genangan-inti.c`, cadangan JavaScript yang sama), `genangan-medan.js` (koreksi tajuk, Manning, laut, jalur air, bahaya ARR 2019), `genangan-sumber.js` (elevasi: GeoTIFF pengguna, lalu Copernicus GLO-30 dan lahan WorldCover lewat server `/medan`, cadangan Terrain Tiles + WMS dengan peringatan), `genangan-kerja.js` (Web Worker), `genangan-peta.js` (gambar), `genangan-grafik.js` (grafik debit dan luas dengan garis waktu, di kanvas), `genangan-kartu.js`. Luas tiap tutupan lahan tergenang dari susunan kelas per sel `G.lh` (urutan `HidroMedan.LAHAN`). Sungai di hilir punya palung sendiri di dalam sel (`genangan-palung.js`, Neal dkk. 2012, muka air implisit; dipanggil `HidroMedan.susun` bila `o.palung` ada): letak, lebar, dan muka air dari DEM 1″ (`HidroAlurSungai.alurDem`), n 0,04 (Chow 1959). Hasil di peta memakai palung paling dangkal (dasar = muka air DEM − kedalaman normal debit awal) atau kedalaman ukur `#gnpal`; waktu tiba tercepat (`gndata.rt`, dihitung sesudah hasil utama tampil, tidak ikut `cap`) memakai palung yang tepat mengalirkan debit 2 tahun tab 5 dan n 25% lebih kecil. Tanpa palung air berhenti sebelum laut dan waktu tiba terlalu lambat (Way Apu, 27 Des 2026). Di sel sungai `hm` = kedalaman dari dasar palung, `G.z` = dasar palung, `G.rupa` = medan untuk gambar 3D (rata-rata sel), dan `bagianBasah` = bagian sel yang basah; `keluar` mesin sudah memuat air dari ujung palung. Muara dan muka laut (`genangan-muara.js`, `pasang-surut.js`, dijaga `uji_muara`): `#gnml` = `0` (tetap 0 m, bawaan; angkanya harus sama dengan sebelum pilihan ini ada), `isi` (`#gnmlv`), atau `pasut` (`#gntgl`, `#gnjmr` = saat runtuh, waktu setempat). Di mesin muka laut tetap 0; yang digeser datumnya (`S.geser` tiap 10 menit), didahului putaran 24 jam, dan hitungan kedua tanpa banjir (`acuan`) supaya tanah yang basah hanya karena pasang tidak tercatat tergenang. Tetapan pasang surut di `www/data/pasut.bin` (NOAA STOFS-2D-Global, dibangun `tools/pasut-data/bangun_pasut.py`); selisihnya terhadap alat ukur ada di `HidroPasut.ALAT`, besar di laut dangkal. Di dekat muara muka laut menahan kenaikan air, jadi simpul sungai digambar begitu debit banjirnya terasa (`sampai()` di `genangan-mesin.js`), sedangkan waktu tiba tetap memakai kenaikan 0,1 m; sebaran di laut hanya dihitung dari air yang di gambar sudah menyentuh garis pantai, supaya tidak mendahului sungainya. Dengan alur terbaru, jalur sungainya dipaksa mengikuti `jejak` dari `koreksi()` sampai muara. Sebaran air di laut (`F[j].l`, kepekatan per sel laut `G.air`) hanya ilustrasi: jangan dimasukkan ke `F[j].d`, `hm`, luas, tabel, GeoTIFF, atau laporan; hasil tersimpan versi lama tidak memilikinya. Debit bobol tetap dihitung kartu 8.3; isian elevasi dan volume ditulis ke `#krbhw` dan `#krbv`. Ringkasannya di `#gndata`; hasil lengkap hitungan terakhir hanya di perangkat (lihat Simpanan peta). Interpolasi per piksel layar hanya cara menggambar; angka tetap per sel. Jangan mengubah teks HTML berulang selama animasi (memicu pengamat seluruh halaman), tulis di kanvas.
- Penampang sungai dan tanggul di kartu 10.4 (`#gnpen`, dijaga `uji_penampang_sungai`): `penampang-sungai.js` (rumus tanpa DOM, dipakai juga mesin dan Web Worker), `penampang-kartu.js` (isian, gambar, template Excel yang diunggah di kartu 1.1). Baris = [km, lebar, kedalaman dari tebing, elevasi tebing, n, tanggul kiri, tanggul kanan]; null = tetap dari DEM. Tabel kosong tidak mengirim apa pun ke mesin dan tidak masuk sidik `sig`, jadi angka lama tidak berubah. Kiri = menghadap hilir. Tanggul terendah dari kedua sisi ditambahkan ke tebing sel sungai; sisi yang lebih tinggi menjadi ambang lebar 1,7·L·H^1,5 (Villemonte bila terendam) di sisi selnya (`sisi`, `tanggul()` di `genangan-mesin.js`), sedangkan aliran 2D di sisi itu ditutup. Kedalaman isian mengganti `#gnpal`. Dengan penampang isian, keadaan awal ditenangkan lagi dengan langkah 10 detik (`U.isian`).
- Garis batas sungai di kartu 10.4 (`#gngaris`, `#gnkel`, dijaga `uji_garis_batas`): `garis-batas.js` (rumus tanpa DOM), `garis-kartu.js` (satu peta isian yang langsung tampil untuk titik awal, garis masuk, dan garis keluar; garis usulan; kotak koordinat tanpa id). Titik awal dan garis masuk saling menggantikan. Di layar sentuh satu jari menggulir halaman, dua jari menggeser peta. Garis menjadi dinding bertangga di sisi sel; sungai dipotong tepat di kedua garis. Garis masuk hanya untuk Banjir sungai: selama sungai meluap, debit dibagi menurut daya alir Manning. Garis keluar: aliran normal dengan kemiringan sungai setempat, atau muka air tetap `#gnkel`. Tanpa garis, tidak ada yang dikirim ke mesin dan sidik `sig` tidak berubah. `#gnpkr` = baris penampang dari tombol Isi dari perkiraan; baris yang masih sama persis disebut perkiraan di kartu dan laporan. Awalan id arsiran gambar SVG tidak boleh membentuk id yang sudah ada (`gnp`+`t` pernah menimpa peta hasil `#gnpt`).
- Debit pintu radial (`HidroGeometri.debitRadial`, dipakai `rvGate`, kartu 10.4, dan lembar Excel Waduk `Wd_engsel` sampai `Wd_Qradial`): Clemmens dkk. (2003)/USBR PAP-1063, dari tinggi engsel dan jari-jari daun, aliran bebas. Hanya bila `gbdata.rumusPintu` = `radial` dan kedua ukuran itu lengkap (`dataRadial`); selain itu rumus sluice gate. Pekerjaan lama tidak punya kunci itu, jadi angkanya tetap sampai pengguna menggantinya. Rumus berpangkat tetap (T^0,16·B^0,72·H^0,62) sudah dicoba dan ditolak: melampaui batas fisik b·w·√(2gH) pada bukaan kecil.
- Bendungan di peta 3D kartu 10.4 (`bendungan-peta3d.js`, dijaga `uji_bendungan_peta`): hanya gambar, dibuat dari isian kartu 8.1 saat hasil ditampilkan (`R.bend`), lewat `HidroGeometri3D.susun(G,U,true)`. Muka waduk dari `gndata.wd.ht`, atau `gndata.mk` (perkiraan dari volume yang sudah keluar) bila debitnya rumus empiris; rekahan akhir `gndata.rb` = [lebar rata-rata, tebing, jam, dasar, lubang rembesan]. Rekahan dipotong di shader, jadi jaring tubuh bendungan cukup dibuat sekali. Tanpa koordinat sandaran, letak dan arahnya diperkirakan dari bentuk lembah. Di lapisan Animasi, air 2D di sekitar bendungan hanya digambar melebar dari tempat keluarnya (`saring`; rumusnya ada di JS dan shader, ubah keduanya) dan sel di hulu as tidak digambar; celah antara ujung bendungan dan tebing peta ditutup `tebing`. Hasil hitungan tidak diubah.
- Air yang dialirkan di kartu 10.4 (`#gnair`, dijaga `uji_banjir_waduk`): `banjir` (hidrograf langsung dari titik awal), `spillway`, `limpas` (overtopping, bendungan utuh), `runtuh`, `gabung`. Nilai `banjir`, `runtuh`, dan `gabung` ada di pekerjaan lama; artinya tidak boleh berubah. Hidrograf dari tab 5 atau isian sendiri (`#gnhid`, `#gnhtx`; berkasnya diunggah di kartu 1.1, kotaknya tanpa id). Air lewat waduk dihitung `pengosongan-waduk.js` (neraca air datar implisit, tanpa DOM) lewat `genangan-debit.js`: spillway dan pintu memakai `rvO` kartu 8.2, puncak bendungan ambang lebar 1,7·L·H^1,5, rekahan trapesium Fread (1988) yang membesar lurus, rembesan lubang 0,6. Debit runtuh bawaan tetap rumus kartu 8.4; `#gnrun` = `waduk` memilih pengosongan waduk, dan rumus Froehlich ditampilkan sebagai pembanding. Panjang puncak yang hanya taksiran gambar tidak dipakai (diminta diisi bila air melimpas). Muka air waduk tersimpan di `gndata.wd.ht` ([jam, m]). `genangan-asal.js` = titik awal di peta dan pembaca berkas hidrograf.
- Keterangan banjir di layar peta kartu 10.4 (`.gnasal` di `#gnpt` dan judul layar penuh, dijaga `uji_asal_banjir`): kala ulang (`gndata.T`), sejak jam berapa yang masuk tinggal aliran dasar (`gndata.qb`, hanya Banjir sungai dari tab 5), dan jam hidrograf berakhir bila debit terakhirnya diteruskan `debitDari()`. Isinya dari ringkasan hasil yang sedang tampil, bukan dari tab 5; hasil lama tanpa `qb` tidak ditebak aliran dasarnya. Hanya keterangan, debitnya tidak diubah.
- Pilihan "Alur sungai terbaru" di kartu 10.4 (`#gnalur`, mati secara bawaan, dijaga `uji_alur_sungai`): `alur-terbaru.js` (tampilan; hasil yang dipakai di `#gnalurdata`), `alur-citra.js` (Sentinel-2 L2A di S3 `sentinel-cogs`, dibaca langsung peramban per blok, tanpa server), `alur-kerja.js` (Web Worker), `alur-sungai.js` (rumus tanpa DOM: alur DEM, tanda air MNDWI + NDWI, lintasan berbiaya terkecil, koreksi DEM). Garis pengguna (KML, KMZ, GeoJSON) lewat jalur yang sama. `HidroMedan.susun` hanya memanggil `koreksi` bila `o.alur` ada. DEM diubah hanya di ruas yang bergeser > 30 m (satu sel DEM); ruas yang menembus tanah > 10 m di atas sungai ditolak dan alur lama dipertahankan. Alur baru digali sampai muka air DEM, bukan dasar sungai ([data perlu dilengkapi]). Saat menyala, hitungan diulang dengan alur lama sebagai pembanding (`gndata.al`). Sidik isian (`sig`) hanya memuat alur bila pilihannya menyala, jadi hasil lama tetap terbaca. Peta alur punya pilihan latar: Citra 2024 (EOX) atau Citra terbaru (berkas `TCI` 10 m, diunduh hanya atas tombol setelah ukurannya disebut, ±14 MB di Way Apu; `cariWarna`, `warna`, `lapisan` di `alur-citra.js`; diperjelas di Web Worker `citra-warna.js`). Latar hanya untuk dilihat, tidak tersimpan di Pekerjaan dan tidak ikut hitungan. Jangan dikelirukan dengan `alur-kartu.js`.
- Simpanan peta (`simpanan-peta.js`, dijaga `uji_simpanan_peta`): IndexedDB `hidro-peta`, terpisah dari `hidro-proyek`, tidak ikut cloud. Tiga jenis dengan batas sendiri (peta 50 MB, medan 150 MB, hasil 100 MB; terlama tidak dipakai dihapus lebih dulu): petak citra dan relief per URL, potongan berkas `/medan` per rentang byte, dan hasil lengkap terakhir per Pekerjaan per kartu. Hasil hanya dibuka lagi bila `cap` = sidik `#gndata`/`#hldata` sama, jadi peta dan angkanya pasti dari hitungan yang sama. Semua kegagalan simpanan diam-diam kembali ke cara tanpa simpanan. Citra kartu 10.4 dan 10.5 disusun dari petak (`susun({petak:true})`); lembar cetak tab 10 tetap WMS. Bila susunan hasil (`utuh`) berubah sehingga hasil lama tidak terbaca, ganti juga awalan `sig`. Pemantau kelas kartu wajib lewat `pantauKelas`, karena `ccApply` menulis kelas yang sama berulang kali dan dua kartu bisa saling memicu tanpa henti.
- Kartu 10.5 2D banjir di hulu bendungan (`#hlbox`, dijaga `uji_hulu_2d`): hujan efektif per jam dari `HidroBerurutan.skenario` (kartu 5.5; 24/48/72 jam, 1,01 tahun sampai PMF; 0,5 PMF = setengah hujan efektif PMF) jatuh merata di semua sel DAS. `hulu-medan.js` (batas DAS ke sel, alur menerus dengan priority-flood dan breaching, ukuran sungai), `hulu-mesin.js` (hitungan; inti WebAssembly dari `tools/wasm/hulu-inti.c`, cara membangun di baris pertamanya, `INTI` diganti hasil base64-nya), `hulu-kerja.js` (Web Worker), `hulu-kartu.js`; sisanya memakai modul `genangan-*.js` lewat `HidroGenanganKartu.alat`. Mesinnya terpisah dari kartu 10.4 (`genangan-mesin.js`). Sungai (tampungan ≥ 1 km²) punya lebar, kedalaman, dan panjang sendiri di dalam sel (Neal dkk. 2012) dengan muka air implisit; lereng dan bantaran inersia lokal 2D dengan gesekan implisit penuh. Lebar = isian `#hllebar` atau 7,2·Q2^0,5 (Andreadis dkk. 2013), Q2 = debit 2 tahun hidrograf tab 5 sebanding luas^0,75; kedalaman = kedalaman normal Manning (n Jarrett 1984) untuk Q2. Rentang debit = kekasaran ±25% dan lebar 0,5–1,5 kali, dihitung sesudah hasil utama tampil. Debit 2D disembunyikan di kartu dan laporan sampai ada debit banjir terukur untuk kalibrasi (keputusan pengguna 28 Des 2026; `DEBIT2D=false` di `hulu-kartu.js`: puncak, jam puncak, rentang, garis, dan persen tidak tampil, rentangnya tidak dihitung; puncaknya tetap di `#hldata`). Bila `DEBIT2D` dinyalakan lagi, debitnya tetap disembunyikan saat C Creager > 150 (`lewat()`). `uji_hulu_2d` menguji kedua keadaan. Debit 2D hanya pembanding, dan masih naik bila sel makin kecil (Way Apu 100 tahun: sel 123, 93, 61 m = 2.786, 3.129, 3.319 m³/s). Ukuran sel mengikuti luas DAS (`SEL`) dan mode hitungan (`#hlsel`; nilai simpan tetap `cepat` = Standar, `teliti` = Performa tinggi). Mode Performa tinggi boleh memakai GPU: `hulu-gpu.js` (WebGPU, dijaga `uji_hulu_gpu`) memuat rumus dan langkah waktu yang sama dengan `hulu-mesin.js` + `hulu-inti.c`, jadi perubahan di salah satunya wajib diikuti yang lain. `hulu-kerja.js` mengadu GPU dan CPU sebentar di awal; GPU dipakai hanya bila lebih cepat dan kedalamannya sama (< 1 mm), dan bila gagal di tengah jalan hitungan diulang dengan CPU. Ringkasan disimpan di `#hldata`. Di peta, sungai digambar sebagai garis halus (`G.alur`, `alur()` di `genangan-peta.js`): warna = nilai sel yang dirata-ratakan di sepanjang alur, lebar = besar sungai; hitungan, tabel, dan GeoTIFF tetap per sel. Peta di kartu ini `hulu-peta3d.js` (WebGL2 tanpa pustaka, dipakai juga kartu 10.4: 2D/3D, lereng bercahaya dari `G.lereng`, partikel arus, warna menerus; dijaga `uji_peta_3d`) dengan antarmuka sama seperti `HidroGenanganPeta.buat`; tanpa WebGL2 dipakai peta kanvas lama, dan gambar unduhan serta laporan selalu dari `lembar()`. Tulisan di atas peta digambar di kanvas, jangan diganti teks HTML (mengubah DOM tiap bingkai memicu pemeriksaan seluruh halaman). Citra di layar: Sentinel-2 dari simpanan perangkat tampil lebih dulu, lalu diganti Esri World Imagery (`HidroPetaDasar.esri`, paling dekat zoom 18) bila ada internet; petak Esri tidak disimpan di perangkat dan tidak dipakai untuk unduhan atau laporan, atribusinya wajib tampil, dan bila ditolak peta kembali ke Sentinel-2. Pilihan tampilan Citra satelit atau Model (`localStorage hidro-peta-tampilan`): Model memakai medan abu polos dan muka air = dasar + kedalaman hasil 2D yang berwarna menurut kecepatan; warna animasinya (`localStorage hidro-peta-warna`) bisa kedalaman, kecepatan, atau kelas bahaya per waktu, dan batas kelas di shader `AIR` harus sama dengan `HidroMedan.bahaya`; warna kecepatan berganti tiap 0,5 m/s dari 0 sampai ≥ 7 m/s (15 warna, satu sumber `HidroGenanganPeta.KELAS.vm`: peta 3D, peta kanvas, legenda, dan gambar laporan); gerakan air saat animasi (`air-bergerak.js`, `HidroAirBergerak`: tekstur riak dan buih yang dihanyutkan kecepatan hasil hitungan di kartu grafis lalu disinari; bila kartu grafis tidak bisa menggambar ke tekstur pecahan, dipakai riak sederhana program `pT`; sakelar Riak air) hanya efek tampilan dan tidak boleh mengubah angka, warna kelas, atau garis tepi air. Saat animasi warna kecepatan digambar menerus dan legendanya ikut menerus (`bilah(q,true)`), lapisan lain dan gambar unduhan tetap bertingkat. Pengatur di bawah peta (`.hlatur`) tiga kelompok: Animasi (kecepatan 0,5× sampai 1,75×, 1× = 48 detik untuk seluruh simulasi, `LAMA`; warna; tampilan medan), Air (opasitas bawaan 90%), Partikel (menyala bawaan, opasitas 60%); disimpan di `localStorage` `hidro-peta-kecepatan`, `hidro-peta-opasitas-air`, `hidro-peta-opasitas-partikel`, tidak ikut Pekerjaan. Uji khususnya: `AIR=1 node tools/uji/uji_peta_3d.js`. Garis sungai yang airnya < 8 cm tetap disambung ke hilir (`HidroGenanganPeta.sambung`) selama hulunya berair. Tombol layar penuh kartu 10.4 dan 10.5 di `layar-penuh.js`: peta dipindahkan sementara ke `<dialog>` di dalam kartu, grafiknya dibuat baru (`GP`) dan berjajar mendatar; di HP mendatar peta memenuhi layar, garis waktunya berbentuk grafik debit, dan tiga grafik dibuka dengan tombol Grafik (`css/peta-banjir.css`); grafik sempit (< 230 px) memakai susunan ringkas di `genangan-grafik.js`.
- Lapisan raster (CN otomatis) di tab 10 digambar sebagai citra, bukan persegi SVG. Tutupan lahan WorldCover diganti gambar 10 m + relief oleh `peta-lahan.js` (`HidroPetaLahan`, WMS publik Terrascope, dijaga `uji_peta_lahan`): hanya tampilan, luas kelas dan CN tetap dari raster `PG.lc`; kelas 10 m yang tidak ada di legenda memakai kelas raster dasar; layanan mati = raster dasar.
- Tema peta tab 10 (empat tombol `[data-pltema]` di kartu 10.1; nilainya disimpan di select tersembunyi `#pltema`: hujan, dem, soil, lc) dan opacity lapisan (`#plo-<lapisan>`) ada di `tema-peta.js` (`HidroTemaPeta`, dijaga `uji_tema_peta`). Tema hanya mengubah tampilan: lapisan menyala, legenda, judul, subjudul, sumber, nama berkas. Judul berganti hanya bila masih "awalan tema + nama DAS". Lapisan baru di peta wajib dibungkus `bungkus`/`atr` agar penggesernya berlaku, dan opacity awalnya sama dengan tampilan lama. Opacity DEM = `PG.demAlpha`, sama dengan `#dema` di tab 3; peta tab 3 tidak ikut tema.
- Peta jenis tanah: HSG ganda (A/D–D/D) memakai warna dan baris legenda kelompok pada padanan CN (`HidroTemaPeta.kelompok`, dijaga `uji_peta_tanah`), luas bermuka air tanah dangkal ditulis di bawahnya. Hanya tampilan; `PG.soil`, `CNC.aS`, dan kartu CN tetap memakai kelas asli.
- Lajur jam HP (`env(safe-area-inset-top)`) ditutup satu bidang biru tetap, `body::before` di app.css. Elemen `position:sticky` di tepi atas wajib memakai `top:env(safe-area-inset-top,0px)`, bukan `top:0`, supaya tidak naik ke belakang jam. Website tidak berubah karena nilainya 0. Dijaga `uji_kop_status`.
- Di HP hanya satu kartu terbuka per tab (`ccSatu`, `CCHP` di kartu-ringkas.js): kartu yang dibuka pengguna menutup kartu lain; laptop dan tombol "Buka semua" tidak dibatasi (dijaga `uji_satu_kartu`).
- Parameter DAS terisi sendiri dari KML/DEM (`das-otomatis.js`, catatan di `#dasauto`): hanya isian kosong, masih bawaan, atau masih sama dengan isian otomatis terakhir. Ketikan pengguna dan pekerjaan tersimpan tidak ditimpa. `foto()`/`kembali()` dipakai "Kembalikan batas sebelumnya".
- Impor peta 1.1 punya tiga isian (`impor-batas.js`, `HidroBatas`, dijaga `uji_impor_terpisah`, antar-perangkat `uji_impor_sinkron`): `#kml` = sub-DAS (id lama; berkas gabungan tetap terbaca), `#kmldas` = batas DAS (`PG.das`), `#kmlriv` = sungai. Hitungan tetap dari `PG.polys`; `PG.das` hanya untuk garis batas, kotak potong DEM, dan cek luas, atau menjadi satu poligon hitungan bila tidak ada sub-DAS impor. Peta yang menggambar batas DAS memakai `HidroBatas.poligon()`. Urutan sumber sungai: isian Sungai, berkas sub-DAS, berkas batas DAS (`PG.rivAsal`). Berkas diperiksa sebelum disimpan project.js; Hapus = berkas penanda `hidro-kosong`.
- Template hujan (`template-hujan.js`, `HidroTemplate`, tombol di kartu 1.1, dijaga `uji_template_hujan`): jumlah kolom diisi pengguna, awalnya = semua sel IMERG 0,1° yang beririsan dengan `PG.polys`; kotak nama mengikuti jumlah itu, koordinat pusat sel hanya di sheet Koordinat (`peringkat`: irisan terluas dulu, lalu sel tetangga terdekat; batas contoh tidak dipakai). Sheet Grid dari versi 0.6.30 tetap dibaca. Berkas dikenali dari penanda `HN-TEMPLATE GPM|STASIUN 1` di sheet Petunjuk; tanggal hh/bb/tttt, desimal koma, serta kode 8888/9999 hanya ditangani di jalur ini. Jangan memindahkannya ke `parseTable`: berkas pekerjaan lama dibaca ulang setiap dibuka, jadi angkanya bisa berubah. Bila susunan template diubah, naikkan nomor penandanya dan tetap baca nomor lama.
- Ukuran sub-DAS dari DEM (`sbGeoDem` di sensitivitas-subdas.js, dijaga `uji_sub_das`): S = cara 10–85% panjang alur (`sb1085`), bukan Taylor–Schwarz dua ruas. DEM dipotong pada kisi tetap dari titik asal berkas (`demKisi` di peta-gis.js), sehingga L, Lc, S tidak bergantung pada urutan impor atau batas yang aktif; jangan kembalikan kisi ke kotak batas DAS. Kemiringan DAS utuh (`rivNet`) tetap Taylor–Schwarz.
- Nama sub-DAS mengikuti data impor: `namaAtribut` (peta-das.js) mengambil kolom nama dari atribut KML bila `<name>` kosong atau semuanya sama; `namai` (delineasi.js) memberi hasil "Bagi otomatis jadi sub-DAS baru" nama sub-DAS impor yang paling banyak ditumpanginya. SD-n hanya bila tidak ada sub-DAS impor. Pekerjaan yang sudah SD-n: `nama-subdas.js` (#nmbox) mencocokkan letak dengan KML atau batas contoh, hanya mengganti nama, tersimpan di `#sbnama` (berkas KML tidak diubah). Tombol di batas otomatis meminta konfirmasi (`DL.tanya`) bila sub-DAS impor akan diganti; sub-DAS impor ikut tersimpan di KML hasilnya (`hidro-asal`, `DL.asal`) untuk tombol "Tetap memakai sub-DAS impor 1.1". Uji: `uji_nama_subdas`.

**Urutan dan penomoran**
- Urutan subbab per tab ada di `FORD` (kartu-ringkas.js). Nomor subbab dirujuk lewat `noJ(tab, judul, cadangan)`, jangan menulis nomor mati.
- Tab: 1 Data, 2 Koreksi bias, 3 DAS & hujan wilayah, 4 Hujan rencana, 5 Hidrograf banjir, 6 Analisis lanjutan (section `#p11`), 7 Kalibrasi,
  8 Penelusuran waduk, 9 Debit andalan, 10 Plotting peta, 11 Export & laporan, 12 Readme.

**Simpan dan pulihkan (project.js)**
- Snapshot semua input/select di `main`; kunci = `#id` atau `idBagian|data-…`. **Selalu beri id tetap** pada isian baru; jangan ganti/pindahkan id lama. Tabel sub-DAS (`data-sb`) memakai awalan `p11` walaupun kini berada di tab 3; kartu yang pindah dari tab 4/5 tetap memakai awalan `p1`/`p2` (`keyOf` di project.js).
- Status kompleks simpan di `<input type="hidden">` berisi JSON (pola `#pbdata`, `#skdata`); chip/checkbox pembantu tanpa id agar tidak tersimpan dobel.
- Selama pulihkan, gambar ulang ditahan oleh `tahan.js`. **Jangan tahan `render()`/`calc()` saat boot** (kartu sub-DAS hilang). Isian diterapkan sekaligus per putaran, lalu ditunggu satu kali; putaran berhenti bila isian yang berubah sama dengan putaran sebelumnya. `idle()` mengabaikan perubahan petak peta, pemberitahuan, dan beranda (`luarHitungan`).
- Nilai yang bisa "diketik atau ikut otomatis" (mis. CN sub-DAS) wajib mencatat asalnya di isian tersimpan (`#sbcned`): peristiwa `change` saat pekerjaan dibuka tidak berarti diketik pengguna (`HidroProyek.memulihkan()`).
- Kartu yang membutuhkan debit banjir memakai `sdBanjir(L,P,T,kunci)`, jangan konvolusi sendiri dengan `LAST.uhS`: itu HSS DAS utuh, sedangkan tab 5 memakai model sub-DAS. Metode lain (hujan efektif atau HSS berbeda) lewat `o.pe` dan `o.uh`. Dijaga `uji_debit_sama`.
- Waktu tunda HSS Snyder dihitung satu fungsi, `snyTp(p,tc)` (hidrograf.js): `#iTpN` `tc` = 0,6·tc (bawaan), `ct` = F·Ct·(L·Lc)^n. Pekerjaan tersimpan tanpa kunci `#iTpN` dipulihkan sebagai `ct`. Kode yang mengisi `#iCt` harus memindahkan pilihan ke `ct` (`setP` sudah). Dijaga `uji_waktu_tunda_snyder`.
- Kartu yang memakai hasil tab lain harus ikut digambar ulang: tab 9 lewat `daIkut()` (membandingkan R, luas, lintang, elevasi), tab 3 dan 10 lewat `pgIkut()`/`pgIkutHujan()`, uji kecocokan, MLE, dan ARF lewat `ujiIkut()`/`arfIkut()`. Tambahkan kartu baru ke `uji_kartu_segar.js`.
- Hitungan berat yang dipakai beberapa kartu disimpan lewat `simpanL(L, nama, kunci, fn)` (sensitivitas-subdas.js), per `LAST`. Kunci wajib memuat semua masukan di luar `LAST` dan isian model sub-DAS; hasilnya dikembalikan sebagai salinan bila pemanggil mengubahnya. Dijaga `uji_simpanan_hitung`.
- Animasi yang berjalan terus hanya boleh memakai `transform` atau `opacity`; animasi sudut gradien membuat HP menghitung ulang gaya 60 kali per detik.
- Lokasi pada peringatan (`lokasi-data.js`, `HidroLokasi`; dijaga `uji_lokasi_data`): setiap [data perlu dilengkapi] di layar ditulis `[data perlu dilengkapi 7.1 Kalibrasi]` dengan nama kartu yang dapat diketuk lewat `HidroLokasi.data(kunci,id)`, atau menyatakan "pada kartu ini"/belum ada kotak isian. Daftar kartu tujuan `K` hanya di sana, dipakai juga oleh Daftar cek. Status v di 3.3 (`KV.alur`) hanya hilang bila kalibrasi 7.1 memenuhi NSE/PBIAS dan v (atau penampang) sama dengan yang tercatat di `#kvcal`; mengubah angka v saja tidak menghapusnya.
- Peringatan menurut kondisi DAS di 3.3 (`waspada-das.js` rumus tanpa DOM, `waspada-kartu.js` tampilan `#wdbox`; dijaga `uji_waspada_das`): v dibandingkan dengan rentang dari kemiringan sungai dan Q2 DAS utuh (tidak bergantung pada v), L/Lc/S dengan hasil ukur peta (`SB.ukur`), CN dengan peta. Hanya memberi tahu beserta pengaruhnya pada Qp; isian tidak pernah diubah. Kalibrasi yang memenuhi syarat mengalahkan taksiran v. Batas 25%, CN 10%, dan 6·√A adalah batas aplikasi. Dasar taksirannya ditulis di butir Rumus dan Catatan pada Rincian kartu yang sudah ada (satu Rincian per kartu).
- Pekerjaan "Mulai kosong" (`kosong.js`) tidak boleh membawa data khas Way Apu: isian baru yang nilai bawaannya khas lokasi harus dikosongkan di `mulai()`, dan bila belum terisi ditampilkan sebagai [data perlu dilengkapi], bukan 0. Lintang dan elevasi tab 9 dari `daLat()`/`daZ()`, syarat lengkap dari `daKurang()`. `bersih()` hanya untuk simpanan versi lama. Dijaga `uji_pekerjaan_kosong`.
- Parameter hasil kalibrasi yang dipakai tab 5 dicatat di isian tersembunyi `#kvcal`; `KV.pakai` bernilai null begitu CN atau parameter waktunya diubah. Label "terkalibrasi" hanya dari sini, bukan dari `KV.cn` (hasil yang belum dipakai).
- CN hanya diisi di kartu 3.2 Nilai CN. Pilihan tersimpan di `#cnsrc` (`man`/`imp`) dan `#cnuse` (`das`/`sub`); kosong = belum dipilih, hitungan seperti semula. CN per sub-DAS tetap tersimpan lewat isian tersembunyi di kartu Model sub-DAS (`p11|k=CN&sb=n`); isian di kartu 3.2 sengaja tanpa id.
- Kotak kemajuan saat pekerjaan dibuka (`kotak-maju.js`, `css/kotak-maju.css`, gambar `img/awan-*.webp` dan `img/air-jaring.webp`; dijaga `uji_kotak_maju`): `restore()` memanggil `maju(persen, tahap)` hanya sesudah satu bagian selesai, tepat sebelum `idle()` supaya sempat digambar. Angka, garis, dan air digeser dengan transisi `transform`, tidak pernah melewati persen nyata. Jeda akhir 1–2,5 detik disetujui pengguna; uji otomatis melewatinya kecuali localStorage hidro-maju-uji=1.
- Simpan dikunci (`restoring`) sejak pekerjaan terbaca sampai pulih; jangan menaruh `await` sebelum kuncinya dipasang. Isian dari perangkat lain (`terapkan`) menunggu `pulih`. Uji: `uji_ketuk_saat_memuat.js`.
- Uji simpan-pulihkan: `tools/uji/uji_pilihan_tersimpan.js`; lintas versi = sajikan `www` versi lama (`git archive`) lalu baru di origin sama via `page.route`.

- DEM (`#dem`, `#gndem`, `#hldem`) hanya di perangkat, berapa pun ukurannya (`dem-cloud.js`, `dem-perangkat.js`; dijaga `uji_dem_perangkat`, emulator): cloud hanya menyimpan `{k}_meta` bertanda `lokal:1` dan penanda `lokal:{k:1}` di dokumen pekerjaan (= tidak ada potongan di cloud). DEM lama dihapus dari cloud hanya setelah isinya sama byte demi byte dengan berkas di perangkat; pekerjaan bersama hanya oleh pemilik. Karena tidak ada salinan lain, `P.del(id,true)` (keluar akun, muat ulang salinan) wajib menyisakan DEM. DEM yang dimasukkan di perangkat lain dipasang lewat buka ulang pekerjaan, supaya L, Lc, S tersimpan tidak tertimpa.
- Berkas besar yang tidak ikut ke cloud (`LOKAL_MAKS` di cloud.js; dijaga `uji_berkas_perangkat`, emulator): di perangkat lain catatan berkasnya `{files:[], kurang, asal}`. Berkas yang tidak ada di sini bukan berarti dihapus pengguna: `tulisKe` tidak boleh mengganti `fileSig`/meta-nya di cloud, dan `pull` tidak boleh menimpa berkas lokal walau meta di cloud kosong (versi lama masih bisa mengosongkannya).
- Status sinkron di beranda (`sinkron-beranda.js`, `css/sinkron-beranda.css`; dijaga `uji_sinkron_beranda`): `syncAll` di cloud.js melapor lewat `hidro-status-sinkron`, mengunduh yang terakhir diubah lebih dulu, dan satu pekerjaan yang gagal tidak menghentikan yang lain. Daftar `projects`, `dihapus`, dan `tim` wajib dibaca dengan `getDocsFromServer`: `getDocs` saat luring mengembalikan daftar kosong tanpa galat, sehingga salinan di perangkat bisa ikut terhapus. Tombol Muat ulang berjeda 2 menit (`hidro-muat-ulang`); coba lagi otomatis paling banyak 5 kali dan hanya di beranda.
- Pita pemeliharaan (`pemeliharaan.js`, `css/pemeliharaan.css`; dijaga `uji_pemeliharaan` dan `uji_aturan_pemeliharaan`): sakelar di Panel admin menulis `status/aplikasi`. Kalimat "Semua pekerjaan aman dalam cloud" hanya tampil bila `HidroCloud.belumMasuk()` = 0; jalan baru yang menahan kiriman ke cloud wajib ikut dihitung di sana.
- Pengumuman (`pengumuman.js`, `css/pengumuman.css`; dijaga `uji_pengumuman` dan `uji_aturan_pengumuman`): satu pengumuman aktif dari Panel admin di `status/pengumuman`, tampil di halaman muka dan beranda. TTL Firestore perlu paket berbayar, jadi sesudah `habis` server menolak baca dan aplikasi pertama yang terbuka menghapusnya lewat transaksi (jangan `deleteDoc`: perintah luring bisa menyusul dan menghapus pengumuman baru).
- Batas kirim pesan (`batas-kirim.js`; dijaga `uji_aturan_keamanan`, `uji_aturan_bersama`, `uji_ruang`): setiap pesan Ruang chat, chat privat, dan komentar publikasi ditulis dalam transaksi bersama `laju/{uid}` {at, mulai, n}; rules menuntut jeda > 2 detik dan maks. 300 per 24 jam. Jalan baru untuk mengirim pesan wajib lewat `kirim()` di modul itu. Selama rules lama masih terpasang, `kirim()` mengirim tanpa laju (hapus jalan ini sesudah rules baru terpasang dan APK lama sudah diperbarui).
- Blokir chat privat (`pesan.js`; dijaga `uji_aturan_bersama`, `uji_ruang`): `dm/{id}.blokir = {uid: true}`. Tiap anggota hanya memasang/melepas kuncinya sendiri; selama `blokir` tidak kosong, aturan menolak pesan baru dan `akhir` dari kedua pihak. Yang diblokir hanya melihat catatan netral.
- Cadangan malam (`server/cadangan-worker`, `tools/cadangan`; dijaga `uji_cadangan`, `uji_pemakaian_cloud` bagian 5): jadwal Worker gratis hanya 10 ms CPU dan 50 permintaan, jadi cadangan dijalankan GitHub Actions di repo private terpisah (hidrologi-cadangan) yang mengambil kode dari apk-android; jangan kembalikan ke jadwal Worker. Semua dokumen dibaca lewat kueri grup koleksi; daftar `KOLEKSI` di `inti.js` harus sama dengan firestore.rules (uji gagal bila lupa). Berhenti bila dokumen > `MAKS_BACA`. Salinan lama hanya dihapus sesudah cadangan baru berhasil. Akun layanan baca hanya Cloud Datastore Viewer; pemulihan (`salinan.mjs pulihkan`) memakai akun lain dan hanya atas perintah pengguna. Kunci cadangan dibuat di Panel admin di perangkat, tidak pernah dikirim. Daftar salinan untuk Panel admin disimpan di kunci `status` oleh tugas malam (jangan tambah kv.list di Worker: jatah list gratis 1.000/hari dipakai bersama). Tombol pemulihan hanya tautan ke workflow repo cadangan (`HIDRO_CADANGAN.repo`). Ubah langkah di docs/panduan-cadangan.md bila alurnya berubah.
- Izin + Pekerjaan baru (`izin-pekerjaan.js`, `HidroIzin`; dijaga `uji_izin_pekerjaan` dan `uji_aturan_keamanan`): jalan baru untuk membuat pekerjaan wajib memeriksa `HidroIzin.terkunci()` dan ditolak juga di `firestore.rules`.
  Koleksi baru di bawah `users/{uid}/` harus ditulis satu per satu di rules (tidak ada lagi izin menyeluruh). Uji emulator memberi izin lewat `tools/uji/beri_izin.js`.

**Terjemahan**
- Teks UI pendek: `T('teks Indonesia')` dengan kamus di `i18n*.js`. Kata "proyek" diganti otomatis menjadi "Pekerjaan" (`ISTILAH` di i18n.js) hanya di tampilan Indonesia.
- Teks bab analisa: tambahkan baris `kunci<TAB>English<TAB>中文<TAB>日本語` ke TSV baru `tools/i18n/analisa_NN_<topik>.tsv`; angka ditulis `#` (`#1`..`#9` untuk urutan); komentar `//`. Lalu `node tools/i18n/bangun_kamus.js`.
- Kalimat tab 1–11, Readme, dan halaman muka memakai ragam baku: digunakan, menggunakan, perhitungan, dapat, sehingga, melalui, analisis, pemeriksaan (bukan dipakai, hitungan, bisa, jadi, lewat, analisa, cek). Beranda, Setelan, dan pesan tetap sederhana.
- Excel dan laporan Word/PDF tetap bahasa Indonesia. Kode yang membaca angka harus memakai angka mentah, bukan teks berformat bahasa (desimal koma vs titik).

**Slide Pembaruan fitur**: tambah entri di atas `baru:[…]` di `www/js/fitur.js`: `{id:'YYYY-MM-DD<huruf>',items:[{i:'ikon',t:'judul',p:'satu kalimat'}]}`
  (id dibanding sebagai string, harus lebih besar dari entri teratas), terjemahan di `i18n-kenal.js`. Fitur admin (blokir akun) tidak dimasukkan.

**Uji Playwright**: set `localStorage hidro-kenal=1` dan `hidro-kenal-baru=9999` (atau id terbaru) lewat `addInitScript`, kalau tidak layar pengenalan menutupi beranda.
  Uji HP pakai viewport 360 (atau 390) dengan `isMobile`, `hasTouch`. Port server 8790.

**Native (APK)**: aplikasi tidak memuat `@capacitor/core`; plugin native diakses lewat `Capacitor.Plugins[nama]` (`natPlug()` di cloud.js), bukan `registerPlugin`. Stub uji harus meniru ini.

**Firebase**: setelan App Check di Firebase Console hanya diubah atas persetujuan pengguna; keadaannya dicatat di memori proyek, jangan ditulis di repositori publik ini.
  Kunci di `firebase-config.js` adalah kunci publik web (bukan rahasia). Rahasia lain hanya di GitHub Secrets / Cloudflare.

**Aturan sumber skrip website (CSP)**: `tools/bangun/csp_skrip.js` memasang `script-src` di header Hosting saat terbit (sidik skrip sebaris dihitung di CI). Jangan memakai `eval`, `new Function`, atau atribut `onclick`/`onchange` di HTML; pakai `addEventListener`. Skrip luar selain layanan Google untuk Firebase harus ditambahkan ke daftar `LUAR` di alat itu. Dijaga `cek_statis`.

**SheetJS (XLSX)** baru diunduh saat berkas Excel dipakai: panggil `await HidroXlsx()` (index.html) sebelum memakai `XLSX`. Jangan memuatnya lagi saat halaman dibuka; kunjungan pertama website dihitung dari kuota hosting gratis.

**Excel berumus** (`excel-analisa.js`, ExcelJS dimuat malas): nama berkas `excel_analisa-Hidrologi_<nama pekerjaan>_<tanggal>.xlsx`; nama sel tidak boleh mirip alamat
  sel (b1, L2, Lm1, tau3; Excel menolaknya, LibreOffice tidak) dan tidak peka huruf besar; hindari fungsi Excel baru (pakai NORMSINV, GAMMAINV); tulis `EXP(0-(x)^p)`.
  Sebelum diunduh, `ujiExcel` menghitung semua rumus (`excel-hitung.js`) dan membandingkan pasangan yang didaftarkan lewat `uji(kelompok, nama, ws, sel, nilai aplikasi)`; beda > 0,1% atau sel galat menahan berkas.
  Tabel hasil baru wajib didaftarkan ke `uji`, dan fungsi Excel yang belum dikenal ditambah di `excel-hitung.js` beserta acuannya di `uji_excel_hitung`.
  Banjir semua kala ulang (`excel-subdas.js`): yang ditelusuri Muskingum adalah HSS tiap sub-DAS, lalu debit = SUMPRODUCT hujan efektif (jam terbalik) × HSS di titik tinjau; identik dengan `sdRun` karena Muskingum linier.
  Hujan pelengkap (`excel-hujan.js`): hujan PMF = `PMP_mm`×`ARF_PMP`, ARF tiap kala ulang dari `ARF_faktor`; bobot titik yang tidak sama dengan peta ditulis sebagai angka aplikasi.
  Pembanding banjir dan waduk (`excel-banjir.js`, `excel-waduk.js`): lembar Gama I, GIUH, Waduk, Banjir desain, Kalibrasi hanya dibuat bila isiannya ada, dan Datum menyebut yang belum dibuat. Tabel waduk 4.001 baris sama dengan `rvGrid`.
  Pola hujan 5.1 yang lebih panjang dari 24 jam (PSA 48 dan 72 jam): lembar Tabel, Hujan jam-jaman, dan Konv mengikuti `nJam` di `excel-analisa.js`; jangan menulis kolom atau baris tetap 24 jam.
  Hujan 24, 48, 72 jam (`excel-harian.js`): lembar Data hujan dan Frekuensi disalin untuk seri 2 dan 3 hari (nama sel berakhiran `_2hari`/`_3hari`), lalu Pe SCS-CN menerus dan debit = Pe × HSS `excel-subdas.js`. Angka aplikasi (abu-abu): tahun kejadian tengah (kuning, boleh diganti), hidrograf tiap kejadian, kepekaan; Muskingum-Cunge dan pola PSA 48/72 jam memakai debit aplikasi. Dijaga `uji_excel_harian`.
  Penjelasan rumus (`excel-rumus.js`, kartu 11.3): katalog sel, arti tiap bagian, dan label dibaca dari buku kerja `HidroExcel.siapkan`; AI lewat `/tanya` hanya menulis kalimat, nama Pekerjaan/DAS/sub-DAS/stasiun disamarkan (`samar`). Tersimpan di `#xrdata`; saat ekspor hanya ikut bila rumusnya masih sama. Pilihan sel tanpa id dan data-* agar tidak ikut tersimpan. Dijaga `uji_excel_rumus`.
  Angka hasil iterasi atau simulasi acak (k GEV, Clark, T0 kritis SNHT, selang kepercayaan) ditulis abu-abu dan ditautkan dengan `vb(ws, sel, kode)` ke lembar Kode VB; berkas tetap `.xlsx`. Dijaga `uji_excel_banjir` dan `tools/audit/cek_vb.js`.
  Muskingum-Cunge: K, X ikut debit, jadi hanya kala ulang terpilih yang berumus; ordinat Snyder HEC-HMS (Clark) angka dari aplikasi.
  Lembar pertama `Datum` memuat isian utama; daftar lembar, warna tab, dan daftar isi dari satu tabel `KEL`. Warna sel satu arti: kuning `in` isian, putih `b` rumus, hijau `ok` hasil, abu-abu `ap` angka dari aplikasi.
  Grafik ditambah lewat `graf(...)`; judul, legenda, dan judul sumbu wajib acuan sel. `HidroGrafikExcel.tulis` menyisipkan XML grafik ke zip keluaran ExcelJS. Dijaga `uji_excel_grafik`.

**Kinerja**: layar pembuka (`boot.js`) memindai checksum aset sekali tiap build di website dan APK (`hidro-aset-utuh` = `dibuat` di asset-manifest.json), enam berkas serentak; website memakai `cache:'no-cache'` agar berkas yang sama tidak diunduh ulang. Berkas halaman yang gagal dimuat dicatat `HIDRO_GAGAL` (index.html) dan diperingatkan di layar pembuka. Dijaga `uji_layar_pembuka`. Lambatnya buka pekerjaan karena gambar ulang semua tab, bukan rumus. Data besar dan pustaka berat dimuat saat dipakai (`lib/maplibre` dilewati manifest). Pengamat DOM (`MutationObserver`) tidak boleh memicu gambar ulangnya sendiri: `idle()` di project.js menunggu halaman tenang, sehingga gambar ulang berantai menahan tiap tahap buka pekerjaan sampai batas 15 detik (diperiksa `uji_buka_pekerjaan.js`).

## 6. Angka kunci dan acuan uji (DAS Way Apu, data contoh)

| Besaran | Nilai | Catatan |
|---|---|---|
| Qp SCS T2, model sub-DAS (dipakai tab 5) | **518,9 m³/s** (jam ke-8) | angka kunci, `uji_subtab_subdas.js` toleransi 0,5 |
| Qp SCS T2, DAS utuh (pembanding) | **636,7 m³/s** (jam ke-7) | angka kunci |
| Hujan T2 / CN | 96,4 mm / 75 | |
| Qp Snyder T2 sub-DAS / DAS utuh | 516,2 / 571,2 m³/s | Waktu tunda 0,6·tc (bawaan sejak 22 Des 2026); dengan Ct 1,5: 369,0 / 248,0 |
| Qp SCS T10/T100/T1000 sub-DAS | 1031,2 / 1567,0 / 1975,8 m³/s | DAS utuh 1289,2 / 1976,8 / 2503,0 |
| CN II otomatis (WorldCover + HYSOGs) | 80,18 (acuan independen 80,19) | `uji_cn_otomatis.js` |
| Statistik lanjutan | 18/18 layak; terbaik P3 L-moment, R100 201,3 mm | acuan lmoments3 + SciPy |
| Mesin cara HEC-HMS vs HEC-HMS 4.14 asli | 17 kasus, ΔQp −0,7…0 % (2 Jan 2027) | `tools/hec-hms/uji_mesin.js`; hasil tersimpan `tools/uji/acuan/hec-hms-4.14.json`, dijaga `uji_hec_hms` tanpa HEC-HMS |

Uji acuan lain: `uji_rumus_lanjut.js` (statistik, GOF, GEV, LP3, PMP, ARF, Clark, metrik), `uji_hitung_acuan.js`, `banding_hasil.js` (banding sebelum/sesudah),
`uji_sub_das.js`, `uji_statistik_lanjutan.js`, `uji_pembanding.js`, `uji_skenario.js`, tools/excel (selisih Excel vs aplikasi < 1e-13).
Setiap perubahan yang menyentuh hitungan: tunjukkan angka di atas **tidak berubah** (atau minta persetujuan bila memang harus berubah).

## 7. Fitur dan status (per 21 Des 2026)

**Sudah ada (digabung ke `apk-android`):** login email/Google + verifikasi email, sidik jari, kunci otomatis; Pekerjaan (simpan lokal + cloud, sinkron antar perangkat,
data awal kosong/contoh); impor GPM/stasiun/KML/KMZ/DEM/tutupan lahan/tanah; koreksi bias (rasio, MAE, quantile mapping); batas DAS otomatis dari outlet (D8)
dan pembagian sub-DAS; CN TR-55/Indonesia + CN otomatis + peta CN; GIUH; hujan wilayah (sel grid, Thiessen, isohyet); uji data (Grubbs-Beck, Pettitt, SNHT,
Mann-Kendall), uji kecocokan (K-S, Chi², Lilliefors), distribusi Gumbel/LP3/P3/LN2/LN3/GEV, statistik lanjutan 4.15 (AD, PPCC, L-moment, ML, MGBT), PMP, ARF
per kala ulang, IDF; pola hujan, tc, 4 HSS + Gama I, sub-DAS Muskingum(-Cunge), Green-Ampt, cek kewajaran, durasi kritis, isian HEC-HMS, pembanding software
lain + mesin cara HEC-HMS (5.10), kepekaan CN dan lag (5.8, `kepekaan.js` mesin + `kepekaan-kartu.js` kartu, 9 skenario), keruntuhan bendungan (5.11, `keruntuhan.js` rumus + `keruntuhan-kartu.js` kartu), skenario otomatis (tab 6), kalibrasi, penelusuran waduk + tinggi jagaan, debit andalan (Mock, NRECA, musim BMKG),
peta cetak, Peta DAS 2D/3D (MapLibre), Excel berumus, laporan Word/PDF + jurnal, kerja bersama 2–4 orang, Ruang publikasi, Ruang chat, pesan pribadi,
panel admin, Asisten AI (Worker; Gemini/Workers AI/penyedia lain gratis) + tombol AI melayang, cuaca beranda, tampilan bersih, alat grafik, 4 bahasa.

**Belum / tertunda:**
- PR 78 penyimpanan DEM/tanah di Cloudflare R2: **draft, ditunda** (aktivasi R2 butuh kartu). Jangan digabung.
- Kerapian kode tahap A–E (npm test + CI, rapikan tools/, nama berkas app-NN deskriptif, muat malas wayapu/i18n-analisa, pecah inti.js): tahap A selesai (PR 106: `npm test` + CI `uji.yml` + `tools/uji/acuan/angka-kunci.json`); tahap B selesai (tools/ dipecah ke uji/, ukur/, bangun/; /tmp → UJI_TMP; .editorconfig); tahap C selesai (app-NN diberi nama deskriptif, app-03/07/18 digabung, urutan muat sama); tahap D dilewati atas keputusan pengguna (kamus terjemahan sudah dimuat hanya untuk EN/ZH/JA; data contoh hanya ±3% waktu buka); tahap E: langkah 1 (4 pecahan awal) dan langkah 2 (135 fungsi ke 7 berkas per bab; inti.js tinggal 54 KB) selesai; pemisahan rumus dari tampilan di dalam berkas belum.
- HSS Limantara: ditunda atas permintaan pengguna. Impor SHP/DXF, ukur jarak/luas: usulan, belum disetujui.
- Skenario otomatis belum masuk laporan Word/Excel. Kunci tanda tangan rilis baru ditunda sampai Play Store.

## 8. Yang tidak boleh dilakukan

- Mengubah angka hasil, rumus, parameter, data contoh, atau toleransi uji agar uji lulus, atau tanpa persetujuan pengguna.
- Merge PR tanpa kata "gabung" dari pengguna; menggabungkan beberapa tujuan dalam satu PR; mendorong langsung ke `apk-android`/`main`.
- Membuat build cabang usulan terbit ke repo publik `analisa-hidrologi-rilis` atau mengubah `version.json` resmi dari cabang usulan.
- Mengubah setelan App Check tanpa persetujuan pengguna; menaruh APK di Firebase Hosting; menambah layanan/pustaka berbayar atau berat tanpa alasan.
- Menaruh token/kunci rahasia (RILIS_TOKEN, FIREBASE_SERVICE_ACCOUNT, EARTHDATA_TOKEN, Cloudflare, GEMINI/penyedia AI) di kode, log, atau chat.
- Mengganti/menghapus id isian lama, memindahkan kartu bertabel tanpa id, atau mengubah format simpan tanpa uji lintas versi.
- Mengedit `www/data/i18n-analisa.js` dengan tangan (bangun dari TSV); menulis "proyek" di tampilan Indonesia; menampilkan nama software pembanding pihak lain.
- Menulis kode fitur sebelum rencana disetujui; meninggalkan `console.log`/TODO; menambah fungsi global tanpa perlu.
- Menganggap `firestore.rules` sudah aktif setelah merge: pemilik harus menempelnya manual.
- Membaca seluruh `laporan-analisa.js`, `wayapu.js`, `i18n-analisa.js`, `cn-data/`, atau `lib/` ke konteks (boros token); pakai `grep -n` lalu baca potongan.

## 9. Kebiasaan kerja agen

- Mulai dari `git fetch origin apk-android` dan cabang baru dari sana. Judul PR dan commit dalam Bahasa Indonesia, ringkas.
- Cari dulu: `grep -n "namaFungsi\|#idIsian" www/js/*.js`. Rumus baru taruh di modul tanpa DOM (pola `hms-mesin.js`), tampilan terpisah.
- Fitur baru biasanya menyentuh: modul `www/js/<fitur>.js` + `<script>` di index.html + `FORD` (bila kartu baru) + TSV terjemahan + `fitur.js` + uji `tools/uji_<fitur>.js`
  (+ laporan `laporan-perhitungan.js`/Excel `excel-analisa.js` bila hasilnya perlu dilaporkan, + Readme tab 12 dan diagram alur bila alur berubah).
- Laporan ke pengguna: satu paragraf Bahasa Indonesia sederhana + tautan PR + jumlah uji lulus + tangkapan layar HP (360 px) bila tampilan.
