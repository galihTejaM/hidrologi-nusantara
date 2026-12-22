// P8: cek kewajaran hidrograf banjir rencana di tab 5 (sesudah kartu Dua pasangan metode).
// Butir dari kajian Excel HEC-HMS Way Apu dan Modul 3 BTB 2022: kecepatan rata-rata L/tc, langkah waktu Δt ≤ 0,29·lag,
// keseimbangan volume, dan urutan Q100 < Q(0,5 PMF) < QPMF.
(function(){const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
const HS=[['S','SCS'],['N','Snyder'],['I','ITB'],['K','Nakayasu']];
// lag tiap HSS (jam): SCS 0,6·tc (NRCS NEH-630 bab 15), Snyder tp, ITB TL, Nakayasu tg
const lagOf=(L,k)=>({S:0.6*L.tc,N:L.tp,I:L.TLI,K:L.tgK})[k];
// volume limpasan langsung hidrograf (juta m³) dibanding Pe·A. vh dari limpasan langsung murni (sebelum aliran dasar);
// vt = luas di atas aliran dasar awal, termasuk ekor Recession yang menggantikan debit di bawah ambang (tambahan dari aliran dasar).
function volCek(L,T){const inf=window.HidroBendungan&&HidroBendungan.inflow;if(!inf)return null;const code=T==='PMF'?'PMF':'Q'+T;
 return HS.map(([k])=>{const I=inf(code,k);if(!I)return null;const qb=qbTot(new Array(I.q.length).fill(0),L.QB);let vt=0,vd=0;I.q.forEach((v,j)=>{vt+=Math.max(0,v-(qb[j]||0))*3600});(I.qd||[]).forEach(v=>{vd+=v*3600});if(!I.qd)vd=vt;return{k,vh:vd/1e6,vt:vt/1e6,qp:Math.max(...I.q)}})}
// perkiraan pengaruh Δt 1 jam pada Qp limpasan langsung Q100: hidrograf satuan dari bentuk kontinu yang sama, dihitung per 1 jam dan per 0,1 jam
// (hujan efektif tiap jam dibagi rata). Hasil: selisih relatif Qp(1 jam) terhadap Qp(0,1 jam), atau NaN bila bentuk HSS tidak tersedia.
function dtQp(L,k,pe){const U=L.uhFn&&L.uhFn[k];if(!U||!U[0]||!pe||!pe.length)return NaN;const[fn,tb]=U;
 const qp=dt=>{const n=Math.round(tb/dt)+1,u=[];let s=0;for(let j=0;j<n;j++){const v=j?Math.max(0,fn(j*dt)||0):0;u.push(v);s+=v}if(!(s>0))return NaN;const c=1000*L.A/(3600*s*dt),m=Math.round(1/dt),N=pe.length*m+n,q=new Array(N).fill(0);
  pe.forEach((p,i)=>{for(let a=0;a<m;a++){const x=p/m,o=i*m+a;for(let j=1;j<n&&o+j<N;j++)q[o+j]+=x*u[j]*c}});return Math.max(...q)};
 const a=qp(1),b=qp(0.1);return isFinite(a)&&b>0?(a-b)/b:NaN}
function cek(L){const V=L.L*1000/(L.tc*3600),Q=qAll(L)||[],q100=Q.find(o=>o.T===100),pm=Q.find(o=>o.T==='PMF'),inf=window.HidroBendungan&&HidroBendungan.inflow;
 const half=inf?HS.map(([k])=>{const I=inf('P50',k);return I?Math.max(...I.q):NaN}):[],lag=HS.map(([k])=>lagOf(L,k));
 const vc=q100?volCek(L,100):null,pe100=q100?q100.Pe:NaN,ve=pe100*L.A/1000;
 let dq=HS.map(()=>NaN);if(q100&&typeof hyCalc==='function'){try{const pe=hyCalc(q100.P,L.Td,L.hy,q100.cn,100).H.map(h=>h.Pe);dq=HS.map(([k],i)=>isFinite(lag[i])&&1>0.29*lag[i]+1e-9?dtQp(L,k,pe):NaN)}catch(_){}}
 return{V,lag,half,q100,pm,vc,ve,pe100,dq}}
function kartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS||!(L.tc>0)||!(L.L>0))return '';const C=cek(L),it='ITB-'+L.itV,nm=k=>k==='I'?it:HS.find(h=>h[0]===k)[1];
 const ok=(b,t)=>`<span class="${b?'vok':'vng'}">${t} ${b?'✓':'!'}</span>`;
 const vOk=C.V>=0.5&&C.V<=2,lagOk=C.lag.map(l=>isFinite(l)&&1<=0.29*l+1e-9);
 const rows=[];
 rows.push(`<tr><td style="text-align:left">Kecepatan rata-rata V = L/tc</td><td>${g(C.V,2)} m/s</td><td>0,5–2 m/s</td><td>${ok(vOk,vOk?'wajar':C.V<0.5?'lambat':'cepat')}</td></tr>`);
 HS.forEach(([k],i)=>{if(!isFinite(C.lag[i]))return;const d=Math.abs(C.dq[i]),kecil=!lagOk[i]&&d<=0.02,h=lagOk[i]?ok(true,'terpenuhi'):isFinite(d)?(kecil?`<span class="vok">Δt kasar, Qp beda ${g(100*d,1)}% (kecil) ✓</span>`:`<span class="vng">Δt terlalu kasar, Qp beda ${g(100*d,1)}% !</span>`):ok(false,'Δt terlalu kasar');
  rows.push(`<tr><td style="text-align:left">Δt 1 jam ≤ 0,29 × lag HSS ${nm(k)} (${g(C.lag[i],2)} jam)</td><td>${g(0.29*C.lag[i],2)} jam</td><td>≥ 1 jam</td><td>${h}</td></tr>`)});
 if(C.vc&&isFinite(C.ve))C.vc.forEach(v=>{if(!v)return;const r=v.vh/C.ve,b=Math.abs(r-1)<=0.05;rows.push(`<tr><td style="text-align:left">Volume limpasan langsung Q100 HSS ${nm(v.k)} ÷ (Pe·A)</td><td>${g(r,3)}</td><td>0,95–1,05</td><td>${ok(b,b?'seimbang':'tidak seimbang')}</td></tr>`)});
 if(C.vc&&isFinite(C.ve)&&L.QB&&L.QB.m==='rec'){const x=C.vc.filter(v=>v&&isFinite(v.vt)).map(v=>(v.vt-v.vh)/C.ve);if(x.length){const lo=Math.min(...x),hi=Math.max(...x),t=Math.abs(hi-lo)<0.0005?`+${g(100*hi,0)}%`:`+${g(100*lo,0)}–${g(100*hi,0)}%`;
  rows.push(`<tr><td style="text-align:left">Tambahan volume dari ekor Recession (aliran dasar), Q100</td><td>${t}</td><td>informasi</td><td><span class="vok">tidak mengubah Qp ✓</span></td></tr>`)}}
 if(C.q100&&C.half.length)HS.forEach(([k],i)=>{const a=C.q100[k],b=C.half[i],p=C.pm&&C.pm[k];if(!isFinite(a)||!isFinite(b))return;const o=a<b&&(!isFinite(p)||b<p);rows.push(`<tr><td style="text-align:left">Urutan Q100 &lt; Q 0,5 PMF &lt; QPMF, HSS ${nm(k)}</td><td>${g(a,0)} / ${g(b,0)} / ${g(p,0)} m³/s</td><td>naik</td><td>${ok(o,o?'berurutan':'tidak berurutan')}</td></tr>`)});
 const bad=rows.filter(r=>r.includes('vng')).length;
 return `<div class="card" id="ckbox"><h2>Cek kewajaran hidrograf</h2><div class="sub">Pemeriksaan cepat sebelum hasil dipakai: kecepatan aliran, langkah waktu hitungan, keseimbangan volume, dan urutan debit Q100 terhadap PMF.</div>
 <div class="${bad?'w':'ok'} mt">${bad?`<b>${bad} butir perlu ditinjau.</b>`:'<b>Semua butir wajar.</b>'}</div>
 <div class="sc mt"><table><tr><th style="text-align:left">Butir</th><th>Nilai</th><th>Batas</th><th>Hasil</th></tr>${rows.join('')}</table></div>
 <div class="sm mt"><span>V = L/tc memakai panjang sungai utama dan waktu konsentrasi</span> (${esc(TCN[L.tcm||'kir'])}). <span>Kecepatan sungai alami lazimnya 0,5–2 m/s; di luar itu periksa L, kemiringan, dan rumus tc.</span> <span>Langkah waktu hitungan aplikasi 1 jam; HEC-HMS dan NRCS menyarankan Δt ≤ 0,29 × lag agar puncak tidak terpotong (lag SCS = 0,6·tc, Snyder tp, ITB TL, Nakayasu tg).</span> <span>Bila syarat ini tidak terpenuhi, Qp Q100 dihitung ulang dengan Δt 0,1 jam; selisih sampai 2% dianggap kecil.</span> <span>Volume limpasan langsung = luas hidrograf di atas aliran dasar, harus sama dengan hujan efektif × luas DAS.</span> <span>Dengan aliran dasar Recession, debit di bawah ambang diganti kurva resesi; tambahan volumenya berasal dari aliran dasar, bukan hujan efektif.</span> <span>Q 0,5 PMF di bawah Q100 menandakan hujan PMP, ARF, atau CN PMF tidak konsisten dengan hujan rencana.</span></div></div>`}
let TT=0;function re(){clearTimeout(TT);TT=setTimeout(()=>{try{const h=kartu(),el=$('ckbox');if(!h){if(el)el.remove();return}if(el){el.outerHTML=h;return}const a=$('pmbox')||$('out');if(a)a.insertAdjacentHTML('afterend',h)}catch(e){console.error(e)}},120)}
const o=$('out');if(o)new MutationObserver(re).observe(o,{childList:true});re();
window.HidroCek={lagOf,cek,volCek,dtQp};})();
