// Uji aturan Firestore untuk pita pemeliharaan: status/aplikasi {pemeliharaan, at}, dibaca semua orang, diubah hanya superadmin.
// Jalankan emulator dulu:  npx firebase-tools emulators:start --only firestore,auth --project demo-hidro
// lalu:  node tools/uji/uji_aturan_pemeliharaan.js   (perlu paket @firebase/rules-unit-testing dan firebase)
const fs=require('fs'),path=require('path');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,getDocs,setDoc,deleteDoc,collection,serverTimestamp,Timestamp}=require('firebase/firestore');
let ok=0,gagal=0;
async function cek(nama,p){try{await p;ok++;console.log('  ✓',nama)}catch(e){gagal++;console.log('  ✗',nama,'\n     ',e.message.split('\n')[0])}}
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-hidro',firestore:{rules:fs.readFileSync(path.join(__dirname,'..','..','firestore.rules'),'utf8'),host:'127.0.0.1',port:8080}});
 await env.clearFirestore();
 const ctx=u=>env.authenticatedContext(u,{email:u+'@x.id'}).firestore();
 const A=ctx('admin1'),B=ctx('budi'),Z=ctx('blok'),X=env.unauthenticatedContext().firestore(),ts=serverTimestamp(),S='status/aplikasi';
 await env.withSecurityRulesDisabled(async c=>{const f=c.firestore();await setDoc(doc(f,'admin/admin1'),{peran:'super'});await setDoc(doc(f,'admin/blok'),{peran:'super'});await setDoc(doc(f,'blokir/blok'),{alasan:'uji'})});
 console.log('Menulis');
 await cek('pengguna biasa tidak bisa menyalakan',assertFails(setDoc(doc(B,S),{pemeliharaan:true,at:ts})));
 await cek('tanpa masuk tidak bisa menyalakan',assertFails(setDoc(doc(X,S),{pemeliharaan:true,at:ts})));
 await cek('akun terblokir tidak bisa menyalakan',assertFails(setDoc(doc(Z,S),{pemeliharaan:true,at:ts})));
 await cek('admin menyalakan',assertSucceeds(setDoc(doc(A,S),{pemeliharaan:true,at:ts})));
 await cek('pengguna biasa tidak bisa mematikan',assertFails(setDoc(doc(B,S),{pemeliharaan:false,at:ts})));
 await cek('admin mematikan',assertSucceeds(setDoc(doc(A,S),{pemeliharaan:false,at:ts})));
 await cek('nilai bukan ya/tidak ditolak',assertFails(setDoc(doc(A,S),{pemeliharaan:'ya',at:ts})));
 await cek('isian lain ditolak',assertFails(setDoc(doc(A,S),{pemeliharaan:true,at:ts,pesan:'x'})));
 await cek('tanpa waktu ditolak',assertFails(setDoc(doc(A,S),{pemeliharaan:true})));
 await cek('waktu bukan dari server ditolak',assertFails(setDoc(doc(A,S),{pemeliharaan:true,at:Timestamp.fromMillis(1)})));
 await cek('dokumen status lain ditolak',assertFails(setDoc(doc(A,'status/lain'),{pemeliharaan:true,at:ts})));
 await cek('menghapus ditolak',assertFails(deleteDoc(doc(A,S))));
 console.log('Membaca');
 await cek('tanpa masuk bisa membaca status',assertSucceeds(getDoc(doc(X,S))));
 await cek('pengguna biasa bisa membaca status',assertSucceeds(getDoc(doc(B,S))));
 await cek('dokumen status lain tidak terbaca',assertFails(getDoc(doc(X,'status/lain'))));
 await cek('daftar status tidak terbaca',assertFails(getDocs(collection(X,'status'))));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await env.cleanup();process.exit(gagal?1:0)})();
