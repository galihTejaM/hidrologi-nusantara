// Uji debit andalan: ET0 Penman-Monteith (FAO-56), F.J. Mock, NRECA, Q andalan (Weibull) dihitung ulang secara independen
// dari masukan bulanan aplikasi (hujan bulanan, hari hujan, parameter), lalu dibandingkan per bulan + neraca air.
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_debit_andalan.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,app,ref,tol)=>{const e=Math.abs(ref)<1e-9?Math.abs(app):Math.abs(app-ref)/Math.abs(ref),l=isFinite(app)&&e<=tol;l?ok++:gagal++;console.log(' ',l?'✓':'✗',n,l?'':`app ${app} acuan ${ref}`,'selisih '+(e*100).toPrecision(3)+'%')};
// FAO-56: Ra (pers. 21–25), ET0 PM (pers. 6) dengan Rs Angstrom (as=0,25, bs=0,5), Rso (pers. 37), Rnl (pers. 39)
function ra(lat,J){const p=lat*Math.PI/180,dr=1+0.033*Math.cos(2*Math.PI*J/365),d=0.409*Math.sin(2*Math.PI*J/365-1.39),ws=Math.acos(-Math.tan(p)*Math.tan(d));return 24*60/Math.PI*0.082*dr*(ws*Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.sin(ws))}
function et0(T,RH,u2,nN,Ra,z){const es=0.6108*Math.exp(17.27*T/(T+237.3)),ea=es*RH/100,D=4098*es/(T+237.3)**2,P=101.3*((293-0.0065*z)/293)**5.26,g=0.665e-3*P,
 Rs=(0.25+0.5*nN)*Ra,Rso=(0.75+2e-5*z)*Ra,Rn=(1-0.23)*Rs-4.903e-9*(T+273.16)**4*(0.34-0.14*Math.sqrt(ea))*(1.35*Rs/Rso-0.35);return(0.408*D*Rn+g*900/(T+273)*u2*(es-ea))/(D+g*(1+0.34*u2))}
