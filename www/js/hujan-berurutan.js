// ===== Mesin skenario hujan ekstrem 1, 2, dan 3 hari berturut-turut (tanpa DOM; tampilan di skenario-harian-kartu.js) =====
// 1. Hujan rencana n hari: maksimum tahunan jumlah n hari berturut-turut dari hujan wilayah harian yang sama dengan R.am (koreksi bias, bobot,
//    rentang tahun), lalu analisis frekuensi dengan distribusi yang dipakai di tab 5.
// 2. Susunan hari diambil dari data: kejadian n hari terbesar tiap tahun (pecahan hujan hariannya) diskalakan ke hujan rencana n hari. Semua kejadian
//    dihitung; yang dipakai kejadian dengan Qp tengah (median; bila jumlahnya genap, yang lebih besar dari dua nilai tengah).
// 3. Hujan jam-jaman tiap hari memakai pola dan durasi 5.1 (hyCalc). Hujan efektif SCS-CN kumulatif menerus sepanjang kejadian, jadi tanah makin
//    jenuh dari hari ke hari. Laju resapan minimum fc (mm/jam) menjaga air tetap meresap walaupun tanah jenuh: pe ≤ p − min(p, fc).
//    fc menurut kelompok tanah HSG: Musgrave (1955), dikutip TR-55 Lampiran A: A 7,6–11,4; B 3,8–7,6; C 1,3–3,8; D 0–1,3 mm/jam (dipakai nilai tengah).
// 4. HSS, sub-DAS, Muskingum, dan aliran dasar sama dengan tab 5 (sdRun, qbTot). Skenario 1 hari = hidrograf tab 5.
(function(){
'use strict';
const FC={A:9.5,B:5.7,C:2.55,D:0.65},MIN_TAHUN=10,HARI=864e5;
// Faktor pengamatan jam tetap untuk 1, 2, 3 hari (NOAA Atlas 14 Vol. 6, tabel 4.5.1); hanya bila faktor 1,13 dipakai di kartu ARF
const JAM_TETAP=[0,1.13,1.05,1.04];
const puncak=q=>{let m=-Infinity,t=0;for(let i=0;i<q.length;i++)if(q[i]>m){m=q[i];t=i}return[m,t]},jumlah=a=>a.reduce((x,v)=>x+v,0);
// hujan wilayah harian [hari ke-, mm, tahun], aturan sama dengan computeR0 dan analyze
function harian(){const[y0,y1]=YR,cor=okCF(),m=new Map();
 GPMALL.forEach(s=>{const w=wOf(s.name),ada=new Set();if(!(w>0))return;s.pts.forEach(([t,v])=>{const y=yrOf(t);if(y<y0||y>y1||!(v>=0)||ada.has(t))return;ada.add(t);if(cor)v*=coefAt(t);const e=m.get(t);if(e){e[0]+=v*w;e[1]+=w}else m.set(t,[v*w,w])})});
 return[...m].sort((a,b)=>a[0]-b[0]).map(([t,e])=>[Math.round(t/HARI),e[0]/e[1],yrOf(t)])}
// kejadian n hari berturut-turut terbesar tiap tahun (tahun = tahun hari terakhir); deret yang terputus tidak dipakai
function kejadian(A,n){const o={};let s=0;for(let i=0;i<A.length;i++){s+=A[i][1];if(i>=n)s-=A[i-n][1];if(i<n-1||A[i][0]-A[i-n+1][0]!==n-1)continue;const y=A[i][2];if(!o[y]||s>o[y].tot)o[y]={thn:y,tot:s,i}}
 return Object.values(o).sort((a,b)=>a.thn-b.thn).map(e=>({thn:e.thn,tot:e.tot,mm:A.slice(e.i-n+1,e.i+1).map(x=>x[1])}))}
// laju resapan minimum rata-rata DAS dari luas tiap HSG pada tumpang susun CN; null = jenis tanah belum ada
function fcTanah(cmb){let a=0,s=0;const L={};(cmb||[]).forEach(o=>{const h=String(o.hsg||'').trim().toUpperCase().slice(-1),v=+o.area||0;if(!(h in FC)||!(v>0))return;a+=v;s+=v*FC[h];L[h]=(L[h]||0)+v});return a>0?{fc:s/a,luas:L,A:a}:null}
// hujan efektif per jam (mm): SCS-CN menerus, dibatasi laju resapan minimum pada bagian yang tidak kedap air
function hujanEfektif(P,cn,fc){const Z=scsS(cn),Z0=Object.assign({},Z,{imp:0});let c=0,g=0;return P.map(p=>{c+=p;const e=peCum(c,Z0),d=Math.min(e-g,p-Math.min(p,fc));g=e;return Z.imp*p+(1-Z.imp)*Math.max(0,d)})}
const konvolusi=(pe,uh)=>{const q=new Array(pe.length+uh.length).fill(0);pe.forEach((v,i)=>{for(let k=1;k<uh.length;k++)q[i+k]+=v*uh[k]});return q};
// limpasan langsung di titik tinjau dan hujan efektif rata-rata DAS per jam, model sama dengan tab 5
function limpasan(L,k,P,fc){const pe=(p,cn)=>hujanEfektif(p,cn,fc);
 if(L.sd){const R=sdRun(L.sd.base,sbRows(),1,'II',L.Tk,[k],null,{P,pe}),e=new Array(P.length).fill(0);R.sub.forEach(s=>s.pe.forEach((v,i)=>{e[i]+=v*s.r.A/R.A}));return{qd:R.q[k].qd,pe:e}}
 const e=pe(P,L.CNe);return{qd:konvolusi(e,L['uh'+k]),pe:e}}
const ringkas=(L,qd,P,pe)=>{const q=qbTot(qd,L.QB),[qp,tp]=puncak(q),H=[];for(let d=0;d<P.length;d+=24)H.push({P:jumlah(P.slice(d,d+24)),Pe:jumlah(pe.slice(d,d+24))});
 return{q,qp,tp,P:jumlah(P),Pe:jumlah(pe),vol:jumlah(qd)*3600/1e6,hari:H}};
// L = LAST (hasil tab 5), k = S/N/I/K, fc = laju resapan minimum (mm/jam).
// Hasil: {r:[1 hari, 2 hari, 3 hari]} atau {kurang: 'hss'|'pmf'|'harian'|'tahun'|'distribusi'}
function hitung(L,k,fc){if(!L||!L['q'+k])return{kurang:'hss'};if(L.isPMF)return{kurang:'pmf'};
 const A=GPMALL.length?harian():[];if(!A.length)return{kurang:'harian'};const E=[0,1,2,3].map(n=>n?kejadian(A,n):[]);if(E[1].length<MIN_TAHUN||E[3].length<MIN_TAHUN)return{kurang:'tahun',n:Math.min(E[1].length,E[3].length)};
 const iT=R.T.indexOf(L.Tk),tetap=/^psa(48|72)$/.test(L.hy),jam=hyCalc(1,tetap?24:L.Td,tetap?'psa':L.hy,75,L.Tk).H.map(h=>h.P);while(jam.length<24)jam.push(0);
 const arf=n=>(ARF.m==='arr'?arfARR(L.A,L.Tk,ARF.reg,1440*n):arfF(L.Tk))*(ARF.f113?JAM_TETAP[n]:1);
 const r=[1,2,3].map(n=>{
  if(n===1&&!tetap){const qd=L.sd?L.sd.q[k].qd:konvolusi(L.pe,L['uh'+k]),P=L.ord.slice(),pe=L.sd?limpasan(L,k,P,0).pe:L.pe;return Object.assign({n,R:L.P24},ringkas(L,qd,P,pe),{q:L['q'+k],qp:L['m'+k],tp:L['t'+k]})}
  const Rn=n===1?L.P24:arfQ(L.met,E[n].map(e=>Math.round(e.tot*100)/100))[iT]*arf(n);if(!isFinite(Rn))return null;
  const uji=(n===1?[{thn:null,tot:1,mm:[1]}]:E[n].filter(e=>e.tot>0)).map(e=>{const P=e.mm.flatMap(v=>jam.map(f=>f*Rn*v/e.tot)),h=limpasan(L,k,P,n===1?0:fc);return Object.assign({thn:e.thn,data:e.mm},ringkas(L,h.qd,P,h.pe))}).sort((a,b)=>a.qp-b.qp);
  return Object.assign({n,R:Rn,semua:uji.map(u=>({thn:u.thn,qp:u.qp,vol:u.vol}))},uji[Math.floor(uji.length/2)])});
 if(r.some(x=>!x))return{kurang:'distribusi'};
 return{r,k,fc,tahun:E[1].length,tetap,naik:r[1].R>=r[0].R&&r[2].R>=r[1].R,am:E.map(e=>e.map(x=>x.tot))}}
window.HidroBerurutan={hitung,harian,kejadian,fcTanah,hujanEfektif,FC,MIN_TAHUN};
})();
