# AGENTS.md: Hidrologi Nusantara

Panduan untuk agen AI (Codex, Cursor, Gemini CLI, Claude Code, Copilot, dll.) dan pengembang baru, untuk branch `apk-android`.
Hal yang belum pasti ditandai **[perlu dicek]**.

**Cara membaca (hemat token):**
1. Baca berkas ini sekali. Jangan membaca seluruh `docs/agen/`.
2. Cari kartu yang disentuh di tabel kartu (§2), lalu buka hanya berkas kodenya, dengan `grep -n` dan potongan baris.
3. Buka catatan topik di bawah **bila tugasnya menyentuh topik itu**. Yang bertanda WAJIB memuat jebakan yang bisa mengubah angka, menghapus data, atau membocorkan kunci: baca dulu sebelum menulis kode.

| Topik yang disentuh | Catatan di `docs/agen/` |
|---|---|
| Impor data, batas DAS, sub-DAS, L/Lc/S, CN, peta tab 3, peta cetak 10.1 sampai 10.3 | **WAJIB** [peta-das.md](docs/agen/peta-das.md) |
| Skenario 1–3 harian (5.5), banjir kejadian nyata (6.3), kalibrasi (7.1) | **WAJIB** [hidrograf.md](docs/agen/hidrograf.md) |
| Tab 8: geometri bangunan, gambar 2D/3D, panduan geometri, debit pintu | **WAJIB** [bangunan-8-1.md](docs/agen/bangunan-8-1.md) |
| 10.4 genangan banjir, bendungan di peta 3D, alur sungai, simpanan peta | **WAJIB** [banjir-10-4.md](docs/agen/banjir-10-4.md) |
| 10.5 banjir di hulu; peta 2D/3D, warna, animasi, layar penuh kartu 10.4 dan 10.5 | **WAJIB** [banjir-10-5.md](docs/agen/banjir-10-5.md) |
| Laporan, narasi AI, daftar cek, Excel, proyek HEC-HMS (tab 11) | **WAJIB** [laporan-excel.md](docs/agen/laporan-excel.md) |
| Cloud, `firestore.rules`, simpan/sinkron berkas, DEM, akun, izin, chat, pengumuman, cadangan | **WAJIB** [cloud.md](docs/agen/cloud.md) |
| Workflow, build APK, tanda tangan, anti-mod, versi, Hosting | **WAJIB** [rilis.md](docs/agen/rilis.md) |
| Gaya CSS, tema, tombol, beranda, susunan kartu, teks peringatan, animasi, layar pembuka, pengamat DOM | [tampilan.md](docs/agen/tampilan.md) |
| Menambah uji, audit tingkat 2 ke atas, emulator, uji yang gagal | [uji-audit.md](docs/agen/uji-audit.md) |
| Mencari fungsi sebuah berkas (daftar lengkap semua folder) | [peta-kode.md](docs/agen/peta-kode.md), dengan `grep` |
| Fitur yang sudah ada, tertunda, atau ditolak | [status.md](docs/agen/status.md) |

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
www/            aplikasi web, satu sumber APK + website: index.html (urutan <script> penting, banyak fungsi global),
                css/, js/, data/, lib/ (pustaka dibundel), img/, panduan/, syarat/
