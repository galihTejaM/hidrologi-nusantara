// ===== Ringkasan langkah 1–5 untuk Asisten AI (Des 2026) =====
// Dipakai tombol Asisten AI melayang (ai-melayang.js): saat diketuk di langkah 1–5, ringkasan ANGKA langkah itu
// (indikator, pilihan langkah sebelumnya, saran langkah berikutnya, peringatan) ikut terkirim ke Asisten.
// Data hujan harian mentah, berkas DEM/KML, dan nama Pekerjaan tidak dikirim. Tidak pernah mengubah isian.
// (Kartu "Pemandu langkah N", tombol "Tanya pemandu", dan tombol "?" di peringatan dihapus: sudah digantikan tombol AI melayang.)
(function(){
'use strict';
const T=(k,v)=>window.T?window.T(k,v):String(k).replace(/\{(\w+)\}/g,(_,n)=>v&&v[n]!=null?v[n]:'');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=(v,d=1)=>isFinite(v)?(typeof f==='function'?f(v,d):(+v).toFixed(d)):'-';
const $=id=>document.getElementById(id);
// langkah 1–5 = section p0, p4, p6, p1, p2 (FLOW di kartu-ringkas.js)
const LANGKAH={0:1,4:2,6:3,1:4,2:5};
const JUDUL={1:'Data',2:'Koreksi bias',3:'DAS & hujan wilayah',4:'Hujan rencana',5:'Hidrograf banjir rencana'};
const g=n=>{try{return eval(n)}catch(_){return undefined}}; // variabel let/const global aplikasi (LAST, PG, AW, R)
const kosong=()=>!!(window.HidroKosong&&HidroKosong.blok&&HidroKosong.blok());
const bersih=s=>String(s||'').replace(/\s+/g,' ').trim();

// ---------- peringatan yang tampil di langkah ini ----------
// sama dengan tanda "ada peringatan" di subbab ringkas (ccWarn, kartu-ringkas.js): .w dan .er, kecuali di dalam rincian tertutup;
// ditambah baris "!" di kartu Cek kewajaran (tab 5)
function teksPeringatan(e){const c=e.cloneNode(true);c.querySelectorAll('button,svg,script,style').forEach(x=>x.remove());return bersih(c.textContent)}
function subbab(e){const b=e.closest('.cc,.card');const h=b&&b.querySelector('h2');if(!h)return '';const c=h.cloneNode(true);c.querySelectorAll('.cch,.ccb').forEach(x=>x.remove());c.querySelectorAll('.stn').forEach(x=>x.textContent+=' ');return bersih(c.textContent)}
function peringatan(p){const sec=$('p'+p);if(!sec)return [];const out=[],lihat=new Set();
 sec.querySelectorAll('.w,.er').forEach(e=>{if(e.closest('.cc>h2')||e.closest('details:not([open])')||e.parentElement.closest('.w,.er'))return;
  const t=teksPeringatan(e);if(t.length<8||lihat.has(t))return;lihat.add(t);out.push({el:e,teks:t,sub:subbab(e)})});
 sec.querySelectorAll('.vng').forEach(e=>{const tr=e.closest('tr');if(!tr||e.closest('details:not([open])'))return;
  const t=teksPeringatan(tr);if(lihat.has(t))return;lihat.add(t);out.push({el:e,teks:t,sub:subbab(e)})});
 return out}

// ---------- langkah berikutnya (aturan sederhana, tanpa AI) ----------
// tiap saran: [teks, tujuan]; hanya teks yang dipakai (ikut ringkasan untuk Asisten)
function saran(p){const L=g('LAST'),PG=g('PG'),AW=g('AW');
 try{switch(+p){
 case 0:{if(kosong())return [T('Impor berkas hujan harian GPM (Excel/CSV) di bagian atas langkah ini.'),'0|#imp'];
  const R=g('R'),n=R&&R.pts?Object.keys(R.pts).length:0;
  return [T('Data siap ({n} titik GPM). Bila punya data stasiun hujan, lanjut ke langkah 2; bila tidak, langsung ke langkah 3.',{n}),'flow|4']}
 case 4:{const kor=typeof okCF==='function'&&okCF();
  return kor?[T('GPM terkoreksi sudah dipakai. Periksa kotak "Yang perlu diperhatikan", lalu lanjut ke langkah 3.'),'flow|6']
   :[T('GPM belum dikoreksi. Isi data stasiun di subbab pertama, lalu putuskan di subbab Keputusan. Tanpa data stasiun, lewati ke langkah 3.'),'4|Keputusan']}
 case 6:{if(!PG||!PG.polys||!PG.polys.length)return [T('Unggah KML/KMZ batas DAS agar luas, panjang sungai, dan bobot hujan wilayah terhitung.'),'6|Batas DAS'];
  if(!AW)return [T('Batas DAS sudah ada, tetapi bobot hujan wilayah belum dipakai. Centang "Pakai bobot" agar langkah 4 dan 5 memakai hujan wilayah berbobot.'),'6|Sel GPM dan metode'];
  return [T('Bobot hujan wilayah sudah dipakai. Periksa Parameter DAS (A, L, S, CN), lalu lanjut ke langkah 4.'),'6|Parameter DAS']}
 case 1:{const row=document.querySelector('#p1 .gtb tr.gsel'),nm=row?(()=>{const c=row.cells[0].cloneNode(true);c.querySelectorAll('.gpil').forEach(x=>x.remove());return bersih(c.textContent)})():'';
  const tolak=row&&row.querySelector('.gno');if(tolak)return [T('Distribusi terpilih ({n}) ditolak uji kecocokan. Pilih distribusi yang lolos kedua uji di Pemilihan metode.',{n:esc(nm)}),'1|Pemilihan metode'];
  return [nm?T('Distribusi {n} lolos uji kecocokan. Pilih kala ulang yang diperlukan, lalu lanjut ke langkah 5.',{n:esc(nm)}):T('Pilih distribusi yang lolos uji kecocokan, lalu lanjut ke langkah 5.'),nm?'flow|2':'1|Pemilihan metode']}
 case 2:{if(!L||!isFinite(L.mS))return [T('Lengkapi Parameter DAS (A, L, S, CN) agar hidrograf terhitung.'),'2|Parameter DAS'];
  if(L.tc>0&&L.Td<L.tc)return [T('Durasi hujan ({d} jam) lebih pendek dari tc ({t} jam). Periksa durasi kritis sebelum memakai Qp.',{d:fm(L.Td,0),t:fm(L.tc,1)}),'2|Durasi hujan'];
  return [T('Qp sudah terhitung. Periksa Cek kewajaran di bawah, lalu lanjut ke kalibrasi (langkah 7) atau laporan (langkah 11).'),'2|#ckbox']}
 }}catch(e){console.warn('pemandu',e)}return null}

// ---------- ringkasan angka untuk Asisten AI (tanpa data mentah, tanpa nama Pekerjaan) ----------
function ringkasan(p){const n=LANGKAH[p],r={langkah:n+'. '+T(JUDUL[n])};
 try{const fn=window.HidroIndikator&&HidroIndikator.TAB&&HidroIndikator.TAB[p];if(fn){const d=document.createElement('div');d.innerHTML=fn();r.indikator=[...d.children].map(c=>bersih(c.textContent)).filter(Boolean)}}catch(_){}
 const ch=[...document.querySelectorAll('#flow .fch .fchip')].map(e=>bersih(e.textContent)).filter(Boolean);if(ch.length)r.langkah_sebelumnya=ch;
 const L=g('LAST');
 try{if(+p===2&&L&&isFinite(L.mS)){const d=(v,k)=>isFinite(v)?+(+v).toFixed(k):null;r.hidrograf={kala_ulang:L.isPMF?'PMF':L.Tk,hujan_mm:d(L.P24,1),A_km2:d(L.A,2),L_km:d(L.L,2),S:d(L.S,5),CN:d(L.CN,1),tc_jam:d(L.tc,2),durasi_jam:d(L.Td,1),Qp_m3s:{SCS:d(L.mS,1),Snyder:d(L.mN,1),ITB:d(L.mI,1),Nakayasu:d(L.mK,1)}}}}catch(_){}
 try{if(+p===1){const t=document.querySelector('#p1 .gtb');if(t)r.uji_kecocokan=[...t.rows].map(tr=>[...tr.cells].map(c=>bersih(c.textContent)).join(' | '))}}catch(_){}
 const s=saran(p);if(s)r.saran_pemandu=bersih(s[0].replace(/<[^>]+>/g,''));
 r.peringatan=peringatan(p).slice(0,6).map(w=>(w.sub?'['+w.sub+'] ':'')+w.teks.slice(0,400));
 if(kosong())r.catatan='Pekerjaan kosong: belum ada data hujan sendiri.';
 return r}

window.HidroPemandu={ringkasan,peringatan,saran};
})();
