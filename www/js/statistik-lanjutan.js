// ===== Statistik lanjutan hujan rencana (Des 2026, dari kajian perangkat lunak pembanding) =====
// Kartu pembanding di tab 4 bagian D, sesudah "MLE untuk GEV". Tidak mengubah hujan rencana, metode dipakai, maupun hasil lain.
// Isi:
//  1. Enam distribusi (Gumbel, GEV, Pearson III, Log Pearson III, Log Normal, Log Normal 3 parameter), masing-masing ditaksir
//     dengan tiga cara: momen (sama persis dengan kolom tabel hujan rencana), L-moment (Hosking dan Wallis, 1997, lampiran A),
//     dan kemungkinan maksimum/ML (Nelder-Mead; Gumbel dan Log Normal bentuk tertutup; LN3 profil likelihood ambang).
//  2. Uji Anderson-Darling (A², Anderson dan Darling, 1954; Stephens, 1974) dan PPCC (Filliben, 1975; Vogel, 1986).
//     Parameter ditaksir dari data, sehingga tabel kritis baku tidak berlaku. Nilai p dihitung dengan bootstrap parametrik
//     (Stute dkk., 1993): sampel acak dari distribusi hasil taksiran, ditaksir ulang dengan cara yang sama, lalu A² dan r dihitung ulang.
//  3. Uji pencilan bawah berganda MGBT (Cohn dkk., 2013; Bulletin 17C, England dkk., 2019): sapuan keluar α = 0,005 dari median,
//     sapuan masuk α = 0,10 dari data terkecil. Nilai p statistik ω_k dari simulasi Monte Carlo sampel normal baku (distribusi nol eksak).
// Pemilihan: kombinasi layak = parameter sah, p AD ≥ 0,05 dan p PPCC ≥ 0,05; per distribusi dipilih cara penaksiran dengan A² terkecil;
// pembanding keseluruhan = jumlah peringkat A² dan r terkecil. Semua acak memakai benih tetap, jadi hasil dapat diulang.
(function(){'use strict';
const SLB=200,MCN=20000,SEED=20261221,ALPHA=0.05;
const g=(v,d=1)=>isFinite(v)?f(v,d):'-';
const D=[['gum','Gumbel'],['gev','GEV'],['p3','Pearson III'],['lp3','Log Pearson III'],['ln','Log Normal'],['ln3','Log Normal 3 parameter']];
const E=[['mom','Momen'],['lm','L-moment'],['ml','ML']];
const DN=Object.fromEntries(D),EN=Object.fromEntries(E);
// posisi plot PPCC (Stedinger dkk., 1993, tabel 18.3.1): Gringorten untuk Gumbel/GEV, Blom untuk normal/lognormal, Cunnane untuk Pearson III
const PPA={gum:0.44,gev:0.44,ln:0.375,ln3:0.375,p3:0.40,lp3:0.40};
// ---------- bilangan acak berbenih ----------
function rng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 let sp=null;const un=()=>{let v;do v=u();while(v<=0||v>=1);return v};
 const nr=()=>{if(sp!==null){const v=sp;sp=null;return v}const r=Math.sqrt(-2*Math.log(un())),t=2*Math.PI*u();sp=r*Math.sin(t);return r*Math.cos(t)};
 // gamma(α, 1): Marsaglia dan Tsang (2000); α < 1 lewat G(α+1)·U^(1/α)
 const ga=al=>{if(al<1)return ga(al+1)*Math.pow(un(),1/al);const d=al-1/3,c=1/Math.sqrt(9*d);for(;;){let x,v;do{x=nr();v=1+c*x}while(v<=0);v=v*v*v;const U=un();if(U<1-0.0331*x*x*x*x)return d*v;if(Math.log(U)<0.5*x*x+d*(1-v+Math.log(v)))return d*v}};
 return{u:un,n:nr,ga}}
// ---------- statistik sampel ----------
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function lmom(a){const x=[...a].sort((p,q)=>p-q),n=x.length;let b0=0,b1=0,b2=0;for(let i=0;i<n;i++){const v=x[i];b0+=v;b1+=v*i/(n-1);b2+=v*i*(i-1)/((n-1)*(n-2))}b0/=n;b1/=n;b2/=n;const l2=2*b1-b0,l3=6*b2-6*b1+b0;return{l1:b0,l2,t3:l3/l2}}
// ---------- fungsi distribusi (parameter ala Hosking dan Wallis, 1997) ----------
const CDF={
 gum:P=>x=>Math.exp(-Math.exp(-(x-P.xi)/P.a)),
 gev:P=>x=>{if(Math.abs(P.k)<1e-7)return Math.exp(-Math.exp(-(x-P.xi)/P.a));const y=1-P.k*(x-P.xi)/P.a;if(y<=0)return P.k>0?1:0;return Math.exp(-Math.pow(y,1/P.k))},
 p3:P=>x=>p3F(P,x),lp3:P=>x=>x>0?p3F(P,Math.log(x)):0,
 ln:P=>x=>x>0?Phi((Math.log(x)-P.mu)/P.s):0,
 ln3:P=>x=>x>P.c?Phi((Math.log(x-P.c)-P.mu)/P.s):0};
function p3F(P,x){if(Math.abs(P.g)<1e-4)return Phi((x-P.mu)/P.s);const al=4/(P.g*P.g),be=P.s*Math.abs(P.g)/2,xi=P.mu-2*P.s/P.g;return P.g>0?(x<=xi?0:gP(al,(x-xi)/be)):(x>=xi?1:1-gP(al,(xi-x)/be))}
const QF={
 gum:(P,p)=>P.xi-P.a*Math.log(-Math.log(p)),
 gev:(P,p)=>Math.abs(P.k)<1e-7?P.xi-P.a*Math.log(-Math.log(p)):P.xi+P.a*(1-Math.pow(-Math.log(p),P.k))/P.k,
 p3:(P,p)=>P.mu+P.s*p3K(P.g,p),lp3:(P,p)=>Math.exp(P.mu+P.s*p3K(P.g,p)),
 ln:(P,p)=>Math.exp(P.mu+P.s*invN(p)),ln3:(P,p)=>P.c+Math.exp(P.mu+P.s*invN(p))};
// sampel acak dari distribusi
const RND={
 gum:(P,r)=>P.xi-P.a*Math.log(-Math.log(r.u())),gev:(P,r)=>QF.gev(P,r.u()),
 p3:(P,r)=>p3R(P,r),lp3:(P,r)=>Math.exp(p3R(P,r)),
 ln:(P,r)=>Math.exp(P.mu+P.s*r.n()),ln3:(P,r)=>P.c+Math.exp(P.mu+P.s*r.n())};
function p3R(P,r){if(Math.abs(P.g)<1e-4)return P.mu+P.s*r.n();const al=4/(P.g*P.g),be=P.s*Math.abs(P.g)/2,xi=P.mu-2*P.s/P.g;return P.g>0?xi+be*r.ga(al):xi-be*r.ga(al)}
// ---------- log-likelihood negatif ----------
function nllGev(x,xi,a,k){if(!(a>0))return Infinity;let s=x.length*Math.log(a);for(const v of x){let y;if(Math.abs(k)<1e-7)y=(v-xi)/a;else{const t=1-k*(v-xi)/a;if(t<=0)return Infinity;y=-Math.log(t)/k}s+=(1-k)*y+Math.exp(-y)}return s}
function nllP3(x,mu,s,gm){if(!(s>0))return Infinity;if(Math.abs(gm)<1e-3){let q=x.length*Math.log(s);for(const v of x)q+=0.5*((v-mu)/s)**2;return q}
 const al=4/(gm*gm),be=s*Math.abs(gm)/2,xi=mu-2*s/gm,lg=lgm(al),lb=Math.log(be);let q=0;for(const v of x){const t=gm>0?(v-xi)/be:(xi-v)/be;if(!(t>0))return Infinity;q-=(al-1)*Math.log(t)-t-lb-lg}return q}
// ---------- penaksiran parameter ----------
// Pearson III dari L-moment: pendekatan rasional Hosking dan Wallis (1997) A.9
function p3Lm(L){const t=L.t3;if(!(L.l2>0)||!isFinite(t)||Math.abs(t)>=1)return null;let al;
 if(Math.abs(t)<1e-6)return{mu:L.l1,s:L.l2*Math.sqrt(Math.PI),g:0};
 if(Math.abs(t)>=1/3){const z=1-Math.abs(t);al=(0.36067*z-0.59567*z*z+0.25361*z*z*z)/(1-2.78861*z+2.56096*z*z-0.77045*z*z*z)}else{const z=3*Math.PI*t*t;al=(1+0.2906*z)/(z+0.1882*z*z+0.0442*z*z*z)}
 return{mu:L.l1,s:L.l2*Math.sqrt(Math.PI)*Math.sqrt(al)*Math.exp(lgm(al)-lgm(al+0.5)),g:2*Math.sign(t)/Math.sqrt(al)}}
// GEV dari L-moment: Hosking dkk. (1985), k ≈ 7,8590c + 2,9554c²
function gevLm(L){if(!(L.l2>0)||!(L.t3>-0.9&&L.t3<0.99))return null;const c=2/(3+L.t3)-Math.LN2/Math.log(3);let k=7.8590*c+2.9554*c*c;
 // dihaluskan dengan Newton-Raphson pada τ3 = 2(1 − 3^−k)/(1 − 2^−k) − 3 (Hosking, 1991, rutin PELGEV)
 const t3k=q=>Math.abs(q)<1e-6?2*Math.log(3)/Math.LN2-3:2*(1-Math.pow(3,-q))/(1-Math.pow(2,-q))-3;for(let i=0;i<20;i++){const h=1e-6,fk=t3k(k)-L.t3,d=(t3k(k+h)-t3k(k-h))/(2*h);if(!(Math.abs(d)>0))break;const st=fk/d;k-=st;if(Math.abs(st)<1e-10)break}if(Math.abs(k)<1e-7){const a=L.l2/Math.LN2;return{xi:L.l1-EG*a,a,k:0}}
 const g1=gam(1+k);if(!(g1>0)||!isFinite(g1))return null;const a=L.l2*k/((1-Math.pow(2,-k))*g1);return a>0?{xi:L.l1-a*(1-g1)/k,a,k}:null}
// Log Normal 3 parameter (generalized normal) dari L-moment: Hosking dan Wallis (1997) A.8
function ln3Lm(L){const t=L.t3;if(!(L.l2>0)||!(t>0)||t>=0.95)return null;const t2=t*t,k=-t*(2.0466534-3.6544371*t2+1.8396733*t2*t2-0.20360244*t2*t2*t2)/(1-2.0182173*t2+1.2420401*t2*t2-0.21741801*t2*t2*t2);
 const e=Math.exp(k*k/2),a=L.l2*k*Math.exp(-k*k/2)/(1-2*Phi(-k/Math.SQRT2)),xi=L.l1-a/k*(1-e);if(!(a>0)||!(k<0))return null;return{c:xi+a/k,mu:Math.log(a/(-k)),s:-k}}
function gumMl(x){const n=x.length,m=mean(x),xm=Math.min(...x),sd=Math.sqrt(x.reduce((s,v)=>s+(v-m)**2,0)/(n-1));if(!(sd>0))return null;
 const h=a=>{let sw=0,sxw=0;for(const v of x){const w=Math.exp(-(v-xm)/a);sw+=w;sxw+=v*w}return m-a-sxw/sw};let lo=sd*0.02,hi=sd*5;if(h(lo)*h(hi)>0)return null;
 for(let i=0;i<200;i++){const md=(lo+hi)/2;if(h(lo)*h(md)<=0)hi=md;else lo=md}const a=(lo+hi)/2;let sw=0;for(const v of x)sw+=Math.exp(-(v-xm)/a);return{xi:xm-a*Math.log(sw/n),a}}
// Nelder-Mead (Nelder dan Mead, 1965) dengan henti relatif 1e-10 pada nilai fungsi; diulang sekali dari titik hasil
function nm1(fn,x0,it){const n=x0.length;let S=[x0.slice()];for(let i=0;i<n;i++){const y=x0.slice();y[i]=y[i]!==0?y[i]*1.08:0.05;S.push(y)}let F=S.map(fn);
 for(let k=0;k<it;k++){const o=F.map((_,i)=>i).sort((a,b)=>F[a]-F[b]);S=o.map(i=>S[i]);F=o.map(i=>F[i]);if(isFinite(F[n])&&Math.abs(F[n]-F[0])<=1e-10*(1+Math.abs(F[0])))break;
  const c=Array(n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)c[j]+=S[i][j]/n;const ap=(a,b,t)=>a.map((v,j)=>v+t*(b[j]-v)),xr=ap(c,S[n],-1),fr=fn(xr);
  if(fr<F[0]){const xe=ap(c,S[n],-2),fe=fn(xe);if(fe<fr){S[n]=xe;F[n]=fe}else{S[n]=xr;F[n]=fr}}else if(fr<F[n-1]){S[n]=xr;F[n]=fr}else{const xc=fr<F[n]?ap(c,S[n],-.5):ap(c,S[n],.5),fc=fn(xc);if(fc<Math.min(fr,F[n])){S[n]=xc;F[n]=fc}else{for(let i=1;i<=n;i++){S[i]=ap(S[0],S[i],.5);F[i]=fn(S[i])}}}}
 const b=F.indexOf(Math.min(...F));return{x:S[b],f:F[b]}}
function nm(fn,x0){const r=nm1(fn,x0,2000);return nm1(fn,r.x,2000)}
function gevMl(x,P0){if(!P0)return null;const fn=q=>nllGev(x,q[0],Math.exp(q[1]),q[2]);let best=null;
 for(const k0 of [P0.k,0,0.1,-0.1]){const r=nm(fn,[P0.xi,Math.log(P0.a),k0]);if(isFinite(r.f)&&(!best||r.f<best.f))best=r}
 return best?{xi:best.x[0],a:Math.exp(best.x[1]),k:best.x[2]}:null}
// ML Pearson III: bentuk α = 4/γ² harus > 1 (|γ| < 2); di bawahnya likelihood tidak terbatas (ambang mendekati data terkecil)
function p3Ml(x,starts){const fn=q=>Math.abs(q[2])>=2?Infinity:nllP3(x,q[0],Math.exp(q[1]),q[2]);let best=null;
 for(const P0 of starts){if(!P0||!(P0.s>0))continue;const g0=Math.max(-1.9,Math.min(1.9,P0.g||0));const r=nm(fn,[P0.mu,Math.log(P0.s),Math.abs(g0)<1e-3?0.05:g0]);if(isFinite(r.f)&&(!best||r.f<best.f))best=r}
 return best?{mu:best.x[0],s:Math.exp(best.x[1]),g:best.x[2]}:null}
// ML LN3: profil likelihood terhadap ambang c (c < data terkecil); μ dan σ bentuk tertutup untuk setiap c
function ln3Ml(x){const n=x.length,xm=Math.min(...x),xM=Math.max(...x),rg=Math.max(xM-xm,1e-6);
 const pl=c=>{let s=0,s2=0;for(const v of x){const z=Math.log(v-c);s+=z;s2+=z*z}const mu=s/n,va=s2/n-mu*mu;return va>0?-s-n*Math.log(Math.sqrt(va)):-Infinity};
 const t0=Math.log(rg*1e-5),t1=Math.log(rg*200),N=160;let bi=0,bv=-Infinity;const tv=i=>t0+(t1-t0)*i/N;for(let i=0;i<=N;i++){const v=pl(xm-Math.exp(tv(i)));if(v>bv){bv=v;bi=i}}
 if(bi===0||bi===N)return null; // maksimum di batas pencarian: tidak ada maksimum lokal yang sah
 let a=tv(bi-1),b=tv(bi+1);const gr=(Math.sqrt(5)-1)/2;for(let i=0;i<80;i++){const c1=b-gr*(b-a),c2=a+gr*(b-a);if(pl(xm-Math.exp(c1))>pl(xm-Math.exp(c2)))b=c2;else a=c1}
 const c=xm-Math.exp((a+b)/2),z=x.map(v=>Math.log(v-c)),mu=mean(z),s=Math.sqrt(z.reduce((q,v)=>q+(v-mu)**2,0)/n);return s>0?{c,mu,s}:null}
// fit(d, e, x): parameter atau null. Cara momen = rumus kolom tabel hujan rencana (fillQ, gevMaxP, ln3Par) agar angkanya sama.
function fit(d,e,x){const n=x.length;if(n<5)return null;const pos=x.every(v=>v>0);
 if(d==='gum'){if(e==='mom'){const s=HM.sd(x),a=0.78*s;return a>0?{xi:HM.mean(x)-0.5772*a,a}:null}if(e==='lm'){const L=lmom(x);return L.l2>0?{xi:L.l1-EG*L.l2/Math.LN2,a:L.l2/Math.LN2}:null}return gumMl(x)}
 if(d==='gev'){if(e==='mom'){const P=gevMaxP(HM.mean(x),HM.sd(x),HM.skew(x));return P&&P.l>0&&isFinite(P.p)?{xi:P.l*P.p,a:P.l,k:-P.k}:null}const L=gevLm(lmom(x));return e==='lm'?L:gevMl(x,L)}
 if(d==='p3'||d==='lp3'){if(d==='lp3'&&!pos)return null;const y=d==='lp3'?x.map(Math.log):x;const M={mu:HM.mean(y),s:HM.sd(y),g:HM.skew(y)};if(!(M.s>0))return null;if(e==='mom')return M;const L=p3Lm(lmom(y));return e==='lm'?L:p3Ml(y,[L,M])}
 if(d==='ln'){if(!pos)return null;const y=x.map(Math.log);if(e==='mom'){const l=x.map(v=>Math.log10(v)),a=HM.mean(l),b=HM.sd(l);return b>0?{mu:a*Math.LN10,s:b*Math.LN10}:null}
  if(e==='lm'){const L=lmom(y);return L.l2>0?{mu:L.l1,s:L.l2*Math.sqrt(Math.PI)}:null}const mu=mean(y),s=Math.sqrt(y.reduce((q,v)=>q+(v-mu)**2,0)/n);return s>0?{mu,s}:null}
 if(d==='ln3'){if(e==='mom'){const P=ln3Par(HM.mean(x),HM.sd(x),HM.skew(x));return P?{c:P.a,mu:P.my,s:P.sy}:null}if(e==='lm')return ln3Lm(lmom(x));return ln3Ml(x)}
 return null}
// alasan parameter tidak sah (null = sah)
function bad(d,e,P,x){if(!P){if(d==='ln3'&&e!=='ml'&&!(HM.skew(x)>0))return 'Cs ≤ 0 (perlu kemencengan positif)';if(d==='ln3'&&e==='ml')return 'likelihood tidak punya puncak';if((d==='lp3'||d==='ln')&&!x.every(v=>v>0))return 'ada data ≤ 0';return 'tidak dapat ditaksir'}for(const v of Object.values(P))if(!isFinite(v))return 'tidak dapat ditaksir';
 if(d==='gev'&&e==='ml'){if(x.length<15)return 'data < 15 tahun';if(P.k< -0.5)return 'κ < −0,5 (ekor atas terlalu berat)';if(P.k>=1)return 'κ ≥ 1'}
 if((d==='p3'||d==='lp3')&&e==='ml'&&Math.abs(P.g)>1.95)return 'bentuk α ≤ 1 (|Cs| ≥ 2)';
 if(d==='ln3'&&!(P.c<Math.min(...x)))return 'ambang ≥ data terkecil';return null}
// ---------- uji kecocokan ----------
function ad(F,xs){const n=xs.length;let s=0;for(let i=0;i<n;i++){const a=Math.min(Math.max(F(xs[i]),1e-12),1-1e-12),b=Math.min(Math.max(F(xs[n-1-i]),1e-12),1-1e-12);s+=(2*i+1)*(Math.log(a)+Math.log(1-b))}return -n-s/n}
function ppcc(d,P,xs){const n=xs.length,a=PPA[d],q=xs.map((_,i)=>QF[d](P,(i+1-a)/(n+1-2*a)));if(!q.every(isFinite))return NaN;const mx=mean(xs),mq=mean(q);let sxy=0,sx=0,sy=0;for(let i=0;i<n;i++){sxy+=(xs[i]-mx)*(q[i]-mq);sx+=(xs[i]-mx)**2;sy+=(q[i]-mq)**2}return sxy/Math.sqrt(sx*sy)}
function stat(d,P,x){const xs=[...x].sort((p,q)=>p-q);return{A2:ad(CDF[d](P),xs),r:ppcc(d,P,xs)}}
// bootstrap parametrik: p AD = (1 + #{A²* ≥ A²})/(B + 1), p PPCC = (1 + #{r* ≤ r})/(B + 1)
function boot(d,e,P,x,S,seed){const r=rng(seed),n=x.length;let nA=0,nR=0,ok=0;for(let b=0;b<SLB;b++){const y=[];for(let i=0;i<n;i++)y.push(RND[d](P,r));if(!y.every(isFinite))continue;
  let Q;try{Q=fit(d,e,y)}catch(_){Q=null}if(!Q||bad(d,e,Q,y))continue;const s=stat(d,Q,y);if(!isFinite(s.A2)||!isFinite(s.r))continue;ok++;if(s.A2>=S.A2)nA++;if(s.r<=S.r)nR++}
 return ok<SLB/2?{pA:NaN,pR:NaN,B:ok}:{pA:(1+nA)/(ok+1),pR:(1+nR)/(ok+1),B:ok}}
// ---------- MGBT (Bulletin 17C) ----------
const MGC={};
// distribusi nol ω_k untuk n data normal baku, k = 1..⌊n/2⌋, dari MCN sampel (benih tetap); disimpan per n
function mgNull(n){if(MGC[n])return MGC[n];const r=rng(SEED+n),K=Math.floor(n/2),W=Array.from({length:K},()=>new Float64Array(MCN)),z=new Float64Array(n);
 for(let b=0;b<MCN;b++){for(let i=0;i<n;i++)z[i]=r.n();z.sort();let s=0,s2=0;for(let i=n-1;i>=K;i--){s+=z[i];s2+=z[i]*z[i]}
  for(let k=K;k>=1;k--){const m=n-k,mu=s/m,va=(s2-m*mu*mu)/(m-1);W[k-1][b]=(z[k-1]-mu)/Math.sqrt(va);s+=z[k-1];s2+=z[k-1]*z[k-1]}}
 W.forEach(a=>a.sort());return MGC[n]=W}
function mgbt(yv){const v=yv.filter(p=>p[1]>0).sort((a,b)=>a[1]-b[1]),n=v.length;if(n<10)return null;const z=v.map(p=>Math.log10(p[1])),K=Math.floor(n/2),W=mgNull(n),rows=[];
 for(let k=1;k<=K;k++){const t=z.slice(k),mu=mean(t),sd=Math.sqrt(t.reduce((q,u)=>q+(u-mu)**2,0)/(t.length-1)),w=(z[k-1]-mu)/sd,a=W[k-1];let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=w)lo=m+1;else hi=m}
  rows.push({k,yr:v[k-1][0],x:v[k-1][1],w,p:(1+lo)/(MCN+1)})}
 let kout=0;for(let k=K;k>=1;k--)if(rows[k-1].p<0.005){kout=k;break}
 let kin=0;while(kin<K&&rows[kin].p<0.10)kin++;
 const m=Math.max(kout,kin);return{n,K,rows,kout,kin,m,thr:m?v[m][1]:NaN,low:v.slice(0,m)}}
