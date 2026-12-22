// ===== Agar aplikasi lebih responsif di HP =====
// Tampilan tab "2. Koreksi bias" (renderBC, ~0,8 detik CPU di desktop) hanya dibangun saat tab itu
// terlihat. Bila tab tersembunyi, pembangunan ditunda sampai tab dibuka. Hitungan tidak berubah:
// bcCompute() dan computeR() tetap dijalankan seperti biasa; yang ditunda hanya HTML-nya.
(function(){
'use strict';
const hidden=id=>{const e=document.getElementById(id);return !e||e.classList.contains('hid')};
const pend={};
function lazy(name,sec,tabIdx){const orig=window[name];if(typeof orig!=='function')return;
 window[name]=function(){if(hidden(sec)){pend[name]={orig,tabIdx,args:arguments};if(typeof hubRender==='function')setTimeout(hubRender,0);return}
  delete pend[name];return orig.apply(this,arguments)}}
const oBC=window.renderBC;lazy('renderBC','p4',4);
if(window.__bcPend){delete window.__bcPend;pend.renderBC={orig:oBC,tabIdx:4,args:[]}}
const oTab=window.tab;
if(typeof oTab==='function')window.tab=function(i){const r=oTab.apply(this,arguments);
 Object.keys(pend).forEach(k=>{const p=pend[k];if(p.tabIdx===+i){delete pend[k];const sec=document.getElementById('p'+i);
  if(sec&&!sec.childElementCount)sec.innerHTML='<div class="card lzload"><span class="lzspin"></span>'+(window.T?T('Memuat…'):'Memuat…')+'</div>';
  // beri kesempatan layar menggambar tab dulu (ketukan terasa langsung), baru bangun isinya
  requestAnimationFrame(()=>setTimeout(()=>{try{p.orig.apply(null,p.args)}catch(e){console.error(e)}},16))}});return r};
// perbarui baris ringkas (jumlah sub-DAS) setiap peta/DAS dibangun ulang
{const o=window.pgRender;if(typeof o==='function')window.pgRender=function(){const r=o.apply(this,arguments);try{window.subInfo&&subInfo()}catch(_){}return r}}
try{window.subInfo&&subInfo()}catch(_){}
// laporan/jurnal: bangun sekarang semua tampilan yang masih ditunda, supaya tabelnya ikut terbaca
function flush(){Object.keys(pend).forEach(k=>{const p=pend[k];delete pend[k];try{p.orig.apply(null,p.args)}catch(e){console.error(e)}})}
window.HidroLancar={pending:()=>Object.keys(pend),flush};
})();
