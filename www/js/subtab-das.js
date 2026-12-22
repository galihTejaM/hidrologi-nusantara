// ===== Tab 3 bagian A: Karakteristik DAS 3.1–3.4 sebagai kartu terpisah yang ringkas (Des 2026, permintaan pengguna) =====
// PR 98/99 sempat menjadikannya satu kartu bersubtab berkelompok; pengguna bingung dan minta kembali ke kartu berurutan
// "tetapi lebih ringkas per subtab". Kartu, id isian, dan nomor subbab tidak berubah. Keterangan panjang tiap kartu dilipat
// ke "Keterangan". Tetap ada: peringatan wajib sub-DAS + "Bagi otomatis jadi sub-DAS" (3.1), pintasan peta (3.1),
// ringkasan Qp desain model sub-DAS (3.3).
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
// judul kartu (awal teks h2) → id kartu
const TAB=[['Batas DAS, sungai','Batas Sub-DAS','sdb'],['Nilai CN','CN','sdcn'],['Parameter DAS untuk hidrograf','Parameter DAS','dasbox'],['Tanpa data debit: GIUH','GIUH (Ct, Cp)','giuhbox']];
const LIP={sdb:[':scope>.sub',':scope>.nt',':scope>.sm'],rivcard:[':scope>.sub',':scope>.sm:not(.rvsrc)'],sdcn:[':scope>.sub'],dasbox:[':scope>.sub','#dasnote']};
const num=id=>{const e=$(id);return e&&e.value!==''?+e.value:NaN};
// kartu GIUH (giuh.js) bisa muncul sesaat setelah kartu lain; bila belum ada, subtabnya belum ditampilkan
function kartu(){const p=$('p6');if(!p)return null;const o=TAB.map(()=>null);
 p.querySelectorAll(':scope>.card').forEach(c=>{const h=c.querySelector(':scope>h2');if(!h)return;const k=(h.dataset.k||h.textContent.replace(/^\d+\.\d+\s*/,'')).trim();const i=TAB.findIndex(t=>k.startsWith(t[0]));if(i>=0&&!o[i])o[i]=c});
 if(!o[3]){const gb=$('giuhbox');if(gb&&gb.parentElement===p)o[3]=gb}
 return o.slice(0,3).every(Boolean)?o:null}
function subDas(){try{const P=(PG.polys||[]).filter(p=>p.on!==false&&p.area>0);return{n:P.length,A:P.reduce((a,p)=>a+p.area,0)}}catch(_){return{n:0,A:0}}}
// peringatan wajib sub-DAS di kartu 3.1 (kartu dibuka sekali bila DAS belum dibagi)
function wajib(c){let el=c.querySelector(':scope>.sdwj');const S=subDas();
 const h=S.n<2?`<b>Wajib sub-DAS.</b> <span>${S.n===1?'Batas DAS masih satu poligon.':'Batas DAS belum ada.'}</span> <span>Hujan efektif, tc, dan debit dihitung per sub-DAS agar beda CN dan jarak tiap bagian DAS terwakili.</span> <span>Impor KML/KMZ sub-DAS di 1.1, atau bagi otomatis dari DEM.</span><div class="mt"><button type="button" class="btn pri" data-sdbagi="1">Bagi otomatis jadi sub-DAS</button></div>`:'';
 if(!h){if(el)el.remove();c.__wj=0;return}
 if(!el){el=document.createElement('div');el.className='er sdwj';c.querySelector(':scope>h2').insertAdjacentElement('afterend',el)}if(el.__h!==h){el.__h=h;el.innerHTML=h}
 if(!c.__wj&&c.classList.contains('min')){c.__wj=1;buka(c)}}
function buka(c){if(!c||!c.classList.contains('min'))return;const h=c.querySelector(':scope>h2');if(h&&h.dataset.k&&typeof ccSet==='function')ccSet(h.dataset.k,false);c.classList.remove('min')}
// keterangan panjang dilipat (isi utuh tetap ada)
function lipat(c,id){const el=[];(LIP[id]||[]).forEach(s=>c.querySelectorAll(s).forEach(x=>{if(x.parentElement===c&&!el.includes(x))el.push(x)}));if(!el.length)return;
 let d=c.querySelector(':scope>details.sdket');if(!d){d=document.createElement('details');d.className='nrc sdket';d.innerHTML=`<summary>${id==='rivcard'?'Keterangan sungai dan DEM':'Keterangan'}</summary><div></div>`}el.forEach(x=>d.lastChild.appendChild(x));if(d.parentNode!==c||d.nextElementSibling)c.appendChild(d)}
