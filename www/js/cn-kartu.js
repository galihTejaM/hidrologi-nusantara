// ===== Kartu "Nilai CN" (3.2): satu tempat mencari dan memakai CN (Des 2026, permintaan pengguna) =====
// Langkah 1 Sumber CN: isi manual (#iCN + kalkulator tabel CN) atau data impor (CN otomatis, berkas tutupan lahan dan jenis tanah).
// Langkah 2 Pemakaian: CN-DAS (satu nilai untuk semua sub-DAS) atau CN-sub-DAS (nilai sendiri tiap sub-DAS).
// Berkas ini hanya tampilan. Aturan pemilihan CN ada di HidroCnSub dan sbRows (sensitivitas-subdas.js).
// Pilihan disimpan di #cnsrc ('man'|'imp') dan #cnuse ('das'|'sub'). Kosong = belum pernah dipilih (semua pekerjaan lama): angka
// dihitung seperti semula dan pilihan yang tampil disimpulkan dari datanya, tanpa mengubah isian.
// Isian CN per sub-DAS di sini tanpa id/data-*, jadi tidak disimpan; yang disimpan tetap isian lama di tabel kartu Parameter DAS
// (tersembunyi, kunci "p11|k=CN&sb=n"), sehingga pekerjaan lama dan versi aplikasi lama tetap cocok.
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
const p6=$('p6'),man=$('cnman');if(!p6||!man)return;
const seg=(k,o)=>`<div class="seg cnseg">${o.map(([v,t])=>`<button type="button" class="btn sg" data-cnpilih="${k}|${v}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const A=document.createElement('section');A.className='dsec';A.id='cnlkh1';
A.innerHTML=`<h3><span class="dn">1</span><span>Sumber CN</span></h3>${seg('cnsrc',[['man','Isi manual'],['imp','Data impor']])}<input type="hidden" id="cnsrc" value=""><input type="hidden" id="cnuse" value=""><div class="cnpan" data-p="man"></div><div class="cnpan" data-p="imp"></div>`;
const B=document.createElement('section');B.className='dsec';B.id='cnlkh2';
B.innerHTML=`<h3><span class="dn">2</span><span>Penggunaan CN</span></h3>${seg('cnuse',[['das','CN-DAS'],['sub','CN-sub-DAS']])}<div class="cnhasil" role="status"></div><div class="sdcnt"></div>`;
A.querySelector('[data-p="man"]').appendChild(man);
const isi=B.querySelector('.sdcnt'),hasil=B.querySelector('.cnhasil'),titip=document.createElement('div');titip.hidden=true;document.body.appendChild(titip);

const petaCN=()=>{const R=typeof CNC!=='undefined'?CNC:null;if(!R||!R.both)return NaN;return R.slope?R.tot.cns:R.tot.cn};
function baris(){try{return typeof LAST!=='undefined'&&LAST&&sdAktif()?sbRows().map((r,i)=>({r,i})).filter(o=>o.r.on&&o.r.A>0):[]}catch(_){return[]}}
const punya=o=>o.r.cnEd||o.r.cnSrc==='peta';
// pilihan yang tampil: pilihan pengguna, atau disimpulkan dari data bila belum pernah dipilih
const sumber=()=>HidroCnSub.sumber()||(PG.lc||PG.soil||typeof CNA!=='undefined'&&CNA.st!=='idle'?'imp':'man');
const pakai=K=>K.length<2?'das':HidroCnSub.pakai()||(K.some(punya)?'sub':'das');
const cnDas=()=>{const e=$('iCN');return e&&e.value!==''?+e.value:NaN};
// CN yang dipakai Qp desain: satu angka atau rentang antar sub-DAS
function nilai(){const K=baris();if(K.length<2)return g(cnDas());const c=K.map(o=>o.r.CN),a=Math.min(...c),b=Math.max(...c);return a===b?g(a):g(a)+'–'+g(b)}

