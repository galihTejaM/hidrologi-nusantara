document.addEventListener('input',e=>{if(!['iHy','iTd','iRd'].includes(e.target.id)&&e.target.closest&&e.target.closest('#sbbox,#snbox,#rsbox,#tpbox,#idfbox'))e.stopPropagation()},true);
// ===== Pembangun hidrograf satuan mandiri (dipakai uji sensitivitas dan model sub-DAS) =====
const UHN={S:'SCS',N:'Snyder',I:'ITB',K:'Nakayasu'};
function uhPar(o){const v=id=>{const e=$('#'+id);return e&&e.value!==''?+e.value:NaN},d=(x,b)=>isFinite(x)?x:b;
 const p={A:v('iA'),L:v('iL'),S:v('iS'),Lc:v('iLc'),CN:v('iCN'),Ct:v('iCt'),tpN:($('#iTpN')||{}).value||'ct',Cp:v('iCp'),F:d(v('iF'),1)||1,N:d(v('iN'),0.3)||0.3,X:d(v('iX'),2.5)||2.5,shS:$('#iSH')&&$('#iSH').checked?'hms':$('#iSS').value,shN:$('#iNH')&&$('#iNH').checked?'hms':$('#iSN').value,
  itV:($('#iIv')||{}).value||'1',iCt:d(v('iIct'),1)||1,iCp:d(v('iIcp'),1)||1,iA:v('iIa'),iB:d(v('iIb'),1)||1,kA:d(v('iKa'),2)||2,ktr:d(v('iKtr'),1)||1,
  tcm:($('#iTc')||{}).value||'kir',tcman:v('iTcm'),Y:d(v('iTcY'),0),Qb:Math.max(0,d(v('iQb'),0)),tMul:1,Td:Math.max(1,Math.min(24,Math.round(v('iTd')||6))),hy:($('#iHy')||{}).value||'td'};
 if(!isFinite(p.iA))p.iA=p.itV=='1'?1.5:2.5;return Object.assign(p,o||{})}
function uhBuild(p){const {A,L,S,Lc,CN}=p,TCA=tcAll(A,L,S,CN,p.Y),tc=(p.tcm==='man'&&p.tcman>0?p.tcman:TCA[p.tcm==='man'?'kir':p.tcm])*p.tMul;
 const norm=(fn,tmax)=>{let s=0;for(let k=1;k<=tmax;k++)s+=fn(k);const c=s>0?1000*A/(3600*s):1;return k=>fn(k)*c},arr=(g,n)=>[...Array(n).keys()].map(k=>g(k));
 const tri=(t,Qp,Tp,Tb)=>t<=0||t>=Tb?0:t<=Tp?Qp*t/Tp:Qp*(Tb-t)/(Tb-Tp);
 const SCT=[[0,0],[.1,.015],[.2,.075],[.3,.16],[.4,.28],[.5,.43],[.6,.6],[.7,.77],[.8,.89],[.9,.97],[1,1],[1.1,.98],[1.2,.92],[1.3,.84],[1.4,.75],[1.5,.66],[1.6,.56],[1.8,.42],[2,.32],[2.2,.24],[2.4,.18],[2.6,.13],[2.8,.098],[3,.075],[3.5,.036],[4,.018],[4.5,.009],[5,.004]];
 const scs=z=>{const T=p.shS=='hms'?SCTH:SCT;if(z<=0||z>=5)return 0;for(let i=1;i<T.length;i++)if(z<=T[i][0]){const a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])}return 0};
 const TpS=0.5+0.6*tc,QpS=0.208*A/TpS,TbS=2.67*TpS;let uS;if(p.shS=='curv'||p.shS=='hms'){const g=norm(k=>QpS*scs(k/TpS),Math.ceil(5*TpS)+1);uS=arr(g,Math.ceil(5*TpS)+2)}else{const g=norm(k=>tri(k,QpS,TpS,TbS),Math.ceil(TbS)+1);uS=arr(g,Math.ceil(TbS)+2)}
 const tp=snyTp(p,tc),tr=tp/5.5,tpR=tp+0.25*(1-tr),QpN=0.278*p.Cp*A/tpR,TpN=tpR+0.5,TbN=2000*A/(3600*QpN);let uN;
 if(p.shN=='hms'){uN=snyHms(A,tp,p.Cp).u.slice()}
 else if(p.shN=='alx'){const lam=3.6*QpN*TpN/A,aa=1.32*lam*lam+0.15*lam+0.045,fx=t=>{const x=t/TpN;return x<=0?0:QpN*Math.pow(10,-aa*(1-x)*(1-x)/x)};let m=TpN;for(let k=Math.ceil(TpN);k<400;k++){m=k;if(fx(k)<0.005*QpN)break}uN=arr(norm(fx,m+1),Math.ceil(m)+2)}
 else if(p.shN=='gam'){const fx=t=>t<=0?0:QpN*Math.pow((t/TpN)*Math.exp(1-t/TpN),p.X);let m=TpN;for(let k=Math.ceil(TpN);k<400;k++){m=k;if(fx(k)<0.005*QpN)break}uN=arr(norm(fx,m+1),Math.ceil(m)+2)}
 else{const g=norm(k=>tri(k,QpN,TpN,TbN),Math.ceil(TbN)+1);uN=arr(g,Math.ceil(TbN)+2)}
 const TLI=p.iCt*p.tMul*0.81225*Math.pow(L,0.6),TpI=TLI+0.5,qIt=t=>t<=0?0:p.itV=='1'?Math.pow(Math.exp(2-t-1/t),p.iA*p.iCp):(t<=1?Math.pow(t,p.iA):Math.exp(1-Math.pow(t,p.iB*p.iCp)));
 const IK=[p.itV,p.iA,p.iB,p.iCp].join('|'),IC=(window.ITBA=window.ITBA||{})[IK]||(window.ITBA[IK]=(()=>{let AH=0,pq0=0,tbI=0;const dtI=0.001;for(let t=dtI;t<=30;t+=dtI){const q=qIt(t);AH+=0.5*(q+pq0)*dtI;pq0=q;if(!tbI&&t>1&&q<1e-3)tbI=t}return{AH,tbI:tbI||30}})()),AH=IC.AH,tbI=IC.tbI;// luas kurva tak berdimensi ITB hanya bergantung pada bentuk: disimpan sekali
 const QpI=A/(3.6*TpI*AH),TbI=tbI*TpI,uI=arr(norm(k=>QpI*qIt(k/TpI),Math.ceil(TbI)+1),Math.ceil(TbI)+2);
 const tgK=(L<15?0.21*Math.pow(L,0.7):0.4+0.058*L)*p.tMul,TpK=tgK+0.8*p.ktr,T03=p.kA*tgK,QpK=A/(3.6*(0.3*TpK+T03)),nk=t=>t<=0?0:t<=TpK?QpK*Math.pow(t/TpK,2.4):t<=TpK+T03?QpK*Math.pow(0.3,(t-TpK)/T03):t<=TpK+2.5*T03?QpK*Math.pow(0.3,(t-TpK+0.5*T03)/(1.5*T03)):QpK*Math.pow(0.3,(t-TpK+1.5*T03)/(2*T03));
 let TbK=Math.ceil(TpK);for(let k=Math.ceil(TpK);k<600;k++){TbK=k;if(nk(k)<0.005*QpK)break}const uK=arr(norm(nk,TbK+1),TbK+2);
 return{S:uS,N:uN,I:uI,K:uK,tc,TpS,TpN,TpI,TpK,QpK}}
