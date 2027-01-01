// ===== Batas kirim pesan per akun (Ruang chat, chat privat, komentar publikasi) =====
// laju/{uid} {at, mulai, n} ditulis dalam transaksi yang sama dengan pesannya dan diperiksa firestore.rules:
// jarak antar-pesan lebih dari 2 detik dan paling banyak 300 pesan per 24 jam sejak `mulai` (waktu server).
// Tujuannya: satu akun tidak bisa menghabiskan jatah tulis gratis harian Firestore.
// Selama aturan server lama masih terpasang (laju belum dikenal), kirim() mengirim tanpa laju; hapus jalan ini
// sesudah firestore.rules baru terpasang di Console dan semua APK sudah diperbarui.
import {doc,runTransaction,serverTimestamp} from '../lib/firebase/firebase-firestore.js';

export const MAKS=300;
const JARAK=2000,HARI=864e5,SELA=5*60e3;
let terakhir=0,aturanLama=false;

// isi(tx, laju): baca semua dokumen lebih dulu, lalu panggil laju() tepat sebelum menulis
export async function kirim(db,uid,isi){
 const t=terakhir+JARAK+400-Date.now();if(t>0)await new Promise(r=>setTimeout(r,t));
 const jalan=pakai=>runTransaction(db,async tx=>{
  let tulis=()=>{};
  if(pakai){const ref=doc(db,'laju',uid),d=await tx.get(ref),x=d.exists()?d.data():null;
   const mulai=x&&x.mulai&&x.mulai.toMillis?x.mulai.toMillis():0,n=x?+x.n||0:0;
   // jam HP bisa berbeda dari server: hitungan baru dimulai sesudah 24 jam lebih 5 menit menurut jam HP
   if(!x||Date.now()>mulai+HARI+SELA)tulis=()=>tx.set(ref,{at:serverTimestamp(),mulai:serverTimestamp(),n:1});
   else if(n>=MAKS){const e=new Error('batas-harian');e.code='batas-harian';throw e}
   else tulis=()=>tx.set(ref,{at:serverTimestamp(),mulai:x.mulai,n:n+1})}
  return isi(tx,tulis)});
 // Ditolak: mungkin pesan dari perangkat lain baru saja terkirim (jeda 2 detik), jadi tunggu lalu coba sekali lagi.
 // Masih ditolak: aturan server lama belum mengenal laju, kirim tanpa laju dan ingat selama sesi ini.
 let r;
 if(aturanLama)r=await jalan(false);
 else try{r=await jalan(true)}
 catch(e){if(e.code!=='permission-denied')throw e;await new Promise(q=>setTimeout(q,JARAK+500));
  try{r=await jalan(true)}catch(e2){if(e2.code!=='permission-denied')throw e2;r=await jalan(false);aturanLama=true}}
 terakhir=Date.now();return r}
