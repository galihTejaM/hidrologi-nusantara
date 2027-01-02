# Laporan, narasi AI, Excel berumus, dan proyek HEC-HMS (tab 11)

Pindahan dari AGENTS.md (2 Jan 2027), isi catatan tidak diubah. Aturan umum, angka kunci, dan tabel kartu: [AGENTS.md](../../AGENTS.md).

**Wajib dibaca** sebelum menyentuh `excel-*`, `laporan-*`, `narasi*`, `daftar-cek.js`, atau `proyek-hec-hms.js`.

### Daftar cek dan narasi
- Daftar cek analisa (`daftar-cek.js`, dijaga `uji_daftar_cek`): butir ditambah lewat `add(status, judul, hasil, kunci kartu di K, id bagian, nama bagian, langkah)`. Kunci `K` = awal judul kartu, jadi mengganti nama kartu harus ikut mengubah `K`. Patokan tanpa rujukan baku = `info`, bukan `periksa`. `butir()` hanya membaca hasil dan tidak boleh memicu hitungan; bentuk `s`, `t`, `v` dipakai Excel dan kedua laporan.
- Narasi AI laporan (`narasi.js` tampilan dan fakta, `narasi-periksa.js` pemeriksa tanpa DOM, dijaga `uji_narasi`): AI menulis penanda `{kunci}` dan `[[rujukan]]`, aplikasi mengisi angka dan sitasinya; kalimat dengan angka, rujukan, atau nama tempat di luar hasil ditolak. Hasil hitungan baru yang perlu dinarasikan ditambah di `fakta()`; instruksi tiap bab ada di server (`BAB_NARASI`, `POST /narasi`, urutan `PENYEDIA_NARASI`; model yang dipilih sendiri di kartu 11.1 dikirim sebagai `penyedia` dan tidak pindah ke cadangan). Isi `fakta()` tidak boleh bergantung pada kala ulang yang sedang ditampilkan di tab 5, karena draf akan dianggap basi. Nama Pekerjaan, DAS, stasiun, dan koordinat tidak boleh masuk `fakta()`. Draf tersimpan di `#nrdata` dan tidak dipakai bila sidik faktanya berbeda.

### Excel dan HEC-HMS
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

**Proyek HEC-HMS (11.4)**: `proyek-hec-hms.js` menyusun zip proyek HEC-HMS 4.14 tanpa pustaka. Parameter diambil dari `HidroPembanding.subsHms` (sama dengan kartu 6.8), hujan ditimpa ke templat DSS (`TPL`, dibuat `tools/hec-hms/buat_templat_dss.js`; jangan diubah tangan). Batas HEC-HMS: Snyder tp ≥ 0,1 jam, Cp 0,1–1,0; di luar itu memakai SCS dan dicatat di BACA-DULU.txt. Nama `.met` tidak boleh sama dengan nama berkas DSS (bentrok di Windows). Dijaga `uji_proyek_hec_hms`; bukti di program asli: `tools/hec-hms/uji_proyek.js <zip>`.
