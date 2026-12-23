// Pecahan dari inti.js (perapian tahap E, isi tidak diubah): rumus distribusi frekuensi (mengikuti Hydrognomon) dan perhitungan R.
// Dimuat berurutan sebelum inti.js; semua nama tetap global seperti sebelumnya.
// ===== Rumus mengikuti Hydrognomon (thelma: prob.pas dan stat2.pas) =====
const HM={mean:a=>a.reduce((p,c)=>p+c,0)/a.length};
HM.sd=a=>{const m=HM.mean(a);return Math.sqrt(a.reduce((p,c)=>p+(c-m)**2,0)/(a.length-1))};
HM.skew=a=>{const n=a.length,m=HM.mean(a);let m2=0,m3=0;a.forEach(v=>{m2+=(v-m)**2;m3+=(v-m)**3});m2/=n;m3/=n;return m2?m3/Math.pow(m2,1.5)*Math.sqrt(n*(n-1))/(n-2):(m3==0?0:1e100)};
HM.lm=a=>{const x=[...a].sort((p,q)=>p-q),n=x.length,b=[0,0,0];x.forEach((v,i)=>{let t=1;b[0]+=v;for(let j=1;j<=2;j++){t*=(i+1-j)/(n-j);b[j]+=v*t}});for(let j=0;j<3;j++)b[j]/=n;return{l1:b[0],l2:2*b[1]-b[0],l3:6*b[2]-6*b[1]+b[0]}};
function KolmogSigLev(N,d){const pi=3.141592654,e=N>=50?0:(50-N)/500,z=d*Math.sqrt(N)+e;if(z<0.3)return 1;if(z>8.5)return 0;let k=1,sum=0,term;do{term=Math.exp(-Math.pow((2*k-1)*pi/z,2)/8);sum+=term;k++}while(term>=1e-12);return 1-Math.sqrt(2*pi)*sum/z}
const sgn=v=>v>=0?1:-1;
const aeMax=k=>Math.abs(k)>=0.001?sgn(k)*(gam(1-3*k)-3*gam(1-2*k)*gam(1-k)+2*gam(1-k)**3)/Math.pow(gam(1-2*k)-gam(1-k)**2,1.5):aeMax(-0.001)+(aeMax(0.001001)-aeMax(-0.001001))*(k+0.001)/0.002;
const aeMin=k=>Math.abs(k)>=0.001?sgn(k)*(gam(1+3*k)-3*gam(1+2*k)*gam(1+k)+2*gam(1+k)**3)/Math.pow(gam(1+2*k)-gam(1+k)**2,1.5):aeMin(-0.001)+(aeMin(0.001001)-aeMin(-0.001001))*(k+0.001)/0.002;
function bis(f,a,b,g,tol,inc){let t=0,n=0;while(Math.abs(a-b)>tol&&n<100){n++;t=0.5*(a+b);if(g-f(t)>0){if(inc)a=t;else b=t}else{if(inc)b=t;else a=t}}return t}
const gevMaxP=(m,s,g)=>{const k=bis(aeMax,-10,0.33333,g,0.0005,1);if(Math.abs(k)>0.001){const l=Math.abs(k)*s/Math.sqrt(gam(1-2*k)-gam(1-k)**2);return{k,l,p:m/l-(gam(1-k)-1)/k}}const l=0.78*s;return{k,l,p:m/l-0.5772}};
const gevMaxK=(m,s,k)=>{const l=Math.abs(k)*s/Math.sqrt(gam(1-2*k)-gam(1-k)**2);return{k,l,p:m/l-(gam(1-k)-1)/k}};
const gevMaxL=L=>{const t3=L.l3/L.l2,c=Math.LN2/Math.log(3)-2/(3+t3),k=7.8*c-1.43*c*c;if(Math.abs(k)>=0.001){const l=k*L.l2/(gam(1-k)*(Math.pow(2,k)-1));return{k,l,p:L.l1/l-(gam(1-k)-1)/k}}const l=L.l2/Math.LN2;return{k,l,p:L.l1/l-0.5772}};
const gevMaxLK=(L,k)=>{const l=k*L.l2/(gam(1-k)*(Math.pow(2,k)-1));return{k,l,p:L.l1/l-(gam(1-k)-1)/k}};
const gevMinP=(m,s,g)=>{const k=bis(aeMin,-0.33333,10,g,0.0005,1);if(Math.abs(k)>0.001){const l=Math.abs(k)*s/Math.sqrt(gam(1+2*k)-gam(1+k)**2);return{k,l,p:m/l+(1-gam(1+k))/k}}const l=0.78*s;return{k,l,p:m/l+0.5772}};
const gevMinK=(m,s,k)=>{const l=Math.abs(k)*s/Math.sqrt(gam(1+2*k)-gam(1+k)**2);return{k,l,p:m/l+(1-gam(1+k))/k}};
const gevMinL=L=>{const t3=L.l3/L.l2,c=2/(3-t3)-Math.LN2/Math.log(3),k=7.8*c+4.71*c*c;if(Math.abs(k)>=0.001){const l=k*L.l2/(gam(1+k)*(1-Math.pow(2,-k)));return{k,l,p:L.l1/l+(1-gam(1+k))/k}}const l=L.l2/Math.LN2;return{k,l,p:L.l1/l+0.5772}};
const gevMinLK=(L,k)=>{const l=k*L.l2/(gam(1+k)*(1-Math.pow(2,-k)));return{k,l,p:L.l1/l+(1-gam(1+k))/k}};
const cMax=P=>x=>{if(!(P.l>0))return NaN;if(Math.abs(P.k)>=0.001){const b=1+P.k*(x/P.l-P.p);return b<=0?(P.k>0?0:1):Math.exp(-Math.pow(b,-1/P.k))}return Math.exp(-Math.exp(-x/P.l+P.p))};
const cMin=P=>x=>{if(!(P.l>0))return NaN;if(Math.abs(P.k)>=0.001){const b=1+P.k*(x/P.l-P.p);return b<=0?(P.k>0?0:1):1-Math.exp(-Math.pow(b,1/P.k))}return 1-Math.exp(-Math.exp(x/P.l-P.p))};
const parP=(m,s,g)=>{let a=g>0?-0.3332:1,b=g>0?1:100,t=g>0?0:3,n=0;while(Math.abs(a-b)>0.0005&&n<100){n++;t=0.5*(a+b);if(g-2*(1-t)*Math.sqrt(1+2*t)/(1+3*t)>0)b=t;else a=t}const l=s*(1+t)*Math.sqrt(1+2*t);return{k:t,l,p:m/l-1/(1+t)}};
const parL=L=>{const t3=L.l3/L.l2,k=(1-3*t3)/(t3+1),l=L.l2*(1+k)*(2+k);return{k,l,p:L.l1/l-1/(1+k)}};
const LPT=0.1,LPG=g=>Math.abs(g)<LPT?0:g;
const cPar=P=>x=>{if(!(P.l>0))return NaN;let F;if(Math.abs(P.k)>=0.001){const b=1-P.k*(x/P.l-P.p);F=b<=0?1:1-Math.pow(b,1/P.k)}else F=1-Math.exp(P.p-x/P.l);return Math.min(1,F)};
const ev2P=(m,v)=>{const tg=1+v/(m*m);let a=0,b=0.4999,t=0.25,n=0;while(Math.abs(a-b)>0.0001&&n<100){n++;t=0.5*(a+b);if(tg-gam(1-2*t)/gam(1-t)**2>0)a=t;else b=t}return{k:t,l:m*t/gam(1-t)}};
const ev2L=L=>{const k=Math.log(1+L.l2/L.l1)/Math.LN2;return{k,l:L.l1*k/gam(1-k)}};
const cEv2=P=>x=>x<=0?0:Math.exp(-Math.pow(P.k*x/P.l,-1/P.k));
const wbP=(m,v)=>{const cv=1+v/(m*m),k0=2.56*(Math.exp(0.41*Math.pow(Math.log(cv),0.58))-1);let sh=1/k0,pv,n=0;do{pv=sh;sh=0.5*cv*Math.pow(gam(1/pv),2)/gam(2/pv);sh=0.5*(3*pv-sh);if(!(sh>0))sh=pv*0.5;n++}while(Math.abs(sh-pv)>=0.001&&n<=100);
 if(!isFinite(sh)||sh<=0)return{k:k0,l:m*k0/gam(1+k0)};const kk=1/sh;return{k:kk,l:m/gam(1+1/sh)*kk}};
