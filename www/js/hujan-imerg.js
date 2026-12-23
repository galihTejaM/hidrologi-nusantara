// ===== Ambil hujan GPM IMERG 30 menit lewat server perantara (server/hujan-worker) =====
// Yang dikirim: koordinat titik GPM, tanggal, dan token login Firebase. Nama pekerjaan dan data lain tidak dikirim.
(function(){
'use strict';
const server=()=>String((window.HIDRO_HUJAN||{}).server||'').replace(/\/+$/,''),KELOMPOK=10,GAGAL='Hujan GPM belum bisa diambil. Coba lagi nanti atau pakai berkas.';
async function minta(tok,isi){const h=new AbortController(),tm=setTimeout(()=>h.abort(),90000);
 try{const r=await fetch(server()+'/hujan',{method:'POST',signal:h.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify(isi)}),d=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(d.titik)){const e=new Error(r.status===429?'Batas pengambilan hari ini sudah habis. Coba lagi besok.':r.status===401?'Masuk ke akun dulu.':GAGAL);e.jelas=1;throw e}return d}
 finally{clearTimeout(tm)}}
// titik = [{nm,lat,lon}], a dan b = waktu UTC (ms); hasil {versi:'final'|'late', p:{nama:[mm/jam tiap 30 menit]}}
async function ambil(titik,a,b,maju){const u=window.HidroCloud&&HidroCloud.user&&HidroCloud.user();if(!u)throw new Error('Masuk ke akun dulu.');
 try{const tok=await u.getIdToken(),p={},versi=new Set();for(let i=0;i<titik.length;i+=KELOMPOK){const G=titik.slice(i,i+KELOMPOK),d=await minta(tok,{titik:G.map(t=>[t.lat,t.lon]),mulai:new Date(a).toISOString(),selesai:new Date(b).toISOString()});
   if(d.titik.length!==G.length)throw new Error(GAGAL);G.forEach((t,j)=>p[t.nm]=d.titik[j]);versi.add(d.versi);if(maju)maju(Math.min(i+KELOMPOK,titik.length),titik.length)}
  return{versi:versi.has('late')?'late':'final',p}}
 catch(e){if(e.jelas||e.message==='Masuk ke akun dulu.')throw e;throw new Error(GAGAL)}}
window.HidroImerg={aktif:()=>!!server(),ambil};
})();