// ---------- hitung semua ----------
let ST={k:'',res:null};
const keyOf=()=>{try{return JSON.stringify([R.am,R.years,R.T])}catch(_){return ''}};
// pemetaan metode tabel hujan rencana (#iM) ke distribusi + cara momen; varian lain tidak punya padanan langsung
const IMAP={gumbel:['gum','mom'],gev:['gev','mom'],lp3:['lp3','mom'],logn:['ln','mom'],p3:['p3','mom'],ln3:['ln3','mom']};
function awal(){const x=R.am.slice(),n=x.length;if(n<10)return{err:'Statistik lanjutan memerlukan paling sedikit 10 tahun data.'};const job=[];D.forEach(([d])=>E.forEach(([e])=>job.push([d,e])));return{x,n,T:R.T.slice(),job,rows:[]}}
function satu(C,i){const[d,e]=C.job[i],x=C.x;let P=null;try{P=fit(d,e,x)}catch(_){P=null}const why=bad(d,e,P,x);const r={d,e,P,why,ok:false};
 if(!why){const S=stat(d,P,x),F=CDF[d](P),lo=F(Math.min(...x)),hi=F(Math.max(...x));r.A2=S.A2;r.r=S.r;r.q=C.T.map(t=>QF[d](P,1-1/t));
  if(!(lo>1e-12&&hi<1-1e-12))r.why='ada data di luar batas sebaran';else if(!(isFinite(S.A2)&&isFinite(S.r)&&r.q.every(isFinite)))r.why='kuantil tidak dapat dihitung';
  else{Object.assign(r,boot(d,e,P,x,S,SEED+1+i));if(!isFinite(r.pA))r.why='taksiran ulang bootstrap sering gagal';r.ok=r.pA>=ALPHA&&r.pR>=ALPHA}}
 C.rows.push(r)}
