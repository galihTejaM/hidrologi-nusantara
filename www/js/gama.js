// ===== HSS Gama I (Sri Harto, 1993) sebagai pembanding di tab 5 =====
//   TR = 0,43·(L/(100·SF))³ + 1,0665·SIM + 1,2775             (jam)
//   QP = 0,1836·A^0,5886·TR^−0,4008·JN^0,2381                  (m³/s per mm)
//   TB = 27,4132·TR^0,1457·S^−0,0986·SN^0,7344·RUA^0,2574      (jam)
//   K  = 0,5617·A^0,1798·S^−0,1446·SF^−1,0897·D^0,0452         (jam)
//   sisi naik garis lurus 0 → QP pada TR; sisi turun Qt = QP·e^(−(t−TR)/K) sampai TB.
// SF = panjang sungai orde 1 / panjang semua orde; SN = jumlah sungai orde 1 / jumlah semua sungai; JN = jumlah pertemuan
// sungai (= jumlah orde 1 − 1); D = panjang semua sungai / A; WF = lebar DAS di 0,75 L / lebar di 0,25 L; RUA = luas hulu / A;
// SIM = WF·RUA. SF, SN, JN, D bisa diisi otomatis dari orde Strahler jaringan sungai KML (horton() di giuh.js).
// Hidrograf banjir memakai hujan efektif jam-jaman yang sama dengan HSS lain (hyCalc, qAll), lalu dibandingkan.
(function(){
'use strict';
const $=id=>document.getElementById(id),T=(s,v)=>window.T?window.T(s,v):s;
const num=id=>{const e=$(id);if(!e||e.value==='')return NaN;return +String(e.value).replace(',','.')};
const fx=(v,d)=>isFinite(v)?(+v).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d}):'-';
const IN=[['gSF','SF','Faktor sumber','panjang sungai orde 1 / panjang semua orde'],['gSN','SN','Frekuensi sumber','jumlah sungai orde 1 / jumlah semua sungai'],
 ['gJN','JN','Jumlah pertemuan sungai','= jumlah sungai orde 1 − 1'],['gD','D','Kerapatan jaringan (km/km²)','panjang semua sungai / A'],
 ['gWF','WF','Faktor lebar','lebar DAS di 0,75 L / lebar di 0,25 L dari outlet'],['gRUA','RUA','Luas relatif hulu','luas DAS di hulu garis tengah sungai (0,5 L) / A']];
function par(){const v={A:num('iA'),L:num('iL'),S:num('iS')};IN.forEach(([id,k])=>v[k]=num(id));v.SIM=v.WF*v.RUA;v.norm=!$('gNorm')||$('gNorm').checked;return v}
function hitung(v){const {A,L,S,SF,SN,JN,D,RUA,SIM}=v;if(![A,L,S,SF,SN,JN,D,RUA,SIM].every(x=>isFinite(x)&&x>0))return null;
 const TR=0.43*Math.pow(L/(100*SF),3)+1.0665*SIM+1.2775,QP=0.1836*Math.pow(A,0.5886)*Math.pow(TR,-0.4008)*Math.pow(JN,0.2381),
  TB=27.4132*Math.pow(TR,0.1457)*Math.pow(S,-0.0986)*Math.pow(SN,0.7344)*Math.pow(RUA,0.2574),K=0.5617*Math.pow(A,0.1798)*Math.pow(S,-0.1446)*Math.pow(SF,-1.0897)*Math.pow(D,0.0452);
 const g=t=>t<=0||t>TB?0:t<=TR?QP*t/TR:QP*Math.exp(-(t-TR)/K),n=Math.ceil(TB)+1;let s=0;for(let k=1;k<=n;k++)s+=g(k);
 const vol=s*3.6/A,c=v.norm&&s>0?1000*A/(3600*s):1,uh=[...Array(n+1).keys()].map(k=>g(k)*c);
 return{TR,QP,TB,K,vol,uh,QPn:QP*c,SIM}}
function dariSungai(){try{const N=typeof rivNet==='function'?rivNet():null,H=N&&window.HidroGiuh&&HidroGiuh.horton(N,'pjg');if(!H||!H.per.length)return null;
 const n=H.per.reduce((a,p)=>a+p.n,0),p1=H.per[0],A=num('iA');return{SF:p1.n*p1.L/H.tot,SN:p1.n/n,JN:Math.max(1,p1.n-1),D:isFinite(A)&&A>0?H.tot/A:NaN,nE:N.nE}}catch(e){console.warn('gama',e);return null}}
function mount(){const p2=$('p11')||$('p2');if(!p2)return null;// tab 6 Analisis lanjutan
 let el=$('gamabox');if(el)return el;el=document.createElement('div');el.id='gamabox';el.className='card';
 el.innerHTML=`<h2>HSS Gama I (pembanding)</h2><div class="sm">Sri Harto (1993), dikembangkan dari 30 DAS di Pulau Jawa. Dipakai sebagai pembanding SCS, Snyder, ITB, dan Nakayasu, tidak mengubah hasil utama.</div>
 <div class="dg mt">${IN.map(([id,k,l,h])=>`<div class="fld"><label for="${id}">${k} · ${l}</label><input id="${id}" type="number" step="any" min="0"><small>${h}</small></div>`).join('')}</div>
 <div class="row mt" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button type="button" class="btn" id="gIsi">Isi SF, SN, JN, D dari jaringan sungai</button><label class="sm" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="gNorm" checked> Volume dijaga tepat 1 mm</label></div>
 <div class="sm" id="gMsg" role="status"></div><div id="gOut"></div>`;
 const anchor=$('sbbox');(anchor&&anchor.parentNode===p2?anchor:null)?p2.insertBefore(el,anchor):p2.appendChild(el);return el}