const wbL=L=>{const k=-Math.log(1-L.l2/L.l1)/Math.LN2;return{k,l:L.l1*k/gam(1+k)}};
const cWb=P=>x=>x<=0?0:1-Math.exp(-Math.pow(x*P.k/P.l,1/P.k));
const cNrm=(mu,sg)=>sg>0?z=>Phi((z-mu)/sg):null;
function hList(x,kap){const pos=x.every(v=>v>0),lx=pos?x.map(Math.log):null,m=HM.mean(x),s=HM.sd(x),g=HM.skew(x),L=HM.lm(x),kok=kap>=0.001&&kap<=0.5,lg=pos?{m:HM.mean(lx),s:HM.sd(lx),g:LPG(HM.skew(lx))}:null;
 const p3=(mm,ss,gg)=>{if(Math.abs(gg)<1e-4)return z=>Phi((z-mm)/ss);const k=4/(gg*gg),la=Math.sqrt(k)/ss;if(gg>0){const c=mm-k/la;return z=>z<=c?0:gP(k,la*(z-c))}const c=mm+k/la;return z=>z>=c?1:1-gP(k,la*(c-z))};
 const gal=()=>{if(g<0)return null;const w=0.5*(-g+Math.sqrt(g*g+4)),ph=(1-Math.pow(w,2/3))/Math.pow(w,1/3),sy=Math.sqrt(Math.log(1+ph*ph)),my=Math.log(s/ph)-sy*sy/2,c=m-s/ph;return z=>z<=c?0:Phi((Math.log(z-c)-my)/sy)};
 const ln=()=>{const sy=Math.sqrt(Math.log(1+(s/m)**2)),my=Math.log(m)-sy*sy/2;return z=>z<=0?0:Phi((Math.log(z)-my)/sy)};
 const ex=(c,la)=>z=>z<=c?0:1-Math.exp(-la*(z-c));
 const e1=(l,p)=>z=>Math.exp(-Math.exp(-z/l+p)),e1n=(l,p)=>z=>1-Math.exp(-Math.exp(z/l-p));
 const E=(f)=>{try{return f()}catch(e){return null}};
 return[['Normal',E(()=>cNrm(m,s))],['Normal (L-Moments)',E(()=>cNrm(L.l1,L.l2*1.77245385))],['LogNormal',pos?E(ln):null],['Galton',E(gal)],['Exponential',E(()=>ex(m-s,1/s))],['Exponential (L-Moments)',E(()=>ex(L.l1-2*L.l2,0.5/L.l2))],
 ['Gamma',pos?E(()=>{const k=m*m/(s*s),r=m/(s*s);return z=>z<=0?0:gP(k,r*z)}):null],['Pearson III',E(()=>p3(m,s,g))],['Log Pearson III',pos?E(()=>{const f=p3(lg.m,lg.s,lg.g);return z=>z<=0?0:f(Math.log(z))}):null],
 ['EV1-Max (Gumbel)',E(()=>e1(0.78*s,m/(0.78*s)-0.5772))],['EV2-Max',pos?E(()=>cEv2(ev2P(m,s*s))):null],['EV1-Min (Gumbel)',E(()=>e1n(0.78*s,m/(0.78*s)+0.5772))],['EV3-Min (Weibull)',pos?E(()=>cWb(wbP(m,s*s))):null],
 ['GEV-Max',E(()=>cMax(gevMaxP(m,s,g)))],['GEV-Min',E(()=>cMin(gevMinP(m,s,g)))],['Pareto',E(()=>cPar(parP(m,s,g)))],
 ['GEV-Max (L-Moments)',E(()=>cMax(gevMaxL(L)))],['GEV-Min (L-Moments)',E(()=>cMin(gevMinL(L)))],['EV1-Max (Gumbel, L-Moments)',E(()=>e1(L.l2/Math.LN2,L.l1*Math.LN2/L.l2-0.5772))],['EV2-Max (L-Moments)',pos?E(()=>cEv2(ev2L(L))):null],['EV1-Min (Gumbel, L-Moments)',E(()=>e1n(L.l2/Math.LN2,L.l1*Math.LN2/L.l2+0.5772))],['EV3-Min (Weibull, L-Moments)',pos?E(()=>cWb(wbL(L))):null],['Pareto (L-Moments)',E(()=>cPar(parL(L)))],
 ['GEV-Max (kappa specified)',kok?E(()=>cMax(gevMaxK(m,s,kap))):null],['GEV-Min (kappa specified)',kok?E(()=>cMin(gevMinK(m,s,kap))):null],['GEV-Max (kappa specified, L-Moments)',kok?E(()=>cMax(gevMaxLK(L,kap))):null],['GEV-Min (kappa specified, L-Moments)',kok?E(()=>cMin(gevMinLK(L,kap))):null]]}
