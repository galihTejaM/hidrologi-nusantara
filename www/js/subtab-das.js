// ===== Tab 3: kartu Batas DAS, Nilai CN, dan Parameter DAS yang ringkas (Des 2026, permintaan pengguna) =====
// PR 98/99 sempat menjadikannya satu kartu bersubtab berkelompok; pengguna bingung dan minta kembali ke kartu berurutan
// "tetapi lebih ringkas per subtab". Tetap ada: peringatan wajib sub-DAS + "Bagi otomatis jadi sub-DAS" dan pintasan peta di kartu 3.1.
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
// judul kartu (awal teks h2) → id kartu
const TAB=[['Batas DAS dan sungai','sdb'],['Nilai CN','sdcn'],['Parameter DAS','dasbox']];
const num=id=>{const e=$(id);return e&&e.value!==''?+e.value:NaN};
function kartu(){const p=$('p6');if(!p)return null;const o=TAB.map(()=>null);
 p.querySelectorAll(':scope>.card').forEach(c=>{const h=c.querySelector(':scope>h2');if(!h)return;const k=(h.dataset.k||h.textContent.replace(/^\d+\.\d+\s*/,'')).trim();const i=TAB.findIndex(t=>k.startsWith(t[0]));if(i>=0&&!o[i])o[i]=c});
 return o.every(Boolean)?o:null}
function subDas(){try{const P=(PG.polys||[]).filter(p=>p.on!==false&&p.area>0);return{n:P.length,A:P.reduce((a,p)=>a+p.area,0)}}catch(_){return{n:0,A:0}}}
// peringatan wajib sub-DAS di kartu 3.1 (kartu dibuka sekali bila DAS belum dibagi)
function wajib(c){let el=c.querySelector(':scope>.sdwj');const S=subDas();
 const h=S.n<2?`<b>Wajib sub-DAS.</b> <span>${S.n===1?'Batas DAS masih satu poligon.':'Batas DAS belum ada.'}</span><div class="mt dlpil"><button type="button" class="btn pri" data-sdbagi="1">Bagi otomatis menjadi sub-DAS baru</button><button type="button" class="btn" data-dl="impor">Tetap menggunakan sub-DAS impor 1.1</button></div>`:'';
 if(!h){if(el)el.remove();c.__wj=0;return}
 if(!el){el=document.createElement('div');el.className='er sdwj';c.querySelector(':scope>h2').insertAdjacentElement('afterend',el)}if(el.__h!==h){el.__h=h;el.innerHTML=h}
 if(!c.__wj&&c.classList.contains('min')){c.__wj=1;buka(c)}}
function buka(c,satu){if(!c||!c.classList.contains('min'))return;const h=c.querySelector(':scope>h2'),y=h?h.getBoundingClientRect().top:0;if(h&&h.dataset.k&&typeof ccSet==='function')ccSet(ccSimpan(h.dataset.k,6),false);c.classList.remove('min');if(satu)ccSatu(c,y)}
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
 const h=isFinite(L)?`<span>Digunakan di hidrograf:</span> <span class="notr">A</span> <b>${g(A,2)}</b> km² · <span class="notr">L</span> <b>${g(L,2)}</b> km · <span class="notr">Lc</span> <b>${g(Lc,2)}</b> km · <span class="notr">S</span> <b>${g(S,5)}</b>`:'';
 if(!h){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.className='sdrs';c.querySelector(':scope>h3').after(el)}if(el.__h!==h){el.__h=h;el.innerHTML=h}}
function nilaiSungai(c){const A=num('iA'),L=num('iL'),v=(A>0?g(A,2)+' km²':'')+(L>0?' · L '+g(L,2)+' km':'');if(c.dataset.nilai!==v)c.dataset.nilai=v}
function ringkas(K){nilaiSungai(K[0]);const S=subDas();
 lipatTabel(K[0],'sub',':scope>.chtb,:scope>.sc','Daftar sub-DAS yang dihitung ('+S.n+')');
 const rv=$('rivcard');if(rv&&K[0].contains(rv)){lipatTabel(rv,'sungai',':scope>.chtb,:scope>.sc','Tabel parameter sungai');if(rv.querySelector('#rivsend'))ringkasSungai(rv)}}
