// ===== Nama sub-DAS mengikuti sub-DAS impor (Des 2026) =====
// Sub-DAS hasil pembagian otomatis bernama SD-n. Kartu kecil di "Batas DAS dan sungai" mencocokkan letaknya dengan sub-DAS bernama
// (KML/KMZ pengguna, atau batas contoh Way Apu bila lokasinya sama), lalu hanya mengganti nama. Batas, luas, isian, dan debit tetap.
// Aturan nama sama dengan pembagian otomatis (HidroDelineasi.beri): nama sub-DAS yang paling banyak ditumpangi, bagian lain diberi -2, -3, …
// Tersimpan di isian tersembunyi #sbnama: JSON {nama di berkas KML: nama pengganti}; berkas KML pekerjaan tidak diubah.
(function(){'use strict';
const $=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cat=document.createElement('input');cat.type='hidden';cat.id='sbnama';cat.value='{}';($('p11')||$('p6')).prepend(cat);
let usul=null,msg='';
const kotak=R=>R.reduce((b,r)=>r.reduce((a,v)=>[Math.min(a[0],v[0]),Math.min(a[1],v[1]),Math.max(a[2],v[0]),Math.max(a[3],v[1])],b),[1/0,1/0,-1/0,-1/0]);
const singgung=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const otomatis=p=>/^SD-\d+$/.test(p.name);
// Bagian luas (0..1) tiap poligon P yang berada di tiap poligon acuan Q, dari contoh titik kisi 24 × 24 pada kotak batas P
function tumpang(P,Q){const N=24,kq=Q.map(q=>kotak(q.rings));
 return P.map(p=>{const k=kotak(p.rings),calon=Q.map((q,j)=>j).filter(j=>singgung(k,kq[j])),h=Q.map(()=>0);let n=0;
  for(let i=0;i<N*N;i++){const x=k[0]+(k[2]-k[0])*(i%N+.5)/N,y=k[1]+(k[3]-k[1])*(Math.floor(i/N)+.5)/N;if(!p.rings.some(r=>pip(x,y,r)))continue;n++;
   const j=calon.find(j=>x>=kq[j][0]&&x<=kq[j][2]&&y>=kq[j][1]&&y<=kq[j][3]&&Q[j].rings.some(r=>pip(x,y,r)));if(j!==undefined)h[j]++}
  return h.map(v=>n?v/n:0)})}
// Usulan nama: [{lama, baru, cocok}] menurut urutan P. Sub-DAS yang tumpang tindihnya < 5% dibiarkan memakai nama lama.
function cocokkan(P,Q){const T=tumpang(P,Q),d=P.map((p,i)=>{const m=Math.max(0,...T[i]);return{lama:p.name,baru:p.name,cocok:m,j:m>=0.05?T[i].indexOf(m):-1,luas:m*(p.area||1)}});
 HidroDelineasi.beri(d.filter(q=>q.j>=0).map(q=>({s:q,a:Q[q.j].name,n:q.luas})),new Set(Q.map(q=>q.name).concat(d.filter(q=>q.j<0).map(q=>q.lama))),(q,nm)=>q.baru=nm);
 return d}
const peta=()=>{try{return JSON.parse(cat.value)||{}}catch(_){return{}}};
// Ganti nama di semua tempat yang memakai nama sebagai kunci: poligon, baris tabel sub-DAS (isian baris tetap), dan CN tiap sub-DAS
function terap(){const m=peta(),ganti=new Map(),segar=SB.rows&&SB.sig===sbSig();
 PG.polys.forEach(p=>{const asal=p.asal||p.name,b=m[asal]||asal;if(b!==p.name)ganti.set(p.name,b);p.asal=asal;p.name=b});if(!ganti.size)return false;
 const g=(o,k)=>{if(ganti.has(o[k]))o[k]=ganti.get(o[k])};
 if(SB.rows)SB.rows.forEach(r=>g(r,'nm'));if(segar)SB.sig=sbSig();
 if(typeof CNC!=='undefined'&&CNC&&CNC.subs)CNC.subs.forEach(s=>g(s,'name'));
 pgRender();sbRe();return true}
function simpan(m){cat.value=JSON.stringify(m);cat.dispatchEvent(new Event('change',{bubbles:true}))}
// batas baru diimpor: nama mengikuti berkas itu
function bersih(){cat.value='{}';usul=null;msg=''}
const acuan=()=>{const D=typeof DEFGIS!=='undefined'?DEFGIS.polys:[];return D.length&&PG.polys.length&&singgung(kotak(D.flatMap(p=>p.rings)),kotak(PG.polys.flatMap(p=>p.rings)))?D:[]};
function html(){const P=PG.polys;if(P.length<2)return'<div id="nmbox"></div>';const sd=P.some(otomatis),ada=Object.keys(peta()).length,w=acuan().length;let h='';
 if(usul)h=`<div class="sc"><table><tr><th style="text-align:left">Nama sekarang</th><th style="text-align:left">Nama baru</th><th>Letak cocok (%)</th></tr>${usul.map(q=>`<tr class="notr"><td style="text-align:left">${E(q.lama)}</td><td style="text-align:left"><b>${E(q.baru)}</b></td><td>${f(q.cocok*100,0)}</td></tr>`).join('')}</table></div>
 <div class="sm mt">Hanya nama yang diganti. Batas, luas, CN, dan debit tetap.</div>${usul.some(q=>/-\d+$/.test(q.baru)&&q.baru!==q.lama)?'<div class="sm">Akhiran -2, -3 berarti beberapa bagian berada di sub-DAS impor yang sama.</div>':''}
 <div class="mt" style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn pri" data-nm="pakai">Gunakan nama ini</button><button type="button" class="btn" data-nm="batal">Batal</button></div>`;
 else h=`<div style="display:flex;flex-wrap:wrap;gap:8px">${sd&&w?'<button type="button" class="btn pri" data-nm="contoh">Samakan dengan sub-DAS Way Apu</button>':''}<button type="button" class="btn" data-nm="kml">Ambil nama dari KML/KMZ</button>${ada?'<button type="button" class="btn sg" data-nm="asal">Kembalikan nama semula</button>':''}</div>`;
 const ps=`<div class="sm mt" role="status">${msg}</div>`;
 return`<div id="nmbox" class="mt">${sd||usul?`<h3 style="font-size:15px;margin:0 0 4px">Nama sub-DAS</h3>${usul?'':'<div class="sm" style="margin-bottom:8px">SD-1, SD-2, … adalah nama dari pembagian otomatis.</div>'}${h}`:`<details class="nrc"><summary>Nama sub-DAS</summary><div>${h}</div></details>`}${ps}</div>`}
function gambar(){const e=$('nmbox');if(!e)return;const b=e.querySelector('details[open]');e.outerHTML=html();const d=$('nmbox').querySelector('details');if(b&&d)d.open=true}
function usulkan(Q){const U=cocokkan(PG.polys,Q);usul=U.some(q=>q.baru!==q.lama)?U:null;msg=usul?'':U.some(q=>q.cocok>=0.05)?'Nama sub-DAS sudah sama.':'Letak sub-DAS di berkas ini tidak cocok dengan sub-DAS pekerjaan.';gambar()}
async function baca(fl){try{const buf=await fl.arrayBuffer(),u=new Uint8Array(buf,0,2),t=u[0]===0x50&&u[1]===0x4b?await unzipKml(buf):[new TextDecoder().decode(buf)],Q=mergePolys(t.flatMap(x=>parseKml(x).polys));
  if(!Q.length)throw new Error('Tidak ada poligon sub-DAS di berkas ini.');usulkan(Q)}catch(e){usul=null;msg='Berkas tidak dapat dibaca.'+(e&&e.message?' <span>'+E(e.message)+'</span>':'');gambar()}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nm]');if(!b)return;const k=b.dataset.nm;
 if(k==='contoh')usulkan(acuan());else if(k==='batal'){usul=null;msg='';gambar()}
 else if(k==='kml'){const i=document.createElement('input');i.type='file';i.accept='.kml,.kmz,.xml';i.onchange=()=>i.files[0]&&baca(i.files[0]);i.click()}
 else if(k==='asal'){msg='Nama sub-DAS dikembalikan.';simpan({})}
 else if(k==='pakai'&&usul){const m={};PG.polys.forEach((p,i)=>{const a=p.asal||p.name;if(usul[i].baru!==a)m[a]=usul[i].baru});usul=null;msg='Nama sub-DAS sudah diganti.';simpan(m)}});
cat.addEventListener('change',()=>{if(!terap())gambar()});
window.HidroNamaSub={html,bersih,cocokkan,baca};
})();