function dfFlood(p,P24,cn,uh){const Z=hyCalc(P24,p.Td,p.hy,cn),pe=Z.H.map(h=>h.Pe),n=pe.length+uh.length+1,q=new Array(n).fill(0);pe.forEach((v,i)=>{for(let k=1;k<uh.length&&i+k<n;k++)q[i+k]+=v*uh[k]});return p.Qb>0?qbTot(q,Object.assign({},qbPar(),{Q0:p.Qb})):q}
function qMax(q){let m=-1,t=0;for(let i=0;i<q.length;i++)if(q[i]>m){m=q[i];t=i}return[m,t]}
// ===== Uji sensitivitas =====
// HSS diagram tornado dan model sub-DAS mengikuti kartu Hidrograf banjir; lihat pilihan-hss.js
const SN={get hss(){return HidroHss.ikut.sn.nilai()},set hss(v){HidroHss.isi('sn',v)}};
// Qp tiap HSS (urutan K) bila parameter HSS/hujan (o), hujan rencana P, atau CN (geser dCN) diubah; modelnya sama dengan tab 5.
// Model sub-DAS: dCN menggeser CN AMC II tiap sub-DAS. DAS utuh: dCN menggeser CN yang dipakai (AMC III untuk PMF).
function snRun(L,K){const cnG=(c,d)=>Math.min(Math.max(99,c),Math.max(1,c+d)),rows=L.sd?sbRows():null;return(o,P,dCN)=>{
 if(L.sd){const R=sdRun(Object.assign({},L.sd.base,o),rows,P??L.P24,L.isPMF?'III':'II',undefined,K,dCN?c=>cnG(c,dCN):null);return K.map(k=>qMax(qbTot(R.q[k].qd,L.QB))[0])}
 const p=uhPar(Object.assign({Td:L.Td,hy:L.hy},o)),U=uhBuild(p),cn=dCN?cnG(L.CNe,dCN):L.CNe;return K.map(k=>qMax(dfFlood(p,P??L.P24,cn,U[k]))[0])}}
function snCard(){const L=LAST;if(!L||!L.uhS)return '';const p0=uhPar({Td:L.Td,hy:L.hy}),P0=L.P24,cn0=L.CNe,g=(v,d=0)=>isFinite(v)?f(v,d):'-',K=['S','N','I','K'],it='ITB-'+L.itV,run=snRun(L,K);
 const base=run({});const ci=(()=>{if(L.isPMF||typeof ciBoot!=='function')return null;try{const d=$('#iM').value,i=+$('#iT').value,S=ciBoot(d),k=arfK(0,R.T[i]);return[ciPct(S[i],.05)*k,ciPct(S[i],.95)*k]}catch(_){return null}})();
 const C=[['Curve Number (CN ± 5)',run({},null,-5),run({},null,5),...(L.sd?['CN − 5','CN + 5']:[`CN ${g(cn0-5)}`,`CN ${g(Math.min(99,cn0+5))}`])],
  ['Waktu respons (tc, Ct, TL, tg) ± 20%',run({tMul:0.8}),run({tMul:1.2}),'× 0,8','× 1,2'],
  ['Koefisien puncak Cp Snyder dan ITB ± 20%',run({Cp:p0.Cp*0.8,iCp:p0.iCp*0.8}),run({Cp:p0.Cp*1.2,iCp:p0.iCp*1.2}),'× 0,8','× 1,2'],
  ['α Nakayasu (1,5 dan 3)',run({kA:1.5}),run({kA:3}),'α 1,5','α 3'],
  ['Durasi hujan Td ± 2 jam',run({Td:Math.max(1,L.Td-2)}),run({Td:Math.min(24,L.Td+2)}),`${Math.max(1,L.Td-2)} jam`,`${Math.min(24,L.Td+2)} jam`],
  ...(ci?[['Hujan rencana (selang kepercayaan 90%)',run({},ci[0]),run({},ci[1]),g(ci[0],1)+' mm',g(ci[1],1)+' mm']]:[])];
 const pats=[['td','Mononobe + ABM (Td)'],['tani','Tanimoto 8 jam'],['scs2','SCS Tipe II 24 jam'],['unif','Seragam (Td)'],...(typeof HR!=='undefined'&&HR.curve?[['emp','Empiris']]:[])].map(([h,nm])=>[nm,run({hy:h}),h===L.hy]);
 const j=K.indexOf(SN.hss),pc=(a,b)=>b>0?(a-b)/b*100:NaN,mx=Math.max(1,...C.flatMap(c=>[Math.abs(pc(c[1][j],base[j])),Math.abs(pc(c[2][j],base[j]))]).filter(isFinite));
 const bar=v=>{const w=Math.min(50,Math.abs(v)/mx*50);return `<div style="position:relative;height:9px;margin:1px 0;background:var(--bd);border-radius:3px;min-width:160px"><div style="position:absolute;top:0;bottom:0;left:50%;width:1px;background:var(--mu)"></div><div style="position:absolute;top:2px;bottom:2px;${v<0?`right:50%`:`left:50%`};width:${w}%;background:var(--${v<0?'c1':'c2'});border-radius:2px"></div></div>`};
 const rows=[...C].sort((a,b)=>Math.max(Math.abs(pc(b[1][j],base[j])),Math.abs(pc(b[2][j],base[j])))-Math.max(Math.abs(pc(a[1][j],base[j])),Math.abs(pc(a[2][j],base[j]))));
 return `<div class="card" id="snbox"><h2>Uji sensitivitas debit puncak</h2><div class="sub">Setiap parameter diubah satu per satu (one-at-a-time) dari nilai dasarnya, parameter lain tetap; hujan rencana ${L.isPMF?'PMP':'T = '+f(L.Tk,L.Tk%1?2:0)+' tahun'} (${g(P0,1)} mm), CN ${g(cn0,1)}, Td ${L.Td} jam, aliran dasar ${g(L.Qb,1)} m³/s.</div>
 ${HidroHss.kabar('sn','HSS untuk diagram tornado')}<div class="g">${HidroHss.fld('sn','snh','HSS untuk diagram tornado')}</div>
 <div class="sc mt"><table><tr><th style="text-align:left">Parameter (urut pengaruh terbesar)</th><th>Rendah</th><th>Tinggi</th><th>Qp rendah – tinggi (m³/s)</th><th>Δ (%)</th><th style="min-width:170px">Tornado, Qp dasar ${g(base[j])} m³/s</th></tr>
 ${rows.map(c=>{const a=pc(c[1][j],base[j]),b=pc(c[2][j],base[j]);return `<tr><td style="text-align:left">${c[0]}</td><td>${c[3]}</td><td>${c[4]}</td><td>${g(c[1][j])} – ${g(c[2][j])}</td><td>${a>0?'+':''}${g(a,1)} / ${b>0?'+':''}${g(b,1)}</td><td>${bar(a)}${bar(b)}</td></tr>`}).join('')}</table></div>
 <h3 style="font-size:15px;margin:14px 0 6px">Ringkasan semua HSS</h3><div class="sc"><table><tr><th style="text-align:left">Parameter</th>${K.map(k=>`<th>${k==='I'?it:UHN[k]}: Qp rendah – tinggi (m³/s)</th>`).join('')}</tr>
 <tr style="font-weight:700"><td style="text-align:left">Nilai dasar</td>${base.map(v=>`<td>${g(v)}</td>`).join('')}</tr>${C.map(c=>`<tr><td style="text-align:left">${c[0]}</td>${K.map((k,i)=>`<td>${g(c[1][i])} – ${g(c[2][i])}</td>`).join('')}</tr>`).join('')}</table></div>
 <h3 style="font-size:15px;margin:14px 0 6px">Pengaruh pola hujan jam-jaman</h3><div class="sc"><table><tr><th style="text-align:left">Pola</th>${K.map(k=>`<th>Qp ${k==='I'?it:UHN[k]} (m³/s)</th>`).join('')}</tr>${pats.map(r=>`<tr${r[2]?' style="font-weight:700"':''}><td style="text-align:left">${r[0]}${r[2]?' (dipakai)':''}</td>${r[1].map(v=>`<td>${g(v)}</td>`).join('')}</tr>`).join('')}</table></div>
 <div class="sm mt">Batang ke kanan (jingga) = debit naik, ke kiri (biru) = debit turun; panjang batang relatif terhadap perubahan terbesar. Parameter dengan pengaruh terbesar perlu ditetapkan paling hati-hati atau dikalibrasi (tab 7).</div></div>`}
