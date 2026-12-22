// Uji rumus lanjutan (Des 2026): fungsi statistik, uji konsistensi/trend, uji kecocokan, parameter GEV/LP3, PMP, ARF,
// Clark/Snyder HEC-HMS, metrik koreksi bias, hyetograf ABM, dan isian ekstrem. Acuan ditulis ulang di sini (bentuk tertutup,
// tabel buku, atau algoritme lain), tidak memakai kode aplikasi.
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_rumus_lanjut.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const rows=[];
const cek=(grup,n,app,ref,tol,abs)=>{const e=abs||ref===0?Math.abs(app-ref):Math.abs(app-ref)/Math.abs(ref),lulus=isFinite(app)&&e<=tol;lulus?ok++:gagal++;rows.push({grup,n,app,ref,e,lulus});if(!lulus)console.log('  ✗',grup,'|',n,'| app',app,'acuan',ref,'selisih',e)};
const benar=(grup,n,c)=>{c?ok++:gagal++;rows.push({grup,n,lulus:!!c});if(!c)console.log('  ✗',grup,'|',n)};
// ---------- acuan independen ----------
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))};
const skew=a=>{const n=a.length,m=mean(a),s=sd(a);return n/((n-1)*(n-2))*a.reduce((t,x)=>t+((x-m)/s)**3,0)};
// Lanczos g=7, n=9 (berbeda dengan koefisien Numerical Recipes yang dipakai aplikasi)
const LC=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
function gam(x){if(x<0.5)return Math.PI/(Math.sin(Math.PI*x)*gam(1-x));x-=1;let a=LC[0];const t=x+7.5;for(let i=1;i<9;i++)a+=LC[i]/(x+i);return Math.sqrt(2*Math.PI)*t**(x+0.5)*Math.exp(-t)*a}
// fungsi galat erf: deret Taylor (|x|<3) dan pecahan berlanjut erfc (|x|>=3)
function erf(x){if(x<0)return-erf(-x);if(x<3){let s=x,t=x;for(let n=1;n<200;n++){t*=-x*x/n;const d=t/(2*n+1);s+=d;if(Math.abs(d)<1e-17)break}return 2/Math.sqrt(Math.PI)*s}let f=0;for(let k=60;k>=1;k--)f=k/2/(x+f);return 1-Math.exp(-x*x)/Math.sqrt(Math.PI)/(x+f)}
const Phi=z=>0.5*(1+erf(z/Math.SQRT2));
// gamma tak lengkap teratur, integrasi Simpson dengan substitusi t=u^2 (aman untuk a<1)
function gP(a,x){if(x<=0)return 0;if(a<1)return gP(a+1,x)+x**a*Math.exp(-x)/gam(a+1);if(a>200){const h=1/(9*a);return Phi(((x/a)**(1/3)-(1-h))/Math.sqrt(h))}const N=20000,U=Math.sqrt(x),h=U/N,f=u=>u===0?(a===0.5?2:0):2*u**(2*a-1)*Math.exp(-u*u);let s=f(0)+f(U);for(let i=1;i<N;i++)s+=(i%2?4:2)*f(i*h);return s*h/3/gam(a)}
function zinv(p){const a=[-3.969683028665376e1,2.209460984245205e2,-2.759285104469687e2,1.383577518672690e2,-3.066479806614716e1,2.506628277459239],b=[-5.447609879822406e1,1.615858368580409e2,-1.556989798598866e2,6.680131188771972e1,-1.328068155288572e1],c=[-7.784894002430293e-3,-3.223964580411365e-1,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[7.784695709041462e-3,3.224671290700398e-1,2.445134137142996,3.754408661907416];
 const pl=0.02425;let q,r;if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 q=p-0.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
const rank=a=>{const o=a.map((v,i)=>[v,i]).sort((p,q)=>p[0]-q[0]),r=[];let i=0;while(i<o.length){let j=i;while(j+1<o.length&&o[j+1][0]===o[i][0])j++;for(let k=i;k<=j;k++)r[o[k][1]]=(i+j)/2+1;i=j+1}return r};
// deret uji sintetis yang bisa diulang (LCG)
const rng=s=>()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
const gumbelSample=(n,u,a,seed)=>{const r=rng(seed);return[...Array(n)].map(()=>u-a*Math.log(-Math.log(0.001+0.998*r())))};
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1500);
 for(let i=0;i<6;i++){await pg.evaluate(i=>{const b=document.querySelectorAll('#nv button')[i];if(b)b.click()},i);await sleep(900)}
 const E=(fn,arg)=>pg.evaluate(new Function('a','return ('+fn+')(a)'),arg);
 // 1. Fungsi statistik dasar
 let G='1 Fungsi statistik';
 for(const z of[-3.5,-2,-1,-0.3,0,0.5,1.645,1.96,2.5,3.9]){cek(G,'Phi('+z+')',await E('z=>Phi(z)',z),Phi(z),1e-9,1);cek(G,'ncdf('+z+')',await E('z=>ST.ncdf(z)',z),Phi(z),1e-6,1)}
 for(const p of[0.001,0.01,0.1,0.5,0.8,0.9,0.95,0.99,0.999])cek(G,'invN('+p+')',await E('p=>invN(p)',p),zinv(p),1e-7,1);
 for(const x of[0.1,0.7,2,5])cek(G,'gP(1,'+x+') = 1−e^−x',await E('x=>gP(1,x)',x),1-Math.exp(-x),1e-10,1),cek(G,'gP(3,'+x+')',await E('x=>gP(3,x)',x),1-Math.exp(-x)*(1+x+x*x/2),1e-10,1),cek(G,'gP(0,5;'+x+') = erf√x',await E('x=>gP(0.5,x)',x),erf(Math.sqrt(x)),1e-9,1);
 for(const[a,x]of[[0.37,0.4],[4.3,2.2],[12.5,15],[64,70]])cek(G,'gP('+a+','+x+') vs integrasi',await E(o=>gP(o[0],o[1]),[a,x]),gP(a,x),1e-6,1);
 for(const x of[0.3,1.5,4.7,10.2])cek(G,'Γ('+x+')',await E('x=>gam(x)',x),gam(x),1e-9);
 // tabel t dan F (nilai buku, 3 desimal)
 for(const[df,t]of[[1,12.706],[2,4.303],[5,2.571],[10,2.228],[20,2.086],[25,2.060],[30,2.042]])cek(G,'t(0,975; '+df+')',await E(o=>ST.tinv(.975,o),df),t,6e-4,1);
 for(const[a,b,F]of[[5,10,4.236],[10,10,3.717],[12,12,3.277],[13,13,3.115],[20,20,2.464]])cek(G,'F(0,975; '+a+','+b+')',await E(o=>ST.finv(.975,o[0],o[1]),[a,b]),F,1.5e-3,1);
 for(const[d,x]of[[1,3.841],[2,5.991],[4,9.488],[10,18.307],[15,24.996],[20,31.410],[30,43.773]])cek(G,'χ² kritis 5% db '+d,await E('d=>chcr(d)',d),x,2e-3);
 for(const[n,x]of[[5,0.56],[10,0.41],[20,0.29],[30,0.24],[40,0.21],[50,0.19],[60,1.36/Math.sqrt(60)],[100,0.136]])cek(G,'Δ kritis SK 5% n='+n,await E('n=>dcr(n)',n),x,1e-9);
 // Kolmogorov asimtotik: P(D√n > z)
 for(const z of[0.8,1.0,1.36,1.63]){let s=0;for(let k=1;k<100;k++)s+=2*(-1)**(k-1)*Math.exp(-2*k*k*z*z);cek(G,'p Kolmogorov z='+z,await E(z=>KolmogSigLev(50,z/Math.sqrt(50)),z),s,1e-6,1)}
 // 2. Uji outlier Grubbs (USWRC Bulletin 17B, tabel Kn 10%)
 G='2 Outlier Kn (B17B)';for(const[n,k]of[[10,2.036],[15,2.247],[20,2.385],[25,2.486],[30,2.563],[40,2.682],[50,2.768],[60,2.837],[100,3.017]])cek(G,'Kn n='+n,await E(n=>grubbs([...Array(n)].map((_,i)=>[i,10+i%7+i/3])).Kn,n),k,1.5e-3);
 // 3. Uji konsistensi/trend/stasioner/persistensi pada data Way Apu + deret sintetis bertrend
 const am=await E('()=>R.am.slice()');
 const sets=[['Way Apu',am],['sintetis bertrend',gumbelSample(30,90,25,7).map((v,i)=>v+2.2*i)],['sintetis 45 th',gumbelSample(45,120,30,11)],['ada nilai kembar',[80,95,95,110,72,95,130,88,101,88,140,77,95,99]]];
 for(const[nm,x]of sets){G='3 Uji konsistensi ('+nm+')';const U=await E('x=>udTests(x,x.map((_,i)=>2000+i))',x),n=x.length,m=mean(x),Dy=Math.sqrt(x.reduce((s,v)=>s+(v-m)**2,0)/n);
  let S=0,mx=0,mn=0,q=0;x.forEach(v=>{S+=(v-m)/Dy;mx=Math.max(mx,S);mn=Math.min(mn,S);q=Math.max(q,Math.abs(S))});
  cek(G,'RAPS Q/√n',U.rows[0].v,q/Math.sqrt(n),1e-9);cek(G,'RAPS R/√n',U.rows[1].v,(mx-mn)/Math.sqrt(n),1e-9);
  let s=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)s+=Math.sign(x[j]-x[i]);const cnt={};x.forEach(v=>cnt[v]=(cnt[v]||0)+1);const tv=Object.values(cnt).reduce((a,t)=>a+t*(t-1)*(2*t+5),0),vs=(n*(n-1)*(2*n+5)-tv)/18,Z=s>0?(s-1)/Math.sqrt(vs):s<0?(s+1)/Math.sqrt(vs):0;
  cek(G,'Mann-Kendall |Z|',U.rows[2].v,Math.abs(Z),1e-9,1);
  const rk=rank(x),KP=1-6*rk.reduce((a,r,i)=>a+(r-i-1)**2,0)/(n**3-n);cek(G,'Spearman |t|',U.rows[3].v,Math.abs(KP*Math.sqrt((n-2)/(1-KP*KP))),1e-9,1);
  const h=Math.floor(n/2),A=x.slice(0,h),B=x.slice(h),va=sd(A)**2,vb=sd(B)**2;cek(G,'F varian',U.rows[4].v,Math.max(va,vb)/Math.min(va,vb),1e-9);
  const sp=Math.sqrt(((A.length-1)*va+(B.length-1)*vb)/(n-2));cek(G,'t rata-rata',U.rows[5].v,Math.abs((mean(A)-mean(B))/(sp*Math.sqrt(1/A.length+1/B.length))),1e-9,1);
  const r1=rank(x.slice(0,-1)),r2=rank(x.slice(1)),mm=n-1,KS=1-6*r1.reduce((a,r,i)=>a+(r-r2[i])**2,0)/(mm**3-mm);cek(G,'Korelasi serial |t|',U.rows[6].v,Math.abs(KS*Math.sqrt((mm-2)/(1-KS*KS))),1e-9,1)}
 G='3 RAPS nilai kritis (Buishand 1982, 95%)';for(const[n,q,r]of[[10,1.14,1.28],[20,1.22,1.43],[30,1.24,1.50],[50,1.27,1.55],[100,1.29,1.62],[120,1.36-0.07*10/Math.sqrt(120),1.75-0.13*10/Math.sqrt(120)],[400,1.36-0.07*0.5,1.75-0.13*0.5]])cek(G,'Q kritis n='+n,await E(n=>rapsCrit(RAPSQ,n,2),n),q,1e-9),cek(G,'R kritis n='+n,await E(n=>rapsCrit(RAPSR,n,2),n),r,1e-9);
 // 4. Uji kecocokan: Δ maks Smirnov-Kolmogorov dan χ² (Gumbel momen, Log Normal) dihitung ulang
 for(const[nm,x]of[['Way Apu',am],['sintetis 45 th',sets[2][1]]]){G='4 Uji kecocokan ('+nm+')';const g=await E('x=>gof(x).out',x),n=x.length,xs=[...x].sort((a,b)=>a-b),m=mean(x),s=sd(x);
  const k=Math.round(1+3.322*Math.log10(n));
  const Fg=z=>{const al=0.78*s,u=m-0.5772*al;return Math.exp(-Math.exp(-(z-u)/al))},l10=x.map(Math.log10),Fl=z=>Phi((Math.log10(z)-mean(l10))/sd(l10));
  for(const[d,F,inv]of[['Gumbel',Fg,p=>{const al=0.78*s;return m-0.5772*al-al*Math.log(-Math.log(p))}],['Log Normal',Fl,p=>10**(mean(l10)+sd(l10)*zinv(p))]]){const r=g.find(o=>o.nm===d);
   const D=Math.max(...xs.map((v,i)=>Math.abs(F(v)-(i+1)/(n+1))));cek(G,d+' Δ maks',r.dm,D,1e-6,1);
   const b=[...Array(k-1)].map((_,i)=>inv((i+1)/k)),ob=Array(k).fill(0);x.forEach(v=>ob[b.filter(q=>q<v).length]++);cek(G,d+' χ² hitung ('+k+' kelas)',r.chi,ob.reduce((a,v)=>a+(v-n/k)**2/(n/k),0),1e-9,1);
   benar(G,d+' keputusan SK sesuai Δ<Δkritis',r.sk===(r.dm<r.dc))}}
 // 5. Parameter GEV: momen/L-momen distribusi hasil fitting harus sama dengan momen sampel (Way Apu + sintetis)
 for(const[nm,x]of[['Way Apu',am],['sintetis 45 th',sets[2][1]],['sintetis bertrend',sets[1][1]]]){G='5 GEV ('+nm+')';
  const P=await E('x=>{const m=HM.mean(x),s=HM.sd(x),g=HM.skew(x),L=HM.lm(x);return{mo:gevMaxP(m,s,g),lm:gevMaxL(L),L,g}}',x);
  // momen GEV (konvensi Hydrognomon: F = exp(-(1+κ(x/λ-ψ))^(-1/κ)))
  const{k,l,p}=P.mo,g1=gam(1-k),g2=gam(1-2*k),g3=gam(1-3*k);cek(G,'MOM: rata-rata GEV = rata-rata sampel',l*p+l/k*(g1-1),mean(x),1e-6);cek(G,'MOM: simpangan baku GEV = sampel',l/Math.abs(k)*Math.sqrt(g2-g1*g1),sd(x),1e-6);
  cek(G,'MOM: kemencengan GEV = sampel (bisection tol 5e-4 pada κ)',Math.sign(k)*(g3-3*g2*g1+2*g1**3)/(g2-g1*g1)**1.5,P.g,5e-3,1);
  // L-momen sampel (b0,b1,b2) dihitung ulang
  const xs=[...x].sort((a,b)=>a-b),n=xs.length;let b0=mean(xs),b1=0,b2=0;xs.forEach((v,j)=>{b1+=j/(n-1)*v;b2+=j*(j-1)/((n-1)*(n-2))*v});b1/=n;b2/=n;const l1=b0,l2=2*b1-b0,l3=6*b2-6*b1+b0;
  cek(G,'L-momen λ1',P.L.l1,l1,1e-12);cek(G,'L-momen λ2',P.L.l2,l2,1e-12);cek(G,'L-momen λ3',P.L.l3,l3,1e-9,1);
  const K=P.lm.k,La=P.lm.l,Ps=P.lm.p,kh=-K;// Hosking: λ2 = α(1−2^−k)Γ(1+k)/k, τ3 = 2(1−3^−k)/(1−2^−k) − 3
  const al=La;cek(G,'L-mom: λ1 GEV = sampel',La*Ps+La/K*(gam(1-K)-1),l1,1e-9);cek(G,'L-mom: λ2 GEV = sampel',al*(1-2**-kh)*gam(1+kh)/kh,l2,1e-9);
  cek(G,'L-mom: τ3 GEV ≈ sampel (pendekatan Hosking, galat <1e-3)',2*(1-3**-kh)/(1-2**-kh)-3,l3/l2,2e-3,1)}
 // 6. Log Pearson III: peluang non-lampau pada kuantil hasil aplikasi = 1 − 1/T (CDF gamma independen); skew + dan −
 const lp3sets=[['Way Apu',am],['sintetis kemencengan log +',gumbelSample(40,60,30,3).map(v=>Math.exp(v/40))],['sintetis kemencengan log −',gumbelSample(40,150,20,5).map(v=>300-v)]];
 for(const[nm,x]of lp3sets){G='6 Log Pearson III ('+nm+')';const o=await E('x=>{const o={am:x,T:[2,5,10,25,50,100,1000]};fillQ(o);return{lp3:o.lp3,skew:o.skew,T:o.T}}',x);
  const lx=x.map(Math.log),mu=mean(lx),s=sd(lx),gg=skew(lx),al=4/gg/gg,be=s*Math.abs(gg)/2,xi=mu-2*s/gg;
  const F=v=>{const y=Math.log(v);return gg>0?gP(al,(y-xi)/be):1-gP(al,(xi-y)/be)};
  cek(G,'kemencengan ln X',o.skew,gg,1e-9,1);
  // hasil aplikasi dibulatkan 0,1 mm: peluang target harus berada di antara F(X−0,05) dan F(X+0,05)
  o.T.forEach((T,i)=>{const a=F(o.lp3[i]-0.05),b=F(o.lp3[i]+0.05),p=1-1/T,e=p<a?a-p:p>b?p-b:0;cek(G,'F(X_T±0,05) memuat 1−1/T, T='+T+' (g='+gg.toFixed(3)+')',e,0,2e-4,1)})}
 // 6b. Konsistensi LP3 tabel K-S (hList) dengan LP3 hujan rencana (fillQ) bila kemencengan log negatif
 {const x=lp3sets[2][1];G='6 Log Pearson III: tabel K-S = kuantil hujan rencana';const r=await E('x=>{const o={am:x,T:[2,10,100]};fillQ(o);const F=Object.fromEntries(hList(x,KAP))["Log Pearson III"];return o.lp3.map(v=>F(v))}',x);
  [2,10,100].forEach((T,i)=>cek(G,'CDF K-S di X_T, T='+T+' (kemencengan log '+skew(x.map(Math.log)).toFixed(2)+')',r[i],1-1/T,5e-3,1))}
 // 7. PMP Hershfield: aritmetika dihitung ulang dari rumus yang dinyatakan + batas wajar Km (WMO-No.1045 Gb.4.1: 5–20)
 G='7 PMP Hershfield';for(const[nm,x]of[['Way Apu',am],['sintetis 45 th',sets[2][1]]]){const p=await E('x=>pmpFull(x)',x),N=x.length,mx=Math.max(...x),y=x.filter(v=>v!==mx);
  cek(G,nm+' Xn',p.Xn,mean(x),1e-12);cek(G,nm+' Sn',p.Sn,sd(x),1e-12);cek(G,nm+' Xn-m/Xn',p.r1,mean(y)/mean(x),1e-12);cek(G,nm+' Sn-m/Sn',p.r2,sd(y)/sd(x),1e-12);
  cek(G,nm+' PMP = 1,13·(Xc + Km·Sc)',p.pmp,1.13*(p.Xc+p.Km*p.Sc),1e-12);benar(G,nm+' Km dalam 5–20 ('+p.Km.toFixed(2)+')',p.Km>=5&&p.Km<=20);benar(G,nm+' PMP/Rmax wajar 1,5–6 ('+p.ratio.toFixed(2)+')',p.ratio>1.5&&p.ratio<6)}
 for(const[X,K]of[[50,17.1],[100,15.3],[250,11.3],[500,6.4]])cek(G,'Km 24 jam di Xn='+X+' mm (pembacaan kurva)',await E(X=>pmpFull([X*0.6,X*0.8,X,X*1.2,X*1.4,X*0.9,X*1.1,X*0.7,X*1.3,X]).Km,X)/1,K,0.25);
 // 8. ARF TP-29 (Leclerc & Schaake 1972): ARF = 1 − e^(−1,1·t^0,25) + e^(−1,1·t^0,25 − 0,01·A_mi²)
 G='8 ARF TP-29';for(const A of[0,10,100,451.26,1000,5000]){const e=Math.exp(-1.1*24**0.25);cek(G,'A='+A+' km²',await E(A=>arfTP29(A,24),A),1-e+e*Math.exp(-0.01*A/2.589988),1e-5)}
  // 9. Clark: volume HSS = 1 mm; Snyder ala HEC-HMS: puncak dan waktu puncak sesuai Snyder
 G='9 Clark / Snyder HEC-HMS';for(const[A,Tc,Rk]of[[451.26,8,6],[50,2,1.5],[2500,24,20]]){const u=await E(o=>clarkUH(o[0],o[1],o[2]),[A,Tc,Rk]);cek(G,`Clark A=${A} Tc=${Tc} R=${Rk}: volume = 1 mm`,u.reduce((a,b)=>a+b,0)*3600/(A*1000),1,1e-9)}
 for(const[A,tp,Cp]of[[451.26,6.3,0.6],[120,3.1,0.75],[2500,15,0.5]]){const r=await E(o=>{const s=snyHms(o[0],o[1],o[2]);let k=0;s.u.forEach((v,i)=>{if(v>s.u[k])k=i});return{qp:s.u[k],k,v:s.u.reduce((a,b)=>a+b,0)}},[A,tp,Cp]),tpR=tp+0.25*(1-tp/5.5);
  cek(G,`Snyder HMS A=${A}: Qp = Cp·A/(3,6·tpR) (diskret 1 jam)`,r.qp,Cp*A/(3.6*tpR),0.03);cek(G,`Snyder HMS A=${A}: waktu puncak ≈ tpR+0,5`,r.k,tpR+0.5,1.01,1);cek(G,`Snyder HMS A=${A}: volume 1 mm`,r.v*3.6/A,1,1e-6)}
 // 10. Metrik koreksi bias (r, RMSE, PBIAS, KGE, POD/FAR/CSI)
 G='10 Metrik koreksi bias';{const r=rng(5),o=[],g=[];for(let i=0;i<400;i++){const v=r()<0.4?0:r()*60;o.push(v);g.push(Math.max(0,v*0.8+(r()-0.5)*12))}
  const M=await E('p=>met(p)',{o,g,t:o.map((_,i)=>i)}),n=o.length,mo=mean(o),mg=mean(g),so=Math.sqrt(o.reduce((a,v)=>a+(v-mo)**2,0)/n),sg=Math.sqrt(g.reduce((a,v)=>a+(v-mg)**2,0)/n),rr=o.reduce((a,v,i)=>a+(v-mo)*(g[i]-mg),0)/n/so/sg;
  cek(G,'r Pearson',M.r,rr,1e-12);cek(G,'RMSE',M.rmse,Math.sqrt(o.reduce((a,v,i)=>a+(g[i]-v)**2,0)/n),1e-12);cek(G,'PBIAS',M.pb,(g.reduce((a,b)=>a+b)-o.reduce((a,b)=>a+b))/o.reduce((a,b)=>a+b)*100,1e-9);
  cek(G,'KGE (Gupta 2009)',M.kge,1-Math.sqrt((rr-1)**2+(sg/so-1)**2+(mg/mo-1)**2),1e-12);let H=0,Mi=0,F=0;o.forEach((v,i)=>{const a=v>=1,b=g[i]>=1;if(a&&b)H++;else if(a)Mi++;else if(b)F++});
  cek(G,'POD',M.pod,H/(H+Mi),1e-12);cek(G,'FAR',M.far,F/(H+F),1e-12);cek(G,'CSI',M.csi,H/(H+Mi+F),1e-12);cek(G,'faktor koreksi Σo/Σg',M.coef,o.reduce((a,b)=>a+b)/g.reduce((a,b)=>a+b),1e-12)}
 // 11. Hyetograf Mononobe + ABM + SCS-CN
 G='11 Hyetograf ABM';for(const[P,Td,hy,CN]of[[150,6,'td',75],[220,12,'m24',82],[95,24,'td',60],[300,3,'td',100],[60,6,'td',40]]){const Z=await E(o=>hyCalc(o[0],o[1],o[2],o[3]),[P,Td,hy,CN]),base=hy==='td'?Td:24,RT=P*(Td/base)**(1/3);
  cek(G,`P=${P} Td=${Td} ${hy}: jumlah blok = R24(Td/base)^(1/3)`,Z.H.reduce((a,h)=>a+h.P,0),RT,1e-9);
  const blk=[...Array(Td)].map((_,i)=>P*((i+1)/base)**(1/3)-P*(i/base)**(1/3)),mx=Math.max(...blk),im=Z.H.findIndex(h=>Math.abs(h.P-mx)<1e-12);benar(G,`P=${P} Td=${Td}: blok terbesar di tengah (jam ${im+1} dari ${Td})`,im===Math.floor((Td-1)/2));
  const S=25400/CN-254,Ia=0.2*S,Pe=RT>Ia?(RT-Ia)**2/(RT-Ia+S):0;cek(G,`P=${P} CN=${CN}: Pe total`,Z.Pe,Pe,1e-9,1);benar(G,`P=${P} CN=${CN}: Pe per jam ≥ 0 dan ≤ hujan`,Z.H.every(h=>h.Pe>=-1e-12&&h.Pe<=h.P+1e-12))}
 // 12. Isian ekstrem dan isian salah di tab Hidrograf: tidak boleh galat JS, angka NaN, atau hasil tanpa pesan
 G='12 Isian ekstrem';const set=async o=>{await pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);if(!e)continue;if(e.type==='checkbox')e.checked=v;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}},o);await sleep(900)};
 const BASE={iCN:75,iT:1,iTd:6,iA:451.26,iL:43.63,iLc:19.06,iS:0.00971,iTpN:'ct',iCt:1.5,iCp:0.6,iQb:0,iM:'gev'};
 for(const v of[{iCN:0},{iCN:101},{iCN:-5},{iCN:''},{iCN:'abc'},{iA:0},{iA:-10},{iS:0},{iL:0},{iCt:0},{iCp:0},{iTd:0},{iTd:''}]){await set(Object.assign({},BASE,v));const r=await pg.evaluate(()=>({last:!!LAST,er:!!document.querySelector('#out .er'),nan:/NaN|Infinity|undefined/.test(document.getElementById('out').innerText)}));
  benar(G,'isian salah '+JSON.stringify(v)+' → pesan galat, tanpa hasil',r.er&&!r.last&&!r.nan)}
 for(const v of[{iCN:100},{iCN:1},{iCN:30},{iTd:24},{iTd:1},{iTd:48},{iA:0.05,iL:0.3,iLc:0.15,iS:0.05},{iA:50000,iL:600,iLc:280,iS:0.0004},{iS:0.9},{iCt:3,iCp:0.9},{iT:10},{iT:'pmf'}]){await set(Object.assign({},BASE,v));
  const r=await pg.evaluate(()=>{const L=LAST;if(!L)return{err:document.getElementById('out').innerText.slice(0,160)};const A=L.A,v1=A*1e3/3600,vol=q=>q.reduce((a,x)=>a+(x-L.Qb),0)/v1,pe=L.pe.reduce((a,b)=>a+b,0);
   return{fin:[L.mS,L.mN,L.mI,L.mK].every(isFinite),vol:[L.qS,L.qN,L.qI,L.qK].map(vol),pe,nan:/NaN|Infinity|undefined/.test(document.getElementById('out').innerText),Td:L.Td}});
  if(r.err){benar(G,'isian sah '+JSON.stringify(v)+' → ada hasil ('+r.err+')',false);continue}
  benar(G,'isian sah '+JSON.stringify(v)+' → hasil berhingga, tanpa NaN di layar',r.fin&&!r.nan);r.vol.forEach((x,i)=>cek(G,'isian '+JSON.stringify(v)+' volume '+['SCS','Snyder','ITB','Nakayasu'][i]+' = Pe',x,r.pe,r.pe<1e-9?1e-9:3e-3,r.pe<1e-9))}
 await set(BASE);
 // ringkasan
 const g={};rows.forEach(r=>{const k=r.grup.replace(/ \(.*/,'');g[k]=g[k]||{n:0,l:0};g[k].n++;if(r.lulus)g[k].l++});
 console.log('\nRingkasan per kelompok:');for(const[k,x]of Object.entries(g))console.log(' ',k.padEnd(48),x.l+'/'+x.n);
 require('fs').mkdirSync((require('./folder').TMP+'/pt'),{recursive:true});require('fs').writeFileSync((require('./folder').TMP+'/pt/rumus_lanjut.json'),JSON.stringify(rows));
 console.log('galat JS:',errs.length?errs:'tidak ada');console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
