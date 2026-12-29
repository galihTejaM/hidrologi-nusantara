// ===== Data waduk satu sumber: kartu Geometri bangunan (#gbbox, 8.1) =====
// Kartu Keruntuhan bendungan dan Banjir desain menawarkan angka turunannya. Isian kedua kartu itu tidak berubah
// sebelum tombol Pakai ditekan, karena dasar bukaan dan pondasi bendungan bisa berbeda dari dasar lengkung kapasitas.
(function(){'use strict';
const $=id=>document.getElementById(id),MIN_SELISIH=0.005;
// Turunan lengkung kapasitas pada muka air E: tinggi air h = E − elevasi terendah, tampungan S(E) (interpolasi sama dengan rvS),
// luas muka air A = dS/dE (beda hingga; juta m³ per m = km²). d = {E:[…],S:[…]} terurut, S fungsi tampungan.
function turunan(d,E,S){const n=d.E.length,bawah=d.E[0];if(n<2||!(E>bawah))return null;const e=Math.min(0.01,(E-bawah)/2);
 return{E,h:E-bawah,V:S(E)-S(bawah),A:(S(E+e)-S(E-e))/(2*e),lewat:E>d.E[n-1]}}
// muka air saat runtuh: limpas = puncak bendungan (atau mercu bila puncak belum diisi); piping = muka air awal
function runtuh(limpas){try{rvSetup()}catch(_){return null}if(!RV.ok)return null;const E=limpas?(isFinite(RV.top)?RV.top:RV.crest):RV.E0,t=turunan(RV,E,rvS);
 return t&&Object.assign(t,{acuan:limpas?(isFinite(RV.top)?'puncak bendungan':'mercu pelimpah'):'muka air awal'})}
function tinggi(){try{rvSetup()}catch(_){return NaN}return RV.ok&&isFinite(RV.top)?RV.top-RV.E[0]:NaN}
// kelas sendiri, bukan sm: teks sm dipotong di HP sehingga tombolnya tersembunyi
const st=document.createElement('style');st.textContent='.wdkt{font-size:13px;line-height:1.6;color:var(--mu);margin-top:10px}.wdkt .btn{margin:4px 0}';document.head.appendChild(st);
window.HidroWaduk={turunan,runtuh,tinggi};
const bulat=(v,d)=>+v.toFixed(d),angka=id=>{const e=$(id);return e&&e.value!==''?+String(e.value).replace(',','.'):NaN};
const sama=P=>P.every(([id,v])=>Math.abs(angka(id)-v)<=MIN_SELISIH*Math.max(1,Math.abs(v)));
const JR=[9,'Geometri bangunan','8.1'],nomor=()=>`<span class="notr sdnj" data-j="${JR[0]}|${JR[1]}">${noJ(...JR)}</span>`;
let usul={};
function tulis(id,P,isi){const el=$(id);if(!el)return;usul[id]=P;const h=!P?`<span>Data waduk belum diisi.</span> <span>Isi di</span> ${nomor()}.`
  :sama(P)?`<span>Sama dengan data waduk di</span> ${nomor()}.`:`${isi} <button type="button" class="btn sg" data-waduk="${id}">Gunakan angka ini</button>`;
 if(el.__h!==h){el.__h=h;el.innerHTML=h}}
// sesudah jenis bangunan dipilih, geometri-kartu.js mengisi angka turunannya sendiri, jadi tawaran di sini tidak diperlukan
function segarkan(){const ikut=!!(window.HidroGeometri&&HidroGeometri.aktif&&HidroGeometri.aktif());['krbwd','sjwd'].forEach(i=>{if($(i))$(i).hidden=ikut});if(ikut)return;const m=$('krbmode');if(m&&$('krbwd')){const t=runtuh(m.value!=='piping');
  tulis('krbwd',t&&[['krbhw',bulat(t.h,2)],['krbv',bulat(t.V,3)],['krbas',bulat(t.A,3)]],t&&`<span>Dari data waduk</span> ${nomor()} <span>pada ${t.acuan} ${f(t.E,2)} m:</span> <b><span class="notr">hw ${f(t.h,2)} m, Vw ${f(t.V,3)}</span> <span>juta m³</span><span class="notr">, ${f(t.A,3)} km²</span></b>. <span>Dasar bukaan dianggap di elevasi terendah lengkung kapasitas.</span>${t.lewat?' <span>Tampungan di atas data terakhir diperkirakan linear.</span>':''}`)}
 if($('sjwd')){const h=tinggi();tulis('sjwd',isFinite(h)&&h>0?[['sjh',bulat(h,2)]]:null,isFinite(h)&&h>0?`<span>Dari data waduk</span> ${nomor()}: <b class="notr">h ${f(h,2)} m</b>. <span>Puncak dikurangi elevasi terendah lengkung kapasitas; periksa bila pondasi lebih dalam.</span>`:'');
  // lengkung kapasitas sudah ada, hanya elevasi puncak yang kurang
  if(!usul.sjwd&&RV.ok){const e=$('sjwd'),t=`<span>Isi elevasi puncak bendungan di</span> ${nomor()}.`;if(e.__h!==t){e.__h=t;e.innerHTML=t}}}}
let tm=0;const nanti=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{segarkan()}catch(e){console.error(e)}},150)};
const pantau=e=>{const t=e.target;if(t&&t.closest&&t.closest('#gbbox,#rvbox,#krbox,#sjbox'))nanti()};
document.addEventListener('input',pantau);document.addEventListener('change',pantau);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-waduk]');if(!b)return;const P=usul[b.dataset.waduk];if(!P)return;
 P.forEach(([id,v])=>{const el=$(id);if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))});nanti()});
const o=$('out');if(o)new MutationObserver(nanti).observe(o,{childList:true});nanti();
})();
