// Uji aturan keamanan Firestore: publikasi, pekerjaan bersama, kode undangan, giliran edit, diskusi.
// Jalankan emulator dulu:  npx firebase-tools emulators:start --only firestore,auth --project demo-hidro
// lalu:  node tools/uji/uji_aturan_bersama.js   (perlu paket @firebase/rules-unit-testing dan firebase)
const fs=require('fs'),path=require('path');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,collection,query,where,serverTimestamp,Timestamp,arrayUnion,deleteField,writeBatch}=require('firebase/firestore');
let ok=0,gagal=0;
async function cek(nama,p){try{await p;ok++;console.log('  ✓',nama)}catch(e){gagal++;console.log('  ✗',nama,'\n     ',e.message.split('\n')[0])}}
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-hidro',firestore:{rules:fs.readFileSync(path.join(__dirname,'..','..','firestore.rules'),'utf8'),host:'127.0.0.1',port:8080}});
 await env.clearFirestore();
 const A=env.authenticatedContext('ani',{email:'ani@x.id'}).firestore(),B=env.authenticatedContext('budi',{email:'budi@x.id'}).firestore(),C=env.authenticatedContext('citra',{email:'citra@x.id'}).firestore(),
  D=env.authenticatedContext('dedi',{email:'dedi@x.id'}).firestore(),E=env.authenticatedContext('eka',{email:'eka@x.id'}).firestore(),X=env.unauthenticatedContext().firestore();
 const ts=serverTimestamp(),kunci=(uid,nama)=>({uid,nama,at:ts});
 // batas kirim pesan: setiap pesan ditulis bersama laju/{uid}. Sebelum tiap kirim, jeda 2 detik dianggap sudah lewat.
 const lajuMulai=Timestamp.fromMillis(Date.now()-3600e3);
 const L=async(F,uid,isi)=>{await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'laju/'+uid),{at:Timestamp.fromMillis(Date.now()-10e3),mulai:lajuMulai,n:1}));
  const b=writeBatch(F);isi(b);b.set(doc(F,'laju/'+uid),{at:ts,mulai:lajuMulai,n:2});return b.commit()};

 await env.withSecurityRulesDisabled(async c=>{for(const u of ['ani','budi','citra','dedi','eka'])await setDoc(doc(c.firestore(),'izin/'+u),{hari:90,oleh:'uji',at:Timestamp.now()})});
 console.log('Pekerjaan pribadi');
 await cek('pemilik menulis users/ani',assertSucceeds(setDoc(doc(A,'users/ani/projects/p1'),{name:'x'})));
 await cek('orang lain tidak bisa membaca users/ani',assertFails(getDoc(doc(B,'users/ani/projects/p1'))));

 console.log('Publikasi');
 const pub=(uid,extra)=>Object.assign({uid,pembuat:'Ani',instansi:'',judul:'DAS Uji',lokasi:'Buru',prov:'Maluku',catatan:'',das:{A:120,CN:70},hujan:{rerata:110},banjir:{scs:300},dibuat:ts,diubah:ts},extra||{});
 await cek('publikasi milik sendiri',assertSucceeds(setDoc(doc(A,'publik/ani_proj1'),pub('ani'))));
 await cek('publikasi atas nama orang lain ditolak',assertFails(setDoc(doc(B,'publik/ani_proj2'),pub('ani'))));
 await cek('publikasi dengan id orang lain ditolak',assertFails(setDoc(doc(B,'publik/ani_proj3'),pub('budi'))));
 await cek('isian asing (data mentah) ditolak',assertFails(setDoc(doc(A,'publik/ani_proj4'),pub('ani',{gpm:'x'.repeat(10)}))));
 await cek('pengguna lain bisa membaca publikasi',assertSucceeds(getDocs(collection(B,'publik'))));
 await cek('tanpa login tidak bisa membaca',assertFails(getDocs(collection(X,'publik'))));
 await cek('pengguna lain tidak bisa mengubah',assertFails(updateDoc(doc(B,'publik/ani_proj1'),{judul:'rusak',diubah:ts})));
 await cek('pengguna lain tidak bisa menghapus',assertFails(deleteDoc(doc(B,'publik/ani_proj1'))));
 await cek('pemilik memperbarui',assertSucceeds(setDoc(doc(A,'publik/ani_proj1'),pub('ani',{dibuat:(await getDoc(doc(A,'publik/ani_proj1'))).data().dibuat,judul:'DAS Uji 2'}))));
 console.log('Suka, emoji, komentar');
 await cek('pengguna lain memberi suka',assertSucceeds(setDoc(doc(B,'publik/ani_proj1/reaksi/budi'),{e:'👍',at:ts})));
 await cek('mengganti ke emoji lain',assertSucceeds(setDoc(doc(B,'publik/ani_proj1/reaksi/budi'),{e:'❤️',at:ts})));
 await cek('reaksi atas nama orang lain ditolak',assertFails(setDoc(doc(B,'publik/ani_proj1/reaksi/citra'),{e:'👍',at:ts})));
 await cek('emoji di luar daftar ditolak',assertFails(setDoc(doc(C,'publik/ani_proj1/reaksi/citra'),{e:'💩',at:ts})));
 await cek('reaksi pada publikasi yang tidak ada ditolak',assertFails(setDoc(doc(C,'publik/tidak_ada1/reaksi/citra'),{e:'👍',at:ts})));
 await cek('berkomentar tanpa catatan batas kirim ditolak',assertFails(setDoc(doc(B,'publik/ani_proj1/komentar/k0'),{uid:'budi',nama:'Budi',teks:'CN-nya cukup tinggi',at:ts})));
 await cek('berkomentar',assertSucceeds(L(B,'budi',b=>b.set(doc(B,'publik/ani_proj1/komentar/k1'),{uid:'budi',nama:'Budi',teks:'CN-nya cukup tinggi',at:ts}))));
 await cek('komentar atas nama orang lain ditolak',assertFails(L(C,'citra',b=>b.set(doc(C,'publik/ani_proj1/komentar/k2'),{uid:'budi',nama:'Budi',teks:'palsu',at:ts}))));
 await cek('komentar > 500 huruf ditolak',assertFails(L(C,'citra',b=>b.set(doc(C,'publik/ani_proj1/komentar/k3'),{uid:'citra',nama:'C',teks:'x'.repeat(501),at:ts}))));
 await cek('tanpa login tidak bisa membaca komentar',assertFails(getDocs(collection(X,'publik/ani_proj1/komentar'))));
 await cek('orang lain tidak bisa menghapus komentar Budi',assertFails(deleteDoc(doc(C,'publik/ani_proj1/komentar/k1'))));
 await cek('komentar tidak bisa diubah',assertFails(updateDoc(doc(B,'publik/ani_proj1/komentar/k1'),{teks:'ubah'})));
 await cek('pembuat publikasi menghapus komentar',assertSucceeds(deleteDoc(doc(A,'publik/ani_proj1/komentar/k1'))));
 await cek('pembuat publikasi menghapus reaksi (saat menghapus publikasi)',assertSucceeds(deleteDoc(doc(A,'publik/ani_proj1/reaksi/budi'))));
 await cek('pemilik menarik publikasi',assertSucceeds(deleteDoc(doc(A,'publik/ani_proj1'))));

 console.log('Membuat pekerjaan bersama');
 const tim=doc(A,'tim/t1');
 await cek('pemilik membuat tim',assertSucceeds(setDoc(tim,{pemilik:'ani',anggota:['ani'],nama:{ani:'Ani'},minta:{},judul:'DAS Uji',dibuat:ts,kunci:kunci('ani','Ani')})));
 await cek('tim dengan anggota selundupan ditolak',assertFails(setDoc(doc(B,'tim/t2'),{pemilik:'budi',anggota:['budi','eka'],nama:{},minta:{},judul:'x',dibuat:ts})));
 await cek('pemegang giliran menulis isi',assertSucceeds(setDoc(doc(A,'tim/t1/data/isi'),{name:'DAS Uji',updated:'1'})));
 await cek('bukan anggota tidak bisa membaca tim',assertFails(getDoc(doc(B,'tim/t1'))));
 await cek('bukan anggota tidak bisa membaca isi',assertFails(getDoc(doc(B,'tim/t1/data/isi'))));
 await cek('bukan anggota tidak bisa menulis isi',assertFails(setDoc(doc(B,'tim/t1/data/isi'),{name:'rusak'})));

 console.log('Kode undangan');
 const besok=Timestamp.fromMillis(Date.now()+48*3600e3);
 await cek('pemilik membuat kode',assertSucceeds(setDoc(doc(A,'undangan/ABCD2345'),{tim:'t1',pemilik:'ani',pemilikNama:'Ani',judul:'DAS Uji',sampai:besok})));
 await cek('orang lain tidak bisa membuat kode untuk tim ani',assertFails(setDoc(doc(B,'undangan/ZZZZ2345'),{tim:'t1',pemilik:'budi',pemilikNama:'B',judul:'x',sampai:besok})));
 await cek('kode masa berlaku > 49 jam ditolak',assertFails(setDoc(doc(A,'undangan/QQQQ2345'),{tim:'t1',pemilik:'ani',pemilikNama:'Ani',judul:'x',sampai:Timestamp.fromMillis(Date.now()+80*3600e3)})));
 await cek('daftar semua kode ditolak',assertFails(getDocs(collection(B,'undangan'))));
 await cek('baca kode yang diketahui',assertSucceeds(getDoc(doc(B,'undangan/ABCD2345'))));
 const minta=(uid,kode)=>({['minta.'+uid]:{nama:uid,email:uid+'@x.id',kode,at:ts}});
 await cek('minta bergabung dengan kode salah ditolak',assertFails(updateDoc(doc(B,'tim/t1'),minta('budi','SALAH234'))));
 await cek('minta bergabung dengan kode benar',assertSucceeds(updateDoc(doc(B,'tim/t1'),minta('budi','ABCD2345'))));
 await cek('calon tidak bisa memasukkan diri ke anggota',assertFails(updateDoc(doc(B,'tim/t1'),{anggota:arrayUnion('budi')})));
 await cek('calon tidak bisa memintakan orang lain',assertFails(updateDoc(doc(C,'tim/t1'),minta('eka','ABCD2345'))));
 await setDoc(doc(A,'undangan/LAMA2345'),{tim:'t1',pemilik:'ani',pemilikNama:'Ani',judul:'x',sampai:Timestamp.fromMillis(Date.now()-1000)});
 await cek('kode kedaluwarsa ditolak',assertFails(updateDoc(doc(C,'tim/t1'),minta('citra','LAMA2345'))));
 await cek('calon belum bisa membaca isi',assertFails(getDoc(doc(B,'tim/t1/data/isi'))));

 console.log('Persetujuan pemilik dan batas 4 orang');
 await cek('pemilik menyetujui budi',assertSucceeds(updateDoc(tim,{anggota:arrayUnion('budi'),'nama.budi':'Budi','minta.budi':deleteField()})));
 await cek('budi kini bisa membaca isi',assertSucceeds(getDoc(doc(B,'tim/t1/data/isi'))));
 await cek('anggota bukan pemilik tidak bisa menambah anggota',assertFails(updateDoc(doc(B,'tim/t1'),{anggota:arrayUnion('eka')})));
 await cek('citra dan dedi minta bergabung',Promise.all([assertSucceeds(updateDoc(doc(C,'tim/t1'),minta('citra','ABCD2345'))),assertSucceeds(updateDoc(doc(D,'tim/t1'),minta('dedi','ABCD2345')))]));
 await cek('pemilik tidak bisa menambah eka yang tidak minta',assertFails(updateDoc(tim,{anggota:arrayUnion('eka'),'nama.eka':'Eka'})));
 await cek('pemilik menambah citra dan dedi',assertSucceeds(updateDoc(tim,{anggota:arrayUnion('citra','dedi'),'nama.citra':'Citra','nama.dedi':'Dedi'})));
 await cek('anggota ke-5 ditolak',assertFails(updateDoc(tim,{anggota:arrayUnion('eka'),'nama.eka':'Eka'})));

 console.log('Giliran edit (tidak bentrok)');
 await cek('budi tidak bisa menulis isi tanpa giliran',assertFails(setDoc(doc(B,'tim/t1/data/isi'),{name:'x',updated:'2'})));
 await cek('budi tidak bisa merebut giliran ani yang masih aktif',assertFails(updateDoc(doc(B,'tim/t1'),{kunci:kunci('budi','Budi')})));
 await cek('budi tidak bisa melepas giliran ani',assertFails(updateDoc(doc(B,'tim/t1'),{kunci:null})));
 await cek('ani melepas giliran',assertSucceeds(updateDoc(tim,{kunci:null})));
 await cek('budi mengambil giliran',assertSucceeds(updateDoc(doc(B,'tim/t1'),{kunci:kunci('budi','Budi')})));
 await cek('budi menulis isi',assertSucceeds(setDoc(doc(B,'tim/t1/data/isi'),{name:'x',updated:'2'})));
 await cek('budi menulis potongan berkas',assertSucceeds(setDoc(doc(B,'tim/t1/berkas/fl_0'),{k:'fl',i:0,d:'abc'})));
 await cek('ani (pemilik) kini tidak bisa menulis isi',assertFails(setDoc(doc(A,'tim/t1/data/isi'),{name:'y',updated:'3'})));
 await cek('giliran atas nama orang lain ditolak',assertFails(updateDoc(doc(C,'tim/t1'),{kunci:kunci('dedi','Dedi')})));
 await cek('pemilik tetap bisa mengatur anggota saat budi memegang giliran',assertSucceeds(updateDoc(tim,{judul:'DAS Uji (rev)'})));
 // giliran kedaluwarsa (lebih dari 5 menit) bisa diambil orang lain
 await env.withSecurityRulesDisabled(async c=>{await updateDoc(doc(c.firestore(),'tim/t1'),{kunci:{uid:'budi',nama:'Budi',at:Timestamp.fromMillis(Date.now()-6*60e3)}})});
 await cek('budi tidak bisa menulis setelah giliran habis',assertFails(setDoc(doc(B,'tim/t1/data/isi'),{name:'x',updated:'4'})));
 await cek('citra mengambil giliran yang sudah habis',assertSucceeds(updateDoc(doc(C,'tim/t1'),{kunci:kunci('citra','Citra')})));

 console.log('Diskusi');
 const psn=(uid,teks)=>({uid,nama:uid,teks,at:ts});
 await cek('anggota mengirim pesan',assertSucceeds(setDoc(doc(B,'tim/t1/pesan/m1'),psn('budi','Nilai CN sudah saya cek'))));
 await cek('anggota menandai pesan terakhir',assertSucceeds(updateDoc(doc(B,'tim/t1'),{pesanAkhir:{uid:'budi',nama:'Budi',at:ts}})));
 await cek('anggota membaca diskusi',assertSucceeds(getDocs(collection(D,'tim/t1/pesan'))));
 await cek('bukan anggota tidak bisa membaca diskusi',assertFails(getDocs(collection(E,'tim/t1/pesan'))));
 await cek('bukan anggota tidak bisa mengirim pesan',assertFails(setDoc(doc(E,'tim/t1/pesan/m2'),psn('eka','spam'))));
 await cek('pesan atas nama orang lain ditolak',assertFails(setDoc(doc(C,'tim/t1/pesan/m3'),psn('budi','palsu'))));
 await cek('pesan > 1000 huruf ditolak',assertFails(setDoc(doc(C,'tim/t1/pesan/m4'),psn('citra','x'.repeat(1001)))));
 await cek('pesan orang lain tidak bisa dihapus anggota',assertFails(deleteDoc(doc(C,'tim/t1/pesan/m1'))));
 await cek('pemilik bisa menghapus pesan',assertSucceeds(deleteDoc(doc(A,'tim/t1/pesan/m1'))));

 console.log('Keluar dan dikeluarkan');
 const t0=(await getDoc(tim)).data();
 await cek('dedi keluar sendiri',assertSucceeds(updateDoc(doc(D,'tim/t1'),{anggota:t0.anggota.filter(u=>u!=='dedi'),'nama.dedi':deleteField()})));
 await cek('dedi tidak bisa membaca lagi',assertFails(getDoc(doc(D,'tim/t1/data/isi'))));
 await cek('budi tidak bisa mengeluarkan citra',assertFails(updateDoc(doc(B,'tim/t1'),{anggota:['ani','budi'],'nama.citra':deleteField()})));
 await cek('pemilik mengeluarkan budi',assertSucceeds(updateDoc(tim,{anggota:['ani','citra'],'nama.budi':deleteField()})));
 await cek('anggota tidak bisa menghapus tim',assertFails(deleteDoc(doc(C,'tim/t1'))));
 await cek('anggota yang dikeluarkan tidak bisa membaca',assertFails(getDocs(collection(B,'tim/t1/pesan'))));
 await cek('daftar tim saya (array-contains)',assertSucceeds(getDocs(query(collection(C,'tim'),where('anggota','array-contains','citra')))));
 await cek('daftar tim orang lain ditolak',assertFails(getDocs(query(collection(B,'tim'),where('anggota','array-contains','citra')))));
 await cek('pemilik menghapus isi',assertSucceeds(deleteDoc(doc(A,'tim/t1/data/isi'))));
 await cek('pemilik menghapus tim',assertSucceeds(deleteDoc(tim)));

 console.log('Data publikasi tambahan');
 await cek('publikasi dengan zona waktu, data stasiun, profil',assertSucceeds(setDoc(doc(A,'publik/ani_proj9'),pub('ani',{tz:'WIT',data:{gpm:8,stasiun:2,namaStasiun:['Namlea','Waeapo'],bias:true,outlet:[-3.55,126.83]},profil:{nama:'Ani',email:'ani@x.id'}}))));
 await cek('profil dengan isian asing ditolak',assertFails(setDoc(doc(A,'publik/ani_proj8'),pub('ani',{profil:{nama:'Ani',email:'a',telp:'0812'}}))));
 await cek('nama stasiun > 30 ditolak',assertFails(setDoc(doc(A,'publik/ani_proj7'),pub('ani',{data:{namaStasiun:Array(31).fill('x')}}))));

 console.log('Chat privat');
 const dm=(c,id,ang,ex)=>setDoc(doc(c,'dm/'+id),Object.assign({anggota:ang,nama:{[ang[0]]:'a',[ang[1]]:'b'},dibuat:ts},ex||{}));
 await cek('membuka chat dengan pembuat (uid diurutkan)',assertSucceeds(dm(C,'ani_citra',['ani','citra'])));
 await cek('id chat tidak sesuai ditolak',assertFails(dm(C,'citra_ani',['citra','ani'])));
 await cek('chat antara dua orang lain ditolak',assertFails(dm(C,'ani_budi',['ani','budi'])));
 await cek('mengirim pesan tanpa catatan batas kirim ditolak',assertFails(setDoc(doc(C,'dm/ani_citra/pesan/p0'),{uid:'citra',teks:'Halo Bu Ani',at:ts})));
 await cek('pesan terakhir tanpa catatan batas kirim ditolak',assertFails(updateDoc(doc(C,'dm/ani_citra'),{akhir:{uid:'citra',teks:'Halo Bu Ani',at:ts}})));
 await cek('mengirim pesan dan memperbarui pesan terakhir sekaligus',assertSucceeds(L(C,'citra',b=>{b.set(doc(C,'dm/ani_citra/pesan/p1'),{uid:'citra',teks:'Halo Bu Ani',at:ts});b.update(doc(C,'dm/ani_citra'),{akhir:{uid:'citra',teks:'Halo Bu Ani',at:ts},'baca.citra':ts})})));
 await cek('penerima membaca',assertSucceeds(getDocs(collection(A,'dm/ani_citra/pesan'))));
 await cek('penerima menandai sudah dibaca',assertSucceeds(updateDoc(doc(A,'dm/ani_citra'),{'baca.ani':ts})));
 await cek('menandai dibaca atas nama orang lain ditolak',assertFails(updateDoc(doc(A,'dm/ani_citra'),{'baca.citra':ts})));
 await cek('pesan terakhir atas nama orang lain ditolak',assertFails(L(A,'ani',b=>b.update(doc(A,'dm/ani_citra'),{akhir:{uid:'citra',teks:'palsu',at:ts}}))));
 await cek('orang ketiga tidak bisa membaca chat',assertFails(getDocs(collection(B,'dm/ani_citra/pesan'))));
 await cek('orang ketiga tidak bisa membaca daftar chat',assertFails(getDoc(doc(B,'dm/ani_citra'))));
 await cek('orang ketiga tidak bisa mengirim pesan',assertFails(L(B,'budi',b=>b.set(doc(B,'dm/ani_citra/pesan/p2'),{uid:'budi',teks:'spam',at:ts}))));
 await cek('mengganti anggota chat ditolak',assertFails(updateDoc(doc(A,'dm/ani_citra'),{anggota:['ani','budi']})));
 await cek('daftar chat saya (array-contains)',assertSucceeds(getDocs(query(collection(A,'dm'),where('anggota','array-contains','ani')))));
 console.log('Blokir chat privat');
 const kirimDm=(F,uid,n)=>L(F,uid,b=>{b.set(doc(F,'dm/ani_citra/pesan/b'+n),{uid,teks:'tes '+n,at:ts});b.update(doc(F,'dm/ani_citra'),{akhir:{uid,teks:'tes '+n,at:ts}})});
 await cek('memblokir atas nama orang lain ditolak',assertFails(updateDoc(doc(A,'dm/ani_citra'),{'blokir.citra':true})));
 await cek('nilai blokir selain true ditolak',assertFails(updateDoc(doc(A,'dm/ani_citra'),{'blokir.ani':'ya'})));
 await cek('orang ketiga tidak bisa memblokir',assertFails(updateDoc(doc(B,'dm/ani_citra'),{'blokir.budi':true})));
 await cek('ani memblokir citra',assertSucceeds(updateDoc(doc(A,'dm/ani_citra'),{'blokir.ani':true})));
 await cek('citra melepas blokir ani ditolak',assertFails(updateDoc(doc(C,'dm/ani_citra'),{'blokir.ani':deleteField()})));
 await cek('yang diblokir tidak bisa mengirim pesan',assertFails(kirimDm(C,'citra',1)));
 await cek('yang diblokir tidak bisa mengirim pesan tanpa memperbarui pesan terakhir',assertFails(L(C,'citra',b=>b.set(doc(C,'dm/ani_citra/pesan/b2'),{uid:'citra',teks:'x',at:ts}))));
 await cek('yang memblokir juga tidak bisa mengirim selama blokir',assertFails(kirimDm(A,'ani',3)));
 await cek('yang diblokir masih bisa menandai dibaca',assertSucceeds(updateDoc(doc(C,'dm/ani_citra'),{'baca.citra':ts})));
 await cek('yang diblokir masih bisa membaca pesan lama',assertSucceeds(getDocs(collection(C,'dm/ani_citra/pesan'))));
 await cek('ani membuka blokir',assertSucceeds(updateDoc(doc(A,'dm/ani_citra'),{'blokir.ani':deleteField()})));
 await cek('sesudah blokir dibuka, citra bisa mengirim lagi',assertSucceeds(kirimDm(C,'citra',4)));
 await cek('citra memblokir ani',assertSucceeds(updateDoc(doc(C,'dm/ani_citra'),{'blokir.citra':true})));
 await cek('ani tidak bisa mengirim ke citra yang memblokirnya',assertFails(kirimDm(A,'ani',5)));
 await cek('citra membuka blokirnya',assertSucceeds(updateDoc(doc(C,'dm/ani_citra'),{'blokir.citra':deleteField()})));
 console.log('9. Superadmin');
 await env.withSecurityRulesDisabled(async c=>{const f=c.firestore();await setDoc(doc(f,'admin/eka'),{nama:'Eka'});await setDoc(doc(f,'users/budi'),{nama:'Budi',email:'b@x.id',wa:'+628123'});await setDoc(doc(f,'users/budi/proyek/p1'),{n:1});await setDoc(doc(f,'publik/budi_abcd1234'),{uid:'budi',judul:'x'});await setDoc(doc(f,'publik/budi_abcd1234/komentar/k1'),{uid:'citra',teks:'x'})});
 await cek('pengguna biasa tidak bisa menjadikan dirinya admin',assertFails(setDoc(doc(A,'admin/ani'),{x:1})));
 await cek('admin bisa memeriksa status adminnya',assertSucceeds(getDoc(doc(E,'admin/eka'))));
 await cek('orang lain tidak bisa membaca daftar admin',assertFails(getDocs(collection(A,'admin'))));
 await cek('pengguna biasa tidak bisa membaca akun orang lain (WA)',assertFails(getDoc(doc(A,'users/budi'))));
 await cek('pengguna biasa tidak bisa membaca daftar pengguna',assertFails(getDocs(collection(A,'users'))));
 await cek('admin bisa membaca daftar pengguna',assertSucceeds(getDocs(collection(E,'users'))));
 await cek('admin tidak bisa membaca pekerjaan pribadi',assertFails(getDoc(doc(E,'users/budi/proyek/p1'))));
 await cek('admin tidak bisa mengubah akun orang lain',assertFails(updateDoc(doc(E,'users/budi'),{wa:'+620'})));
 await cek('admin tidak bisa membaca chat privat orang lain',assertFails(getDoc(doc(E,'dm/ani_citra'))));
 await cek('admin bisa menghapus komentar orang lain',assertSucceeds(deleteDoc(doc(E,'publik/budi_abcd1234/komentar/k1'))));
 await cek('admin bisa menghapus publikasi orang lain',assertSucceeds(deleteDoc(doc(E,'publik/budi_abcd1234'))));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await env.cleanup();process.exit(gagal?1:0)})();
