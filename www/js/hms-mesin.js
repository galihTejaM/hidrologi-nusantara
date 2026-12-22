// ===== Mesin hitung "cara HEC-HMS" (tiruan HEC-HMS 4.14, satuan Metric) =====
// Menjalankan ulang hidrograf dengan data awal yang sama seperti aplikasi, tetapi memakai cara hitung HEC-HMS:
// hujan Specified Hyetograph (jam-jaman, dibagi rata ke langkah Δt), kehilangan SCS Curve Number (+ Impervious %),
// transform SCS Unit Hydrograph (Standard, kurva NEH-4 Tabel 16-1, Tp = Δt/2 + lag) atau Snyder (dibentuk lewat Clark),
// baseflow Recession (Initial Discharge, Recession Constant per hari, Ratio To Peak), reach Muskingum (K, X, Number of Subreaches,
// Initial Variable: Combined Inflow), junction = jumlah. Hasil diuji terhadap HEC-HMS 4.14 asli: tools/hec-hms/uji_mesin.js.
// Tidak bergantung pada DOM, sehingga dapat diuji di Node.
(function(root){
'use strict';
// Kurva tak berdimensi SCS NEH-4 Tabel 16-1 (dipakai HEC-HMS, Standard, PRF 484)
const SCTH=[[0,0],[.1,.03],[.2,.1],[.3,.19],[.4,.31],[.5,.47],[.6,.66],[.7,.82],[.8,.93],[.9,.99],[1,1],[1.1,.99],[1.2,.93],[1.3,.86],[1.4,.78],[1.5,.68],[1.6,.56],[1.7,.46],[1.8,.39],[1.9,.33],[2,.28],[2.2,.207],[2.4,.147],[2.6,.107],[2.8,.077],[3,.055],[3.2,.04],[3.4,.029],[3.6,.021],[3.8,.015],[4,.011],[4.5,.005],[5,0]];
const scsQ=z=>{if(z<=0||z>=5)return 0;for(let i=1;i<SCTH.length;i++)if(z<=SCTH[i][0]){const a=SCTH[i-1],b=SCTH[i];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])}return 0};
// normalkan ordinat agar volume tepat 1 mm di atas luas A (km²); dt dalam jam
function norm1(u,A,dt){let s=0;u.forEach(v=>s+=v);const c=s>0?1000*A/(3600*dt*s):0;return u.map(v=>v*c)}
// HSS SCS untuk durasi Δt (jam), lag (jam)
function uhScs(A,lag,dt){const Tp=dt/2+lag,n=Math.ceil(5*Tp/dt)+1,u=[0];for(let k=1;k<=n;k++)u.push(scsQ(k*dt/Tp));return norm1(u,A,dt)}
// HSS Clark (Tc, R jam) untuk durasi Δt: kurva waktu-luas HEC-HMS, waduk linier CA = Δt/(R + Δt/2), ordinat = rata-rata dua keluaran berurutan
function uhClark(A,Tc,R,dt){const ta=t=>t<=0?0:t>=Tc?1:t/Tc<=0.5?1.414*Math.pow(t/Tc,1.5):1-1.414*Math.pow(1-t/Tc,1.5),n=Math.ceil((Tc+12*R)/dt)+10,ca=dt/(R+0.5*dt),u=[0];let o=0;
 for(let k=1;k<=n;k++){const I=(ta(k*dt)-ta((k-1)*dt))*A*1000/(3600*dt),o1=ca*I+(1-ca)*o;u.push(0.5*(o1+o));o=o1}return norm1(u,A,dt)}
// Snyder setara HEC-HMS: Tc dan R Clark dicari (Nelder-Mead) agar puncak HSS Δt = Cp·A/(3,6·tpR) dan waktu puncak (verteks parabola) = tpR + Δt/2,
// tpR = tp + 0,25(Δt − tp/5,5). Aturan ini sama dengan snyHms di hidrograf.js (diuji untuk Δt = 1 jam) dan diperluas untuk Δt lain.
const SNY={};
function snyClark(A,tp,Cp,dt){const key=[A,tp,Cp,dt].map(v=>(+v).toPrecision(10)).join('|');if(SNY[key])return SNY[key];
 const tpR=tp+0.25*(dt-tp/5.5),Tt=tpR+dt/2,Qt=Cp*A/(3.6*tpR),ft=u=>{let k=1;for(let i=2;i<u.length-1;i++)if(u[i]>u[k])k=i;const y0=u[k-1],y1=u[k],y2=u[k+1],d=y0-2*y1+y2;return[(k+(d<0?0.5*(y0-y2)/d:0))*dt,y1]};
 const F=x=>{const Tc=Math.exp(x[0]),R=Math.max(0.5,Math.exp(x[1])),r=ft(uhClark(A,Tc,R,dt));return ((r[0]-Tt)/Math.max(dt,1))**2+((r[1]-Qt)/Qt)**2};
 const L0=Math.log(Math.max(0.3,tp));let P=[[L0,L0],[L0+0.26,L0],[L0,L0+0.26]],V=P.map(F);
 for(let it=0;it<400;it++){const o=[0,1,2].sort((a,b)=>V[a]-V[b]);P=o.map(i=>P[i]);V=o.map(i=>V[i]);if(V[0]<1e-13)break;
  const c=[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2],r=[2*c[0]-P[2][0],2*c[1]-P[2][1]],fr=F(r);
  if(fr<V[0]){const e=[3*c[0]-2*P[2][0],3*c[1]-2*P[2][1]],fe=F(e);if(fe<fr){P[2]=e;V[2]=fe}else{P[2]=r;V[2]=fr}}
  else if(fr<V[1]){P[2]=r;V[2]=fr}
  else{const k=[(c[0]+P[2][0])/2,(c[1]+P[2][1])/2],fk=F(k);if(fk<V[2]){P[2]=k;V[2]=fk}else{for(const i of[1,2]){P[i]=[(P[0][0]+P[i][0])/2,(P[0][1]+P[i][1])/2];V[i]=F(P[i])}}}}
 const Tc=Math.exp(P[0][0]),R=Math.max(0.5,Math.exp(P[0][1]));return SNY[key]={Tc,R,u:uhClark(A,Tc,R,dt),ok:V[0]<1e-6}}
