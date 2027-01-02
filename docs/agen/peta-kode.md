# Peta kode lengkap

Pindahan dari AGENTS.md (2 Jan 2027), isi catatan tidak diubah. Aturan umum, angka kunci, dan tabel kartu: [AGENTS.md](../../AGENTS.md).

Cari nama berkas dengan `grep -n "nama-berkas" docs/agen/peta-kode.md`; tidak perlu dibaca utuh.

```
www/                 aplikasi web (satu sumber APK + website)
  index.html         memuat ±110 <script> berurutan (urutan penting, banyak fungsi global)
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
                     cn-otomatis.js, cn-kartu.js (kartu 3.2 Nilai CN: sumber lalu pemakaian), ikut-isian.js (nilai yang mengikuti kartu lain, tombol Samakan), pilihan-hss.js (HSS yang dipakai, satu pilihan di 5.5), data-waduk.js (turunan data waduk 8.1 untuk 8.4 dan 8.3), alur-kartu.js (v dan cara K, X penelusuran sub-DAS di kartu 3.3), giuh.js, gama.js, sni2415.js, bendungan.js, musim.js, hec-hms.js, proyek-hec-hms.js (berkas proyek HEC-HMS, kartu 11.4), hms-mesin.js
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
android/             proyek Capacitor (kunci tanda tangan APK hanya di Secret KUNCI_APK, tidak boleh masuk repo; SHA-1 24:58:B7…5A:FD harus tetap). Anti-mod: `PemeriksaKunci.java` (dipanggil `MainActivity.load()`), lihat `rilis.md` butir 8
assets/              sumber ikon dan splash (@capacitor/assets)
cn-data/             ubin 1°×1° tutupan lahan (ESA WorldCover) + HSG (HYSOGs250m) untuk CN otomatis; hanya di Hosting, tidak masuk APK
server/asisten-worker/  Cloudflare Worker perantara Asisten AI (kunci API hanya rahasia Worker)
server/hujan-worker/    Cloudflare Worker perantara hujan GPM IMERG 30 menit dan elevasi/lahan genangan 2D (`GET /medan`; token NASA hanya rahasia Worker; pemasangan .github/workflows/hujan-worker.yml)
server/cadangan-worker/ Worker status cadangan (`GET /status` untuk Panel admin) + `src/inti.js` inti cadangan. Cadangan malam dijalankan GitHub Actions di repo private terpisah (`tools/cadangan/malam.mjs`, contoh repo: `tools/cadangan/repo-cadangan/`). Panduan pemilik: docs/panduan-cadangan.md
server/bersama/         dipakai kedua Worker: penghitung kuota (Durable Object, tahan permintaan serentak) dan pemeriksaan akun terblokir. Worker hanya terpasang dari cabang apk-android
tools/               uji dan pembangun:
  uji/               uji_*.js (±190 uji Playwright/Node, lihat AGENTS.md §3, §6), jalankan_uji.js (npm test), acuan/angka-kunci.json,
                     folder.js (folder kerja uji: UJI_TMP, bawaan /tmp), banding_hasil.js, lewati_pengenalan.js (prapemuat uji puppeteer lama)
  audit/             audit 4 tingkat (AGENTS.md §3): audit.js (perintah satu pintu + laporan), daftar.js (isi tiap tingkat), cek_*.js (pemeriksaan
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

## Berkas yang dulu belum tercantum

- `a11y.js`: nama isian dan tabel untuk pembaca layar (TalkBack).
- `asisten-config.js`: alamat server Asisten AI (tanpa kunci rahasia).
- `asisten-pengetahuan.js`: basis pengetahuan Asisten AI, dipakai aplikasi dan `server/asisten-worker`.
- `cadangan-config.js`, `cadangan-panel.js`: alamat Worker status cadangan dan kartu cadangan di Panel admin.
- `lancar.js`: tab Koreksi bias baru digambar saat dibuka.
- `muat-teks.js`: angka besar di kotak ringkas dikecilkan agar muat.
- `peta-layar.js`: layar penuh pratinjau peta siap cetak (10.1).
- `pilih.js`: pemilih (select) bertema di HP.
- `platform.js`: penyimpan unduhan untuk APK dan peramban.
- `subtab-das.js`: susunan kartu 3.1 sampai 3.3.
- `tabel-hp.js`: tabel kecil yang muat di layar HP.
- `uji-hujan-wilayah.js`: lipatan uji metode hujan wilayah di kartu 3.4.
- Kamus per modul: `i18n-asisten.js`, `i18n-bersama.js`, `i18n-fitur.js`, `i18n-kenal.js`, `i18n-muka.js`, `i18n-sumber.js`.
- Alur kerja GitHub lain: `uji.yml` (npm test), `uji-anti-mod.yml`, `uji-bersama.yml`, `hujan-worker.yml`, `cadangan-worker.yml`, `layar-dialog.yml`, `layar-muka.yml`, `layar-proyek-hms.yml`.