function akhir(C){const rows=C.rows;
 // peringkat di antara yang layak: A² naik, r turun; jumlah peringkat, seri dipecah dengan A²
 const L=rows.filter(r=>r.ok),rk=(k,fn)=>{const v=L.map(fn);L.forEach((r,i)=>{r.rk=r.rk||{};r.rk[k]=1+v.filter(w=>w<v[i]-1e-12).length})};rk('A',r=>r.A2);rk('R',r=>-r.r);L.forEach(r=>r.sc=r.rk.A+r.rk.R);
 const best=[...L].sort((a,b)=>a.sc-b.sc||a.A2-b.A2)[0]||null;
 // cara penaksiran terpilih per distribusi: layak dengan A² terkecil
 const per={};D.forEach(([d])=>{const c=rows.filter(r=>r.d===d&&r.ok).sort((a,b)=>a.A2-b.A2);per[d]=c[0]||null});
 let mg=null;try{mg=mgbt(R.years.map((y,i)=>[y,R.am[i]]))}catch(_){mg=null}
 return{rows,best,per,n:C.n,T:C.T,mg,nOk:L.length}}
function hitung(){const C=awal();if(C.err)return C;for(let i=0;i<C.job.length;i++)satu(C,i);return akhir(C)}
// versi bertahap untuk tampilan: satu kombinasi per putaran agar layar HP tidak beku
let JALAN=null;function hitungBertahap(cb){const k=keyOf();if(JALAN&&JALAN.k===k)return;const C=awal();if(C.err){ST={k,res:C};cb();return}JALAN={k};let i=0;
 const go=()=>{if(!JALAN||JALAN.k!==k||keyOf()!==k){JALAN=null;return}try{satu(C,i++)}catch(er){console.error(er);JALAN=null;ST={k,res:{err:String(er.message||er)}};cb();return}
  if(i<C.job.length){const w=document.querySelector('#stlbox [data-slwait]');if(w)w.textContent=w.dataset.slwait+' '+Math.round(i/C.job.length*100)+'%';setTimeout(go,0)}else{JALAN=null;ST={k,res:akhir(C)};cb()}};setTimeout(go,0)}
