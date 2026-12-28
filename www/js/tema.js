// ===== Tema: Cerah / Gelap / Ikuti sistem =====
// Aturan gelap di app.css ditulis di dalam @media (prefers-color-scheme:dark). Untuk memaksa tema,
// teks media aturan itu diganti: "all" (selalu gelap: min-width:0px) atau syarat yang tak pernah terpenuhi.
(function(){
'use strict';
const KEY='hidro-tema',Q='(prefers-color-scheme:dark)';
const get=()=>localStorage.getItem(KEY)||'sistem';
const REG=new Set();
function rules(){const out=REG;for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(_){continue}
 const walk=list=>{for(const r of list){if(r.media&&r.cssRules){if(out.has(r))continue;if(/prefers-color-scheme:\s*dark/.test(r.media.mediaText))out.add(r);else walk(r.cssRules)}}};walk(rs)}return [...out]}
const ORIG=new WeakMap();
function apply(){const m=get(),h=document.documentElement;
 rules().forEach(r=>{if(!ORIG.has(r))ORIG.set(r,r.media.mediaText);const o=ORIG.get(r);
  const nt=m==='sistem'?o:o.replace(/\(\s*prefers-color-scheme:\s*dark\s*\)/g,m==='gelap'?'(min-width:0px)':'(min-resolution:99999dppx)');if(r.media.mediaText!==nt)r.media.mediaText=nt});
 if(m==='sistem')h.removeAttribute('data-theme');else h.setAttribute('data-theme',m==='gelap'?'dark':'light');
 h.style.colorScheme=m==='sistem'?'light dark':m==='gelap'?'dark':'light';
 const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=m==='gelap'||(m==='sistem'&&matchMedia(Q).matches)?'#0d1420':'#1d4ed8'}
function set(m){localStorage.setItem(KEY,m);apply();if(window.HidroGaya)HidroGaya.segar()}
document.addEventListener('DOMContentLoaded',apply);window.addEventListener('load',apply);
window.HidroTema={get,set,apply};
// Tampilan bersih (gaya kartu datar dan ringkas), bawaan aktif; dapat dimatikan di Setelan > Tampilan
if(localStorage.getItem('hidro-rapi')!=='0')document.documentElement.classList.add('rapi');
if(localStorage.getItem('hidro-kontras')==='1')document.documentElement.classList.add('kontras');
})();