// ===== Model sub-DAS dan penelusuran Muskingum =====
const SB={rows:null,get hss(){return HidroHss.ikut.sb.nilai()},set hss(v){HidroHss.isi('sb',v)},v:1.5,sig:'',m:'v',B:20,z:1,n:0.035,S0:null};
// Muskingum-Cunge (Cunge, 1969; Ponce, 1989): penampang trapesium (B, z, S0, n Manning), debit acuan Qr = (Qb + Qp lokal)/2.
// Kedalaman normal dari Manning, c = dQ/dA, K = Δx/c, X = ½[1 − Qr/(T·S0·c·Δx)]; ruas dibagi sampai X ≥ 0.
function mcKX(L,Qr,B,z,S0,n){if(!(L>0&&Qr>0&&B>=0&&S0>0&&n>0))return null;const A=y=>(B+z*y)*y,P=y=>B+2*y*Math.sqrt(1+z*z),Q=y=>A(y)>0?A(y)*Math.pow(A(y)/P(y),2/3)*Math.sqrt(S0)/n:0;
 let lo=0,hi=1;while(Q(hi)<Qr&&hi<1e3)hi*=2;for(let i=0;i<80;i++){const m=(lo+hi)/2;if(Q(m)<Qr)lo=m;else hi=m}const y=(lo+hi)/2,dy=y*1e-4,c=(Q(y+dy)-Q(y-dy))/(A(y+dy)-A(y-dy)),T=B+2*z*y;
 let ns=1,dx,X;do{dx=L*1000/ns;X=0.5*(1-Qr/(T*S0*c*dx));if(X>=0||ns>=200)break;ns++}while(true);return{y,V:Qr/A(y),c,T,ns,K:dx/c/3600,X:Math.max(0,Math.min(0.5,X))}}
// CN sub-DAS dari analisis tutupan lahan (3.1 subtab CN): nilai terkoreksi lereng bila koreksi lereng dipakai, sama dengan CN DAS
function sbCnOf(nm){if(HidroCnSub.sumber()==='man')return null;try{const o=CNC&&CNC.subs&&CNC.subs.find(s=>s.name===nm);if(!o)return null;const v=CNC.slope&&isFinite(o.cns)?o.cns:o.cn;return isFinite(v)&&v>0?v:null}catch(_){return null}}
function sbDefault(){const L=LAST;let polys=[];try{const C=pgCompute();if(C)polys=PG.polys.filter(p=>p.on!==false&&p.area>0)}catch(_){}
 const At=polys.reduce((a,p)=>a+p.area,0);const cnOf=sbCnOf;
 let lrOf=()=>0;try{const N=rivNet();if(N&&N.path&&N.cum&&N.out&&N.out.v){const P=N.path.map(q=>q.v||q),la=P[0][1],kx=111.32*Math.cos(la*Math.PI/180),ky=110.57,ds=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky),fo=ds(P[0],N.out.v)<=ds(P[P.length-1],N.out.v),Lt=N.cum[N.cum.length-1];
  lrOf=p=>{let sx=0,sy=0,n=0;p.rings.forEach(r=>r.forEach(v=>{sx+=v[0];sy+=v[1];n++}));const c=[sx/n,sy/n];let bi=0,bd=1e18;P.forEach((q,i)=>{const d=ds(q,c);if(d<bd){bd=d;bi=i}});return +(fo?N.cum[bi]:Lt-N.cum[bi]).toFixed(2)}}}catch(_){}
 let G=null;try{G=sbGeo(polys)}catch(err){console.error(err)}
 return polys.map((p,i)=>{const r=Math.sqrt(p.area/At),m=G&&G[i],ok=m&&m.L>0&&m.Lc>0;let lr=0;try{lr=lrOf(p)}catch(_){}
  return{nm:p.name||'Sub-DAS',A:+p.area.toFixed(2),L:+(ok?m.L:L.L*r).toFixed(2),Lc:+(ok?m.Lc:L.Lc*r).toFixed(2),S:m&&m.S>0?+m.S.toPrecision(4):L.S,CN:+(cnOf(p.name)??L.CN).toFixed(1),Lr:isFinite(lr)?lr:0,X:0.2,on:true,
   rA:r,sL:ok?m.sL:'skala',sS:m&&m.S>0?m.sS:'DAS'}})}
// tc manual hanya berlaku untuk DAS utuh: tiap sub-DAS memakai tc manual × tc Kirpich sub-DAS / tc Kirpich DAS (rasio Kirpich menjaga faktor kalibrasi pengguna)
function sbPar(base,r){const p=Object.assign({},base,{A:r.A,L:r.L,Lc:r.Lc,S:r.S,CN:r.CN});if(base.tcm==='man'&&base.tcman>0){const k0=tcAll(base.A,base.L,base.S,base.CN,base.Y).kir,k1=tcAll(r.A,r.L,r.S,r.CN,base.Y).kir;if(k0>0&&k1>0)p.tcman=base.tcman*k1/k0}return p}
// sub-DAS sangat kecil: < 0,1 km² atau < 0,1% luas total (biasanya sisa potongan poligon)
const sbKecil=(r,At)=>r.A<0.1||(At>0&&r.A<0.001*At);
// Ukur L, Lc, S tiap sub-DAS. Urutan sumber:
// 1. DEM: arah aliran D8 (HidroGiuh.akumulasi, priority-flood); L = jalur aliran terpanjang di dalam sub-DAS sampai sel keluarnya
//    (sel yang menampung sel sub-DAS terbanyak), Lc = jarak menyusuri jalur itu ke titik terdekat pusat luasan, S = Taylor–Schwarz dua ruas dari elevasi jalur.
// 2. Sungai KML/KMZ: titik keluar = titik sungai di dalam poligon yang paling dekat ke outlet DAS (menyusuri sungai); L = panjang menyusuri
//    sungai ditambah garis lurus dari sungai ke titik batas sub-DAS terjauh (ruas sungai KMZ biasanya berhenti sebelum batas), Lc pada jalur yang sama.
//    S dari DEM bila ada, atau dari nilai Z ruas KMZ (titik tengah ruas paling hulu dan ruas pertama di hilir titik keluar), perkiraan.
// 3. Tidak terukur: L, Lc skala √(Ai/A) dari DAS dan S = S DAS (diputuskan di sbDefault). Sumber tiap nilai ditandai.
function sbLc(pts,cum,p,kx,ky){let sa=0,sx=0,sy=0;p.rings.forEach(r=>{let a=0,cx=0,cy=0;for(let i=0;i<r.length;i++){const p1=[r[i][0]*kx,r[i][1]*ky],p2=[r[(i+1)%r.length][0]*kx,r[(i+1)%r.length][1]*ky],c=p1[0]*p2[1]-p2[0]*p1[1];a+=c;cx+=(p1[0]+p2[0])*c;cy+=(p1[1]+p2[1])*c}a/=2;if(Math.abs(a)>1e-12){sa+=Math.abs(a);sx+=cx/(6*a)*Math.abs(a);sy+=cy/(6*a)*Math.abs(a)}});
 if(!(sa>0))return NaN;const c=[sx/sa/kx,sy/sa/ky];let bd=Infinity,Lc=NaN;for(let j=1;j<pts.length;j++){const A=pts[j-1],B=pts[j],ax=(B[0]-A[0])*kx,ay=(B[1]-A[1])*ky,px=(c[0]-A[0])*kx,py=(c[1]-A[1])*ky,l2=ax*ax+ay*ay,t=l2?Math.max(0,Math.min(1,(px*ax+py*ay)/l2)):0,dd=Math.hypot(px-t*ax,py-t*ay);if(dd<bd){bd=dd;Lc=cum[j-1]+t*Math.sqrt(l2)}}return Lc}
