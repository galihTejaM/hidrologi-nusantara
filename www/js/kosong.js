// ===== Pekerjaan "Mulai kosong" (point 7 Data awal pada form Pekerjaan baru) =====
// Pekerjaan dengan meta.awal==='kosong' tidak memakai data contoh Way Apu:
// - stasiun hujan, batas DAS/sungai, koordinat sel GPM bawaan, parameter DAS khas lokasi (A, L, S, Lc, CN), dan elevasi sungai dikosongkan;
// - judul laporan dan peta memakai nama pekerjaan; lintang dan elevasi tab 9 diambil dari DAS pengguna (ketersediaan-air.js);
// - tetapan umum metode (λ, Cp, α, iklim tropis umum) tetap, karena bukan data Way Apu;
// - selama berkas GPM belum diimpor, mesin hitung tetap memegang deret contoh agar tidak galat, tetapi semua tab
//   kecuali 1. Data dan Readme disembunyikan (html.kg) dan diganti kartu "Belum ada data hujan GPM";
//   hasil tidak disimpan ke kartu beranda dan tidak bisa dipublikasikan (HidroKosong.blok()).
// Pekerjaan lama (tanpa meta.awal) tetap memakai data contoh seperti sebelumnya.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const H=document.documentElement,DASK=['iA','iL','iS','iLc','iCN'],ELEV=['eH','eM','eD'];
let on=false;
const P=()=>window.HidroProyek;
const isKosong=p=>!!(p&&p.meta&&p.meta.awal==='kosong');
// GPM masih deret contoh bila sumbernya bertanda "(bawaan)"
const gpmContoh=()=>{try{return /\(bawaan\)/.test(SRC)||!GPMALL.length}catch(_){return true}};
const dasKurang=()=>DASK.some(k=>{const e=document.getElementById(k);return !e||!(+e.value>0)});
function blok(){return on&&gpmContoh()}
function tabKunci(){const v=document.querySelector('main section[id^="p"]:not(.hid)');H.classList.toggle('kgt',on&&H.classList.contains('kg')&&!!v&&v.id!=='p0'&&v.id!=='p5')}
// peringatan parameter DAS belum lengkap berlaku untuk semua pekerjaan (mis. contoh yang batas DAS-nya diganti berkas tanpa sungai)
function perbarui(){const k=dasKurang();H.classList.toggle('kd',k);if(k)dasNote();if(!on)return;H.classList.toggle('kg',gpmContoh());kartu();tabKunci()}
function kartu(){let k=document.getElementById('kgk');const p10=document.getElementById('p10');if(!k&&p10){k=document.createElement('div');k.id='kgk';p10.after(k)}if(!k)return;
 if(k.firstChild)return;
 k.innerHTML=`<div class="card kgc"><div class="kgi" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5H7z"/><path d="M12 11v6M9.5 14.5 12 17l2.5-2.5"/></svg></div>
 <h2>${T('Belum ada data hujan GPM')}</h2><p class="sm">${T('Pekerjaan ini dimulai kosong. Impor berkas hujan GPM di langkah 1 Data, lalu langkah lainnya akan terbuka.')}</p>
 <div class="kgb"><button type="button" class="gbtn" data-flow="0">${T('Ke 1. Data: impor GPM')}</button><button type="button" class="btn" data-kg="contoh">${T('Pakai data contoh Way Apu')}</button></div></div>`}
function dasNote(){const p2=document.getElementById('p2');if(!p2||document.getElementById('kdn'))return;const d=document.createElement('div');d.id='kdn';d.className='kdn';d.setAttribute('role','note');
 d.innerHTML=`<b>${T('Parameter DAS belum lengkap')}</b><span>${T('Isi Luas DAS, Panjang sungai, Kemiringan, dan Lc di kartu Parameter DAS serta CN di kartu Nilai CN (tab 3), atau impor batas DAS (KML/KMZ) di langkah 1 lalu hitung di langkah 3.')}</span>`;p2.prepend(d)}
// Judul laporan dan peta bawaan menyebut "DAS Way Apu": diganti nama pekerjaan ini
const JUDUL={rpt:rpDefTitle,rpte:rpDefTitleEn,rct:rcDefTitle,pltit:()=>PG.pl.title,plnm:()=>PG.pl.das};
const LAMA=Object.fromEntries(Object.entries(JUDUL).map(([k,f])=>[k,f()]));
function judul(){const p=P()&&P().current(),nm=((p&&p.name)||'').trim()||'DAS';PG.pl.das=nm;PG.pl.title='Peta '+nm;
 for(const k of ['rpt','rpte','rct']){const e=document.getElementById(k);if(e&&e.value===LAMA[k])e.value=JUDUL[k]()}}