const asal=r=>r.cnLama?'nilai lama':r.cnEd?'diketik':r.cnSrc==='peta'?'peta':'CN DAS';
const tulis=(el,h)=>{if(el.__h!==h){el.__h=h;el.innerHTML=h;return true}return false};
// Tabel dibuat sekali, lalu hanya nilainya yang diperbarui, agar kursor tidak hilang saat mengisi baris demi baris
function tabel(K){const ket=K.filter(o=>!punya(o)).length,ketik=K.filter(o=>o.r.cnEd&&!o.r.cnLama).length;
 const baru=tulis(isi,`<div class="cnkt"></div><div class="sc mt"><table><tr><th style="text-align:left">Sub-DAS</th><th>Luas (km²)</th><th>CN</th><th>Sumber</th></tr>${K.map(o=>`<tr><td style="text-align:left">${esc(o.r.nm)}</td><td>${g(o.r.A,2)}</td><td><input type="number" inputmode="decimal" step="any" min="1" max="100" class="cnin" aria-label="CN ${esc(o.r.nm)}"></td><td></td></tr>`).join('')}</table></div><div class="cnkb"></div>`);
 if(baru)isi.__i=K.map(o=>o.i);
 tulis(isi.querySelector('.cnkt'),`<div class="sm"><b>CN digunakan per sub-DAS</b> <span>(AMC II; hujan efektif dihitung di tiap sub-DAS).</span>${ket?` <span class="sdwt">${ket} sub-DAS belum punya CN sendiri dan menggunakan CN DAS ${g(cnDas())} [data perlu dilengkapi].</span> <span>Isi kolom CN pada tabel di bawah.</span>`:''}</div>${HidroCnSub.html(K.map(o=>o.r))}`);
 [...isi.querySelectorAll('.cnin')].forEach((e,k)=>{const r=K[k].r,v=String(r.CN);if(e!==document.activeElement&&e.value!==v)e.value=v;const s=e.closest('tr').cells[3],t=asal(r);if(s.__t!==t){s.__t=t;s.textContent=t}});
 tulis(isi.querySelector('.cnkb'),ketik?`<button type="button" class="btn sg mt" data-cnlepas="1">Hapus CN yang diketik (${ketik})</button>`:'')}