// S Taylor–Schwarz dua ruas (sama seperti S DAS): elevasi di titik keluar, tengah, dan hulu jalur
function sbTS(zo,zm,zh,L){if(!(isFinite(zo)&&isFinite(zm)&&isFinite(zh)&&L>0))return NaN;const S1=(zm-zo)/(L*500),S2=(zh-zm)/(L*500);return S1>0&&S2>0?Math.pow(L*1000/(L*500/Math.sqrt(S1)+L*500/Math.sqrt(S2)),2):(zh-zo)/(L*1000)}
function sbGeoDem(polys){const D=PG.dem,HG=window.HidroGiuh;if(!D||!HG||!HG.akumulasi)return null;if(!D.mask&&typeof demMask==='function')demMask();const R=HG.akumulasi(D);if(!R)return null;
 const nx=D.nx,ny=D.ny,n=nx*ny,la=(D.s+D.n)/2,kx=111.32*Math.cos(la*Math.PI/180),ky=110.57,cw=(D.e-D.w)/nx*kx,ch=(D.n-D.s)/ny*ky,ll=i=>{const r=(i/nx)|0,c=i-r*nx;return[D.w+(c+.5)/nx*(D.e-D.w),D.n-(r+.5)/ny*(D.n-D.s)]};
 const sub=new Int16Array(n).fill(-1),cv=document.createElement('canvas');cv.width=nx;cv.height=ny;const g=cv.getContext('2d',{willReadFrequently:true});
 polys.forEach((p,s)=>{g.clearRect(0,0,nx,ny);g.fillStyle='#000';g.beginPath();p.rings.forEach(r=>{r.forEach((v,i)=>{const x=(v[0]-D.w)/(D.e-D.w)*nx,y=(D.n-v[1])/(D.n-D.s)*ny;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()});g.fill('evenodd');
  const a=g.getImageData(0,0,nx,ny).data;for(let i=0;i<n;i++)if(a[i*4+3]>127&&R.ok[i]&&sub[i]<0)sub[i]=s});
 const st=(i,j)=>{const d=Math.abs(i-j);return d===1?cw:d===nx?ch:Math.hypot(cw,ch)},dist=new Float64Array(n),rt=new Int32Array(n).fill(-1);
 for(let k=0;k<R.no;k++){const i=R.ord[k];if(sub[i]<0)continue;const j=R.dir[i];if(j>=0&&sub[j]===sub[i]&&rt[j]>=0){dist[i]=dist[j]+st(i,j);rt[i]=rt[j]}else{dist[i]=0;rt[i]=i}}
 // sel keluar sub-DAS = akar yang menampung sel sub-DAS terbanyak (tahan terhadap sungai yang keluar-masuk batas poligon)
 const cnt=new Map();for(let i=0;i<n;i++)if(rt[i]>=0)cnt.set(rt[i],(cnt.get(rt[i])||0)+1);const ou=polys.map(()=>-1),hd=polys.map(()=>-1);cnt.forEach((m,i)=>{const s=sub[i];if(ou[s]<0||m>cnt.get(ou[s]))ou[s]=i})
 for(let i=0;i<n;i++){const s=sub[i];if(s<0||rt[i]!==ou[s])continue;if(hd[s]<0||dist[i]>dist[hd[s]])hd[s]=i}
 return polys.map((p,s)=>{const o=ou[s],h=hd[s];if(o<0||h<0)return null;const L=dist[h];if(!(L>=0.05))return null;const ix=[];for(let i=h;;i=R.dir[i]){ix.push(i);if(i===o||R.dir[i]<0)break}ix.reverse();
  const pts=ix.map(ll),cum=ix.map(i=>dist[i]),z=i=>D.z[i];let im=ix[0];ix.forEach(i=>{if(Math.abs(dist[i]-L/2)<Math.abs(dist[im]-L/2))im=i});
  const S=sbTS(z(o),z(im),z(h),L);return{L,Lc:sbLc(pts,cum,p,kx,ky),S:S>0?S:NaN,sL:'DEM',sS:'DEM'}})}
function sbGeo(polys){if(!polys.length)return null;if(PG.dem){try{const G=sbGeoDem(polys);if(G&&G.some(x=>x))return G}catch(err){console.error(err)}}
 const RV=PG.rivers;if(!RV||!RV.length)return null;let N0;try{N0=RIV||rivNet()}catch(_){N0=null}if(!N0||!N0.out)return null;
 const la=N0.path[0][1],kx=111.32*Math.cos(la*Math.PI/180),ky=110.57,ds=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
 const key=v=>v[0].toFixed(5)+','+v[1].toFixed(5),ix=new Map(),V=[],adj=[];const nd=(v,end,ri,j)=>{const k=end?key(v):ri+':'+j;let i=ix.get(k);if(i===undefined){i=V.length;ix.set(k,i);V.push(v);adj.push([])}return i};
 RV.forEach((r,ri)=>{const P=r.pts;if(!P||P.length<2)return;let a=nd(P[0],1,ri,0);for(let j=1;j<P.length;j++){const b=nd(P[j],j===P.length-1,ri,j),w=ds(P[j-1],P[j]);adj[a].push([b,w,ri]);adj[b].push([a,w,ri]);a=b}});
 const o0=ix.get(N0.out.k);if(o0===undefined)return null;const n=V.length,d=new Float64Array(n).fill(Infinity),pv=new Int32Array(n).fill(-1),pr=new Int32Array(n).fill(-1);
 // Dijkstra (tumpukan biner) dari outlet DAS: d = jarak menyusuri sungai ke outlet, pv = simpul hilir berikutnya, pr = ruas sungai menuju hilir
 const H=[];const up=k=>{const x=H[k];while(k){const q=(k-1)>>1;if(H[q][0]<=x[0])break;H[k]=H[q];k=q}H[k]=x},dn=()=>{const t=H[0],x=H.pop();if(H.length){let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=x[0])break;H[k]=H[c];k=c}H[k]=x}return t};
 d[o0]=0;H.push([0,o0]);while(H.length){const[du,u]=dn();if(du>d[u])continue;for(const[w,l,ri]of adj[u]){const v=du+l;if(v<d[w]){d[w]=v;pv[w]=u;pr[w]=ri;H.push([v,w]);up(H.length-1)}}}
 const inR=(q,r)=>{const x=q[0],y=q[1];let a=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)a=!a}return a};
 const sub=new Int32Array(n).fill(-1);polys.forEach((p,s)=>{let w=1e9,e=-1e9,so=1e9,no=-1e9;p.rings.forEach(r=>r.forEach(q=>{w=Math.min(w,q[0]);e=Math.max(e,q[0]);so=Math.min(so,q[1]);no=Math.max(no,q[1])}));
  for(let i=0;i<n;i++){if(sub[i]>=0||!isFinite(d[i]))continue;const q=V[i];if(q[0]<w||q[0]>e||q[1]<so||q[1]>no)continue;let c=false;p.rings.forEach(r=>{if(inR(q,r))c=!c});if(c)sub[i]=s}});
 // titik keluar tiap simpul = simpul paling hilir yang masih di sub-DAS yang sama (diproses dari hilir ke hulu)
 const ord=[...Array(n).keys()].filter(i=>isFinite(d[i])).sort((a,b)=>d[a]-d[b]),ex=new Int32Array(n).fill(-1);ord.forEach(i=>{ex[i]=pv[i]>=0&&sub[pv[i]]===sub[i]?ex[pv[i]]:i});
 const rmid=new Map();{const sm=new Map();ord.forEach(i=>{if(pr[i]<0)return;const o=sm.get(pr[i])||[0,0];o[0]+=d[i];o[1]++;sm.set(pr[i],o)});sm.forEach((o,k)=>rmid.set(k,o[0]/o[1]))}
 return polys.map((p,s)=>{let o=-1;for(const i of ord)if(sub[i]===s){o=i;break}if(o<0)return null;const mem=ord.filter(i=>sub[i]===s&&ex[i]===o);
  // batas sub-DAS (maks. 600 titik): jarak aliran terpanjang = menyusuri sungai sampai simpul v lalu garis lurus ke titik batas b
  let B=[];p.rings.forEach(r=>B.push(...r));if(B.length>600){const k=Math.ceil(B.length/600);B=B.filter((_,i)=>i%k===0)}
  let L=0,hv=o,hb=null;B.forEach(b=>{let m=Infinity,mv=-1;mem.forEach(v=>{const t=d[v]-d[o]+ds(V[v],b);if(t<m){m=t;mv=v}});if(m>L){L=m;hv=mv;hb=b}});
  mem.forEach(v=>{if(d[v]-d[o]>L){L=d[v]-d[o];hv=v;hb=null}});if(!(L>=0.05))return null;
  const ch=[];for(let i=hv;;i=pv[i]){ch.push(i);if(i===o||pv[i]<0)break}ch.reverse();const pts=ch.map(i=>V[i]),cum=ch.map(i=>d[i]-d[o]);if(hb){pts.push(hb);cum.push(L)}
  let S=NaN,sS='';if(PG.dem&&typeof demAt==='function'){const at=x=>{let j=1;while(j<cum.length-1&&cum[j]<x)j++;const t=(x-cum[j-1])/((cum[j]-cum[j-1])||1),a=pts[j-1],b=pts[j];return demAt(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))};S=sbTS(at(0),at(L/2),at(L),L);if(S>0)sS='DEM'}
  if(!(S>0)){S=NaN;let hr=o;mem.forEach(v=>{if(d[v]>d[hr])hr=v});const rs=[];for(let i=hr;i!==o&&pv[i]>=0;i=pv[i]){const r=pr[i];if(r>=0&&!rs.includes(r))rs.push(r)}let q=o;while(pv[q]>=0&&(pr[q]<0||rs.includes(pr[q])))q=pv[q];if(pr[q]>=0&&!rs.includes(pr[q]))rs.push(pr[q]);
   const pt=rs.filter(r=>isFinite(RV[r].z)&&RV[r].z!==null&&RV[r].z>0&&rmid.has(r)).map(r=>[rmid.get(r),+RV[r].z]);if(pt.length>=2){pt.sort((a,b)=>b[0]-a[0]);const a=pt[0],b=pt[pt.length-1],dd=(a[0]-b[0])*1000;if(dd>100&&a[1]>b[1]){S=(a[1]-b[1])/dd;sS='KMZ'}}}
  return{L,Lc:sbLc(pts,cum,p,kx,ky),S:S>0?S:NaN,sL:'sungai',sS}})}
