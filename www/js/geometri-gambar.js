// ===== Gambar garis bangunan (tanpa DOM): tampak atas dan potongan dari ukuran geometri-bangunan.js =====
// Tiap gambar = daftar unsur dalam meter, lalu ditulis sebagai SVG (layar dan PNG) atau DXF R12 (skala 1:1 dalam meter).
// Geseran teks, tanda ukuran, dan panah memakai satuan kertas agar terbaca di semua skala.
(function(){'use strict';
const ada=v=>typeof v==='number'&&isFinite(v),G0=()=>typeof window!=='undefined'?window.HidroGeometri:require('./geometri-bangunan.js');
// lapisan: warna garis, nomor warna DXF, nama lapisan DXF, warna isi
const LAP={teks:['#111827',7,'TEKS','#c9ced6'],tubuh:['#7a5c00',2,'TUBUH','#e3c98f'],beton:['#0b6f7c',4,'BETON','#c3ccd6'],inti:['#8f2f1d',6,'INTI','#bf8059'],pintu:['#b91c1c',1,'PINTU','#dc4a3d'],air:['#1d4ed8',5,'AIR','#7cc0ee'],tanah:['#4b5563',8,'TANAH','#b79f78'],alat:['#3b4a5a',9,'PENGANGKAT','#ece3cc'],ukur:['#166534',3,'UKURAN','#166534']};
const w=k=>LAP[k][0],LATAR='#f4f8fc',LAHAN='#dfead0';
const POLA={tubuh:'u',beton:'b',inti:'h',tanah:'t'};
// tanda = letak tiap isian di gambar ini (meter), dipakai penunjuk bernomor di buku panduan (panduan-penunjuk.js)
function lembar(id,judul){const E=[];return{id,judul,E,pegang:[],tanda:{},vx:1,
 garis:(p,l,o={})=>E.push({k:'g',p,l,...o}),isi:(p,l,o={})=>E.push({k:'g',p,l,isi:1,tutup:1,...o}),
 teks:(x,y,s,l='teks',o={})=>E.push({k:'t',x,y,s,l,...o}),panah:(x1,y1,x2,y2,l='air')=>E.push({k:'p',x1,y1,x2,y2,l}),
 datar:(x1,x2,y,s,o={})=>E.push({k:'d',x1,x2,y,s,l:'ukur',...o}),tegak:(y1,y2,x,s,o={})=>E.push({k:'v',y1,y2,x,s,l:'ukur',...o}),
 elev:(x,y,s,l='teks',o={})=>E.push({k:'e',x,y,s,l,...o})}}
const lebarKira=(kira,k)=>kira.includes(k)?' *':'';

// F = penulis angka (n, desimal) dan T = penerjemah, dari kartu
function buat(G,U,F,T){if(!U.siap)return[];const K=x=>T(x),m=v=>F(v,2),el=v=>(v<0?'−':'+')+F(Math.abs(v),2),bintang=k=>lebarKira(U.kira,k),j=G.jenis,HG=G0(),ur=HG.urugan(j),rd=HG.rendah(j),tb=ur?'tubuh':'beton',out=[],H=U.H,z=G.dasar,top=G.puncak;
 const namaT=ur?K('Tubuh bendungan'):K(HG.kel(j)==='beton'?'Tubuh bendungan':HG.KEL[HG.kel(j)]);
 // ---------- tampak atas ----------
 {const g=lembar('atas','Tampak atas'),S=U.S,N=40,s=[...Array(N+1)].map((_,i)=>S*i/N),q=(f,a=s)=>a.map(v=>U.titik(v,f(v)));
  const hu=v=>-U.hulu(v),hi=v=>U.hilir(v),tepi=U.bt/2,nU=-tepi-U.mh*Math.max(0,top-U.air),lebarAir=s.filter(v=>U.tanah(v)<U.air);
  const toeU=-U.hulu(S/2),toeD=U.hilir(S/2),grup=[];[U.P,U.D].forEach(o=>{if(!o)return;const t=grup.find(x=>x[0].grup===o.grup);t?t.push(o):grup.push([o])});
  const ujung=o=>o===U.P?(o.samping?Math.max(toeD,o.peluncur):o.peluncur):Math.max(toeD*.8,tepi+Math.max(U.ml,.3)*(o.e-z)),kolam=U.P?U.P.kolam:Math.max(6,H*.35);
  const L=U.L,f=U.B?U.B.f:0,ulur=Math.max(L*.3,H),lengan=Math.max(0,...[U.P,U.D].filter(o=>o&&o.samping).map(o=>o.w)),xK=Math.min(toeU,-tepi-lengan)-(G.cembung==='hilir'?0:f)-ulur*.8,xE=Math.max(toeD,...grup.flat().map(ujung))+kolam*(grup.length?1:0)+(G.cembung==='hilir'?f:0),xR=xE+Math.max(L*.32,H*.6);
  // waduk; bangunan yang terpisah dari tubuh memperlebar gambar
  const luar=[U.P,U.D].filter(o=>o&&o.pisah),sKiri=Math.min(0,...luar.map(o=>o.s0-(G.arah==='lain'?L*.12:o.w*.3))),sKanan=Math.max(S,...luar.map(o=>o.s1+(G.arah==='lain'?L*.12:o.w*.3)));
  const kn=[U.P,U.D].find(o=>o&&o.samping&&o.sisi!=='kiri'),kr=[U.P,U.D].find(o=>o&&o.samping&&o.sisi==='kiri');
  if(lebarAir.length){let a=lebarAir[0],b=lebarAir[lebarAir.length-1];if(kn)b=Math.max(b,kn.s0);if(kr)a=Math.min(a,kr.s1);luar.forEach(o=>{a=Math.min(a,o.s0);b=Math.max(b,o.s1)});const w=[...Array(21)].map((_,i)=>a+(b-a)*i/20).map(v=>U.titik(v,nU)),y0=w[0][1],y1=w[20][1],r=L*.03;
   g.isi([[xK,y0+r*1.6],[xK*.55+w[0][0]*.45,y0+r*.5],...w,[xK*.55+w[20][0]*.45,y1-r*.5],[xK,y1-r*1.6]],'air');g.teks(xK+(toeU-xK)*.3,-L*.42,K('Waduk'),'air');g.panah(xK+ulur*.12,-L*.5,xK+ulur*.5,-L*.5)}
  // sungai di hilir
  const yS=-L/2,lS=Math.min(U.lembah*.5,L*.3),x0=U.titik(S/2,toeD)[0];g.isi([[x0,yS+lS/2],[(x0+xR)/2,yS+lS*.42],[xR,yS+lS/2],[xR,yS-lS/2],[(x0+xR)/2,yS-lS*.58],[x0,yS-lS/2]],'air');g.teks(xR,yS,K('Sungai hilir'),'air',{a:'end',dx:-6,dy:-10});g.panah(xR-ulur*.45,yS-lS*.12,xR-ulur*.15,yS-lS*.12);
  // tubuh: kaki, lereng, puncak
  g.isi([...q(hu),...q(hi).reverse()],tb,{isi:ur?0:1,warna:tb,alas:1});
  if(ur)for(let i=1;i<N;i++){const v=S*i/N,k=i%2?.45:1;[[tepi,U.hilir(v)],[-tepi,-U.hulu(v)]].forEach(([a,b])=>{if(Math.abs(b-a)>U.bt*.2)g.garis([U.titik(v,a),U.titik(v,a+(b-a)*k*.96)],'tubuh',{w:.8})})}
  g.isi([...q(()=>-tepi),...q(()=>tepi).reverse()],'teks',{isi:0,warna:'teks',alas:1});
  const a0y=v=>U.titik(v,0);g.garis(q(()=>0,[-.03,...s.map(v=>v/S),1.03].map(v=>v*S)),'pintu',{w:1,putus:'12 4 3 4'});
  if(U.B&&ada(G.jariDasar)&&G.jariDasar>U.lembah/2){const c=G.cembung==='hilir'?-1:1,k=U.B.R-U.B.f,R=G.jariDasar,t=Math.asin(U.lembah/2/R),xc=c*k;g.garis([...Array(21)].map((_,i)=>{const p=-t+2*t*i/20;return[xc-c*R*Math.cos(p),-L/2-R*Math.sin(p)]}),'beton',{w:1.2,putus:'6 4'});g.tanda.jariDasar=['p',xc-c*R*Math.cos(t*.45),-L/2-R*Math.sin(-t*.45)]}
  // spillway dan pintu: kerangka kaku di letaknya, satu kelompok tiap sisi
  grup.forEach(X=>{const a=Math.min(...X.map(o=>o.s0)),b=Math.max(...X.map(o=>o.s1)),c=(a+b)/2,p0=U.titik(c,0),p1=U.titik(c,1),sr=X[0].serong*Math.PI/180*(X[0].sisi==='kiri'?-1:1),da=[p1[0]-p0[0],p1[1]-p0[1]],dn=[da[0]*Math.cos(sr)-da[1]*Math.sin(sr),da[0]*Math.sin(sr)+da[1]*Math.cos(sr)],nM=X[0].pisah?Math.min(-tepi,nU):-tepi,ds=[dn[1],-dn[0]],Q=(v,n)=>[p0[0]+dn[0]*n+ds[0]*(v-c),p0[1]+dn[1]*n+ds[1]*(v-c)],kt=(s0,s1,n0,n1)=>[Q(s0,n0),Q(s0,n1),Q(s1,n1),Q(s1,n0)],nE=Math.max(...X.map(ujung)),nK=nE+kolam,kiri=X[0].sisi==='kiri';
   // peluncur menyatu menjadi satu kolam olak lalu ke sungai
   const as=X.filter(o=>!o.samping),sm=X.filter(o=>o.samping);
   as.forEach(o=>g.isi(kt(o.s0,o.s1,nM,nE),'beton',{alas:1}));
   const armK=(kiri?-1:1)*Math.tan((U.miring||0)*Math.PI/180),Qa=Q,ktA=(s0,s1,n0,n1)=>[[s0,n0],[s0,Math.max(n0,Math.min(n1,-tepi))],[s0,n1],[s1,n1],[s1,Math.max(n0,Math.min(n1,-tepi))],[s1,n0]].map(([v,n])=>QA(v,n)),QA=(v,n)=>Qa(v+(n<-tepi?armK*(-tepi-n):0),n);
   sm.forEach(o=>{const Q=QA,kt=ktA,w=o.w,m=kiri?o.s1:o.s0,d=kiri?o.s1-2:o.s0+2,l=kiri?o.s0:o.s1,nA=-tepi-w-2;g.isi(kt(Math.min(d,l),Math.max(d,l),nA,nE),'beton',{alas:1});g.garis([Q(m,nA),Q(m,-tepi)],o===U.D?'pintu':'beton',{w:5});g.garis([Q(m,-tepi),Q(m,nE)],'beton',{w:2});
    if(o===U.D)for(let i=0;i<o.n;i++){const n0=nA+2+o.pilar+i*(o.b+o.pilar);g.isi(kt(m-U.bt*.12,m+U.bt*.12,n0,n0+o.b),'pintu',{isi:0,penuh:1})}
    [.25,.5,.75].forEach(k=>{const e=(kiri?1:-1)*L*.05,A=Q(m+e,nA+w*k),B=Q(m+e*.12,nA+w*k);g.panah(A[0],A[1],B[0],B[1],o===U.D?'pintu':'air')});const A=Q((d+l)/2,-tepi-w*.4),B=Q((d+l)/2,-tepi+w*.1);g.panah(...A,...B)});
   as.filter(o=>o===U.D).forEach(o=>{for(let i=0;i<o.n;i++){const v=o.s0+o.pilar+i*(o.b+o.pilar);g.isi(kt(v,v+o.b,-tepi-o.tebal/2-.4,-tepi-o.tebal/2+.4),'pintu',{isi:0,penuh:1})}});
   // jembatan jalan puncak di atas spillway dan pintu, lalu atap rumah pengangkat
   if(!rd){g.isi(kt(a,b,-tepi,tepi),'teks',{isi:0,warna:'teks',alas:1});g.garis([Q(a,0),Q(b,0)],'teks',{w:.9,putus:'8 6'})}
   X.filter(o=>o===U.D&&o.rumah).forEach(o=>{const m=kiri?o.s1:o.s0,h=o.tebal/2,n0=-tepi-o.w,q=o.samping?QA:Q,K=o.samping?ktA:kt;(o.tiapPilar?[...Array(o.n+1)].map((_,i)=>i*(o.b+o.pilar)+o.pilar/2).map(v=>{const l=o.b*.2;return o.samping?[m-h*.75,m+h*.75,n0+Math.max(0,v-l),n0+Math.min(o.w,v+l)]:[o.s0+Math.max(0,v-l),o.s0+Math.min(o.w,v+l),-tepi-h*1.75,-tepi-h*.25]}):[o.samping?[m-h,m+h,n0,-tepi]:[o.s0,o.s1,-tepi-o.tebal,-tepi]]).forEach(k=>{g.isi(K(...k),'alat');g.garis(o.samping?[q(m,k[2]),q(m,k[3])]:[q(k[0],-tepi-h),q(k[1],-tepi-h)],'alat',{w:1})})});
   as.forEach(o=>{const A=Q(o.s,tepi+(nE-tepi)*.35),B=Q(o.s,tepi+(nE-tepi)*.7);g.panah(...A,...B,o===U.D?'pintu':'air')});
   g.isi(kt(a,b,nE,nK),'beton',{alas:1});
   const lain=(G.arah==='lain'),pt=Q(c,nK),w=(b-a)*.8;let P=[];if(X[0].sisi==='tengah')P=[pt,[Math.max(pt[0]+w*.3,x0+w*.3),pt[1]]];else{const y=lain?(kiri?Math.max(L*.12,-sKiri):-Math.max(L*1.12,L+sKanan-S)):yS+(kiri?1:-1)*lS*.45,d=Math.min(Math.max(w,ulur*.3),xR-pt[0]-w*.55),p3=[pt[0]+Math.max(d,w*.4),y],h=Math.abs(p3[1]-pt[1])*.55,ar=Math.sign(y-pt[1])||1;P=[...Array(17)].map((_,i)=>{const t=i/16,u=1-t,B=[pt,[pt[0]+dn[0]*d*.7,pt[1]+dn[1]*d*.7],[p3[0],y-ar*h],p3];return[0,1].map(q=>u*u*u*B[0][q]+3*u*u*t*B[1][q]+3*u*t*t*B[2][q]+t*t*t*B[3][q])})}
   const ki=[],ka=[];P.forEach((p,i)=>{const A=P[Math.max(0,i-1)],B=P[Math.min(P.length-1,i+1)],d=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/d,ny=(B[0]-A[0])/d;ki.push([p[0]+nx*w/2,p[1]+ny*w/2]);ka.push([p[0]-nx*w/2,p[1]-ny*w/2])});g.isi([...ki,...ka.reverse()],'beton',{alas:1});
   if(P.length>4){const i=Math.floor(P.length*.45),k=Math.min(P.length-1,i+5);g.panah(...P[i],...P[k])}
   X.forEach(o=>{const sp=o===U.P,Z=g.tanda,ujungS=U.titik(kiri?0:X[0].sisi==='tengah'?a:S,0),n0=nE*.45,n1=nE*.72;Z[sp?'pelimpah':'letakPintu']=['p',...(o.samping?QA(o.s,-tepi-o.w*.3):Q(o.s,sp?n0:-tepi-(sp?0:o.tebal/2)))];Z[sp?'sisiPelimpah':'sisiPintu']=['p',...ujungS];
    if(o.sisi!=='tengah')Z[sp?'jarakPelimpah':'jarakPintu']=['d',...ujungS,...(o.pisah?Q(kiri?b:a,0):U.titik(kiri?a:b,0))];if(o.pisah)Z[sp?'serongPelimpah':'serongPintu']=['p',...Q(c,nE*.85)];
    if(!sp)return;const m=kiri?o.s1:o.s0;
    if(o.samping){const x=v=>QA(v,-tepi-o.w*.62);const l=kiri?o.s0:o.s1,T=[QA(m,-tepi-o.w),QA(l,-tepi-o.w),Q(a,-tepi),Q(b,-tepi),Q(m,tepi*2.5),U.titik(kiri?0:S,0)];
     // petikan yang diperbesar di sekitar lengan samping, hanya untuk buku panduan
     g.dekat={T,tanda:{lebar:['d',...QA(m,-tepi-o.w),...QA(m,-tepi)],salLebar:['d',...x(o.s0),...x(o.s1)],salDasar:['p',...QA(o.s,-tepi-o.w*.88)],serongLengan:['p',...QA(l,-tepi-o.w*.8)]}}}else Z.lebar=['d',...Q(o.s0,n1),...Q(o.s1,n1)];
    const v=o.s0+(o.s1-o.s0)*.2;Z.peluncur=['d',...Q(v,0),...Q(v,o.peluncur)];Z.kolam=['d',...Q(v,nE),...Q(v,nK)];Z.arah=['p',...P[Math.floor(P.length*.7)]]});
   X.forEach(o=>{const luar=(kiri?-1:1),p=o.samping?QA(kiri?o.s0:o.s1,-tepi-o.w*.5):Q(o.s,nE*.55);g.teks(p[0],p[1],o===U.P?`${K('Spillway')} ${m(o.w)} m`:`${K('Pintu')} ${o.n} × ${m(o.b)} m`,o===U.P?'beton':'pintu',{dy:o.samping?luar*16:o===U.D?(X.length>1?-luar*14:0):luar*2})})});
  {const Z=g.tanda,A=U.titik(S/2,0),B=[(a0y(0)[0]+a0y(S)[0])/2,(a0y(0)[1]+a0y(S)[1])/2];Z.as=['p',...U.titik(S*.3,0)];Z.cembung=['p',...U.titik(S*.62,G.cembung==='hilir'?tepi:-tepi)];Z.nilaiLengkung=U.B&&G.ukur==='f'?['d',...B,...A]:['p',...U.titik(S*.72,0)];Z.panjang=['d',xK,a0y(0)[1],xK,a0y(S)[1]];Z.laK=Z.loK=['p',...a0y(0)];Z.laR=Z.loR=['p',...a0y(S)]}
  // pelataran di luar sandaran, di sisi pintu
  if(U.pelataran){const {sisi,p}=U.pelataran,kr=sisi==='kiri',X=grup.find(X=>X.includes(U.D)&&X[0].sisi===sisi)||[],v0=kr?Math.min(0,...X.map(o=>o.s0-2)):Math.max(S,...X.map(o=>o.s1+2)),v1=v0+(kr?-p:p),q=kr?0:S,A=U.titik(q,0),B=U.titik(q,1),T=(v,n)=>{const d=v-q,x=B[0]-A[0],y=B[1]-A[1];return[A[0]+x*n+y*d,A[1]+y*n-x*d]},n0=-tepi-Math.max(p*.5,...X.filter(o=>o.samping).map(o=>o.w+4)),n1=tepi+p*.6;g.isi([T(v0,n0),T(v0,n1),T(v1,n1),T(v1,n0)],'beton',{alas:1});const c=T((v0+v1)/2,n1);{const p=T((v0+v1)/2,(n0+n1)/2);if(g.dekat){g.dekat.tanda.pelataran=['p',...p];g.dekat.T.push(T(v1,n0),T(v1,n1))}else g.tanda.pelataran=['p',...p]}g.teks(...c,K('Pelataran')+' *','beton',{a:'start',dx:6})}
  const a0=U.titik(0,0),a1=U.titik(S,0);g.teks(a0[0],a0[1],K('Sandaran kiri'),'teks',{dy:-12,lepas:1});g.teks(a1[0],a1[1],K('Sandaran kanan'),'teks',{dy:20,lepas:1});
  luar.filter((o,i)=>luar.findIndex(q=>q.sisi===o.sisi)===i).forEach(o=>{const q=luar.filter(x=>x.sisi===o.sisi);if(o.sisi==='kiri')g.tegak(a0[1],-Math.max(...q.map(x=>x.s1)),xK,m(-Math.max(...q.map(x=>x.s1)))+bintang(o===U.P?'jarakPelimpah':'jarakPintu'));else{const e=Math.min(...q.map(x=>x.s0))-S;g.tegak(a1[1]-e,a1[1],xK,m(e)+bintang(o===U.P?'jarakPelimpah':'jarakPintu'))}});
  g.tegak(a1[1],a0[1],xK,U.B?`L ${m(L)}`:`${K('Panjang puncak')} ${m(L)}`+bintang('L'),{px:0});
  if(U.B){g.teks((xK+xR)/2,-L,`${K('Panjang puncak')} ${m(U.B.S)}`+bintang('lengkung'),'ukur',{dy:37,lepas:1});g.teks((xK+xR)/2,-L,`R ${m(U.B.R)}  f ${m(U.B.f)}  θ ${F(U.B.sudut,1)}°`,'ukur',{dy:52,lepas:1})}
  if(U.dariKoordinat){const r=Math.PI/180,A=[G.loK,G.laK].map(v=>v*r),B=[G.loR,G.laR].map(v=>v*r),az=Math.atan2(Math.sin(B[0]-A[0])*Math.cos(B[1]),Math.cos(A[1])*Math.sin(B[1])-Math.sin(A[1])*Math.cos(B[1])*Math.cos(B[0]-A[0])),h=Math.PI-az;g.E.push({k:'u',x:xR,y:0,h,l:'teks'})}
  if(g.dekat){const {T,tanda}=g.dekat,X=T.map(p=>p[0]),Y=T.map(p=>p[1]),k=(Math.max(...X)-Math.min(...X)+Math.max(...Y)-Math.min(...Y))*.09;g.dekat={id:'dekat',judul:'Tampak atas diperbesar',E:g.E,vx:1,tanda,box:[Math.min(...X)-k,Math.min(...Y)-k,Math.max(...X)+k,Math.max(...Y)+k]}}
  const pl=U.pelataran,lp=!pl?0:pl.p+Math.max(0,...[U.P,U.D].filter(o=>o&&o.sisi===pl.sisi).map(o=>pl.sisi==='kiri'?2-o.s0:o.s1+2-S)),pk=pl&&pl.sisi==='kiri';
  g.bawah=U.B?8:4.6;g.box=[xK,Math.min(-L-Math.max(sKanan-S,pk?0:lp),G.arah==='lain'?-L*1.12:-L),xR,Math.max(-sKiri,pk?lp:0)];out.push(g)}
 // ---------- potongan melintang ----------
 {const g=lembar('melintang','Potongan melintang'),b=U.bt/2,xU=-b-U.mh*H,xD=b+U.ml*H,w=U.lb,xK=xU-Math.max(w*.28,H*.7),xR=xD+Math.max(w*.24,H*.7,rd&&G.subTinggi>0&&G.subJarak>0?G.subJarak+G.subTinggi*.2+H*.7:0),fd=H*.16,xa=e=>-b-U.mh*(top-e);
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
  g.elev(xK,Math.min(U.air,top),`${K('M.A.')} ${el(U.air)}`+bintang('air'),'air',{dx:12});g.elev(b,top,`${K('El. puncak')} ${el(top)}`,tb,{dx:30});g.elev(xD,z,`${K('Dasar')} ${el(z)}`,'tanah',{dx:16,a:'start'});
  if(U.mh>.05)g.teks(xU+U.mh*H*.62,z+H*.3,`1 : ${F(U.mh,2)}`+bintang('mh'),tb);if(U.ml>.05&&j!=='busur')g.teks(xD-U.ml*H*.62,z+H*.3,`1 : ${F(U.ml,2)}`+bintang('ml'),tb);
  {const Z=g.tanda,q=H*.3;Z.puncak=['p',b*.6,top];Z.dasar=['p',xD+w*.07,z];g.kotak=[xU-w*.13,z-fd,ada(G.subJarak)?xR:xD+w*.14,top];Z.bt=['d',-b,top,b,top,-20];Z.pjHulu=['d',xU,z,-b,z,24];Z.pjHilir=['d',b,z,xD,z,24];Z.air=['p',(xU+xa(Math.min(U.air,top)))/2-w*.04,Math.min(U.air,top)];if(U.mh>.4)Z.mh=['s',xU+U.mh*H*.3,z+H*.3,U.mh,1,q];else Z.mh=['p',xa(z+H*.5),z+H*.5];if(j==='busur')Z.tb=['d',xU,z,xD,z,24];else if(U.ml>.4)Z.ml=['s',xD-U.ml*H*.3,z+H*.3,U.ml,-1,q];else Z.ml=['p',b+U.ml*H*.5,z+H*.5];
   if(ada(G.subTinggi)&&ada(G.subJarak)){const x=xD+G.subJarak+G.subTinggi*.2;Z.subTinggi=['d',x,z,x,z+G.subTinggi];Z.subJarak=['d',xD,z,xD+G.subJarak,z,20]}
   if(U.R){const R=U.R;Z.airRuntuh=['p',xa(Math.min(top,G.airRuntuh)),Math.min(top,G.airRuntuh)];Z.dasarRekahan=['p',0,R.zb];if(ada(R.lubang)){Z.lubang=['p',xa(R.lubang),R.lubang];g.E.push({k:'g',p:[[xa(R.lubang),R.lubang],[b+U.ml*(top-R.lubang),R.lubang-H*.06]],l:'pintu',w:2,putus:'7 4'})}if(ada(G.tinggiRekahan))Z.tinggiRekahan=['d',0,R.zb,0,R.zb+G.tinggiRekahan]}}
  g.pegang=[{id:'puncak',x:b+(xR-b)*.7,y:top,a:'y'},{id:'dasar',x:xD+(xR-xD)*.55,y:z,a:'y'},{id:'air',x:(xK+xa(Math.min(U.air,top)))/2,y:U.air,a:'y'},...(j==='busur'?[]:[{id:'mh',x:xU,y:z,a:'x',nilai:x=>(-b-x)/H},{id:'ml',x:xD,y:z,a:'x',nilai:x=>(x-b)/H}]),{id:'bt',x:b,y:top,a:'x',nilai:x=>Math.max(.5,2*x)}];
  g.box=[xK,z-fd,xR,top];out.push(g)}
 // ---------- potongan sepanjang as, menghadap hilir ----------
 {const g=lembar('sepanjang','Potongan sepanjang as'),S=U.S,a=(S-U.lembah)/2,t=S*.07,fd=H*.14;
  const P=U.P,D=U.D,luar=[P,D].filter(o=>o&&o.pisah).sort((x,y)=>x.s0-y.s0),x0=Math.min(0,...luar.map(o=>o.s0))-t,x1=Math.max(S,...luar.map(o=>o.s1))+t,mt=x=>top+H*.05*Math.min(1,Math.max(-x,x-S,0)/t),lekuk=k=>luar.filter(o=>k?o.s0<0:o.s0>=S).flatMap(o=>[[o.s0,mt(o.s0)],[o.s0,o.e],[o.s1,o.e],[o.s1,mt(o.s1)]]),muka=[[x0,mt(x0)],...lekuk(1),[0,top],[a,z],[S-a,z],[S,top],...lekuk(0),[x1,mt(x1)]];
  g.isi([...muka,[x1,z-fd],[x0,z-fd]],'tanah',{tepi:0});g.garis(muka,'tanah');
  luar.forEach(o=>{g.garis([[o.s0,mt(o.s0)],[o.s0,o.e],[o.s1,o.e],[o.s1,mt(o.s1)]],'beton',{w:3});if(o===P){g.datar(o.s0,o.s1,top,`${K('Spillway')} ${m(o.w)}`,{py:-24});g.elev(o.s0,o.e,`${K('Mercu')} ${el(o.e)}`,'beton',{dx:-14,a:'end'})}});const p=[[0,top]];if(P&&!P.samping&&!P.pisah){const h=top-P.e,mir=rd?h*.5:0;p.push([P.s0-mir,top],[P.s0,P.e],[P.s1,P.e],[P.s1+mir,top])}p.push([S,top],[S-a,z],[a,z]);g.isi(p,tb,{alas:1});
  if(P&&!P.samping&&!P.pisah){g.garis([[P.s0-(rd?(top-P.e)*.5:0),top],[P.s0,P.e],[P.s1,P.e],[P.s1+(rd?(top-P.e)*.5:0),top]],'beton',{w:3});g.datar(P.s0,P.s1,top,`${K(rd?'Peluap':'Spillway')} ${m(P.w)}`,{py:-24});g.elev(P.s0,P.e,`${K('Mercu')} ${el(P.e)}`,'beton',{dx:-14,a:'end'})}
  if(P&&P.samping){g.isi([[P.s0,P.e+(top-P.e)*.6],[P.s0,P.es],[P.s1,P.es],[P.s1,P.e+(top-P.e)*.6]],'beton',{alas:1});g.teks((P.s0+P.s1)/2,P.es,K('Saluran samping'),'beton',{dy:16,a:P.sisi==='kiri'?'start':'end'})}
  if(D){const q=(v,w)=>g.isi([[v,D.e],[v+w,D.e],[v+w,D.e+D.a],[v,D.e+D.a]],'pintu',{alas:1,isi:0,silang:1});if(!D.samping)for(let i=0;i<D.n;i++)q(D.s0+D.pilar+i*(D.b+D.pilar),D.b);else q(D.s0,D.s1-D.s0);g.teks(D.s,D.e,`${K('Pintu')} ${D.n} × (${m(D.b)} × ${m(D.a)})`,'pintu',{dy:18});g.teks(D.s,D.e,`${K('El. ambang')} ${el(D.e)}`,'pintu',{dy:33})}
  if(!rd){const tp=Math.max(.5,Math.min(1.1,H*.018)),X=[P,D].filter(Boolean),J=o=>g.isi([[o.s0,top-tp],[o.s1,top-tp],[o.s1,top],[o.s0,top]],'teks',{isi:0,warna:'teks'});X.forEach(J);if(X.length)g.garis([[0,top],[S,top]],'teks',{w:2.4});
   X.filter(o=>o===P).forEach(o=>{const n=Math.ceil((o.s1-o.s0)/18)-1,t=Math.max(.6,S*.003),f=o.samping?o.es:o.e;for(let i=1;i<=n;i++){const s=o.s0+(o.s1-o.s0)*i/(n+1);g.isi([[s-t/2,f],[s+t/2,f],[s+t/2,top-tp],[s-t/2,top-tp]],'beton',{w:1})}});
   if(D&&D.rumah){const d=D.samping?D.tebal/2:0,m=D.sisi==='kiri'?D.s1:D.s0,a=d?m-d:D.s0,b=d?m+d:D.s1,l=D.lantaiRumah,t=l+D.tinggiRumah;if(D.tiapPilar&&!d){for(let i=0;i<=D.n;i++){const c=D.s0+D.pilar/2+i*(D.b+D.pilar),q=D.b*.18;g.isi([[c-q,l],[c+q,l],[c+q,t-.6],[c,t+.4],[c-q,t-.6]],'alat',{alas:1})}}else{g.isi([[a,l],[b,l],[b,t],[a,t]],'alat',{alas:1});g.isi(d?[[a-.5,t],[b+.5,t],[(a+b)/2,t+D.tebal*.28]]:[[a-.5,t],[b+.5,t],[b+.5,t+D.tebal*.28],[a-.5,t+D.tebal*.28]],'alat')}}}
  if(U.R&&(ada(U.R.B)||G.lebarKira>0)){const R=U.R,B=ada(R.B)?R.B:G.lebarKira,h=top-R.zb,d=R.z*h,b0=Math.max(B*.2,B-d);g.garis([[R.s-b0/2-d,top],[R.s-b0/2,R.zb],[R.s+b0/2,R.zb],[R.s+b0/2+d,top]],'pintu',{w:1.6,putus:'7 4'});g.teks(R.s,R.zb+h*.12,`${K('Rekahan')} ${m(B)}${ada(R.B)?'':' *'}`,'pintu');
   if(ada(R.lubang)){g.E.push({k:'c',x:R.s,y:R.lubang,r:5,l:'pintu'});g.teks(R.s,R.lubang,`${K('Awal rembesan')} ${el(R.lubang)}`+bintang('lubang'),'pintu',{dy:-12})}}
  g.datar(0,S,z-fd,`${K('Panjang puncak')} ${m(S)}`+bintang('L'),{py:26});g.elev(S*.03,top,`${K('El. puncak')} ${el(top)}`,tb,{dx:0});g.teks(S/2,z,`${K('Dasar')} ${el(z)}`,'tanah',{dy:15});
  g.teks(x0,top+H*.05,K('Kiri'),'teks',{a:'start',dy:-26,lepas:1});g.teks(x1,top+H*.05,K('Kanan'),'teks',{a:'end',dy:-26,lepas:1});
  {const Z=g.tanda;Z.puncak=['p',S*.2,top];Z.dasar=['p',S*.42,z];Z.panjang=['d',0,top,S,top,-22];Z.lembah=['d',a,z,S-a,z,20];if(P){Z.mercu=['p',P.s0+(P.s1-P.s0)*.3,P.e];if(!P.samping)Z.lebar=['d',P.s0,P.e,P.s1,P.e,16]}
   if(U.R){const R=U.R,B=ada(R.B)?R.B:G.lebarKira>0?G.lebarKira:NaN;Z.sisiRekahan=['p',R.s,top];if(ada(G.airRuntuh))Z.airRuntuh=['p',R.s,Math.min(top,G.airRuntuh)];if(ada(B)){const h=top-R.zb,d=R.z*h,b0=Math.max(B*.2,B-d),y=R.zb+h*.5;Z.lebarRekahan=['d',R.s-b0/2-d*.5,y,R.s+b0/2+d*.5,y];Z.tebing=['p',R.s+b0/2+d*.7,R.zb+h*.7];Z.tinggiRekahan=['d',R.s-b0*.3,R.zb,R.s-b0*.3,R.zb+(ada(G.tinggiRekahan)?G.tinggiRekahan:h)];Z.dasarRekahan=['p',R.s+b0*.3,R.zb]}}}
  // tampak depan pintu: petikan dari gambar ini, hanya untuk buku panduan
  if(D&&!D.samping){const w=D.s1-D.s0,y1=D.rumah?D.lantaiRumah+D.tinggiRumah+D.tebal*.3:top,v=D.s0+D.pilar+(D.n-1)*(D.b+D.pilar);g.depan={...g,id:'depan',judul:'Tampak depan pintu',vx:1,box:[D.s0-w*.3,D.e-D.a*.8,D.s1+w*.3,Math.max(top,y1)],tanda:{jumlahPintu:['p',D.s0+D.pilar+D.b*.5,D.e+D.a*.5],lebarPintu:['d',v,D.e,v+D.b,D.e,-10],bukaan:['d',D.s1+w*.06,D.e,D.s1+w*.06,D.e+D.a],ambang:['p',D.s0+D.pilar*.5+(D.n>1?D.b*.3:0),D.e],puncak:['p',D.s0-w*.15,top],...(D.rumah?{rumahPintu:['p',D.tiapPilar?D.s0+D.pilar/2:D.s0+w*.2,D.lantaiRumah+D.tinggiRumah*.6]}:{})}}}
  g.pegang=[{id:'puncak',x:S*.2,y:top,a:'y'},{id:'dasar',x:S/2,y:z,a:'y'}];if(P&&!P.samping)g.pegang.push({id:'mercu',x:P.s,y:P.e,a:'y'});if(P&&!P.samping&&!P.pisah)g.pegang.push({id:'lebar',x:P.s1,y:P.e,a:'x',nilai:x=>Math.max(.5,(x-P.s0)*(P.sisi==='tengah'?2:1)-(P.sisi==='tengah'?P.w:0))});if(D&&!D.samping)g.pegang.push({id:'ambang',x:D.s,y:D.e,a:'y'});
  g.vx=Math.min(5,Math.max(1,Math.round((x1-x0-2*t)*.42/(H*1.2)*2)/2));g.box=[x0,z-fd,x1,top+H*.05];out.push(g)}
 // ---------- potongan spillway ----------
 const gelombang=(h,e)=>[[-1.6*h,e-1.6*h],[-1*h,e-.35*h],[-.45*h,e-.06*h],[0,e],[.6*h,e-.12*h],[1.2*h,e-.45*h]];
 if(U.P&&!U.P.samping){const P=U.P,g=lembar('spillway',rd?'Potongan peluap':'Potongan memanjang spillway'),e=P.e,o=P.olak,xP=P.peluncur,xO=xP+P.kolam,h=Math.max(.6,Math.min(3,(top-e)*.5)),t=Math.max(.5,H*.025),xK=-Math.max(U.bt,P.peluncur*.35),xR=xO+P.kolam*.7,ma=e+(top-e)*.55;
  g.isi([[xK,e-2*h],[0,e-2*h],[xP,o-t],[xR,o-t],[xR,o-t-H*.18],[xK,o-t-H*.18]],ur?'tubuh':'tanah',{tepi:0});
  g.isi([[xK,ma],[-1.5*h,ma],[0,e+(ma-e)*.7],[1.4*h,e-.1*h+(ma-e)*.35],[xP,o+h*.5],[xP+P.kolam*.25,Math.max(o+h,z+H*.03)],[xR,Math.max(o+h,z+H*.03)],[xR,z],[xO,z],[xO-.4*t,o],[xP,o],...gelombang(h,e).slice(3).reverse(),...gelombang(h,e).slice(0,3).reverse(),[xK,e-1.6*h]],'air');
  g.isi([[xK,e-1.6*h],...gelombang(h,e),[xP,o],[xO-t,o],[xO-.4*t,z],[xO+t,z],[xO+t,o-t],[xP-t*.5,o-t],[1.2*h-t*.4,e-.45*h-t*1.5],[-1.6*h,e-1.6*h-t],[xK,e-1.6*h-t]],'beton',{alas:1});
  g.garis([[xO+t,z],[xR,z]],'tanah');g.elev(0,e,`${K('Mercu')} ${el(e)}`,'beton');g.elev(xK,ma,K('M.A. banjir'),'air',{dx:10});g.teks(xP*.55,o+(e-o)*.45,`${K('Peluncur')} 1 : ${F(P.m,2)}`+bintang('peluncur'),'beton',{a:'start',dx:14,dy:-14});g.teks((xP+xO)/2,o,`${K('Kolam olak')} ${el(o)}`+bintang('olak'),'beton',{dy:-34});g.teks(xR,z,K('Sungai hilir'),'air',{a:'end',dy:-20});
  g.datar(0,xP,o-t-H*.18,m(P.peluncur)+bintang('peluncur'),{py:22});g.datar(xP,xO,o-t-H*.18,m(P.kolam)+bintang('kolam'),{py:22});g.tanda={mercu:['p',0,e],peluncur:['d',0,o-t-H*.18,xP,o-t-H*.18,16],kolam:['d',xP,o-t-H*.18,xO,o-t-H*.18,16],olak:['p',(xP+xO)/2,o]};g.box=[xK,o-t-H*.18,xR,Math.max(top,ma)];g.pegang=[{id:'mercu',x:0,y:e,a:'y'},{id:'peluncur',x:xP,y:o,a:'x',nilai:x=>x},{id:'kolam',x:xO,y:o,a:'x',nilai:x=>x-xP},{id:'olak',x:(xP+xO)/2,y:o,a:'y'}];out.push(g)}
 if(U.P&&U.P.samping){const P=U.P,g=lembar('spillway','Potongan spillway samping'),e=P.e,d=P.es,D=e-d,h=Math.max(.6,D*.18),t=Math.max(.5,D*.14),x1=D*.62,x2=x1+P.ws,xK=-Math.max(P.ws*1.1,D*2),xR=x2+Math.max(P.ws*.7,D),ma=e+(top-e)*.5,wa=d+D*.45;
  g.isi([[xK,ma],[-h,ma],[.7*h,e+(ma-e)*.45],[x1*.7,wa+(e-wa)*.3],[x1+h,wa],[x2,wa],[x2,d],[x1,d],[1.2*h,e-.45*h],[.6*h,e-.12*h],[0,e],[-.45*h,e-.06*h],[-h,e-.35*h],[-1.6*h,e-1.6*h],[-1.6*h,d+D*.35],[xK,d+D*.2]],'air');
  g.isi([[xK,d+D*.2],[-1.6*h,d+D*.35],[-1.6*h,d-t],[x2+t,d-t],[x2+t,top],[xR,top+D*.12],[xR,d-t-D*.4],[xK,d-t-D*.4]],'tanah',{tepi:0});g.garis([[x2+t,top],[xR,top+D*.12]],'tanah');
  g.isi([[-1.6*h,d-t],...gelombang(h,e),[x1,d],[x2,d],[x2+t*.35,top],[x2+t,top],[x2+t,d-t]],'beton',{alas:1});
  g.elev(0,e,`${K('Mercu')} ${el(e)}`,'beton');g.elev(xK,ma,K('M.A. banjir'),'air',{dx:10});g.teks((xK-h)/2,d+D*.62,K('Waduk'),'air');g.teks((x1+x2)/2,wa,K('Saluran samping'),'air',{dy:-9});g.teks((x1+x2)/2,d,el(d)+bintang('salDasar'),'beton',{dy:-6});g.datar(x1,x2,d-t-D*.4,m(P.ws)+bintang('salLebar'),{py:22});
  g.tanda={mercu:['p',0,e],salLebar:['d',x1,d,x2,d,-8],salDasar:['p',x1+(x2-x1)*.2,d]};g.box=[xK,d-t-D*.4,xR,top+D*.12];g.pegang=[{id:'mercu',x:0,y:e,a:'y'},{id:'salDasar',x:(x1+x2)/2,y:d,a:'y'},{id:'salLebar',x:x2,y:d,a:'x',nilai:x=>Math.max(1,x-x1)}];out.push(g)}
 // ---------- potongan peluncur: dari mercu atau saluran samping, kolam olak, sampai sungai. Tebal lantai, tinggi dinding, dan muka air = taksiran gambar (*) ----------
 if(U.P&&(!rd||U.P.pisah)){const P=U.P,g=lembar('peluncur','Potongan peluncur dan kolam olak'),sp=P.samping,b=U.bt/2,e=sp?P.es:P.e,o=P.olak,x0=sp?b:0,xP=Math.max(P.peluncur,x0+1),xO=xP+P.kolam,J=Math.max(.5,e-o),t=Math.max(.5,H*.025),h=Math.max(.6,Math.min(3,(top-P.e)*.5)),xK=sp?-b-Math.min(P.w,xP*.28):-Math.max(b*1.6,xP*.18),xR=xO+Math.max(P.kolam*.9,xP*.16),ys=z+H*.035,bw=o-t-H*.16;
  const pun=sp?[[xK,e],[x0,e]]:gelombang(h,e),lt=[...pun,[xP,o]],dw=Math.max(1.5,Math.min((sp?P.e-P.es:top-P.e)+1,H*.12)),da=dw*.45,at=(n,k)=>n.map(([x,y])=>[x,y+k]),kaki=sp?[[xK,e],[x0,e],[xP,o]]:[[1.2*h,e-.45*h],[xP,o]];
  g.isi([...(sp?[[xK,e-t],[x0,e-t]]:[[xK,e-1.6*h-t],[-1.6*h,e-1.6*h-t],[1.2*h-t*.4,e-.45*h-t*1.5]]),[xP-t*.5,o-t],[xO+t,o-t],[xO+t,z],[xR,z],[xR,bw],[xK,bw]],ur&&!sp&&!P.pisah?'tubuh':'tanah',{tepi:0});
  // dinding di sisi peluncur dan kolam, terlihat di belakang garis potong
  g.isi([...at(kaki,dw),[xO,Math.max(o+dw,ys+1)],[xO,o],...kaki.slice().reverse()],'beton',{isi:0,warna:'teks',w:1});
  g.isi([...(sp?at(kaki,da):[[xK,e+(top-e)*.55],[-1.5*h,e+(top-e)*.55],[0,e+(top-e)*.38],[1.4*h,e-.1*h+da*.6]]),...(sp?[]:[[xP*.35,e-J*.35+da*.7]]),...(sp?[]:[[xP,o+da*.6]]),[xP+P.kolam*.3,ys],[xR,ys],[xR,z],[xO,z],[xO-.4*t,o],[xP,o],...(sp?[[x0,e],[xK,e]]:[...pun.slice().reverse(),[xK,e-1.6*h]])],'air');
  g.isi([...(sp?[]:[[xK,e-1.6*h]]),...lt,[xO-t,o],[xO-.4*t,z],[xO+t,z],[xO+t,o-t],[xP-t*.5,o-t],...(sp?[[x0,e-t],[xK,e-t]]:[[1.2*h-t*.4,e-.45*h-t*1.5],[-1.6*h,e-1.6*h-t],[xK,e-1.6*h-t]])],'beton',{alas:1});
  g.garis([[xO+t,z],[xR,z]],'tanah');if(sp){[-b,b].forEach(x=>g.garis([[x,top-.9],[x,e+dw]],'teks',{w:.8,putus:'5 4'}));g.isi([[-b,top-.9],[b,top-.9],[b,top],[-b,top]],'teks',{alas:1});g.teks(0,top,K('Jalan puncak'),'teks',{dy:-8});g.teks((xK-b)/2,e+da,K('Saluran samping'),'air',{dy:-10});g.elev(xK+(x0-xK)*.1,e,el(e)+bintang('salDasar'),'beton')}else g.elev(0,e,`${K('Mercu')} ${el(e)}`,'beton');
  const xt=x0+(xP-x0)*.5;g.teks(xt,(e+o)/2+dw,`${K('Peluncur')} 1 : ${F((xP-x0)/J,2)}`+bintang('peluncur'),'beton',{a:'start',dx:14,dy:-14});g.teks(x0+(xP-x0)*.78,e-J*.78+dw,K('Dinding samping')+' *','teks',{a:'start',dx:14,dy:-10});g.teks((xP+xO)/2,o-t,`${K('Kolam olak')} ${el(o)}`+bintang('olak'),'beton',{dy:18});g.teks(xO,z,K('Ambang ujung')+' *','beton',{a:'start',dx:12,dy:20});g.teks(xR,ys,`${K('Sungai hilir')} ${el(z)}`,'air',{a:'end',dy:-12});
  g.datar(0,xP,bw,m(xP)+bintang('peluncur'),{py:22});g.datar(xP,xO,bw,m(P.kolam)+bintang('kolam'),{py:22});g.tegak(o,e,xK,m(J)+(U.kira.includes('olak')||sp&&U.kira.includes('salDasar')?' *':''),{px:-16});
  g.tanda={peluncur:['d',0,bw,xP,bw,16],kolam:['d',xP,bw,xO,bw,16],olak:['p',(xP+xO)/2,o],...(sp?{salDasar:['p',xK+(x0-xK)*.5,e]}:{mercu:['p',0,e]})};g.box=[xK-(xR-xK)*.06,bw,xR,Math.max(top,e+dw)];
  g.pegang=[sp?{id:'salDasar',x:(xK+x0)/2,y:e,a:'y'}:{id:'mercu',x:0,y:e,a:'y'},{id:'peluncur',x:xP,y:o,a:'x',nilai:x=>x},{id:'kolam',x:xO,y:o,a:'x',nilai:x=>x-xP},{id:'olak',x:(xP+xO)/2,y:o,a:'y'}];out.push(g)}
 // ---------- potongan pintu ----------
 // mendatar 0 = garis daun; rumah pengangkat di atasnya, jalan puncak di hilirnya. Tebal pilar, tromol, dan rumah = taksiran (*)
 if(U.D){const D=U.D,g=lembar('pintu','Potongan pintu'),a=D.a,e=D.e,h=D.tebal/2,x1=h+(D.samping?Math.max(a,D.tebal*.4):U.bt),x2=Math.max(x1,D.radial?D.poros[0]+a*.3:0),xK=-h-Math.max(a*2.2,D.tebal),xR=x2+Math.max(a*3,D.tebal*1.6),t=Math.max(.4,a*.18),yb=e+a,ma=Math.min(U.air,top),lt=D.lantaiRumah,ta=lt+D.tinggiRumah,bub=ta+D.tebal*.28,m1=Math.max(.15,U.ml>0?1/Math.max(U.ml,.4):.6),jt=Math.min(a*1.6,(xR-x2)*m1),bt=e-U.turun-t-a*.7,w=D.buka,tl=.45,td=Math.max(.3,a*.07),rt=Math.max(.35,D.tebal*.1),as=lt+rt*1.7,ut=D.kait[0]+td/2+rt,tu=U.turun,naik=[...Array(7)].map((_,i)=>[-h+h*.85*(1-Math.cos(i*Math.PI/12)),e-tu+tu*Math.sin(i*Math.PI/12)]);
  if(ma>e)g.isi([[xK,ma],...(D.dinding&&D.radial?[[D.uDinding-.75,ma],[D.uDinding-.75,yb]]:[[D.radial?D.daun.reduce((q,p)=>p[1]<=ma?p[0]:q,0):0,ma]]),...(D.radial?D.daun.filter(p=>p[1]<=Math.min(ma,yb)).reverse():[]),[D.daun[0][0],Math.min(ma,e+w)],[x2,Math.min(ma,e+w*.8)],[xR,e-jt+w*.6],[xR,e-jt],[x2,e],...naik.slice().reverse(),[xK,e-tu]],'air');
  g.isi([[xK,e-tu-t],[x2,e-tu-t],[xR,e-tu-t-jt],[xR,bt-jt],[xK,bt]],ur?'tubuh':'beton',{tepi:0});g.isi([[xK,e-tu],...naik,[x2,e],[xR,e-jt],[xR,e-jt-tu-t],[x2,e-tu-t],[xK,e-tu-t]],'beton',{alas:1});
  // pilar di belakang garis potong
  const ph=Math.min(top-1.1,D.radial?D.engsel+a*.25:top-1.1),xp=D.radial?Math.max(h,D.poros[0]+a*.18):h;g.garis([[-h,e],[-h,lt-tl]],'beton',{w:1.6,putus:'9 4'});g.garis(xp>h?[[h,lt-tl],[h,ph],[xp,ph],[xp,e]]:[[h,lt-tl],[h,e]],'beton',{w:1.6,putus:'9 4'});
  if(D.dinding){const [p,q]=D.radial?[D.uDinding-.75,D.uDinding-.15]:[td*2,td*2+.6];g.isi([[p,yb],[q,yb],[q,lt-tl],[p,lt-tl]],'beton',{alas:1});g.teks(q,(yb+lt)/2,K('Dinding penahan')+' *','beton',{a:'start',dx:10})}
  // jalan puncak
  if(!D.samping){g.isi([[h,top-.7],[x1,top-.7],[x1,top],[h,top]],'teks',{alas:1});[h+U.bt*.1,h+U.bt*.5,h+U.bt*.9].forEach(x=>g.isi([[x-.25,top-1.4],[x+.25,top-1.4],[x+.25,top-.7],[x-.25,top-.7]],'beton',{w:1}));[h+.1,x1-.1].forEach(x=>g.garis([[x,top],[x,top+1]],'teks',{w:2}));g.teks(h+U.bt/2,top,K('Jalan puncak'),'teks',{dy:-12})}
  // daun
  if(D.radial){const [xe,ye]=D.poros,P=D.daun;g.isi([...P,...P.slice().reverse().map(([x,y])=>{const d=Math.hypot(xe-x,ye-y);return[x+(xe-x)/d*td,y+(ye-y)/d*td]})],'pintu',{isi:0,penuh:1,w:1});[2,7].forEach(i=>g.garis([P[i],[xe,ye]],'pintu',{w:2.4}));g.garis([P[0],[xe,ye]],'pintu',{w:.8,putus:'5 4'});g.E.push({k:'c',x:xe,y:ye,r:4,l:'pintu'});g.teks(xe,ye,`${K('Engsel')} ${el(ye)}`+bintang('engsel'),'pintu',{a:'start',dx:10,dy:-4});g.teks((P[7][0]+xe)/2,(P[7][1]+ye)/2,K('Lengan pintu'),'pintu',{a:'start',dx:14,dy:-12});g.teks((P[0][0]+xe)/2,(P[0][1]+ye)/2,`R ${m(D.jari)}${ada(G.jariPintu)&&G.jariPintu===D.jari?'':' *'}`,'pintu',{a:'start',dx:6,dy:12})}
  else{const [p,q]=D.daun;[-td*.9,td*1.9].forEach(x=>g.garis([[x,e],[x,lt-tl]],'pintu',{w:1,putus:'5 4'}));g.isi([[0,p[1]],[td,p[1]],[td,q[1]],[0,q[1]]],'pintu',{isi:0,penuh:1,w:1});g.teks(td*1.9,(q[1]+lt)/2,K('Alur pintu'),'pintu',{a:'start',dx:10,dy:14})}
  // lantai angkat, tromol, tali, dan rumahnya
  const c0=ut-rt*1.5,c1=ut+rt*.2;[[-h,c0],[c1,h]].forEach(([p,q])=>{if(q>p)g.isi([[p,lt-tl],[q,lt-tl],[q,lt],[p,lt]],'beton',{alas:1})});
  if(D.rumah){g.isi([[-h,lt],[h,lt],[h,ta],[-h,ta]],'alat',{alas:1});g.isi([[-h-.5,ta-.25],[0,bub],[h+.5,ta-.25],[h+.5,ta],[0,bub+.25],[-h-.5,ta]],'alat',{penuh:1,isi:0});g.teks(h,ta-.3,K('Rumah pengangkat')+' *','alat',{a:'start',dx:14,dy:-6})}
  g.isi([...Array(16)].map((_,i)=>[ut+rt*Math.cos(i*Math.PI/8),as+rt*Math.sin(i*Math.PI/8)]),'alat',{alas:1,w:2});g.garis([[ut-rt,as],[ut-rt,D.kait[1]]],'alat',{w:2.4});g.teks(ut-rt,as,K('Tromol')+' *','alat',{a:'end',dx:-12});g.teks(ut-rt*.5,(as+D.kait[1])/2,K('Tali angkat'),'alat',{a:'end',dx:-12});
  g.teks(0,(D.daun[0][1]+D.kait[1])/2,`${K(D.radial?'Pintu radial':'Pintu sorong')} ${D.n} × (${m(D.b)} × ${m(a)})`,'pintu',{a:'end',dx:-12});g.teks(-h,e+a*.4,K('Pilar'),'beton',{a:'end',dx:-8});
  g.elev(xK,ma,`${K('M.A.')} ${el(U.air)}`+bintang('air'),'air',{dx:10});g.teks(-h,e-tu-t,`${K('El. ambang')} ${el(e)}`,'beton',{a:'middle',dy:18});g.teks(xK,e-tu,`${K('Lantai hulu')} *`,'beton',{a:'start',dx:10,dy:-6});g.elev(D.samping?h:x1,top,`${K('El. puncak')} ${el(top)}`,tb,{dx:18});g.teks(xR,e-jt+w,K(G.arah==='lain'?'Ke saluran lain':'Ke sungai'),'air',{a:'end',dy:-12});g.tegak(e,yb,-h,m(a),{px:-30});
  g.tanda={ambang:['p',h*.6,e],bukaan:['d',-h-a*.55,e,-h-a*.55,yb],air:['p',xK+a*.5,ma],puncak:['p',h+U.bt*.7,top],...(D.radial?{engsel:['p',...D.poros],jariPintu:['d',...D.poros,...D.daun[5]]}:{}),...(D.rumah?{rumahPintu:['p',h*.7,(lt+ta)/2+(ta-lt)*.25]}:{})};
  g.kotak=[xK,e-tu-t-a*.5,Math.max(x2,x1)+a*.8,D.rumah?bub+.3:as+rt*1.5];g.box=[xK,bt-jt,xR,D.rumah?bub+.3:as+rt*1.5];g.pegang=[{id:'ambang',x:0,y:e,a:'y'},{id:'bukaan',x:0,y:e+a,a:'y',nilai:y=>Math.max(.1,y-e)}];out.push(g)}
 return out}

// ---------- SVG ----------
const aman=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function pola(aw){const p=(id,n,x,r)=>`<pattern id="${aw+id}" width="${n}" height="${n}" patternUnits="userSpaceOnUse"${r?` patternTransform="rotate(${r})"`:''}>${x}</pattern>`,g=(k,o)=>`stroke="${w(k)}" stroke-opacity="${o}" fill="none"`;
 return `<defs>${p('h',7,`<path d="M0 0V7" ${g('inti',.55)} stroke-width="1.2"/>`,45)}${p('t',9,`<path d="M0 0V9" ${g('tanah',.45)}/>`,-45)}${p('u',12,`<path d="M0 12L12 0" ${g('tubuh',.28)} stroke-width=".8"/><circle cx="3.5" cy="3.5" r=".9" fill="${w('tubuh')}" fill-opacity=".4"/><circle cx="9.5" cy="9" r=".9" fill="${w('tubuh')}" fill-opacity=".4"/>`)}${p('b',12,`<path d="M2 5l1.8-3 1.8 3zM7.4 10.4l1.2-2.4 1.8 2.4z" ${g('beton',.45)} stroke-width=".7"/><circle cx="9" cy="3" r=".7" fill="${w('beton')}" fill-opacity=".6"/><circle cx="3" cy="9" r=".7" fill="${w('beton')}" fill-opacity=".6"/>`)}<linearGradient id="${aw}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5d8f6"/><stop offset="1" stop-color="#4f9fdb"/></linearGradient></defs>`}
// letak skala gambar v pada kertas W px: k px per meter, lalu fungsi x dan y
function tata(v,W,o={}){const h=o.huruf||11,kiri=v.id==='atas'?h*3.4:h*1.6,kanan=h*1.6,atas=h*(v.id==='atas'?3:5),bawah=h*(v.bawah||4.4),[x0,y0,x1,y1]=v.box,vx=v.vx||1,k=Math.min((W-kiri-kanan)/(x1-x0),(o.tinggi?o.tinggi-atas-bawah:W*1.25)/((y1-y0)*vx)),geser=(W-kiri-kanan-k*(x1-x0))/2;
 return{W,H:Math.round(atas+bawah+k*vx*(y1-y0)),k,vx,X:x=>kiri+geser+(x-x0)*k,Y:y=>atas+(y1-y)*k*vx,balikX:p=>(p-kiri-geser)/k+x0,balikY:p=>y1-(p-atas)/(k*vx)}}
// ---------- letak tulisan ----------
// Tiap tulisan dicoba di banyak tempat sekitar letak asalnya; dipilih yang tidak menimpa tulisan lain, sesedikit mungkin memotong garis,
// dan paling dekat. Yang tergeser jauh diberi garis penunjuk. lh = lebar rata-rata huruf dibanding tingginya.
const lebarTeks=(s,h,lh)=>[...s].reduce((q,c)=>q+(c.charCodeAt(0)>0x2e80?1:/[ .,:()il1|·]/.test(c)?lh*.62:/[MWmw×]/.test(c)?lh*1.45:lh),0)*h;
function potong(a,b,k){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const[p,q]of[[-dx,a[0]-k[0]],[dx,k[2]-a[0]],[-dy,a[1]-k[1]],[dy,k[3]-a[1]]]){if(!p){if(q<0)return false}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}return true}
function letakTeks(v,t,h,lh=.6){const {X,Y}=t,u=h/11,L=[],G=[],K=[],garis=(...p)=>{for(let i=1;i<p.length;i++)G.push([p[i-1],p[i]])};
 for(const e of v.E){if(e.k==='g'){if(e.tepi!==0&&!(e.w<1)){const p=e.p.map(q=>[X(q[0]),Y(q[1])]);garis(...p,...(e.tutup?[p[0]]:[]))}}else if(e.k==='p')garis([X(e.x1),Y(e.y1)],[X(e.x2),Y(e.y2)]);
  else if(e.k==='t')L.push({s:e.s,l:e.l,a:e.a||'middle',x:X(e.x)+(e.dx||0)*u,y:Y(e.y)+(e.dy||0)*u,ke:[X(e.x),Y(e.y)],lepas:e.lepas,p:2});
  else if(e.k==='d'){const y=Y(e.y)+(e.py||0)*u,a=X(e.x1),b=X(e.x2);garis([a-5,y],[b+5,y]);garis([a,Y(e.y)],[a,y]);garis([b,Y(e.y)],[b,y]);L.push({s:e.s,l:e.l,a:'middle',x:(a+b)/2,y:y-h*.42,ke:[(a+b)/2,y],p:0})}
  else if(e.k==='v'){const x=X(e.x)+(e.px||0)*u;garis([x,Y(e.y1)],[x,Y(e.y2)]);L.push({s:e.s,l:e.l,a:'middle',r:1,x:x-h*.42,y:(Y(e.y1)+Y(e.y2))/2,ke:[x,(Y(e.y1)+Y(e.y2))/2],p:-1})}
  else if(e.k==='e'){const x=X(e.x)+(e.dx||0)*u,y=Y(e.y)+(e.dy||0)*u,q=h*.5;K.push([x-q,y-q*1.6,x+q,y+1]);L.push({s:e.s,l:e.l,a:e.a||'start',x:e.a==='end'?x-q-4:x+q+4,y:y-3,balik:e.a==='end'?x+q+4:x-q-4,ke:[x,y],p:1})}
  else if(e.k==='u')K.push([X(e.x)-h*3,0,X(e.x),h*5])}
 const jejak=[],C=[];for(let i=0;i<=12;i++)for(let k=-9;k<=9;k++)for(const q of i?[-i,i]:[0])C.push([q*h*1.1,k*h*.55,Math.hypot(q*1.1,k*.7)]);C.sort((a,b)=>a[2]-b[2]);
 L.map((q,i)=>[q,i]).sort((a,b)=>a[0].p-b[0].p||a[1]-b[1]).forEach(([q])=>{const n=lebarTeks(q.s,h,lh),kotak=(x,y,a)=>{if(q.r)return[x-h*.92,y-n/2,x+h*.25,y+n/2];const x0=a==='middle'?x-n/2:a==='start'?x:x-n;return[x0,y-h*.92,x0+n,y+h*.28]};
  let baik=null,nilai=Infinity;const coba=(x,y,a,d)=>{if(d*2.2>=nilai)return;let k=kotak(x,y,a);const gx=k[0]<3?3-k[0]:k[2]>t.W-3?t.W-3-k[2]:0,gy=k[1]<3?3-k[1]:k[3]>t.H-3?t.H-3-k[3]:0;if(gx||gy){x+=gx;y+=gy;k=[k[0]+gx,k[1]+gy,k[2]+gx,k[3]+gy];d+=(Math.abs(gx)+Math.abs(gy))/h*.5}
   const jauh=(a,b)=>Math.hypot(Math.min(k[2],Math.max(k[0],a))-a,Math.min(k[3],Math.max(k[1],b))-b);let c=d*2.2+(!q.r&&!q.lepas&&q.p>0?Math.max(0,jauh(...q.ke)/h-1.2)*4:0);for(const b of jejak){const w=Math.min(k[2],b[2])-Math.max(k[0],b[0])+3,g=Math.min(k[3],b[3])-Math.max(k[1],b[1])+2;if(w>0&&g>0)c+=400+w*g}for(const b of K)if(k[0]<b[2]&&k[2]>b[0]&&k[1]<b[3]&&k[3]>b[1])c+=60;if(c>=nilai)return;
   const m=[k[0]+1,k[1]+h*.15,k[2]-1,k[3]-h*.15];for(const g of G)if(potong(g[0],g[1],m)){c+=5;if(c>=nilai)return}nilai=c;baik={x,y,a,k,d}};
  for(const[dx,dy,d]of C){if(q.r){if(Math.abs(dx)<=h*4.5)coba(q.x+dx,q.y+dy*1.6,'middle',d)}else{coba(q.x+dx,q.y+dy,q.a,d);if(q.balik!==undefined)coba(q.balik+dx,q.y+dy,q.a==='end'?'start':'end',d+.6)}}
  jejak.push(baik.k);Object.assign(q,baik);const [a,b,c,d]=baik.k,px=Math.min(c,Math.max(a,q.ke[0])),py=Math.min(d,Math.max(b,q.ke[1]));q.tunjuk=!q.r&&!q.lepas&&q.p>0&&Math.hypot(px-q.ke[0],py-q.ke[1])>h*2.2?[px,py]:null});return L}

function isiSvg(v,t,o){const h=o.huruf||11,n=x=>+x.toFixed(1),{X,Y}=t,s=[],
  gr=(p,l,e={})=>`<path d="${p.map((q,i)=>(i?'L':'M')+n(X(q[0]))+' '+n(Y(q[1]))).join('')}${e.tutup?'Z':''}" fill="${e.f||'none'}"${l?` stroke="${w(l)}" stroke-width="${n((e.w||1.8)*h/11)}" stroke-linejoin="round"`:''}${e.putus?` stroke-dasharray="${e.putus}"`:''}/>`,
  px=(x1,y1,x2,y2,l,b=1)=>`<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${w(l)}" stroke-width="${b}" fill="none"/>`,mr=(x,y)=>px(x-4,y+4,x+4,y-4,'ukur',1.6);
 if(v.id==='atas'||v.id==='dekat')s.push(`<rect width="${t.W}" height="${t.H}" fill="${LAHAN}"/>`);
 for(const e of v.E){if(e.k==='g'){const isi=e.isi?e.l:e.warna;if(isi)s.push(gr(e.p,null,{f:isi==='air'?`url(#${o.awal}a)`:LAP[isi][3],tutup:1}));else if(e.alas)s.push(gr(e.p,null,{f:LATAR,tutup:1}));if(e.isi&&POLA[e.l])s.push(gr(e.p,null,{f:`url(#${o.awal}${POLA[e.l]})`,tutup:1}));if(e.tepi!==0)s.push(gr(e.p,e.l,{...e,f:e.penuh?w(e.l):'none'}));if(e.silang){const [a,b,c,d]=e.p;s.push(gr([a,c],e.l,{w:1}),gr([b,d],e.l,{w:1}))}}
  else if(e.k==='p'){const a=Math.atan2(Y(e.y2)-Y(e.y1),X(e.x2)-X(e.x1)),q=h*.75;s.push(gr([[e.x1,e.y1],[e.x2,e.y2]],e.l,{w:1.8}),`<path d="M${q*.6} 0L${-q*.5} ${-q*.5}V${q*.5}z" transform="translate(${n(X(e.x2))} ${n(Y(e.y2))}) rotate(${n(a*180/Math.PI)})" fill="${w(e.l)}"/>`)}
  else if(e.k==='c')s.push(`<circle cx="${n(X(e.x))}" cy="${n(Y(e.y))}" r="${e.r}" fill="#fff" stroke="${w(e.l)}" stroke-width="2"/>`);
  else if(e.k==='u'){const x=X(e.x)-h*1.4,y=h*2.6;s.push(`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(e.h*180/Math.PI)})"><path d="M0 ${-h*1.7}L${h*.6} ${h}L0 ${h*.45}L${-h*.6} ${h}Z" fill="none" stroke="${w('teks')}" stroke-width="1.4"/><text y="${-h*1.85}" text-anchor="middle" font-size="${h}" fill="${w('teks')}">U</text></g>`)}
  else if(e.k==='d'){const y0=Y(e.y),y=y0+(e.py||0)*h/11,a=X(e.x1),b=X(e.x2),d=Math.sign(y-y0)*5;s.push(px(a,y0,a,y+d,'ukur'),px(b,y0,b,y+d,'ukur'),px(a-5,y,b+5,y,'ukur',1.2),mr(a,y),mr(b,y))}
  else if(e.k==='v'){const x=X(e.x)+(e.px||0)*h/11,a=Y(e.y1),b=Y(e.y2);s.push(px(x-5,a,x+5,a,'ukur'),px(x-5,b,x+5,b,'ukur'),px(x,a+5,x,b-5,'ukur',1.2),mr(x,a),mr(x,b));if(ada(e.dari))s.push(`<path d="M${n(X(0))} ${n(b)}H${n(x)}" stroke="${w('ukur')}" stroke-width=".8" stroke-dasharray="4 4"/>`)}
  else if(e.k==='e'){const x=X(e.x)+(e.dx||0)*h/11,y=Y(e.y)+(e.dy||0)*h/11,q=h*.45;s.push(`<path d="M${n(x)} ${n(y)}l${n(-q)} ${n(-q*1.5)}h${n(2*q)}z" fill="#fff" stroke="${w(e.l)}" stroke-width="1.4"/>`)}}
 const T=letakTeks(v,t,h);T.forEach(q=>{if(q.tunjuk)s.push(px(q.ke[0],q.ke[1],q.tunjuk[0],q.tunjuk[1],q.l,1),`<circle cx="${n(q.ke[0])}" cy="${n(q.ke[1])}" r="2.2" fill="${w(q.l)}"/>`)});
 T.forEach(q=>s.push(`<text x="${n(q.x)}" y="${n(q.y)}" text-anchor="${q.a}" font-size="${h}" font-weight="600" fill="${w(q.l)}"${q.r?` transform="rotate(-90 ${n(q.x)} ${n(q.y)})"`:''} paint-order="stroke" stroke="#fff" stroke-width="${n(h*.3)}" stroke-linejoin="round">${aman(q.s)}</text>`));return s.join('')}
const HURUF='font-family="Inter,Roboto,\'Noto Sans\',Arial,sans-serif"';
// satu gambar untuk layar; o = {W, tinggi, huruf, awal (awalan id pola), pegang}
function svg(v,o){const t=tata(v,o.W,o),q=o.pegang?v.pegang.map((p,i)=>`<g class="gbpg" data-gbp="${i}" tabindex="0" role="slider" aria-label="${aman(o.nama(p.id))}" aria-valuenow="${+(p.a==='y'?p.y:p.x).toFixed(2)}" style="cursor:${p.a==='y'?'ns':'ew'}-resize"><circle cx="${t.X(p.x).toFixed(1)}" cy="${t.Y(p.y).toFixed(1)}" r="22" fill="transparent"/><circle cx="${t.X(p.x).toFixed(1)}" cy="${t.Y(p.y).toFixed(1)}" r="7" fill="#ffffff" stroke="#2563eb" stroke-width="3"/></g>`).join(''):'';
 return{t,s:`<svg viewBox="0 0 ${t.W} ${t.H}" width="100%" ${o.kelas?`class="${o.kelas}"`:'role="group"'} aria-label="${aman(o.judul)}" ${HURUF} style="max-width:none">${pola(o.awal)}<rect width="${t.W}" height="${t.H}" fill="${LATAR}"/>${isiSvg(v,t,o)}${q}</svg>`}}
// satu lembar berisi semua gambar, kertas putih, untuk PNG
function lembarSvg(V,o){const W=1240,h=18,g=36;let y=g+h*3.2;const b=V.map((v,i)=>{const t=tata(v,W-2*g,{huruf:h,tinggi:780}),s=`<text x="${g+14}" y="${y+h}" font-size="${h*1.15}" fill="${w('teks')}">${i+1}. ${aman(o.T(v.judul))}${v.vx>1?`  (${aman(o.T('tegak'))} ${o.F(v.vx,1)}×)`:''}</text><g transform="translate(${g} ${y+h*1.4})">${isiSvg(v,t,{huruf:h,awal:'gbk'})}</g>`;y+=t.H+h*2.6;return s}).join(''),H=Math.round(y+h*4.2);
 return{W,H,s:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${HURUF}>${pola('gbk')}<rect width="${W}" height="${H}" fill="#fff"/><rect x="${g/2}" y="${g/2}" width="${W-g}" height="${H-g}" fill="none" stroke="${w('teks')}" stroke-width="3"/><text x="${g+14}" y="${g+h*1.4}" font-size="${h*1.4}" fill="${w('teks')}">${aman(o.nama)}</text>${b}${o.ket.map((k,i)=>`<text x="${g+14}" y="${H-g-h*(o.ket.length-1-i)*1.5}" font-size="${h}" fill="${w('teks')}">${aman(k)}</text>`).join('')}</svg>`}}

// ---------- DXF R12 ----------
// garis arsir: potongan garis sejajar di dalam poligon (aturan genap-ganjil)
function arsir(p,sudut,jarak){const c=Math.cos(sudut),s=Math.sin(sudut),q=p.map(([x,y])=>[x*c+y*s,-x*s+y*c]),y0=Math.min(...q.map(v=>v[1])),y1=Math.max(...q.map(v=>v[1])),o=[];
 for(let y=(Math.floor(y0/jarak)+.5)*jarak;y<y1;y+=jarak){const X=[];q.forEach((a,i)=>{const b=q[(i+1)%q.length];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))});X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]>X[i])o.push([[X[i]*c-y*s,X[i]*s+y*c],[X[i+1]*c-y*s,X[i+1]*s+y*c]])}return o}
const SUDUT={tubuh:45,beton:60,inti:135,tanah:-45,air:0,alat:30};
function dxf(V){const o=[],w=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(a[i],a[i+1])},N=v=>(+v.toFixed(4)).toString();
 // R12 hanya ASCII; huruf lain ditulis \U+XXXX
 const tx=s=>[...String(s).replace(/−/g,'-').replace(/×/g,'x')].map(c=>c==='°'?'%%d':c.charCodeAt(0)<127?c:'\\U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');
 w(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,6,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,Object.keys(LAP).length);Object.values(LAP).forEach(l=>w(0,'LAYER',2,l[2],70,0,62,l[1],6,'CONTINUOUS'));w(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');let gy=0;
 for(const v of V){const [x0,y0,x1,y1]=v.box,u=Math.max(x1-x0,(y1-y0))/75,X=x=>N(x-x0),Y=y=>N(y-y1+gy-u*8),K=l=>LAP[l][2],e1=u/11;
  const ln=(a,b,l)=>w(0,'LINE',8,K(l),10,X(a[0]),20,Y(a[1]),11,X(b[0]),21,Y(b[1])),pl=(p,l,t)=>{w(0,'POLYLINE',8,K(l),66,1,70,t?1:0);p.forEach(q=>w(0,'VERTEX',8,K(l),10,X(q[0]),20,Y(q[1])));w(0,'SEQEND',8,K(l))};
  const t=(x,y,s,l,a='middle',r=0)=>w(0,'TEXT',8,K(l),10,X(x),20,Y(y),40,N(u),1,tx(s),50,r,72,{start:0,middle:1,end:2}[a],11,X(x),21,Y(y)),mr=(x,y)=>ln([x-u*.4,y-u*.4],[x+u*.4,y+u*.4],'ukur');
  w(0,'TEXT',8,'TEKS',10,0,20,N(gy-u*2),40,N(u*1.4),1,tx(v.judulT||v.judul));
  for(const e of v.E){if(e.k==='g'){if(e.isi)arsir(e.p,SUDUT[e.l]*Math.PI/180,u*(e.l==='air'?1.5:1.1)).forEach(([a,b])=>ln(a,b,e.l));if(e.tepi!==0)pl(e.p,e.l,e.tutup);if(e.silang){ln(e.p[0],e.p[2],e.l);ln(e.p[1],e.p[3],e.l)}}
   else if(e.k==='p'){const a=Math.atan2(e.y2-e.y1,e.x2-e.x1),q=b=>[e.x2-Math.cos(a+b)*u,e.y2-Math.sin(a+b)*u];ln([e.x1,e.y1],[e.x2,e.y2],e.l);ln([e.x2,e.y2],q(.45),e.l);ln([e.x2,e.y2],q(-.45),e.l)}
   else if(e.k==='c')w(0,'CIRCLE',8,K(e.l),10,X(e.x),20,Y(e.y),40,N(e.r*e1));
   else if(e.k==='u'){const d=[Math.sin(e.h),Math.cos(e.h)],c=[e.x-u*2,e.y+u*2];ln([c[0]-d[0]*u*2,c[1]-d[1]*u*2],[c[0]+d[0]*u*2,c[1]+d[1]*u*2],'teks');t(c[0]+d[0]*u*3,c[1]+d[1]*u*3,'U','teks')}
   else if(e.k==='d'){const y=e.y-(e.py||0)*e1;ln([e.x1,e.y],[e.x1,y],'ukur');ln([e.x2,e.y],[e.x2,y],'ukur');ln([e.x1,y],[e.x2,y],'ukur');mr(e.x1,y);mr(e.x2,y)}
   else if(e.k==='v'){const x=e.x+(e.px||0)*e1;ln([x,e.y1],[x,e.y2],'ukur');mr(x,e.y1);mr(x,e.y2)}
   else if(e.k==='e'){const x=e.x+(e.dx||0)*e1,y=e.y-(e.dy||0)*e1;pl([[x,y],[x-u*.4,y+u*.6],[x+u*.4,y+u*.6]],e.l,1)}}
  // letak tulisan memakai cara yang sama dengan layar, pada kertas dengan tinggi huruf 11 satuan
  const q=11/u,m=11*14,k={W:(x1-x0)*q+2*m,H:(y1-y0)*q+2*m,X:x=>m+(x-x0)*q,Y:y=>m+(y1-y)*q},bx=p=>x0+(p-m)/q,by=p=>y1-(p-m)/q;
  letakTeks(v,k,11,.95).forEach(e=>{if(e.tunjuk)ln([bx(e.ke[0]),by(e.ke[1])],[bx(e.tunjuk[0]),by(e.tunjuk[1])],e.l);t(bx(e.x),by(e.y),e.s,e.l,e.a,e.r?90:0)})
  gy-=(y1-y0)+u*20}
 w(0,'ENDSEC',0,'EOF');return o.join('\n')+'\n'}
const API={LAP,lembar,buat,tata,letakTeks,svg,lembarSvg,arsir,dxf};
if(typeof window!=='undefined')window.HidroGambarBangunan=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