function get(){return ST.k===keyOf()?ST.res:null}
// siap(): hitung bila belum ada hasil untuk data sekarang (dipakai laporan, Excel); kartu ikut diperbarui. Tidak mengubah hasil lain.
function siap(){if(typeof R==='undefined'||!R.am)return null;const k=keyOf();if(ST.k===k&&ST.res)return ST.res;try{ST={k,res:hitung()}}catch(er){console.error(er);ST={k,res:{err:String(er.message||er)}}}try{tulis()}catch(_){}return ST.res}
const row=(U,d,e)=>U.rows.find(r=>r.d===d&&r.e===e);
const nmDE=(d,e)=>`<span class="notr">${DN[d]}</span> <span>(${EN[e]})</span>`;
const i100=U=>{const i=U.T.indexOf(100);return i>=0?i:U.T.length-1};
function parTxt(d,P){if(!P)return '-';if(d==='gum')return `ξ = ${g(P.xi,2)}; α = ${g(P.a,2)}`;if(d==='gev')return `ξ = ${g(P.xi,2)}; α = ${g(P.a,2)}; κ = ${g(P.k,3)}`;
 if(d==='p3'||d==='lp3')return `μ = ${g(P.mu,d==='lp3'?4:2)}; σ = ${g(P.s,d==='lp3'?4:2)}; γ = ${g(P.g,3)}`;if(d==='ln')return `μ = ${g(P.mu,4)}; σ = ${g(P.s,4)}`;return `c = ${g(P.c,2)}; μ = ${g(P.mu,4)}; σ = ${g(P.s,4)}`}
