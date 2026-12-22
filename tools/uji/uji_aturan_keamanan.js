// Uji serangan tambahan terhadap firestore.rules (sudut pandang penyerang).
// Jalankan emulator dulu (lihat uji_aturan_bersama.js), lalu: node tools/uji/uji_aturan_keamanan.js
const fs=require('fs'),path=require('path');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,collection,serverTimestamp,Timestamp,arrayUnion}=require('firebase/firestore');
let ok=0,gagal=0;
async function cek(nama,p){try{await p;ok++;console.log('  ✓',nama)}catch(e){gagal++;console.log('  ✗',nama,'\n     ',e.message.split('\n')[0])}}
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-hidro',firestore:{rules:fs.readFileSync(path.join(__dirname,'..','..','firestore.rules'),'utf8'),host:'127.0.0.1',port:8080}});
 await env.clearFirestore();
 const ctx=u=>env.authenticatedContext(u,{email:u+'@x.id'}).firestore();
 const A=ctx('ani'),B=ctx('budi'),M=ctx('maling'),X=env.unauthenticatedContext().firestore(),ts=serverTimestamp();
 console.log('Pekerjaan pribadi');
 await cek('tanpa login tidak bisa menulis users/ani',assertFails(setDoc(doc(X,'users/ani/projects/p1'),{name:'x'})));
 await cek('tanpa login tidak bisa membaca users/ani',assertFails(getDoc(doc(X,'users/ani'))));
 await cek('pengguna lain tidak bisa menulis ke users/ani',assertFails(setDoc(doc(M,'users/ani/projects/p9'),{name:'x'})));
 await cek('pengguna lain tidak bisa mendaftar pekerjaan ani',assertFails(getDocs(collection(M,'users/ani/projects'))));
 await cek('pengguna lain tidak bisa menghapus pekerjaan ani',assertFails(deleteDoc(doc(M,'users/ani/projects/p1'))));
 await cek('tidak bisa membaca daftar semua pengguna',assertFails(getDocs(collection(M,'users'))));
 console.log('Pekerjaan bersama: penyusupan');
 await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'tim/t1'),{pemilik:'ani',anggota:['ani'],nama:{ani:'Ani'},minta:{},judul:'DAS',dibuat:Timestamp.now(),kunci:null})});
 await cek('pemilik tidak bisa menambahkan orang yang tidak minta bergabung',assertFails(updateDoc(doc(A,'tim/t1'),{anggota:arrayUnion('budi')})));
 await setDoc(doc(A,'undangan/ABCD2345'),{tim:'t1',pemilik:'ani',pemilikNama:'Ani',judul:'DAS',sampai:Timestamp.fromMillis(Date.now()+864e5)});
 await cek('calon memalsukan email orang lain ditolak',assertFails(updateDoc(doc(B,'tim/t1'),{'minta.budi':{nama:'Kepala Balai',email:'kepala@pu.go.id',kode:'ABCD2345',at:ts}})));
 await cek('calon dengan email asli diterima',assertSucceeds(updateDoc(doc(B,'tim/t1'),{'minta.budi':{nama:'Budi',email:'budi@x.id',kode:'ABCD2345',at:ts}})));
 await cek('pemilik menyetujui yang minta',assertSucceeds(updateDoc(doc(A,'tim/t1'),{anggota:arrayUnion('budi'),'nama.budi':'Budi','minta.budi':require('firebase/firestore').deleteField()})));
 await cek('orang luar tidak bisa membaca isi tim',assertFails(getDoc(doc(M,'tim/t1/data/isi'))));
 await cek('orang luar tidak bisa menulis diskusi',assertFails(setDoc(doc(M,'tim/t1/pesan/x'),{uid:'maling',nama:'m',teks:'hai',at:ts})));
 await cek('anggota tanpa giliran edit tidak bisa menulis isi',assertFails(setDoc(doc(B,'tim/t1/data/isi'),{x:1})));
 await cek('anggota tidak bisa mengambil alih kepemilikan',assertFails(updateDoc(doc(B,'tim/t1'),{pemilik:'budi'})));
 await cek('anggota tidak bisa merebut giliran orang lain yang masih aktif',(async()=>{await updateDoc(doc(A,'tim/t1'),{kunci:{uid:'ani',nama:'Ani',at:ts}});await assertFails(updateDoc(doc(B,'tim/t1'),{kunci:{uid:'budi',nama:'Budi',at:ts}}))})());
 console.log('Publikasi: isian berbahaya');
 const pub={uid:'maling',pembuat:'<img src=x onerror=alert(1)>',instansi:'',judul:'<script>alert(1)</script>',lokasi:'',prov:'',catatan:'',das:{A:'<b>x</b>'},hujan:{},banjir:{},dibuat:ts,diubah:ts};
 await cek('teks HTML tetap tersimpan sebagai teks (diuji aman di tampilan oleh uji_xss)',assertSucceeds(setDoc(doc(M,'publik/maling_abcd'),pub)));
 await cek('judul > 100 huruf ditolak',assertFails(setDoc(doc(M,'publik/maling_abce'),Object.assign({},pub,{judul:'x'.repeat(101)}))));
 await cek('komentar > 500 huruf ditolak',assertFails(setDoc(doc(B,'publik/maling_abcd/komentar/k1'),{uid:'budi',nama:'B',teks:'x'.repeat(501),at:ts})));
 await cek('komentar atas nama uid lain ditolak',assertFails(setDoc(doc(B,'publik/maling_abcd/komentar/k2'),{uid:'ani',nama:'Ani',teks:'x',at:ts})));
 await cek('emoji di luar daftar ditolak',assertFails(setDoc(doc(B,'publik/maling_abcd/reaksi/budi'),{e:'💩',at:ts})));
 console.log(`${ok} lulus, ${gagal} gagal`);await env.cleanup();process.exit(gagal?1:0)})();
