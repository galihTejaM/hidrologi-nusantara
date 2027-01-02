// Daftar fitur aplikasi (satu sumber): dipakai layar pengenalan (kenal.js) dan boleh dipakai daftar fitur di Setelan.
// Teks dalam bahasa Indonesia; terjemahan EN/ZH/JA di i18n-kenal.js (kunci = teks Indonesia).
// baru: riwayat pembaruan, terbaru di atas. Tambahkan entri baru (id = tanggal ISO) setiap rilis yang membawa fitur baru.
// Pengguna lama (sudah pernah memasang) hanya melihat slide "Pembaruan fitur" berisi entri yang lebih baru dari yang pernah dilihat.
(function(){'use strict';
window.HidroFitur={
 unggul:[
  {k:'analisa',t:'Analisa lengkap dan teruji',items:[
   {i:'chart',t:'Hujan rencana',p:'Gumbel, Log Normal, Log Pearson III, dan GEV, lengkap dengan uji data dan uji kecocokan.'},
   {i:'wave',t:'Hidrograf banjir',p:'HSS SCS, Snyder, ITB, dan Nakayasu, juga per sub-DAS dengan penelusuran Muskingum.'},
   {i:'check',t:'Dibandingkan dengan HEC-HMS',p:'Pilihan "Setara HEC-HMS" memberi debit puncak yang selisihnya hanya 0,2–0,3%.'},
   {i:'drop',t:'Debit andalan dan waduk',p:'F.J. Mock, NRECA, debit andalan bulanan, dan penelusuran waduk.'}]},
  {k:'nyaman',t:'Nyaman dipakai',items:[
   {i:'eye',t:'Tampilan mudah dibaca',p:'Tema cerah atau gelap, huruf bisa diperbesar, dan 4 bahasa.'},
   {i:'save',t:'Tersimpan otomatis',p:'Setiap isian tersimpan di HP dan di cloud, bisa dilanjutkan di HP lain.'},
   {i:'lock',t:'Aman',p:'Masuk dengan sidik jari; aplikasi terkunci sendiri saat ditinggal.'},
   {i:'doc',t:'Laporan siap pakai',p:'Excel dengan rumus aktif, laporan Word dan PDF, serta isian HEC-HMS.'}]},
  {k:'bersama',t:'Kerja bersama',items:[
   {i:'globe',t:'Ruang publikasi',p:'Bagikan ringkasan hasil dan bandingkan karakteristik DAS serta curah hujan antar-DAS.'},
   {i:'team',t:'Pekerjaan bersama',p:'Satu pekerjaan untuk 2–4 orang di HP masing-masing, dengan giliran edit agar tidak bentrok.'},
   {i:'chat',t:'Diskusi grup',p:'Diskusi di dalam pekerjaan; hanya anggota yang disetujui pemilik yang bisa masuk.'}]}],

 // modul: fitur yang sudah tersedia per modul (bab) aplikasi; ditampilkan di Setelan > Fitur yang tersedia.
 // tab = nomor halaman (#p0..#p11) agar tiap modul bisa langsung dibuka dari daftar.
 modul:[
  {n:'1',tab:0,t:'Data',items:['Impor hujan GPM IMERG (Giovanni, CSV, Excel) banyak titik','Pemeriksaan kualitas data dan isian kosong','Hujan harian maksimum tahunan, bulanan, dan tahunan']},
  {n:'2',tab:4,t:'Koreksi bias',items:['Data stasiun hujan sebagai pembanding','Metode rasio, MAE, per interval hujan, quantile mapping','Uji validitas (PBIAS, r, KGE) dan keputusan pakai data']},
  {n:'3',tab:6,t:'DAS & hujan wilayah',items:['Batas DAS dan sungai dari KMZ/KML, DEM','Luas, panjang dan kemiringan sungai, profil memanjang','Tutupan lahan, jenis tanah, dan CN tertimbang (AMC I–III)','CN otomatis dari data global (WorldCover + HYSOGs)','Hujan wilayah per sel GPM dan per sub-DAS']},
  {n:'4',tab:1,t:'Hujan rencana',items:['Uji pencilan, konsistensi, trend, stasioner, dan persistensi','Gumbel, Gumbel SNI, Log Normal, Log Pearson III, GEV (4 penaksir)','Uji Chi-kuadrat dan Kolmogorov-Smirnov','Anderson-Darling, PPCC, L-moment, ML, dan pencilan bawah MGBT','Faktor reduksi luas, selang kepercayaan, dan kurva IDF']},
  {n:'5',tab:2,t:'Hidrograf banjir',items:['Waktu konsentrasi: Kirpich, Bransby Williams, NRCS, Kerby, kecepatan NRCS','Pola hujan Mononobe + ABM, Tanimoto, SCS, Huff, PSA-007, dan pola empiris','HSS SCS, Snyder, ITB-1/2, dan Nakayasu (pilihan Setara HEC-HMS)','Aliran dasar konstan atau Recession, sub-DAS dengan Muskingum']},
  {n:'6',tab:11,t:'Analisis lanjutan',items:['Kepekaan parameter, skenario CN dan lag, dan skenario otomatis','Dua pasangan metode Modul BTB: SCS-CN + SCS dan Green-Ampt + Snyder','HSS Gama I dan pembanding hujan efektif (φ, Horton, Green-Ampt)','Metode Rasional, rumus lama, dan hasil program lain','Hujan rencana per titik GPM dan pembanding stasiun']},
  {n:'7',tab:8,t:'Kalibrasi & validasi',items:['Kalibrasi HSS dengan debit atau TMA teramati (NSE, RSR, PBIAS)','Frekuensi debit tercatat','Saran HSS menurut kecocokan dengan data']},
  {n:'8',tab:9,t:'Penelusuran waduk',items:['Geometri bendungan, check dam, dan sabodam dengan gambar otomatis PNG dan DXF','Penelusuran banjir waduk, banjir desain SNI 3432, dan tinggi jagaan','Keruntuhan bendungan: debit bobol dan penelusuran ke hilir']},
  {n:'9',tab:10,t:'Debit andalan',items:['ET0 Penman-Monteith FAO-56, Hargreaves, atau isian sendiri','Debit bulanan F.J. Mock atau NRECA','Debit andalan Q50, Q70, Q80, Q90 per bulan','Perkiraan debit musim dari prediksi musim BMKG']},
  {n:'10',tab:7,t:'Plotting peta',items:['Peta DAS siap cetak (A4/A3, judul, skala)','Peta dasar satelit, relief, atau jalan','Animasi genangan 2D banjir dan keruntuhan bendungan']},
  {n:'11',tab:3,t:'Export & laporan',items:['Naskah artikel Word dan PDF','Laporan perhitungan lengkap (PDF)','Excel hasil dan Excel analisa dengan rumus aktif','Isian dan proyek HEC-HMS','Daftar cek analisa dengan lokasi dan langkah tiap butir']},
  {n:'12',tab:5,t:'Readme',items:['Penjelasan rumus, padanan HEC-HMS, dan referensi','Uji acuan perhitungan (benchmark)','Uji dengan HEC-HMS asli']},
  {n:'',tab:-1,t:'Aplikasi',items:['Akun, ingat saya, sidik jari, kunci otomatis saat ditinggal','Simpan otomatis di HP dan cloud, bisa dipakai luring','Pekerjaan bersama 2–4 orang, diskusi, dan Ruang publikasi','Ekspor dan impor pekerjaan (.hidro)','Tema cerah/gelap, kontras tinggi, ukuran huruf, 4 bahasa','Prakiraan cuaca BMKG di beranda dan pembaruan aplikasi']}],
 petunjuk:[
  {t:'Buat pekerjaan',p:'Ketuk tombol + di beranda, atau coba dulu contoh DAS Way Apu.'},
  {t:'Ikuti langkah 1–5',p:'Menu bawah: Data, Bias, DAS, Hujan, lalu Hidrograf.'},
  {t:'Buka menu Lainnya',p:'Kalibrasi, penelusuran waduk, debit andalan, peta, ekspor, dan Readme.'},
  {t:'Atur sesuai selera',p:'Ketuk ⚙ untuk tema, ukuran huruf, bahasa, dan membuka pengenalan ini lagi.'}],
 baru:[{id:'2027-01-02f',items:[
   {i:'chat',t:'Nama profil sampai 25 karakter',p:'Di Ruang chat nama panjang disingkat; nama lengkapnya tampil di profil pengirim.'}]},
  {id:'2027-01-02e',items:[
   {i:'doc',t:'Proyek HEC-HMS siap buka',p:'Kartu 11.4 mengunduh proyek HEC-HMS 4.14 berisi sub-DAS, Muskingum, dan hujan semua kala ulang.'}]},
  {id:'2027-01-02d',items:[
   {i:'check',t:'Uji dengan HEC-HMS asli',p:'Tab 12 menampilkan hasil 17 kasus dari program HEC-HMS asli di samping hitungan aplikasi, dan ikut dalam Lampiran D laporan.'}]},
  {id:'2027-01-02c',items:[
   {i:'chart',t:'Kotak hasil sejajar',p:'Kartu pekerjaan di beranda menampilkan hasil dalam satu baris, ditambah jumlah sub-DAS dan titik GPM yang dipakai.'}]},
  {id:'2027-01-02b',items:[
   {i:'eye',t:'Huruf baru',p:'Seluruh aplikasi kini memakai huruf yang sama dengan halaman muka.'}]},
  {id:'2027-01-02a',items:[
   {i:'save',t:'Daftar salinan cadangan',p:'Panel admin menampilkan salinan cadangan yang tersimpan dan tombol ke halaman pemulihan, lengkap dengan tombol salin tanggal dan uid akun.'}]},
  {id:'2027-01-01c',items:[
   {i:'save',t:'Cadangan data setiap malam',p:'Data cloud semua akun dicadangkan setiap malam dalam keadaan terkunci, sehingga bisa dipulihkan bila ada yang terhapus atau rusak.'}]},
  {id:'2027-01-01b',items:[
   {i:'star',t:'Nomor versi 1.0',p:'Nomor versi kini dimulai dari 1.0 dan naik sendiri setiap terbitan. Pembaruan di HP dan website tetap berjalan seperti biasa.'}]},
  {id:'2027-01-01a',items:[
   {i:'chat',t:'Blokir di chat privat',p:'Ketuk ikon blokir di atas percakapan supaya orang itu tidak bisa mengirim pesan kepadamu. Ketuk lagi untuk membukanya.'}]},
  {id:'2026-12-31l',items:[
   {i:'lock',t:'Email tidak ikut dibagikan',p:'Saat mempublikasikan hasil, email kini tidak ditampilkan kecuali kamu mencentangnya sendiri.'}]},
  {id:'2026-12-31k',items:[
   {i:'drop',t:'Persentase saat membuka pekerjaan',p:'Kotak bersuasana mendung menunjukkan sejauh mana data diproses: airnya naik bersama persentasenya.'}]},
  {id:'2026-12-31a',items:[
   {i:'eye',t:'Gambar 3D bendungan bisa didekati',p:'Di kartu 8.1, pakai dua jari untuk memperbesar, menggeser, dan memutar tepat ke pintu atau spillway.'},
   {i:'wave',t:'Air dan nama bagian lebih jelas',p:'Air waduk bergerak dan makin dalam makin biru gelap; nama bagian ditulis di sekitar gambar dengan panah.'}]},
  {id:'2026-12-30m',items:[
   {i:'doc',t:'Sumber dan lisensi',p:'Daftar pustaka, peta, dan data yang dipakai aplikasi kini ada di menu Tentang aplikasi.'}]},
  {id:'2026-12-30l',items:[
   {i:'eye',t:'Gambar potongan lebih jelas',p:'Tampak atas dan semua potongan di kartu 8.1 kini lebih besar, berwarna lembut, dan berjudul.'}]},
  {id:'2026-12-30k',items:[
   {i:'check',t:'Posisi rumah pengangkat',p:'Rumah pengangkat di kartu 8.1 dapat dipilih di atas daun pintu, di hulu daun, di atas pilar, atau tanpa rumah.'}]},
  {id:'2026-12-30j',items:[
   {i:'doc',t:'Syarat dan Ketentuan',p:'Aturan penggunaan dan pelindungan data kini dapat dibaca di menu Tentang aplikasi, dalam 4 bahasa.'}]},
  {id:'2026-12-30i',items:[
   {i:'check',t:'Letak pintu radial diperbaiki',p:'Pintu radial di kartu 8.1 kini berada di hilir jalan puncak, dan lantai rumah pengangkat dapat dibuat tinggi atau sejajar jalan.'}]},
  {id:'2026-12-30h',items:[
   {i:'eye',t:'Isian lengkap di layar penuh',p:'Layar penuh kartu Geometri bangunan kini memuat semua isian di samping gambar, ditambah potongan peluncur dan kolam olak.'}]},
  {id:'2026-12-30g',items:[
   {i:'eye',t:'Tombol lebih rapi',p:'Tombol di semua tab kini tampak menonjol, masuk ke dalam saat ditekan, dan tersusun sejajar di layar HP.'}]},
  {id:'2026-12-30f',items:[
   {i:'doc',t:'Unduh gambar cuaca',p:'Lembar cuaca di beranda bisa diunduh sebagai PNG potret atau lanskap, lengkap dengan sumber datanya.'}]},
  {id:'2026-12-30e',items:[
   {i:'doc',t:'Buku panduan geometri',p:'Kartu Geometri bangunan kini punya panduan bergambar untuk tiap susunan spillway dan pintu, dengan contoh yang bisa langsung digunakan.'}]},
  {id:'2026-12-30d',items:[
   {i:'check',t:'Gambar bendungan lebih lengkap',p:'Kartu 8.1 kini menggambar jalan puncak yang menerus, pintu radial dan sorong dengan tali dan rumah pengangkat, serta trap beton di lereng galian.'}]},
  {id:'2026-12-30b',items:[
   {i:'check',t:'Peringatan sesuai kondisi DAS',p:'Kartu 3.3 kini membandingkan v, L, Lc, S, dan CN dengan kondisi DAS Anda dan menunjukkan pengaruhnya pada debit.'}]},
  {id:'2026-12-30a',items:[
   {i:'globe',t:'Kesimpulan hasil di Ruang publikasi',p:'Halaman detail kini memuat HSS yang digunakan, cara hitung, kewajaran PMF, dan mutu analisis.'}]},
  {id:'2026-12-29l',items:[
   {i:'check',t:'Peringatan menunjukkan lokasinya',p:'Peringatan data kini menyebut nomor kartunya; ketuk untuk langsung membuka tempat isiannya.'}]},
  {id:'2026-12-29k',items:[
   {i:'doc',t:'Panduan perhitungan di website',p:'Tiga panduan dengan contoh hitungan bisa dibaca tanpa masuk akun di hidrologinusantara.my.id/panduan.'}]},
  {id:'2026-12-29j',items:[
   {i:'lock',t:'DEM disimpan di perangkat',p:'Berkas DEM tidak lagi dikirim ke cloud. Di perangkat lain angkanya tetap ada, dan berkas DEM bisa dimasukkan lagi di kartu 1.1.'}]},
  {id:'2026-12-29i',items:[
   {i:'wave',t:'Garis batas sungai',p:'Gambar garis masuk dan garis keluar melintang sungai di kartu 10.4, atau pasang garis usulan; grafik debit di garis keluar ikut tampil.'},
   {i:'wave',t:'Isi penampang dari perkiraan',p:'Tabel penampang di kartu 10.4 bisa diisi otomatis dari data elevasi, lalu Anda ganti dengan hasil ukur.'}]},
  {id:'2026-12-29h',items:[
   {i:'map',t:'Peta cetak layar penuh',p:'Pratinjau peta di kartu 10.1 bisa dibuka memenuhi layar dan tetap bisa digeser.'}]},
  {id:'2026-12-29g',items:[
   {i:'wave',t:'Citra terbaru yang lebih tajam',p:'Peta alur sungai di kartu 10.4 punya tombol Citra terbaru (warna alami 10 m) dan Citra 2024.'}]},
  {id:'2026-12-29f',items:[
   {i:'globe',t:'Alamat website baru',p:'Website kini di hidrologinusantara.my.id. Alamat lama tetap bisa dibuka. Pekerjaan yang hanya tersimpan di browser tetap di alamat lama, jadi simpan ke cloud dulu.'}]},
  {id:'2026-12-29e',items:[
   {i:'wave',t:'Penampang sungai dan tanggul',p:'Isi lebar, kedalaman, dan tinggi tanggul sungai di kartu 10.4 atau unggah template Excel; gambarnya langsung jadi, dan tanggul menahan air sampai dilimpasi.'}]},
  {id:'2026-12-29d',items:[
   {i:'lock',t:'Kode redeem masa pakai',p:'Punya kode dari admin? Aktifkan sendiri di Setelan, Kode redeem.'}]},
  {id:'2026-12-29c',items:[
   {i:'chat',t:'Pengumuman di halaman awal',p:'Kabar penting dari pengelola aplikasi tampil di halaman muka dan beranda, lalu hilang sendiri setelah masa berlakunya.'}]},
  {id:'2026-12-29b',items:[
   {i:'wave',t:'Rumus debit pintu radial',p:'Pintu radial di kartu 8.1 kini punya rumus sendiri; pekerjaan lama tetap memakai angkanya sampai Anda menggantinya.'}]},
  {id:'2026-12-29a',items:[
   {i:'lock',t:'Pemeriksaan keaslian APK',p:'Aplikasi Android menolak dibuka bila isinya sudah diubah orang lain.'}]},
  {id:'2026-12-28h',items:[
   {i:'wave',t:'Bendungan runtuh di peta 3D',p:'Ketuk Lihat bendungan di peta kartu 10.4: desain dari kartu 8.1 tampil di lokasinya, rekahannya membesar, dan muka waduknya turun.'}]},
  {id:'2026-12-28g',items:[
   {i:'eye',t:'Pilihan tampilan Original dan Timbul',p:'Ketuk ikon palet di kiri ikon info di beranda; Timbul memakai kartu dan tombol yang lembut di semua tab.'}]},
  {id:'2026-12-28f',items:[
   {i:'wave',t:'2D genangan banjir',p:'Kartu 10.4 kini juga menghitung banjir sungai, banjir lewat spillway, dan banjir overtopping. Debitnya dari tab 5 atau data Anda sendiri.'}]},
  {id:'2026-12-28e',items:[
   {i:'map',t:'Geometri bangunan dan gambar otomatis',p:'Pilih bendungan, check dam, atau sabodam di kartu 8.1, isi ukurannya atau unggah template Excel, dan gambarnya langsung jadi: tampak 3D yang bisa diputar serta gambar berwarna dengan ukuran.'}]},
  {id:'2026-12-28d',items:[
   {i:'wave',t:'Gerakan air lebih alami',p:'Air di peta kartu 10.4 dan 10.5 kini bergelombang dan hanyut mengikuti arus. Kecepatan animasi, opasitas air, dan opasitas partikel bisa diatur.'}]},
  {id:'2026-12-28c',items:[
   {i:'save',t:'Daftar pekerjaan di beranda',p:'Pekerjaan dari cloud muncul satu per satu dengan kemajuannya. Bila gagal, aplikasi mencoba lagi sendiri, atau ketuk Muat ulang (tiap 2 menit).'}]},
  {id:'2026-12-28a',items:[
   {i:'wave',t:'Air sampai ke laut dan pasang surut',p:'Peta banjir di hilir bendungan (kartu 10.4) kini menggambar air sampai ke laut. Muka laut di muara bisa diisi sendiri atau diperkirakan dari pasang surut menurut tanggal dan jam.'},
   {i:'globe',t:'Warna kecepatan tiap 0,5 m/s',p:'Warna kecepatan air di peta kartu 10.4 dan 10.5 kini berganti setiap 0,5 m/s, dari 0 sampai 7 m/s ke atas, sama di peta, legenda, dan laporan.'}]},
  {id:'2026-12-27c',items:[
   {i:'wave',t:'Palung sungai di 2D keruntuhan bendungan',p:'Air kini mengalir lewat palung sungai sampai ke laut, dan waktu tiba tampil sebagai rentang (kartu 10.4).'}]},
  {id:'2026-12-27b',items:[
   {i:'globe',t:'Tampilan Model di peta banjir',p:'Medan abu polos dan air berwarna menurut kecepatannya. Pilih Citra satelit atau Model di bawah peta kartu 10.4 dan 10.5.'},
   {i:'globe',t:'Air yang lebih alami di peta banjir',p:'Permukaan air beriak mengikuti arah arus, muka airnya maju dan surut lebih halus, dan garis sungai tidak lagi terputus saat surut.'},
   {i:'globe',t:'Pilihan warna animasi banjir',p:'Warna air yang bergerak bisa menurut kedalaman, kecepatan, atau tingkat bahaya H1 sampai H6 di kartu 10.4 dan 10.5.'}]},
  {id:'2026-12-27a',items:[
   {i:'globe',t:'Peta banjir 3D yang lebih jelas',p:'Lereng bercahaya, citra satelit tajam, dan arus air yang halus, kini juga di 2D keruntuhan bendungan (kartu 10.4 dan 10.5).'},
   {i:'map',t:'Peta banjir memenuhi layar mendatar',p:'Putar HP, lalu geser waktu langsung di grafik debitnya. Dua jari memperbesar, memutar, dan memiringkan peta.'}]},
  {id:'2026-12-26c',items:[
   {i:'team',t:'Undangan kerja bersama lebih mudah',p:'Kode undangan langsung tampil dan bisa disalin. Kirim ke… mencari nama pengguna lain dan mengirim undangan ke beberapa orang sekaligus.'}]},
  {id:'2026-12-26b',items:[
   {i:'globe',t:'Pilihan bahasa di halaman muka',p:'Ganti bahasa langsung dari kepala halaman muka; kotak masuk ikut memakai bahasa yang sama.'}]},
  {id:'2026-12-26a',items:[
   {i:'eye',t:'Halaman muka baru',p:'Sebelum masuk, website dan aplikasi menampilkan halaman muka dengan langit 24 jam yang bergerak. Latar layar masuk ikut memakai langit yang sama.'}]},
  {id:'2026-12-25h',items:[
   {i:'map',t:'Alur sungai terbaru di 2D keruntuhan bendungan',p:'Bila sungai sudah berpindah, letaknya bisa dibaca dari citra satelit terbaru atau garis Anda sendiri (kartu 10.4).'}]},
  {id:'2026-12-25g',items:[
   {i:'save',t:'Peta banjir tersimpan di perangkat',p:'Peta, elevasi, dan hitungan banjir terakhir langsung tampil tanpa diunduh lagi (kartu 10.4 dan 10.5).'}]},
   {id:'2026-12-25f',items:[
   {i:'map',t:'Mode hitungan banjir 2D hulu',p:'Pilih Standar untuk semua HP, atau Performa tinggi yang lebih teliti untuk HP kelas atas (kartu 10.5).'}]},
  {id:'2026-12-25e',items:[
   {i:'map',t:'Lebar sungai di banjir 2D hulu',p:'Isi lebar sungai bila ada datanya supaya aliran di sungainya lebih sesuai (kartu 10.5).'}]},
  {id:'2026-12-25d',items:[
   {i:'map',t:'Peta banjir hulu 3D',p:'Putar DAS dalam 3D dan lihat partikel arus mengikuti laju air (kartu 10.5).'},
   {i:'map',t:'Animasi banjir layar penuh',p:'Peta, tombol Putar, dan semua grafik berjajar dalam satu layar (kartu 10.4 dan 10.5).'}]},
  {id:'2026-12-25c',items:[
   {i:'map',t:'Banjir 2D di hulu bendungan',p:'Lihat animasi hujan 24, 48, atau 72 jam mengalir dari seluruh DAS ke bendungan, kala ulang 1,01 tahun sampai PMF (tab 10).'}]},
  {id:'2026-12-25b',items:[
   {i:'star',t:'PMF 48 dan 72 jam',p:'Kartu 5.5 kini memuat taksiran PMP dan PMF untuk hujan 48 dan 72 jam; ikut masuk jurnal, laporan, dan Excel.'}]},
  {id:'2026-12-25a',items:[
   {i:'map',t:'Lahan yang tergenang banjir',p:'Luas permukiman, pertanian, hutan, dan lahan lain yang tergenang, lengkap dengan peta dan grafik yang mengikuti animasi (tab 10).'}]},
  {id:'2026-12-24q',items:[
   {i:'star',t:'Isi ARF khusus untuk PMP',p:'Pilih Isi manual per kala ulang di kartu ARF (tab 4), lalu isi kotak di baris PMP.'}]},
  {id:'2026-12-24p',items:[
   {i:'map',t:'Animasi genangan 2D keruntuhan bendungan',p:'Isi elevasi dan volume bendungan, lalu lihat air mengalir ke hilir beserta arah arus, waktu tiba, dan tingkat bahayanya (tab 10).'}]},
  {id:'2026-12-24o',items:[
   {i:'star',t:'Skenario hujan ekstrem 24, 48, dan 72 jam',p:'Kartu 5.5 menampilkan hidrograf dan tabel hujan 24, 48, dan 72 jam untuk semua kala ulang; ikut masuk jurnal, laporan, dan Excel.'}]},
  {id:'2026-12-24n',items:[
   {i:'star',t:'Koma untuk desimal, titik untuk ribuan',p:'Ketik 0,95 atau 1.250,5 di kotak isian mana pun; angka yang sudah tersimpan tidak berubah.'}]},
  {id:'2026-12-24m',items:[
   {i:'star',t:'Mengisi angka tanpa layar melompat',p:'Kotak yang diketuk tetap di tempatnya dan langsung bisa diisi, misalnya ARF per kala ulang dan Parameter DAS.'}]},
  {id:'2026-12-24l',items:[
   {i:'star',t:'Tabel dan tombol lebih rapi',p:'Angka tabel kini di tengah, tinggi tombol sama, dan angka di tabel Parameter DAS tampil utuh di HP.'}]},
  {id:'2026-12-24k',items:[
   {i:'map',t:'Peta tab 10 dan diagram alur masuk laporan',p:'Laporan 11.2 memuat peta hujan, elevasi, jenis tanah, dan tutupan lahan yang datanya ada, juga banjir kejadian nyata.'}]},
  {id:'2026-12-24j',items:[
   {i:'star',t:'Berkas diperiksa sekali saja',p:'Pemindaian hanya berjalan sekali tiap versi baru, lengkap dengan nama berkas dan persennya.'}]},
  {id:'2026-12-24i',items:[
   {i:'map',t:'Peta jenis tanah lebih bersih',p:'Satu warna untuk satu kelompok tanah, luas bermuka air tanah dangkal ditulis di legenda (tab 10).'}]},
  {id:'2026-12-24h',items:[
   {i:'doc',t:'Jumlah titik dan nama stasiun di template hujan',p:'Isi jumlahnya, lalu kotak nama muncul menyesuaikan; koordinat titik GPM ada di sheet Koordinat pada Excel (tab 1).'}]},
  {id:'2026-12-24g',items:[
   {i:'doc',t:'Template data GPM dan stasiun hujan',p:'Excel siap isi dengan jumlah kolom dan koordinat titik GPM mengikuti batas DAS Anda (tab 1).'}]},
  {id:'2026-12-24f',items:[
   {i:'map',t:'Kemiringan sub-DAS dari DEM lebih stabil',p:'Diukur antara 10% dan 85% panjang alur, dan tidak lagi berubah karena urutan impor (tab 3).'}]},
  {id:'2026-12-24e',items:[
   {i:'doc',t:'AI menjelaskan rumus Excel',p:'Pilih sel di kartu Excel berumus, ketuk Jelaskan dengan AI, lalu Terapkan AI ke Excel; rumus dan angkanya tidak berubah (tab 11).'}]},
  {id:'2026-12-24d',items:[
   {i:'map',t:'Impor sub-DAS, batas DAS, dan sungai terpisah',p:'Tiga kolom impor yang tidak saling menimpa, dengan peringatan bila luasnya tidak cocok (tab 1).'}]},
  {id:'2026-12-24c',items:[
   {i:'chart',t:'Waduk, kalibrasi, dan pembanding banjir di Excel',p:'Penelusuran waduk, banjir desain, kalibrasi, Gama I, Creager, dan Green-Ampt kini berupa rumus; angka hasil iterasi disertai kode VB.'}]},
  {id:'2026-12-24b',items:[
   {i:'map',t:'Sub-DAS impor tidak terganti tanpa sengaja',p:'Ada konfirmasi sebelum sub-DAS impor diganti hasil pembagian otomatis dari DEM (tab 3).'}]},
  {id:'2026-12-24a',items:[
   {i:'map',t:'Nama sub-DAS mengikuti data impor',p:'SD-1, SD-2 bisa diganti nama dari KML menurut letaknya, tanpa mengubah batas dan debit (tab 3).'}]},
  {id:'2026-12-23x',items:[
   {i:'chart',t:'PMP, ARF, IDF, dan Rasional di Excel',p:'Bobot hujan wilayah, uji homogenitas, PMP Hershfield, ARF tiap kala ulang, kurva IDF, dan debit Rasional kini berupa rumus.'}]},
  {id:'2026-12-23w',items:[
   {i:'chart',t:'Excel memuat semua kala ulang',p:'Hidrograf tiap sub-DAS, penelusuran Muskingum, dan debit semua kala ulang sampai PMF kini berupa rumus.'}]},
  {id:'2026-12-23v',items:[
   {i:'chart',t:'Ekspor cukup Excel berumus',p:'Tombol CSV dan Excel tanpa rumus dihapus; isi tabel tetap bisa disalin lewat tombol Data.'}]},
  {id:'2026-12-23u',items:[
   {i:'doc',t:'Pilih model AI untuk narasi',p:'Otomatis, Gemini, DeepSeek, atau Gemma dipilih langsung di kartu Naskah artikel, tab 11.'}]},
  {id:'2026-12-23t',items:[
  {i:'lock',t:'Izin membuat pekerjaan baru',p:'Tombol + Pekerjaan baru dibuka oleh admin; ketuk Chat admin untuk meminta izin. Pekerjaan lama tetap bisa dibuka.'}]},
  {id:'2026-12-23s',items:[
   {i:'chart',t:'Excel diuji sebelum diunduh',p:'Semua rumus dihitung dan dicocokkan dengan aplikasi; bila tidak cocok, berkas ditahan.'},
   {i:'chart',t:'Kemajuan pembuatan Excel',p:'Ikon proses, tahap, dan persentase tampil selama Excel dibuat.'}]},
  {id:'2026-12-23r',items:[
   {i:'chart',t:'Excel berumus dengan grafik',p:'Grafik, legenda, dan judulnya mengikuti isi sel; isian utama ada di lembar pertama, Datum.'}]},
  {id:'2026-12-23q',items:[
  {i:'wave',t:'Banjir kejadian nyata',p:'Hidrograf dari hujan yang benar-benar terjadi, diambil otomatis dari GPM IMERG, di tab 6.'}]},
  {id:'2026-12-23p',items:[
  {i:'doc',t:'Narasi laporan dengan AI',p:'Satu tombol di tab 11 menyusun draf abstrak, pendahuluan, pembahasan, dan kesimpulan; angkanya tetap dari hasil hitungan.'}]},
  {id:'2026-12-23o',items:[
  {i:'map',t:'Peta tutupan lahan lebih rinci',p:'Peta di tab 10 digambar dari data 10 m dengan bayangan relief dan warna yang lebih lembut.'}]},
  {id:'2026-12-23n',items:[
  {i:'map',t:'Empat tombol peta di tab 10',p:'Peta hujan, elevasi, jenis tanah, dan tutupan lahan dipilih langsung di atas gambar peta.'}]},
  {id:'2026-12-23m',items:[
  {i:'doc',t:'Teks lebih mudah dibaca',p:'Warna tulisan peringatan dan tombol lebih jelas di tema cerah dan gelap.'},
  {i:'doc',t:'Terjemahan lebih lengkap',p:'Contoh isian, nama sumbu grafik, dan Readme sudah tersedia dalam English, Mandarin, dan Jepang.'}]},
  {id:'2026-12-23l',items:[
  {i:'doc',t:'Daftar cek analisa lebih lengkap',p:'Setiap butir di awal tab 11 menyebut lokasi dan langkahnya; tombol Lihat langsung membuka bagian yang perlu diperiksa.'}]},
  {id:'2026-12-23k',items:[
  {i:'map',t:'Tema peta di tab 10',p:'Pilih peta hujan dan DAS, elevasi, jenis tanah, atau tutupan lahan; judul, legenda, dan sumbernya ikut menyesuaikan.'},
  {i:'map',t:'Opacity tiap lapisan peta',p:'Geser 0 sampai 100% pada setiap lapisan; hasil unduhan sama dengan yang tampil.'}]},
  {id:'2026-12-23j',items:[
  {i:'chart',t:'Tab 6 sampai 11 lebih ringkas',p:'Satu kalimat per kartu, hasil di atas, dan pilihan tambahan di lipatan; hasil hitungan tidak berubah.'},
  {i:'check',t:'Judul kartu lebih mudah dipahami',p:'Misalnya Saran HSS, Debit andalan, dan Naskah artikel; laporan ikut memakai nama dan nomor yang sama.'}]},
  {id:'2026-12-23i',items:[
  {i:'map',t:'Nama sub-DAS mengikuti data impor',p:'Nama dari berkas KML/KMZ (misalnya W1010) tetap dipakai saat DAS dibagi otomatis dari DEM.'}]},
  {id:'2026-12-23g',items:[
  {i:'map',t:'Peta cetak lebih rapi',p:'Legenda dua kolom, titik GPM bernomor, dan nama yang tidak saling menimpa di tab 10.'},
  {i:'eye',t:'Pilihan peta dasar',p:'Pilih satelit dengan relief, relief, peta jalan, atau polos; bagian di luar DAS bisa abu-abu atau putih.'}]},
  {id:'2026-12-23f',items:[
  {i:'rain',t:'Tab 4 dan 5 lebih ringkas',p:'Hujan rencana kini 7 kartu dan hidrograf 5 kartu; hasil hitungan tidak berubah.'},
  {i:'chart',t:'Kartu pembanding dikumpulkan',p:'Kartu pembanding ada di tab 6, keruntuhan bendungan di tab 8, dan isian HEC-HMS di tab 11.'}]},
  {id:'2026-12-23e',items:[
  {i:'eye',t:'Satu kartu terbuka di HP',p:'Membuka kartu lain langsung menutup kartu sebelumnya. Isian tetap tersimpan.'}]},
  {id:'2026-12-23d',items:[
  {i:'map',t:'Parameter DAS terisi sendiri',p:'Impor batas DAS dan sungai (KML/KMZ); luas, panjang, dan kemiringan sungai langsung terisi dan tetap bisa Anda ubah.'},
  {i:'eye',t:'Tab 1 sampai 3 lebih ringkas',p:'Kartu lebih sedikit, satu kalimat per kartu, dan penjelasan lain ada di Rincian.'}]},
  {id:'2026-12-23c',items:[
  {i:'eye',t:'Kepala halaman lebih ringkas',p:'Tiap tab dibuka dengan satu kalimat dan satu baris angka penting.'},
  {i:'check',t:'Tombol Lanjut ada di akhir tab',p:'Lihat hasilnya dulu, lalu lanjut. Isian dari tab lain cukup ditunjukkan nomor kartunya.'}]},
  {id:'2026-12-23b',items:[
  {i:'star',t:'Lebih cepat dan ringan di HP',p:'Membuka pekerjaan dan mengubah isian lebih cepat, dan HP tidak lagi terus bekerja saat aplikasi dibiarkan terbuka.'}]},
 {id:'2026-12-23a',items:[
  {i:'check',t:'Pekerjaan kosong benar-benar kosong',p:'Tanpa sisa data Way Apu: judul memakai nama pekerjaan, lintang dan elevasi diambil dari DAS Anda.'}]},
 {id:'2026-12-22o',items:[
  {i:'check',t:'Semua kartu ikut dihitung ulang',p:'Debit andalan, bobot hujan wilayah, peta, dan uji kecocokan langsung mengikuti luas DAS, rentang tahun, dan koreksi bias.'}]},
 {id:'2026-12-22n',items:[
  {i:'wave',t:'Waktu tunda HSS Snyder sama dengan SCS',p:'Pekerjaan baru memakai 0,6·tc; pekerjaan tersimpan tetap memakai Ct miliknya. Pilihannya ada di 5.1.'}]},
 {id:'2026-12-22m',items:[
  {i:'check',t:'Debit banjir sama di semua kartu',p:'Penelusuran waduk, Ruang publikasi, kartu pembanding, dan kalibrasi memakai debit per sub-DAS seperti tab 5.'}]},
 {id:'2026-12-22l',items:[
  {i:'check',t:'Nama penyusun dan kualitas PDF cukup diisi di 11.1',p:'Laporan hasil perhitungan lengkap mengikuti isian itu.'}]},
 {id:'2026-12-22k',items:[
  {i:'check',t:'Data waduk cukup diisi di 8.1',p:'Kartu Keruntuhan bendungan dan Banjir desain bisa mengambil tinggi air, tampungan, luas, dan tinggi bendungan dari sana.'}]},
 {id:'2026-12-22j',items:[
  {i:'wave',t:'HSS cukup dipilih sekali di kartu Hidrograf banjir',p:'Model sub-DAS, sensitivitas, kalibrasi, dan penelusuran waduk mengikuti pilihan itu.'}]},
 {id:'2026-12-22i',items:[
  {i:'rain',t:'Distribusi dan kappa cukup dipilih di 4.5',p:'Selang kepercayaan dan kurva GPM dengan stasiun mengikuti pilihan itu.'}]},
 {id:'2026-12-22h',items:[
  {i:'check',t:'Kedap air, Cp, dan jenis tanah cukup diisi sekali',p:'Kartu pembanding mengikuti kartu utamanya. Pekerjaan lama yang nilainya berbeda tidak diubah; ada tombol Samakan.'}]},
 {id:'2026-12-22g',items:[
  {i:'wave',t:'Kecepatan rambat banjir pindah ke kartu Parameter DAS',p:'Tab 3: v dan cara menghitung K dan X kini satu tempat dengan parameter DAS lain. Angka hasil tidak berubah.'}]},
 {id:'2026-12-22f',items:[
  {i:'map',t:'Nilai CN kini di satu kartu',p:'Kartu 3.2: pilih isi manual atau data impor, lalu pakai satu CN untuk seluruh DAS atau CN tiap sub-DAS.'}]},
 {id:'2026-12-22e',items:[
  {i:'map',t:'Elevasi outlet kini satu angka di 3.1',p:'Profil memanjang sungai dan tombol Kirim pindah ke kartu 3.1 dan mengikuti DEM batas DAS otomatis.'},
  {i:'chart',t:'Garis profil sungai lebih halus',p:'Garis utama adalah rata-rata yang tidak turun ke arah hulu; elevasi dan S bisa memakai garis halus atau data DEM asli.'}]},
 {id:'2026-12-22d',items:[
  {i:'check',t:'Versi website terlihat jelas',p:'Nomor versi tampil saat aplikasi dibuka, di halaman masuk, dan di Setelan; bila sudah lama, cukup ketuk Muat ulang.'}]},
 {id:'2026-12-22c',items:[
  {i:'chart',t:'Kepekaan hidrograf: 9 skenario',p:'Tab 5: lihat perubahan Qp dan volume bila CN berubah 10% dan lag berubah 20%.'}]},
 {id:'2026-12-22b',items:[
  {i:'wave',t:'Hasil banjir selalu ikut isian terbaru',p:'Qp sub-DAS dihitung ulang saat isian tc, L, Lc, S, atau reduksi hujan berubah, dan muncul peringatan bila jaringan sungai belum ada.'}]},
 {id:'2026-12-22a',items:[
  {i:'wave',t:'Keruntuhan bendungan',p:'Tab 5: perkirakan debit bobol, waktu tiba, dan tinggi muka air di hilir dari tinggi dan volume tampungan.'}]},
 {id:'2026-12-21u',items:[
  {i:'chart',t:'Skenario otomatis: banyak kala ulang sekaligus',p:'Tab 6: Qp dan volume untuk banyak kombinasi kala ulang, kondisi CN (AMC I/II/III), durasi, pola hujan, HSS, dan model DAS (sub-DAS atau DAS utuh) dihitung sekaligus, lengkap dengan grafik, tabel, dan CSV. Angka tab 5 tidak berubah.'}]},
 {id:'2026-12-21t',items:[
  {i:'chart',t:'Jalankan cara HEC-HMS di dalam aplikasi',p:'Tab 5 kartu Pembanding software lain: hidrograf dihitung ulang dengan cara HEC-HMS 4.14 dari data awal yang sama (Δt bisa dipilih, sub-DAS, Muskingum, aliran dasar), lalu dibandingkan dengan hasil aplikasi. Diuji terhadap HEC-HMS asli: selisih Qp ≤ 0,7%.'},
  {i:'chart',t:'Bandingkan dengan hasil software lain',p:'Tempel atau unggah hasil HEC-HMS, Excel, atau software lain (hujan rancangan, debit puncak, atau hidrograf). Selisih, NSE, dan PBIAS dihitung dengan tanda Layak, Perlu dicek, atau Tidak layak. Angka aplikasi tidak berubah.'}]},
 {id:'2026-12-21s',items:[
  {i:'map',t:'Tab 3: Karakteristik DAS kembali per kartu, lebih ringkas',p:'Subbab 3.1–3.5 tampil berurutan seperti dulu; keterangan panjang dilipat ke "Keterangan".'},
  {i:'map',t:'Wajib sub-DAS: debit desain dihitung per sub-DAS',p:'Hujan efektif dihitung di tiap sub-DAS dengan CN masing-masing, lalu ditelusuri Muskingum dan dijumlahkan. DAS utuh tetap tampil sebagai pembanding.'},
  {i:'map',t:'Bagi DAS jadi sub-DAS otomatis dari DEM',p:'Batas DAS otomatis kini bisa langsung dibagi menjadi sub-DAS di setiap pertemuan alur sungai, dengan pilihan ukuran kecil, sedang, atau besar.'}]},
 {id:'2026-12-21f',items:[
  {i:'chart',t:'Salin gambar, salin data, dan PNG di setiap grafik',p:'Setiap grafik dan tabel kini punya tombol kecil: Salin gambar (tempel ke Word/WhatsApp), Salin data (tempel ke Excel), dan unduh PNG atau CSV.'},
  {i:'chart',t:'Skala log/linier dan pilih kurva',p:'Satu tombol mengganti sumbu grafik antara skala linier dan log. Grafik dengan banyak kurva punya kotak centang untuk memilih kurva yang tampil; data yang disalin hanya kurva yang dipilih.'}]},
 {id:'2026-12-21e',items:[
  {i:'chart',t:'Statistik lanjutan hujan rencana',p:'Di subbab 4.15: uji Anderson-Darling dan PPCC untuk 6 distribusi dengan cara momen, L-moment, dan ML, cara penaksiran terbaik dipilih otomatis, serta uji pencilan bawah MGBT (Bulletin 17C). Hujan rencana yang dipakai tidak berubah.'}]},
 {id:'2026-12-21d',items:[
  {i:'map',t:'CN otomatis dari tanah dan tutupan lahan',p:'Di kartu CN tab 3, ketuk Hitung CN otomatis: CN DAS dihitung dari peta tutupan lahan ESA WorldCover dan kelompok tanah HYSOGs untuk DAS mana pun di Indonesia, lengkap dengan AMC I–III, peringatan kualitas, dan padanan yang bisa diubah.'}]},
 {id:'2026-12-21c',items:[
  {i:'map',t:'Batas DAS otomatis dari titik outlet',p:'Isi atau ketuk titik outlet, aplikasi membuat batas DAS dari DEM (unduh otomatis) lengkap dengan luas, panjang aliran, dan pemeriksaan kualitas. Bisa dipakai, diunduh sebagai KML, atau dikembalikan.'},
  {i:'doc',t:'Laporan lebih lengkap',p:'Laporan Word dan Excel kini memuat pemilihan koreksi otomatis, uji metode hujan wilayah, selang kepercayaan, batas DAS otomatis, dan Daftar cek analisa.'}]},
 {id:'2026-12-21b',items:[
  {i:'eye',t:'Tampilan analisa lebih bersih',p:'Kartu datar, kepala langkah ringkas, dan nilai utama tampil di subbab yang diringkas. Semua isi tetap ada; bisa dimatikan di Setelan > Tampilan.'}]},
 {id:'2026-12-21',items:[
  {i:'map',t:'Peta DAS 2D/3D yang lebih bersih',p:'Lapisan berkelompok dengan transparansi, label, dan unduh GeoJSON/KML; ketuk objek untuk melihat nilainya; legenda, cari nama, koordinat dan elevasi, tombol 3D, serta simpan gambar peta.'}]},
 {id:'2026-12-16',items:[
  {i:'ai',t:'Tombol Asisten AI melayang',p:'Ketuk tombol AI bundar untuk bertanya dari layar mana pun; geser untuk memindahkan.'}]},
 {id:'2026-12-15',items:[
  {i:'globe',t:'Versi website untuk laptop',p:'Buka hidrologinusantara.my.id di Chrome. Pekerjaan sama dengan di HP.'},
  {i:'wave',t:'Sub-DAS lebih teliti',p:'L, Lc, dan kemiringan diukur per sub-DAS dari DEM atau sungai.'},
  {i:'map',t:'Peta dasar Globe 3D',p:'Pilih Sentinel-2, citra atau topografi Esri, OpenStreetMap, atau OpenTopoMap.'},
  {i:'lock',t:'Kunci otomatis bisa diatur',p:'Di Setelan: 10 detik sampai 15 menit, atau mati.'},
  {i:'star',t:'Lebih cepat dibuka',p:'Aplikasi dan website terbuka lebih cepat.'},
  {i:'doc',t:'Readme diperbarui',p:'Langkah, rumus, dan istilah sesuai fitur terbaru.'}]},
 {id:'2026-12-14h',items:[
  {i:'globe',t:'Globe 3D',p:'Batas DAS, sub-DAS, sungai, dan titik GPM tampil di bumi 3D dengan relief medan. Tiap lapisan bisa dinyalakan/dimatikan dan punya tombol Zoom ke lapisan.'}]},
 {id:'2026-12-14g',items:[
  {i:'check',t:'Cek kewajaran hidrograf',p:'Kecepatan aliran L/tc, langkah waktu terhadap lag, keseimbangan volume, urutan Q100 dan PMF, serta banding dengan debit harian AWLR.'}]},
 {id:'2026-12-14f',items:[
  {i:'wave',t:'Metode pembanding SNI 2415:2016',p:'Melchior, Der Weduwen, Haspers, dan Jepang untuk DAS kecil, serta MAF dan Growth Factor IOH untuk Jawa dan Sumatera, di tab Analisis lanjutan.'}]},
 {id:'2026-12-14e',items:[
  {i:'chart',t:'Uji data hujan sesuai Modul BTB 2022',p:'Korelasi serial r1, pilihan membuang HHMT di bawah 50 mm sebelum uji, distribusi Pearson III dan Log Normal 3 parameter, serta r bulanan stasiun terhadap GPM.'}]},
 {id:'2026-12-14d',items:[
  {i:'check',t:'Cek PMF dan banjir desain bendungan',p:'Kurva Creager C20–C150 untuk menilai kewajaran PMF, banjir desain menurut SNI 3432:2020, kapasitas pelimpah, dan tinggi jagaan H1, H2, H3.'}]},
 {id:'2026-12-14c',items:[
  {i:'wave',t:'Aliran dasar Recession dan RSR',p:'Aliran dasar menyusut eksponensial seperti HEC-HMS (Modul BTB 2022 bab 5), lengkap dengan tambahan volumenya, serta RSR dan kelas kinerja tabel 6.1 di kalibrasi.'}]},
 {id:'2026-12-14b',items:[
  {i:'map',t:'Parameter DAS sesuai Modul BTB 2022',p:'Rasio abstraksi awal λ, batas AWC, % kedap air, tabel CN Indonesia, serta waktu konsentrasi Kerby dan kecepatan NRCS.'}]},
 {id:'2026-12-14',items:[
  {i:'wave',t:'Dua pasangan metode banjir',p:'Debit banjir SCS-CN + HSS SCS dibandingkan dengan Green-Ampt + HSS Snyder di tab Hidrograf, lengkap dengan isian HEC-HMS.'}]},
 {id:'2026-12-13',items:[
  {i:'rain',t:'Hujan rencana sesuai Modul BTB 2022',p:'Pola PSA-007 (termasuk 48 dan 72 jam), reduksi durasi WMO, cek rasio R100/R2, dan saran durasi menurut luas DAS.'}]},
 {id:'2026-12-09c',items:[
  {i:'rain',t:'Perkiraan debit musim hujan 2026/2027',p:'Debit bulanan musim mendatang dari prediksi musim BMKG (699 Zona Musim seluruh Indonesia) di tab Debit andalan.'}]},
 {id:'2026-12-09b',items:[
  {i:'wave',t:'HSS Gama I',p:'Pembanding debit banjir dengan HSS Gama I (Sri Harto) di tab Hidrograf.'}]},
 {id:'2026-12-09',items:[
  {i:'save',t:'Pekerjaan baru: pilih data awal',p:'Mulai kosong dengan data Anda sendiri, atau pakai data contoh DAS Way Apu untuk belajar.'}]},
 {id:'2026-12-08c',items:[
  {i:'chat',t:'Ruang chat',p:'Ngobrol bebas dengan semua pengguna. Tekan tahan 2 detik pada pesan untuk melihat profil atau pesan pribadi.'},
  {i:'wave',t:'Ct dan Cp tanpa data terukur (GIUH)',p:'Perkiraan Ct dan Cp Snyder dari bentuk jaringan sungai, untuk DAS tanpa data debit.'}]},
 {id:'2026-12-08b',items:[
  {i:'rain',t:'Nama baru: Hidrologi Nusantara',p:'Aplikasi yang sama dengan nama dan logo baru. Semua pekerjaan dan setelan tetap tersimpan.'}]},
 {id:'2026-12-08',items:[
  {i:'globe',t:'Ruang publikasi dan pekerjaan bersama',p:'Bandingkan hasil antar-DAS, kerja 2–4 orang, dan diskusi grup.'},
  {i:'check',t:'Pilihan "Setara HEC-HMS"',p:'Untuk HSS SCS dan Snyder; bawaan tetap cara aplikasi.'},
  {i:'doc',t:'Isian HEC-HMS',p:'Nilai siap ketik dan unduhan Excel untuk menjalankan ulang di HEC-HMS.'},
  {i:'chart',t:'Excel analisa berumus',p:'Kini juga uji data, koreksi bias, debit andalan, dan NRECA.'}]}]};
})();
