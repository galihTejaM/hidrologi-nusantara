// ===== Buku panduan mengisi kartu 8.1 Geometri bangunan: popup berhalaman kertas yang digulir, contoh isian siap pakai, dan unduh PDF =====
// Isi buku ada di BAB; gambarnya dibuat dari angka contoh dengan penggambar kartu 8.1 (geometri-gambar.js, geometri-3d.js), jadi selalu sama dengan hasil di aplikasi.
// Terjemahan: tools/i18n/analisa_93_panduan_geometri.tsv. Tidak mengubah hitungan; isian hanya berganti bila pengguna menekan "Gunakan contoh ini".
(function(){'use strict';
const HG=window.HidroGeometri,GB=window.HidroGambarBangunan,G3=window.HidroGeometri3D,box=document.getElementById('gbbox');if(!box||!HG.susunan)return;
const tr=t=>plTr(t),F=(v,d)=>f(v,d);

// ---------- contoh: angka rekaan untuk belajar, turunan contoh kartu 8.1 ----------
const U0=HG.CONTOH.urugan,B0=HG.CONTOH.beton,tanpa=(o,k)=>{const q={...o};k.split(' ').forEach(x=>delete q[x]);return q};
const SPILL='pelimpah sisiPelimpah mercu lebar cd',PINTU='pintu letakPintu sisiPintu jumlahPintu lebarPintu bukaan ambang engsel jariPintu rumusPintu';
const CONTOH={
 as:{...U0,as:'lengkung',cembung:'hulu',ukur:'f',nilaiLengkung:40},
 spillway:{...tanpa(U0,PINTU),pintu:'tidak',pelimpah:'as',sisiPelimpah:'kanan'},
 sorong:{...tanpa(U0,SPILL),pelimpah:'tidak',air:94,jumlahPintu:3,rumahPintu:'ada'},
 radial:{...tanpa(B0,SPILL),pelimpah:'tidak',air:92,sisiPintu:'tengah',ambang:84,jumlahPintu:3,lebarPintu:10,bukaan:8,engsel:92,jariPintu:11,rumahPintu:'ada'},
 bersama:B0,
 samping:U0,
 // empat pintu radial, spillway samping serong, lantai hulu terbagi: bentuk yang lazim di lapangan
 empat:{...tanpa(U0,'pintu'),panjang:500,lembah:150,jumlahPintu:4,lebarPintu:8,bukaan:6,ambang:84,lebar:80,pintu:'radial',engsel:88.5,jariPintu:7.5,rumusPintu:'radial',rumahPintu:'pilar',serongLengan:20},
 busur:{...B0,jenis:'busur',bt:6,tb:20,ukur:'t',nilaiLengkung:100,pintu:'tidak',lebar:40},
 sabo:{...HG.CONTOH.sabo,subTinggi:4,subJarak:18},
 pisahpintu:{...tanpa(U0,SPILL),pelimpah:'tidak',air:94,letakPintu:'pisah',sisiPintu:'kanan',jarakPintu:30,serongPintu:10,rumahPintu:'ada'},
 rembesan:{...U0,runtuh:'tengah',airRuntuh:94,sisiRekahan:'tengah',lubang:75,dasarRekahan:55,tebing:1},
 terpisah:{...U0,pelimpah:'pisah',sisiPelimpah:'kiri',jarakPelimpah:30,serongPelimpah:15,lebar:40,pintu:'tidak'},
 kiri:{...U0,pelimpah:'as',sisiPelimpah:'kiri',jarakPelimpah:20,lebar:40,sisiPintu:'kiri'},
 checkdam:HG.CONTOH.checkdam,
 runtuh:{...U0,runtuh:'limpas',airRuntuh:100,sisiRekahan:'tengah'}};
delete CONTOH.terpisah.letakPintu;

// ---------- arti tiap isian (nama isian diambil dari kartu 8.1) ----------
const ARTI={jenis:'Menentukan bentuk potongan melintang dan taksiran ukurannya.',dasar:'Elevasi tanah terendah di bawah tubuh bangunan.',puncak:'Elevasi jalan atau sisi atas tubuh bangunan.',bt:'Lebar puncak dari sisi hulu ke sisi hilir.',mh:'Jarak mendatar tiap 1 m tegak di sisi waduk. Lereng 1:3 diisi 3.',ml:'Jarak mendatar tiap 1 m tegak di sisi sungai.',
 as:'Garis puncak bendungan dilihat dari atas.',cembung:'Arah tonjolan as yang melengkung; umumnya ke hulu.',nilaiLengkung:'Isi salah satu: tinggi lengkung f, jari-jari R, atau sudut pusat. Ukuran lainnya dihitung sendiri.',panjang:'Jarak lurus dari sandaran kiri ke sandaran kanan. Tidak perlu diisi bila koordinat kedua sandaran terisi.',lembah:'Lebar bagian datar di dasar lembah, tepat di bawah as.',laK:'Lintang ujung kiri as. Lintang selatan bernilai negatif.',loK:'Bujur ujung kiri as.',laR:'Lintang ujung kanan as.',loR:'Bujur ujung kanan as.',
 tb:'Tebal tubuh di dasar. Bersama lebar atas, ukuran ini membentuk potongan bendungan busur.',subTinggi:'Tinggi bangunan kecil di hilir yang meredam jatuhan air. Kosongkan bila tidak ada.',subJarak:'Jarak mendatar dari kaki hilir bangunan utama ke sub-dam.',ukur:'Pilih ukuran yang tertulis di gambar desain: f, R, atau sudut.',jariDasar:'Jari-jari lengkung di dasar. Bila kosong, sama dengan jari-jari di puncak.',pjHulu:'Pengganti lereng hulu: jarak mendatar dari tepi puncak ke kaki hulu.',pjHilir:'Pengganti lereng hilir: jarak mendatar dari tepi puncak ke kaki hilir.',
 olak:'Elevasi lantai kolam peredam energi, umumnya sedikit di bawah dasar sungai.',arah:'Pilih Kembali ke sungai, atau Ke saluran lain bila airnya dialirkan ke irigasi.',serongLengan:'0 berarti tegak lurus as. Makin besar sudutnya, makin lebar lantai di depan spillway samping. Paling besar 30.',
 jarakPintu:'Dari ujung puncak di sisi yang dipilih sampai tepi pintu.',serongPintu:'Sudut belok saluran pintu ke arah sungai; 0 berarti tegak lurus as.',cdPintu:'Koefisien rumus sluice gate. Pintu radial dengan ukuran lengkap menghitung koefisiennya sendiri.',rumusPintu:'Rumus pintu radial memakai engsel dan jari-jari daun. Rumus sluice gate dipakai bila kedua ukuran itu belum ada.',
 tinggiRekahan:'Tinggi rekahan akhir. Bila kosong, sama dengan tinggi air di atas dasar rekahan.',dasarRekahan:'Elevasi terendah rekahan. Bila kosong, digunakan elevasi dasar.',tebing:'Kemiringan sisi rekahan: jarak mendatar tiap 1 m tegak.',lubang:'Tempat rembesan mulai terbentuk. Hanya untuk cara runtuh rembesan.',
 kurva:'Pasangan elevasi dan volume tampungan, satu baris tiap elevasi, dari dasar sampai puncak.',air:'Muka air waduk saat hitungan dimulai. Bila kosong, digunakan elevasi mercu.',volume:'Hanya bila lengkung kapasitas tidak ada.',
 pelimpah:'Di tubuh bendungan, di lengan samping, atau terpisah dari tubuh.',sisiPelimpah:'Kiri, tengah, atau kanan, dilihat menghadap hilir.',jarakPelimpah:'Dari ujung puncak di sisi yang dipilih sampai tepi spillway.',serongPelimpah:'Sudut belok peluncur ke arah sungai; 0 berarti tegak lurus as.',mercu:'Elevasi ambang spillway. Air mulai melimpas di atas elevasi ini.',lebar:'Panjang ambang yang dilewati air.',cd:'Koefisien rumus debit ambang Q = C × lebar × H^1,5.',salLebar:'Lebar saluran di belakang mercu yang menampung air limpasan.',salDasar:'Harus lebih rendah dari mercu supaya air dapat jatuh ke saluran.',peluncur:'Panjang saluran curam dari mercu sampai kolam olak, diukur mendatar.',kolam:'Panjang kolam peredam energi di kaki peluncur.',
 pintu:'Pintu sorong bergerak naik lurus; pintu radial berputar pada engsel.',letakPintu:'Di tubuh bendungan, di lengan samping, atau terpisah dari tubuh.',sisiPintu:'Kiri, tengah, atau kanan, dilihat menghadap hilir.',jumlahPintu:'Banyaknya pintu yang dibuka bersamaan dengan ukuran sama.',lebarPintu:'Lebar bersih satu pintu, tanpa pilar.',bukaan:'Tinggi celah yang dibuka, bukan tinggi daun pintu. Bukaan 10 cm diisi 0,1.',ambang:'Elevasi lantai di bawah pintu.',engsel:'Elevasi titik putar daun pintu radial.',jariPintu:'Jarak dari engsel ke pelat daun pintu.',rumahPintu:'Satu rumah di atas semua pintu, rumah kecil di tiap pilar, atau tidak ada. Hanya untuk gambar.',
 runtuh:'Air melimpas puncak, atau rembesan di bagian atas, tengah, atau bawah tubuh.',sisiRekahan:'Tempat rekahan mulai terbentuk.',airRuntuh:'Elevasi air waduk ketika bendungan mulai runtuh.',lebarRekahan:'Kosongkan untuk urugan, karena dihitung dengan rumus. Wajib diisi untuk beton.',waktuRekahan:'Lama rekahan melebar sampai selesai. Wajib diisi untuk beton.'};
// isian yang wajib di tiap bab
const WAJIB=new Set('jenis dasar puncak kurva mercu lebar pelimpah pintu lebarPintu bukaan ambang nilaiLengkung engsel jariPintu runtuh'.split(' '));

// ---------- isi buku: [jenis blok, isi] ----------
const BAB=[
 {j:'Mulai dari sini',b:[['p','Buku ini menunjukkan isian yang diperlukan untuk tiap susunan bangunan, lengkap dengan gambar dan angka contohnya.'],
  ['l',['Pilih jenis bangunan, lalu isi elevasi dasar dan elevasi puncak. Gambarnya langsung muncul.','Buka bagian Spillway dan Pintu air. Bila bangunan itu tidak ada, pilih Tidak ada.','Lengkapi isian yang ditandai Wajib pada daftar di bawah gambar.','Ketuk ukuran yang masih taksiran bila data sebenarnya sudah tersedia.']],
  ['c','Kiri dan kanan selalu dilihat menghadap hilir, yaitu searah aliran sungai. Semua ukuran dalam meter, dan semua elevasi menggunakan acuan yang sama.'],['isi']]},
 {j:'Membaca gambar',b:[['p','Gambar dibuat dari isian Anda dan berubah setiap kali angkanya diganti.'],['t',[['Tampak 3D','Bentuk keseluruhan. Geser untuk memutar, cubit untuk memperbesar.'],['Tampak atas','Letak spillway, pintu, dan saluran terhadap as bendungan.'],['Potongan melintang','Lereng, lebar atas, dan lebar bawah tubuh.'],['Potongan sepanjang as','Lembah, jalan puncak, mercu, dan pintu dilihat dari hulu ke hilir.'],['Potongan pintu','Daun pintu, pilar, dan alat pengangkatnya dilihat dari samping.']]],['l',['Tanda * berarti taksiran aplikasi, bukan data desain.','Ketuk Geser titik untuk mengubah ukuran langsung pada gambar.','Ketuk Layar penuh supaya tulisan kecil terbaca jelas.','Unduh PNG untuk laporan, atau DXF untuk dibuka di program gambar teknik.']]]},
 {j:'Jenis bangunan',b:[['p','Pilih jenis yang sesuai dengan bahan tubuhnya.'],['t',[['Bendungan urugan','Tubuh dari tanah atau batu dengan lereng landai. Tipenya homogen, berinti kedap air, atau berlapis muka beton.'],['Bendungan beton','Tubuh ramping dengan muka hulu hampir tegak. Tipenya gaya berat, busur, atau berpenopang.'],['Check dam','Bangunan rendah penahan sedimen di alur sungai kecil. Air melimpas di atas tubuhnya.'],['Sabodam','Penahan aliran debris di sungai gunung berapi atau daerah longsor.']]],
  ['s',['Tubuh rendah di bawah 15 m sering tertukar antara check dam dan bendungan. Pilih check dam bila fungsinya menahan sedimen.']]]},
 {j:'Ukuran tubuh',b:[['g','samping','melintang'],['i','samping','jenis dasar puncak bt mh ml'],['i','','pjHulu pjHilir'],['c','Lebar atas dan lereng boleh dikosongkan. Aplikasi menaksirnya dan memberi tanda *. Taksiran hanya untuk gambar.'],
  ['s',['Lereng diisi dalam persen atau derajat. Isian yang benar adalah angka mendatar per 1 tegak.','Elevasi puncak diisi tinggi bendungan. Yang diisi adalah elevasi, bukan tinggi.']]]},
 {j:'Letak as dan sandaran',b:[['g','as','atas'],['i','as','as cembung ukur nilaiLengkung panjang lembah'],['i','','laK loK laR loR'],
  ['s',['Koordinat kiri dan kanan tertukar. Berdirilah di puncak, menghadap hilir; sandaran kiri ada di tangan kiri.','Lintang dan bujur tertukar. Di Indonesia, bujur bernilai 95 sampai 141.']]]},
 {j:'Tampungan dan muka air',b:[['p','Lengkung kapasitas diperlukan untuk penelusuran waduk dan volume saat runtuh.'],['i','samping','kurva air volume'],['k','samping'],
  ['s',['Satuan volume keliru. Kolom kedua dalam juta m³, jadi 5.200.000 m³ ditulis 5,2.','Elevasi tidak berurutan. Susun dari yang terendah.']]]},
 {j:'Hanya spillway',b:[['p','Untuk bendungan yang airnya keluar lewat ambang tanpa pintu. Pada bagian Pintu air, pilih Tidak ada.'],['g','spillway'],['i','spillway','pelimpah sisiPelimpah mercu lebar cd peluncur kolam olak arah'],['u','spillway'],
  ['s',['Elevasi mercu sama dengan atau di atas puncak. Mercu harus lebih rendah dari puncak supaya ada tinggi jagaan.']]]},
 {j:'Bagian-bagian pintu',b:[['p','Kedua gambar ini menunjukkan pintu sorong dan pintu radial dari samping. Air mengalir dari kiri ke kanan.'],['g','sorong','pintu'],['g','radial','pintu'],['t',[['Daun pintu','Pelat yang menahan air. Daun sorong tegak, daun radial melengkung.'],['Lengan dan engsel','Lengan meneruskan tekanan air ke engsel di pilar. Hanya pada pintu radial.'],['Alur pintu','Celah tegak di pilar tempat daun sorong bergerak naik turun.'],['Pilar','Dinding di antara pintu. Ujung hulunya bulat supaya air masuk dengan halus.'],['Lantai hulu','Lantai beton di depan pintu, digambar 1 m di bawah ambang. Tanah di atasnya dikupas supaya air dapat masuk.'],['Dinding penahan','Dinding di atas bukaan. Digambar bila muka air lebih tinggi dari daun pintu.'],['Tromol dan tali angkat','Dua tali baja mengangkat tiap daun. Motor dan tromolnya berada di lantai angkat.'],['Rumah pengangkat','Pelindung alat pengangkat dari hujan dan panas.'],['Jalan puncak','Jalan di atas tubuh. Di atas spillway dan pintu, jalan ini menjadi jembatan.']]],['c','Ukuran pilar, tromol, dan rumah pengangkat ditaksir dari ukuran pintu. Ketiganya tidak mengubah debit.']]},
 {j:'Hanya pintu sorong',b:[['p','Untuk bendungan yang airnya diatur dengan pintu yang diangkat lurus. Pada bagian Spillway, pilih Tidak ada, lalu isi muka air awal.'],['g','sorong'],['i','sorong','pintu sisiPintu jumlahPintu lebarPintu bukaan ambang cdPintu air rumahPintu'],['u','sorong'],
  ['s',['Bukaan diisi tinggi daun pintu. Yang diisi adalah tinggi celah yang dilewati air.','Lebar pintu diisi lebar seluruh pintu. Isi lebar satu pintu, lalu tulis jumlahnya.']]]},
 {j:'Hanya pintu radial',b:[['p','Pintu radial memerlukan dua ukuran tambahan: elevasi engsel dan jari-jari daun. Selama keduanya kosong, debit dihitung dengan rumus sluice gate (pintu sorong).'],['g','radial'],['i','radial','pintu sisiPintu jumlahPintu lebarPintu bukaan ambang engsel jariPintu rumusPintu rumahPintu'],['u','radial'],
  ['s',['Engsel lebih rendah dari ambang. Engsel harus berada di atas ambang pintu.','Jari-jari daun terlalu pendek. Nilainya harus lebih besar dari beda tinggi engsel dan ambang.']]]},
 {j:'Spillway dan pintu bersama',b:[['p','Spillway membuang banjir besar, sedangkan pintu mengatur aliran sehari-hari. Keduanya dapat berada di sisi yang berbeda.'],['g','bersama'],['i','bersama','pelimpah sisiPelimpah mercu lebar pintu letakPintu sisiPintu ambang bukaan'],['u','bersama'],
  ['s',['Ambang pintu lebih tinggi dari mercu. Umumnya ambang pintu lebih rendah supaya waduk dapat dikosongkan.','Jumlah lebar spillway dan pintu melebihi panjang puncak.']]]},
 {j:'Spillway di lengan samping',b:[['p','Spillway membelok 90° ke hulu, sedangkan pintu tetap di tubuh bendungan. Air limpasan masuk ke saluran samping, lalu bergabung dengan air pintu ke sungai.'],['g','samping'],['i','samping','pelimpah sisiPelimpah mercu lebar salLebar salDasar serongLengan'],['u','samping'],
  ['s',['Dasar saluran samping lebih tinggi dari mercu. Air tidak dapat masuk ke saluran.']]]},
 {j:'Empat pintu dan spillway samping',b:[['p','Susunan yang lazim di bendungan urugan besar: empat pintu radial di tubuh, dan spillway samping yang serong di sebelahnya.'],['g','empat'],['i','empat','jumlahPintu lebarPintu bukaan ambang engsel jariPintu rumahPintu mercu lebar serongLengan'],['u','empat'],
  ['l',['Lantai hulu terbagi dua: lantai depan pintu, dan lantai depan spillway yang lebih tinggi.','Dinding miring rendah memisahkan kedua lantai itu.','Lereng bukit yang digali diberi trap beton setinggi 3 sampai 5 m.']],['c','Angkanya rekaan. Ganti dengan ukuran dari gambar desain bendungan Anda.']]},
 {j:'Dekat sandaran kiri',b:[['p','Spillway dan pintu tidak harus di kanan. Pilih sisinya, lalu isi jaraknya dari sandaran di sisi itu.'],['g','kiri'],['i','kiri','sisiPelimpah jarakPelimpah lebar sisiPintu'],['u','kiri'],
  ['c','Bila spillway dan pintu berada di sisi yang sama, keduanya digambar berdampingan dan jarak pintu mengikuti spillway.']]},
 {j:'Terpisah dari tubuh bendungan',b:[['p','Untuk spillway yang digali di bukit, di luar tubuh bendungan. Cara mengisi pintu yang terpisah sama.'],['g','terpisah'],['i','terpisah','pelimpah sisiPelimpah jarakPelimpah serongPelimpah mercu lebar'],['u','terpisah'],
  ['c','Jarak dan serong hanya mengubah gambar. Debitnya tetap dihitung dari mercu, lebar, dan koefisien.']]},
 {j:'Pintu terpisah dari tubuh',b:[['p','Untuk pintu yang dibangun di bukit, di luar sandaran. Bila spillway juga terpisah di sisi yang sama, jaraknya mengikuti spillway.'],['g','pisahpintu'],['i','pisahpintu','letakPintu sisiPintu jarakPintu serongPintu jumlahPintu lebarPintu ambang'],['u','pisahpintu']]},
 {j:'Bendungan busur',b:[['p','Tubuhnya tipis dan melengkung ke hulu, bertumpu pada tebing batu di kedua sisi.'],['g','busur'],['i','busur','jenis dasar puncak bt tb ukur nilaiLengkung jariDasar'],['u','busur'],['s',['Tebal dasar lebih kecil dari lebar atas. Bendungan busur menebal ke bawah.']]]},
 {j:'Check dam dan sabodam',b:[['p','Air melimpas di atas tubuh, jadi peluapnya diisi sebagai spillway di tubuh, biasanya di tengah.'],['g','checkdam'],['i','checkdam','dasar puncak bt panjang mercu lebar'],['u','checkdam'],['p','Sabodam sering dilengkapi sub-dam di hilir untuk meredam jatuhan air.'],['g','sabo','melintang'],['i','sabo','jenis mercu lebar subTinggi subJarak'],['u','sabo'],
  ['s',['Peluap selebar seluruh tubuh. Sisakan sayap di kiri dan kanan supaya air tidak menggerus tebing.']]]},
 {j:'Keruntuhan',b:[['p','Diisi bila ingin menghitung banjir akibat bendungan runtuh. Bila tidak, pilih Tidak runtuh.'],['g','runtuh','sepanjang'],['i','runtuh','runtuh sisiRekahan airRuntuh lebarRekahan waktuRekahan'],['u','runtuh'],['p','Untuk keruntuhan akibat rembesan, isi juga elevasi awal rembesannya.'],['g','rembesan','melintang'],['i','rembesan','runtuh lubang tinggiRekahan dasarRekahan tebing'],['u','rembesan'],
  ['c','Hasilnya terlihat di kartu keruntuhan dan di 2D genangan banjir. Pilih Lihat bendungan di peta 3D untuk melihat rekahannya membesar.']]},
 {j:'Mengisi dari Excel',b:[['p','Semua isian dapat ditulis di Excel, lalu dimasukkan sekaligus.'],['l',['Ketuk Unduh template Excel di kartu Geometri bangunan.','Isi kolom Nilai. Baris yang tidak diperlukan dibiarkan kosong.','Unggah berkasnya di kartu 1.1 Impor data, bagian Data tambahan.','Periksa gambarnya di kartu Geometri bangunan.']],
  ['s',['Nama baris atau susunan kolom diubah. Cukup isi nilainya saja.']]]},
 {j:'Periksa sebelum menghitung',b:[['l',['Daftar di bawah gambar bertuliskan Isian wajib lengkap.','Letak spillway dan pintu pada gambar sesuai dengan peta atau gambar desain.','Elevasi berurutan: dasar, ambang pintu, mercu, lalu puncak.','Lengkung kapasitas mencapai elevasi puncak.','Tidak ada lagi keterangan Angka contoh.']],
  ['c','Data yang belum ada jangan dikarang. Biarkan kosong; aplikasi menandainya [data perlu dilengkapi].']]}];

// ---------- gambar ----------
const susun=o=>{const G={arah:'sungai',cembung:'hulu',as:'lurus',sisiRekahan:'tengah',E:[],S:[],...o};o.kurva.split('\n').forEach(l=>{const[e,s]=l.split('\t').map(Number);G.E.push(e);G.S.push(s)});return G};
const simpan3={};// tampak 3D per contoh dan lebar: sekali digambar, lalu dipakai ulang
function tiga(k,W){const id=k+W;if(id in simpan3)return simpan3[id];const d=document.createElement('div');d.className='gb3';d.style.cssText=`position:fixed;left:-9999px;top:0;width:${W}px;height:${Math.round(W*(W<440?.95:.68))}px`;document.body.append(d);let u=null,p=null;
 try{const G=susun(CONTOH[k]);p=G3&&G3.panggung(d,{nama:'',T:tr,awal:[G.pelimpah==='pisah'||G.sisiPelimpah==='kiri'?2.75:3.45,.62,.8]});if(p){p.isi(G3.susun(G,HG.ukuran(G)));const c=p.foto();u={src:c.toDataURL('image/jpeg',.86),w:c.width,h:c.height}}}catch(e){console.error(e)}
 if(p)p.lepas();d.remove();return simpan3[id]=u}
function datar(k,v,W,o={}){const G=susun(CONTOH[k]),V=GB.buat(G,HG.ukuran(G),F,tr).find(x=>x.id===v);return V?{judul:V.judul,s:GB.svg(V,{W,tinggi:Math.round(W*(v==='sepanjang'?.6:.8)),huruf:o.huruf||11,awal:'pg'+k+v,judul:tr(V.judul),nama:x=>x,...o}).s}:null}

// ---------- isi satu halaman ----------
const NM={kurva:'Lengkung kapasitas'},PILIHAN={};let BARIS=null;
const nama=k=>{if(!BARIS){BARIS={};HG.susunan().forEach(g=>g.baris.forEach(b=>BARIS[b.k]=b))}const b=BARIS[k];if(b&&b.pilihan)PILIHAN[k]=Object.fromEntries(b.pilihan);return NM[k]||(b?b.nama:k)};
const nilai=(c,k)=>{const o=CONTOH[c];if(!o)return'';const v=o[k];nama(k);if(v===undefined){const U=HG.ukuran(susun(o)),t={air:U.air,panjang:U.L,salLebar:U.P&&U.P.ws,salDasar:U.P&&U.P.es,peluncur:U.P&&U.P.peluncur,kolam:U.P&&U.P.kolam}[k];return typeof t==='number'?'± '+F(t,t%1?1:0):''}return k==='kurva'?'':PILIHAN[k]?tr(PILIHAN[k][v]||v):F(+v,+v%1?(''+v).split('.')[1].length:0)};
const IK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 4.7V18.3C7 18 10 18.6 12 20C14 18.6 17 18 20.5 18.3V4.7C17 4.5 14 5 12 6.5ZM12 6.5V20M6.5 8.6Q8.1 8.6 9.5 9.2M6.5 12Q8.1 12 9.5 12.6M17.5 8.6Q15.9 8.6 14.5 9.2M17.5 12Q15.9 12 14.5 12.6"/></svg>';
function blok([t,a,b],i){
 if(t==='p')return`<p>${a}</p>`;if(t==='l')return`<ol>${a.map(x=>`<li>${x}</li>`).join('')}</ol>`;if(t==='c')return`<p class="pgc">${a}</p>`;
 if(t==='s')return`<div class="pgs"><b>Kesalahan yang sering terjadi</b><ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
 if(t==='t')return`<dl>${a.map(([n,x])=>`<div><dt><span>${n}</span></dt><dd>${x}</dd></div>`).join('')}</dl>`;
 if(t==='i')return`<dl>${b.split(' ').map(k=>{const v=nilai(a,k);return`<div><dt><span>${nama(k)}</span>${WAJIB.has(k)?' <i>Wajib</i>':''}${v?`<b class="notr" title="${tr('Angka contoh')}">${esc(v)}</b>`:''}</dt><dd>${ARTI[k]}</dd></div>`}).join('')}</dl>`;
 if(t==='k')return`<table class="notr"><thead><tr><th>${tr('Elevasi (m)')}</th><th>${tr('Tampungan (juta m³)')}</th></tr></thead><tbody>${CONTOH[a].kurva.split('\n').map(l=>`<tr>${l.split('\t').map(v=>`<td>${F(+v,2)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 if(t==='u')return`<p><button type="button" class="btn pri" data-pgu="${a}">Gunakan contoh ini</button></p>`;
 if(t==='g')return`<div class="pgg notr" data-pgg="${a}" data-v="${b||''}"></div>`;
 if(t==='isi')return`<div class="pgd" role="navigation" aria-label="Daftar isi"><b>Daftar isi</b><ol>${BAB.map((x,n)=>n?`<li><button type="button" data-pgh="${n}"><span>${x.j}</span></button></li>`:'').join('')}</ol></div>`;return''}
const halaman=(x,n)=>`<section class="pgk" data-pgn="${n}" tabindex="-1" aria-label="${x.j}"><h3><span>${x.j}</span></h3>${x.b.map(blok).join('')}<footer class="notr">${n+1}</footer></section>`;
// gambar baru dibuat saat halamannya hampir terlihat, satu per satu, supaya popup langsung terbuka di HP
function isiGambar(e){if(e.firstChild)return;const k=e.dataset.pgg,v=e.dataset.v,W=Math.max(260,Math.round(e.clientWidth)),q=datar(k,v||'atas',W),fig=(h,t)=>`<figure>${h}<figcaption>${esc(tr(t))}</figcaption></figure>`;let h=q?fig(q.s,q.judul):'';
 if(!v){const t=tiga(k,Math.min(W,640));if(t)h=fig(`<img src="${t.src}" width="${t.w}" height="${t.h}" alt="${esc(tr('Tampak 3D'))}">`,'Tampak 3D')+h}e.innerHTML=h;e.style.minHeight=''}

// ---------- popup ----------
const st=document.createElement('style');st.textContent=`#pgbuka{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:4px 0 0}
#pgdlg{border:0;padding:0;scrollbar-gutter:auto;margin:auto;width:min(760px,calc(100vw - 16px));height:min(94dvh,1000px);max-width:none;max-height:none;border-radius:16px;background:var(--bg);color:var(--tx);overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35)}#pgdlg[open]{display:flex;flex-direction:column}#pgdlg::backdrop{background:rgba(8,14,22,.55)}
.pgh,.pgf{display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--sf);flex:0 0 auto}.pgh{border-bottom:1px solid var(--bd)}.pgf{border-top:1px solid var(--bd);justify-content:space-between}.pgh h2{flex:1;min-width:0;margin:0;font-size:17px;line-height:1.3;display:flex;align-items:center;gap:8px}.pgh h2 svg{flex:0 0 auto;color:var(--c1)}#pgdlg .btn{min-height:44px;min-width:44px;margin:0}.pgf output{font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.pgb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 10px 24px;outline-offset:-3px}.pgk{position:relative;max-width:640px;margin:0 auto 18px;padding:26px 20px 46px;background:var(--sf);border:1px solid var(--bd);border-radius:3px;box-shadow:0 1px 2px rgba(15,23,42,.10),0 8px 22px rgba(15,23,42,.12);outline:none;font-size:15px;line-height:1.6}.pgk h3{margin:0 0 12px;padding:0 0 8px;font-size:20px;line-height:1.3;border-bottom:2px solid var(--c1)}.pgk p{margin:0 0 12px}.pgk ol,.pgk ul{margin:0 0 12px;padding-left:22px}.pgk li{margin:0 0 6px}.pgk footer{position:absolute;left:0;right:0;bottom:14px;text-align:center;font-size:13px;color:var(--mu)}
.pgk dl{margin:0 0 14px;border-top:1px solid var(--bd)}.pgk dl>div{padding:8px 0;border-bottom:1px solid var(--bd)}.pgk dt{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-weight:600}.pgk dt b{margin-left:auto;color:var(--c1);font-variant-numeric:tabular-nums}.pgk dt i{font-style:normal;font-size:12px;font-weight:700;border:1.5px solid var(--c1);border-radius:999px;padding:0 8px}.pgk dd{margin:2px 0 0;font-size:14px}.pgc{border-left:4px solid var(--c1);padding:4px 0 4px 12px}.pgs{border-left:4px solid var(--c2);padding:4px 0 1px 12px;margin:0 0 12px}.pgs ul{margin:4px 0 6px;padding-left:18px}
.pgg{min-height:60vw}.pgg figure{margin:0 0 14px;border:1px solid var(--bd);border-radius:8px;overflow:hidden;background:#f4f8fc}.pgg img,.pgg svg{display:block;width:100%;height:auto}.pgg figcaption{padding:6px 10px;font-size:13px;text-align:center;background:var(--sf);color:var(--tx);border-top:1px solid var(--bd)}.pgk table{width:100%;border-collapse:collapse;margin:0 0 14px;font-variant-numeric:tabular-nums}.pgk th,.pgk td{padding:6px 8px;border-bottom:1px solid var(--bd);text-align:right}
.pgd ol{list-style:none;padding:0;margin:6px 0 0;counter-reset:d 1}.pgd li{margin:0;counter-increment:d;border-bottom:1px solid var(--bd)}.pgd button{display:flex;justify-content:space-between;gap:12px;align-items:center;width:100%;min-height:44px;padding:6px 2px;border:0;background:none;color:var(--tx);font:inherit;text-align:left;cursor:pointer}.pgd li button::after{content:counter(d);color:var(--mu)}#pgmaju:empty{display:none}#pgmaju{padding:0 14px;background:var(--sf)}
@media (min-width:600px){.pgk{padding:38px 44px 54px}.pgg{min-height:380px}}@media (max-height:480px){#pgdlg{height:calc(100dvh - 8px)}.pgh,.pgf{padding:3px 8px}}`;document.head.appendChild(st);

let d=null,kini=0,sibuk=false,lihat=null;
function buat(){d=document.createElement('dialog');d.id='pgdlg';d.setAttribute('aria-labelledby','pgjudul');
 d.innerHTML=`<div class="pgh"><h2 id="pgjudul">${IK}<span>Panduan geometri</span></h2><button type="button" class="btn" data-pga="pdf">Unduh PDF</button><button type="button" class="btn" data-pga="tutup" aria-label="Tutup panduan">✕</button></div><div id="pgmaju"></div><div class="pgb" tabindex="0" role="region" aria-label="Halaman panduan">${BAB.map(halaman).join('')}</div><div class="pgf"><button type="button" class="btn" data-pga="mundur" aria-label="Halaman sebelumnya">‹</button><output class="notr"></output><button type="button" class="btn" data-pga="maju" aria-label="Halaman berikutnya">›</button></div>`;
 document.body.append(d);const w=d.querySelector('.pgb'),K=[...w.querySelectorAll('.pgk')];
 const nomor=()=>{const y=w.scrollTop+w.clientHeight*.35;let n=0;K.forEach((k,i)=>{if(k.offsetTop-w.offsetTop<=y)n=i});if(w.scrollTop+w.clientHeight>=w.scrollHeight-4)n=K.length-1;kini=n;d.querySelector('output').textContent=`${n+1} / ${K.length}`;d.querySelector('[data-pga=mundur]').disabled=!n;d.querySelector('[data-pga=maju]').disabled=n===K.length-1};
 let r=0;w.addEventListener('scroll',()=>{if(!r)r=requestAnimationFrame(()=>{r=0;nomor()})},{passive:true});d.__nomor=nomor;
 const antre=[];let jalan=false;const kerja=()=>{const e=antre.shift();if(!e||!d.open){jalan=false;return}isiGambar(e);setTimeout(kerja,30)};
 lihat=new IntersectionObserver(L=>{L.forEach(x=>{if(x.isIntersecting){lihat.unobserve(x.target);antre.push(x.target)}});if(!jalan&&antre.length){jalan=true;setTimeout(kerja,0)}},{root:w,rootMargin:'60% 0px'});
 d.addEventListener('click',e=>{if(e.target===d)return d.close();const b=e.target.closest('button');if(!b)return;const a=b.dataset;
  if(a.pgh)ke(+a.pgh);else if(a.pgu)gunakan(a.pgu);else if(a.pga==='tutup')d.close();else if(a.pga==='mundur')ke(kini-1);else if(a.pga==='maju')ke(kini+1);else if(a.pga==='pdf')pdf()});
 d.addEventListener('close',()=>{lihat.disconnect();if(history.state&&history.state.pg)history.back();const b=document.getElementById('pgbuka');if(b)b.focus({preventScroll:true})});
 addEventListener('popstate',()=>{if(d.open)d.close()})}
function ke(n){const w=d.querySelector('.pgb'),k=w.querySelector(`[data-pgn="${Math.max(0,Math.min(BAB.length-1,n))}"]`);w.scrollTop=k.offsetTop-w.offsetTop-10;k.focus({preventScroll:true});d.__nomor()}
function buka(n){if(!d)buat();if(d.open)return;d.showModal();try{history.pushState({...history.state,pg:1},'')}catch(_){}d.querySelectorAll('.pgg').forEach(e=>{if(!e.firstChild)lihat.observe(e)});if(typeof n==='number')ke(n);d.__nomor()}
async function gunakan(k){if(HG.terisi()&&!await HidroDialog.tanya(tr('Ganti semua isian geometri dengan angka contoh?'),{ok:tr('Ganti')}))return;const {kurva,...o}=CONTOH[k];HG.terapkan(Object.fromEntries(Object.entries(o).map(([a,b])=>[a,String(b)])),kurva,'',true);d.close();setTimeout(()=>{box.scrollIntoView({block:'start'})},80);HidroDialog.kabar(tr('Angka contoh sudah terisi di kartu Geometri bangunan.'))}

// ---------- PDF: tata letak dan perakit berkasnya sama dengan laporan (laporan-analisa.js) ----------
function maju(t,p){const e=document.getElementById('pgmaju');if(!t){e.innerHTML='';return}if(!e.firstChild)e.innerHTML='<div class="gnmj"><i class="gnptr" aria-hidden="true"></i><span></span><b class="notr"></b><div class="gnbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Kemajuan pembuatan PDF"><i></i></div></div>';
 const b=e.firstChild,v=Math.round(p*100);b.querySelector('span').textContent=tr(t);b.querySelector('b').textContent=v+'%';b.querySelector('.gnbar').setAttribute('aria-valuenow',v);b.querySelector('.gnbar i').style.width=v+'%'}
const jeda=()=>new Promise(r=>setTimeout(r,0));
async function gbrSvg(s,W,H){const im=new Image();await new Promise((a,b)=>{im.onload=a;im.onerror=()=>b(new Error('gambar'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.includes('xmlns=')?s:s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))});const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return{src:c.toDataURL('image/jpeg',.9),w:c.width,h:c.height}}
async function naskah(lapor){const IR=[],G=BAB.reduce((a,x)=>a+x.b.filter(q=>q[0]==='g').length,0);let n=0;
 for(let i=0;i<BAB.length;i++){const x=BAB[i];if(i)IR.push({t:'pb'});IR.push({t:'sec',id:'b'+i,n:i?String(i):'',x:tr(i?x.j:'Panduan mengisi geometri')});
  for(const [t,a,b] of x.b){if(t==='p')IR.push({t:'p',x:tr(a)});else if(t==='l')a.forEach(q=>IR.push({t:'li',x:tr(q)}));else if(t==='c')IR.push({t:'note',k:'i',x:tr(a)});
   else if(t==='s'){IR.push({t:'h3c',x:tr('Kesalahan yang sering terjadi')});a.forEach(q=>IR.push({t:'li',x:tr(q)}))}
   else if(t==='t')IR.push({t:'tbl',cap:tr(x.j),head:[tr('Jenis'),tr('Keterangan')],rows:a.map(q=>q.map(tr))});
   else if(t==='i')IR.push({t:'tbl',cap:tr(a?'Isian dan angka contoh':'Isian koordinat'),head:[tr('Isian'),tr('Keterangan'),...(a?[tr('Contoh')]:[])],rows:b.split(' ').map(k=>[tr(nama(k))+(WAJIB.has(k)?' *':''),tr(ARTI[k]),...(a?[nilai(a,k)||'-']:[])])});
   else if(t==='k')IR.push({t:'tbl',cap:tr('Contoh lengkung kapasitas'),head:[tr('Elevasi (m)'),tr('Tampungan (juta m³)')],rows:CONTOH[a].kurva.split('\n').map(l=>l.split('\t').map(v=>F(+v,2)))});
   else if(t==='isi')IR.push({t:'note',k:'i',x:tr('Tanda * pada tabel berarti isian wajib.')},{t:'toc',title:tr('Daftar isi'),rows:BAB.slice(1).map((q,k)=>({n:String(k+1),x:tr(q.j),b:'b'+(k+1),p:''}))});
   else if(t==='g'){lapor(n++/G);await jeda();const q=datar(a,b||'atas',640,{huruf:13});if(!b){const g=tiga(a,640);if(g)IR.push({t:'img',src:g.src,w:g.w,h:g.h,cap:tr('Tampak 3D')})}if(q){const [,W,H]=/viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(q.s);IR.push({t:'img',...await gbrSvg(q.s,+W,+H),cap:tr(q.judul)})}}}}
 return IR}
async function pdf(){if(sibuk)return;sibuk=true;const b=d.querySelector('[data-pga=pdf]');b.disabled=true;try{
 maju('Menyiapkan gambar panduan…',0);const IR=await naskah(p=>maju('Menyiapkan gambar panduan…',p*.5)),O={M:20,run:tr('Panduan mengisi geometri'),figH:60,fs:10.5};
 const h=rpLayout(IR,O).heads;IR.forEach(x=>{if(x.t==='toc')x.rows.forEach(r=>r.p=h[r.b]+1)});const L=rpLayout(IR,O);
 const blob=await rpRaster(L.svgs,{dpi:150,q:.88,prog:(i,n)=>maju('Menyusun halaman PDF…',.5+.5*i/n)});maju('Menyusun halaman PDF…',1);
 await HidroSimpan.save({filename:fnSafe(tr('Panduan mengisi geometri'))+'.pdf',data:blob})}
 catch(e){if(!e||e.code!=='declined'){console.error(e);HidroDialog.kabar(tr('Berkas belum tersimpan. Coba lagi.'))}}finally{maju();b.disabled=false;sibuk=false}}

const t=document.createElement('button');t.type='button';t.id='pgbuka';t.className='btn norc';t.innerHTML=IK+'<span>Panduan mengisi geometri</span>';t.addEventListener('click',()=>buka());
const sub=box.querySelector('.sub');sub.after(t);
window.HidroPanduanGeometri={buka,CONTOH,BAB,ARTI,naskah,susun};
})();
