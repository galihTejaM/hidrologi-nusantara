// ===== DEM hanya di perangkat: memindahkan DEM lama dari cloud =====
// Berkas DEM tidak diunggah (cloud.js, tulisKe); di cloud hanya ada keterangannya: {k}_meta dengan lokal:1 dan ukuran berkas.
// DEM yang terunggah oleh versi lama dihapus dari cloud HANYA bila isinya terbukti sama, byte demi byte, dengan berkas di perangkat ini.
// Urutan: cocokkan isi → keterangan "di perangkat" ditulis → potongan dihapus → penanda lokal:{k:1} di dokumen pekerjaan.
// Terputus di tengah jalan aman: keterangan sudah benar, sisanya dilanjutkan saat pekerjaan dibuka lagi.
import {doc,getDoc,setDoc,runTransaction} from '../lib/firebase/firebase-firestore.js';
import {hapusPotongan} from './sisa-cloud.js';

export const DEM=new Set(['dem','gndem','hldem']);
// ukuran berkas ke-i dari tanda "nama:ukuran:waktu|…"
export const ukuranDari=(tanda,i)=>{const m=/:(\d+):\d+$/.exec(String(tanda||'').split('|')[i]||'');return m?+m[1]:undefined};
// Isi berkas dan potongan base64 di cloud sama persis? CHUNK kelipatan 4 huruf, jadi tiap potongan = CHUNK/4*3 byte berkas.
async function samaIsi(db,chPath,k,mulai,n,blob,CHUNK,b64){const B=CHUNK/4*3;if(n!==Math.max(1,Math.ceil(blob.size/B)))return false;
 for(let i=0;i<n;i++){const c=await getDoc(doc(db,chPath,k+'_'+(mulai+i)));if(!c.exists()||c.data().d!==await b64(blob.slice(i*B,(i+1)*B)))return false}return true}
const BEDA='hidro-dem-beda',beda=()=>{try{return JSON.parse(localStorage.getItem(BEDA)||'[]')}catch(_){return[]}};
// o = {db, docPath, chPath, berkas(k), tanda(r), CHUNK, b64}. Hasil: data pekerjaan sesudahnya, atau null bila tidak ada yang berubah.
export async function pindahDem(o){const {db,docPath,chPath}=o,ref=doc(db,docPath),s=await getDoc(ref);if(!s.exists())return null;const d=s.data(),baru={};
 for(const k of DEM){const sig=(d.fileSig||{})[k],cap=docPath+'|'+k+'|'+sig;if(!sig||(d.lokal||{})[k]||beda().includes(cap))continue;
  const mr=doc(db,chPath,k+'_meta'),m=await getDoc(mr);if(!m.exists())continue;const meta=m.data().meta||[];if(!meta.length)continue;
  if(meta.some(f=>!f.lokal)){const r=await o.berkas(k);if(!r||r.files.length!==meta.length||o.tanda(r)!==sig)continue; // DEM tidak ada di sini: salinan cloud dibiarkan
   let i=0,sama=true;for(let j=0;j<meta.length&&sama;j++){const f=meta[j];if(f.lokal)continue;sama=await samaIsi(db,chPath,k,i,f.n,r.files[j].blob,o.CHUNK,o.b64);i+=f.n}
   if(!sama){localStorage.setItem(BEDA,JSON.stringify(beda().concat(cap).slice(-50)));continue}
   const jadi=await runTransaction(db,async t=>{const x=await t.get(ref),y=await t.get(mr);
    if(!x.exists()||!y.exists()||(x.data().fileSig||{})[k]!==sig||JSON.stringify(y.data().meta)!==JSON.stringify(meta))return false;
    t.set(mr,{k,meta:meta.map((f,j)=>f.lokal?f:{name:f.name,type:f.type,last:f.last||0,n:0,lokal:1,size:r.files[j].blob.size}),parts:0});return true});
   if(!jadi)continue}
  await hapusPotongan(db,docPath,chPath,k,0,sig,d.at);
  if(!(await getDoc(doc(db,chPath,k+'_0'))).exists())baru[k]=1}
 if(!Object.keys(baru).length)return null;await setDoc(ref,{lokal:baru},{merge:true});return Object.assign({},d,{lokal:Object.assign({},d.lokal,baru)})}
