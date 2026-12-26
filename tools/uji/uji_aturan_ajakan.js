// Uji aturan Firestore untuk undangan di dalam aplikasi (Kirim ke…): ajakan/{tim}_{uid}.
// Jalankan emulator dulu:  npx firebase-tools emulators:start --only firestore,auth --project demo-hidro
// lalu:  node tools/uji/uji_aturan_ajakan.js   (perlu paket @firebase/rules-unit-testing dan firebase)
const fs=require('fs'),path=require('path');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,collection,query,where,serverTimestamp,Timestamp,writeBatch}=require('firebase/firestore');
let ok=0,gagal=0;
async function cek(nama,p){try{await p;ok++;console.log('  ✓',nama)}catch(e){gagal++;console.log('  ✗',nama,'\n     ',e.message.split('\n')[0])}}
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-hidro',firestore:{rules:fs.readFileSync(path.join(__dirname,'..','..','firestore.rules'),'utf8'),host:'127.0.0.1',port:8080}});
 await env.clearFirestore();
 const ctx=u=>env.authenticatedContext(u,{email:u+'@x.id'}).firestore();
 const A=ctx('ani'),B=ctx('budi'),C=ctx('citra'),D=ctx('dedi'),X=env.unauthenticatedContext().firestore();
 const ts=serverTimestamp(),sampai=Timestamp.fromMillis(Date.now()+47*3600e3);
 await env.withSecurityRulesDisabled(async c=>{const f=c.firestore();
  for(const u of ['ani','budi','citra','dedi'])await setDoc(doc(f,'izin/'+u),{hari:90,oleh:'uji',at:Timestamp.now()});
  for(const u of ['budi','citra'])await setDoc(doc(f,'profilPublik/'+u),{nama:u==='budi'?'Budi':'Citra',foto:'',diubah:Timestamp.now()})});

 console.log('Pekerjaan bersama milik Ani dengan kode berlaku');
 await setDoc(doc(A,'tim/t1'),{pemilik:'ani',anggota:['ani'],nama:{ani:'Ani'},minta:{},judul:'DAS Uji',dibuat:ts,kunci:{uid:'ani',nama:'Ani',at:ts}});
 await setDoc(doc(A,'undangan/ABCD2345'),{tim:'t1',pemilik:'ani',pemilikNama:'Ani',judul:'DAS Uji',sampai});
 await updateDoc(doc(A,'tim/t1'),{kode:{id:'ABCD2345',sampai}});
 const aj=(untuk,extra)=>Object.assign({tim:'t1',untuk,nama:'Budi',pemilik:'ani',pemilikNama:'Ani',judul:'DAS Uji',kode:'ABCD2345',sampai,at:ts},extra||{});

 console.log('Mengirim undangan');
 await cek('pemilik mengirim undangan ke pengguna berprofil',assertSucceeds(setDoc(doc(A,'ajakan/t1_budi'),aj('budi'))));
 await cek('pemilik mengirim ke dua orang sekaligus (batch)',assertSucceeds((()=>{const b=writeBatch(A);b.set(doc(A,'ajakan/t1_citra'),aj('citra',{nama:'Citra'}));b.set(doc(A,'ajakan/t1_budi'),aj('budi'));return b.commit()})()));
 await cek('bukan pemilik tidak bisa mengirim undangan tim ani',assertFails(setDoc(doc(B,'ajakan/t1_citra'),aj('citra',{pemilik:'budi'}))));
 await cek('mengaku sebagai pemilik ditolak',assertFails(setDoc(doc(B,'ajakan/t1_dedi'),aj('dedi'))));
 await cek('akun tanpa profil publik ditolak',assertFails(setDoc(doc(A,'ajakan/t1_dedi'),aj('dedi'))));
 await cek('id dokumen tidak cocok ditolak',assertFails(setDoc(doc(A,'ajakan/t1_xx'),aj('budi'))));
 await cek('kode yang bukan kode tim ditolak',assertFails(setDoc(doc(A,'ajakan/t1_budi'),aj('budi',{kode:'ZZZZ2345'}))));
 await cek('masa berlaku palsu ditolak',assertFails(setDoc(doc(A,'ajakan/t1_budi'),aj('budi',{sampai:Timestamp.fromMillis(Date.now()+900*3600e3)}))));
 await cek('isian asing (email/WA) ditolak',assertFails(setDoc(doc(A,'ajakan/t1_budi'),aj('budi',{email:'b@x.id'}))));
 await cek('mengundang diri sendiri ditolak',assertFails(setDoc(doc(A,'ajakan/t1_ani'),aj('ani'))));
 await cek('tanpa login ditolak',assertFails(setDoc(doc(X,'ajakan/t1_budi'),aj('budi'))));

 console.log('Membaca');
 await cek('penerima membaca undangannya',assertSucceeds(getDocs(query(collection(B,'ajakan'),where('untuk','==','budi')))));
 await cek('pemilik membaca undangan yang dikirimnya',assertSucceeds(getDocs(query(collection(A,'ajakan'),where('pemilik','==','ani')))));
 await cek('orang lain tidak bisa membaca undangan budi',assertFails(getDoc(doc(D,'ajakan/t1_budi'))));
 await cek('orang lain tidak bisa mendaftar semua undangan',assertFails(getDocs(collection(D,'ajakan'))));
 await cek('penerima tidak bisa membaca undangan orang lain',assertFails(getDoc(doc(B,'ajakan/t1_citra'))));

 console.log('Menjawab');
 await cek('penerima tidak bisa mengubah undangan',assertFails(updateDoc(doc(B,'ajakan/t1_budi'),{judul:'x'})));
 await cek('Terima: penerima minta bergabung dengan kode di undangan',assertSucceeds(updateDoc(doc(B,'tim/t1'),{'minta.budi':{nama:'Budi',email:'budi@x.id',kode:'ABCD2345',at:ts}})));
 await cek('penerima menghapus undangannya',assertSucceeds(deleteDoc(doc(B,'ajakan/t1_budi'))));
 await cek('orang lain tidak bisa menghapus undangan citra',assertFails(deleteDoc(doc(D,'ajakan/t1_citra'))));

 console.log('Kode baru dan pekerjaan penuh');
 const sampai2=Timestamp.fromMillis(Date.now()+40*3600e3);
 await setDoc(doc(A,'undangan/EFGH2345'),{tim:'t1',pemilik:'ani',pemilikNama:'Ani',judul:'DAS Uji',sampai:sampai2});
 await updateDoc(doc(A,'tim/t1'),{kode:{id:'EFGH2345',sampai:sampai2}});
 await cek('pemilik memperbarui kode undangan yang menunggu',assertSucceeds(updateDoc(doc(A,'ajakan/t1_citra'),{kode:'EFGH2345',sampai:sampai2,at:ts})));
 await cek('undangan dengan kode lama ditolak',assertFails(setDoc(doc(A,'ajakan/t1_budi'),aj('budi'))));
 await updateDoc(doc(A,'tim/t1'),{anggota:['ani','budi'],'nama.budi':'Budi','minta.budi':(require('firebase/firestore').deleteField)()});
 await cek('anggota tidak bisa diundang lagi',assertFails(setDoc(doc(A,'ajakan/t1_budi'),aj('budi',{kode:'EFGH2345',sampai:sampai2}))));
 await env.withSecurityRulesDisabled(async c=>{await updateDoc(doc(c.firestore(),'tim/t1'),{anggota:['ani','budi','dedi','eka']})});
 await cek('pekerjaan penuh (4 orang): undangan ditolak',assertFails(setDoc(doc(A,'ajakan/t1_citra'),aj('citra',{nama:'Citra',kode:'EFGH2345',sampai:sampai2}))));
 await cek('pemilik menghapus undangan yang dikirimnya',assertSucceeds(deleteDoc(doc(A,'ajakan/t1_citra'))));

 console.log(`\n${ok} lulus, ${gagal} gagal`);await env.cleanup();process.exit(gagal?1:0)})();