function mgTxt(M){if(!M)return '<span>MGBT (Bulletin 17C) memerlukan paling sedikit 10 tahun data.</span>';
 return M.m?`<span>MGBT (Bulletin 17C) menandai</span> <b>${M.m}</b> <span>pencilan bawah</span> <span>(${M.low.map(p=>p[0]+': '+g(p[1],1)+' mm').join('; ')});</span> <span>batas bawah</span> ${g(M.thr,1)} mm.`:'<span>MGBT (Bulletin 17C): tidak ada pencilan bawah.</span>'}
// ---------- kartu ----------
function card(){if(typeof R==='undefined'||!R.am||R.am.length<5)return '';return `<div class="card" id="stlbox"><h2>Statistik lanjutan: Anderson-Darling, PPCC, L-moment, ML, MGBT</h2><div id="stlisi">${isiHtml()}</div></div>`}
function isiHtml(){const U=get();let h='';
 if(!U)return `<div class="sm" data-slwait="Menghitung uji bootstrap…">Menghitung uji bootstrap…</div>`;
 if(U.err)return `<div class="w">${esc(U.err)}</div>`;
 const cur=($('#iM')||{}).value,mp=IMAP[cur],rc=mp?row(U,mp[0],mp[1]):null,j=i100(U),Tj=U.T[j],B=U.best;
 const s1=rc?(rc.ok?`<span>Metode dipakai</span> <span class="notr">${esc(ML[cur])}</span> <span>lolos uji Anderson-Darling</span> (p = ${g(rc.pA,2)}) <span>dan PPCC</span> (p = ${g(rc.pR,2)}).`
   :rc.why?`<span>Metode dipakai</span> <span class="notr">${esc(ML[cur])}</span>: ${esc(rc.why)}.`:`<span>Metode dipakai</span> <span class="notr">${esc(ML[cur])}</span> <span>tidak lolos</span> ${rc.pA<ALPHA?'Anderson-Darling (p = '+g(rc.pA,3)+')':''}${rc.pA<ALPHA&&rc.pR<ALPHA?' <span>dan</span> ':''}${rc.pR<ALPHA?'PPCC (p = '+g(rc.pR,3)+')':''}.`)
   :`<span>Metode dipakai</span> <span class="notr">${esc(ML[cur]||cur)}</span> <span>tidak punya padanan langsung di tabel ini (κ isian atau Yn/Sn); lihat baris GEV atau Gumbel.</span>`;
 const s2=B?`<span>Dari 18 kombinasi distribusi dan cara penaksiran,</span> ${U.nOk} <span>layak; jumlah peringkat A² dan PPCC terkecil:</span> ${nmDE(B.d,B.e)}, R${Tj} = ${g(B.q[j],1)} mm${rc&&rc.q?` <span>(metode dipakai</span> ${g(rc.q[j],1)} mm)`:''}.`:'<span>Tidak ada kombinasi yang lolos kedua uji; periksa lagi data hujan maksimum tahunan.</span>';
 const cls=!rc?'nt':rc.ok?'ok':'w';
 h+=`<div class="k"><div><b style="color:var(--${!rc?'mu':rc.ok?'c3':'c2'})">${!rc?'-':rc.ok?'Lolos':'Tidak lolos'}</b><span>metode dipakai (AD, PPCC)</span></div><div><b>${U.mg?U.mg.m:'-'}</b><span>pencilan bawah MGBT</span></div><div><b>${U.nOk}/${U.rows.length}</b><span>kombinasi layak</span></div></div>
 <div class="${cls}">${s1} ${s2} ${mgTxt(U.mg)}</div>`;
 h+=`<details class="nrc mt"><summary>Rincian (${U.rows.length} kombinasi, MGBT)</summary><div>
 <div class="sc"><table class="gtb"><tr><th style="text-align:left">Distribusi</th><th>Penaksiran</th><th style="text-align:left">Parameter</th><th>A²</th><th>p AD</th><th>r PPCC</th><th>p PPCC</th><th>R${Tj} (mm)</th><th>Layak</th></tr>
 ${U.rows.map(r=>{const pil=U.per[r.d]===r;return `<tr${mp&&r.d===mp[0]&&r.e===mp[1]?' class="gsel"':''}><td style="text-align:left"><span class="notr">${DN[r.d]}</span>${pil?' <span class="gpil">dipilih</span>':''}</td><td>${EN[r.e]}</td><td style="text-align:left;white-space:nowrap">${r.why==='tidak dapat ditaksir'?'-':parTxt(r.d,r.P)}</td>`+
  (r.why&&!isFinite(r.A2)?`<td colspan="6" style="text-align:left">${esc(r.why)}</td>`:`<td>${g(r.A2,3)}</td><td>${g(r.pA,3)}</td><td>${g(r.r,4)}</td><td>${g(r.pR,3)}</td><td>${r.q?g(r.q[j],1):'-'}</td><td>${r.ok?'<span class="gbdg gok">Ya</span>':'<span class="gbdg gno">Tidak</span>'}${r.why?`<br><small>${esc(r.why)}</small>`:''}</td>`)+'</tr>'}).join('')}</table></div>
 <div class="sm mt"><span>Layak = parameter sah, p AD ≥ 0,05, dan p PPCC ≥ 0,05.</span> <span>"dipilih" = cara penaksiran dengan A² terkecil di antara yang layak untuk distribusi itu.</span> <span>Baris Momen memakai rumus yang sama dengan tabel hujan rencana, jadi R-nya sama.</span></div>
 ${mgTable(U.mg)}
 <div class="sm mt"><span>Anderson-Darling: A² = −n − (1/n) Σ (2i − 1)[ln F(x₍ᵢ₎) + ln(1 − F(x₍ₙ₊₁₋ᵢ₎))], lebih peka pada ekor sebaran daripada Smirnov-Kolmogorov (Stephens, 1974).</span> <span>PPCC: korelasi data terurut dengan kuantil sebaran pada posisi plot Gringorten (Gumbel, GEV), Blom (Log Normal, LN3), dan Cunnane (Pearson III, LP3) (Stedinger dkk., 1993).</span> <span>Karena parameter ditaksir dari data yang sama, nilai p dihitung dengan bootstrap parametrik</span> ${SLB} <span>sampel</span> <span>(Stute dkk., 1993): data acak dibangkitkan dari sebaran hasil taksiran, ditaksir ulang dengan cara yang sama, lalu A² dan r dihitung ulang.</span> <span>L-moment: Hosking dan Wallis (1997) lampiran A. ML: Nelder-Mead; GEV ML ditolak bila data &lt; 15 tahun atau κ &lt; −0,5 (aturan yang sama dengan kartu MLE untuk GEV); Pearson III ML ditolak bila |Cs| ≥ 2 karena likelihood tidak terbatas.</span> <span>Parameter GEV mengikuti Hosking: F = exp{−[1 − κ(x − ξ)/α]^(1/κ)}; κ di kartu MLE untuk GEV bertanda kebalikannya.</span> <span>L-moment GEV di sini memakai pendekatan Hosking dkk. (1985), sehingga sedikit berbeda dari kolom GEV-Max (L-Moments) Hydrognomon di tabel hujan rencana.</span></div>
 </div></details>`;
 return h}