function ksRows(x,kap){const xs=[...x].sort((a,b)=>a-b),n=xs.length;return hList(x,kap).map(([nm,F])=>{let D=NaN;if(F){D=0;xs.forEach((v,i)=>{const c=F(v);if(c===0)return;D=Math.max(D,Math.abs(c-(i+1)/(n+1)));if(!isFinite(c))D=NaN})}return{nm,D,p:isNaN(D)?NaN:KolmogSigLev(n,D)}})}
// Bagi dua sampai selang tidak bisa menyempit lagi (titik tengah = salah satu ujung): hasilnya sama persis dengan mengulang sampai habis.
// Peluang yang dipakai hanya beberapa kala ulang, jadi z-nya disimpan.
const NZ=new Map();
function invN(p){let z=NZ.get(p);if(z!==undefined)return z;let a=-10,b=10;for(let i=0;i<80;i++){const m=(a+b)/2;if(m===a||m===b)break;if(Phi(m)<p)a=m;else b=m}z=(a+b)/2;if(NZ.size>2000)NZ.clear();NZ.set(p,z);return z}
function invG(a,p){let hi=1;while(gP(a,hi)<p&&hi<1e12)hi*=2;let lo=0;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(m===lo||m===hi)break;if(gP(a,m)<p)lo=m;else hi=m}return(lo+hi)/2}
function invGEV(P,F){return Math.abs(P.k)>=0.001?P.l*P.p+(P.l/P.k)*(Math.pow(-Math.log(F),-P.k)-1):P.l*P.p-P.l*Math.log(-Math.log(F))}
// ky (opsional): hanya distribusi itu yang dihitung (selang kepercayaan, ARF, dan bobot titik hanya memakai satu)
function fillQ(o,ky){const mau=k=>!ky||ky===k,x=o.am,m=HM.mean(x),s=HM.sd(x),lx=x.map(Math.log),F=o.T.map(T=>1-1/T),r1=v=>Math.round(v*10)/10;o.mean=m;o.sd=s;o.skew=HM.skew(lx);
 if(mau('gumbel')){const l=0.78*s,p=m/l-0.5772;o.gumbel=F.map(f=>r1(l*p-l*Math.log(-Math.log(f))))}
 if(mau('lognM')){const sy=Math.sqrt(Math.log(1+(s/m)**2)),my=Math.log(m)-sy*sy/2;o.lognM=F.map(f=>r1(Math.exp(my+sy*invN(f))))}if(mau('logn')){const l10=x.map(v=>Math.log10(Math.max(v,0.01))),a=HM.mean(l10),b=HM.sd(l10);o.lg10={m:a,s:b};o.logn=F.map(f=>r1(Math.pow(10,a+b*invN(f))))}
 if(mau('lp3')){const lm=HM.mean(lx),ls=HM.sd(lx),gs=o.skew;if(Math.abs(gs)<1e-4)o.lp3=F.map(f=>r1(Math.exp(lm+ls*invN(f))));else if(Math.abs(gs)<0.05)o.lp3=F.map(f=>{const z=invN(f),K=(2/gs)*(Math.pow(1+gs*z/6-gs*gs/36,3)-1);return r1(Math.exp(lm+ls*K))});else{const k=4/(gs*gs),la=Math.sqrt(k)/ls;o.lp3=gs>0?F.map(f=>r1(Math.exp(lm-k/la+invG(k,f)/la))):F.map(f=>r1(Math.exp(lm+k/la-invG(k,1-f)/la)))}}
 if(mau('gumbelS')){const yy=x.map((_,i)=>-Math.log(-Math.log((i+1)/(x.length+1)))),Yn=HM.mean(yy),Sn=Math.sqrt(yy.reduce((a,v)=>a+(v-Yn)**2,0)/yy.length);o.Yn=Yn;o.Sn=Sn;o.gumbelS=F.map(f=>r1(m+(-Math.log(-Math.log(f))-Yn)/Sn*s))}
 // Modul 1 BTB 2022 subbab 5.2.3 dan 5.2.5: Pearson III dan Log Normal 3 parameter (metode momen pada data asli)
 if(mau('p3')){const g=HM.skew(x);o.p3=F.map(f=>r1(m+s*p3K(g,f)))}
 if(mau('ln3')){const g=HM.skew(x),L3=ln3Par(m,s,g);o.ln3P=L3;o.ln3=L3?F.map(f=>r1(L3.a+Math.exp(L3.my+L3.sy*invN(f)))):F.map(()=>NaN)}
 return o}
