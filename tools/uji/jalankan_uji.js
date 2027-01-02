// Pagar uji (npm test): menyalakan server statis www/ di port 8790, lalu menjalankan uji angka dan rumus
// yang tidak butuh akun Firebase atau internet. Keluar dengan kode 1 bila ada satu saja yang gagal.
//   npm test                          semua uji pagar
//   npm test -- uji_angka_kunci       hanya uji yang disebut
//   npm test -- --bagian=1/5          seperlima pertama uji pagar (GitHub Actions membaginya ke 5 mesin; bersama-sama tetap semua uji)
// Uji tampilan dan uji yang butuh emulator Firebase tetap dijalankan terpisah (lihat README bagian Uji).
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const AKAR=path.join(__dirname,'..','..'),WWW=path.join(AKAR,'www'),PORT=8790;
const PAGAR=[
 'uji_angka_kunci',        // angka hasil data contoh Way Apu sama persis dengan tools/uji/acuan/angka-kunci.json
 'uji_rumus_lanjut',       // statistik, uji data, GEV/LP3, PMP, ARF, Clark/Snyder, koreksi bias vs acuan independen
 'uji_hitung_acuan',       // frekuensi, tc, SCS-CN, HSS SCS/Snyder/ITB/Nakayasu, konvolusi, volume
 'uji_statistik_gama',     // HSS Gama I vs contoh hitungan acuan
 'uji_statistik_lanjutan', // AD, PPCC, L-moment, ML, MGBT vs lmoments3/scipy
 'uji_arf_kala_ulang',     // ARF per kala ulang
 'uji_sub_das',            // parameter HSS per sub-DAS, Muskingum
 'uji_profil_sungai',      // elevasi outlet dan profil sungai mengikuti batas otomatis 3.1; Qp tetap sampai Kirim ditekan
 'uji_ikut_berubah',       // Qp ikut setiap isian yang berubah, sama di tab 5, kartu sub-DAS, HEC-HMS; peringatan jarak alur
 'uji_cn_terkunci',        // CN sub-DAS tetap ikut CN DAS/peta sesudah pekerjaan dibuka lagi; ketikan pengguna dan angka pekerjaan lama dipertahankan
 'uji_cn_satu_kartu',      // kartu Nilai CN: sumber manual/impor, CN-DAS/CN-sub-DAS, angka dan kunci simpan lama tetap
 'uji_skenario',           // skenario otomatis
 'uji_buka_pekerjaan',     // isian sub-DAS pulih sama saat pekerjaan dibuka, tidak ada kartu yang menggambar ulang terus-menerus
 'uji_layar_pembuka',      // website dan APK memindai aset sekali tiap build, berkas rusak atau gagal dimuat tetap diperingatkan
 'uji_kotak_maju',         // kotak kemajuan saat pekerjaan dibuka: persen nyata, jeda akhir, HP tegak/mendatar, 4 bahasa
 'uji_huruf',              // huruf Plus Jakarta Sans di semua tab, spasi kata, tidak meluap, menu bawah utuh, 4 bahasa; Qp tetap
 'uji_kotak_beranda',      // kotak hasil kartu beranda: sebaris, jumlah sub-DAS dan titik GPM = hitungan, pekerjaan lama, HP 360 px dan laptop, 4 bahasa
 'uji_hec_hms',            // mesin cara HEC-HMS vs hasil HEC-HMS 4.14 asli tersimpan (17 kasus), kartu tab 12, Lampiran D, HP 360 px dan laptop, 4 bahasa
 'uji_proyek_hec_hms',     // berkas proyek HEC-HMS (11.4): isi zip, hujan di DSS, parameter = cara HEC-HMS, terang/gelap × Original/Timbul, HP 360 px dan laptop, 4 bahasa; Qp tetap
 'uji_tombol_hss',         // tombol pilihan hidrograf tab 5: nama pendek sama di 4 bahasa, satu baris, HP 360 px dan laptop; Qp tetap
 'uji_ketuk_saat_memuat',  // menu diketuk saat pekerjaan masih dimuat (CPU 4x dan 6x): isian tersimpan tidak tertimpa nilai bawaan
 'uji_debit_andalan',      // Mock, NRECA, Q80/Q90
 'uji_musim',              // perkiraan debit musim BMKG
 'uji_keruntuhan',         // keruntuhan bendungan vs HEC TD-39, Wahl (2004), dan solusi analitik
 'uji_kepekaan',           // kepekaan CN dan lag: dasar = Qp tab 5, skenario = tab 5 dengan isian diubah, hitungan terpisah
 'uji_skenario_harian',    // hujan ekstrem 1, 2, 3 hari (5.5): 1 hari = tab 5, frekuensi dan hidrograf vs hitungan terpisah, resapan minimum, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_genangan_2d',        // 2D genangan banjir (10.4): mesin dan medan vs acuan independen, GeoTIFF, simpan-pulihkan, server mati, DEM sendiri, HP 360 px, 4 bahasa
 'uji_penampang_sungai',   // penampang sungai dan tanggul (10.4): normal Manning, ambang tanggul, satu sisi, neraca air, kosong = hasil semula, template Excel, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_panduan',            // halaman panduan publik: angka contoh vs fungsi aplikasi, sitemap, tautan, HP 360 px dan laptop, terang dan gelap
 'uji_syarat',             // Syarat dan Ketentuan: 4 bahasa setara, sitemap, tautan di halaman muka/daftar/Tentang aplikasi, HP 360 px dan laptop, terang dan gelap
 'uji_sumber_lisensi',     // Tentang aplikasi: Sumber dan lisensi memuat semua pustaka dan layanan peta/data di kode, 4 bahasa, HP 360 px dan laptop, terang dan gelap, Timbul
 'uji_garis_batas',        // garis batas masuk dan keluar (10.4): dinding, normal Manning, dipotong = daerah utuh, pembagian debit, garis usulan, isi dari perkiraan, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_bendungan_peta',     // 10.4 bendungan desain di peta 3D: letak, muka waduk, rekahan membesar, Lihat bendungan, 4 bahasa, kinerja
 'uji_banjir_waduk',       // 10.4 banjir sungai, spillway, overtopping, runtuh: neraca waduk vs solusi analitik dan RK4, hidrograf sendiri, titik awal, isian lama tetap, 4 bahasa
 'uji_asal_banjir',        // 10.4 keterangan kala ulang dan aliran dasar di layar peta: jam dan debit vs hitungan terpisah, hasil lama, layar penuh HP dan laptop, 4 bahasa
 'uji_muara',              // air sampai laut dan pasang surut (10.4): ramalan vs NOAA dan 25 alat ukur, geser datum vs DEM digeser, sebaran di laut vs rumus, bawaan tetap, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_alur_sungai',        // alur sungai terbaru (10.4): petak Sentinel-2, lintasan, koreksi DEM, garis vs sungai sebenarnya (citra tiruan), impor, mati = hasil semula, simpan-pulihkan, 4 bahasa
 'uji_simpanan_peta',      // simpanan peta di perangkat (10.4, 10.5): batas ukuran, letak citra dari petak, dibuka lagi tanpa internet, Setelan, 4 bahasa
 'uji_hulu_2d',            // banjir 2D di hulu bendungan (10.5): mesin dan alur vs hitungan tangan, hujan = kartu 5.5, neraca air, simpan-pulihkan, laporan, server mati, HP 360 px, 4 bahasa
 'uji_peta_3d',            // peta 2D/3D kartu 10.4 dan 10.5: citra Esri dan cadangannya, gerakan jari, arus, layar penuh mendatar, 4 bahasa, kerja prosesor
 'uji_hulu_gpu',           // hitungan GPU kartu 10.5 = CPU (WebGPU tiruan); GPU tidak ada, mati, salah, atau lebih lambat → CPU dengan angka yang sama
 'uji_banjir_kejadian',    // banjir kejadian nyata: hujan rencana sebagai kejadian = tab 5, hitungan terpisah, server tiruan, simpan-pulihkan
 'uji_pembanding',         // mesin cara HEC-HMS vs HEC-HMS asli
 'uji_keterangan_rujukan', // rujukan tab/kartu benar, penjelasan tidak berulang, tanda Pembanding, 4 bahasa
 'uji_alur_satu_kartu',    // v dan cara K, X hanya di kartu Parameter DAS; angka, simpan-pulihkan, dan kunci lama tetap
 'uji_ikut_isian',         // kedap air, Cp, tanah, Se kartu pembanding mengikuti kartu sumber; nilai pekerjaan lama tidak berubah diam-diam
 'uji_panduan_geometri',   // buku panduan 8.1: contoh lengkap, kamus, popup berhalaman, contoh mengisi kartu, PDF, HP dan laptop
 'uji_geometri_bangunan',  // kartu 8.1: rumus lengkung as, ukuran, kelengkapan, DXF, isian ikut, pekerjaan lama, 4 bahasa
 'uji_debit_sama',         // 8.2, 8.3, Ruang publikasi, 5.6, 6.1, 6.4, Excel, dan kalibrasi memakai model dan debit yang sama dengan tab 5
 'uji_waktu_tunda_snyder', // waktu tunda Snyder 0,6·tc untuk pekerjaan baru; pekerjaan lama tetap memakai Ct miliknya
 'uji_kartu_segar',        // semua kartu (tab 3, 4, 9, 10) ikut berubah bila luas, rentang tahun, koreksi bias, distribusi, atau kappa diganti; batas durasi 24 jam
 'uji_pekerjaan_kosong',   // pekerjaan kosong tanpa sisa data Way Apu di tab, kepala, dan laporan; lintang/elevasi dari DAS pengguna; simpanan lama dibersihkan
 'uji_simpanan_hitung',    // hitungan yang disimpan supaya cepat = hitungan segar sesudah tiap isian berubah; menu bawah tidak membebani saat diam
 'uji_kepala_halaman',     // kepala tiap tab satu kalimat dan satu baris ringkasan, tanpa tombol lompat, Lanjut ke di akhir tab; HP 360 px, 4 bahasa, kontras
 'uji_susunan_awal',       // tab 1–3: 3/3/6 kartu, satu kalimat per kartu, Rincian ≤ 3 butir, parameter DAS terisi dari KML, kunci simpan tetap; HP 360 px, 4 bahasa, kontras
 'uji_susunan_tab_4_5',    // tab 4–5: 7/6 kartu, satu kalimat per kartu, kartu pembanding pindah, laporan lengkap, simpan-pulihkan, kosong, HP 360 px, 4 bahasa, kontras
 'uji_susunan_tab_6_11',   // tab 6, 7, 8, 9, 11: 12/3/3/3/4 kartu, satu kalimat per kartu, lipatan tetap terbuka, laporan, simpan-pulihkan, kosong, HP 360 px, 4 bahasa, kontras
 'uji_kontras_label',      // kontras ≥ 4,5:1 dan label isian di 12 tab (cerah/gelap, laptop/HP), sisa teks Indonesia di EN/ZH/JA
 'uji_peta_lahan',         // gambar tutupan lahan 10 m + relief di tab 10, cadangan tanpa internet, unduhan
 'uji_peta_tanah',         // peta jenis tanah: HSG ganda digabung ke kelompok hitungan CN, luas dan CN tetap, 4 bahasa, HP 360 px
 'uji_waspada_das',        // peringatan 3.3 menurut kondisi DAS: rentang v vs hitungan terpisah, batas geometri, pengaruh Qp, isian tidak berubah
 'uji_lokasi_data',        // lokasi pada peringatan data: status v 3.3 mengikuti kalibrasi 7.1, centang Ikut, tombol membuka kartunya, 4 bahasa, HP 360 px
 'uji_daftar_cek',         // Daftar cek analisa: lokasi tiap butir benar, Lihat membuka bagiannya, nilai vs hitungan terpisah, 4 bahasa
 'uji_tema_peta',          // tema dan opacity lapisan peta tab 10: legenda, judul, luas kelas, unduhan, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_satu_kartu',         // HP: satu kartu terbuka per tab, isian dan Qp tetap, judul yang diketuk tidak bergeser; laptop tetap bisa banyak kartu
 'uji_kop_status',         // kop, judul, dan menu tetap di bawah lajur jam HP saat digulir (beranda dan pekerjaan; HP, tablet, laptop); Qp tetap
 'uji_peta_cetak',         // tab 10: bayangan relief vs acuan, legenda dan nama tidak bertumpuk, peta dasar, unduhan, simpan-pulihkan
 'uji_nama_subdas',        // nama sub-DAS dari KML (name, atribut QGIS, tabel ArcGIS) tetap dipakai saat dibagi otomatis; peringatan sebelum diganti; 4 bahasa
 'uji_ganti_nama_subdas',  // SD-n diganti nama sub-DAS impor menurut letaknya: hanya nama berubah, Qp dan isian tetap, Excel, simpan-pulihkan, 4 bahasa
 'uji_impor_terpisah',     // impor sub-DAS, batas DAS, sungai terpisah: tidak saling menimpa, Qp tetap, simpan-pulihkan, berkas gabungan lama, HP 360 px, 4 bahasa
 'uji_template_hujan',     // template Excel GPM/stasiun: sel mengikuti batas DAS, isi → impor = impor biasa, pemeriksaan isi, berkas lama tetap, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_excel_grafik',       // Excel berumus: lembar Datum pertama, tautan daftar isi, grafik asli berisi acuan sel dan tidak menutupi tabel, PMF, tanpa hujan harian
 'uji_excel_hitung',       // penghitung rumus Excel vs SciPy, uji sebelum terbit untuk enam pilihan metode, berkas ditahan bila rumus rusak, 4 bahasa
 'uji_excel_banjir',       // Excel: Gama I, Creager, Green-Ampt, kehilangan hujan, waduk, banjir desain, kalibrasi, Kode VB; isian diubah di Excel = di aplikasi
 'uji_excel_harian',       // Excel: hujan 24, 48, 72 jam semua kala ulang; isian diubah di Excel = di aplikasi, empat pilihan metode
 'uji_excel_rumus',        // AI penjelas rumus Excel: uraian sel, data terkirim tanpa nama, angka asing, Terapkan AI ke Excel, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_narasi',             // narasi AI laporan: angka/rujukan karangan ditolak, data pribadi tidak dikirim, tabel dan Qp tetap, simpan-pulihkan, HP 360 px, 4 bahasa
 'uji_laporan_kala_ulang', // laporan 11.2: tabel kehilangan hujan dan HEC-HMS memakai kala ulang pilihan, juga saat gambar lambat atau sesudah artikel 11.1
 'uji_isi_laporan',        // laporan 11.1 dan 11.2: peta tiap tema, kejadian nyata, sembilan skenario, rujukan bagian, pilihan peta tetap
 'uji_kerapian',           // 12 tab: isi tabel di tengah, angka isian utuh, tinggi tombol sama; laptop dan HP 360 px
 'uji_jaga_isian',         // mengisi angka berurutan: kursor pindah, ketikan tersimpan, kotak tidak bergeser walau kartu digambar ulang; laptop dan HP 360 px
 'uji_angka_lokal',        // kotak angka: koma desimal dan titik ribuan (ID), sebaliknya di EN/ZH/JA; nilai tersimpan dan hitungan tetap
 'uji_versi_capacitor',    // core, android, cli satu versi dan tidak di bawah versi yang menutup CVE-2026-103922
];
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.png':'image/png',
 '.svg':'image/svg+xml','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.bin':'application/octet-stream'};
