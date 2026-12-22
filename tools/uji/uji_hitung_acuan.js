// Uji fungsi perhitungan: hasil aplikasi dibandingkan dengan hitungan acuan independen (rumus buku, ditulis ulang di sini,
// tidak memakai kode aplikasi). Data: contoh DAS Way Apu (GPM 1998–2024). Banyak variasi parameter.
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_hitung_acuan.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const rows=[];
const cek=(grup,n,app,ref,tol)=>{const e=ref===0?Math.abs(app):Math.abs(app-ref)/Math.abs(ref),lulus=isFinite(app)&&e<=tol;lulus?ok++:gagal++;rows.push({grup,n,app,ref,e});if(!lulus)console.log('  ✗',grup,n,'app',app,'acuan',ref,'selisih',(e*100).toFixed(3)+'%')};
// ---------- acuan ----------
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))};
const skew=a=>{const n=a.length,m=mean(a),s=sd(a);return n/((n-1)*(n-2))*a.reduce((t,x)=>t+((x-m)/s)**3,0)};
function zinv(p){// Acklam, galat < 1e-9
 const a=[-3.969683028665376e1,2.209460984245205e2,-2.759285104469687e2,1.383577518672690e2,-3.066479806614716e1,2.506628277459239],b=[-5.447609879822406e1,1.615858368580409e2,-1.556989798598866e2,6.680131188771972e1,-1.328068155288572e1],c=[-7.784894002430293e-3,-3.223964580411365e-1,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[7.784695709041462e-3,3.224671290700398e-1,2.445134137142996,3.754408661907416];
 const pl=0.02425;let q,r;if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 q=p-0.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
const lgam=x=>{const g=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,0.1208650973866179e-2,-0.5395239384953e-5];let y=x,t=x+5.5;t-=(x+0.5)*Math.log(t);let s=1.000000000190015;for(const c of g)s+=c/++y;return -t+Math.log(2.5066282746310005*s/x)},gam=x=>Math.exp(lgam(x));
function frek(am,T){const n=am.length,m=mean(am),s=sd(am),yT=-Math.log(-Math.log(1-1/T));
 const ys=[...Array(n)].map((_,i)=>-Math.log(-Math.log((i+1)/(n+1)))),Yn=mean(ys),Sn=Math.sqrt(ys.reduce((t,y)=>t+(y-Yn)**2,0)/n);
 const ln=am.map(Math.log),lg=am.map(Math.log10),z=zinv(1-1/T),Cs=skew(lg);
 const Kp=Cs===0?z:(2/Cs)*((1+Cs*z/6-Cs*Cs/36)**3-1); // Wilson–Hilferty
 const x=[...am].sort((a,b)=>a-b);let b0=mean(x),b1=0,b2=0;x.forEach((v,j)=>{b1+=j/(n-1)*v;b2+=j*(j-1)/((n-1)*(n-2))*v});b1/=n;b2/=n;
 const l1=b0,l2=2*b1-b0,l3=6*b2-6*b1+b0,t3=l3/l2,c=2/(3+t3)-Math.LN2/Math.log(3),k=7.859*c+2.9554*c*c,al=l2*k/((1-2**-k)*gam(1+k)),xi=l1-al*(1-gam(1+k))/k;
 return{m,s,Cs:skew(am),Yn,Sn,gumbel:m-Math.sqrt(6)/Math.PI*(0.5772+Math.log(Math.log(T/(T-1))))*s,gumbelS:m+(yT-Yn)/Sn*s,logn:Math.exp(mean(ln)+z*sd(ln)),lp3:10**(mean(lg)+Kp*sd(lg)),gevL:xi+al/k*(1-(-Math.log(1-1/T))**k)}}
const conv=(pe,uh,N,Qb)=>{const q=new Array(N).fill(Qb);pe.forEach((p,i)=>uh.forEach((u,j)=>{if(i+j<N)q[i+j]+=p*u}));return q};
// ---------- aplikasi ----------
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1500);
 for(let i=0;i<6;i++){await pg.evaluate(i=>{const b=document.querySelectorAll('#nv button')[i];if(b)b.click()},i);await sleep(1000)}
 const set=async o=>{await pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);if(!e)throw new Error('tidak ada #'+k);if(e.type==='checkbox')e.checked=v;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}},o);await sleep(1200)};
 const am=await pg.evaluate(()=>R.am.slice()),Ts=await pg.evaluate(()=>R.T.slice());
 console.log('Data: '+am.length+' tahun maksimum tahunan, kala ulang',Ts.join(', '));
 // 1. statistik dan frekuensi
 const R=await pg.evaluate(()=>({mean:R.mean,sd:R.sd,skew:R.skew,Yn:R.Yn,Sn:R.Sn,gumbel:R.gumbel,gumbelS:R.gumbelS,logn:R.logn,lp3:R.lp3}));
 const f2=frek(am,2);cek('Statistik','rata-rata',R.mean,f2.m,1e-6);cek('Statistik','simpangan baku',R.sd,f2.s,1e-6);cek('Statistik','kemencengan log (ln X)',R.skew,skew(am.map(Math.log)),1e-6);
 cek('Statistik','Yn (dihitung tepat)',R.Yn,f2.Yn,5e-4);cek('Statistik','Sn (dihitung tepat)',R.Sn,f2.Sn,5e-4);
 Ts.forEach((T,i)=>{if(T<1.5)return;const f=frek(am,T);for(const k of['gumbel','gumbelS','logn'])cek('Frekuensi '+k,'T'+T,R[k][i],f[k],2e-3);cek('Frekuensi lp3 (acuan Wilson–Hilferty)','T'+T,R.lp3[i],f.lp3,1e-2)});
 // 2. hujan rencana → hidrograf, banyak variasi
 const VAR=[{},{iCN:60},{iCN:90},{iT:3},{iT:7},{iTd:3},{iTd:12},{iTd:24},{iSS:'curv'},{iSN:'alx'},{iSN:'gam'},{iQb:15},{iTc:'bw'},{iTc:'nrcs'},{iCt:2,iCp:0.8},{iTpN:'tc'},{iTpN:'tc',iTc:'bw',iCp:0.8},{iKa:3},{iM:'gumbel'},{iM:'logn'},{iM:'lp3'},{iM:'gevL'},{iM:'gumbelS'},{iHy:'m24'},{iA:120,iL:18,iLc:8,iS:0.02},{iA:2500,iL:110,iLc:52,iS:0.003,iCN:82,iT:8}];
 const BASE={iCN:75,iT:1,iTd:6,iSS:'tri',iSN:'tri',iQb:0,iTc:'kir',iTpN:'ct',iCt:1.5,iCp:0.6,iKa:2,iM:'gev',iHy:'td',iA:451.26,iL:43.63,iLc:19.06,iS:0.00971,iSH:false,iNH:false};
 for(const v of VAR){await set(Object.assign({},BASE,v));const L=await pg.evaluate(()=>JSON.parse(JSON.stringify(LAST)));const G='Variasi '+(JSON.stringify(v).replace(/[{}"]/g,'')||'dasar');
  const A=L.A,Ln=L.L,S=L.S,CN=L.CN,ti=+(v.iT||1),T=Ts[ti];console.log('  '+G.padEnd(48),'T='+T,'A='+A,'CN='+CN,'Td='+L.Td,'tc('+L.tcm+')='+L.tc.toFixed(2),'P24='+L.P24.toFixed(1),'Pe='+L.Pe.toFixed(1),'Qp SCS/Sny/ITB/Nak='+[L.mS,L.mN,L.mI,L.mK].map(x=>x.toFixed(1)).join('/'));
  if(['gumbel','logn','gumbelS','gevL','lp3'].includes(v.iM)){const f=frek(am,T);cek(G,'P24 = hujan rencana '+v.iM,L.P24,f[v.iM],v.iM==='lp3'?1e-2:v.iM==='gevL'?5e-3:2e-3)}
  const tcRef={kir:0.0195*(Ln*1000)**0.77*S**-0.385/60,bw:58.5*Ln/(A**0.1*(S*1000)**0.2)/60,nrcs:(Ln*3280.84)**0.8*(1000/CN-10+1)**0.7/(1900*Math.sqrt(S*100))/0.6}[L.tcm];
  cek(G,'tc '+L.tcm,L.tc,tcRef,1e-6);
  // SCS-CN: hujan efektif total dari P total
  const Sx=25400/CN-254,Ia=0.2*Sx,P=L.hy==='td'||L.hy==='m24'?L.ord.reduce((a,b)=>a+b,0):null;
  if(P!=null){cek(G,'Pe total SCS-CN',L.pe.reduce((a,b)=>a+b,0),P>Ia?(P-Ia)**2/(P-Ia+Sx):0,1e-6);
   if(L.hy==='td')cek(G,'jumlah hujan jam-jaman = R24 (Mononobe dalam Td)',P,L.P24,1e-6);
   else cek(G,'jumlah hujan jam-jaman = R24·(Td/24)^(1/3) (Mononobe IDF 24 jam)',P,L.P24*(L.Td/24)**(1/3),1e-6)}
  // HSS SCS segitiga
  const tp=0.6*L.tc,Tp=0.5+tp;if(L.shS==='tri'){cek(G,'SCS Tp',L.TpS,Tp,1e-6);cek(G,'SCS Qp (0,208·A/Tp)',L.QpS,0.208*A/Tp,1e-6);cek(G,'SCS Tb = 2,67Tp',L.TbS,2.67*Tp,2e-3)}
  // Snyder (konvensi aplikasi: tp = F·Ct·(L·Lc)^0,3 atau 0,6·tc; Qp = 0,278·Cp·A/tpR)
  const tps=v.iTpN==='tc'?0.6*tcRef:(v.iCt||1.5)*(L.L*L.Lc)**0.3,tpR=tps+0.25*(1-tps/5.5);cek(G,'Snyder tp',L.tp,tps,1e-6);cek(G,'Snyder tpR',L.tpR,tpR,1e-6);cek(G,'Snyder Qp',L.QpN,0.278*L.Cp*A/tpR,1e-6);
  // Nakayasu
  const Tg=Ln>15?0.4+0.058*Ln:0.21*Ln**0.7,TpK=Tg+0.8*1,T03=L.kA*Tg;cek(G,'Nakayasu Tg',L.tgK,Tg,1e-6);cek(G,'Nakayasu Tp',L.TpK,TpK,1e-6);cek(G,'Nakayasu Qp',L.QpK,A*1/(3.6*(0.3*TpK+T03)),1e-6);
  // volume HSS = 1 mm, konvolusi, volume hidrograf = Pe·A
  const v1=A*1e6*0.001/3600;
  // Bila data memakai model sub-DAS (L.sd), hidrograf tampil = gabungan sub-DAS; konvolusi HSS DAS utuh ada di L.lump.
  const H=L.sd&&L.lump?L.lump:L;
  for(const[k,uh,q,m]of[['SCS',L.uhS,H.qS,H.mS],['Snyder',L.uhN,H.qN,H.mN],['ITB',L.uhI,H.qI,H.mI],['Nakayasu',L.uhK,H.qK,H.mK]]){
   cek(G,k+' volume HSS = 1 mm',uh.reduce((a,b)=>a+b,0)/v1,1,1e-2);
   const qr=conv(L.pe,uh,q.length,L.Qb),dmax=Math.max(...qr.map((x,i)=>Math.abs(x-q[i])));cek(G,k+' konvolusi (beda maks. m³/s)',dmax,0,1e-6);
   cek(G,k+' puncak hidrograf',m,Math.max(...qr),1e-6);
   const vol=q.reduce((a,x)=>a+(x-L.Qb),0)/v1,pe=L.pe.reduce((a,b)=>a+b,0);cek(G,k+' volume limpasan = Pe',vol,pe,2e-3)}}
 // ringkasan
 const g={};rows.forEach(r=>{const k=r.grup.startsWith('Variasi')?'Variasi parameter (hidrograf)':r.grup.replace(/ \(.*/,'');g[k]=g[k]||{n:0,maks:0};g[k].n++;g[k].maks=Math.max(g[k].maks,r.e)});
 console.log('\nRingkasan (selisih relatif maksimum terhadap acuan):');for(const[k,x]of Object.entries(g))console.log(' ',k.padEnd(32),String(x.n).padStart(4),'cek  maks',(x.maks*100).toFixed(4)+'%');
 require('fs').writeFileSync((require('./folder').TMP+'/pt/hitung_acuan.json'),JSON.stringify(rows,null,0));
 console.log('galat JS:',errs.length?errs:'tidak ada');console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
