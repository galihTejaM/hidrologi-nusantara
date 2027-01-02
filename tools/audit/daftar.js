// Isi audit 4 tingkat. Tiap tingkat memuat seluruh isi tingkat di bawahnya.
//   n      nama yang tampil di laporan          p      berkas, relatif terhadap tools/ (+ a = argumen)
//   k      kelompok                             parah  keparahan bila gagal dan butirnya tidak menyebut sendiri
//   perlu  emulator | soffice | axe | hms | worker: dilewati dengan alasan bila alatnya tidak ada
//   buruk  pola keluaran yang berarti gagal, untuk skrip lama yang selalu keluar dengan kode 0
//   ukur   hanya mengukur; ringkas(keluaran) mengambil angkanya
//   sendiri dijalankan tanpa uji lain di sampingnya (pengukuran waktu)
const {PAGAR}=require('../uji/jalankan_uji');
const uji=(k,parah,nama,lain={})=>nama.map(n=>({n,p:`uji/${n}.js`,k,parah,...lain}));
const INTI=['uji_angka_kunci','uji_rumus_lanjut','uji_hitung_acuan'];
const angka=t=>{try{const o=JSON.parse(t.slice(t.indexOf('{')));return`siap ${(o.siap_ms/1000).toFixed(1)} dtk, hitung ulang CN ${o.hitung_ulang_CN_ms.rata} ms, tab terlama ${Math.max(...Object.values(o.tab).map(x=>x.ms))} ms, memori ${o.memori_JS_MB} MB, galat ${o.galat_JS.length}`}catch(_){return''}};