function mgTable(M){if(!M)return '';return `<h3 style="font-size:15px;margin:14px 0 6px">MGBT: uji pencilan bawah berganda (Bulletin 17C)</h3>
 <div class="sc"><table><tr><th>k</th><th>Tahun</th><th>X (mm)</th><th>ω<sub>k</sub></th><th>p</th><th style="text-align:left">Hasil</th></tr>
 ${M.rows.map(r=>`<tr><td>${r.k}</td><td>${r.yr}</td><td>${g(r.x,1)}</td><td>${g(r.w,3)}</td><td>${g(r.p,4)}</td><td style="text-align:left;color:var(--${r.k<=M.m?'c2':'c3'})">${r.k<=M.m?'Pencilan bawah':'Bukan pencilan'}</td></tr>`).join('')}</table></div>
 <div class="sm mt"><span>ω<sub>k</sub> = (log X₍ₖ₎ − rata-rata log data di atasnya)/simpangan baku log data di atasnya (Cohn dkk., 2013), untuk k = 1 sampai ⌊n/2⌋ =</span> ${M.K}. <span>Sapuan keluar dari median: k terbesar dengan p &lt; 0,005 =</span> ${M.kout}; <span>sapuan masuk dari data terkecil: jumlah k berurutan dengan p &lt; 0,10 =</span> ${M.kin}. <span>Jumlah pencilan bawah = yang terbesar dari keduanya (England dkk., 2019).</span> <span>Nilai p dari simulasi Monte Carlo</span> ${f(MCN,0)} <span>sampel normal baku berukuran n (distribusi nol eksak, benih tetap).</span> <span>Hasil ini informasi: tabel hujan rencana tetap memakai semua data; Bulletin 17C menyensor pencilan bawah dengan EMA, yang belum ada di aplikasi ini.</span></div>`}