android/        proyek Capacitor            server/   Cloudflare Worker (asisten, hujan, cadangan)
tools/          uji/, audit/, ukur/, bangun/, i18n/ (TSV → kamus), excel/, hec-hms/, cn-data/, cadangan/, wasm/
cn-data/        ubin tutupan lahan + HSG    firestore.rules, firebase.json, .github/workflows/
```

### Kartu dan berkasnya
Nomor kartu mengikuti urutan `FORD` (kartu-ringkas.js). Kotak = id wadah kartu. Semua berkas di `www/js/`.

| Kartu | Kotak | Berkas |
|---|---|---|
| **Tab 1 Data** (`#p0`) | | |
| 1.1 Impor data | `#p0` | `inti.js` (HUB impor), `impor-batas.js`, `template-hujan.js`, `template-geometri.js` |
| 1.2 Rentang tahun dan kualitas data, 1.3 Grafik hujan | `#p0` | `uji-data-arf.js` |
| **Tab 2 Koreksi bias** (`#p4`) | | |
| 2.1 Data stasiun, 2.2 Metode koreksi, 2.3 Keputusan | `#p4` | `koreksi-bias.js`, `lancar.js` |
| **Tab 3 DAS dan hujan wilayah** (`#p6`) | | |
| 3.1 Batas DAS dan sungai | `#p6` | `peta-gis.js`, `peta-das.js`, `delineasi.js`, `profil-sungai.js`, `nama-subdas.js`, `subtab-das.js` |
| 3.2 Nilai CN | `#p6` | `cn-kartu.js`, `cn-otomatis.js`, `cn-tanah.js` |
| 3.3 Parameter DAS | `#dasbox` | `tata.js`, `sensitivitas-subdas.js` (tabel sub-DAS, `sdRun`), `alur-kartu.js`, `das-otomatis.js`, `waspada-das.js`, `waspada-kartu.js` |
| 3.4 Hujan wilayah, 3.5 Bobot titik GPM | `#p6` | `peta-gis.js`, `peta-das.js` (`pgCompute`), `uji-hujan-wilayah.js` |
| 3.6 Ct dan Cp tanpa data debit | `#giuhbox` | `giuh.js` |
| **Tab 4 Hujan rencana** (`#p1`) | | |
| 4.1 Hujan maksimum tahunan | `#p1` | `sajian.js` |
| 4.2 Pemeriksaan data | `#p1` | `uji-data-arf.js` |
| 4.3 Pilihan distribusi | `#p1` | `saran-distribusi.js`, `frekuensi.js` (`HM`, `computeR`) |
| 4.4 Hujan rencana | `#hrbox` | `uji-data-arf.js`, `frekuensi.js` |
| 4.5 Hujan maksimum boleh jadi (PMP) | `#p1` | `sajian.js`, `uji-data-arf.js` (`pmpFull`) |
| 4.6 Faktor reduksi luas (ARF) | `#arfbox` | `uji-data-arf.js` |
| 4.7 Kurva IDF | `#idfbox` | `idf-rasional.js` |
| **Tab 5 Hidrograf banjir** (`#p2`) | `#hssp` | `bilah-tab5.js`, `pilihan-hss.js` (HSS yang dipakai) |
| 5.1 Hujan jam-jaman | `#jjbox` | `inti.js`, `hujan-jam-jaman.js`, `durasi-hujan.js`, `inti-dasar.js` (`tpPat`, `hyCalc`) |
| 5.2 Parameter hidrograf | `#parbox` | `inti.js`, `hidrograf.js` (tc, `snyTp`), `sederhana.js` |
| 5.3 Hasil hidrograf | `#hgbox` | `hidrograf.js`, `sensitivitas-subdas.js` |
| 5.4 Debit semua kala ulang dan PMF | `#qabox` | `hidrograf.js` (`qAll`), `sensitivitas-subdas.js` |
| 5.5 Skenario HSS 1, 2, 3 harian | `#hdbox` | `hujan-berurutan.js` (mesin), `skenario-harian-kartu.js`, `skenario-harian-grafik.js` |
| 5.6 Pemeriksaan kewajaran | `#cwbox` | `inti.js`, `cek-hidrograf.js`, `bendungan.js` (Creager) |
| **Tab 6 Analisis lanjutan** (`#p11`) | | |
| 6.1 Kepekaan parameter | `#kppbox` | `kepekaan.js` (mesin), `kepekaan-kartu.js`, `sensitivitas-subdas.js` |
| 6.2 Skenario otomatis | `#skbox` | `skenario.js` |
| 6.3 Banjir kejadian nyata | `#bkbox` | `banjir-kejadian.js` (mesin), `banjir-kejadian-kartu.js`, `hujan-imerg.js`, `hujan-config.js` |
| 6.4 Dua pasangan metode | `#pmbox` | `pasangan.js`, `ikut-isian.js` |
| 6.5 HSS Gama I | `#gamabox` | `gama.js` |
| 6.6 Metode hujan efektif | `#p11` | `kehilangan.js` |
| 6.7 Metode Rasional dan rumus lama | `#rsgbox` | `idf-rasional.js`, `sni2415.js` |
| 6.8 Hasil program lain | `#pbbox` | `pembanding.js`, `hms-mesin.js` |
| 6.9 Pengaruh tahun tertentu | `#sjthn` | `sajian.js` |
| 6.10 Selang kepercayaan | `#cibox` | `selang-kepercayaan.js` |
| 6.11 Uji statistik lanjutan | `#ujlbox` | `statistik-lanjutan.js`, `uji-data-arf.js`, `frekuensi.js` |
| 6.12 Hujan rencana per titik | `#ptbox` | `uji-data-arf.js` |
| **Tab 7 Kalibrasi** (`#p8`) | | |
| 7.1 Kalibrasi | `#kvbox` | `kalibrasi-waduk.js` |
| 7.2 Frekuensi debit tercatat | `#qfbox` | `idf-rasional.js` |
| 7.3 Saran HSS | `#phbox` | `pemilihan-hss.js` |
| **Tab 8 Penelusuran waduk** (`#p9`) | | |
| 8.1 Geometri bangunan | `#gbbox` | `geometri-bangunan.js` (rumus), `geometri-gambar.js`, `geometri-3d.js`, `geometri-kartu.js`, `panduan-geometri.js`, `panduan-penunjuk.js` |
| 8.2 Penelusuran banjir waduk | `#rvbox` | `kalibrasi-waduk.js`, `data-waduk.js` |
| 8.3 Banjir desain dan tinggi jagaan | `#sjbox` | `bendungan.js` |
| 8.4 Keruntuhan bendungan | `#krbox` | `keruntuhan.js` (mesin), `keruntuhan-kartu.js` |
| **Tab 9 Debit andalan** (`#p10`) | | |
| 9.1 Evapotranspirasi, 9.2 Debit andalan | `#p10` | `ketersediaan-air.js` |
| 9.3 Perkiraan musim | `#msbox` | `musim.js` |
| **Tab 10 Plotting peta** (`#p7`) | | |
| 10.1 Pratinjau dan unduh, 10.2 Lapisan dan peta dasar, 10.3 Kertas dan judul | `#plbox` | `plotting-peta.js`, `tema-peta.js`, `peta-dasar.js`, `peta-lahan.js`, `peta-layar.js` |
| 10.4 2D genangan banjir | `#gnbox` | `genangan-kartu.js`, `genangan-mesin.js`, `genangan-medan.js`; sisanya di banjir-10-4.md |
| 10.5 2D banjir di hulu bendungan | `#hlbox` | `hulu-kartu.js`, `hulu-mesin.js`, `hulu-medan.js`, `hulu-peta3d.js`; sisanya di banjir-10-5.md |
| **Tab 11 Export dan laporan** (`#p3`) | `#dcbox` | `daftar-cek.js` (Daftar cek di awal tab) |
| 11.1 Naskah artikel | `#nrbox` | `laporan-analisa.js`, `narasi.js`, `narasi-periksa.js`, `pratinjau.js` |
| 11.2 Laporan perhitungan | `#p3` | `laporan-perhitungan.js`, `pratinjau.js` |
| 11.3 Excel berumus | `#xrbox` | `excel-analisa.js` dan `excel-*.js`; kartunya di `uji-data-arf.js` |
| 11.4 Isian HEC-HMS | `#hmsbox` | `hec-hms.js`, `proyek-hec-hms.js` |
| **Tab 12 Readme** (`#p5`) | `#benchbox`, `#ujihmsbox` | `readme.js`, `uji-acuan.js`, `uji-hms.js` |