function muskingum(I,K,X,dt){if(!(K>0))return I.slice();const n=Math.max(1,Math.ceil(2*K*X/dt-1e-9));let q=I.slice();const Ks=K/n;let Xs=X;if(dt>2*Ks*(1-Xs))Xs=Math.max(0,1-dt/(2*Ks));const D=2*Ks*(1-Xs)+dt,c0=(dt-2*Ks*Xs)/D,c1=(dt+2*Ks*Xs)/D,c2=(2*Ks*(1-Xs)-dt)/D;
 for(let s=0,N=q.length;s<n;s++){let a=q[0],b=a;for(let t=1;t<N;t++){const c=q[t],v=c0*c+c1*a+c2*b;b=v<=0?0:v;a=c;q[t]=b}}return q}
// baris sub-DAS (dipakai tabel 6.x, hidrograf desain tab 5, HEC-HMS). Dibuat ulang bila batas/sungai/DEM/outlet berubah.
// CN baris yang belum diubah pengguna selalu mengikuti CN sub-DAS terbaru dari analisis tutupan lahan.
function sbRows(){const sig=PG.polys.map(p=>p.name+p.on).join('|')+'#'+(PG.rivers?PG.rivers.length:0)+(PG.dem?'d':'')+(PG.outlet||'');if(!SB.rows||SB.sig!==sig){SB.rows=sbDefault();SB.sig=sig}
 const c0=+(($('#iCN')||{}).value),pulih=HidroCnSub.pulih();SB.rows.forEach((r,i)=>{if(r.cnDas){r.CN=r.cnSub;r.cnDas=false}const v=sbCnOf(r.nm),w=v!=null?v:c0,ot=isFinite(w)&&w>0?+w.toFixed(1):NaN,m=HidroCnSub.muat[i];r.cnSrc=v!=null?'peta':'DAS';
  if(pulih&&m&&!r.cnEd){r.cnEd=true;r.cnLama=m==='l'}if(r.cnEd&&r.cnLama&&r.CN===ot)r.cnEd=r.cnLama=false;if(!r.cnEd&&ot>0)r.CN=ot;
  if(HidroCnSub.pakai()==='das'&&c0>0){r.cnSub=r.CN;r.cnDas=true;r.CN=+c0.toFixed(1);r.cnSrc='DAS'}});HidroCnSub.catat();sbIkutDas();return SB.rows}
// CN sub-DAS yang tidak lagi mengikuti CN peta / CN DAS. r.cnEd = nilai baris dipertahankan; r.cnLama = isian tersimpan yang tidak tercatat di #sbcned
// (disimpan versi lama), jadi tidak diketahui apakah diketik pengguna: angkanya tidak diubah, pengguna yang memilih (Samakan / Pertahankan).
// #sbcned (JSON {nomor baris: 't' diketik | 'l' lama}) ikut tersimpan bersama pekerjaan. Tanpa catatan ini, mengisi ulang tabel saat
// pekerjaan dibuka tidak bisa dibedakan dari ketikan pengguna.
// Pilihan pengguna di kartu Nilai CN (cn-kartu.js), tersimpan di isian tersembunyi. Kosong = belum dipilih (juga semua pekerjaan lama): perilaku asal,
// yaitu CN yang diketik, lalu CN peta, lalu CN DAS (#iCN). #cnuse 'das' = satu CN (#iCN) untuk semua sub-DAS; CN sendiri tiap baris
// disimpan di r.cnSub (r.cnDas=true) dan dipakai lagi saat kembali ke 'sub'. #cnsrc 'man' = CN peta tidak dipakai.
const HidroCnSub={muat:{},
 pakai(){return (document.getElementById('cnuse')||{}).value||''},sumber(){return (document.getElementById('cnsrc')||{}).value||''},
 sendiri(r){return r.cnDas?r.cnSub:r.CN},
 lepas(){HidroCnSub.muat={};if(SB.rows)SB.rows.forEach(r=>{r.cnEd=r.cnLama=false})},
 pulih(){const P=window.HidroProyek;return !!(P&&P.memulihkan&&P.memulihkan())},
 catat(){const el=document.getElementById('sbcned');if(!el||!SB.rows||HidroCnSub.pulih())return;const o={};SB.rows.forEach((r,i)=>{if(r.cnEd)o[i]=r.cnLama?'l':'t'});el.value=JSON.stringify(o)},
 baca(){let o={};try{o=JSON.parse(document.getElementById('sbcned').value)||{}}catch(_){}HidroCnSub.muat=o;if(SB.rows)SB.rows.forEach((r,i)=>{r.cnEd=!!o[i];r.cnLama=o[i]==='l'})},
 // nilai CN satu baris berubah: diketik pengguna, atau diisi ulang saat pekerjaan dibuka / disinkronkan
 isi(r,i,v){if(r.cnDas)r.cnSub=v;else r.CN=v;if(!HidroCnSub.pulih()){r.cnEd=true;r.cnLama=false;HidroCnSub.catat();return}
  r.cnEd=true;r.cnLama=HidroCnSub.muat[i]!=='t'},// lama: lepas sendiri di sbRows begitu sama dengan CN terbaru
 pilih(ikut){HidroCnSub.muat={};SB.rows.forEach(r=>{if(r.cnLama){r.cnEd=!ikut;r.cnLama=false}});sbRows()},
 // pemberitahuan di tab 5 dan kartu Model sub-DAS
 html(rows){if(HidroCnSub.pakai()==='das')return '';const a=(rows||[]).filter(r=>r.cnLama&&r.cnEd);if(!a.length)return '';const x=Math.min(...a.map(r=>r.CN)),y=Math.max(...a.map(r=>r.CN));
  return `<div class="w cnlama mt"><b>CN ${a.length} sub-DAS (${x===y?f(x,1):f(x,1)+'–'+f(y,1)}) tidak mengikuti CN terbaru.</b> <span>Nilai ini tersimpan dari versi lama, sehingga Qp tidak berubah saat CN diganti.</span><div class="mt"><button type="button" class="btn" data-cnlama="1">Samakan CN</button> <button type="button" class="btn sg" data-cnlama="0">Pertahankan</button></div></div>`},
 // keterangan di bawah isian CN DAS: berapa sub-DAS yang tidak memakai CN ini
 ket(){if(!sdAktif()||!SB.rows||HidroCnSub.pakai()==='das')return '';const on=SB.rows.filter(r=>r.on&&r.A>0),k=on.filter(r=>r.cnEd||r.cnSrc==='peta').length;if(!k)return '';
  return k===on.length?'<span>CN ini hanya mengubah Qp DAS utuh. Qp desain memakai CN tiap sub-DAS.</span>':`<span>CN ini tidak dipakai ${k} dari ${on.length} sub-DAS yang punya CN sendiri.</span>`}};