const pct=(a,p)=>{const s=[...a].sort((x,y)=>y-x),n=s.length,m=p*(n+1);if(m<=1)return s[0];if(m>=n)return s[n-1];const i=Math.floor(m);return s[i-1]+(s[i]-s[i-1])*(m-i)};
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1500);
 for(let i=0;i<9;i++){await pg.evaluate(i=>{const b=document.querySelectorAll('#nv button')[i];if(b)b.click()},i);await sleep(900)}
 // FAO-56 contoh 8: lintang 20°S, 3 September (J=246) → Ra = 32,2 MJ/m²/hari
 cek('FAO-56 contoh 8: Ra(20°S, J=246) rumus acuan = 32,2',ra(-20,246),32.2,2e-3);
 for(const [nama,set] of [['F.J. Mock dasar',{mod:'mock'}],['F.J. Mock m=50, i=0,6, SMC=150, k=0,8',{mod:'mock',m:50,i:0.6,SMC:150,k:0.8}],['NRECA dasar',{mod:'nreca'}],['NRECA psub=0,7 gwf=0,3',{mod:'nreca',psub:0.7,gwf:0.3}]]){
  console.log(nama);
  const o=await pg.evaluate(set=>{Object.assign(DA,set);const lat=daLat(),z=daZ();return{lat,z,DA:JSON.parse(JSON.stringify(DA)),ET:daET(),M:daQ(),A:LAST.A,ra:DAM.map((_,m)=>daRa(lat,m).Ra)}},set);
  const D=o.DA,mo=m=>Math.round(30.4*m+15);
  const ets=o.ET.map((e,m)=>et0(D.T[m],D.RH[m],D.u[m],D.nN[m]/100,ra(o.lat,mo(m)),o.z));
  cek('ET0 Penman-Monteith 12 bulan (beda relatif maks.)',Math.max(...o.ET.map((e,m)=>Math.abs(e.et-ets[m])/ets[m])),0,1e-6);
  let Qr=[];if(D.mod==='mock'){let SM=D.SMC,V=D.V0;for(const r of o.M){const Ep=ets[r.mo]*r.days,Ea=Ep-Math.max(0,Ep*(D.m/20)*(18-r.n)/100),s=SM+r.P-Ea,WS=Math.max(0,s-D.SMC),I=D.i*WS,Vn=D.k*V+0.5*(1+D.k)*I,Ro=(I-(Vn-V))+(WS-I)+D.PF/100*r.P;SM=Math.min(D.SMC,Math.max(0,s));V=Vn;Qr.push(Ro*o.A*1000/(r.days*86400))}}
  else{const rows=o.M,Rav=[...Array(12).keys()].reduce((s,m)=>{const a=rows.filter(r=>r.mo===m).map(r=>r.P);return s+(a.length?a.reduce((x,y)=>x+y,0)/a.length:0)},0),Nom=100+0.2*Rav;let W=D.W0,G=D.G0;
   for(const r of rows){const PET=ets[r.mo]*r.days*D.kc,Wi=W/Nom,rp=r.P/PET,AR=rp<1&&Wi<2?rp*(1-Wi/2)+Wi/2:1,WB=r.P-AR*PET,EM=WB>0?0.5*(1+Math.tanh((Wi-1)/0.52))*WB:0,Re=D.psub*EM,G1=G+Re,GF=D.gwf*G1;W=Math.max(0,W+WB-EM);G=G1-GF;Qr.push((EM-Re+GF)*o.A*1000/(r.days*86400))}}
  cek(o.M.length+' bulan debit (beda relatif maks.)',Math.max(...o.M.map((r,i)=>Math.abs(r.Q-Qr[i])/Math.max(Qr[i],1e-9))),0,1e-6);
  // neraca air: P = ET aktual + limpasan + perubahan tampungan (+ defisit yang dibuang bila tanah < 0)
  const sum=k=>o.M.reduce((s,r)=>s+r[k],0),f=o.M[0],l=o.M[o.M.length-1];
  if(D.mod==='mock'){const hilang=o.M.reduce((s,r)=>s+Math.max(0,-(r.SM0+r.dS)),0),res=sum('P')-sum('Ea')-sum('Ro')-(l.SM-f.SM0)-(l.V-f.V0)+hilang-sum('SRO');
   cek('neraca air Mock: P − Ea − Ro − ΔSM − ΔV (mm, relatif thd ΣP)',res/sum('P'),0,1e-9);console.log('    catatan: bulan dengan tanah kering di bawah 0 (defisit dibuang):',o.M.filter(r=>r.SM0+r.dS<0).length,'dari',o.M.length,', total',hilang.toFixed(1),'mm =',(hilang/sum('P')*100).toFixed(2)+'% hujan')}
  else{const res=sum('P')-sum('AET')-sum('Ro')-(l.W-f.W0)-(l.G-f.G0)+o.M.reduce((s,r)=>s+Math.max(0,-(r.W0+r.dS)),0);cek('neraca air NRECA: P − AET − Ro − ΔW − ΔG',res/sum('P'),0,1e-9)}
  // debit andalan Q80 per bulan
  const q80=await pg.evaluate(()=>{const M=daQ();return [...Array(12).keys()].map(m=>daPct(M.filter(r=>r.mo===m).map(r=>r.Q),DA.q/100))});
  const ref=[...Array(12).keys()].map(m=>pct(o.M.filter(r=>r.mo===m).map(r=>r.Q),D.q/100));
  cek('Q'+D.q+' per bulan, Weibull m/(n+1) (beda maks.)',Math.max(...q80.map((v,i)=>Math.abs(v-ref[i])/ref[i])),0,1e-9);
  console.log('    Q'+D.q+' (m³/s):',q80.map(v=>v.toFixed(2)).join(' '))}
 console.log('galat JS:',errs.length?errs:'tidak ada');console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
