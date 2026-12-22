# Data Zona Musim (ZOM) BMKG untuk perkiraan debit musim

Dipakai `www/js/musim.js` (kartu "Perkiraan debit musim" di tab Debit andalan).

## Berkas
- `www/data/zom-pmh.json`: tabel prediksi musim per ZOM dari buku BMKG. Sekarang: "Pemutakhiran Prediksi Musim Hujan 2026/2027"
  (Direktorat Perubahan Iklim BMKG, Desember 2026), 699 ZOM; sifat AN 165, N 486, BN 48 (sama dengan ringkasan buku).
  Kolom `d`: no, kode, daerah, awal musim, awal vs normal, sifat, puncak, puncak vs normal, panjang (dasarian),
  panjang vs normal, sifat zona satu musim (Sep–Feb), puncak zona satu musim, puncak vs normal.
- `www/data/wilayah-nama.txt`: `kode|nama` kabupaten/kota (4 digit) dan kecamatan (6 digit), Kepmendagri 2025,
  dari https://github.com/cahyadsn/wilayah (MIT) berkas `db/wilayah.sql`. Dipadukan dengan `data/desa.txt` untuk
  mengetahui kabupaten/kecamatan di dalam batas DAS.

## Memperbarui saat BMKG menerbitkan buku baru
1. `pip install pdfplumber`
2. `python3 -I tools/zom/ambil_zom.py "<buku.pdf>" www/data/zom-pmh.json "<judul buku>" <tahun awal musim>`
   Keluaran mencetak jumlah ZOM, nomor yang hilang, dan jumlah tiap sifat: cocokkan dengan ringkasan di buku.
   Buku prediksi musim kemarau memakai susunan kolom yang mirip; periksa urutan kolom sebelum dipakai.
3. Jalankan `node tools/uji/uji_musim.js` (angka jumlah ZOM dan sifat di uji perlu disesuaikan dengan buku baru).

## Cara hitung (ringkas)
Sifat BMKG: AN > 115 %, N 85–115 %, BN < 85 % dari normal 1991–2020. Rentang hujan musim DAS = Σ bobot × batas sifat
tiap ZOM. Tahun data GPM yang hujan musimnya (terhadap rata-rata GPM) masuk rentang = tahun analog; debit F.J. Mock/NRECA
tahun-tahun itu memberi debit terendah, median, dan tertinggi per bulan. Bila tahun analog < 2, hujan musim semua tahun
diskalakan dengan batas rentang lalu model dihitung ulang (cara skala).
