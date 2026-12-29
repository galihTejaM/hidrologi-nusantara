// ===== Ambil hujan GPM IMERG 30 menit lewat server perantara (server/hujan-worker) =====
// Yang dikirim: koordinat titik GPM, tanggal, dan token login Firebase. Nama pekerjaan dan data lain tidak dikirim.
(function(){
'use strict';
const server=()=>String((window.HIDRO_HUJAN||{}).server||'').replace(/\/+$/,''),KELOMPOK=10,GAGAL='Hujan GPM belum dapat diambil. Coba lagi nanti atau gunakan berkas.';
// jawaban mengalir per baris: {selesai,jumlah} tiap titik terbaca, baris terakhir = hujannya
async function baca(r,maju){if(!r.body||!r.body.getReader)return r.text().then(t=>JSON.parse(t.trim().split('\n').pop()));
 const R=r.body.getReader(),D=new TextDecoder();let s='',akhir={};const olah=b=>{if(!b.trim())return;const d=JSON.parse(b);if(d.jumlah)maju(d.selesai);else akhir=d};
 for(;;){const {value,done}=await R.read();s+=done?D.decode():D.decode(value,{stream:true});const L=s.split('\n');s=L.pop();L.forEach(olah);if(done){olah(s);return akhir}}}
async function minta(tok,isi,maju){const h=new AbortController(),tm=setTimeout(()=>h.abort(),90000);
 try{const r=await fetch(server()+'/hujan',{method:'POST',signal:h.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({...isi,alir:true})}),d=r.ok?await baca(r,maju):{};
  if(!r.ok||!Array.isArray(d.titik)){const e=new Error(r.status===429?'Batas pengambilan hari ini sudah habis. Coba lagi besok.':r.status===403?'Akun Anda diblokir':r.status===401?'Masuk ke akun terlebih dahulu.':GAGAL);e.jelas=1;throw e}return d}
 finally{clearTimeout(tm)}}
// segar = lewati simpanan server. maju(selesai, jumlah) dipanggil setiap titik terbaca. titik = [{nm,lat,lon}], a dan b = waktu UTC (ms); hasil {versi:'final'|'late', p:{nama:[mm/jam tiap 30 menit]}}
async function ambil(titik,a,b,maju,segar){const u=window.HidroCloud&&HidroCloud.user&&HidroCloud.user();if(!u)throw new Error('Masuk ke akun terlebih dahulu.');
 try{const tok=await u.getIdToken(),p={},versi=new Set();for(let i=0;i<titik.length;i+=KELOMPOK){const G=titik.slice(i,i+KELOMPOK),d=await minta(tok,{titik:G.map(t=>[t.lat,t.lon]),mulai:new Date(a).toISOString(),selesai:new Date(b).toISOString(),...(segar?{segar:true}:{})},n=>{if(maju)maju(i+n,titik.length)});
   if(d.titik.length!==G.length)throw new Error(GAGAL);G.forEach((t,j)=>p[t.nm]=d.titik[j]);versi.add(d.versi)}
  return{versi:versi.has('late')?'late':'final',p}}
 catch(e){if(e.jelas||e.message==='Masuk ke akun terlebih dahulu.')throw e;throw new Error(GAGAL)}}
window.HidroImerg={aktif:()=>!!server(),ambil};
})();