// faktor frekuensi Pearson III K(Cs, F): gamma tiga parameter metode momen (sama dengan LP3 tanpa log)
function p3K(g,f){if(Math.abs(g)<1e-4)return invN(f);if(Math.abs(g)<0.05){const z=invN(f);return(2/g)*(Math.pow(1+g*z/6-g*g/36,3)-1)}const k=4/(g*g),r=Math.sqrt(k);return g>0?(invG(k,f)-k)/r:(k-invG(k,1-f))/r}
// LN3 momen: Y = ln(X − a) ~ N(μy, σy); φ = CV(X − a) dari Cs = 3φ + φ³ (rumus Cardano), σy² = ln(1 + φ²), a = x̄ − s/φ
function ln3Par(m,s,g){if(!(g>0)||!(s>0))return null;const q=Math.sqrt(g*g/4+1),ph=Math.cbrt(g/2+q)+Math.cbrt(g/2-q),sy=Math.sqrt(Math.log(1+ph*ph)),a=m-s/ph,my=Math.log(s/ph)-sy*sy/2;return{a,my,sy,ph}}
function gevQs(x,kap){const m=HM.mean(x),s=HM.sd(x),g=HM.skew(x),L=HM.lm(x),kok=kap>=0.001&&kap<=0.5,Ps=[gevMaxP(m,s,g),gevMaxL(L),kok?gevMaxK(m,s,kap):null,kok?gevMaxLK(L,kap):null];
 return Ps.map(P=>R.T.map(T=>P&&P.l>0?invGEV(P,1-1/T):NaN))}
