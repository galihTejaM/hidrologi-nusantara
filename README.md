# Hidrologi Nusantara: Analisa Hujan dan Banjir

Aplikasi analisis hidrologi untuk DAS di seluruh Indonesia, dari data hujan satelit sampai hujan rencana, hidrograf banjir,
penelusuran waduk, debit andalan, peta, dan laporan. Metode mengacu pada SNI 2415:2016 dan Modul Balai Teknik Bendungan 2022,
dengan padanan HEC-HMS.

- **Website** (ponsel dan laptop): https://hidrologinusantara.my.id
- **Aplikasi Android (APK):** [unduh versi terbaru](https://github.com/galihTejaM/analisa-hidrologi-rilis/releases/latest)
- **Panduan singkat:** https://hidrologinusantara.my.id/panduan/
- **Syarat dan Ketentuan:** https://hidrologinusantara.my.id/syarat/

Tersedia dalam Bahasa Indonesia, English, 中文, dan 日本語.

## Cakupan analisis

| Tab | Isi |
|---|---|
| 1. Data | Hujan GPM IMERG, stasiun hujan, batas DAS dan sungai, DEM, tutupan lahan, jenis tanah |
| 2. Koreksi bias | Metode rasio, MAE, per interval hujan, dan quantile mapping, beserta uji validitas |
| 3. DAS dan hujan wilayah | Parameter DAS dan sub-DAS, bilangan kurva (CN), hujan wilayah |
| 4. Hujan rencana | Uji data, analisis frekuensi (Gumbel, Log Normal, Log Pearson III, GEV), uji kecocokan, PMP, ARF, IDF |
| 5. Hidrograf banjir | Pola hujan, waktu konsentrasi, HSS SCS, Snyder, ITB, dan Nakayasu, penelusuran Muskingum |
| 6. Analisis lanjutan | Kepekaan parameter, skenario otomatis, HSS Gama I, Green-Ampt, metode Rasional |
| 7. Kalibrasi dan validasi | Kalibrasi terhadap debit atau tinggi muka air teramati, frekuensi debit tercatat |
| 8. Penelusuran waduk | Geometri bendungan, penelusuran banjir, tinggi jagaan, keruntuhan bendungan |
| 9. Debit andalan | Evapotranspirasi, F.J. Mock, NRECA, debit andalan bulanan |
| 10. Plotting peta | Peta siap cetak dan simulasi genangan 2D |
| 11. Export dan laporan | Excel berumus, laporan Word dan PDF, isian HEC-HMS, daftar cek analisis |
| 12. Readme | Penjelasan rumus, referensi, dan uji acuan perhitungan |

Fitur pendukung: penyimpanan otomatis di perangkat dan cloud, pekerjaan bersama 2–4 orang, Ruang publikasi,
peta DAS 2D/3D, dan Asisten AI (mode uji coba).

## Ketelitian perhitungan

Rumus diperiksa dengan uji otomatis terhadap acuan independen, dan angka hasil data contoh DAS Way Apu dijaga agar tidak berubah
tanpa alasan yang tercatat. Hasil aplikasi merupakan alat bantu analisis; verifikasi dengan data resmi dan penilaian tenaga ahli
tetap diperlukan sebelum digunakan untuk desain.

## Untuk pengembang

Aplikasi web berada di `www/` dan digunakan bersama oleh website dan APK (Capacitor). Pagar uji dijalankan dengan `npm ci`, lalu `npm test`.
Struktur kode, uji, dan aturan kerja dijelaskan di [AGENTS.md](AGENTS.md).

## Sumber data dan peta

- Tutupan lahan: ESA WorldCover (CC BY 4.0). Kelompok hidrologi tanah: HYSOGs250m (ORNL DAAC).
- Citra Sentinel-2 cloudless oleh EOX (CC BY-NC-SA 4.0, hanya untuk pemakaian nonkomersial).
- Peta jalan: kontributor OpenStreetMap. Atribusi lengkap tercantum pada peta di dalam aplikasi.

## Hak cipta

© 2026 Galih Teja M. Seluruh hak dilindungi.

Kode program, nama, logo, dan tampilan Hidrologi Nusantara tidak boleh disalin, diubah, atau disebarluaskan tanpa izin tertulis dari pemilik.
Pustaka, data, dan merek milik pihak lain tunduk pada lisensi masing-masing.
