# Validasi hidrograf dengan HEC-HMS 4.14

Dijalankan 2026-12-08 di server uji (HEC-HMS 4.14 Linux, rilis resmi USACE
`HEC-HMS-4.14-linux64.tar.gz`, mode skrip Jython lewat `xvfb-run hec-hms.sh -script`).

Data: DAS Way Apu (contoh bawaan), T = 2 tahun, R24 96,44 mm, Mononobe + ABM 6 jam, CN 75,
Ia 16,93 mm, lag SCS 260,46 menit, Snyder tp 11,27 jam, Cp 0,6, Δt 1 jam.

| Besaran | Aplikasi | HEC-HMS | Selisih |
|---|---|---|---|
| Hujan efektif total (mm) | 38,51 | 38,51 | 0% (sama tiap jam) |
| Qp SCS "Setara HEC-HMS" (NEH-4) (m³/s), jam | 672,0; 8 | 673,6; 8 | −0,2% |
| Qp SCS kurvilinier (m³/s), jam | 648,3; 8 | 673,6; 8 | −3,8% |
| Qp SCS segitiga (m³/s), jam | 636,7; 7 | 673,6; 8 | −5,5% |
| Qp Snyder "Setara HEC-HMS" (Clark) (m³/s), jam | 259,2; 14 | 260,0; 14 | −0,3% |
| Qp Snyder segitiga (m³/s), jam | 248,0; 14 | 260,0; 14 | −4,6% |
| Qp 17 sub-DAS SCS "Setara HEC-HMS" + Muskingum (m³/s), jam | 510,2; 8 | 510,3; 8 | −0,02% |
| Qp 17 sub-DAS SCS kurvilinier + Muskingum (m³/s), jam | 502,2; 9 | 510,3; 8 | −1,6% |

NSE bentuk hidrograf aplikasi terhadap HEC-HMS: SCS kurvilinier 0,996; SCS segitiga 0,983; Snyder segitiga 0,937; Snyder "Setara HEC-HMS" 0,99997.

`jalan_wayapu.py` menulis hyetograf ke DSS lalu menjalankan run; `baca_hasil.py` membaca hasil DSS ke JSON.
Berkas proyek HEC-HMS (.hms, .basin, .met, .control, .run, .gage, hujan.dss) dibuat dari isian kartu
"Isian HEC-HMS" (www/js/hec-hms.js).

HSS 1 jam HEC-HMS (lag 260,46 menit, 1 mm) diuraikan dengan hujan satu jam: cocok dengan pengambilan titik
kurva NEH-4 Tabel 16-1 pada t/Tp, Tp = Δt/2 + lag, interpolasi linier, volume dinormalkan 1 mm (selisih ordinat maks 0,11 m³/s).

Snyder di HEC-HMS dibentuk lewat model Clark. Pilihan "Setara HEC-HMS" pada HSS Snyder mencari Tc dan R
(Nelder-Mead, R ≥ 0,5 jam) agar HSS 1 jam Clark memenuhi: puncak diskret = Cp·A/(3,6·tpR) dan waktu puncak
(puncak parabola tiga ordinat) = tpR + Δt/2, dengan tpR = tp + 0,25(1 − tp/5,5). Kurva waktu-luas
1,414(t/Tc)^1,5 (t ≤ Tc/2) dan 1 − 1,414(1 − t/Tc)^1,5; penelusuran CA = Δt/(R + 0,5Δt); HSS = rata-rata dua
ordinat keluaran berurutan. Aturan ini ditemukan dari 12 pasangan (tp, Cp) yang dijalankan di HEC-HMS 4.14;
selisih ordinat ≤ 0,4% untuk Way Apu dan sampai ±4% untuk tp = 2 jam.

## Uji ulang 2 Januari 2027: 17 kasus, HEC-HMS 4.14 asli

`HMS=<folder HEC-HMS 4.14> node tools/hec-hms/uji_mesin.js --simpan=2027-01-02`: 17 dari 17 lulus, selisih Qp −0,66 sampai 0%, waktu puncak sama,
NSE ≥ 0,9999. Hasil HEC-HMS tersimpan di `tools/uji/acuan/hec-hms-4.14.json` dan ditampilkan di tab 12 (`www/js/uji-hms.js`).

Isian 17 sub-DAS (`sub-das-wayapu.json`) diambil dari kartu Isian HEC-HMS data contoh aplikasi 1.0.87, karena berkas proyek 8 Desember tidak tersimpan
di repo. Qp HEC-HMS Δt 1 jam menjadi 509,4 m³/s (8 Desember: 510,3); penyebab bedanya belum diketahui.

## Proyek dari kartu 11.4 (2 Januari 2027)

`HMS=<folder HEC-HMS 4.14> node tools/hec-hms/uji_proyek.js <zip>` membuka zip unduhan kartu 11.4 di HEC-HMS 4.14 asli (mode skrip, Linux),
menghitung semua run, dan membandingkannya dengan tabel "Cara HEC-HMS" di BACA-DULU.txt. Semua proyek terbuka dan semua run selesai:

| Zip dari aplikasi | Run | Dalam batas 1% | Selisih Qp |
|---|---|---|---|
| Way Apu contoh (17 sub-DAS, Muskingum) | 48 | 48 | SCS dan Snyder ≤ 0,78% |
| Muskingum-Cunge, aliran dasar resesi 40 m³/s, nama sub-DAS berspasi dan beraksen | 48 | 39 | SCS dalam batas; Snyder sub-DAS sampai −1,8% |
| DAS utuh 12,5 km², hujan PSA-007 72 jam, PMF terpilih | 24 | 13 | SCS dalam batas; Snyder sampai −2,3% |

Selisih Snyder di atas 1% terjadi pada lag pendek terhadap Δt 1 jam: itu batas mesin tiruan (lihat ±4% di atas), bukan isi proyeknya, karena HEC-HMS menerima tp dan Cp yang sama.
Belum dicoba: membuka lewat jendela HEC-HMS, Windows, dan versi selain 4.14. `buat_templat_dss.js` membuat ulang templat DSS.