function ksBody(){return ksRows(R.am,KAP).map(r=>{const c=a=>isNaN(r.p)?'<td>N/A</td>':`<td><b style="color:var(--${r.p>a?'c3':'c2'})">${r.p>a?'ACCEPT':'REJECT'}</b></td>`;return`<tr><td>${r.nm}</td>${c(.01)}${c(.05)}${c(.1)}<td>${isNaN(r.p)?'N/A':f(r.p*100,4)+'%'}</td><td>${isNaN(r.D)?'N/A':f(r.D,5)}</td></tr>`}).join('')}

function gevNLL(x,k,l,p){if(!(l>0))return Infinity;let s=x.length*Math.log(l);for(const v of x){const z=v/l-p;if(Math.abs(k)<1e-7)s+=z+Math.exp(-z);else{const t=1+k*z;if(t<=0)return Infinity;s+=(1/k+1)*Math.log(t)+Math.pow(t,-1/k)}}return s}
function nmin(f,x0,it){const n=x0.length;let S=[x0.slice()];for(let i=0;i<n;i++){const y=x0.slice();y[i]=y[i]!==0?y[i]*1.1:0.01;S.push(y)}let F=S.map(f);
 for(let k=0;k<it;k++){const o=F.map((_,i)=>i).sort((a,b)=>F[a]-F[b]);S=o.map(i=>S[i]);F=o.map(i=>F[i]);if(Math.abs(F[n]-F[0])<1e-13&&k>50)break;
  const c=Array(n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)c[j]+=S[i][j]/n;const ap=(a,b,t)=>a.map((v,j)=>v+t*(b[j]-v)),xr=ap(c,S[n],-1),fr=f(xr);
  if(fr<F[0]){const xe=ap(c,S[n],-2),fe=f(xe);if(fe<fr){S[n]=xe;F[n]=fe}else{S[n]=xr;F[n]=fr}}else if(fr<F[n-1]){S[n]=xr;F[n]=fr}else{const xc=fr<F[n]?ap(c,S[n],-.5):ap(c,S[n],.5),fc=f(xc);if(fc<Math.min(fr,F[n])){S[n]=xc;F[n]=fc}else{for(let i=1;i<=n;i++){S[i]=ap(S[0],S[i],.5);F[i]=f(S[i])}}}}
 const b=F.indexOf(Math.min(...F));return{x:S[b],f:F[b]}}
function gevMLE(x,bounded,P0,fixK){if(x.length<8||!P0||!(P0.l>0)||!isFinite(P0.p))return null;
 const lim=v=>[Math.min(v*.5,v*2),Math.max(v*.5,v*2)],B=[lim(P0.k),lim(P0.l),lim(P0.p)],cl=(v,b)=>Math.min(Math.max(v,b[0]),b[1]);
 const pr=q=>{const r=bounded?[cl(q[0],B[0]),cl(q[1],B[1]),cl(q[2],B[2])]:q.slice();if(fixK)r[0]=P0.k;return r},obj=q=>{const r=pr(q);return gevNLL(x,r[0],r[1],r[2])+(bounded?1e-6*q.reduce((a,v,i)=>a+Math.abs(v-r[i]),0):0)};
 let best=null;(fixK?[[P0.k,P0.l,P0.p],[P0.k,P0.l*.9,P0.p*1.1]]:[[P0.k,P0.l,P0.p],[0.1,P0.l,P0.p],[-0.1,P0.l,P0.p],[0.01,P0.l*.9,P0.p*1.1]]).forEach(st=>{let r=nmin(obj,st,4000);r=nmin(obj,r.x,4000);if(isFinite(r.f)&&(!best||r.f<best.f))best=r});
 if(!best)return null;const q=pr(best.x);return{k:q[0],l:q[1],p:q[2],nll:gevNLL(x,q[0],q[1],q[2]),B,edge:bounded?[fixK?1:0,1,2].filter((v,ix,a)=>a.indexOf(v)==ix&&(fixK?v>0:true)).filter(i=>Math.abs(q[i]-B[i][0])<1e-3*Math.abs(B[i][0])||Math.abs(q[i]-B[i][1])<1e-3*Math.abs(B[i][1])).map(i=>['κ','λ','ψ'][i]):[]}}