// L, Lc bertanda 'skala √A' dan S bertanda 'S DAS' diturunkan dari nilai DAS, jadi dihitung ulang saat L, Lc, atau S DAS berubah.
// Nilai yang diketik pengguna (r.ed) tidak ditimpa, kecuali sama dengan nilai turunannya (mis. saat pekerjaan dipulihkan).
function sbIkutDas(){const D=LAST;if(!D)return;SB.rows.forEach(r=>{const a={};if(r.sL==='skala'&&r.rA>0){a.L=+(D.L*r.rA).toFixed(2);a.Lc=+(D.Lc*r.rA).toFixed(2)}if(r.sS==='DAS')a.S=D.S;
 for(const k in a){if(!(a[k]>0))continue;if(r.ed&&r.ed[k]&&r[k]!==a[k])continue;if(r.ed)r.ed[k]=false;r[k]=a[k]}})}
// CN untuk PMF: AMC III, atau sama dengan CN AMC II bila pilihan #iPa = 2 (satu aturan untuk tab 5, kartu sub-DAS, dan HEC-HMS)
function sbCnPmf(cn){const e=$('#iPa');return e&&e.value==='2'?cn:cn3(cn)}
// K, X alur satu sub-DAS: Kt = K seluruh alur (jam), dibagi ns ruas. Qp = debit puncak lokal, Qb = aliran dasar, S0 = kemiringan dasar
function sbAlur(r,Qp,Qb,S0){const mc=SB.m==='mc'&&r.Lr>0?mcKX(r.Lr,(Qb+Qp)/2,SB.B,SB.z,S0,SB.n):null;if(mc)return{mc,K:mc.K,X:mc.X,ns:mc.ns,Kt:mc.K*mc.ns};const K=r.Lr>0?r.Lr/(3.6*SB.v):0;return{mc:null,K,X:r.X,ns:1,Kt:K}}
// semua sub-DAS berjarak alur 0 = jaringan sungai belum ada: hidrograf dijumlahkan tanpa penelusuran, Qp cenderung terlalu tinggi
function sbTanpaAlur(rows){const on=(rows||[]).filter(r=>r.on&&r.A>0);return on.length>=2&&on.every(r=>!(r.Lr>0))}
function sbAlurHtml(rows){return sbTanpaAlur(rows)?`<div class="w sdlr mt"><b>Jarak alur semua sub-DAS masih 0.</b> <span>Banjir dijumlahkan tanpa penelusuran sungai, Qp bisa jauh terlalu tinggi.</span> <span>[data perlu dilengkapi] Lengkapi jaringan sungai di</span> <button type="button" class="btn sg" data-goto="6|rivcard"><span class="notr">${noJ(6,'Batas DAS, sungai','3.1')}</span> <span>Sungai dan DEM</span></button></div>`:''}
function sbCard(){const L=LAST;if(!L||!L.uhS)return '';sbRows();
 if(!SB.rows.length)return `<div class="card" id="sbbox"><h2>Model sub-DAS dan penelusuran Muskingum</h2><div class="nt">Batas sub-DAS belum ada. Impor KML/KMZ sub-DAS di 1.1.</div></div>`;
 const g=(v,d=1)=>isFinite(v)?f(v,d):'-',k=SB.hss,it='ITB-'+L.itV,P=L.P24,base=uhPar({Td:L.Td,hy:L.hy,Qb:0}),N=400;let tot=new Array(N).fill(0);
 const S0=SB.S0>0?SB.S0:L.S,res=SB.rows.map(r=>{if(!r.on)return null;const p=sbPar(base,r),U=uhBuild(p),cn=L.isPMF?sbCnPmf(r.CN):r.CN,q=dfFlood(p,P,cn,U[k]),{mc,K,X,Kt}=sbAlur(r,qMax(q)[0],L.Qb||0,S0),q0=q.concat(new Array(Math.max(0,N-q.length)).fill(0)).slice(0,N);let qr=q0;if(mc){for(let j=0;j<mc.ns;j++)qr=muskingum(qr,K,X,1)}else qr=muskingum(q0,K,X,1);qr.forEach((v,i)=>tot[i]+=v);const a=qMax(q),b=qMax(qr);return{r,K:Kt,X,mc,qp:a[0],tp:a[1],qpr:b[0],tpr:b[1]}});
 const Qb=L.Qb||0,TB=qbSeri(tot,L.QB);tot=TB.q;let last=N-1;while(last>10&&tot[last]<=TB.b[last]+1e-6)last--;const n=Math.min(N,Math.max(last+3,L.ts.length));const lump=L['q'+k],[mT,tT]=qMax(tot),[mL,tL]=qMax(lump),Aon=SB.rows.filter(r=>r.on).reduce((a,r)=>a+r.A,0);
 const At0=SB.rows.reduce((a,r)=>a+r.A,0),kec=SB.rows.filter(r=>sbKecil(r,At0)),TGN={sungai:'sungai + batas',skala:'skala √A',DEM:'DEM',KMZ:'Z KMZ',DAS:'S DAS'},tg=k=>k?`<div class="sm" style="white-space:nowrap;font-size:11px;color:var(--mu);text-align:center;margin-top:2px">${TGN[k]||''}</div>`:'';
 const inp=(i,key,w,st)=>`<input data-sb="${i}" data-k="${key}" type="number" step="${st||'any'}" value="${SB.rows[i][key]}" style="width:${w||70}px">`;
 return `<div class="card" id="sbbox"><h2>Model sub-DAS dan penelusuran Muskingum</h2><div class="sub">Setiap sub-DAS dihitung hidrografnya sendiri (HSS dan hujan rencana yang sama, CN masing-masing), lalu ditelusuri ke titik tinjau dengan Muskingum dan dijumlahkan. Nilai awal A dari peta sub-DAS; L, Lc, dan S diukur per sub-DAS: dari jalur aliran terpanjang DEM bila ada; tanpa DEM dari sungai di dalam sub-DAS ditambah garis lurus ke titik batas terjauh, dengan S dari nilai Z ruas KMZ (perkiraan); bila tidak ada sungai, L dan Lc diskalakan √(A<sub>i</sub>/A) dari nilai DAS dan S memakai S DAS. Sumber tiap nilai ditandai di tabel. CN dari analisis tutupan lahan bila ada. Ganti dengan nilai terukur bila punya. Panjang alur Lr = jarak menyusuri sungai dari sub-DAS ke titik tinjau; nilai awal diperkirakan dari titik sungai utama terdekat ke pusat sub-DAS (0 = langsung di titik tinjau).</div>
 ${HidroHss.kabar('sb','HSS')}<div class="g">${HidroHss.fld('sb','sbh','HSS')}
 <div class="fld"><label>&nbsp;</label><button type="button" class="btn sg" id="sbreset">Kembalikan nilai awal</button></div></div>
 <div class="sm mt" id="sbalur"><span>${SB.m==='mc'?'K dan X dari Muskingum-Cunge.':`Kecepatan rambat v = ${f(SB.v,2)} m/s; X diisi di tabel.`}</span> <button type="button" class="btn sg" data-goto="6|dasbox"><span>Ubah di</span> <span class="notr">${noJ(6,'Parameter DAS untuk hidrograf','3.3')}</span></button></div>
 <div class="sm mt"><button type="button" class="btn sg" data-goto="6|sdcn"><span>Ubah CN di</span> <span class="notr">${noJ(6,'Nilai CN','3.2')}</span></button></div>
 <div class="sc mt"><table><tr><th style="text-align:left">Sub-DAS</th><th>Ikut</th><th>A (km²)</th><th>L (km)</th><th>Lc (km)</th><th>S (m/m)</th><th>CN</th><th>Lr (km)</th><th>X</th><th>K (jam)</th><th>Qp lokal (m³/s)</th><th>Qp di titik tinjau (m³/s)</th><th>Waktu puncak di titik tinjau (jam)</th></tr>
 ${res.map((o,i)=>{const r=SB.rows[i];return `<tr${sbKecil(r,At0)?' style="background:rgba(245,158,11,.12)"':''}><td style="text-align:left">${esc(r.nm)}${sbKecil(r,At0)?' <span class="sm" style="color:#b45309">⚠ sangat kecil</span>':''}</td><td><input type="checkbox" data-sb="${i}" data-k="on"${r.on?' checked':''}></td><td>${inp(i,'A',75)}</td><td>${inp(i,'L',75)}${tg(r.sL)}</td><td>${inp(i,'Lc',65)}</td><td>${inp(i,'S',75)}${tg(r.sS)}</td><td><b>${g(r.CN,1)}</b><input type="hidden" data-sb="${i}" data-k="CN" value="${HidroCnSub.sendiri(r)}"></td><td>${inp(i,'Lr',60)}</td><td>${SB.m==='mc'?(o?g(o.X,3):'-'):inp(i,'X',50,'0.05')}</td><td>${o?g(o.K,2):'-'}</td><td>${o?g(o.qp):'-'}</td><td>${o?g(o.qpr):'-'}</td><td>${o?o.tpr:'-'}</td></tr>`}).join('')}
 <tr style="font-weight:700"><td style="text-align:left">Jumlah</td><td></td><td>${g(Aon,2)}</td><td colspan="7"></td><td></td><td>${g(mT)}</td><td>${tT}</td></tr></table></div>
 ${kec.length?`<div class="w mt">Sub-DAS sangat kecil (&lt; ${f(0.1,1)} km² atau &lt; ${f(0.1,1)}% luas total): <b>${kec.map(r=>`${esc(r.nm)} (${g(r.A,2)} km²)`).join(', ')}</b>. Biasanya ini sisa potongan poligon saat batas sub-DAS dibuat. Periksa batasnya, atau hilangkan centang Ikut bila memang bukan sub-DAS.</div>`:''}
${L.tcm==='man'?`<div class="sm mt">tc manual (${g(L.tc,2)} jam) berlaku untuk DAS utuh. Tiap sub-DAS memakai tc manual × tc Kirpich sub-DAS / tc Kirpich DAS.</div>`:''}
 ${HidroCnSub.html(SB.rows)}${sbAlurHtml(SB.rows)}${Math.abs(Aon-L.A)/L.A>0.02?`<div class="w mt">Jumlah luas sub-DAS (${g(Aon,2)} km²) berbeda dari luas DAS di parameter (${g(L.A,2)} km²).</div>`:''}
 ${chart({t:'Sub-DAS',mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:[...Array(n).keys()],xp:'Jam ke-',u:' m³/s',s:[{type:'line',c:'c1',n:`Gabungan sub-DAS + Muskingum · Qp ${g(mT)} m³/s, jam ${tT}`,y:tot.slice(0,n),smooth:1,pk:1},{type:'line',c:'c2',n:`DAS utuh (lumped) · Qp ${g(mL)} m³/s, jam ${tL}`,y:lump.concat(new Array(Math.max(0,n-lump.length)).fill(lump[lump.length-1]||Qb)).slice(0,n),smooth:1,dash:'5 4'}]})}
 <div class="sm mt">Hujan rencana ${g(P,1)} mm dipakai sama di semua sub-DAS (tanpa distribusi spasial). Aliran dasar ${g(Qb,1)} m³/s ditambahkan sekali pada hidrograf gabungan.${L.QB&&L.QB.m==='rec'?` <span>Aliran dasar Recession: k = ${f(L.QB.k,2)} per hari, ambang ${f(L.QB.r,2)} × Qp.</span>`:''}<details class="nrc"><summary>Rumus Muskingum</summary><div>Muskingum (McCarthy, 1938; Chow dkk., 1988): O₂ = C₀I₂ + C₁I₁ + C₂O₁, C₀ = (Δt − 2KX)/D, C₁ = (Δt + 2KX)/D, C₂ = (2K(1 − X) − Δt)/D, D = 2K(1 − X) + Δt, Δt = 1 jam. Bila 2KX &gt; Δt alur dibagi beberapa ruas agar stabil.${SB.m==='mc'?' <span>Muskingum-Cunge (Cunge, 1969; Ponce, 1989): kedalaman normal y dari rumus Manning pada debit acuan Qr = (Qb + Qp lokal)/2, cepat rambat c = dQ/dA, K = Δx/c, X = ½[1 − Qr/(T·S₀·c·Δx)], T lebar muka air; alur dibagi beberapa ruas Δx sampai X ≥ 0. K di tabel = jumlah semua ruas.</span>':''}</div></details></div></div>`}