// tabel panjang dilipat (Des 2026, "lebih ringkas per subbab"): daftar sub-DAS dan tabel parameter sungai di 3.1;
// bagian sungai utama (#rivcard, digabung ke 3.1 Des 2026) menampilkan satu baris angka utama dan profil memanjang. Buka/tutup diingat selama sesi.
const LBK={};
function lipatTabel(c,key,sel,judul){const el=[];c.querySelectorAll(sel).forEach(x=>{if(x.parentElement===c)el.push(x)});
 let d=c.querySelector(`:scope>details.sdlt[data-k="${key}"]`);if(!el.length&&!d)return;
 if(!d){d=document.createElement('details');d.className='nrc sdlt';d.dataset.k=key;d.innerHTML='<summary></summary><div></div>';d.open=!!LBK[key]}
 const sm=d.firstChild;if(sm.textContent!==judul)sm.textContent=judul;
 if(el.length){el[0].before(d);el.forEach(x=>d.lastChild.appendChild(x))}}
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('sdlt'))LBK[d.dataset.k]=d.open},true);
function ringkasSungai(c){let el=c.querySelector(':scope>.sdrs');const A=num('iA'),L=num('iL'),Lc=num('iLc'),S=num('iS');
 const h=isFinite(L)?`<span>Dipakai di hidrograf:</span> <span class="notr">A</span> <b>${g(A,2)}</b> km² · <span class="notr">L</span> <b>${g(L,2)}</b> km · <span class="notr">Lc</span> <b>${g(Lc,2)}</b> km · <span class="notr">S</span> <b>${g(S,5)}</b>`:'';
 if(!h){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.className='sdrs';c.querySelector(':scope>h3').after(el)}if(el.__h!==h){el.__h=h;el.innerHTML=h}}
function ringkas(K){const S=subDas();
 lipatTabel(K[0],'sub',':scope>.chtb,:scope>.sc','Daftar sub-DAS yang dihitung ('+S.n+')');
 const rv=$('rivcard');if(rv&&K[0].contains(rv)){lipatTabel(rv,'sungai',':scope>.chtb,:scope>.sc','Tabel parameter sungai');if(rv.querySelector('#rivsend'))ringkasSungai(rv)}}
// urutan akhir kartu 3.1: batas otomatis → sungai utama dan profil → Keterangan (delbox selalu disisipkan di akhir oleh delineasi.js)
function urutSungai(c){const rv=$('rivcard'),b=$('delbox');if(!rv||!b||!c.contains(rv)||!c.contains(b))return;const d=b.closest('.sddel')||b;if(d.compareDocumentPosition(rv)&Node.DOCUMENT_POSITION_PRECEDING)d.after(rv);lipat(rv,'rivcard');const k=c.querySelector(':scope>.sdket');if(k&&k.nextElementSibling)c.appendChild(k)}
// batas DAS/sub-DAS otomatis dilipat bila sub-DAS sudah ada (terbuka bila wajib dibagi atau sedang dipakai)
let DLB=null;function lipatDel(c){const el=$('delbox');if(!el||!c.contains(el))return;let d=el.parentElement;if(!(d&&d.classList.contains('sddel'))){d=document.createElement('details');d.className='nrc sddel';d.innerHTML='<summary>Batas DAS dan sub-DAS otomatis dari DEM</summary>';el.before(d);d.appendChild(el)}
 const S=subDas(),DL=window.HidroDelin||{};const buka=DLB!==null?DLB:(S.n<2||!!DL.res||!!DL.busy);if(d.open!==buka){d.__exp=buka;d.open=buka}}
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('sddel')&&d.open!==d.__exp){DLB=d.open;d.__exp=d.open}},true);
// ringkasan model sub-DAS di subtab Parameter DAS
function modelInfo(c){let el=c.querySelector(':scope>.sdmod');const L=typeof LAST!=='undefined'?LAST:null,D=L&&L.sd;
 const h=D?`<div class="ok"><b>Qp desain tab 5 memakai model sub-DAS:</b> <span>${D.n} sub-DAS, CN ${D.cnMin===D.cnMax?g(D.cnMin,1):g(D.cnMin,1)+'–'+g(D.cnMax,1)}.</span> <span>Nilai DAS utuh di bawah dipakai untuk pembanding lumped; Ct, Cp, n, λ, dan pola hujan berlaku untuk semua sub-DAS.</span><div class="mt"><button type="button" class="btn sg" data-goto="11|sbbox">Ubah per sub-DAS di <span class="notr sdnj" data-j="11|Model sub-DAS">${noJ(11,'Model sub-DAS','6.5')}</span></button></div></div>`
  :SDBEDA?`<div class="w"><b>Qp desain dihitung sebagai DAS utuh:</b> <span>luas DAS ${g(SDBEDA.A,2)} km², jumlah sub-DAS ${g(SDBEDA.As,2)} km² (beda lebih dari 2%).</span></div>`
  :`<div class="w">Qp desain masih dihitung sebagai DAS utuh karena DAS belum dibagi sub-DAS.</div>`;
 if(!el){el=document.createElement('div');el.className='sdmod';const h2=c.querySelector(':scope>h2');h2.insertAdjacentElement('afterend',el)}if(el.__h!==h){el.__h=h;el.innerHTML=h}}