// urutan akhir kartu 3.1: batas otomatis → sungai utama dan profil → Rincian (delbox selalu disisipkan di akhir oleh delineasi.js)
function urutSungai(c){const rv=$('rivcard'),b=$('delbox');if(!rv||!b||!c.contains(rv)||!c.contains(b))return;const d=b.closest('.sddel')||b;if(d.compareDocumentPosition(rv)&Node.DOCUMENT_POSITION_PRECEDING)d.after(rv);const k=c.querySelector(':scope>.rin');if(k&&k.nextElementSibling)c.appendChild(k)}
// batas DAS/sub-DAS otomatis dilipat bila sub-DAS sudah ada (terbuka bila wajib dibagi atau sedang dipakai)
let DLB=null;function lipatDel(c){const el=$('delbox');if(!el||!c.contains(el))return;let d=el.parentElement;if(!(d&&d.classList.contains('sddel'))){d=document.createElement('details');d.className='nrc sddel';d.innerHTML='<summary>Batas DAS dan sub-DAS otomatis dari DEM</summary>';el.before(d);d.appendChild(el)}
 const S=subDas(),DL=window.HidroDelin||{};const buka=DLB!==null?DLB:(S.n<2||!!DL.res||!!DL.busy);if(d.open!==buka){d.__exp=buka;d.open=buka}}
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('sddel')&&d.open!==d.__exp){DLB=d.open;d.__exp=d.open}},true);
// Parameter DAS: peringatan bila Qp desain belum memakai model sub-DAS; nilai DAS utuh terbuka sendiri selama masih dipakai
let DUB=null;function modelInfo(c){let el=c.querySelector(':scope>.sdmod');const D=typeof LAST!=='undefined'&&LAST&&LAST.sd;
 const h=D?'':SDBEDA?`<div class="w"><b>Qp desain dihitung sebagai DAS utuh:</b> <span>luas DAS ${g(SDBEDA.A,2)} km², jumlah sub-DAS ${g(SDBEDA.As,2)} km² (selisih lebih dari 2%).</span></div>`
  :`<div class="w">Qp desain masih dihitung sebagai DAS utuh karena DAS belum dibagi sub-DAS.</div>`;
 if(!el){el=document.createElement('div');el.className='sdmod';c.querySelector(':scope>.kk').after(el)}if(el.__h!==h){el.__h=h;el.innerHTML=h}
 const d=$('dasutuh'),buka=DUB!==null?DUB:!D;if(d&&d.open!==buka){d.__exp=buka;d.open=buka}
 // tanpa model sub-DAS nilai DAS utuh bukan pembanding, melainkan nilai yang dipakai
 const jd=D?'Nilai DAS utuh (pembanding)':'Nilai DAS utuh';if(d&&d.__jd!==jd){d.__jd=jd;d.firstElementChild.textContent=jd}const kk=c.querySelector(':scope>.kk'),jk=D?'Debit banjir dihitung per sub-DAS dari nilai pada tabel ini.':'Isi ukuran DAS untuk menghitung debit banjir.';if(kk.__jk!==jk){kk.__jk=jk;kk.textContent=jk}
 const gr=$('sbhasil');if(gr&&!D)gr.hidden=true;
 const n=$('dasnote');if(n)n.hidden=!!(typeof IMP!=='undefined'&&IMP.kml)}
document.addEventListener('toggle',e=>{const d=e.target;if(d.id==='dasutuh'&&d.open!==d.__exp){DUB=d.open;d.__exp=d.open}},true);
// pintasan peta DAS di subtab Batas Sub-DAS (peta ada di kartu Hujan wilayah; permintaan pengguna Des 2026)
function petaBtn(c){let el=c.querySelector(':scope>.sdpeta');if(el)return;el=document.createElement('div');el.className='sdpeta';
 el.innerHTML=`<button type="button" class="btn sg" data-sdpeta="1"><span>Lihat peta DAS</span> <span class="notr">(<span class="sdnj" data-j="6|Hujan wilayah">3.4</span>)</span></button> <button type="button" class="btn sg" data-ui="globe">Buka peta layar penuh</button>`;
 c.querySelector(':scope>.kk').after(el)}
// nomor kartu yang sama cukup dicari sekali per panggilan (17 sub-DAS memuat banyak rujukan yang sama; noJ menyusuri semua judul tab)
function nomor(){const ingat=new Map();document.querySelectorAll('.sdnj').forEach(e=>{const k=e.dataset.j;if(!ingat.has(k)){const [t,j]=k.split('|');ingat.set(k,noJ(+t,j,''))}const v=ingat.get(k);if(v&&e.textContent!==v)e.textContent=v})}
function pasang(){try{nomor()}catch(_){}{const d=$('dasbox');if(d)try{modelInfo(d)}catch(e){console.warn(e)}}const p=$('p6'),K=PG.polys.length?kartu():null;if(!p||!K)return;
 if(!K[0].id)K[0].id='sdb';
 try{lipatDel(K[0]);urutSungai(K[0])}catch(_){}try{ringkas(K)}catch(e){console.warn(e)}
 try{petaBtn(K[0])}catch(e){console.warn(e)}try{wajib(K[0])}catch(e){console.warn(e)}}
window.HidroSdTab={pasang,nomor};
document.addEventListener('click',e=>{const bg=e.target.closest&&e.target.closest('[data-sdbagi]');if(bg){DLB=true;const K=kartu();if(K){buka(K[0],true);pasang()}setTimeout(()=>{const d=$('delbox');if(d)d.scrollIntoView({block:'start',behavior:'smooth'})},80);return}
 if(e.target.closest&&e.target.closest('[data-sdpeta]')){const m=$('lfmap');if(m){buka(m.closest('.card'),true);
  setTimeout(()=>{m.scrollIntoView({block:'center',behavior:'smooth'});try{if(typeof LF!=='undefined'&&LF.map)LF.map.invalidateSize()}catch(_){}},60)}}},true);
// tabel CN/ringkasan sub-DAS ikut berubah saat isian/hitungan berubah
let T=0;const nanti=()=>{clearTimeout(T);T=setTimeout(()=>{try{pasang()}catch(_){}},120)};
document.addEventListener('change',nanti);
if(typeof window.calc==='function'){const a=window.calc;window.calc=function(){const r=a.apply(this,arguments);nanti();return r}}
const st=document.createElement('style');st.textContent=`
.sdwj,.sdwt{--sdr:#b91c1c;--sdk:#a16207}.sdwt{color:var(--sdk);font-weight:600}.sdok{color:var(--c3);font-weight:600}
.sdwj{margin:0 0 10px}.sdrs{margin:0 0 8px;font-size:14px;font-variant-numeric:tabular-nums;line-height:1.6}.sdlt{margin:6px 0 8px}.rivsec{margin-top:16px;padding-top:12px;border-top:1px solid var(--bd,#e5e7eb)}.rivsec>h3{font-size:15px;margin:0 0 4px}.rvsrc{margin:0 0 10px;font-size:14px;line-height:1.6}.sdmod,.sdpeta{margin-bottom:10px}.sdpeta{display:flex;flex-wrap:wrap;gap:6px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .sdwt{--sdk:#fcd34d}}
:root[data-theme="dark"] .sdwt{--sdk:#fcd34d}`;document.head.appendChild(st);
})();