function mleVars(x){const m=HM.mean(x),sd=HM.sd(x),L=HM.lm(x),kok=KAP>=0.001&&KAP<=0.5;return[['GEV-Max',gevMaxP(m,sd,HM.skew(x)),0],['GEV-Max (L-Moments)',gevMaxL(L),0],['GEV-Max (kappa specified)',kok?gevMaxK(m,sd,KAP):null,1],['GEV-Max (kappa specified, L-Moments)',kok?gevMaxLK(L,KAP):null,1]]}
const mleBad=(x,P)=>x.length<15||P.k>0.5;
function mleHtml(){const x=R.am,Tn=R.T,V=mleVars(x);let rows='',notes='',bads='';
 V.forEach(([nm,P0,fx])=>{if(!P0||!(P0.l>0)){rows+=`<tr><td>${nm}</td><td colspan="${5+Tn.length}">tidak dapat dihitung untuk data ini</td></tr>`;return}
  const A=gevMLE(x,true,P0,fx),Bf=gevMLE(x,false,P0,fx);if(!A||!Bf)return;const ub=!fx&&mleBad(x,Bf);if(ub)bads+=`<li>${nm}: MLE tanpa batas memberi κ = ${f(Bf.k,3)} dan hujan ${Tn.includes(100)?100:Tn[Tn.length-1]} tahunan ${f(invGEV(Bf,1-1/(Tn.includes(100)?100:Tn[Tn.length-1])),0)} mm.</li>`;
  const row=(lb,P,n)=>`<tr><td>${lb}</td><td>${f(P.k,5)}</td><td>${f(P.l,4)}</td><td>${f(P.p,5)}</td><td>${f(-n,3)}</td>${Tn.map(T=>`<td>${f(invGEV(P,1-1/T),1)}</td>`).join('')}</tr>`;
  rows+=`<tr><th colspan="${5+Tn.length}" style="text-align:left">${nm}${nm=='GEV-Max'?' (sama dengan menu Parameters MLE Hydrognomon)':' (tambahan, tidak ada di Hydrognomon)'}${fx?' (κ tetap = '+f(P0.k,4)+')':''}</th></tr>`+row('Awal (metode asal)',P0,gevNLL(x,P0.k,P0.l,P0.p))+row('MLE, batas Hydrognomon (0,5×–2×)',A,A.nll)+(fx?'':row(ub?'MLE tanpa batas <b style="color:var(--c2)">(tidak layak dipakai)</b>':'MLE tanpa batas',Bf,Bf.nll));
  if(A.edge.length)notes+=`<li>${nm}: solusi menempel di batas ${A.edge.join(', ')}.</li>`});
 return `<div class="card" id="mlebox"><h2>MLE untuk GEV-Max (4 metode penaksiran parameter)</h2><div class="sub">Parameterisasi Hydrognomon: F(x) = exp{−[1 + κ(x/λ − ψ)]^(−1/κ)}. κ &lt; 0: ekor atas terbatas. κ &gt; 0: ekor atas tidak terbatas. Nilai awal tiap metode adalah parameter dari metodenya (momen, L-moment, kappa specified, kappa specified L-moment).</div>
 <div class="sc"><table><tr><th>Varian / metode</th><th>κ</th><th>λ</th><th>ψ</th><th>ln L</th>${Tn.map(T=>`<th>T=${T}</th>`).join('')}</tr>${rows}</table></div>
 ${bads?`<div class="w" style="border-left-color:var(--c2)"><b>MLE tanpa batas tidak layak dipakai untuk data ini.</b> ${x.length<15?'Data hanya '+x.length+' tahun (kurang dari 15), terlalu pendek untuk menaksir κ dengan likelihood bebas. ':''}Nilai κ di atas 0,5 berarti ekor atas sangat berat sehingga hujan kala ulang besar tidak wajar.<ul>${bads}</ul>Pakai baris "MLE, batas Hydrognomon" atau metode asal.</div>`:''}
 <div class="nt">${notes?'Solusi yang menempel di batas ditentukan oleh batas, bukan puncak likelihood:<ul>'+notes+'</ul>':'Pembanding dengan menu Parameters MLE Hydrognomon.'}<details class="nrc"><summary>Rincian metode</summary><div>Hydrognomon membatasi pencarian MLE pada 0,5× sampai 2× nilai awal. Menu Parameters MLE Hydrognomon hanya menyediakan GEV-Max; tiga metode lainnya (L-Moments, kappa specified, kappa specified L-Moments) adalah tambahan aplikasi ini dan tidak bisa dibandingkan dengan Hydrognomon. Pada metode dengan κ tetap, hanya λ dan ψ yang dioptimalkan.</div></details></div>${mleSimple(V,x)}</div>`}