// Pekerjaan kosong yang disimpan versi lama masih membawa nilai contoh yang tidak pernah diisi pengguna. Simpanan versi lama dikenali
// dari judul "DAS Way Apu" atau ketiga elevasi contoh; hanya nilai yang persis sama dengan contoh yang dilewati, sehingga isian pengguna
// (termasuk elevasi 100 m di versi ini) tetap. Parameter yang dihitung (A, L, S, Lc, CN) tidak disentuh.
function bersih(want){if(!on)return want;const w=Object.assign({},want),v=k=>String(want['#'+k]),buang=k=>delete w['#'+k];
 const jd=Object.keys(LAMA).filter(k=>v(k)===LAMA[k]&&JUDUL[k]()!==LAMA[k]),el=v('eH')==='520'&&v('eM')==='312'&&v('eD')==='96';if(!jd.length&&!el)return want;
 jd.forEach(buang);if(el)ELEV.forEach(buang);
 if(['-3.5','-3.561'].includes(v('dalat')))buang('dalat');if(['100','312'].includes(v('daz')))buang('daz');return w}
// Dipanggil project.js sebelum berkas pekerjaan dipulihkan
function mulai(){if(on)return;on=true;H.classList.add('kosong');
 try{GSALL=[];BC.use=false;BC.off={};if(typeof bcCompute==='function')bcCompute()}catch(e){console.warn('kosong st',e)}
 try{PG.polys=[];PG.rivers=[];PG.msg='';PG.outlet=null}catch(_){}
 // koordinat sel bawaan Way Apu tidak boleh ikut terpasang pada berkas GPM pengguna yang nama titiknya sama
 try{Object.keys(GPMB).forEach(k=>delete GPMB[k])}catch(_){}
 try{PG.coords={}}catch(_){}
 [...DASK,...ELEV].forEach(k=>{const e=document.getElementById(k);if(e)e.value=''});
 judul();{const n=document.getElementById('dasnote');if(n)n.remove()}
 try{R=computeR()}catch(_){}
 for(const f of ['render','calc','renderExp','renderBC','pgRender','hubRender']){try{if(typeof window[f]==='function')window[f]()}catch(e){console.warn('kosong',f,e)}}
 try{slCalc()}catch(_){}
 dasNote();perbarui();
 // kartu alur (#flow) dan chip ringkasan masih berisi angka contoh: disembunyikan di tab yang terkunci
 try{new MutationObserver(tabKunci).observe(document.querySelector('main')||document.body,{subtree:true,attributes:true,attributeFilter:['class']})}catch(_){}}
async function keContoh(){const p=P()&&P().current();if(!p)return;const meta=Object.assign({},p.meta||{},{awal:'contoh'});await P().updateMeta(p.id,{meta});location.reload()}
// status impor GPM: deret contoh yang masih dipegang mesin hitung ditampilkan sebagai "Belum diimpor"
const asli=window.impStat;
if(typeof asli==='function')window.impStat=function(k){const S=asli.apply(this,arguments);if(on&&k==='gpm'&&S&&S.s==='def')return{s:'none',t:T('Belum diimpor (pekerjaan dimulai kosong)')};return S};
const hr=window.hubRender;
if(typeof hr==='function')window.hubRender=function(){const r=hr.apply(this,arguments);perbarui();return r};
// tombol "Pakai data contoh" (GPM / stasiun) di pekerjaan kosong = ganti seluruh pekerjaan ke data contoh
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#rst,#rg2,[data-kg="contoh"]');if(!t||!on)return;e.preventDefault();e.stopImmediatePropagation();
 HidroDialog.tanya(T('Pakai data contoh Way Apu untuk pekerjaan ini? Data GPM, stasiun, dan batas DAS contoh akan dipakai selama belum ada berkas Anda sendiri.'),{ok:T('Pakai data contoh')}).then(ya=>{if(ya&&on)keContoh()})},true);
document.addEventListener('input',e=>{if(DASK.includes(e.target.id))perbarui()},true);
document.addEventListener('change',e=>{if(DASK.includes(e.target.id))setTimeout(perbarui,0)},true);
window.HidroKosong={mulai,bersih,blok,aktif:()=>on,perbarui,isKosong};
})();
