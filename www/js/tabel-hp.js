// ===== Tabel di layar HP (penilaian kemudahan pakai, Des 2026) =====
// Di layar sempit (≤560 px) 46 dari 52 tabel tab 1–5 harus digeser ke samping, dan pada tabel kecil
// (mis. 3.1 Parameter | Nilai | Keterangan) kolom nilai sampai tidak terlihat.
// - Tabel kecil (≤4 kolom, ≤14 baris data, tanpa isian) yang tidak muat → daftar "nama: nilai" (kelas tkv).
// - Tabel lebar lainnya yang tidak muat → kolom pertama tetap terlihat saat digeser (kelas tsk).
// Keputusan diambil saat tabel tampil (lebar sebenarnya baru terukur ketika kartu terbuka).
(function(){'use strict';
const SEMPIT=560,MAXK=4,MAXB=14;
const sempit=()=>window.innerWidth<=SEMPIT;
function kepala(t){const h=t.tHead&&t.tHead.rows[0]||t.rows[0];return h&&[...h.cells].every(c=>c.tagName==='TH')?h:null}
function proses(t){if(t.dataset.hp)return;const sc=t.closest('.sc');if(!sc||!t.offsetParent)return;
 const lebar=sc.classList.contains('tcut')?sc.clientWidth:sc.clientWidth;if(!lebar)return;
 if(t.scrollWidth<=lebar+2){t.dataset.hp='muat';return}
 const h=kepala(t),isi=!!t.querySelector('input,select,textarea,button');
 const body=[...t.rows].filter(r=>r!==h),kol=h?h.cells.length:0;
 const kv=h&&!isi&&kol>=2&&kol<=MAXK&&body.length<=MAXB&&[...h.cells].every(c=>c.colSpan===1)&&body.every(r=>r.cells.length===kol&&[...r.cells].every(c=>c.colSpan===1));
 if(kv){const L=[...h.cells].map(c=>c.textContent.trim());body.forEach(r=>[...r.cells].forEach((c,i)=>{if(i){c.setAttribute('data-l',L[i]);if(c.textContent.trim().length>26)c.classList.add('tpj')}}));h.classList.add('tkvh');t.classList.add('tkv');t.dataset.hp='kv'}
 else{t.classList.add('tsk');t.dataset.hp='sk'}}
const run=()=>{if(!sempit())return;document.querySelectorAll('main .sc table:not([data-hp])').forEach(proses)};
let tm=0;const jadwal=()=>{clearTimeout(tm);tm=setTimeout(run,90)};
new MutationObserver(jadwal).observe(document.querySelector('main')||document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
addEventListener('resize',()=>{document.querySelectorAll('main table[data-hp="muat"]').forEach(t=>delete t.dataset.hp);jadwal()});
setTimeout(run,600);
window.HidroTabelHP={run};
})();
