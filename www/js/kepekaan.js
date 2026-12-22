// ===== Mesin kepekaan hidrograf: 9 skenario CN × lag (tanpa DOM; tampilan di kepekaan-kartu.js) =====
// Rancangan faktorial 3 × 3: CN (×0,9; ×1; ×1,1) dan lag (×0,8; ×1; ×1,2) terhadap kondisi tab 5 (skenario dasar).
// Tidak ada rumus baru: hujan efektif SCS-CN (hyCalc), HSS (uhBuild), dan model sub-DAS (sdRun) sama dengan tab 5.
// - CN yang diubah adalah CN AMC II (tiap sub-DAS), paling besar 99; untuk PMF diubah dulu lalu dijadikan AMC III.
// - Lag = waktu respons HSS: tc (SCS, lag = 0,6·tc), tp (Snyder), TL (ITB), tg (Nakayasu); dikalikan lewat tMul di uhBuild.
// - Kedua faktor saling bebas: mengubah CN tidak mengubah lag, walaupun tc memakai rumus NRCS lag yang memuat CN.
(function(){
'use strict';
const CN_MAKS=99,FCN=0.1,FLAG=0.2;
// urutan tampil: dasar, satu faktor, lalu kombinasi
const DAFTAR=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]].map(([c,l])=>({c,l,fCN:1+c*FCN,fLag:1+l*FLAG,jenis:c&&l?'kombinasi':c?'cn':l?'lag':'dasar'}));
const puncak=q=>{let m=-Infinity,t=0;for(let i=0;i<q.length;i++)if(q[i]>m){m=q[i];t=i}return[m,t]};
const konvolusi=(pe,uh)=>{const q=new Array(pe.length+uh.length).fill(0);pe.forEach((v,i)=>{for(let k=1;k<uh.length;k++)q[i+k]+=v*uh[k]});return q};
const cnUbah=(cn,fCN)=>fCN===1?cn:Math.min(Math.max(CN_MAKS,cn),cn*fCN);
// limpasan langsung satu skenario; L = LAST (hasil calc tab 5), k = S/N/I/K
function limpasan(L,k,s){
 if(L.sd){const R=sdRun(Object.assign({},L.sd.base,{tMul:s.fLag}),sbRows(),L.P24,L.isPMF?'III':'II',undefined,[k],cn=>cnUbah(cn,s.fCN));return R?{qd:R.q[k].qd,Pe:R.Pe}:null}
 const cn=cnUbah(L.CN,s.fCN),Z=hyCalc(L.P24,L.Td,L.hy,L.isPMF?sbCnPmf(cn):cn),U=uhBuild(uhPar({Td:L.Td,hy:L.hy,tMul:s.fLag}));
 return{qd:konvolusi(Z.H.map(h=>h.Pe),U[k]),Pe:Z.Pe}}
// hasil: r[] (qp m³/s, tp jam, vol juta m³ limpasan langsung, dq dan dv % terhadap dasar, q hidrograf total), sama = Qp dasar identik dengan tab 5
function hitung(L,k){if(!L||!L['q'+k])return null;const A=DAFTAR.map(s=>limpasan(L,k,s));if(A.some(a=>!a))return null;
 const N=Math.max(L.ts.length,...A.map(a=>a.qd.length)),r=DAFTAR.map((s,i)=>{const qd=A[i].qd.concat(new Array(N-A[i].qd.length).fill(0)),q=qbTot(qd,L.QB),[qp,tp]=puncak(q);
  return Object.assign({},s,{q,qp,tp,Pe:A[i].Pe,vol:qd.reduce((a,v)=>a+v,0)*3600/1e6})}),d=r[0];
 const pct=(a,b)=>b>0?(a-b)/b*100:NaN;r.forEach(x=>{x.dq=pct(x.qp,d.qp);x.dv=pct(x.vol,d.vol)});
 const q5=L['m'+k],cnA=L.sd?sbRows().filter(x=>x.on&&x.A>0).map(x=>x.CN):[L.CN];
 return{k,r,q5,sama:Math.abs(d.qp-q5)<=1e-9*Math.max(1,q5),cnMin:Math.min(...cnA),cnMax:Math.max(...cnA),potong:cnA.some(c=>c*(1+FCN)>CN_MAKS)}}
window.HidroKepekaan={hitung,DAFTAR,CN_MAKS};
})();