let SBT=0;function sbRe(){clearTimeout(SBT);SBT=setTimeout(()=>{['snbox','sbbox'].forEach(id=>{const el=document.getElementById(id);if(el&&el.isConnected){try{el.outerHTML=id==='snbox'?snCard():sbCard()}catch(err){console.error(err)}}});if(window.HidroAlur)HidroAlur.gambar(true)},0)}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='snh'){SN.hss=t.value;sbRe()}else if(t.id==='sbh'){SB.hss=t.value;sbRe()}else if(t.id==='sbv'){SB.v=Math.max(0.1,+t.value||1.5);sbRe()}else if(t.id==='sbm'){SB.m=t.value==='mc'?'mc':'v';sbRe()}else if(['sbB','sbz','sbs0','sbn'].includes(t.id)){const v=+String(t.value).replace(',','.');if(isFinite(v)&&v>=0)SB[{sbB:'B',sbz:'z',sbs0:'S0',sbn:'n'}[t.id]]=v;sbRe()}
 else if(t.dataset&&t.dataset.sb!==undefined){const r=SB.rows&&SB.rows[+t.dataset.sb];if(!r)return;if(t.dataset.k==='on')r.on=t.checked;else{const v=+t.value;if(isFinite(v)){if(t.dataset.k==='CN')HidroCnSub.isi(r,+t.dataset.sb,v);else{r[t.dataset.k]=v;(r.ed=r.ed||{})[t.dataset.k]=true}}}sbRe()}else if(t.id==='sbcned'){HidroCnSub.baca();sbRe()}else if(t.id==='cnuse'||t.id==='cnsrc')sbRe();else return;
 sdUlang()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#sbreset')){SB.rows=null;HidroCnSub.muat={};sbRe();sdUlang()}
 const b=e.target.closest&&e.target.closest('[data-cnlama]');if(b&&SB.rows){HidroCnSub.pilih(b.dataset.cnlama==='1');sbRe();sdUlang()}});
// ===== Hidrograf desain dari model sub-DAS (wajib sub-DAS, keputusan pengguna 2026-12-21) =====
// Tiap sub-DAS: hujan rencana dan pola hujan sama dengan DAS, CN sub-DAS sendiri (hujan efektif SCS-CN tidak linier terhadap CN,
// jadi Pe dihitung per sub-DAS, bukan dari CN rata-rata), HSS dari A, L, Lc, S sub-DAS, lalu ditelusuri Muskingum ke titik tinjau
// dan dijumlahkan. Aliran dasar ditambahkan sekali pada hidrograf gabungan. Dipakai bila ada ≥ 2 sub-DAS yang ikut dihitung.
let SDT=0;function sdUlang(){clearTimeout(SDT);SDT=setTimeout(()=>{try{if(typeof calc==='function')calc()}catch(err){console.error(err)}},60)}
const SDU=new Map();
// tcx = isian tambahan rumus tc (Kerby dan NRCS kecepatan, dibaca tcAll dari tcPar); wajib ikut kunci agar HSS dihitung ulang saat isian berubah
function sdUH(p,tcx){const k=JSON.stringify(Object.assign({},p,{Td:0,hy:'',Qb0:0,tcx}));// HSS tidak bergantung pada durasi/pola hujan
 let u=SDU.get(k);if(!u){if(SDU.size>400)SDU.clear();u=uhBuild(p);SDU.set(k,u)}return u}
