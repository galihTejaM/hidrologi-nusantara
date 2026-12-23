// ===== Tabel panjang diringkas =====
// Tabel hasil dengan lebih dari 8 baris ditampilkan 6 baris pertama dengan tombol "Lihat tabel lengkap".
// Tabel berisi isian (checkbox, input, pilihan) tidak diringkas, kecuali diberi data-ringkas (tabel sub-DAS). Status buka/tutup diingat per judul kartu.
(function(){'use strict';
const T=(s,v)=>window.T?window.T(s,v):s,MAKS=8,BUKA=new Set();
const kunci=sc=>{const c=sc.closest('.card,section');const h=c&&c.querySelector('h2,h3');const all=c?[...c.querySelectorAll('.sc')]:[];return (h?h.textContent.trim():'')+'#'+all.indexOf(sc)};
function proses(sc){if(sc.dataset.tc)return;const t=sc.querySelector('table');if(!t)return;sc.dataset.tc='1';
 const rows=t.tBodies.length?[...t.tBodies].reduce((a,b)=>a+b.rows.length,0):t.rows.length-1;
 if(rows<=MAKS||!sc.hasAttribute('data-ringkas')&&t.querySelector('input,select,textarea,button'))return;
 const k=kunci(sc),btn=document.createElement('button');btn.type='button';btn.className='tcbtn';
 const set=b=>{sc.classList.toggle('tcut',!b);btn.innerHTML=b?T('Ringkas tabel')+' <span aria-hidden="true">▴</span>':T('Lihat tabel lengkap · {n} baris',{n:rows})+' <span aria-hidden="true">▾</span>';btn.setAttribute('aria-expanded',b)};
 btn.addEventListener('click',()=>{const b=!sc.classList.contains('tcut');const nb=!b;if(nb)BUKA.add(k);else BUKA.delete(k);set(nb);if(!nb)sc.scrollIntoView({block:'nearest'})});
 sc.after(btn);set(BUKA.has(k))}
const run=()=>document.querySelectorAll('main .sc:not([data-tc])').forEach(proses);
let tm=0;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(run,60)}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
setTimeout(run,500);
})();
