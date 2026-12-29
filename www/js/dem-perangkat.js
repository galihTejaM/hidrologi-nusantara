// ===== DEM hanya di perangkat: tampilan =====
// Berkas DEM (#dem kartu 1.1, #gndem kartu 10.4, #hldem kartu 10.5) tidak ikut ke cloud (cloud.js, dem-cloud.js). Di perangkat lain pekerjaan
// tetap terbuka dengan angka tersimpan; modul ini menandai DEM yang tidak ada dan menerima berkasnya.
// Berkas yang sama (nama dan ukuran cocok) dipasang lewat buka ulang pekerjaan, sehingga isian tersimpan dipulihkan apa adanya.
// Memasangnya langsung di layar akan mengisi ulang L, Lc, S sub-DAS dari DEM dan menimpa angka pengguna.
(function(){
'use strict';
const KUNCI=['dem','gndem','hldem'],LEPAS='hidro-dem-lepas',P=()=>window.HidroProyek,$=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let H={},id0=null,lewat=null,urut=0;// H = {kunci: {name, size, last}} DEM pekerjaan terbuka yang tidak ada di perangkat ini
const ADA='DEM ada di perangkat lain.';

// keterangan berkas yang tidak ada: dari catatan r.kurang, tandanya "nama:ukuran:waktu", atau daftar nama pekerjaan
function dari(p,k,r){const nm=((p.files||{})[k]||[])[0];if(!(p.order||[]).includes(k)||!nm&&!(r&&r.kurang&&r.kurang.length)||r&&r.files.length)return null;
 const f=r&&r.kurang&&r.kurang[0]||{},m=/^(.*):(\d+):(\d+)$/.exec(String(r&&r.asal||'').split('|')[0])||[];
 return{name:f.name||m[1]||nm,size:f.size===undefined?m[2]===undefined?undefined:+m[2]:f.size,last:f.last||+m[3]||0,type:f.type||'',asal:r&&r.asal||''}}
async function periksa(){const n=++urut,p=P()&&P().current(),O={};if(p)for(const k of KUNCI)if((p.order||[]).includes(k)){try{const x=dari(p,k,await P().fileGet(p.id+'|'+k));if(x)O[k]=x}catch(_){}}
 if(n!==urut)return;const sama=JSON.stringify(O)===JSON.stringify(H);H=O;id0=p?p.id:null;if(!sama)gambar()}
const kurang=k=>{const p=P()&&P().current();return p&&p.id===id0&&H[k]||null};
// DEM kartu 10.4/10.5 yang masih ditunggu. Bila pengguna memilih menghitung tanpa DEM itu, tidak ditunggu lagi di perangkat ini.
const cap=k=>id0+'|'+k+'|'+H[k].name+H[k].size,lepasan=()=>{try{return JSON.parse(localStorage.getItem(LEPAS)||'[]')}catch(_){return[]}};
const harap=k=>kurang(k)&&!lepasan().includes(cap(k))?H[k]:null;
// true = boleh menghitung (DEM ada, tidak dipakai, atau pengguna setuju tanpa DEM itu)
async function bolehHitung(k){if($(k).files.length||!harap(k))return true;
 if(!await HidroDialog.tanya('DEM sendiri ada di perangkat lain. Hitung dengan elevasi dari internet?',{ok:'Hitung'}))return false;
 localStorage.setItem(LEPAS,JSON.stringify(lepasan().concat(cap(k)).slice(-50)));return true}

// ---------- tampilan ----------
const ket=k=>{const x=kurang(k);return x?`<span>${ADA}</span> <span>Pilih berkasnya di sini bila ingin menggunakannya di perangkat ini:</span> <b class="notr demnm">${esc(x.name)}</b>`:''};
function gambar(){for(const k of ['gndem','hldem']){const f=$(k)&&$(k).closest('.fld');if(!f)continue;let e=f.querySelector('.demkt');const h=ket(k);
  if(!e){if(!h)continue;e=document.createElement('div');e.className='w demkt';f.appendChild(e)}e.hidden=!h;e.innerHTML=h;if(h){const d=f.closest('details');if(d)d.open=true}}
 document.dispatchEvent(new Event('hidro-dem'));
 try{if(typeof hubRender==='function')hubRender();if(typeof pgRender==='function')pgRender();if(typeof sbRe==='function')sbRe();if(window.HidroGiuh)HidroGiuh.render(true)}catch(e){console.error(e)}}
// catatan di kartu yang nilainya bergantung pada DEM
const catatan=t=>kurang('dem')?`<div class="w mt demct"><span>${ADA}</span> <span>${t}</span></div>`:'';

// ---------- berkas dipilih ----------
// Dipasang di window supaya berjalan sebelum penyimpan (project.js) dan pembaca DEM (inti.js)
window.addEventListener('change',e=>{const t=e.target,k=t&&t.id;if(!KUNCI.includes(k)||!t.files||!t.files.length||P().memulihkan())return;
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});// DEM hanya ada di sini: browser diminta tidak menghapusnya sendiri
 const x=kurang(k);if(!x||lewat===k){lewat=null;return}e.stopImmediatePropagation();terima(t,k,x)},true);
async function terima(t,k,x){const f=t.files[0],p=P().current();
 if(f.name===x.name&&(x.size===undefined||f.size===x.size)){
  await P().save();await P().filePut({k:p.id+'|'+k,files:[{name:f.name,type:f.type||x.type,last:x.last||f.lastModified,blob:f}]});P().open(p.id);return}
 if(await HidroDialog.tanya('Berkas ini bukan DEM yang digunakan pekerjaan ini. Angka sub-DAS dan hasil perhitungan dapat berubah. Tetap gunakan?',{ok:'Tetap gunakan'})){
  lewat=k;delete H[k];t.dispatchEvent(new Event('change',{bubbles:true}));gambar()}
 else t.value=''}
// "Kembalikan nilai awal" menghitung ulang L, Lc, S sub-DAS; tanpa DEM hasilnya lain dari nilai semula
let setuju=false;
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#sbreset');if(!b||setuju||!kurang('dem'))return;e.stopImmediatePropagation();e.preventDefault();
 if(!await HidroDialog.tanya('DEM ada di perangkat lain. Tanpa DEM, nilai awal sub-DAS akan berbeda dari semula dan Qp dapat berubah. Lanjutkan?',{ok:'Lanjutkan',bahaya:true}))return;
 const c=$('sbreset');if(!c)return;setuju=true;try{c.click()}finally{setuju=false}setTimeout(()=>P().save(),400)},true);

document.addEventListener('hidro-bar',periksa);
window.HidroDemPerangkat={kurang,harap,bolehHitung,catatan,ket,periksa};
if(P()&&P().current())periksa();
})();
