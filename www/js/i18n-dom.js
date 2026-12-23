// ===== Terjemahan isi modul analisa (tahap 2) =====
// Modul app-*.js menulis teks bahasa Indonesia langsung ke HTML. Berkas ini menerjemahkan teks yang tampil
// (node teks + atribut placeholder/title/aria-label) memakai kamus data/i18n-analisa.js.
// Angka di dalam teks diganti '#' untuk mencari kunci, lalu dikembalikan sesuai urutan (#1, #2 … untuk urutan lain).
// Teks yang tidak ada di kamus (nama pekerjaan, nama berkas, data pengguna) dibiarkan apa adanya.
(function(){
'use strict';
const I=window.HidroI18n;if(!I||I.lang==='id')return;
const IX={en:0,zh:1,ja:2}[I.lang];if(IX==null)return;
const SRC=window.HIDRO_I18N_ANALISA||{};
const NUM=/(?:(?<=\bke-)|(?<![\w.,\-−]))[-−]?\d+(?:[.,]\d+)*(?!\w)/g; // angka berdiri sendiri; Q80, FAO-56, P24 tetap teks
const D=new Map();for(const k in SRC){const v=SRC[k][IX];if(v)D.set(k,v)}
const cache=new Map();
function tr(s){if(!s||!/[A-Za-z]/.test(s))return null;if(cache.has(s))return cache.get(s);
 const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/),core=m[2].replace(/\s+/g,' ');let out=null;
 const direct=D.get(core);
 if(direct)out=direct;
 else{const nums=core.match(NUM)||[];if(nums.length){const k=core.replace(NUM,'#'),v=D.get(k);if(v){let i=0;out=v.replace(/#(\d)?/g,(_,n)=>n?(nums[+n-1]??''):(nums[i++]??''))}}}
 const r=out&&out!==core?m[1]+out+m[3]:null;if(cache.size>20000)cache.clear();cache.set(s,r);return r}
const SKIP='script,style,[contenteditable],.notr,#pjbar .pjn';
const done=new WeakMap();
// Judul subbab (h2) menyimpan teks Indonesia aslinya di data-k sebelum diterjemahkan, karena urutan kartu (flowOrder),
// kelompok, dan status ringkas di kartu-ringkas.js mencocokkan judul Indonesia. Tanpa ini urutan tab 4 kacau di EN/ZH/JA.
function keepKey(p){const h=p.closest('h2');if(h&&!h.dataset.k&&typeof ccKey==='function'){const k=ccKey(h);if(k)h.dataset.k=k}}
function textNode(n){const p=n.parentElement;if(!p||p.tagName==='TEXTAREA'||p.closest(SKIP))return;const v=n.nodeValue;if(done.get(n)===v)return;const r=tr(v);if(r!=null){keepKey(p);n.nodeValue=r;done.set(n,r)}else done.set(n,v)}
const ATTR=['placeholder','title','aria-label','label'];
// contoh isian beberapa baris: di kamus, baris baru dan tab ditulis \n dan \t
function attrs(el){for(const a of ATTR){const v=el.getAttribute&&el.getAttribute(a);if(!v)continue;const r=tr(v);if(r!=null)el.setAttribute(a,a==='placeholder'?r.replace(/\\n/g,'\n').replace(/\\t/g,'\t'):r)}}
function walk(root){if(root.nodeType===3)return textNode(root);if(root.nodeType!==1||root.closest&&root.closest(SKIP))return;attrs(root);
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:x=>x.nodeType===1&&x.matches(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 let x;while(x=w.nextNode()){if(x.nodeType===3)textNode(x);else attrs(x)}}
let q=new Set(),tm=0;
function flush(){tm=0;const s=q;q=new Set();for(const n of s)if(n.isConnected)walk(n)}
const mo=new MutationObserver(list=>{for(const m of list){if(m.type==='characterData')q.add(m.target);else if(m.type==='attributes')q.add(m.target);else m.addedNodes.forEach(n=>q.add(n))}
 // terjemahkan sebelum layar digambar ulang agar teks Indonesia tidak berkedip
 if(!tm){tm=1;queueMicrotask(flush)}});
function start(){walk(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR})}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
window.HidroI18nDom={tr,size:()=>D.size};
})();
