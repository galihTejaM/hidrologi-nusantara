// ===== Bilah pilihan cepat tab 5: pilihan diletakkan dekat hasilnya =====
(function(){const st=document.createElement('style');st.textContent=`.qbar{position:sticky;top:6px;z-index:30;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-end;margin:0 0 12px;padding:10px 14px;border:1px solid var(--glb,var(--bd));border-radius:14px;background:var(--sf,#fff);box-shadow:0 4px 14px rgba(0,0,0,.08)}
.qbar .fld{margin:0;min-width:150px;flex:0 1 240px}.qbar .fld small{display:none}
@media (max-width:640px){.qbar{position:static}}`;document.head.appendChild(st)})();
// Hitungan memakai durasi 1–24 jam bulat (calc di hidrograf.js); isian di luar itu diberi keterangan, tidak diubah
function tdBatas(isi,pakai,tetap){const s=document.querySelector('#iTd~small');if(!s)return;const beda=!tetap&&isi>=1&&isi!==pakai,h=!beda?'1–24 jam':`<b>Isian ${f(isi,isi%1?1:0)} jam dihitung sebagai ${pakai} jam.</b>`+(isi>24?' <span>Untuk hujan lebih lama, pilih pola PSA-007 48 atau 72 jam.</span>':'');
 if(s.__h===h)return;s.__h=h;s.innerHTML=h;s.classList.toggle('ingat',beda)}
// keterangan isian durasi mengikuti pola hujan yang dipilih
function tdSegar(){const td=($('#iTd')||{}).value;tdBatas(+td,Math.max(1,Math.min(24,Math.round(+td)||1)),TDFIX.includes(($('#iHy')||{}).value))}
(function(){const p2=document.getElementById('p2');if(!p2||document.getElementById('qbar'))return;
 p2.insertAdjacentHTML('afterbegin','<div class="qbar" id="qbar"><div id="qbf" style="display:contents"></div></div>');
 const qf=document.getElementById('qbf');{const e=document.getElementById('iT');if(e&&e.closest('.fld'))qf.appendChild(e.closest('.fld'))}
 qf.firstElementChild.insertAdjacentHTML('afterend',HidroHss.kartu());
 {const e=document.getElementById('iPa'),t=document.getElementById('parpmf');if(e&&t)t.appendChild(e.closest('.fld'))}// tabel 5.4 selalu memuat PMF, jadi CN-nya selalu terlihat di 5.2
 // sisa isian bagian 2 di kartu Parameter hidrograf disimpan tersembunyi, diganti petunjuk letak pilihan
 const m=document.getElementById('iM'),sec=m&&m.closest('section.dsec');if(sec){const dg=sec.querySelector('.dg');if(dg){const hold=document.createElement('div');hold.hidden=true;hold.id='qbhold';[...dg.children].forEach(c=>hold.appendChild(c));dg.replaceWith(hold);
  // bagian 2 kini hanya berisi isian tersembunyi: seluruh bagian disembunyikan (pilihan ada di bilah atas, 4.9, dan 5.2)
  sec.style.display='none';sec.dataset.kosong='1'}}
 const o=document.getElementById('out');if(o)new MutationObserver(()=>{tdSegar();HidroHss.segar()}).observe(o,{childList:true});document.addEventListener('change',e=>{if(['iHy','iTd'].includes(e.target.id))setTimeout(tdSegar,0)});document.addEventListener('input',e=>{if(e.target.id==='iTd')setTimeout(tdSegar,0)});tdSegar()})();