const TINGKAT={
1:{nama:'Cepat',kapan:'setiap PR',isi:[
 ...uji('Angka dan rumus','Kritis',INTI),
 {n:'cek_statis',p:'audit/cek_statis.js',k:'Kode dan keamanan',parah:'Tinggi'},
 {n:'cek_bahasa',p:'audit/cek_bahasa.js',k:'Galat dan bahasa',parah:'Tinggi'},
]},
2:{nama:'Standar',kapan:'sebelum PR digabung',isi:[
 ...uji('Angka dan rumus','Kritis',PAGAR.filter(n=>!INTI.includes(n)&&!['uji_buka_pekerjaan','uji_ketuk_saat_memuat'].includes(n))),
 ...uji('Simpan dan pulihkan','Tinggi',['uji_buka_pekerjaan','uji_pilihan_tersimpan','uji_data_awal']),
 ...uji('Simpan dan pulihkan','Kritis',['uji_ketuk_saat_memuat']),
 {n:'cek_lintas_versi',p:'audit/cek_lintas_versi.js',k:'Simpan dan pulihkan',parah:'Kritis'},
 {n:'cek_layar',p:'audit/cek_layar.js',k:'Tampilan',parah:'Sedang',perlu:'axe'},
 {n:'cek_bahasa --kamus',p:'audit/cek_bahasa.js',a:['--kamus'],k:'Galat dan bahasa',parah:'Sedang',ganti:'cek_bahasa'},
 ...uji('Tampilan','Sedang',['uji_tampilan_bersih','uji_tata_letak','uji_subtab_subdas','uji_hp_sederhana','uji_kursor_grafik','uji_urutan_bahasa','uji_versi_website','uji_dialog_aplikasi','uji_tampilan_timbul','uji_tombol','uji_kotak_beranda','uji_cuaca_png']),
]},
3:{nama:'Mendalam',kapan:'setiap rilis',isi:[
 {n:'cek_das_acak',p:'audit/cek_das_acak.js',k:'Angka dan rumus',parah:'Kritis'},
 {n:'uji_mesin (HEC-HMS 4.14 asli)',p:'hec-hms/uji_mesin.js',k:'Angka dan rumus',parah:'Kritis',perlu:'hms'},
 ...uji('Angka dan rumus','Kritis',['uji_p1','uji_p2','uji_p3','uji_p4','uji_p5','uji_p6','uji_p7','uji_p8','uji_paket_a','uji_r100r2','uji_batas_ekor','uji_cn_otomatis','uji_batas_das']),
 {n:'cek_excel',p:'audit/cek_excel.js',k:'Ekspor dan laporan',parah:'Tinggi',perlu:'soffice'},
 {n:'cek_vb',p:'audit/cek_vb.js',k:'Ekspor dan laporan',parah:'Tinggi',perlu:'soffice'},
 ...uji('Ekspor dan laporan','Tinggi',['uji_pratinjau','uji_sajian','uji_alat_grafik']),
 ...uji('Tampilan','Sedang',['uji_diagram_alur','uji_fitur_setelan','uji_kartu_impor','uji_peta_distribusi','uji_peta_das','uji_globe','uji_u5_u8','uji_saran_tab4','uji_pemandu','uji_ai_melayang','uji_asisten','uji_asisten_hemat']),
 ...uji('Tampilan','Sedang',['uji_batas_subdas_peta'],{buruk:/✗/}),
 {n:'kinerja CPU 4x',p:'ukur/ukur_kinerja_hp.js',a:['4'],k:'Kinerja',parah:'Sedang',ukur:angka,sendiri:1,buruk:/"galat_JS": \[\s*"/},
 {n:'kinerja CPU 6x',p:'ukur/ukur_kinerja_hp.js',a:['6'],k:'Kinerja',parah:'Sedang',ukur:angka,sendiri:1,buruk:/"galat_JS": \[\s*"/},
 ...uji('Akun dan cloud','Tinggi',['uji_alur_inti','uji_server','uji_sinkron_perangkat','uji_berkas_perangkat','uji_dem_perangkat','uji_impor_sinkron','uji_bersama','uji_undangan','uji_google','uji_hapus_akun','uji_profil_wajib','uji_desktop','uji_giuh','uji_pilih'],{perlu:'emulator'}),
]},
4:{nama:'Penuh',kapan:'bulanan, atau sebelum desain penting',isi:[
 {n:'cek_kode --keamanan',p:'audit/cek_kode.js',a:['--keamanan'],k:'Keamanan',parah:'Tinggi'},
 {n:'uji_hujan_server',p:'uji/uji_hujan_server.mjs',k:'Keamanan',parah:'Tinggi'},
 {n:'uji_asisten_server',p:'uji/uji_asisten_server.mjs',k:'Keamanan',parah:'Tinggi',perlu:'worker'},
 {n:'uji_cadangan',p:'uji/uji_cadangan.mjs',k:'Akun dan cloud',parah:'Tinggi',perlu:'emulator'},
 ...uji('Keamanan','Kritis',['uji_aturan_keamanan','uji_aturan_bersama','uji_aturan_ajakan','uji_aturan_pemeliharaan','uji_aturan_pengumuman','uji_keamanan_login'],{perlu:'emulator'}),
 ...uji('Akun dan cloud','Tinggi',['uji_ruang','uji_blokir','uji_izin_pekerjaan','uji_kode_redeem','uji_pemakaian_cloud','uji_sisa_cloud','uji_pemeliharaan','uji_pengumuman','uji_sinkron_beranda','uji_foto_publik'],{perlu:'emulator'}),
 {n:'uji_aksesibilitas',p:'uji/uji_aksesibilitas.js',k:'Tampilan',parah:'Sedang',perlu:'emulator',buruk:/- \[(critical|serious)\]|geser samping YA/},
 // menghapus semua akun dan dokumen emulator, jadi paling akhir
 ...uji('Keamanan','Kritis',['uji_xss_lanjut'],{perlu:'emulator'}),
 {n:'cek_kode',p:'audit/cek_kode.js',k:'Kode dan keamanan',parah:'Rendah'},
 {n:'pekerjaan 17 sub-DAS, 25 tahun data harian',p:'ukur/ukur_buka_pekerjaan.js',a:['4'],k:'Kinerja',parah:'Tinggi',sendiri:1,buruk:/sesudah buka: false|isian beda: [1-9]/,ukur:t=>(t.match(/buka total [\d.]+ dtk/)||[''])[0]},
]}};

// Tidak bisa diperiksa dari repositori: ditulis di laporan tingkat 4 sebagai daftar periksa untuk pemilik.
const MANUAL=['Firebase Console > App Check: persentase Verified, dan status sesuai catatan proyek',
 'Firebase Console > Firestore > Rules: isinya sama dengan firestore.rules di repositori (deploy otomatis sering gagal izin)',
 'Pasang APK terbaru di HP Android sungguhan: buka, masuk, sidik jari, simpan, ekspor',
 'Buka website di Chrome HP dan laptop dengan akun yang sama: isian dan Qp sama'];
module.exports={TINGKAT,MANUAL};
