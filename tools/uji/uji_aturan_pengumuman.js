// Uji aturan Firestore untuk pengumuman: status/pengumuman {judul, isi, habis, at}, ditulis hanya superadmin, dibaca semua orang
// sampai habis, dan sesudah habis boleh dihapus siapa pun. Jalankan emulator demo-hidro (firestore 8080) dulu.
const fs=require('fs'),path=require('path');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,setDoc,deleteDoc,serverTimestamp,Timestamp}=require('firebase/firestore');
let ok=0,gagal=0;
async function cek(nama,p){try{await p;ok++;console.log('  ✓',nama)}catch(e){gagal++;console.log('  ✗',nama,'\n     ',e.message.split('\n')[0])}}
(async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-hidro',firestore:{rules:fs.readFileSync(path.join(__dirname,'..','..','firestore.rules'),'utf8'),host:'127.0.0.1',port:8080}});
 await env.clearFirestore();
 const ctx=u=>env.authenticatedContext(u,{email:u+'@x.id'}).firestore(),S='status/pengumuman',H=864e5;
 const A=ctx('admin1'),B=ctx('budi'),Z=ctx('blok'),X=env.unauthenticatedContext().firestore();
 const P=(o={},h=H)=>Object.assign({judul:'Kabar uji',isi:'Isi uji',habis:Timestamp.fromMillis(Date.now()+h),at:serverTimestamp()},o);
 const paksa=d=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),S),d));
 await env.withSecurityRulesDisabled(async c=>{const f=c.firestore();await setDoc(doc(f,'admin/admin1'),{peran:'super'});await setDoc(doc(f,'admin/blok'),{peran:'super'});await setDoc(doc(f,'blokir/blok'),{alasan:'uji'})});
 console.log('Menulis');
 await cek('belum ada: terbaca kosong tanpa masuk',assertSucceeds(getDoc(doc(X,S))));
 for(const [n,f] of [['pengguna biasa',B],['tanpa masuk',X],['akun terblokir',Z]])await cek(n+' tidak bisa menerbitkan',assertFails(setDoc(doc(f,S),P())));
 for(const [n,d] of [['judul 2 huruf',P({judul:'ab'})],['judul 81 huruf',P({judul:'a'.repeat(81)})],['isi kosong',P({isi:''})],['isi 301 huruf',P({isi:'a'.repeat(301)})],['habis sudah lewat',P({},-1000)],['habis lebih dari 1 tahun',P({},370*H)],
  ['habis bukan waktu',P({habis:'besok'})],['isian lain',P({html:'x'})],['waktu bukan dari server',P({at:Timestamp.fromMillis(1)})]])await cek('admin ditolak: '+n,assertFails(setDoc(doc(A,S),d)));
 await cek('admin menerbitkan (80 dan 300 huruf, 365 hari)',assertSucceeds(setDoc(doc(A,S),P({judul:'a'.repeat(80),isi:'b'.repeat(300)},365*H))));
 await cek('admin mengubah',assertSucceeds(setDoc(doc(A,S),P())));
 console.log('Selama berlaku');
 await cek('terbaca tanpa masuk',assertSucceeds(getDoc(doc(X,S))));
 for(const [n,f] of [['pengguna biasa',B],['tanpa masuk',X]]){await cek(n+' tidak bisa menghapus',assertFails(deleteDoc(doc(f,S))));await cek(n+' tidak bisa mengubah',assertFails(setDoc(doc(f,S),P({isi:'ubah'}))))}
 await cek('admin menghapus',assertSucceeds(deleteDoc(doc(A,S))));
 console.log('Sesudah habis');
 await paksa(P({},-1000));
 await cek('tidak terbaca tanpa masuk',assertFails(getDoc(doc(X,S))));await cek('tidak terbaca pengguna biasa',assertFails(getDoc(doc(B,S))));
 await cek('admin masih bisa membaca',assertSucceeds(getDoc(doc(A,S))));await cek('pengguna biasa tidak bisa mengubah',assertFails(setDoc(doc(B,S),P())));
 await cek('siapa pun boleh menghapus',assertSucceeds(deleteDoc(doc(X,S))));
 await cek('sakelar pemeliharaan tetap tidak bisa dihapus',assertFails(deleteDoc(doc(A,'status/aplikasi'))));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await env.cleanup();process.exit(gagal?1:0)})();