// ---------- tampil: hitung saat kartu terlihat (bootstrap ±1–3 detik di HP) ----------
let IO=null;
const tulis=()=>{const c=document.getElementById('stlisi');if(!c)return;const h=isiHtml();if(c.__h===h)return;c.__h=h;c.innerHTML=h;try{if(typeof ccApply==='function')ccApply(11)}catch(_){}};
function isi(){const b=document.getElementById('stlbox');if(!b||!b.isConnected)return;if(get()){if(b.querySelector('[data-slwait]'))tulis();return}
 if(!IO&&'IntersectionObserver' in window)IO=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){IO.disconnect();IO=null;hitungBertahap(tulis)}});
 if(IO)IO.observe(b);else hitungBertahap(tulis)}
function pantau(){const p=document.getElementById('p1');if(!p)return;new MutationObserver(()=>{if(IO){IO.disconnect();IO=null}setTimeout(isi,0)}).observe(p,{childList:true});setTimeout(isi,0)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pantau);else pantau();
document.addEventListener('change',e=>{if(e.target&&(e.target.id==='iM'||e.target.id==='mrM')&&get())setTimeout(tulis,50)});
window.slCard=card;window.HidroSL={siap,get,hitung,hitungBertahap,fit,stat,boot,mgbt,mgNull,lmom,QF,CDF,DN,EN,IMAP,SLB,MCN,_ad:ad,_ppcc:ppcc,rng};
})();
