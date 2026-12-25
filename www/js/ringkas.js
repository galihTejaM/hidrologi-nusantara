// ===== Ringkas keterangan panjang =====
// Paragraf keterangan (.sub, .sm, .nt) yang lebih dari 2 baris dipendekkan; ketuk untuk membaca semuanya.
// Tab Readme (p5) dan isi tabel tidak diubah. Isi teks tidak dihapus, hanya dilipat.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
// Tampilan bersih: peringatan panjang (.w) juga dipendekkan menjadi 3 baris bila tidak berisi tombol/isian; kelas utuh = peringatan penting yang tidak dipendekkan
const SEL='main .sub, main .sm, main .nt, html.rapi main section .w';
let tm=0;
function pass(){tm=0;document.querySelectorAll(SEL).forEach(e=>{
 if(e.classList.contains('open')||e.closest('#p5,table,#flow,.flow,#home,#npf,.hub,.hubr,.utuh'))return;
 if(e.offsetParent===null)return;
 if(e.classList.contains('w')&&!e.classList.contains('rk')&&e.querySelector('button,input,select,a,ul,ol,table,details,svg:not(.ikw)'))return;
 const was=e.classList.contains('rk');if(!was){if(e.textContent.length<110)return;e.classList.add('rk')}
 const over=e.scrollHeight>e.clientHeight+2;if(!over){e.classList.remove('rk');return}
 e.dataset.more='… '+T('Selengkapnya')})}
function later(){if(!tm)tm=setTimeout(()=>requestAnimationFrame(pass),250)}
document.addEventListener('click',e=>{const r=e.target.closest&&e.target.closest('.rk');if(!r||e.target.closest('a,button,input,select,label'))return;r.classList.add('open')});
const go=()=>{const m=document.querySelector('main');if(!m)return setTimeout(go,100);new MutationObserver(later).observe(m,{childList:true,subtree:true});
 const nv=document.getElementById('nv');if(nv)nv.addEventListener('click',later);window.addEventListener('resize',later);later()};
go();
})();