// pintasan peta DAS di subtab Batas Sub-DAS (peta ada di 3.5 bagian B; permintaan pengguna Des 2026)
function petaBtn(c){let el=c.querySelector(':scope>.sdpeta');if(el)return;el=document.createElement('div');el.className='sdpeta';
 el.innerHTML=`<button type="button" class="btn sg" data-sdpeta="1"><span>Lihat peta DAS</span> <span class="notr">(<span class="sdnj" data-j="6|Sel GPM dan metode">3.5</span>)</span></button> <button type="button" class="btn sg" data-ui="globe">Buka peta layar penuh</button>`;
 const h2=c.querySelector(':scope>h2');h2.insertAdjacentElement('afterend',el)}
function nomor(){document.querySelectorAll('.sdnj').forEach(e=>{const [t,j]=e.dataset.j.split('|'),v=noJ(+t,j,'');if(v&&e.textContent!==v)e.textContent=v})}
function pasang(){try{nomor()}catch(_){}const p=$('p6'),K=PG.polys.length?kartu():null;if(!p||!K)return;
 if(!K[0].id)K[0].id='sdb';
 K.forEach((c,i)=>{if(c)lipat(c,TAB[i][2])});try{lipatDel(K[0]);urutSungai(K[0]);lipat(K[0],'sdb')}catch(_){}try{ringkas(K)}catch(e){console.warn(e)}
 try{petaBtn(K[0])}catch(e){console.warn(e)}try{wajib(K[0])}catch(e){console.warn(e)}try{modelInfo(K[2])}catch(e){console.warn(e)}}
window.HidroSdTab={pasang};
document.addEventListener('click',e=>{const bg=e.target.closest&&e.target.closest('[data-sdbagi]');if(bg){DLB=true;const K=kartu();if(K){buka(K[0]);pasang()}setTimeout(()=>{const d=$('delbox');if(d)d.scrollIntoView({block:'start',behavior:'smooth'})},80);return}
 if(e.target.closest&&e.target.closest('[data-sdpeta]')){const m=$('lfmap');if(m){buka(m.closest('.card'));
  setTimeout(()=>{m.scrollIntoView({block:'center',behavior:'smooth'});try{if(typeof LF!=='undefined'&&LF.map)LF.map.invalidateSize()}catch(_){}},60)}}},true);
// tabel CN/ringkasan sub-DAS ikut berubah saat isian/hitungan berubah
let T=0;const nanti=()=>{clearTimeout(T);T=setTimeout(()=>{try{pasang()}catch(_){}},120)};
document.addEventListener('change',nanti);
if(typeof window.calc==='function'){const a=window.calc;window.calc=function(){const r=a.apply(this,arguments);nanti();return r}}
const st=document.createElement('style');st.textContent=`
.sdwj,.sdwt{--sdr:#b91c1c;--sdk:#a16207}.sdwt{color:var(--sdk);font-weight:600}
.sdwj{margin:0 0 10px}.sdrs{margin:0 0 8px;font-size:14px;font-variant-numeric:tabular-nums;line-height:1.6}.sdlt{margin:6px 0 8px}.rivsec{margin-top:16px;padding-top:12px;border-top:1px solid var(--bd,#e5e7eb)}.rivsec>h3{font-size:15px;margin:0 0 4px}.rvsrc{margin:0 0 10px;font-size:14px;line-height:1.6}.sdmod,.sdpeta{margin-bottom:10px}.sdpeta{display:flex;flex-wrap:wrap;gap:6px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .sdwt{--sdk:#fcd34d}}
:root[data-theme="dark"] .sdwt{--sdk:#fcd34d}`;document.head.appendChild(st);
})();
