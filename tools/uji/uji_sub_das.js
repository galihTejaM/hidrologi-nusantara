// Uji model sub-DAS: L, Lc, S diukur per sub-DAS (sungai/KMZ atau DEM) dengan penanda sumber, tc manual diskalakan per sub-DAS,
// peringatan sub-DAS sangat kecil, dan isian HEC-HMS sejalan. Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2500);
 const baca=()=>pg.evaluate(()=>{SB.rows=null;const h=sbCard(),base=uhPar({Td:LAST.Td,hy:LAST.hy,Qb:0});
  return{h,rows:SB.rows.map(r=>({...r,tc:uhBuild(sbPar(base,r)).tc,kir:tcAll(r.A,r.L,r.S,r.CN,base.Y).kir})),kir0:tcAll(base.A,base.L,base.S,base.CN,base.Y).kir,A:LAST.A,L:LAST.L,Lc:LAST.Lc,S:LAST.S,
   riv:(()=>{const N=RIV||rivNet();return N?N.L:NaN})()}});

 console.log('1. Tanpa DEM: L, Lc dari sungai + garis lurus ke batas, S dari Z ruas KMZ');
 let R=await baca();const besar=R.rows.filter(r=>r.A>=1);
 cek('17 sub-DAS terbaca',R.rows.length===17,R.rows.length);
 cek('sub-DAS ≥ 1 km² diukur dari sungai',besar.every(r=>r.sL==='sungai'),besar.map(r=>r.nm+':'+r.sL));
 cek('sebagian besar S dari Z KMZ (≥ 12 dari 16)',R.rows.filter(r=>r.sS==='KMZ').length>=12,R.rows.map(r=>r.sS));
 cek('S yang tak terukur memakai S DAS',R.rows.filter(r=>r.sS==='DAS').every(r=>r.S===R.S));
 cek('0 < Lc ≤ L di semua sub-DAS',R.rows.every(r=>r.Lc>0&&r.Lc<=r.L+1e-9),R.rows.map(r=>[r.nm,r.L,r.Lc]));
 cek('L sub-DAS < L DAS dan ≥ 0,5·√A (bentuk wajar)',besar.every(r=>r.L<R.L&&r.L>=0.5*Math.sqrt(r.A)),besar.map(r=>[r.nm,r.A,r.L]));
 cek('S terukur dalam rentang wajar (0,001–0,1)',R.rows.every(r=>r.S>0.001&&r.S<0.1),R.rows.map(r=>r.S));
 cek('tabel menandai sumber nilai',/>sungai \+ batas</.test(R.h)&&/>Z KMZ</.test(R.h)&&/>skala √A</.test(R.h));
 cek('peringatan sub-DAS sangat kecil (W1010, W1100)',/Sub-DAS sangat kecil[^]*?W1010 \(0,01 km²\), W1100 \(0,35 km²\)/.test(R.h)&&(R.h.match(/title="sangat kecil">⚠</g)||[]).length===2);

 console.log('2. tc manual diskalakan per sub-DAS');
 cek('tc otomatis: tc tiap sub-DAS = Kirpich sendiri',R.rows.every(r=>Math.abs(r.tc-r.kir)<1e-9));
 await pg.evaluate(()=>{$('#iTc').value='man';$('#iTc').dispatchEvent(new Event('change',{bubbles:true}));const e=$('#iTcm');e.value='5';e.dispatchEvent(new Event('change',{bubbles:true}));calc()});await sleep(800);
 R=await baca();cek('tc sub-DAS = 5 × Kirpich sub / Kirpich DAS',R.rows.every(r=>Math.abs(r.tc-5*r.kir/R.kir0)<1e-6),R.rows.map(r=>[r.nm,r.tc,5*r.kir/R.kir0]));
 cek('tc sub-DAS tidak sama semua',new Set(R.rows.map(r=>r.tc.toFixed(3))).size>10);
 cek('catatan tc manual tampil',/tc manual \(5,00 jam\) berlaku untuk DAS utuh/.test(R.h));
 const hms=await pg.evaluate(()=>{const D=HidroHms.data();return D.sub.map(s=>s.lag)});
 cek('isian HEC-HMS sub-DAS memakai lag dari tc yang sama (0,6·tc)',hms.length===17&&hms.every((l,i)=>Math.abs(l-0.6*R.rows[i].tc*60)<1e-6),{hms,tc:R.rows.map(r=>r.tc)});
 await pg.evaluate(()=>{$('#iTc').value='kir';$('#iTc').dispatchEvent(new Event('change',{bubbles:true}));calc()});await sleep(600);

 console.log('3. Dengan DEM (sintetis): jalur aliran terpanjang D8');
 await pg.evaluate(()=>{const N=rivNet(),V=new Map(),key=v=>v[0].toFixed(6)+','+v[1].toFixed(6),kx=111.32*Math.cos(N.out.v[1]*Math.PI/180),ky=110.57,dd=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
  PG.rivers.forEach(r=>r.pts.forEach((v,j)=>{const k=key(v);if(!V.has(k))V.set(k,{v,n:[],d:Infinity});if(j){const a=V.get(key(r.pts[j-1])),b=V.get(k);a.n.push(b);b.n.push(a)}}));
  const o=V.get(key(N.out.v));o.d=0;const todo=[o];while(todo.length){todo.sort((a,b)=>a.d-b.d);const a=todo.shift();a.n.forEach(b=>{const d=a.d+dd(a.v,b.v);if(d<b.d){b.d=d;todo.push(b)}})}
  const pts=[...V.values()];let w=1e9,s=1e9,e=-1e9,n=-1e9;PG.polys.forEach(p=>p.rings.forEach(r=>r.forEach(v=>{w=Math.min(w,v[0]);e=Math.max(e,v[0]);s=Math.min(s,v[1]);n=Math.max(n,v[1])})));
  const nx=220,ny=Math.round(nx*(n-s)*ky/((e-w)*kx)),z=new Float32Array(nx*ny);
  for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const q=[w+(c+.5)*(e-w)/nx,n-(r+.5)*(n-s)/ny];let b=null,bd=Infinity;for(const p of pts){const d=dd(p.v,q);if(d<bd){bd=d;b=p}}z[r*nx+c]=2*b.d+30*bd}
  PG.dem={w,s,e,n,nx,ny,z,url:null,name:'sintetis',info:'DEM sintetis'};demMask();PG.dem.url=demImg();RIV=null});await sleep(300);
 const D=await baca(),Db=D.rows.filter(r=>r.A>=1);
 cek('sub-DAS ≥ 1 km² diukur dari DEM (L dan S)',Db.every(r=>r.sL==='DEM'&&r.sS==='DEM'),Db.map(r=>r.nm+':'+r.sL+'/'+r.sS));
 cek('L DEM sejalan dengan L sungai+batas (0,6–1,6×)',Db.every(r=>{const a=R.rows.find(x=>x.nm===r.nm);return r.L/a.L>0.6&&r.L/a.L<1.6}),Db.map(r=>[r.nm,r.L,R.rows.find(x=>x.nm===r.nm).L]));
 cek('S DEM positif dan tidak melebihi lereng DEM sintetis (0,03)',Db.every(r=>r.S>0.0005&&r.S<0.031),Db.map(r=>[r.nm,r.S]));
 cek('0 < Lc ≤ L (DEM)',D.rows.every(r=>r.Lc>0&&r.Lc<=r.L+1e-9));
 cek('tabel menandai "dari DEM"',/>DEM</.test(D.h));

 console.log('4. Kemiringan 10–85% terhadap hitungan tangan, dan hasil ukur tidak bergantung pada urutan impor');
 const T=await pg.evaluate(()=>{const x=[0,1,3,4,7,10],zg=x.map(v=>100+20*v),zp=x.map(v=>v*v);// jalur 10 km: lereng tetap 20 m/km; dan parabola di titik yang sama
  return{garis:sb1085(v=>sbDiJalur(x,j=>zg[j],v),10),parabola:sb1085(v=>1.5*v*v,8),datar:sb1085(()=>5,3),
   // hilir datar 5 km lalu naik 300 m: satu titik tengah tidak lagi menentukan
   patah:sb1085(v=>v<5?340:340+60*(v-5),10),zp:sbDiJalur(x,j=>zp[j],5.5)}});
 cek('lereng tetap 20 m/km = 0,02',Math.abs(T.garis-.02)<1e-12,T.garis);
 // z = a·x² (m, km): S = a(0,85² − 0,1²)L²/(750 L) = 0,95·a·L/1000 → a=1,5, L=8 → 0,0114
 cek('parabola: 0,95·a·L/1000 = 0,0114',Math.abs(T.parabola-.0114)<1e-12,T.parabola);
 cek('hilir datar lalu naik: (550 − 340)/7.500 = 0,028',Math.abs(T.patah-.028)<1e-12,T.patah);
 cek('interpolasi jalur: x = 5,5 km antara 16 dan 49 = 32,5; alur datar = tidak terukur',Math.abs(T.zp-32.5)<1e-12&&!isFinite(T.datar),T);
 const K=await pg.evaluate(async()=>{const P=PG.polys,o=[],lebih={name:'luar',on:true,area:1,rings:[[[126.51237,-3.74118],[126.5133,-3.74118],[126.5133,-3.7402]]]},
   ll=(x,y)=>300+220*Math.sin(x*37)*Math.cos(y*29)+25*Math.sin(x*610+y*430),m0=PG.demMax,d0=PG.dem;
  for(const [nm,utm,cap] of [['geografis',0,600],['geografis, sel diperbesar 4 kali',0,95],['UTM',1,600]]){
   let nc,nr,x0,y0,cs,isi=[];if(utm){const g=utmGuess(126.75,-3.5);cs=150;const a=tmFwd(g,126.35,-3.95);x0=Math.round(a[0]);y0=Math.round(a[1]);nc=600;nr=600;for(let r=0;r<nr;r++){const b=[];for(let c=0;c<nc;c++){const q=tmInv(g,x0+(c+.5)*cs,y0+(nr-r-.5)*cs);b.push(ll(q[0],q[1]).toFixed(3))}isi.push(b.join(' '))}}
   else{cs=.0011;x0=126.35;y0=-3.95;nc=750;nr=750;for(let r=0;r<nr;r++){const b=[];for(let c=0;c<nc;c++)b.push(ll(x0+(c+.5)*cs,y0+(nr-r-.5)*cs).toFixed(3));isi.push(b.join(' '))}}
   const F=new File([`ncols ${nc}\nnrows ${nr}\nxllcorner ${x0}\nyllcorner ${y0}\ncellsize ${cs}\nNODATA_value -9999\n`+isi.join('\n')],'uji.asc'),ukur=()=>sbGeoDem(PG.polys).map(g=>g&&[g.L,g.Lc,g.S].map(v=>+v.toPrecision(9)).join());
   PG.demMax=cap;PG.polys=P;await demLoad(F);const A=PG.dem,a=ukur();PG.polys=[...P,lebih];await demLoad(F);const B=PG.dem;PG.polys=P;demMask();const b=ukur();
   // sel yang sama letaknya harus berisi elevasi yang sama
   const dx=(A.e-A.w)/A.nx,dy=(A.n-A.s)/A.ny,oc=(A.w-B.w)/((B.e-B.w)/B.nx),or=(B.n-A.n)/((B.n-B.s)/B.ny);let bd=0,n=0;const C=Math.round(oc),R=Math.round(or);
   for(let r=0;r<A.ny;r++)for(let c=0;c<A.nx;c++){const rr=r+R,cc=c+C;if(rr<0||cc<0||rr>=B.ny||cc>=B.nx)continue;const u=A.z[r*A.nx+c],v=B.z[rr*B.nx+cc];if(isFinite(u)&&isFinite(v)){n++;bd=Math.max(bd,Math.abs(u-v))}}
   o.push({nm,ukuran:[A.nx,A.ny,B.nx,B.ny],geser:[Math.abs(oc-C),Math.abs(or-R)],n,bd,sama:a.length===b.length&&a.every((g,i)=>g===b[i]||g&&b[i]&&g.split(',').every((v,j)=>Math.abs(v/b[i].split(',')[j]-1)<1e-6)),a:a.slice(0,3),b:b.slice(0,3),cakup:[A,B].every(D=>P.every(p=>p.rings.every(r=>r.every(v=>v[0]>=D.w&&v[0]<=D.e&&v[1]>=D.s&&v[1]<=D.n))))})}
  PG.demMax=m0;PG.dem=d0;PG.polys=P;return o});
 K.forEach(k=>{cek(`DEM ${k.nm}: kisi tetap walau kotak potong berbeda`,k.ukuran[0]!==k.ukuran[2]&&k.geser.every(v=>v<1e-4)&&k.n>1000&&k.bd<.01&&k.cakup,k);cek(`DEM ${k.nm}: L, Lc, S semua sub-DAS sama (selisih relatif < 1e-6)`,k.sama,k)});
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\nLulus ${ok}, gagal ${gagal}`);await br.close();process.exit(gagal?1:0)})();
