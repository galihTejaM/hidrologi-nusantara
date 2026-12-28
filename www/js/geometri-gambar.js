// ===== Gambar garis bangunan (tanpa DOM): tampak atas dan potongan dari ukuran geometri-bangunan.js =====
// Tiap gambar = daftar unsur dalam meter, lalu ditulis sebagai SVG (layar dan PNG) atau DXF R12 (skala 1:1 dalam meter).
// Geseran teks, tanda ukuran, dan panah memakai satuan kertas agar terbaca di semua skala.
(function(){'use strict';
const ada=v=>typeof v==='number'&&isFinite(v),G0=()=>typeof window!=='undefined'?window.HidroGeometri:require('./geometri-bangunan.js');
// lapisan: warna di layar gelap, warna di kertas putih, nomor warna DXF, nama lapisan DXF
const LAP={teks:['#f2f2f2','#111827',7,'TEKS'],tubuh:['#ffe14d','#8a6d00',2,'TUBUH'],beton:['#35d6e6','#0b6f7c',4,'BETON'],inti:['#ff8fe9','#a3218a',6,'INTI'],pintu:['#ff8075','#b91c1c',1,'PINTU'],air:['#7cb8ff','#1d4ed8',5,'AIR'],tanah:['#9aa7b2','#4b5563',8,'TANAH'],ukur:['#6be986','#166534',3,'UKURAN']};
const WARNA=t=>k=>LAP[k][t==='putih'?1:0],DASAR=t=>t==='putih'?'#ffffff':'#0d1217';
const POLA={tubuh:'u',beton:'b',inti:'h',tanah:'t',air:'a'};

function lembar(id,judul){const E=[];return{id,judul,E,pegang:[],vx:1,
 garis:(p,l,o={})=>E.push({k:'g',p,l,...o}),isi:(p,l,o={})=>E.push({k:'g',p,l,isi:1,tutup:1,...o}),
 teks:(x,y,s,l='teks',o={})=>E.push({k:'t',x,y,s,l,...o}),panah:(x1,y1,x2,y2,l='air')=>E.push({k:'p',x1,y1,x2,y2,l}),
 datar:(x1,x2,y,s,o={})=>E.push({k:'d',x1,x2,y,s,l:'ukur',...o}),tegak:(y1,y2,x,s,o={})=>E.push({k:'v',y1,y2,x,s,l:'ukur',...o}),
 elev:(x,y,s,l='teks',o={})=>E.push({k:'e',x,y,s,l,...o})}}
const lebarKira=(kira,k)=>kira.includes(k)?' *':'';

// F = penulis angka (n, desimal) dan T = penerjemah, dari kartu
function buat(G,U,F,T){if(!U.siap)return[];const K=x=>T(x).toUpperCase(),m=v=>F(v,2),el=v=>(v<0?'−':'+')+F(Math.abs(v),2),bintang=k=>lebarKira(U.kira,k),j=G.jenis,HG=G0(),ur=HG.urugan(j),rd=HG.rendah(j),tb=ur?'tubuh':'beton',out=[],H=U.H,z=G.dasar,top=G.puncak;
 const namaT=ur?K('Tubuh bendungan'):K(HG.kel(j)==='beton'?'Tubuh bendungan':HG.KEL[HG.kel(j)]);
 // ---------- tampak atas ----------
 {const g=lembar('atas','Tampak atas'),S=U.S,N=40,s=[...Array(N+1)].map((_,i)=>S*i/N),q=(f,a=s)=>a.map(v=>U.titik(v,f(v)));
  const hu=v=>-U.hulu(v),hi=v=>U.hilir(v),tepi=U.bt/2,nU=-tepi-U.mh*Math.max(0,top-U.air),lebarAir=s.filter(v=>U.tanah(v)<U.air);
  const toeU=-U.hulu(S/2),toeD=U.hilir(S/2),grup=[];[U.P,U.D].forEach(o=>{if(!o)return;const t=grup.find(x=>x[0].sisi===o.sisi);t?t.push(o):grup.push([o])});
  const ujung=o=>o===U.P?(o.samping?Math.max(toeD,o.peluncur):o.peluncur):Math.max(toeD*.8,tepi+Math.max(U.ml,.3)*(o.e-z)),kolam=U.P?U.P.kolam:Math.max(6,H*.35);
  const L=U.L,f=U.B?U.B.f:0,ulur=Math.max(L*.3,H),lengan=Math.max(0,...[U.P,U.D].filter(o=>o&&o.samping).map(o=>o.w)),xK=Math.min(toeU,-tepi-lengan)-(G.cembung==='hilir'?0:f)-ulur*.8,xE=Math.max(toeD,...grup.flat().map(ujung))+kolam*(grup.length?1:0)+(G.cembung==='hilir'?f:0),xR=xE+Math.max(L*.32,H*.6);
  // waduk
  const kn=[U.P,U.D].find(o=>o&&o.samping&&o.sisi!=='kiri'),kr=[U.P,U.D].find(o=>o&&o.samping&&o.sisi==='kiri');
  if(lebarAir.length){let a=lebarAir[0],b=lebarAir[lebarAir.length-1];if(kn)b=Math.max(b,kn.s0);if(kr)a=Math.min(a,kr.s1);const w=[...Array(21)].map((_,i)=>a+(b-a)*i/20).map(v=>U.titik(v,nU)),y0=w[0][1],y1=w[20][1],r=L*.03;
   g.isi([[xK,y0+r*1.6],[xK*.55+w[0][0]*.45,y0+r*.5],...w,[xK*.55+w[20][0]*.45,y1-r*.5],[xK,y1-r*1.6]],'air');g.teks(xK+(toeU-xK)*.3,-L*.42,K('Waduk'),'air');g.panah(xK+ulur*.12,-L*.5,xK+ulur*.5,-L*.5)}
  // sungai di hilir
  const yS=-L/2,lS=Math.min(U.lembah*.5,L*.3),x0=U.titik(S/2,toeD)[0];g.isi([[x0,yS+lS/2],[(x0+xR)/2,yS+lS*.42],[xR,yS+lS/2],[xR,yS-lS/2],[(x0+xR)/2,yS-lS*.58],[x0,yS-lS/2]],'air');g.teks(xR,yS,K('Sungai hilir'),'air',{a:'end',dx:-6,dy:-10});g.panah(xR-ulur*.45,yS-lS*.12,xR-ulur*.15,yS-lS*.12);
  // tubuh: kaki, lereng, puncak
  g.isi([...q(hu),...q(hi).reverse()],tb,{isi:ur?0:1,alas:1});
  if(ur)for(let i=1;i<N;i++){const v=S*i/N,k=i%2?.45:1;[[tepi,U.hilir(v)],[-tepi,-U.hulu(v)]].forEach(([a,b])=>{if(Math.abs(b-a)>U.bt*.2)g.garis([U.titik(v,a),U.titik(v,a+(b-a)*k*.96)],'tanah',{w:.8})})}
  g.isi([...q(()=>-tepi),...q(()=>tepi).reverse()],'teks',{isi:0,alas:1});
  g.garis(q(()=>0,[-.03,...s.map(v=>v/S),1.03].map(v=>v*S)),'pintu',{w:1,putus:'12 4 3 4'});
  if(U.B&&ada(G.jariDasar)&&G.jariDasar>U.lembah/2){const c=G.cembung==='hilir'?-1:1,k=U.B.R-U.B.f,R=G.jariDasar,t=Math.asin(U.lembah/2/R),xc=c*k;g.garis([...Array(21)].map((_,i)=>{const p=-t+2*t*i/20;return[xc-c*R*Math.cos(p),-L/2-R*Math.sin(p)]}),'beton',{w:1.2,putus:'6 4'})}
  // spillway dan pintu: kerangka kaku di letaknya, satu kelompok tiap sisi
  grup.forEach(X=>{const a=Math.min(...X.map(o=>o.s0)),b=Math.max(...X.map(o=>o.s1)),c=(a+b)/2,p0=U.titik(c,0),p1=U.titik(c,1),dn=[p1[0]-p0[0],p1[1]-p0[1]],ds=[dn[1],-dn[0]],Q=(v,n)=>[p0[0]+dn[0]*n+ds[0]*(v-c),p0[1]+dn[1]*n+ds[1]*(v-c)],kt=(s0,s1,n0,n1)=>[Q(s0,n0),Q(s0,n1),Q(s1,n1),Q(s1,n0)],nE=Math.max(...X.map(ujung)),nK=nE+kolam,kiri=X[0].sisi==='kiri';
   // peluncur menyatu menjadi satu kolam olak lalu ke sungai
   const as=X.filter(o=>!o.samping),sm=X.filter(o=>o.samping);
   as.forEach(o=>g.isi(kt(o.s0,o.s1,-tepi,nE),'beton',{alas:1}));
   sm.forEach(o=>{const w=o.w,m=kiri?o.s1:o.s0,d=kiri?o.s1-2:o.s0+2,l=kiri?o.s0:o.s1,nA=-tepi-w-2;g.isi(kt(Math.min(d,l),Math.max(d,l),nA,nE),'beton',{alas:1});g.garis([Q(m,nA),Q(m,-tepi)],o===U.D?'pintu':'beton',{w:5});g.garis([Q(m,-tepi),Q(m,nE)],'beton',{w:2});
    if(o===U.D)for(let i=0;i<o.n;i++){const n0=nA+2+o.pilar+i*(o.b+o.pilar);g.isi(kt(m-U.bt*.12,m+U.bt*.12,n0,n0+o.b),'pintu',{isi:0,penuh:1})}
    [.25,.5,.75].forEach(k=>{const e=(kiri?1:-1)*L*.05,A=Q(m+e,nA+w*k),B=Q(m+e*.12,nA+w*k);g.panah(A[0],A[1],B[0],B[1],o===U.D?'pintu':'air')});const A=Q((d+l)/2,-tepi-w*.4),B=Q((d+l)/2,-tepi+w*.1);g.panah(...A,...B)});
   as.filter(o=>o===U.D).forEach(o=>{for(let i=0;i<o.n;i++){const v=o.s0+o.pilar+i*(o.b+o.pilar);g.isi(kt(v,v+o.b,-U.bt*.18,U.bt*.18),'pintu',{isi:0,penuh:1})}});
   as.forEach(o=>{const A=Q(o.s,tepi+(nE-tepi)*.35),B=Q(o.s,tepi+(nE-tepi)*.7);g.panah(...A,...B,o===U.D?'pintu':'air')});
   g.isi(kt(a,b,nE,nK),'beton',{alas:1});
   const lain=(G.arah==='lain'),pt=Q(c,nK),w=(b-a)*.8;let P=[];if(X[0].sisi==='tengah')P=[pt,[Math.max(pt[0]+w*.3,x0+w*.3),pt[1]]];else{const y=lain?(kiri?L*.12:-L*1.12):yS+(kiri?1:-1)*lS*.45,d=Math.min(Math.max(w,ulur*.3),xR-pt[0]-w*.55),p3=[pt[0]+Math.max(d,w*.4),y],h=Math.abs(p3[1]-pt[1])*.55,ar=Math.sign(y-pt[1])||1;P=[...Array(17)].map((_,i)=>{const t=i/16,u=1-t,B=[pt,[pt[0]+dn[0]*d*.7,pt[1]+dn[1]*d*.7],[p3[0],y-ar*h],p3];return[0,1].map(q=>u*u*u*B[0][q]+3*u*u*t*B[1][q]+3*u*t*t*B[2][q]+t*t*t*B[3][q])})}
   const ki=[],ka=[];P.forEach((p,i)=>{const A=P[Math.max(0,i-1)],B=P[Math.min(P.length-1,i+1)],d=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/d,ny=(B[0]-A[0])/d;ki.push([p[0]+nx*w/2,p[1]+ny*w/2]);ka.push([p[0]-nx*w/2,p[1]-ny*w/2])});g.isi([...ki,...ka.reverse()],'beton',{alas:1});
   if(P.length>4){const i=Math.floor(P.length*.45),k=Math.min(P.length-1,i+5);g.panah(...P[i],...P[k])}
   X.forEach(o=>{const luar=(kiri?-1:1),p=o.samping?Q(kiri?o.s0:o.s1,-tepi-o.w*.5):Q(o.s,nE*.55);g.teks(p[0],p[1],o===U.P?`${K('Spillway')} ${m(o.w)} m`:`${K('Pintu')} ${o.n} × ${m(o.b)} m`,o===U.P?'beton':'pintu',{dy:o.samping?luar*16:o===U.D?(X.length>1?-luar*14:0):luar*2})})});
  const a0=U.titik(0,0),a1=U.titik(S,0);g.teks(a0[0],a0[1],K('Sandaran kiri'),'teks',{dy:-12});g.teks(a1[0],a1[1],K('Sandaran kanan'),'teks',{dy:20});
  g.tegak(a1[1],a0[1],xK,U.B?`L ${m(L)}`:`${K('Panjang puncak')} ${m(L)}`+bintang('L'),{px:0});
  if(U.B){g.teks((xK+xR)/2,-L,`${K('Panjang puncak')} ${m(U.B.S)}`+bintang('lengkung'),'ukur',{dy:37});g.teks((xK+xR)/2,-L,`R ${m(U.B.R)}  f ${m(U.B.f)}  θ ${F(U.B.sudut,1)}°`,'ukur',{dy:52})}
  if(U.dariKoordinat){const r=Math.PI/180,A=[G.loK,G.laK].map(v=>v*r),B=[G.loR,G.laR].map(v=>v*r),az=Math.atan2(Math.sin(B[0]-A[0])*Math.cos(B[1]),Math.cos(A[1])*Math.sin(B[1])-Math.sin(A[1])*Math.cos(B[1])*Math.cos(B[0]-A[0])),h=Math.PI-az;g.E.push({k:'u',x:xR,y:0,h,l:'teks'})}
  g.bawah=U.B?8:4.6;g.box=[xK,Math.min(-L,G.arah==='lain'?-L*1.12:-L),xR,0];out.push(g)}
 // ---------- potongan melintang ----------
 {const g=lembar('melintang','Potongan melintang'),b=U.bt/2,xU=-b-U.mh*H,xD=b+U.ml*H,w=U.lb,xK=xU-Math.max(w*.28,H*.7),xR=xD+Math.max(w*.24,H*.7),fd=H*.16,xa=e=>-b-U.mh*(top-e);
  g.isi([[xK,z],[xR,z],[xR,z-fd],[xK,z-fd]],'tanah',{tepi:0});g.garis([[xK,z],[xR,z]],'tanah');
  if(U.air>z)g.isi([[xK,Math.min(U.air,top)],[xa(Math.min(U.air,top)),Math.min(U.air,top)],[xU,z],[xK,z]],'air');
  if(rd&&ada(G.mercu)&&G.mercu>z)g.isi([[xK,z+(G.mercu-z)*.75],[xa(z+(G.mercu-z)*.85),z+(G.mercu-z)*.85],[xU,z],[xK,z]],'tanah',{alas:1});
  let p=[[xU,z],[-b,top],[b,top],[xD,z]];if(j==='rcc'){const n=Math.min(24,Math.max(6,Math.round(H/1.2)));p=[[xU,z],[-b,top],[b,top]];for(let i=1;i<=n;i++){const y=top-H*i/n,x=b+U.ml*H*(i-1)/n,x1=b+U.ml*H*i/n;p.push([x,y]);if(i<=n)p.push([x1,y])}}
  if(j==='penopang'){const t=Math.max(.6,H*.06);g.isi(p,'beton',{alas:1,isi:0});g.isi([[xU,z],[-b,top],[-b+t,top],[xU+t*1.6,z]],'beton',{alas:1});for(let i=1;i<4;i++){const y=z+H*i/4;g.garis([[xa(y)+t,y],[b+U.ml*(top-y),y]],'beton',{w:1})}}else g.isi(p,tb,{alas:1});
  if(j==='zonal'){const a=Math.max(2,U.bt*.35)/2,c=a+H*.25;g.isi([[-c,z-fd*.7],[-c,z],[-a,top-H*.02],[a,top-H*.02],[c,z],[c,z-fd*.7]],'inti',{alas:1});g.teks(c*.6,z+H*.55,K('Inti'),'inti',{a:'start',dx:14})}
  if(j==='miring'){const t=Math.max(2,U.bt*.35),k=U.mh*.55;g.isi([[-b*.6-k*H-t*1.4,z-fd*.7],[-b*.6-k*H-t*1.4,z],[-b*.6,top-H*.02],[-b*.6+t,top-H*.02],[-b*.6-k*H+t*3,z],[-b*.6-k*H+t*3,z-fd*.7]],'inti',{alas:1});g.teks(-k*H*.45,z+H*.5,K('Inti'),'inti',{a:'start',dx:16})}
  if(j==='cfrd'){const t=Math.max(.3+.003*H,H*.018);g.isi([[xU,z],[-b,top],[-b+t,top],[xU+t*1.7,z]],'beton',{alas:1});g.teks(xa(z+H*.62),z+H*.62,K('Lapisan muka beton'),'beton',{a:'end',dx:-6,dy:-12})}
  if(rd){const h=ada(G.subTinggi)&&G.subTinggi>0?G.subTinggi:NaN,d=ada(G.subJarak)&&G.subJarak>0?G.subJarak:NaN;if(ada(h)&&ada(d)){g.isi([[xD+d-U.bt*.6-h*.2,z],[xD+d-U.bt*.6,z+h],[xD+d,z+h],[xD+d+h*.2,z]],'beton',{alas:1});g.teks(xD+d,z+h,K('Sub-dam'),'beton',{dy:-10})}}
  g.garis([[0,z-fd],[0,top+H*.08]],'pintu',{w:1,putus:'10 4 3 4'});
  g.datar(-b,b,top,`${K('Lebar atas')} ${m(U.bt)}`+bintang('bt'),{py:-24});{const bh=U.mh*H,bl=U.ml*H,ada2=bh>w*.12||bl>w*.12;// panjang bawah: jarak mendatar tepi puncak ke kaki, hulu dan hilir
   if(bh>w*.12)g.datar(xU,-b,z-fd,`${K('Hulu')} ${m(bh)}`+bintang('mh'),{py:24});if(bl>w*.12)g.datar(b,xD,z-fd,`${K('Hilir')} ${m(bl)}`+bintang(j==='busur'?'tb':'ml'),{py:24});g.datar(xU,xD,z-fd,`${K('Lebar bawah')} ${m(U.lb)}`,{py:ada2?46:26});if(ada2)g.bawah=6.4}
  g.tegak(z,top,xR,m(H),{px:-10,dari:xD});
  g.elev(xK,Math.min(U.air,top),`${K('M.A.')} ${el(U.air)}`+bintang('air'),'air',{dx:12});g.elev(b,top,`${K('El. puncak')} ${el(top)}`,tb,{dx:22});g.elev(xD,z,`${K('Dasar')} ${el(z)}`,'tanah',{dx:16,a:'start'});
  if(U.mh>.05)g.teks(xU+U.mh*H*.62,z+H*.3,`1 : ${F(U.mh,2)}`+bintang('mh'),tb);if(U.ml>.05&&j!=='busur')g.teks(xD-U.ml*H*.62,z+H*.3,`1 : ${F(U.ml,2)}`+bintang('ml'),tb);
  g.pegang=[{id:'puncak',x:b+(xR-b)*.7,y:top,a:'y'},{id:'dasar',x:xD+(xR-xD)*.55,y:z,a:'y'},{id:'air',x:(xK+xa(Math.min(U.air,top)))/2,y:U.air,a:'y'},...(j==='busur'?[]:[{id:'mh',x:xU,y:z,a:'x',nilai:x=>(-b-x)/H},{id:'ml',x:xD,y:z,a:'x',nilai:x=>(x-b)/H}]),{id:'bt',x:b,y:top,a:'x',nilai:x=>Math.max(.5,2*x)}];
  g.box=[xK,z-fd,xR,top];out.push(g)}
 // ---------- potongan sepanjang as, menghadap hilir ----------
 {const g=lembar('sepanjang','Potongan sepanjang as'),S=U.S,a=(S-U.lembah)/2,t=S*.07,fd=H*.14;
  g.isi([[-t,top+H*.05],[0,top],[a,z],[S-a,z],[S,top],[S+t,top+H*.05],[S+t,z-fd],[-t,z-fd]],'tanah',{tepi:0});g.garis([[-t,top+H*.05],[0,top],[a,z],[S-a,z],[S,top],[S+t,top+H*.05]],'tanah');
  const P=U.P,D=U.D,p=[[0,top]];if(P&&!P.samping){const h=top-P.e,mir=rd?h*.5:0;p.push([P.s0-mir,top],[P.s0,P.e],[P.s1,P.e],[P.s1+mir,top])}p.push([S,top],[S-a,z],[a,z]);g.isi(p,tb,{alas:1});
  if(P&&!P.samping){g.garis([[P.s0-(rd?(top-P.e)*.5:0),top],[P.s0,P.e],[P.s1,P.e],[P.s1+(rd?(top-P.e)*.5:0),top]],'beton',{w:3});g.datar(P.s0,P.s1,top,`${K(rd?'Peluap':'Spillway')} ${m(P.w)}`,{py:-24});g.elev(P.s0,P.e,`${K('Mercu')} ${el(P.e)}`,'beton',{dx:-14,a:'end'})}
  if(P&&P.samping){g.isi([[P.s0,P.e+(top-P.e)*.6],[P.s0,P.es],[P.s1,P.es],[P.s1,P.e+(top-P.e)*.6]],'beton',{alas:1});g.teks((P.s0+P.s1)/2,P.es,K('Saluran samping'),'beton',{dy:16,a:P.sisi==='kiri'?'start':'end'})}
  if(D){const q=(v,w)=>g.isi([[v,D.e],[v+w,D.e],[v+w,D.e+D.a],[v,D.e+D.a]],'pintu',{alas:1,isi:0,silang:1});if(!D.samping)for(let i=0;i<D.n;i++)q(D.s0+D.pilar+i*(D.b+D.pilar),D.b);else q(D.s0,D.s1-D.s0);g.teks(D.s,D.e,`${K('Pintu')} ${D.n} × (${m(D.b)} × ${m(D.a)})`,'pintu',{dy:18});g.teks(D.s,D.e,`${K('El. ambang')} ${el(D.e)}`,'pintu',{dy:33})}
  if(U.R&&(ada(U.R.B)||G.lebarKira>0)){const R=U.R,B=ada(R.B)?R.B:G.lebarKira,h=top-R.zb,d=R.z*h,b0=Math.max(B*.2,B-d);g.garis([[R.s-b0/2-d,top],[R.s-b0/2,R.zb],[R.s+b0/2,R.zb],[R.s+b0/2+d,top]],'pintu',{w:1.6,putus:'7 4'});g.teks(R.s,R.zb+h*.12,`${K('Rekahan')} ${m(B)}${ada(R.B)?'':' *'}`,'pintu');
   if(ada(R.lubang)){g.E.push({k:'c',x:R.s,y:R.lubang,r:5,l:'pintu'});g.teks(R.s,R.lubang,`${K('Awal rembesan')} ${el(R.lubang)}`+bintang('lubang'),'pintu',{dy:-12})}}
  g.datar(0,S,z-fd,`${K('Panjang puncak')} ${m(S)}`+bintang('L'),{py:26});g.elev(S*.03,top,`${K('El. puncak')} ${el(top)}`,tb,{dx:0});g.teks(S/2,z,`${K('Dasar')} ${el(z)}`,'tanah',{dy:15});
  g.teks(-t,top+H*.05,K('Kiri'),'teks',{a:'start',dy:-26});g.teks(S+t,top+H*.05,K('Kanan'),'teks',{a:'end',dy:-26});
  g.pegang=[{id:'puncak',x:S*.2,y:top,a:'y'},{id:'dasar',x:S/2,y:z,a:'y'}];if(P&&!P.samping)g.pegang.push({id:'mercu',x:P.s,y:P.e,a:'y'},{id:'lebar',x:P.s1,y:P.e,a:'x',nilai:x=>Math.max(.5,(x-P.s0)*(P.sisi==='tengah'?2:1)-(P.sisi==='tengah'?P.w:0))});if(D&&!D.samping)g.pegang.push({id:'ambang',x:D.s,y:D.e,a:'y'});
  g.vx=Math.min(5,Math.max(1,Math.round(S*.42/(H*1.2)*2)/2));g.box=[-t,z-fd,S+t,top+H*.05];out.push(g)}
 // ---------- potongan spillway ----------
 const gelombang=(h,e)=>[[-1.6*h,e-1.6*h],[-1*h,e-.35*h],[-.45*h,e-.06*h],[0,e],[.6*h,e-.12*h],[1.2*h,e-.45*h]];
 if(U.P&&!U.P.samping){const P=U.P,g=lembar('spillway',rd?'Potongan peluap':'Potongan memanjang spillway'),e=P.e,o=P.olak,xP=P.peluncur,xO=xP+P.kolam,h=Math.max(.6,Math.min(3,(top-e)*.5)),t=Math.max(.5,H*.025),xK=-Math.max(U.bt,P.peluncur*.35),xR=xO+P.kolam*.7,ma=e+(top-e)*.55;
  g.isi([[xK,e-2*h],[0,e-2*h],[xP,o-t],[xR,o-t],[xR,o-t-H*.18],[xK,o-t-H*.18]],ur?'tubuh':'tanah',{tepi:0});
  g.isi([[xK,ma],[-1.5*h,ma],[0,e+(ma-e)*.7],[1.4*h,e-.1*h+(ma-e)*.35],[xP,o+h*.5],[xP+P.kolam*.25,Math.max(o+h,z+H*.03)],[xR,Math.max(o+h,z+H*.03)],[xR,z],[xO,z],[xO-.4*t,o],[xP,o],...gelombang(h,e).slice(3).reverse(),...gelombang(h,e).slice(0,3).reverse(),[xK,e-1.6*h]],'air');
  g.isi([[xK,e-1.6*h],...gelombang(h,e),[xP,o],[xO-t,o],[xO-.4*t,z],[xO+t,z],[xO+t,o-t],[xP-t*.5,o-t],[1.2*h-t*.4,e-.45*h-t*1.5],[-1.6*h,e-1.6*h-t],[xK,e-1.6*h-t]],'beton',{alas:1});
  g.garis([[xO+t,z],[xR,z]],'tanah');g.elev(0,e,`${K('Mercu')} ${el(e)}`,'beton');g.elev(xK,ma,K('M.A. banjir'),'air',{dx:10});g.teks(xP*.55,o+(e-o)*.45,`${K('Peluncur')} 1 : ${F(P.m,2)}`+bintang('peluncur'),'beton',{a:'start',dx:14,dy:-14});g.teks((xP+xO)/2,o,`${K('Kolam olak')} ${el(o)}`+bintang('olak'),'beton',{dy:-34});g.teks(xR,z,K('Sungai hilir'),'air',{a:'end',dy:-20});
  g.datar(0,xP,o-t-H*.18,m(P.peluncur)+bintang('peluncur'),{py:22});g.datar(xP,xO,o-t-H*.18,m(P.kolam)+bintang('kolam'),{py:22});g.box=[xK,o-t-H*.18,xR,Math.max(top,ma)];g.pegang=[{id:'mercu',x:0,y:e,a:'y'},{id:'peluncur',x:xP,y:o,a:'x',nilai:x=>x},{id:'kolam',x:xO,y:o,a:'x',nilai:x=>x-xP},{id:'olak',x:(xP+xO)/2,y:o,a:'y'}];out.push(g)}
 if(U.P&&U.P.samping){const P=U.P,g=lembar('spillway','Potongan spillway samping'),e=P.e,d=P.es,D=e-d,h=Math.max(.6,D*.18),t=Math.max(.5,D*.14),x1=D*.62,x2=x1+P.ws,xK=-Math.max(P.ws*1.1,D*2),xR=x2+Math.max(P.ws*.7,D),ma=e+(top-e)*.5,wa=d+D*.45;
  g.isi([[xK,ma],[-h,ma],[.7*h,e+(ma-e)*.45],[x1*.7,wa+(e-wa)*.3],[x1+h,wa],[x2,wa],[x2,d],[x1,d],[1.2*h,e-.45*h],[.6*h,e-.12*h],[0,e],[-.45*h,e-.06*h],[-h,e-.35*h],[-1.6*h,e-1.6*h],[-1.6*h,d+D*.35],[xK,d+D*.2]],'air');
  g.isi([[xK,d+D*.2],[-1.6*h,d+D*.35],[-1.6*h,d-t],[x2+t,d-t],[x2+t,top],[xR,top+D*.12],[xR,d-t-D*.4],[xK,d-t-D*.4]],'tanah',{tepi:0});g.garis([[x2+t,top],[xR,top+D*.12]],'tanah');
  g.isi([[-1.6*h,d-t],...gelombang(h,e),[x1,d],[x2,d],[x2+t*.35,top],[x2+t,top],[x2+t,d-t]],'beton',{alas:1});
  g.elev(0,e,`${K('Mercu')} ${el(e)}`,'beton');g.elev(xK,ma,K('M.A. banjir'),'air',{dx:10});g.teks((xK-h)/2,d+D*.62,K('Waduk'),'air');g.teks((x1+x2)/2,wa,K('Saluran samping'),'air',{dy:-9});g.teks((x1+x2)/2,d,el(d)+bintang('salDasar'),'beton',{dy:-6});g.datar(x1,x2,d-t-D*.4,m(P.ws)+bintang('salLebar'),{py:22});
  g.box=[xK,d-t-D*.4,xR,top+D*.12];g.pegang=[{id:'mercu',x:0,y:e,a:'y'},{id:'salDasar',x:(x1+x2)/2,y:d,a:'y'},{id:'salLebar',x:x2,y:d,a:'x',nilai:x=>Math.max(1,x-x1)}];out.push(g)}
 // ---------- potongan pintu ----------
 if(U.D){const D=U.D,g=lembar('pintu','Potongan pintu'),a=D.a,e=D.e,b=Math.max(U.bt*.6,a),xK=-b-a*3,xR=b+a*4.5,t=Math.max(.4,a*.18),yb=e+a,ma=Math.max(U.air,e+a*.6),bt=e-t-a*.7,m1=Math.max(.15,U.ml>0?1/Math.max(U.ml,.4):.6),jt=Math.min(a*1.6,(xR-b*1.2)*m1);
  g.isi([[xK,Math.min(ma,top)],[0,Math.min(ma,top)],[0,e+a*.5],[b*1.2,e+a*.42],[xR,e-jt+a*.3],[xR,e-jt],[b*1.2,e],[xK,e]],'air');
  g.isi([[xK,e-t],[b*1.2,e-t],[xR,e-t-jt],[xR,bt-jt],[xK,bt]],ur?'tubuh':'beton',{tepi:0});g.isi([[xK,e],[b*1.2,e],[xR,e-jt],[xR,e-jt-t],[b*1.2,e-t],[xK,e-t]],'beton',{alas:1});
  if(top>yb){const w=D.radial?0:.12*a;if(D.radial)g.isi([[-b,yb+a*.1],[-b,top],[b*.2,top],[b*.2,yb+a*.1]],'beton',{alas:1});else{g.isi([[-b,yb],[-b,top],[-w,top],[-w,yb]],'beton',{alas:1});g.isi([[w,yb],[w,top],[b,top],[b,yb]],'beton',{alas:1})}}
  if(D.radial){const ye=D.engsel,xe=Math.max(a*1.15,Math.abs(ye-e)*.9),r=Math.hypot(xe,ye-e-a*.45),q=v=>{const s=(v-ye)/r;return xe-r*Math.sqrt(Math.max(0,1-s*s))},P=[...Array(13)].map((_,i)=>e+a*.45+a*i/12).filter(v=>Math.abs(v-ye)<=r).map(v=>[q(v),v]);g.garis(P,'pintu',{w:5});if(P.length)[P[1],P[P.length-2]].forEach(p=>g.garis([p,[xe,ye]],'pintu',{w:2}));g.E.push({k:'c',x:xe,y:ye,r:4,l:'pintu'});g.teks(xe,ye,`${K('Engsel')} ${el(ye)}`+bintang('engsel'),'pintu',{a:'start',dx:10,dy:-4})}
  else{g.isi([[-.09*a,e+a*.5],[.09*a,e+a*.5],[.09*a,e+a*1.5],[-.09*a,e+a*1.5]],'pintu',{isi:0,penuh:1});g.garis([[0,e+a*1.5],[0,Math.max(top,yb)+a*.6]],'pintu',{w:2});g.garis([[-a*.35,Math.max(top,yb)+a*.6],[a*.35,Math.max(top,yb)+a*.6]],'pintu',{w:3})}
  g.teks(b,yb,K(D.radial?'Pintu radial':'Pintu sorong'),'pintu',{a:'start',dx:12,dy:-24});g.teks(b,yb,`${D.n} × (${m(D.b)} × ${m(a)})`,'pintu',{a:'start',dx:12,dy:-8});g.elev(xK,Math.min(ma,top),`${K('M.A.')} ${el(U.air)}`+bintang('air'),'air',{dx:10});g.teks(xK,e-t,`${K('El. ambang')} ${el(e)}`,'beton',{a:'start',dx:10,dy:18});g.elev(b,top,`${K('El. puncak')} ${el(top)}`,tb,{dx:18});g.teks(xR,e-jt+a*.3,K(G.arah==='lain'?'Ke saluran lain':'Ke sungai'),'air',{a:'end',dy:-12});g.tegak(e,yb,-b,m(a),{px:-14});
  g.box=[xK,bt-jt,xR,Math.max(top,yb)+a*.6];g.pegang=[{id:'ambang',x:0,y:e,a:'y'},{id:'bukaan',x:0,y:e+a,a:'y',nilai:y=>Math.max(.1,y-e)}];out.push(g)}
 return out}

// ---------- SVG ----------
const aman=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function pola(tema,aw){const w=WARNA(tema),p=(id,n,m,x,r)=>`<pattern id="${aw+id}" width="${n}" height="${m}" patternUnits="userSpaceOnUse"${r?` patternTransform="rotate(${r})"`:''}>${x}</pattern>`,g=(k,o)=>`stroke="${w(k)}" stroke-opacity="${o}" fill="none"`;
 return `<defs>${p('h',7,7,`<path d="M0 0V7" ${g('inti',.9)} stroke-width="1.2"/>`,45)}${p('t',9,9,`<path d="M0 0V9" ${g('tanah',.7)}/>`,-45)}${p('u',12,12,`<path d="M0 12L12 0" ${g('tubuh',.55)} stroke-width=".8"/><circle cx="3.5" cy="3.5" r=".9" fill="${w('tubuh')}" fill-opacity=".6"/><circle cx="9.5" cy="9" r=".9" fill="${w('tubuh')}" fill-opacity=".6"/>`)}${p('b',12,12,`<path d="M2 5l1.8-3 1.8 3zM7.4 10.4l1.2-2.4 1.8 2.4z" ${g('beton',.8)} stroke-width=".7"/><circle cx="9" cy="3" r=".7" fill="${w('beton')}"/><circle cx="3" cy="9" r=".7" fill="${w('beton')}"/>`)}${p('a',26,13,`<path d="M1 3.5H14M16 10H25" ${g('air',.6)} stroke-width=".9"/>`)}</defs>`}
// letak skala gambar v pada kertas W px: k px per meter, lalu fungsi x dan y
function tata(v,W,o={}){const h=o.huruf||11,kiri=v.id==='atas'?h*3.4:h*1.6,kanan=h*1.6,atas=h*(v.id==='atas'?3:5),bawah=h*(v.bawah||4.4),[x0,y0,x1,y1]=v.box,vx=v.vx||1,k=Math.min((W-kiri-kanan)/(x1-x0),(o.tinggi?o.tinggi-atas-bawah:W*1.25)/((y1-y0)*vx)),geser=(W-kiri-kanan-k*(x1-x0))/2;
 return{W,H:Math.round(atas+bawah+k*vx*(y1-y0)),k,vx,X:x=>kiri+geser+(x-x0)*k,Y:y=>atas+(y1-y)*k*vx,balikX:p=>(p-kiri-geser)/k+x0,balikY:p=>y1-(p-atas)/(k*vx)}}
function isiSvg(v,t,o){const w=WARNA(o.tema),bg=DASAR(o.tema),h=o.huruf||11,n=x=>+x.toFixed(1),{X,Y}=t,s=[],teks=[],kotak=[];
 // teks yang bertumpuk digeser tegak sampai mendapat tempat
 const tulis=(x,y,isi,l,a='middle',r=0)=>{const L=[...isi].reduce((q,c)=>q+(c.charCodeAt(0)>0x2e80?1:.61),0)*h;if(r){const d=[x-h,y-L/2,x+2,y+L/2];kotak.push(d);teks.push([x,y,isi,l,a,r]);return}
  if(a==='middle')x=Math.min(Math.max(x,L/2+3),t.W-L/2-3);else if(a==='start')x=Math.min(Math.max(x,3),Math.max(3,t.W-L-3));else x=Math.max(Math.min(x,t.W-3),L+3);
  const x0=a==='middle'?x-L/2:a==='start'?x:x-L,bentur=q=>kotak.some(b=>x0<b[2]+3&&x0+L>b[0]-3&&q-h<b[3]&&q+2>b[1]);let yy=y;for(let i=1;i<14&&(bentur(yy)||yy<h+1||yy>t.H-3);i++)yy=y+(i%2?1:-1)*Math.ceil(i/2)*(h+2);kotak.push([x0,yy-h,x0+L,yy+2]);teks.push([x,yy,isi,l,a,0])};
 const gr=(p,l,e={})=>`<path d="${p.map((q,i)=>(i?'L':'M')+n(X(q[0]))+' '+n(Y(q[1]))).join('')}${e.tutup?'Z':''}" fill="${e.f||'none'}"${l?` stroke="${w(l)}" stroke-width="${n((e.w||1.8)*h/11)}" stroke-linejoin="round"`:''}${e.putus?` stroke-dasharray="${e.putus}"`:''}/>`;
 const px=(x1,y1,x2,y2,l,b=1)=>`<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${w(l)}" stroke-width="${b}" fill="none"/>`,mr=(x,y)=>px(x-4,y+4,x+4,y-4,'ukur',1.6);
 for(const e of v.E){if(e.k==='g'){if(e.alas)s.push(gr(e.p,null,{f:bg,tutup:1}));if(e.isi)s.push(gr(e.p,null,{f:`url(#${o.awal}${POLA[e.l]})`,tutup:1}));if(e.tepi!==0)s.push(gr(e.p,e.l,{...e,f:e.penuh?w(e.l):'none'}));if(e.silang){const [a,b,c,d]=e.p;s.push(gr([a,c],e.l,{w:1}),gr([b,d],e.l,{w:1}))}}
  else if(e.k==='p'){const a=Math.atan2(Y(e.y2)-Y(e.y1),X(e.x2)-X(e.x1)),q=h*.75;s.push(gr([[e.x1,e.y1],[e.x2,e.y2]],e.l,{w:1.8}),`<path d="M${q*.6} 0L${-q*.5} ${-q*.5}V${q*.5}z" transform="translate(${n(X(e.x2))} ${n(Y(e.y2))}) rotate(${n(a*180/Math.PI)})" fill="${w(e.l)}"/>`)}
  else if(e.k==='c')s.push(`<circle cx="${n(X(e.x))}" cy="${n(Y(e.y))}" r="${e.r}" fill="${bg}" stroke="${w(e.l)}" stroke-width="2"/>`);
  else if(e.k==='u'){const x=X(e.x)-h*1.4,y=h*2.6;s.push(`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(e.h*180/Math.PI)})"><path d="M0 ${-h*1.7}L${h*.6} ${h}L0 ${h*.45}L${-h*.6} ${h}Z" fill="none" stroke="${w('teks')}" stroke-width="1.4"/><text y="${-h*1.85}" text-anchor="middle" font-size="${h}" fill="${w('teks')}">U</text></g>`)}
  else if(e.k==='t')tulis(X(e.x)+(e.dx||0)*h/11,Y(e.y)+(e.dy||0)*h/11,e.s,e.l,e.a);
  else if(e.k==='d'){const y0=Y(e.y),y=y0+(e.py||0)*h/11,a=X(e.x1),b=X(e.x2);s.push(px(a,y0,a,y+Math.sign(y-y0)*5,'ukur'),px(b,y0,b,y+Math.sign(y-y0)*5,'ukur'),px(a-5,y,b+5,y,'ukur',1.2),mr(a,y),mr(b,y));tulis((a+b)/2,y-5,e.s,e.l)}
  else if(e.k==='v'){const x=X(e.x)+(e.px||0)*h/11,a=Y(e.y1),b=Y(e.y2);s.push(px(x-5,a,x+5,a,'ukur'),px(x-5,b,x+5,b,'ukur'),px(x,a+5,x,b-5,'ukur',1.2),mr(x,a),mr(x,b));if(ada(e.dari))s.push(`<path d="M${n(X(0))} ${n(b)}H${n(x)}" stroke="${w('ukur')}" stroke-width=".8" stroke-dasharray="4 4"/>`);tulis(x-5,(a+b)/2,e.s,e.l,'middle',-90)}
  else if(e.k==='e'){const x=X(e.x)+(e.dx||0)*h/11,y=Y(e.y)+(e.dy||0)*h/11,q=h*.45;s.push(`<path d="M${n(x)} ${n(y)}l${n(-q)} ${n(-q*1.5)}h${n(2*q)}z" fill="none" stroke="${w(e.l)}" stroke-width="1.4"/>`);tulis(e.a==='end'?x-q-3:x+q+3,y-3,e.s,e.l,e.a||'start')}}
 teks.forEach(([x,y,isi,l,a,r])=>s.push(`<text x="${n(x)}" y="${n(y)}" text-anchor="${a}" font-size="${h}" fill="${w(l)}"${r?` transform="rotate(${r} ${n(x)} ${n(y)})"`:''} paint-order="stroke" stroke="${bg}" stroke-width="${n(h*.36)}" stroke-linejoin="round">${aman(isi)}</text>`));return s.join('')}
const HURUF='font-family="ui-monospace,Menlo,Consolas,\'DejaVu Sans Mono\',monospace"';
// satu gambar untuk layar; o = {W, tinggi, huruf, tema, awal (awalan id pola), pegang}
function svg(v,o){const t=tata(v,o.W,o),q=o.pegang?v.pegang.map((p,i)=>`<g class="gbpg" data-gbp="${i}" tabindex="0" role="slider" aria-label="${aman(o.nama(p.id))}" aria-valuenow="${+(p.a==='y'?p.y:p.x).toFixed(2)}" style="cursor:${p.a==='y'?'ns':'ew'}-resize"><circle cx="${t.X(p.x).toFixed(1)}" cy="${t.Y(p.y).toFixed(1)}" r="22" fill="transparent"/><circle cx="${t.X(p.x).toFixed(1)}" cy="${t.Y(p.y).toFixed(1)}" r="7" fill="#ffffff" stroke="#2563eb" stroke-width="3"/></g>`).join(''):'';
 return{t,s:`<svg viewBox="0 0 ${t.W} ${t.H}" width="100%" ${o.kelas?`class="${o.kelas}"`:'role="group"'} aria-label="${aman(o.judul)}" ${HURUF} style="max-width:none">${pola(o.tema,o.awal)}<rect width="${t.W}" height="${t.H}" fill="${DASAR(o.tema)}"/>${isiSvg(v,t,o)}${q}</svg>`}}
// satu lembar berisi semua gambar, kertas putih, untuk PNG
function lembarSvg(V,o){const W=1240,h=18,g=36;let y=g+h*3.2;const w=WARNA('putih'),b=V.map((v,i)=>{const t=tata(v,W-2*g,{huruf:h,tinggi:780}),s=`<text x="${g+14}" y="${y+h}" font-size="${h*1.15}" fill="${w('teks')}">${i+1}. ${aman(o.T(v.judul).toUpperCase())}${v.vx>1?`  (${aman(o.T('tegak'))} ${o.F(v.vx,1)}×)`:''}</text><g transform="translate(${g} ${y+h*1.4})">${isiSvg(v,t,{huruf:h,tema:'putih',awal:'gbk'})}</g>`;y+=t.H+h*2.6;return s}).join(''),H=Math.round(y+h*4.2);
 return{W,H,s:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${HURUF}>${pola('putih','gbk')}<rect width="${W}" height="${H}" fill="#fff"/><rect x="${g/2}" y="${g/2}" width="${W-g}" height="${H-g}" fill="none" stroke="${w('teks')}" stroke-width="3"/><text x="${g+14}" y="${g+h*1.4}" font-size="${h*1.4}" fill="${w('teks')}">${aman(o.nama)}</text>${b}${o.ket.map((k,i)=>`<text x="${g+14}" y="${H-g-h*(o.ket.length-1-i)*1.5}" font-size="${h}" fill="${w('teks')}">${aman(k)}</text>`).join('')}</svg>`}}

// ---------- DXF R12 ----------
// garis arsir: potongan garis sejajar di dalam poligon (aturan genap-ganjil)
function arsir(p,sudut,jarak){const c=Math.cos(sudut),s=Math.sin(sudut),q=p.map(([x,y])=>[x*c+y*s,-x*s+y*c]),y0=Math.min(...q.map(v=>v[1])),y1=Math.max(...q.map(v=>v[1])),o=[];
 for(let y=(Math.floor(y0/jarak)+.5)*jarak;y<y1;y+=jarak){const X=[];q.forEach((a,i)=>{const b=q[(i+1)%q.length];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))});X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]>X[i])o.push([[X[i]*c-y*s,X[i]*s+y*c],[X[i+1]*c-y*s,X[i+1]*s+y*c]])}return o}
const SUDUT={tubuh:45,beton:60,inti:135,tanah:-45,air:0};
function dxf(V){const o=[],w=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(a[i],a[i+1])},N=v=>(+v.toFixed(4)).toString();
 // R12 hanya ASCII; huruf lain ditulis \U+XXXX
 const tx=s=>[...String(s).replace(/−/g,'-').replace(/×/g,'x')].map(c=>c==='°'?'%%d':c.charCodeAt(0)<127?c:'\\U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');
 w(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,6,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,Object.keys(LAP).length);Object.values(LAP).forEach(l=>w(0,'LAYER',2,l[3],70,0,62,l[2],6,'CONTINUOUS'));w(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');let gy=0;
 for(const v of V){const [x0,y0,x1,y1]=v.box,u=Math.max(x1-x0,(y1-y0))/75,X=x=>N(x-x0),Y=y=>N(y-y1+gy-u*8),K=l=>LAP[l][3];
  const ln=(a,b,l)=>w(0,'LINE',8,K(l),10,X(a[0]),20,Y(a[1]),11,X(b[0]),21,Y(b[1])),pl=(p,l,t)=>{w(0,'POLYLINE',8,K(l),66,1,70,t?1:0);p.forEach(q=>w(0,'VERTEX',8,K(l),10,X(q[0]),20,Y(q[1])));w(0,'SEQEND',8,K(l))};
  const t=(x,y,s,l,a='middle',r=0)=>w(0,'TEXT',8,K(l),10,X(x),20,Y(y),40,N(u),1,tx(s),50,r,72,{start:0,middle:1,end:2}[a],11,X(x),21,Y(y)),mr=(x,y)=>ln([x-u*.4,y-u*.4],[x+u*.4,y+u*.4],'ukur'),e1=u/11;
  w(0,'TEXT',8,'TEKS',10,0,20,N(gy-u*2),40,N(u*1.4),1,tx(v.judulT||v.judul));
  for(const e of v.E){if(e.k==='g'){if(e.isi)arsir(e.p,SUDUT[e.l]*Math.PI/180,u*(e.l==='air'?1.5:1.1)).forEach(([a,b])=>ln(a,b,e.l));if(e.tepi!==0)pl(e.p,e.l,e.tutup);if(e.silang){ln(e.p[0],e.p[2],e.l);ln(e.p[1],e.p[3],e.l)}}
   else if(e.k==='p'){const a=Math.atan2(e.y2-e.y1,e.x2-e.x1),q=b=>[e.x2-Math.cos(a+b)*u,e.y2-Math.sin(a+b)*u];ln([e.x1,e.y1],[e.x2,e.y2],e.l);ln([e.x2,e.y2],q(.45),e.l);ln([e.x2,e.y2],q(-.45),e.l)}
   else if(e.k==='c')w(0,'CIRCLE',8,K(e.l),10,X(e.x),20,Y(e.y),40,N(e.r*e1));
   else if(e.k==='u'){const d=[Math.sin(e.h),Math.cos(e.h)],c=[e.x-u*2,e.y+u*2];ln([c[0]-d[0]*u*2,c[1]-d[1]*u*2],[c[0]+d[0]*u*2,c[1]+d[1]*u*2],'teks');t(c[0]+d[0]*u*3,c[1]+d[1]*u*3,'U','teks')}
   else if(e.k==='t')t(e.x+(e.dx||0)*e1,e.y-(e.dy||0)*e1,e.s,e.l,e.a);
   else if(e.k==='d'){const y=e.y-(e.py||0)*e1;ln([e.x1,e.y],[e.x1,y],'ukur');ln([e.x2,e.y],[e.x2,y],'ukur');ln([e.x1,y],[e.x2,y],'ukur');mr(e.x1,y);mr(e.x2,y);t((e.x1+e.x2)/2,y+u*.4,e.s,'ukur')}
   else if(e.k==='v'){const x=e.x+(e.px||0)*e1;ln([x,e.y1],[x,e.y2],'ukur');mr(x,e.y1);mr(x,e.y2);t(x-u*.4,(e.y1+e.y2)/2,e.s,'ukur','middle',90)}
   else if(e.k==='e'){const x=e.x+(e.dx||0)*e1,y=e.y-(e.dy||0)*e1;pl([[x,y],[x-u*.4,y+u*.6],[x+u*.4,y+u*.6]],e.l,1);t(e.a==='end'?x-u*.8:x+u*.8,y+u*.2,e.s,e.l,e.a||'start')}}
  gy-=(y1-y0)+u*20}
 w(0,'ENDSEC',0,'EOF');return o.join('\n')+'\n'}
const API={LAP,buat,tata,svg,lembarSvg,arsir,dxf};
if(typeof window!=='undefined')window.HidroGambarBangunan=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
