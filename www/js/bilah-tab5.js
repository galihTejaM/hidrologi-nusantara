// ===== Bilah pilihan cepat tab 5: pilihan diletakkan dekat hasilnya =====
(function(){const st=document.createElement('style');st.textContent=`.qbar{position:sticky;top:6px;z-index:30;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-end;margin:0 0 12px;padding:10px 14px;border:1px solid var(--glb,var(--bd));border-radius:14px;background:var(--sf,#fff);box-shadow:0 4px 14px rgba(0,0,0,.08)}
.qbar .fld{margin:0;min-width:150px;flex:0 1 240px}.qbar .fld small{display:none}.qbar .qbt{font-size:12px;font-weight:700;color:var(--mu);width:100%;margin-bottom:-4px;letter-spacing:.02em}
.qbar .qbi{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12.5px;flex:1 1 260px}.qbar .qbi span b{font-weight:700}
.qbar .btn{padding:2px 9px!important;font-size:11.5px!important;margin:0 0 0 4px!important;box-shadow:none}.qbar .qbt{margin-bottom:-6px}
@media (max-width:640px){.qbar{position:static}}`;document.head.appendChild(st)})();
// Hitungan memakai durasi 1–24 jam bulat (calc di hidrograf.js); isian di luar itu diberi keterangan, tidak diubah
function tdBatas(isi,pakai,tetap){const s=document.querySelector('#iTd~small');if(!s)return;const beda=!tetap&&isi>=1&&isi!==pakai,h=!beda?'1–24 jam':`<b>Isian ${f(isi,isi%1?1:0)} jam dihitung sebagai ${pakai} jam.</b>`+(isi>24?' <span>Untuk hujan lebih lama, pilih pola PSA-007 48 atau 72 jam.</span>':'');
 if(s.__h===h)return;s.__h=h;s.innerHTML=h;s.classList.toggle('ingat',beda)}
function qbInfo(){const el=document.getElementById('qbi');if(!el)return;const m=($('#iM')||{}).value,hy=($('#iHy')||{}).value,td=($('#iTd')||{}).value;
 const pt=typeof tpPat==='function'?tpPat(hy,+td||6):null,pn={td:'Mononobe + ABM',m24:'Mononobe (IDF 24 jam)',tani:'Tanimoto 8 jam',scs2:'SCS Tipe II 24 jam',unif:'Seragam',emp:'Empiris'}[hy]||(pt?pt.nm+(pt.dur===24&&/^scs/.test(hy)?' (24 jam)':''):hy),fx=TDFIX.includes(hy),tp=Math.max(1,Math.min(24,Math.round(+td)||1));tdBatas(+td,tp,fx);
 const h=`<span>Metode: <b>${esc(ML[m]||m||'-')}</b></span><span>Pola: <b>${esc(pn)}</b>${fx?'':`, durasi <b>${tp} jam</b>`}</span>`;if(el.__h!==h){el.__h=h;el.innerHTML=h}}
(function(){const p2=document.getElementById('p2');if(!p2||document.getElementById('qbar'))return;
 p2.insertAdjacentHTML('afterbegin','<div class="qbar" id="qbar"><div class="qbt">PILIHAN PERHITUNGAN (tetap terlihat saat menggulir)</div><div id="qbf" style="display:contents"></div><div class="qbi" id="qbi"></div></div>');
 const qf=document.getElementById('qbf');['iT','iPa'].forEach(id=>{const e=document.getElementById(id);if(e&&e.closest('.fld'))qf.appendChild(e.closest('.fld'))});
 // sisa isian bagian 2 di Parameter DAS disimpan tersembunyi, diganti petunjuk letak pilihan
 const m=document.getElementById('iM'),sec=m&&m.closest('section.dsec');if(sec){const dg=sec.querySelector('.dg');if(dg){const hold=document.createElement('div');hold.hidden=true;hold.id='qbhold';[...dg.children].forEach(c=>hold.appendChild(c));dg.replaceWith(hold);
  // bagian 2 kini hanya berisi isian tersembunyi: seluruh bagian disembunyikan (pilihan ada di bilah atas, 4.9, dan 5.2)
  sec.style.display='none';sec.dataset.kosong='1'}}
 const o=document.getElementById('out');if(o)new MutationObserver(qbInfo).observe(o,{childList:true});document.addEventListener('change',e=>{if(['iM','mrM','iHy','iTd','iT'].includes(e.target.id))setTimeout(qbInfo,0)});document.addEventListener('input',e=>{if(e.target.id==='iTd')setTimeout(qbInfo,0)});qbInfo()})();
