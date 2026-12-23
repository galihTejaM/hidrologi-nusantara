// ===== Ringkasan satu baris di kepala tiap tab (#sub, digambar flowHtml) =====
// Paling banyak tiga angka atau pilihan terpenting dari tab yang dibuka. Diperbarui saat pindah tab dan setelah hitung ulang.
(function(){
'use strict';
const T=(k,v)=>window.T?window.T(k,v):k.replace(/\{(\w+)\}/g,(_,n)=>v&&v[n]!=null?v[n]:'');
const fm=(v,d=1)=>isFinite(v)?(typeof f==='function'?f(v,d):(+v).toFixed(d)):'-';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=()=>typeof LAST!=='undefined'&&LAST?LAST:null;
const opt=id=>{const e=document.getElementById(id),o=e&&e.selectedOptions&&e.selectedOptions[0];return o?o.textContent.trim():''};
function rt(){try{const m=document.getElementById('iM').value,i=+document.getElementById('iT').value;return {v:pq(m,i),T:R.T[i]}}catch(_){return {v:NaN,T:NaN}}}
function pmp(){try{const p=pmpFull(R.am);return p?p.pmp:NaN}catch(_){return NaN}}
function qPakai(){const x=L();if(!x)return null;const k=HidroHss.utama(),c=typeof KV!=='undefined'&&KV.pakai;
 const m={S:['SCS',x.mS],N:['Snyder',x.mN],I:['ITB',x.mI],K:['Nakayasu',x.mK]}[k]||['SCS',x.mS];return {n:m[0],v:m[1],kal:!!c&&c.hss===k}}
const kala=x=>x.isPMF?'PMF':T('T {n} th',{n:fm(x.Tk,x.Tk%1?2:0)});
const qTeks=()=>{const q=qPakai();return q&&isFinite(q.v)?`Qp ${q.n} ${fm(q.v,1)} m³/s`:''};
const kVal=(sec,re)=>{const d=[...document.querySelectorAll(`#${sec} .k > div`)].find(e=>re.test((e.querySelector('span')||{}).textContent||''));return d?(d.querySelector('b')||{}).textContent||'':''};
function andalan(){try{if(typeof daMock!=='function'||typeof DA==='undefined')return null;const Q=daQ().map(r=>r.Q).filter(isFinite);if(!Q.length)return null;
 const q=+DA.q||80;return {q,v:daPct(Q,q/100),rata:Q.reduce((a,b)=>a+b,0)/Q.length}}catch(_){return null}}
const subDas=()=>{try{const n=PG.polys.filter(p=>p.on).length;return n?n+' sub-DAS':T('Belum ada sub-DAS')}catch(_){return ''}};
// isi tiap tab: daftar teks (kunci = data-i tombol menu); teks kosong dibuang saat digambar
const TAB={
 0:()=>[T('{n} titik GPM',{n:R&&R.pts?Object.keys(R.pts).length:0}),YR[0]+'–'+YR[1],R&&R.nd?T('{n} hari data',{n:fm(R.nd,0)}):''],
 4:()=>{const pb=kVal('p4',/PBIAS/),k=typeof CF!=='undefined'&&CF&&isFinite(CF.glob)?fm(CF.glob,3):'';
  return [typeof BC!=='undefined'?(BC.use?T('GPM terkoreksi'):T('GPM tanpa koreksi')):'',pb&&`PBIAS ${pb}`,k&&T('Koefisien {k}',{k})]},
 6:()=>{const x=L();return [subDas(),x&&x.A>0?T('Luas {n} km²',{n:fm(x.A,1)}):'',x&&x.CN>0?`CN ${fm(x.CN,1)}`:'']},
 1:()=>{const r=rt(),p=pmp();return [opt('iM'),isFinite(r.v)?`R${fm(r.T,r.T%1?2:0)} ${fm(r.v)} mm`:'',isFinite(p)?`PMP ${fm(p)} mm`:'']},
 2:()=>{const x=L(),q=qPakai();return x?[kala(x),T('Hujan {n} mm',{n:fm(x.P24)}),qTeks()+(q&&q.kal?` (${T('HSS terkalibrasi')})`:'')]:[]},
 11:()=>{const x=L();if(!x)return [];const v=[x.mS,x.mN,x.mI,x.mK].filter(isFinite);return [kala(x),v.length?`Qp 4 HSS ${fm(Math.min(...v),0)}–${fm(Math.max(...v),0)} m³/s`:'']},
 8:()=>{const q=qPakai();return [qTeks(),q&&q.kal?T('HSS terkalibrasi'):T('Belum dikalibrasi')]},
 9:()=>{const x=L();return x?[kala(x),T('Debit masuk {n} m³/s',{n:fm(qPakai().v,1)})]:[]},
 10:()=>{const a=andalan();return a?[`Q${a.q} ${fm(a.v,2)} m³/s`,T('Rata-rata {n} m³/s',{n:fm(a.rata,2)})]:[]},
 7:()=>{const x=L();return [subDas(),x&&x.A>0?T('Luas {n} km²',{n:fm(x.A,1)}):'']},
 3:()=>{const r=rt();return [qTeks(),isFinite(r.v)?`R${fm(r.T,r.T%1?2:0)} ${fm(r.v)} mm`:'']}
};
function tabAktif(){const b=document.querySelector('#nv button.on');return b?b.dataset.i:'0'}
let t=0;
const teks=p=>{if(window.HidroKosong&&HidroKosong.blok())return [T('Belum ada data hujan')];try{return TAB[p]().filter(Boolean)}catch(_){return []}};
function render(){const e=document.getElementById('sub');if(!e||typeof R==='undefined'||!R)return;const h=teks(tabAktif()).map(s=>`<span>${esc(s)}</span>`).join(' · ');
 if(e.innerHTML!==h)e.innerHTML=h}
const nanti=(ms=250)=>{clearTimeout(t);t=setTimeout(render,ms)};
window.HidroIndikator={render,teks};window.subInfo=render;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#nv button,#bnav button,[data-i],.fnx'))nanti(400)},true);
document.addEventListener('change',()=>nanti(700),true);
document.addEventListener('input',()=>nanti(900),true);
const ob=()=>{const m=document.querySelector('main');if(m)new MutationObserver(ms=>{if(ms.some(x=>x.target.id&&/^p\d+$/.test(x.target.id)))nanti(500)}).observe(m,{childList:true,subtree:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ob);else ob();
})();
