// ===== Jaga kotak isian saat kartu digambar ulang =====
// Mengubah satu angka bisa menggambar ulang seluruh kartu. Kotak yang baru diketuk ikut terganti, sehingga kursor hilang, papan ketik
// menutup, dan halaman melompat. Modul ini mencari kotak yang sama di kartu baru, mengembalikan kursor dan ketikan yang belum
// selesai, dan menahan kotak itu di tempatnya di layar. Tidak mengubah nilai isian maupun hitungan.
(function(){'use strict';
const main=document.querySelector('main');if(!main)return;
const TAHAN=1200,BATAS=8000,JENIS='input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=hidden]),select,textarea';
let kini=null,sampai=0,batas=0,raf=0,tm=0;
const sibuk=()=>/\b(booting|restoring)\b/.test(document.documentElement.className);
// tanda pengenal: id, atau atribut data-* dan urutannya di tab yang sama
const ciri=e=>e.tagName+[...e.attributes].filter(a=>/^data-/.test(a.name)).map(a=>a.name+'='+a.value).join('|');
function kunci(e){const s=e.closest('section[id]');if(e.id)return{id:e.id};if(!s)return null;const c=ciri(e);return{s:s.id,c,n:[...s.querySelectorAll(e.tagName)].filter(x=>ciri(x)===c).indexOf(e)}}
function cari(k){if(k.id)return document.getElementById(k.id);const s=document.getElementById(k.s);return s?[...s.querySelectorAll(k.c.match(/^[A-Z]+/)[0])].filter(x=>ciri(x)===k.c)[k.n]:null}
// ketikan apa adanya; kotak angka (angka-lokal.js) menyimpan "0," yang belum selesai di teksAngka
const isi=e=>e.teksAngka===undefined?e.value:e.teksAngka,isikan=(e,t)=>{if(e.teksAngka===undefined)e.value=t;else e.teksAngka=t};
const tampak=e=>e&&e.getClientRects().length>0;
function catat(e){const k=kunci(e);kini=k?{e,k,y:e.getBoundingClientRect().top,ketik:null}:null}
const lepas=()=>{sampai=batas=0;cancelAnimationFrame(raf);raf=0};
function pulih(){if(!kini||sibuk())return;let e=kini.e;
 if(!e.isConnected){e=cari(kini.k);if(!tampak(e))return;kini.e=e;
  const a=document.activeElement;if(!a||a===document.body){e.focus({preventScroll:true});if(kini.ketik!==null&&isi(e)!==kini.ketik){isikan(e,kini.ketik);e.__belum=true}}}
 if(tampak(e)){const d=e.getBoundingClientRect().top-kini.y;if(Math.abs(d)>1)window.scrollBy({top:d,behavior:'instant'})}}
function jaga(){raf=0;if(performance.now()>sampai)return;pulih();raf=requestAnimationFrame(jaga)}
// di HP lambat kartu selesai disusun jauh sesudah angka diubah, jadi penjagaan diperpanjang tiap kali isi tab masih berubah
function mulai(baru){if(!kini)return;const t=performance.now();if(baru)batas=t+BATAS;sampai=Math.min(t+TAHAN,batas);if(!raf)raf=requestAnimationFrame(jaga)}
// kotak yang diketuk dicatat sebelum isian lama mengirim perubahannya
document.addEventListener('pointerdown',e=>{lepas();const t=e.target.closest&&e.target.closest('main '+JENIS.split(',').join(',main '));if(t)catat(t)},true);
document.addEventListener('focusin',e=>{const t=e.target;if(!t.matches||!t.matches(JENIS)||!main.contains(t)||kini&&kini.e===t)return;catat(t)},true);
document.addEventListener('input',e=>{if(kini&&kini.e===e.target)kini.ketik=isi(e.target)},true);
// tinggi halaman ditahan sebentar supaya posisi gulir tidak terpotong saat kartu kosong sesaat
window.addEventListener('change',e=>{const t=e.target;if(t===(kini&&kini.e))kini.ketik=null;t.__belum=false;if(sibuk()||!main.contains(t))return;
 if(kini&&kini.e.isConnected)kini.y=kini.e.getBoundingClientRect().top;
 main.style.minHeight=main.offsetHeight+'px';clearTimeout(tm);tm=setTimeout(()=>{main.style.minHeight=''},TAHAN+100);mulai(true)},true);
// ketikan yang dipindahkan ke kotak baru tidak memicu "change" bawaan browser
document.addEventListener('focusout',e=>{const t=e.target;if(t.__belum&&t.isConnected){t.__belum=false;t.dispatchEvent(new Event('change',{bubbles:true}))}},true);
new MutationObserver(()=>{if(!kini||sibuk())return;if(kini.e.isConnected){if(performance.now()<batas)mulai();return}const a=document.activeElement;if(a&&a!==document.body&&a!==kini.e)return;pulih();mulai(!batas)}).observe(main,{childList:true,subtree:true});
// pengguna menggulir sendiri, atau papan ketik membuka/menutup: jangan ditahan
['wheel','touchmove'].forEach(n=>document.addEventListener(n,lepas,{passive:true,capture:true}));if(window.visualViewport)visualViewport.addEventListener('resize',lepas);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('nav,#bnav,button,summary')){lepas();kini=null}},true);
})();