// hujan jam-jaman (mm per jam, P[i] jatuh pada jam i..i+1) → hujan per langkah Δt (dibagi rata, seperti interpolasi kumulatif HEC-HMS)
function hujanDt(P,dt){const m=Math.round(1/dt);if(Math.abs(m*dt-1)>1e-9)throw new Error('Δt harus membagi 1 jam');const o=[];P.forEach(p=>{for(let a=0;a<m;a++)o.push(p/m)});return o}
// kehilangan SCS-CN kumulatif; imp = % kedap air (seluruh hujan di bagian kedap jadi limpasan)
function excess(p,cn,Ia,imp){const S=25400/cn-254,fi=Math.max(0,Math.min(100,imp||0))/100;let P=0,Q0=0;return p.map(x=>{P+=x;const Q=P>Ia?(P-Ia)*(P-Ia)/(P-Ia+S):0,d=Q-Q0;Q0=Q;return fi*x+(1-fi)*d})}
function conv(pe,u,N){const q=new Array(N).fill(0);pe.forEach((v,i)=>{if(!v)return;for(let k=1;k<u.length&&i+k<N;k++)q[i+k]+=v*u[k]});return q}
// aliran dasar Recession HEC-HMS: Qb = Q0·k^(t/24 jam); setelah puncak, saat debit total turun ke r·Qp, debit total = Q ambang·k^(Δt/24)
function baseRec(qd,B,dt){const n=qd.length,q=new Array(n);if(!B||!(B.Q0>0))return qd.slice();
 for(let t=0;t<n;t++)q[t]=qd[t]+(B.m==='rec'?B.Q0*Math.pow(B.k,t*dt/24):B.Q0);if(B.m!=='rec')return q;
 let m=-1,tp=0;q.forEach((v,t)=>{if(v>m){m=v;tp=t}});const th=B.r*m;let tc=-1;for(let t=tp+1;t<n;t++)if(q[t]<=th){tc=t;break}
 if(tc>=0)for(let t=tc;t<n;t++)q[t]=th*Math.pow(B.k,(t-tc)*dt/24);return q}
// Muskingum HEC-HMS: n ruas (Number of Subreaches), tiap ruas K/n dan X sama; debit awal keluar = debit awal masuk
function musk(I,K,X,n,dt){if(!(K>0))return I.slice();n=Math.max(1,n|0);const Ks=K/n,D=2*Ks*(1-X)+dt,c0=(dt-2*Ks*X)/D,c1=(dt+2*Ks*X)/D,c2=(2*Ks*(1-X)-dt)/D;let q=I.slice();
 for(let s=0;s<n;s++){const o=[q[0]];for(let t=1;t<q.length;t++)o.push(c0*q[t]+c1*q[t-1]+c2*o[t-1]);q=o}return q}
// spec: {dt jam, P hujan jam-jaman total (mm), jam (panjang simulasi, jam), subs:[{nm,A,cn,Ia,imp,tr:'scs'|'snyder',lag (jam),tp,Cp,B:{m,Q0,k,r},K,X,n}]}
function run(spec){const dt=spec.dt||1,p=hujanDt(spec.P,dt),N=Math.round((spec.jam||spec.P.length+72)/dt)+1,out=new Array(N).fill(0),sub=[];
 spec.subs.forEach(s=>{const pe=excess(p,s.cn,s.Ia,s.imp),u=s.tr==='snyder'?snyClark(s.A,s.tp,s.Cp,dt).u:uhScs(s.A,s.lag,dt),qd=conv(pe,u,N),q=baseRec(qd,s.B,dt),r=s.K>0?musk(q,s.K,s.X,s.n,dt):q;
  r.forEach((v,i)=>out[i]+=v);sub.push({nm:s.nm,q,qr:r,pe:pe.reduce((a,b)=>a+b,0)})});
 let m=0,tm=0;out.forEach((v,i)=>{if(v>m){m=v;tm=i}});let vol=0;out.forEach(v=>vol+=v*dt*3600);
 return{dt,t:out.map((_,i)=>i*dt),q:out,qp:m,tp:tm*dt,vol:vol/1e6,sub}}
const API={run,uhScs,uhClark,snyClark,excess,hujanDt,musk,baseRec,SCTH};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.HidroHmsMesin=API;
})(typeof window!=='undefined'?window:this);