// Simpan hasil per hitungan tab 5: L = LAST yang baru setiap calc(), kunci tambahan = isian model sub-DAS dan masukan lain.
// Kartu-kartu yang memakai debit semua kala ulang atau durasi kritis yang sama tidak menghitungnya berulang.
const SIMPAN=new WeakMap(),sdKunci=()=>JSON.stringify([SB.rows,SB.v,SB.m,SB.B,SB.z,SB.S0,SB.n]);
function simpanL(L,nm,kunci,fn){let M=SIMPAN.get(L);if(!M)SIMPAN.set(L,M={});const k=kunci+sdKunci();if(!M[nm]||M[nm].k!==k)M[nm]={k,v:fn()};return M[nm].v}
function sdAktif(){try{if(typeof PG==='undefined'||!PG.polys)return false;return PG.polys.filter(p=>p.on!==false&&p.area>0).length>=2}catch(_){return false}}
// cn0: 'II' = AMC II (kala ulang), 'III' = AMC III (PMF; ikut pilihan #iPa sama dengan CN DAS); 'I' = AMC I dan 'III!' = AMC III paksa (Skenario otomatis)
// ubahCN (opsional, kepekaan.js) = fungsi pengubah CN AMC II tiap sub-DAS untuk hujan efektif saja; HSS tetap dari CN asli
// o (opsional) untuk metode lain pada model yang sama: o.P = hujan jam-jaman teramati, o.pe(P jam-jaman, CN) = hujan efektif selain SCS-CN,
//  o.uh(p, U) = {kunci: ordinat HSS} selain bawaan uhBuild (p = parameter sub-DAS, U = hasil uhBuild)
function sdRun(base,rows,P,amc,T,keys,ubahCN,o){const on=rows.filter(r=>r.on&&r.A>0);if(on.length<2)return null;const Qb=base.Qb0||0,tcx=base.tcm==='kerby'||base.tcm==='vel'?tcPar():null;
 const S0=SB.S0>0?SB.S0:base.S;let At=0,PeA=0,n=0;const sub=on.map(r=>{const p=sbPar(base,r),U0=sdUH(p,tcx),U=o&&o.uh?o.uh(p,U0):U0,c2=ubahCN?ubahCN(r.CN,r):r.CN,cn=amc==='I'?cn1(c2):amc==='III!'?cn3(c2):amc==='III'?sbCnPmf(c2):c2,Z=o&&o.P?null:hyCalc(P,base.Td,base.hy,cn,T),pe=o&&o.pe?o.pe(o.P||Z.H.map(h=>h.P),cn):Z.H.map(h=>h.Pe),Pe=o&&o.pe?pe.reduce((a,v)=>a+v,0):Z.Pe;At+=r.A;PeA+=Pe*r.A;
  const m=Math.max(...keys.map(k=>U[k].length));n=Math.max(n,pe.length+m+2);return{r,p,U,cn,pe,Pe}});
 const out={};keys.forEach(k=>{const loc=sub.map(o=>{const u=Float64Array.from(o.U[k]),pe=o.pe,q=new Float64Array(n);for(let i=0;i<pe.length;i++){const v=pe[i],J=Math.min(u.length,n-i);for(let j=1;j<J;j++)q[i+j]+=v*u[j]}return q});
  const KX=sub.map((o,i)=>sbAlur(o.r,Math.max(...loc[i]),Qb,S0));
  const N=n+Math.ceil(6*Math.max(0,...KX.map(x=>x.Kt)))+6,tot=new Float64Array(N),det=[];
  sub.forEach((o,i)=>{let q=new Float64Array(N);q.set(loc[i]);const x=KX[i];for(let j=0;j<x.ns;j++)q=muskingum(q,x.K,x.X,1);for(let t=0;t<N;t++)tot[t]+=q[t];det.push({nm:o.r.nm,A:o.r.A,CN:o.cn,Pe:o.Pe,K:x.Kt,X:x.X,qp:qMax(loc[i])[0],qpr:qMax(q)[0],tpr:qMax(q)[1]})});
  let last=N-1;while(last>n&&tot[last]<1e-6)last--;out[k]={qd:Array.from(tot.subarray(0,last+2)),det}});
 return{q:out,Pe:At>0?PeA/At:NaN,A:At,n:sub.length,sub}}
// dipanggil calc() sesudah hitungan DAS utuh: hidrograf keempat HSS dari model sub-DAS
let SDBEDA=null;// luas Parameter DAS ≠ jumlah luas sub-DAS: titik tinjau lain, model sub-DAS tidak dipakai
function sdDesain(L){SDBEDA=null;if(!L||!sdAktif())return null;const rows=sbRows();if(!rows||rows.filter(r=>r.on&&r.A>0).length<2)return null;
 const As=rows.filter(r=>r.on&&r.A>0).reduce((a,r)=>a+r.A,0);if(!(L.A>0)||Math.abs(As-L.A)/L.A>0.02){SDBEDA={As,A:L.A};return null}
 const base=uhPar({Td:L.Td,hy:L.hy,Qb:0});base.Qb0=L.Qb||0;const R=sdRun(base,rows,L.P24,L.isPMF?'III':'II',undefined,['S','N','I','K']);if(!R)return null;
 const cns=R.sub.map(o=>o.cn);return Object.assign(R,{v:SB.v,m:SB.m,cnMin:Math.min(...cns),cnMax:Math.max(...cns),cnPeta:HidroCnSub.pakai()==='das'||rows.filter(r=>r.on&&r.A>0).every(r=>r.cnEd||r.cnSrc==='peta'),base})}
// debit puncak semua kala ulang (qAll) dan inflow waduk memakai model yang sama
function sdQ(L,P,T,keys,o){if(!L||!L.sd)return null;return sdRun(L.sd.base,sbRows(),P,T==='PMF'?'III':'II',T,keys||['S','N','I','K'],null,o)}
// Hidrograf banjir hujan P (mm) kala ulang T dengan model yang sama dengan tab 5: sub-DAS bila dipakai, selain itu DAS utuh.
// Dipakai penelusuran waduk, banjir desain bendungan, Ruang publikasi, dan kartu pembanding, supaya debitnya tidak pernah berbeda model.
// Hasil: q = debit total (dengan aliran dasar), qd = limpasan langsung, keduanya per kunci HSS; Pe = hujan efektif rata-rata DAS (mm)
function sdBanjir(L,P,T,keys,o){const D=sdQ(L,P,T,keys,o),q={},qd={};let Pe;
 if(D){Pe=D.Pe;keys.forEach(k=>qd[k]=D.q[k].qd)}
 else{const Z=hyCalc(P,L.Td,L.hy,T==='PMF'?L.CNp||L.CN:L.CN,T),pe=o&&o.pe?o.pe(Z.H.map(h=>h.P)):Z.H.map(h=>h.Pe),B={S:L.uhS,N:L.uhN,I:L.uhI,K:L.uhK,tc:L.tc},U=o&&o.uh?o.uh(uhPar(),B):B;Pe=pe.reduce((a,v)=>a+v,0);
  keys.forEach(k=>{const u=U[k],n=pe.length+u.length,a=qd[k]=new Array(n).fill(0);pe.forEach((v,i)=>{for(let j=1;j<u.length&&i+j<n;j++)a[i+j]+=v*u[j]})})}
 keys.forEach(k=>q[k]=qbTot(qd[k],L.QB));return{q,qd,Pe,sd:D?1:0}}
(function(){if(typeof window.pgRender==='function'){const a=window.pgRender;window.pgRender=function(){const r=a.apply(this,arguments);if(!PG.hanyaHujan)sdUlang();return r}}sdUlang()})();
(function(){const o=document.getElementById('out');if(!o)return;const h=document.createElement('input');h.type='hidden';h.id='sbcned';h.value='{}';(document.getElementById('p11')||o.parentNode).prepend(h);if(!document.getElementById('snbox')){const t=document.getElementById('p11');if(t)t.insertAdjacentHTML('afterbegin',`<div class="card" id="snbox"></div><div class="card" id="sbbox"></div>`);else o.insertAdjacentHTML('afterend',`<div class="card" id="snbox"></div><div class="card" id="sbbox"></div>`)}sbRe();
 new MutationObserver(()=>sbRe()).observe(o,{childList:true})})();