function perbarui(){const S=sumber(),K=baris(),U=pakai(K),imp=S==='imp',kc=$('sdcn'),kv=nilai();if(kc){const ada=kv!=='-';kc.dataset.nilai=ada?kv+(U==='sub'?' (tiap sub-DAS)':' (CN DAS)'):'CN belum diisi';if(ada)delete kc.dataset.nilaiW;else kc.dataset.nilaiW='1'}
 A.querySelectorAll('.cnpan').forEach(e=>{e.hidden=e.dataset.p!==S});
 document.querySelectorAll('#cnlkh1 [data-cnpilih],#cnlkh2 [data-cnpilih]').forEach(b=>{const [k,v]=b.dataset.cnpilih.split('|'),on=v===(k==='cnsrc'?S:U);if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',on);if(k==='cnuse'&&v==='sub'&&b.disabled!==K.length<2)b.disabled=K.length<2});
 if(U==='sub')tabel(K);
 else tulis(isi,K.length<2?'<div class="sm"><span>DAS belum dibagi sub-DAS, sehingga satu CN digunakan untuk seluruh DAS.</span></div>'
  :`<div class="sm"><span>Satu CN digunakan untuk ${K.length} sub-DAS.</span>${HidroCnSub.pakai()?'':' <span>Beda CN antar sub-DAS belum terwakili [data perlu dilengkapi].</span> <span>Pilih CN-sub-DAS pada kartu ini.</span>'}</div>`);
 const L=typeof LAST!=='undefined'?LAST:null,c=nilai();
 tulis(hasil,c==='-'?'<div class="w"><span>CN belum diisi [data perlu dilengkapi].</span> <span>Isi CN pada kartu ini.</span></div>'
  :`<span>CN digunakan:</span> <b class="notr">${c}</b> <span>${U==='sub'?'(tiap sub-DAS)':imp&&isFinite(petaCN())&&Math.abs(cnDas()-petaCN())<0.06?'(rata-rata peta)':'(CN DAS)'}</span>${L&&isFinite(L.mS)?`<br><span>Qp desain HSS SCS,</span> <span class="notr">${L.isPMF?'PMF':'T = '+f(L.Tk,L.Tk%1?2:0)}</span>${L.isPMF?'':' <span>tahun:</span>'} <b class="notr">${g(L.mS)} m³/s</b>`:''}${imp&&!isFinite(petaCN())?'<div class="w mt">CN dari data impor belum dapat dihitung, sementara menggunakan CN yang diisi manual.</div>':''}`)}

// p6 digambar ulang lewat innerHTML oleh pgRender: panel dititipkan dulu, lalu dipasang lagi di kartu yang baru
function pasang(){const c=$('sdcn'),a=c&&c.querySelector('#cnl1'),b=c&&c.querySelector('#cnl2');
 if(a&&b){a.appendChild(A);b.appendChild(B);const i=c.querySelector(':scope>.cnimp');if(i)A.querySelector('[data-p="imp"]').replaceChildren(i)}else{p6.appendChild(A);p6.appendChild(B)}
 try{perbarui()}catch(e){console.warn(e)}}
if(typeof window.pgRender==='function'){const asli=window.pgRender;window.pgRender=function(){titip.append(A,B);try{return asli.apply(this,arguments)}finally{pasang()}}}
let T=0;const nanti=()=>{clearTimeout(T);T=setTimeout(()=>{try{perbarui()}catch(e){console.warn(e)}},80)};
if(typeof window.calc==='function'){const asli=window.calc;window.calc=function(){const r=asli.apply(this,arguments);nanti();return r}}
document.addEventListener('change',e=>{const t=e.target;
 if(t.classList&&t.classList.contains('cnin')){const i=isi.__i[[...isi.querySelectorAll('.cnin')].indexOf(t)],r=SB.rows&&SB.rows[i],v=+t.value;
  if(r&&v>=1&&v<=100){HidroCnSub.isi(r,i,v);sbRe();sdUlang()}else if(r)t.value=r.CN}
 nanti()});
const atur=(id,v)=>{const e=$(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
let manual=null;// CN manual terakhir, dikembalikan bila pengguna kembali dari Data impor (selama sesi)
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cnpilih],[data-cnlepas]');if(!t)return;
 if(t.dataset.cnlepas){HidroCnSub.lepas();sbRe();sdUlang();return}
 if(t.getAttribute('aria-pressed')==='true')return;const [k,v]=t.dataset.cnpilih.split('|');atur(k,v);
 if(k==='cnsrc'){const c=v==='imp'?petaCN():manual;if(v==='imp')manual=$('iCN').value;if(c!==null&&c!==''&&isFinite(c))atur('iCN',v==='imp'?+c.toFixed(1):c)}
 sdUlang();perbarui()});
const st=document.createElement('style');st.textContent=`.cnseg .btn.sg{min-height:44px;flex:1 1 130px;max-width:240px}.cnpan{margin-top:10px}.cnpan[hidden]{display:none}#cnman>.fld{max-width:340px}.cnhasil{margin:8px 0;font-size:15px;line-height:1.7;font-variant-numeric:tabular-nums}.cnin{width:84px;min-height:40px;text-align:right}@media(max-width:480px){#sdcn .sdcnt th,#sdcn .sdcnt td{padding-left:4px;padding-right:4px}.cnin{width:64px;padding-left:6px;padding-right:6px}}.cnlb{font-weight:600;font-size:13px}.cnv{font-size:17px;padding:6px 0}`;document.head.appendChild(st);
window.HidroCnKartu={nilai};
pasang();
})();