function render(){const el=mount();if(!el)return;const o=$('gOut');if(!o)return;const v=par(),G=hitung(v);
 if(!G){const kur=['A','L','S'].filter(k=>!(v[k]>0)).concat(IN.map(r=>r[1]).filter(k=>!(v[k]>0)));o.innerHTML=`<div class="nt">Isi ${kur.join(', ')} untuk menghitung HSS Gama I.${kur.some(k=>['A','L','S'].includes(k))?' A, L, dan S diambil dari kartu Parameter DAS untuk hidrograf (tab 3).':''}</div>`;return}
 let rows='';try{const L=typeof LAST!=='undefined'?LAST:null,QA=L&&typeof qAll==='function'?qAll(L):null;
  if(QA&&typeof hyCalc==='function'){rows=QA.map(q=>{const Z=hyCalc(q.P,L.Td,L.hy,q.cn,q.T),pe=Z.H.map(h=>h.Pe),n=pe.length+G.uh.length,Q0=new Array(n).fill(0);pe.forEach((x,i)=>{for(let k=1;k<G.uh.length&&i+k<n;k++)Q0[i+k]+=x*G.uh[k]});const Q=qbTot(Q0,L.QB);let m=0,tm=0;Q.forEach((x,j)=>{if(x>m){m=x;tm=j}});
   return `<tr><td>${q.T==='PMF'?'PMF':q.T}</td><td>${fx(q.P,1)}</td><td><b>${fx(m,1)}</b></td><td>${tm}</td><td>${fx(q.S,1)}</td><td>${fx(q.N,1)}</td><td>${fx(q.I,1)}</td><td>${fx(q.K,1)}</td></tr>`}).join('')}}catch(e){console.warn('gama',e)}
 o.innerHTML=`<div class="k mt"><div><b>${fx(G.TR,2)} jam</b><span>TR waktu naik</span></div><div><b>${fx(G.QP,3)}</b><span>QP rumus (m³/s/mm)</span></div><div><b>${fx(G.TB,1)} jam</b><span>TB waktu dasar</span></div><div><b>${fx(G.K,2)} jam</b><span>K tampungan</span></div></div>
 <div class="sm">SIM = WF × RUA = ${fx(G.SIM,3)}. Volume hidrograf satuan dari rumus: ${fx(G.vol,3)} mm${v.norm?`; disesuaikan ke 1 mm sehingga QP menjadi ${fx(G.QPn,3)} m³/s/mm (sama seperti HSS lain di aplikasi)`:'; tidak disesuaikan'}.</div>
 ${rows?`<div class="sc mt"><table><tr><th>Kala ulang</th><th>Hujan (mm)</th><th>Qp Gama I (m³/s)</th><th>Jam puncak</th><th>Qp SCS</th><th>Qp Snyder</th><th>Qp ITB</th><th>Qp Nakayasu</th></tr>${rows}</table></div><div class="sm">Hujan efektif jam-jaman, durasi, pola hujan, CN, dan aliran dasar sama dengan HSS lain di tab ini.</div>`:''}`}
// D untuk rumus aliran dasar Gama I (5.1, #iQbD) mengikuti #gD; nilai lama yang berbeda tetap dipakai sampai Samakan ditekan
const DI=HidroIkut.ikut(()=>($('gD')||{}).value||''),kerapatan=()=>+DI.nilai()||0,dTeks=v=>+v>0?String(v).replace('.',','):'belum diisi';
function kartuD(){const e=$('iQbD'),b=document.querySelector('[data-ikut="iQbD"]'),k=$('qbdk'),v=DI.nilai();if(!e||!b)return;if(e.value!==v)e.value=v;const x=dTeks(v);if(b.textContent!==x&&b.__v!==x){b.__v=x;b.textContent=x}
 const h=HidroIkut.kabar(DI.beda()&&DI.nilai()!==''?[['Kerapatan jaringan D',dTeks(v),dTeks(($('gD')||{}).value)]]:[],'qbd');if(k&&k.__h!==h){k.__h=h;k.innerHTML=h}}
document.addEventListener('change',e=>{if(e.target.id==='iQbD'){if(e.target.value==='')DI.sendiri=null;else DI.isi(e.target.value);kartuD()}});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-samakan="qbd"]')){DI.sendiri=null;kartuD();const q=$('iQbD');q.dispatchEvent(new Event('input',{bubbles:true}))}});
let t=0;const nanti=()=>{clearTimeout(t);t=setTimeout(()=>{try{kartuD();render()}catch(e){console.warn('gama',e)}},120)};
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#gamabox,#p2'))nanti()});
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#gamabox,#p2'))nanti()});
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#gIsi'))return;const r=dariSungai(),m=$('gMsg');
 if(!r){if(m)m.textContent='Belum ada jaringan sungai. Impor KML/KMZ sungai di langkah 1 Data.';return}
 [['gSF',r.SF,3],['gSN',r.SN,3],['gJN',r.JN,0],['gD',r.D,3]].forEach(([id,v,d])=>{const e=$(id);if(e&&isFinite(v)){e.value=+v.toFixed(d);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}});
 if(m)m.textContent=`Diisi dari ${r.nE} ruas sungai (orde Strahler). WF dan RUA diukur dari peta DAS.`;nanti()});
const asli=window.calc;if(typeof asli==='function')window.calc=function(){const r=asli.apply(this,arguments);nanti();return r};
window.HidroGama={kerapatan,hitung,render,dariSungai,par};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mount();nanti()});else{mount();nanti()}
})();