function mleSimple(V,x){const P0=V[0][1];if(!P0||!(P0.l>0))return'';const A=gevMLE(x,true,P0,0),Bf=gevMLE(x,false,P0,0);if(!A||!Bf)return'';const T=R.T.includes(100)?100:R.T[R.T.length-1],q=P=>invGEV(P,1-1/T),ub=mleBad(x,Bf),a=q(P0),b=q(A),c=q(Bf),vs=ub?[a,b]:[a,b,c],lo=Math.min(...vs),hi=Math.max(...vs),n=x.length;
 return `<div class="card" style="margin-top:12px"><h3 style="font-size:15px;margin:0 0 6px">Intinya</h3>
 <div style="line-height:1.55">MLE adalah cara lain menebak hujan langka dari data yang ada. Untuk hujan ${T} tahunan: momen ${f(a,0)} mm, MLE ${ub?f(b,0)+' mm (MLE tanpa batas diabaikan karena tidak layak untuk data ini)':f(b,0)+'–'+f(c,0)+' mm'}. ${(hi-lo)/lo>0.15?'Selisihnya besar ('+f((hi-lo)/lo*100,0)+'%), jadi pakai sebagai rentang, bukan satu angka.':'Selisihnya kecil ('+f((hi-lo)/lo*100,0)+'%), jadi hasilnya relatif stabil.'}</div></div>`}
function ksHtml(){
 return`<div class="card" id="ksbox"><h2>Uji Kolmogorov-Smirnov, seluruh distribusi</h2><div class="sm"><span>Kappa (κ) untuk GEV “kappa specified”</span>: <b id="kapv" class="notr">${f(KAP,2)}</b> ${HidroIkut.rujuk(MRJ)}</div>
 <div class="sc"><table><tr><th>K-S test untuk: seluruh data (n = ${R.am.length})</th><th>α = 1%</th><th>α = 5%</th><th>α = 10%</th><th>Attained α</th><th>DMax</th></tr><tbody id="ksb">${ksBody()}</tbody></table></div>
 <div id="kapw">${kapWarn()}</div><div class="nt">Pembanding dengan Hydrognomon. ACCEPT = Attained α lebih besar dari taraf α; “N/A” = parameter tidak dapat diestimasi.<details class="nrc"><summary>Rincian metode (rumus Hydrognomon)</summary><div>Catatan kesesuaian dengan Hydrognomon: untuk Log Pearson III pada tabel ini, skewness logaritma bernilai kecil (di bawah 0,1) dianggap nol, dan skewness negatif dipakai sebagai nilai mutlaknya (sebaran diperlakukan miring ke kanan), karena begitulah hasil Hydrognomon. Aturan ini hanya untuk tabel K-S ini. Tab hujan rencana dan uji Smirnov-Kolmogorov/Chi-kuadrat di atas memakai skewness logaritma yang sebenarnya, termasuk nilai kecil dan negatif. Data yang jatuh di bawah batas bawah sebaran (peluang teoretis tepat 0, misalnya pada Exponential) tidak ikut dihitung dalam DMax, seperti pada Hydrognomon. Rumus mengikuti kode sumber Hydrognomon (thelma: stat2.pas dan prob.pas): Attained α = KolmogSigLev(n, DMax), yaitu deret Kolmogorov dengan koreksi z = DMax·√n + (50 − n)/500 untuk n &lt; 50; skewness memakai faktor n²/((n−1)(n−2)); Gumbel memakai konstanta 0,78 dan 0,5772; GEV dengan L-Moments memakai pendekatan κ ≈ 7,8c − 1,43c² (Max) dan 7,8c + 4,71c² (Min). Asumsi yang belum bisa saya pastikan dari file yang ada: L-moments dihitung tak bias dan peluang empiris Weibull. Parameter diestimasi dari data yang sama (metode momen, atau L-moments bila tertulis), sehingga uji cenderung terlalu longgar. Konvensi kappa: κ &gt; 0 = ekor atas berat (tipe Fréchet), κ = −k Hosking.</div></details></div></div>`}
// Impor Excel
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NUM=v=>typeof v==='number'?v:(typeof v==='string'&&v.trim()!==''&&isFinite(v)?+v:NaN);
function toD(v){let t;if(typeof v==='number'){if(v<20000||v>80000)return null;t=Date.UTC(1899,11,30)+Math.floor(v)*864e5}else if(typeof v==='string'){const m=v.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m)return null;t=Date.UTC(+m[1],m[2]-1,+m[3])}else if(v instanceof Date)t=Date.UTC(v.getFullYear(),v.getMonth(),v.getDate());else return null;return t}
function parseTable(name,rows){const W=Math.max(0,...rows.map(r=>r?r.length:0));let dc=-1;
 for(let c=0;c<W&&dc<0;c++){let n=0,d=0;for(let i=0;i<rows.length&&n<200;i++){const v=rows[i]&&rows[i][c];if(v===null||v===undefined||v==='')continue;n++;if(toD(v)!==null)d++}if(n>=30&&d/n>0.8)dc=c}
 if(dc<0)return[];const di=[];rows.forEach((r,i)=>{if(r&&toD(r[dc])!==null)di.push(i)});const i0=di[0],out=[];
 for(let c=0;c<W;c++){if(c==dc)continue;const vals=di.map(i=>rows[i][c]),nums=vals.filter(v=>!isNaN(NUM(v)));if(nums.length<30)continue;
  const h=rows[i0-1]&&rows[i0-1][c],hs=typeof h==='string'?h.trim():'';
  if(!hs&&nums.length>=vals.length*0.9&&nums.slice(0,50).every((v,k)=>NUM(v)===NUM(nums[0])+k))continue;
  let a=0,b=vals.length-1;while(a<=b&&isNaN(NUM(vals[a])))a++;while(b>=a&&isNaN(NUM(vals[b])))b--;
  const pts=[];for(let k=a;k<=b;k++)pts.push([toD(rows[di[k]][dc]),NUM(vals[k])]);out.push({name:hs||(name+'-'+c),pts})}
 return out}