function server(){return new Promise((ok,no)=>{const s=http.createServer((q,r)=>{
  let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(WWW,path.normalize(p));
  if(!f.startsWith(WWW)){r.writeHead(403);return r.end()}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})});
 s.once('error',e=>e.code==='EADDRINUSE'?ok(null):no(e));s.listen(PORT,'127.0.0.1',()=>ok(s))})}
function jalankan(n){return new Promise(ok=>{const t0=Date.now();const p=spawn(process.execPath,[path.join(__dirname,n+'.js')],{cwd:AKAR,stdio:['ignore','pipe','pipe']});
 let out='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
 p.on('close',kode=>{const baris=out.trim().split('\n').filter(x=>x.trim()&&!/^\[agent-proxy\]|^- |^If |^Use the/.test(x));
  ok({n,kode,detik:Math.round((Date.now()-t0)/1000),ringkas:baris.slice(-1)[0]||'',gagal:baris.filter(x=>/✗/.test(x)),ekor:baris.slice(-15)})})})}
module.exports={PAGAR,server}; // dipakai juga oleh tools/audit/audit.js
// uji terlama di GitHub (detik); lainnya dianggap 60. Tiap uji masuk ke bagian yang saat itu paling ringan, jadi tidak ada bagian yang melewati batas waktu
const LAMA={uji_peta_3d:920,uji_hulu_2d:620,uji_alur_sungai:250,uji_simpanan_peta:190,uji_bendungan_peta:185,uji_excel_hitung:177,uji_narasi:175,uji_template_hujan:137,uji_geometri_bangunan:128,uji_excel_rumus:128};
function bagi(U,n){const B=Array.from({length:n},()=>({t:0,u:[]})),L=u=>LAMA[u]||60;for(const u of[...U].sort((a,b)=>L(b)-L(a))){const b=B.reduce((x,y)=>y.t<x.t?y:x);b.t+=L(u);b.u.push(u)}return B.map(b=>b.u)}
if(require.main===module)(async()=>{fs.mkdirSync((require('./folder').TMP+'/pt'),{recursive:true});
 const bg=/^--bagian=(\d+)\/(\d+)$/.exec(process.argv.find(x=>x.startsWith('--bagian'))||''),pilih=process.argv.slice(2).filter(x=>!x.startsWith('--')).map(x=>x.replace(/\.js$/,''));
 if(process.argv.some(x=>x.startsWith('--')&&!bg)||(bg&&!(+bg[1]>=1&&+bg[1]<=+bg[2]))){console.error('Pilihan tidak dikenal; contoh yang benar: --bagian=1/4');process.exit(1)}
 const semua=pilih.length?pilih:PAGAR,daftar=bg?bagi(semua,+bg[2])[bg[1]-1]:semua;
 const s=await server();console.log(s?`Server www/ di http://127.0.0.1:${PORT}`:`Port ${PORT} sudah dipakai, memakai server yang ada`);
 const hasil=[];for(const n of daftar){process.stdout.write(`▶ ${n} … `);const h=await jalankan(n);hasil.push(h);
  console.log(`${h.kode===0?'LULUS':'GAGAL'} (${h.detik} dtk) ${h.ringkas.trim()}`);
  if(h.kode!==0){(h.gagal.length?h.gagal:h.ekor).slice(0,15).forEach(x=>console.log('    '+x.trim()))}}
 if(s)s.close();const g=hasil.filter(h=>h.kode!==0);
 console.log(`\nPagar uji: ${hasil.length-g.length} dari ${hasil.length} lulus`+(g.length?`; gagal: ${g.map(h=>h.n).join(', ')}`:''));
 process.exit(g.length?1:0)})();
