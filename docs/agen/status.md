# Fitur dan status (per 21 Des 2026)

Pindahan dari AGENTS.md (2 Jan 2027), isi catatan tidak diubah. Aturan umum, angka kunci, dan tabel kartu: [AGENTS.md](../../AGENTS.md).

Catatan lama; nomor kartu di sini bisa sudah berubah (nomor terbaru: tabel kartu di AGENTS.md §2).

**Sudah ada (digabung ke `apk-android`):** login email/Google + verifikasi email, sidik jari, kunci otomatis; Pekerjaan (simpan lokal + cloud, sinkron antar perangkat,
data awal kosong/contoh); impor GPM/stasiun/KML/KMZ/DEM/tutupan lahan/tanah; koreksi bias (rasio, MAE, quantile mapping); batas DAS otomatis dari outlet (D8)
dan pembagian sub-DAS; CN TR-55/Indonesia + CN otomatis + peta CN; GIUH; hujan wilayah (sel grid, Thiessen, isohyet); uji data (Grubbs-Beck, Pettitt, SNHT,
Mann-Kendall), uji kecocokan (K-S, Chi², Lilliefors), distribusi Gumbel/LP3/P3/LN2/LN3/GEV, statistik lanjutan 4.15 (AD, PPCC, L-moment, ML, MGBT), PMP, ARF
per kala ulang, IDF; pola hujan, tc, 4 HSS + Gama I, sub-DAS Muskingum(-Cunge), Green-Ampt, cek kewajaran, durasi kritis, isian HEC-HMS, pembanding software
lain + mesin cara HEC-HMS (5.10), kepekaan CN dan lag (5.8, `kepekaan.js` mesin + `kepekaan-kartu.js` kartu, 9 skenario), keruntuhan bendungan (5.11, `keruntuhan.js` rumus + `keruntuhan-kartu.js` kartu), skenario otomatis (tab 6), kalibrasi, penelusuran waduk + tinggi jagaan, debit andalan (Mock, NRECA, musim BMKG),
peta cetak, Peta DAS 2D/3D (MapLibre), Excel berumus, laporan Word/PDF + jurnal, kerja bersama 2–4 orang, Ruang publikasi, Ruang chat, pesan pribadi,
panel admin, Asisten AI (Worker; Gemini/Workers AI/penyedia lain gratis) + tombol AI melayang, cuaca beranda, tampilan bersih, alat grafik, 4 bahasa.

**Belum / tertunda:**
- PR 78 (bukan PR 78 di repo ini, yang soal halaman muka) penyimpanan DEM/tanah di Cloudflare R2: **draft, ditunda** (aktivasi R2 butuh kartu). Jangan digabung.
- Kerapian kode tahap A–E (npm test + CI, rapikan tools/, nama berkas app-NN deskriptif, muat malas wayapu/i18n-analisa, pecah inti.js): tahap A selesai (PR 106: `npm test` + CI `uji.yml` + `tools/uji/acuan/angka-kunci.json`); tahap B selesai (tools/ dipecah ke uji/, ukur/, bangun/; /tmp → UJI_TMP; .editorconfig); tahap C selesai (app-NN diberi nama deskriptif, app-03/07/18 digabung, urutan muat sama); tahap D dilewati atas keputusan pengguna (kamus terjemahan sudah dimuat hanya untuk EN/ZH/JA; data contoh hanya ±3% waktu buka); tahap E: langkah 1 (4 pecahan awal) dan langkah 2 (135 fungsi ke 7 berkas per bab; inti.js tinggal 54 KB) selesai; pemisahan rumus dari tampilan di dalam berkas belum.
- HSS Limantara: ditunda atas permintaan pengguna. Impor SHP/DXF, ukur jarak/luas: usulan, belum disetujui.
- Skenario otomatis belum masuk laporan Word/Excel. Kunci tanda tangan rilis baru ditunda sampai Play Store.