const zu=q=>{const t=Math.sqrt(-2*Math.log(q));return t-(2.515517+0.802853*t+0.010328*t*t)/(1+1.432788*t+0.189269*t*t+0.001308*t*t*t)};
const zq1=q=>q<=0.5?zu(q):-zu(1-q);
function analyze(S,src){const by=new Map(),pts={};let fill=0,neg=0;
 S.forEach(s=>{let sum=0,mx=0,wet=0,n=0;const w=wOf(s.name),seen=s.pts.every((p,i)=>!i||p[0]>s.pts[i-1][0])?null:new Set();// tanggal urut = tidak mungkin ganda
  s.pts.forEach(([t,v])=>{if(isNaN(v)||v<-9000){fill++;return}if(v<0){neg++;return}if(seen){if(seen.has(t))return;seen.add(t)}n++;sum+=v;mx=Math.max(mx,v);if(v>=1)wet++;if(w>0){let e=by.get(t);if(!e)by.set(t,e=[0,0]);e[0]+=v*w;e[1]+=w}});
  if(n)pts[s.name]={mean:sum/n,max:mx,wet:wet/n*100,annual:sum/(n/365.25)}});
 const days=[...by.keys()].sort((a,b)=>a-b);if(days.length<365)return{err:'Data valid hanya '+days.length+' hari (minimal 365). Format yang dibaca: kolom A tanggal, kolom B curah hujan harian (mm/hari).'};
 const am={},cnt={},mon=Array(12).fill(0);
 days.forEach(t=>{const e=by.get(t),a=e[0]/e[1],y=yrOf(t);am[y]=Math.max(am[y]||0,a);cnt[y]=(cnt[y]||0)+1;mon[moOf(t)]+=a});
 const years=Object.keys(am).map(Number).sort((a,b)=>a-b),x=years.map(y=>am[y]),n=x.length;
 if(n<3)return{err:'Hanya '+n+' tahun data; analisa frekuensi butuh minimal 3 tahun.'};
 const mu=x.reduce((a,b)=>a+b)/n,sd=Math.sqrt(x.reduce((a,b)=>a+(b-mu)**2,0)/(n-1)),al=sd*Math.sqrt(6)/Math.PI,u=mu-0.5772*al;
 const y=x.map(v=>Math.log10(Math.max(v,0.01))),ym=y.reduce((a,b)=>a+b)/n,ys=Math.sqrt(y.reduce((a,b)=>a+(b-ym)**2,0)/(n-1)),g=(ys>0&&n>2?n*y.reduce((a,b)=>a+(b-ym)**3,0)/((n-1)*(n-2)*ys**3):0);
 const K=(z,k)=>{k=k/6;return z+(z*z-1)*k+(z**3-6*z)*k*k/3-(z*z-1)*k**3+z*k**4+k**5/3},r1=v=>Math.round(v*10)/10,T=DEF.T;
 const bad=years.filter(yy=>cnt[yy]<300).map(yy=>yy+' ('+cnt[yy]+' hari)');
 const fmt=d=>new Date(d).toISOString().slice(0,10);
 return{am:x.map(v=>Math.round(v*100)/100),years,T,mean:mu,sd,skew:g,gumbel:T.map(t=>r1(u-al*Math.log(-Math.log(1-1/t)))),lp3:T.map(t=>r1(10**(ym+K(zq1(1/t),g)*ys))),logn:T.map(t=>r1(10**(ym+zq1(1/t)*ys))),
  pts,monthly:mon.map(v=>v/(days.length/365.25)),nd:days.length,fill,neg,src:'Sumber: '+src+'. '+Object.keys(pts).length+' seri, '+fmt(days[0])+' s/d '+fmt(days[days.length-1])+'. Satuan diasumsikan mm/hari.',warn:bad.length?'Tahun dengan data kurang dari 300 hari (hujan maksimum tahunannya bisa terpotong): '+bad.join(', ')+'.':''}}