**Di luar kartu:** beranda dan bilah `ui.js`; halaman muka `muka.js`, `langit.js`; login dan sinkron `cloud.js`, `sinkron-beranda.js`; simpan dan pulihkan `project.js`, `tahan.js`,
`kosong.js`, `form-proyek.js`; kerja bersama dan chat `bersama.js`, `publik.js`, `ruang.js`, `pesan.js`; admin `admin.js`, `izin-pekerjaan.js`, `kode-redeem.js`; Asisten AI `asisten.js`,
`ai-melayang.js`, `pemandu.js`; bahasa `i18n.js`, `i18n-dom.js`; urutan, nomor, dan buka-tutup kartu `kartu-ringkas.js`; grafik `chart()` di `inti-dasar.js`, `alat-grafik.js`; Peta DAS 2D/3D `globe.js`; cuaca `cuaca.js`.
Peta ini dijaga `tools/audit/cek_statis.js` (audit:1): berkas `www/js` baru wajib dicatat di `docs/agen/peta-kode.md` (atau di tabel ini), dan kartu baru di tabel ini.

### Build, rilis, dan Firestore (inti; rinciannya di rilis.md dan cloud.md)
- Push ke `apk-android` atau `main` **menerbitkan APK dan website resmi**; cabang lain hanya website pratinjau dan artefak APK. Nomor versi naik sendiri; angka depan hanya diubah atas permintaan pengguna.
- Perubahan `firestore.rules` harus ditempel manual oleh pemilik di Firebase Console; sebutkan di laporan PR.
- Kunci tanda tangan APK hanya di Secret `KUNCI_APK`; APK tidak boleh di Hosting.

