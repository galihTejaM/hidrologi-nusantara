// ===== Pembersihan sisa potongan berkas di cloud =====
// Berkas unggahan disimpan sebagai potongan {k}_0, {k}_1, … dan keterangannya {k}_meta (cloud.js). Bila berkas diganti dengan yang
// lebih kecil, potongan bernomor lebih besar tidak lagi dibaca siapa pun tetapi tetap memakan batas gratis 1 GiB.
// Yang dihapus hanya potongan sisa itu; {k}_meta dan potongan yang masih dipakai tidak pernah disentuh.
import {doc,getDoc,runTransaction} from '../lib/firebase/firebase-firestore.js';

const MAKS=400; // satu transaksi Firestore paling banyak 500 tulisan
const lama=(at,batas)=>!at||!!batas&&at.toMillis()<=batas.toMillis();
// Hapus potongan k mulai nomor `mulai` sampai nomor terakhir yang berurutan. Hasil: jumlah yang dihapus.
//   tanda = fileSig[k] yang diharapkan masih tercatat di docPath ('' bila k memang sudah tidak tercatat); berbeda → tidak ada yang dihapus
//   batas = waktu server (Timestamp) simpanan SEBELUM kiriman ini; potongan yang lebih baru sedang dikirim perangkat lain → batal
// Dalam satu transaksi: bila potongan atau dokumennya berubah selagi diperiksa, Firestore mengulang pemeriksaannya.
// Semua terhapus sekaligus atau tidak sama sekali, jadi nomor yang tersisa selalu berurutan.
export const hapusPotongan=(db,docPath,chPath,k,mulai,tanda,batas)=>runTransaction(db,async t=>{
 const d=await t.get(doc(db,docPath));if(!d.exists()||String((d.data().fileSig||{})[k]||'')!==String(tanda||''))return 0;
 const sisa=[];for(let i=mulai;sisa.length<MAKS;i++){const c=await t.get(doc(db,chPath,k+'_'+i));if(!c.exists())break;if(!lama(c.data().at,batas))return 0;sisa.push(c.ref)}
 sisa.forEach(r=>t.delete(r));return sisa.length});

// Sekali per pekerjaan di tiap perangkat: sisa dari versi yang belum membersihkan. D = {alamat dokumen: data} milik akun ini.
const KUNCI='hidro-sisa-bersih',baca=()=>{try{return JSON.parse(localStorage.getItem(KUNCI)||'[]')}catch(_){return[]}};
let jalan=false;
export async function sapuLama(db,D,masih){if(jalan)return;jalan=true;
 try{for(const [a,d] of Object.entries(D)){if(baca().includes(a))continue;const ch=a.startsWith('tim/')?a.replace('/data/isi','/berkas'):a+'/chunks';
  for(const k of d.order||[]){const s=(d.fileSig||{})[k];if(!s)continue; // tanda kosong: berkas tidak ada di perangkat pengirim, bukan dihapus
   if(!masih())return;const m=await getDoc(doc(db,ch,k+'_meta')),n=m.exists()?m.data().parts:0;if(n>0)await hapusPotongan(db,a,ch,k,n,s,d.at)}
  localStorage.setItem(KUNCI,JSON.stringify(baca().concat(a).slice(-500)))}}
 catch(e){console.warn('sisa',e&&e.code)}finally{jalan=false}}