## 3. Perintah penting

```bash
npm ci                                   # dependensi Capacitor
npx http-server www -p 8790 -s           # server lokal (atau: python3 -m http.server 8790 -d www)
node tools/uji/uji_<nama>.js             # satu uji (Playwright, butuh server di 8790)
npm test                                 # pagar uji: uji angka/rumus (wajib lulus)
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

- **Pagar uji `npm test`** menyalakan server `www/` sendiri dan wajib lulus sebelum digabung; juga jalan otomatis di GitHub Actions. Daftar ujinya `PAGAR` di `tools/uji/jalankan_uji.js`.
  Acuan `tools/uji/acuan/angka-kunci.json` hanya diperbarui bila rumus sengaja diubah dengan persetujuan pengguna. Uji tampilan dan emulator di luar pagar: jalankan sendiri yang terkait perubahan.
- Uji yang sudah gagal sebelum perubahan dilaporkan apa adanya; toleransi dan angka acuan tidak diubah agar lulus. Rincian uji, emulator, dan audit: [uji-audit.md](docs/agen/uji-audit.md).

### Audit 4 tingkat (disetujui pengguna 22 Des 2026)

Tiap tingkat memuat seluruh isi tingkat di bawahnya. Isi persisnya di `tools/audit/daftar.js`.

| Perintah | Tingkat | Kapan wajib | Isi yang ditambahkan |
|---|---|---|---|
| `npm run audit:1` | 1 Cepat | setiap PR | angka kunci Way Apu, uji rumus inti, sintaks, galat konsol dan Validasi rumus di 4 bahasa, rahasia, kata terlarang, kamus sesuai TSV |
| `npm run audit:2` | 2 Standar | sebelum PR digabung | sisa pagar `npm test`, simpan-pulihkan dan lintas versi, HP 360 px dan laptop terang/gelap, kontras 4,5:1, teks yang belum diterjemahkan, hasil ikut berubah antar kartu |
| `npm run audit:3` | 3 Mendalam | setiap rilis | 60 DAS acak lawan hitungan terpisah, paket P1–P8, HEC-HMS asli, ekspor Excel dihitung ulang LibreOffice, laporan, kinerja CPU 4x dan 6x, akun dan cloud di emulator |
| `npm run audit:4` | 4 Penuh | bulanan, atau sebelum desain penting | aturan Firestore, XSS, login, npm audit, App Check, nama fungsi ganda, kode mati, pekerjaan 17 sub-DAS, aksesibilitas, daftar periksa manual |

Temuan Kritis dan Tinggi diselesaikan atau diputuskan pengguna sebelum PR digabung. Audit hanya melaporkan; jangan mengubah toleransi, keparahan, atau `daftar.js` agar hasilnya bersih.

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

Bagian ini hanya memuat catatan yang berlaku untuk hampir semua pekerjaan. Jebakan per topik ada di `docs/agen/` (tabel di awal berkas); jebakan baru ditulis di berkas topiknya, bukan di sini.

**Tampilan umum**
- Nama kelas `ok`, `er`, `w`, `nt` punya `::before` (ikon kotak pesan). Jangan dipakai pada wadah grid/flex: muncul item tambahan (kartu 1.1 pernah pecah per kata).
- Nama kelas/id yang sudah terpakai: `.skl` (skeleton loader; pakai nama lain), id `slbox` (kemiringan sungai). Cek `grep` sebelum memberi nama baru.
- Warna tema hanya variabel yang ada: `--sf`, `--tx`, `--c1`, `--ac` (bukan `--card`/`--pri`). Gaya yang disuntik JS perlu selektor `:root[data-theme="dark"]` juga (tema manual menulis ulang media query).
- Catatan panjang: 1–3 kalimat inti, rincian di `<details class="nrc"><summary>Rincian…</summary><div>…</div></details>` (jangan di dalam `<p>`).
- Ikon garis SVG `IKW` (inti-dasar.js). Di string kutip tunggal tulis `'+IKW+'`, bukan `${IKW}`; `tools/uji/uji_teks_templat.js` memeriksa sisa `${`.
- Grafik lewat `chart()` (inti-dasar.js; opsi `nolog`, `nopick`, `rank`, `ylog`, `xlo/xhi`); tombol Salin/PNG/skala dipasang otomatis oleh `alat-grafik.js`.
- Jangan memakai `alert`, `confirm`, atau `prompt` bawaan peramban (jendela "… says" tidak ikut tema dan bahasa). Pakai `HidroDialog` (`dialog-aplikasi.js`): `kabar(teks)` untuk pemberitahuan (#hptoast), `await tanya(teks,{ok,bahaya})` untuk konfirmasi, `await isian(teks,awal)` untuk nama. Dijaga `cek_statis` dan `uji_dialog_aplikasi`; uji yang mengonfirmasi menekan `#apdlg [data-apd="ok"]`.
- Warna teks peringatan memakai `--warn`, galat `--err`, baik `--c3`; `--c2` hanya untuk garis dan bidang karena kontrasnya di bawah 4,5:1 sebagai teks. Contoh isian (placeholder) beberapa baris di TSV ditulis dengan `\n` dan `\t`. Teks di dalam SVG yang memuat nama data diterjemahkan lewat `plTr`. Dijaga `uji_kontras_label`.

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
- Pekerjaan "Mulai kosong" (`kosong.js`) tidak boleh membawa data khas Way Apu: isian baru yang nilai bawaannya khas lokasi harus dikosongkan di `mulai()`, dan bila belum terisi ditampilkan sebagai [data perlu dilengkapi], bukan 0. Lintang dan elevasi tab 9 dari `daLat()`/`daZ()`, syarat lengkap dari `daKurang()`. `bersih()` hanya untuk simpanan versi lama. Dijaga `uji_pekerjaan_kosong`.
- Simpan dikunci (`restoring`) sejak pekerjaan terbaca sampai pulih; jangan menaruh `await` sebelum kuncinya dipasang. Isian dari perangkat lain (`terapkan`) menunggu `pulih`. Uji: `uji_ketuk_saat_memuat.js`.
- Uji simpan-pulihkan: `tools/uji/uji_pilihan_tersimpan.js`; lintas versi = sajikan `www` versi lama (`git archive`) lalu baru di origin sama via `page.route`.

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

## 7. Fitur dan status

Daftar fitur dan usulan yang tertunda atau ditolak: [status.md](docs/agen/status.md). Periksa di sana sebelum mengusulkan fitur baru. Penyimpanan DEM di Cloudflare R2 ditunda (butuh kartu), jangan dilanjutkan tanpa permintaan pengguna.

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
- Fitur baru biasanya menyentuh: modul `www/js/<fitur>.js` + `<script>` di index.html + `FORD` (bila kartu baru) + TSV terjemahan + `fitur.js` + uji `tools/uji/uji_<fitur>.js`
  (+ laporan `laporan-perhitungan.js`/Excel `excel-analisa.js` bila hasilnya perlu dilaporkan, + Readme tab 12 dan diagram alur bila alur berubah).
- Laporan ke pengguna: satu paragraf Bahasa Indonesia sederhana + tautan PR + jumlah uji lulus + tangkapan layar HP (360 px) bila tampilan.
