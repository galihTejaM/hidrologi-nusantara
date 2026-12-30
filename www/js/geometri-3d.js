// ===== Tampak 3D bangunan dari ukuran geometri-bangunan.js (WebGL, digambar hanya saat dilihat atau diputar) =====
// Permukaan dihitung pada kisi (s, n): s sepanjang as dari sandaran kiri, n tegak lurus as, positif ke hilir. Garis kisi diletakkan tepat di tepi bangunan
// supaya sudutnya tajam. Hanya tampilan: bentuk lembah dan lereng galian adalah taksiran dan tidak dipakai di hitungan apa pun.
(function(){'use strict';
const ada=v=>typeof v==='number'&&isFinite(v),WR={lahan:[.45,.62,.35],dasar:[.62,.55,.4],tubuh:[.78,.67,.47],batu:[.62,.59,.53],beton:[.8,.82,.84],jalan:[.4,.42,.46],pintu:[.84,.24,.2],gali:[.66,.55,.4],sisi:[.47,.35,.24],kabel:[.13,.15,.18],mesin:[.25,.36,.46],atap:[.2,.38,.5],genteng:[.58,.22,.17],rumah:[.95,.91,.8],rusuk:[.62,.15,.13],marka:[.97,.97,.93]};
// jaring segitiga: 14 angka tiap titik = letak (3), normal (3), warna (3), jenis (1): 0 padat, 1 air,
// warna kedua (3), dan pemilih (1): di dalam satu petak, batas dua permukaan ditarik tepat di garis pemilih = 0 supaya tidak bergerigi
// penampung angka yang tumbuh sendiri; jauh lebih ringan di HP daripada larik biasa
function wadah(){let a=new Float32Array(1<<18),n=0;return{push(...v){if(n+14>a.length){const b=new Float32Array(a.length*2);b.set(a);a=b}for(let i=0;i<14;i++)a[n++]=v[i]},isi:()=>a.slice(0,n)}}
// saja = hanya bangunannya, tanpa tanah, sungai, dan waduk (untuk peta banjir 3D): angka jenis tiap titik diganti letaknya sepanjang as (s) di yang padat, atau elevasi ambangnya di air
function susun(G,U,saja){const HG=window.HidroGeometri,D=wadah(),A=wadah(),S=U.S,H=U.H,z0=G.dasar,top=G.puncak,b=U.bt/2,j=G.jenis,ur=HG.urugan(j),rd=HG.rendah(j),L=U.L;
 const toeU=U.hulu(S/2),toeD=U.hilir(S/2),P=U.P,Q=U.D,tepi=Math.max(S*.12,H*.5,U.pelataran?U.pelataran.p*1.8:0),lS=Math.min(U.lembah*.5,L*.3),zr=z0-H*.04,yS=-L/2;
 const grup=[];[P,Q].forEach(o=>{if(!o||(rd&&!o.samping&&!o.pisah))return;const t=grup.find(x=>x.id===o.grup);t?t.o.push(o):grup.push({id:o.grup,sisi:o.sisi,pisah:o.pisah,o:[o]})});
 const olak=P?P.olak:z0-Math.min(4,H*.06),kolam=P?P.kolam:Math.max(6,H*.35),tb=Math.max(.8,Math.min(3,H*.045)),tw=Math.max(.6,S*.005);
 grup.forEach(g=>{g.a=Math.min(...g.o.map(o=>o.s0));g.b=Math.max(...g.o.map(o=>o.s1));g.nE=Math.max(...g.o.map(o=>o===P?P.peluncur:Math.max(toeD*.85,b+Math.max(U.ml,.4)*(o.e-z0))),b+2);g.nK=g.nE+kolam;g.kiri=g.sisi==='kiri';g.k=Math.tan(g.o[0].serong*Math.PI/180)*(g.kiri?1:-1);g.geser=n=>n>0?g.k*n:0});// letak pintu: garis daun di hulu jalan puncak, jadi rumah pengangkat tidak memotong jalan; di lengan samping, di dinding yang menghadap waduk
 // pelataran: bidang rata setinggi puncak di luar tepi bangunan, di ujung jalan puncak
 const PL=saja?null:U.pelataran,pg=PL&&grup.find(g=>g.o.includes(Q)&&g.sisi===PL.sisi),pa=!PL?0:PL.sisi==='kiri'?Math.min(0,pg?pg.a-tw:0):Math.max(S,pg?pg.b+tw:S),pel=PL&&{a:PL.sisi==='kiri'?pa-PL.p:pa,b:PL.sisi==='kiri'?pa:pa+PL.p,n0:-b-Math.max(PL.p*.5,...(pg?pg.o.filter(o=>o.samping).map(o=>o.w+2*tw):[])),n1:b+PL.p*.6},diPel=(s,n)=>pel&&s>pel.a&&s<pel.b&&n>pel.n0&&n<pel.n1;
 const rata=(s,n,z)=>{if(!pel)return z;const q=Math.max(pel.a-s,s-pel.b,pel.n0-n,n-pel.n1,0);return s>0&&s<S?z:Math.min(top-.05+q,Math.max(top-.05-q/1.5,z))};
 const uQ=!Q?0:Q.samping?0:-b-Q.tebal/2;const sA=Math.min(0,...grup.map(g=>g.a-tw)),sB=Math.max(S,...grup.map(g=>g.b+tw));
 const nU=-(toeU+Math.max(L*.45,H*2,...[P,Q].filter(o=>o&&o.samping).map(o=>o.w*1.3))),akhir=Math.max(toeD,...grup.map(g=>g.nK)),nD=akhir+Math.max(L*.38,H*1.6);
 // lantai beton di hulu ambang: hampir rata dengan ambang (1 m di bawahnya), jadi air masuk tanpa terhalang tanah
 const turun=U.turun;
 // jalan masuk air: lereng hulu di depan pintu dan spillway di atas tubuh dibuka sampai sedikit di bawah ambangnya, supaya air waduk sampai ke pintu; di sebelah lengan samping, bukaannya diteruskan ke ambang lengan itu
 const masuk=grup.flatMap(g=>{const o=g.pisah?[]:g.o.filter(o=>!o.samping),l=g.o.find(o=>o.samping);if(!o.length||rd)return[];const a=Math.min(...o.map(o=>o.s0)),c=Math.max(...o.map(o=>o.s1)),z=Math.max(z0,Math.min(...o.map(o=>o.e))-turun),q0=U.mh*(top-z),q=q0<tw?(saja||Math.max(U.tanah(a),U.tanah(c))<=z?0:H*.3):q0;return q<tw?[]:[{g,tegak:q0<tw,a:l&&l.s1<=a?l.s1:a,b:l&&l.s0>=c?l.s0:c,ka:!(l&&l.s1<=a),kb:!(l&&l.s0>=c),z,n:-b-q}]});
 // sejajar as di dekat bangunan, lalu lurus menurut arah sungai
 const nt=Math.min(toeD,U.B&&G.cembung!=='hilir'?U.B.R*.55:Infinity),nu=-Math.min(toeU,U.B&&G.cembung==='hilir'?U.B.R*.55:Infinity),XY=(s,n)=>{const q=Math.min(S,Math.max(0,s)),m=Math.min(nt,Math.max(nu,n)),p=U.titik(q,m);return[p[0]+(n-m),p[1]-(s-q)]};
 const tanah=(s,n)=>{if(saja)return-1e9;const d=Math.min(s,S-s),e=d<0?top+Math.min(-d*.4,H*.3):U.tanah(s),k=e-z0;return e+(k>H*.08?Math.min(1,k/H*2)*H*.035*(Math.sin(s/L*19+n/L*7)+Math.sin(n/L*17-s/L*5)):0)};
 const tubuh=(s,n)=>{if(s<0||s>S)return-1e9;let e=n<-b?top-(-n-b)/Math.max(U.mh,.02):n>b?top-(n-b)/Math.max(U.ml,.02):top;if(rd&&P&&!P.samping&&!P.pisah&&s>=P.s0&&s<=P.s1)e=Math.min(e,P.e);return e};
 // lajur saluran: lantai pada (s, n) atau null
 const lantai=(g,o,n)=>{const e=o.samping?(o===P?P.es:o.e):o.e;return n<=b?e:n<g.nE?e-(e-olak)*(n-b)/(g.nE-b):olak};
 const lajur=g=>g.o.slice().sort((x,y)=>x.s0-y.s0).map(o=>({o,a:o.s0,b:o.s1}));
 // saluran penghubung dari kolam olak ke sungai, dalam bidang x, y
 grup.forEach(g=>{const c=(g.a+g.b)/2+g.geser(g.nK),p0=XY(c,g.nK),y=g.sisi==='tengah'?yS:yS+(g.kiri?1:-1)*lS*.35,d=Math.max(L*.12,(g.b-g.a)*.8),p3=[g.sisi==='tengah'?p0[0]+d*.5:p0[0]+d,y],h=(y-p0[1])*.55;g.w=Math.max(2,(g.b-g.a)*.8);
  g.jalur=[...Array(25)].map((_,i)=>{const t=i/24,u=1-t,B=g.sisi==='tengah'?[p0,[p0[0]+d*.2,p0[1]],[p0[0]+d*.35,y],p3]:[p0,[p0[0]+d*.6,p0[1]-g.k*d*.6],[p3[0],y-h],p3];return[0,1].map(k=>u*u*u*B[0][k]+3*u*u*t*B[1][k]+3*u*t*t*B[2][k]+t*t*t*B[3][k])})});
 // lengan samping yang serong: garis kisi di hulu puncak ikut digeser, penuh di lengan, nol di tepi pintu dan di pinggir gambar; galian dihitung menurut garis kisi itu
 const serong=!U.miring?[]:grup.flatMap(g=>{const m=g.o.filter(o=>o.samping);if(!m.length)return[];const a=Math.min(...m.map(o=>o.s0)),c=Math.max(...m.map(o=>o.s1)),w=Math.max(...m.map(o=>o.w))+2*tw,d=g.kiri?-1:1,p=g.o.find(o=>!o.samping),luar=g.kiri?sA-tepi:sB+tepi,dalam=p?(g.kiri?Math.max(p.s0,c+.5):Math.min(p.s1,a-.5)):g.kiri?c+H*.3:a-H*.3,k=Math.min(Math.tan(U.miring*Math.PI/180),Math.abs(luar-(g.kiri?a:c))*.7/w);return[g.arm={a,c,w,d,k,luar,dalam,n:n=>n<-b?d*k*Math.min(-b-n,w):0}]});
 const belok=(s,n)=>n>=-b?0:serong.reduce((q,m)=>{const t=s>=m.a&&s<=m.c?1:(s>m.c)===(m.d>0)?(m.luar-s)/(m.luar-(m.d>0?m.c:m.a)):(s-m.dalam)/((m.d>0?m.a:m.c)-m.dalam);return q+m.n(n)*Math.min(1,Math.max(0,t))},0);
 // galian: [lantai bangunan, lereng 1:1 di sekitarnya]
 const galian=(s1,n,x,y)=>{let e=1e9,l=1e9,t=1e9;for(const g of grup){const s=s1-g.geser(n),q=Math.max(0,g.a-tw-s,s-g.b-tw);if((n>-b||g.pisah)&&n<=g.nK){const f=Math.min(...g.o.map(o=>lantai(g,o,n)));if(!q)e=Math.min(e,f-tb*.4);else if(n>b||g.pisah)l=Math.min(l,f+tb+q)}
   // di hulu kaki bukaan: tebing dikupas berlereng 1:1, dasarnya naik lagi 1:3 sampai bertemu tanah asli
   if(n<=-b)for(const m of masuk){const q=Math.max(0,m.a-s1,s1-m.b),z=m.z+Math.max(0,m.n-n-H*.4)/3;if(q<1e-6&&n>m.n-H*.4)e=Math.min(e,z);else if(n<m.n||m.tegak)l=Math.min(l,z+q)}
   g.o.forEach(o=>{if(!o.samping||n>-b)return;
    // bukit di depan ambang atau pintu lengan samping dikupas, supaya air waduk sampai ke sana
    const u=g.kiri?s1-o.s1:o.s0-s1;if(u>=0&&!saja&&!masuk.some(m=>m.g===g))l=Math.min(l,(o===P?P.e:o.e)-turun+Math.max(0,u-H*.3)+Math.max(0,-b-o.w-tw-n));
    if(u>=0)t=Math.min(t,(o===P?P.e:o.e)-turun+Math.max(0,u-H*.4)/3+Math.max(0,-b-o.w-tw-n));
    if(n>-b-o.w-2*tw&&s>o.s0-(g.arm&&!g.kiri?.01:tw)&&s<o.s1+(g.arm&&g.kiri?.01:tw))e=Math.min(e,(o===P?P.es:o.e)-tb*.4)});
   if(n>g.nE){let m=1e9;for(const p of g.jalur)m=Math.min(m,(x-p[0])**2+(y-p[1])**2);m=Math.sqrt(m)-g.w/2;if(m<0)e=Math.min(e,zr-tb*.6);else l=Math.min(l,zr+tb+Math.max(0,m-tw))}}return[e,l,t]};
 const palung=(n,y)=>{if(saja||n<toeD)return 1e9;const q=(y-yS)/lS*2,k=Math.max(Math.abs(y-yS-lS*.06*Math.sin((n-toeD)/L*9))-lS/2,toeD+H*.12+q*q*lS*.18-n);return k<0?zr-tb*1.3:zr+k*1.5};
 // garis kisi, dirapatkan di tepi bangunan
 const E=S*2e-5,kisi=(T,lo,hi,maks,patah)=>{const a=[...new Set([lo,hi,...T.filter(v=>v>lo&&v<hi)].map(v=>+v.toFixed(3)))].sort((x,y)=>x-y),o=[a[0]];for(let i=1;i<a.length;i++){const n=Math.max(1,Math.ceil((a[i]-a[i-1])/maks));for(let k=1;k<n;k++)o.push(a[i-1]+(a[i]-a[i-1])*k/n);if(i+1<a.length)patah.has(a[i])?o.push(a[i]-E,a[i]+E):o.push(a[i]);else o.push(a[i])}return o};
 const ts=[0,S,(S-U.lembah)/2,(S+U.lembah)/2],tn=[-b,b,-toeU,toeD];if(U.mh<.1)tn.push(-b-H*Math.max(.02,U.mh)/2,-b-H*Math.max(.02,U.mh));if(Q&&!Q.samping)tn.push(uQ,-b-Q.tebal);for(let i=1;i<10;i++)tn.push(b+(toeD-b)*i/10);for(let i=0;i<8;i++)tn.push(toeD+H*(.1+i*.09));grup.forEach(g=>{ts.push(g.a-tw,g.a,g.b,g.b+tw);tn.push(g.nE,g.nK);for(let i=1;i<8;i++){const d=H*.11*i;ts.push(g.a-tw-d);ts.push(g.b+tw+d);tn.push(g.nK+d)}g.o.forEach(o=>{ts.push(o.s0,o.s1);if(o.samping){tn.push(-b-o.w-2*tw,-b-o.w);ts.push(g.kiri?o.s1+H*.3:o.s0-H*.3)}})});serong.forEach(m=>{const e=m.d>0?m.a:m.c;for(let i=0;i<6;i++)ts.push(m.dalam+(e-m.dalam)*i/6)});if(pel){ts.push(pel.a,pel.b);tn.push(pel.n0,pel.n1)}masuk.forEach(m=>{ts.push(m.a,m.b);tn.push(m.n,m.n-H*.4)});if(rd&&P&&!P.samping&&!P.pisah)ts.push(P.s0,P.s1);
 const tj=masuk.flatMap(m=>[m.a,m.b]).concat(grup.flatMap(g=>[g.a-tw,g.a,g.b,g.b+tw,...g.o.flatMap(o=>[o.s0,o.s1])])).concat(rd&&P&&!P.pisah?[P.s0,P.s1]:[]),nj=grup.flatMap(g=>[g.nE,g.nK,...g.o.filter(o=>o.samping).flatMap(o=>[-b-o.w-2*tw,-b-o.w])]).concat(toeD),Ks=kisi(ts,sA-tepi,sB+tepi,(sB-sA)/70,new Set([0,S,...tj].map(v=>+v.toFixed(3)))),Kn=kisi(tn,nU,nD,(nD-nU)/110,new Set([-b,b,...nj].map(v=>+v.toFixed(3))));
 let ambang=0;const segi=(M,p,q,r,n,c,k=0)=>{for(const v of[p,q,r])M.push(v[0],v[1],v[2],n[0],n[1],n[2],c[0],c[1],c[2],saja?M===A?ambang:v[5]:k,0,0,0,1)};
 const nm=(p,q,r)=>{const a=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],c=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],n=[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;n[0]/=l;n[1]/=l;n[2]/=l;return n};
 const empat=(M,p,q,r,s,c,k=0,n)=>{n=n||nm(p,q,r);segi(M,p,q,r,n,c,k);segi(M,p,r,s,n,c,k)};
 const warnaT=ur?WR.tubuh:WR.beton,galiW=saja?warnaT:WR.gali,galiH=saja||grup.some(g=>g.pisah)?galiW:WR.beton,jalanB=!ur&&!rd&&U.bt>=3,warnaJ=ur||jalanB?WR.jalan:WR.beton,warnaD=n=>Math.abs(n)<=b+.01?warnaJ:n<0?(ur&&j!=='cfrd'?WR.batu:WR.beton):warnaT;
 // bukit tidak boleh menonjol di atas jalan puncak
 // tiap titik kisi menyimpan tinggi empat permukaan: 0 tanah, 1 tubuh, 2 galian, 3 palung sungai
 const titik=(sk,n)=>{const s=sk+belok(sk,n),[x,y]=XY(s,n),T=!saja&&s>=0&&s<=S&&Math.abs(n)<=b+.01?Math.min(tanah(s,n),top-.05):rata(sk,n,tanah(s,n)),B=tubuh(s,n),[e0,l0,t0]=galian(sk,n,x,y),h=[T,B,!ur&&B>=T?e0:Math.min(e0,l0,T>B?t0:1e9),palung(n,y)],m=Math.max(h[0],h[1]),e=Math.min(m,h[2],h[3]);return[x,y,e,h,e===m?(h[1]>=h[0]?1:0):e===h[2]?2:3,s]};
 const N=Kn.length,Z=Ks.map(s=>Kn.map(n=>titik(s,n))),jep=v=>Math.max(-H,Math.min(H,v)),pilih=(h,a,c)=>jep(a<2&&c<2?h[a]-h[c]:h[c]-h[a]);
 for(let i=0;i+1<Ks.length;i++)for(let k=0;k+1<N;k++){const q=[Z[i][k],Z[i+1][k],Z[i+1][k+1],Z[i][k+1]],tipis=Kn[k+1]-Kn[k]<3*E||Ks[i+1]-Ks[i]<3*E,rata=tipis&&Math.max(...q.map(v=>v[2]))-Math.min(...q.map(v=>v[2]))<tb*.2,tegak=tipis&&!rata;if(rata&&!(serong.length&&Kn[k]<-b)||saja&&q.some(v=>v[2]<z0-H))continue;
  const nc=(Kn[k]+Kn[k+1])/2,W=[diPel((Ks[i]+Ks[i+1])/2,nc)?WR.beton:Math.max(q[0][3][0],q[2][3][0])<z0+H*.03?WR.dasar:WR.lahan,warnaD(nc),nc<-b?galiH:galiW,WR.dasar],tiga=[0,1,2].every(k=>q.some(v=>v[4]===k)),a=tiga?1:q[0][4],l=q.find(v=>v[4]!==a),c=tiga?2:l?l[4]:a,wA=tegak?(a===1||c===1?warnaT:galiW):W[a],wB=tegak?wA:W[c];
  [[q[0],q[1],q[2]],[q[0],q[2],q[3]]].forEach(t=>{let n=nm(...t);if(n[2]<0)n=n.map(v=>-v);t.forEach(v=>D.push(v[0],v[1],v[2],n[0],n[1],n[2],wA[0],wA[1],wA[2],saja?v[5]:0,wB[0],wB[1],wB[2],c===a?1:pilih(v[3],a,c)))})}
 // sisi maket
 const zb=Math.min(z0,olak)-H*.25,pagar=T=>{for(let i=0;i+1<T.length;i++){const p=T[i],q=T[i+1];empat(D,p,q,[q[0],q[1],zb],[p[0],p[1],zb],WR.sisi)}};if(saja)[E,S-E].forEach(s=>{const T=Kn.filter(n=>tubuh(s,n)>z0-H*.5).map(n=>titik(s,n));for(let i=0;i+1<T.length;i++){const p=T[i],q=T[i+1],d=v=>[v[0],v[1],z0-H*.6,0,0,s];empat(D,p,q,d(q),d(p),warnaT)}});else{pagar(Z.map(v=>v[0]));pagar(Z.map(v=>v[N-1]));pagar(Z[0]);pagar(Z[Z.length-1])}
 // balok beton menurut (s, n); atas dan bawah boleh fungsi n
 let gs=()=>0;const balok=(s0,s1,n0,n1,za,zt,c,M=D,k=0,bagi=1)=>{const f=(v,n)=>typeof v==='function'?v(n):v;for(let i=0;i<bagi;i++){const a=n0+(n1-n0)*i/bagi,e=n0+(n1-n0)*(i+1)/bagi,T=(s,n,z)=>[...XY(s+gs(n),n),z,0,0,s],p=T(s0,a,f(zt,a)),q=T(s1,a,f(zt,a)),r=T(s1,e,f(zt,e)),t=T(s0,e,f(zt,e)),B=[T(s0,a,f(za,a)),T(s1,a,f(za,a)),T(s1,e,f(za,e)),T(s0,e,f(za,e))];empat(M,p,q,r,t,c,k,k?[0,0,1]:undefined);if(k)continue;empat(M,p,t,B[3],B[0],c);empat(M,q,r,B[2],B[1],c);if(!i)empat(M,p,q,B[1],B[0],c);if(i===bagi-1)empat(M,t,r,B[2],B[3],c)}};
 // batang bersegi antara dua titik [x, y, z, 0, 0, s], tebal t; dipakai untuk lengan pintu, tali, dan pagar
 const batang=(p,q,t,c)=>{const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1,h=Math.hypot(d[0],d[1]),x=h<l*.02?[1,0,0]:[-d[1]/h,d[0]/h,0],y=[(d[1]*x[2]-d[2]*x[1])/l,(d[2]*x[0]-d[0]*x[2])/l,(d[0]*x[1]-d[1]*x[0])/l],T=(v,i,k)=>[...[0,1,2].map(m=>v[m]+(x[m]*i+y[m]*k)*t/2),0,0,v[5]],S4=[[-1,-1],[1,-1],[1,1],[-1,1]];S4.forEach((a,i)=>{const e=S4[(i+1)%4];empat(D,T(p,...a),T(p,...e),T(q,...e),T(q,...a),c)});empat(D,...S4.map(a=>T(p,...a)),c);empat(D,...S4.map(a=>T(q,...a)),c)};
 // satu deret pintu. T(v, u, z): v sepanjang deret, u ke hilir dari garis daun; V = tepi awal tiap pilar; bawah = elevasi dasar pilar.
 // Isinya: pilar dengan alur, daun, lengan dan engsel (radial), dinding penahan, lantai angkat, tromol dan dua tali tiap daun, lalu rumah pengangkat
 function bangunPintu(o,T,V,bawah){const h=o.tebal/2,kt=(v0,v1,u0,u1,za,zt,c)=>{const P4=[[v0,u0],[v1,u0],[v1,u1],[v0,u1]],A4=P4.map(q=>T(q[0],q[1],zt)),B4=P4.map(q=>T(q[0],q[1],za));empat(D,...A4,c);for(let i=0;i<4;i++)empat(D,A4[i],A4[(i+1)%4],B4[(i+1)%4],B4[i],c)};
  const lt=o.lantaiRumah,tl=.45,v0=V[0],v1=V[V.length-1]+o.pilar,uE=o.radial?o.poros[0]+o.a*.18:0,tebalD=Math.max(.3,o.a*.07),tali=Math.max(.12,Math.min(.25,o.b*.025)),rt=Math.max(.35,o.tebal*.1),as=lt+rt*1.7;
  // pilar berujung bulat di hulu supaya air mengalir masuk dengan halus; ambang melengkung naik dari lantai hulu
  V.forEach(v=>{const r=o.pilar/2,Pr=[[v,h],...[...Array(9)].map((_,i)=>[v+r-r*Math.cos(i*Math.PI/8),-h-r*Math.sin(i*Math.PI/8)]),[v+2*r,h]],z=lt-tl;Pr.forEach((p,i)=>{const q=Pr[(i+1)%Pr.length];empat(D,T(...p,z),T(...q,z),T(...q,bawah),T(...p,bawah),WR.beton);if(i>1)segi(D,T(...Pr[0],z),T(...Pr[i-1],z),T(...p,z),[0,0,1],WR.beton)});
if(uE>h)kt(v,v+o.pilar,h,uE,bawah,Math.min(top-tb*1.1,o.engsel+o.a*.25),WR.beton)});
  {const K=[...Array(9)].map((_,i)=>[-h+h*.85*(1-Math.cos(i*Math.PI/16)),o.e-turun*1.2+turun*1.2*Math.sin(i*Math.PI/16)]);K.push([0,o.e]);for(let i=0;i<9;i++)empat(D,T(v0,...K[i]),T(v1,...K[i]),T(v1,...K[i+1]),T(v0,...K[i+1]),WR.beton)}
  for(let i=0;i<o.n;i++){const a=V[i]+o.pilar,c=a+o.b,L=[a+o.b*.2,a+o.b*.8];
   // alur di kedua sisi pilar
   if(!o.radial)[[a,a+.06],[c-.06,c]].forEach(([p,q])=>kt(p,q,-tebalD*.9,tebalD*1.9,o.e,lt-tl,WR.kabel));
   const K=o.daun;for(let k=0;k+1<K.length;k++){const [p,q]=[K[k],K[k+1]],m=(x,v,d)=>T(v,x[0]+d,x[1]);empat(D,m(p,a+.06,0),m(p,c-.06,0),m(q,c-.06,0),m(q,a+.06,0),WR.pintu);empat(D,m(p,a+.06,tebalD),m(p,c-.06,tebalD),m(q,c-.06,tebalD),m(q,a+.06,tebalD),WR.pintu);[a+.06,c-.06].forEach(v=>empat(D,m(p,v,0),m(p,v,tebalD),m(q,v,tebalD),m(q,v,0),WR.rusuk));
    if(o.radial)L.forEach(v=>batang(m(p,v,tebalD*1.3),m(q,v,tebalD*1.3),tebalD*.9,WR.rusuk))}
   [K[0],K[K.length-1]].forEach(p=>batang(T(a+.06,p[0]+tebalD/2,p[1]),T(c-.06,p[0]+tebalD/2,p[1]),tebalD*1.15,WR.rusuk));
   if(!o.radial)[.33,.67].forEach(k=>{const z=K[0][1]+(K[1][1]-K[0][1])*k;[-tebalD*.15,tebalD*1.15].forEach(u=>batang(T(a+.06,u,z),T(c-.06,u,z),tebalD*.6,WR.rusuk))});
   else{const e=(v,d=0)=>T(v,o.poros[0]+d,o.poros[1]);L.forEach((v,k)=>{const x=k?c-o.b*.06:a+o.b*.06;[K[2],K[7]].forEach(p=>batang(T(v,p[0]+tebalD,p[1]),e(x),Math.max(.25,o.a*.06),WR.rusuk));batang(e(k?c:a),e(k?c-o.b*.12:a+o.b*.12),Math.max(.5,o.a*.13),WR.mesin)})}
   // muka air melebihi daun pintu: dinding penahan di atas bukaan
   if(o.dinding){const [p,q]=o.radial?[o.uDinding-.75,o.uDinding-.15]:[tebalD*2,tebalD*2+.6];kt(a,c,p,q,o.e+o.a,lt-tl,WR.beton)}
   // tromol berporos sama, motor di tengah, dan dua tali ke telinga di tepi atas daun
   const ut=Math.max(rt-h*.8,Math.min(h*.6,o.kait[0]+tebalD/2+rt));batang(T(a+o.b*.08,ut,as),T(c-o.b*.08,ut,as),rt*.45,WR.kabel);kt(a+o.b*.41,a+o.b*.59,ut-rt*1.2,ut+rt*1.2,lt,as+rt,WR.pintu);
   L.forEach(v=>{const w=o.b*.09,N=10,R=k=>[ut+rt*Math.cos(k*Math.PI*2/N),as+rt*Math.sin(k*Math.PI*2/N)];for(let k=0;k<N;k++){const p=R(k),q=R(k+1);empat(D,T(v-w,...p),T(v+w,...p),T(v+w,...q),T(v-w,...q),WR.mesin);[v-w,v+w].forEach(x=>segi(D,T(x,...p),T(x,...q),T(x,ut,as),nm(T(x,...p),T(x,...q),T(x,ut,as)),WR.mesin))}
    [v-w*1.35,v+w*1.35].forEach(x=>kt(x-.12,x+.12,ut-rt*.4,ut+rt*.4,lt,as,WR.mesin));batang(T(v,ut-rt,as),T(v,o.kait[0]+tebalD/2,o.kait[1]),tali,WR.kabel);kt(v-tali*1.5,v+tali*1.5,o.kait[0]-tali,o.kait[0]+tebalD+tali,o.kait[1],o.kait[1]+tali*3,WR.mesin)})}
  // lantai angkat bercelah di jalur tali
  const ut=Math.max(rt-h*.8,Math.min(h*.6,o.kait[0]+tebalD/2+rt)),c0=ut-rt*1.5,c1=ut+rt*.2;kt(v0,v1,-h,c0,lt-tl,lt,WR.beton);kt(v0,v1,c1,h,lt-tl,lt,WR.beton);
  const pagar=(u)=>{[.55,1.05].forEach(z=>batang(T(v0,u,lt+z),T(v1,u,lt+z),.09,WR.mesin));V.forEach(v=>batang(T(v+o.pilar/2,u,lt),T(v+o.pilar/2,u,lt+1.05),.1,WR.mesin))};
  // rumah dari p sampai q (sepanjang deret), setengah lebar hs, dinding setinggi dt, atap pelana
  const rumah=(p,q,hs,tg,dt,tiang,x,warna)=>{const ta=lt+tg,ab=hs*.56,bub=ta+ab,k=Math.min(.45,o.pilar*.45);tiang.forEach(v=>[-hs,hs-k].forEach(u=>kt(v-k/2,v+k/2,u,u+k,lt,ta,WR.rumah)));
   [[p,p+.2],[q-.2,q]].forEach(([p,q])=>{kt(p,q,-hs,hs,lt,ta,WR.rumah);[p,q].forEach(v=>{const t=[T(v,-hs,ta),T(v,hs,ta),T(v,0,bub)];segi(D,...t,nm(...t),WR.rumah)})});[[-hs,-hs+.2],[hs-.2,hs]].forEach(([u0,u1])=>kt(p,q,u0,u1,lt,lt+dt,WR.rumah));
   [-1,1].forEach(g=>{const e=ta-x*ab/hs,u=g*(hs+x);[0,.22].forEach(d=>empat(D,T(p-x,u,e+d),T(q+x,u,e+d),T(q+x,0,bub+d),T(p-x,0,bub+d),warna));empat(D,T(p-x,u,e),T(q+x,u,e),T(q+x,u,e+.22),T(p-x,u,e+.22),warna);[p-x,q+x].forEach(v=>empat(D,T(v,u,e),T(v,0,bub),T(v,0,bub+.22),T(v,u,e+.22),warna))})};
  // satu rumah di atas semua pintu berdinding setengah tinggi supaya tromol terlihat, atau rumah kecil tertutup di tiap pilar
  if(o.rumah&&!o.tiapPilar)return rumah(v0,v1,h,o.tinggiRumah,o.tinggiRumah*.33,V.map(v=>v+o.pilar/2),.5,WR.atap);
  pagar(-h+.1);pagar(h-.1);if(!o.rumah)return;const l=Math.min(o.b*.45,Math.max(o.pilar,o.b*.3));V.forEach(v=>{const c=v+o.pilar/2;rumah(c-l/2,c+l/2,h*.75,o.tinggiRumah*.85,o.tinggiRumah*.85,[],.35,WR.genteng)})}
 // jalan puncak tersambung di atas spillway, pintu, dan lengan samping: pelat selebar jalan, gelagar, dan tiang tiap bentang paling panjang 18 m
 const naik=tb*.04+.04;function jembatan(g){const s0=g.a-tw,s1=g.b+tw,tp=Math.max(.5,Math.min(1.1,tb*.4)),N=U.B?24:1;for(let i=0;i<N;i++)balok(s0+(s1-s0)*i/N,s0+(s1-s0)*(i+1)/N,-b,b,top-tp,top+naik,warnaJ);
  [-.8,0,.8].forEach(k=>balok(s0,s1,b*k-.25,b*k+.25,top-tp*1.9,top-tp,WR.beton));
  g.o.forEach(o=>{const n=o===Q&&!o.samping?0:Math.ceil((o.s1-o.s0)/18)-1,t=Math.max(.6,tw*.6),f=o.samping?(o===P?P.es:o.e):o.e;for(let i=1;i<=n;i++){const s=o.s0+(o.s1-o.s0)*i/(n+1);balok(s-t/2,s+t/2,-b*.9,b*.9,f-tb*.5,top-tp,WR.beton)}})}
 // pagar tepi dan garis tengah menerus dari sandaran ke sandaran, juga di atas jembatan
 function pagarJalan(){if(rd||U.bt<3)return;const s0=Math.min(0,...grup.map(g=>g.a-tw)),s1=Math.max(S,...grup.map(g=>g.b+tw)),R=[[0,S],...grup.filter(g=>g.pisah).map(g=>[g.a-tw,g.b+tw])],lb=Math.min(.35,b*.12),z=top+naik;
  R.forEach(([p,q])=>{const N=Math.max(1,Math.round((q-p)/(U.B?6:40))),d=(q-p)/N;for(let i=0;i<N;i++)[[-b,-b+lb],[b-lb,b]].forEach(([u,v])=>balok(p+d*i,p+d*(i+1),u,v,top-.1,z+.9,WR.beton));
   if(U.bt<5)return;const m=6,K=Math.floor((q-p)/m);for(let i=0;i<K;i++){const s=p+(q-p)*(i+.3)/K;balok(s,s+m*.45,-.14,.14,z-.02,z+.03,WR.marka)}})}
 // dinding sayap di kiri dan kanan jalan masuk, mengikuti lereng hulu
 masuk.forEach(m=>{if(m.tegak)return;const t=n=>top+(n+b)/Math.max(U.mh,.02)+tb*.3;if(m.ka)balok(m.a-tw,m.a,m.n,-b,m.z-tb,t,WR.beton);if(m.kb)balok(m.b,m.b+tw,m.n,-b,m.z-tb,t,WR.beton)});
 // spillway samping tanpa pintu di sebelahnya: lereng tubuh di depan mercunya dikupas, tepi puncaknya ditahan dinding beton
 if(!saja)grup.forEach(g=>g.o.forEach(o=>{if(!o.samping||masuk.some(m=>m.g===g))return;const e=o===P?P.e:o.e,w=H*.3+top-e,s=g.kiri?o.s1:o.s0-w;balok(s,s+w,-b-tw,-b,e-tb,top,WR.beton)}));
 // lantai di depan mercu lengan yang serong: lebih tinggi dari lantai pintu, dipisah dinding miring rendah
 grup.forEach(g=>{const m=g.arm,q=masuk.find(m=>m.g===g),o=g.o.find(o=>o===P&&o.samping);if(saja||!m||!q||!o||m.k<.03)return;const z1=q.z,z2=z1+Math.min(3,Math.max(1,(o.e-z1)*.3)),s1=m.d>0?o.s0:o.s1,n1=Math.max(-b-o.w,q.n),M=8,W=(s,n)=>s+belok(s,n),lebar=n=>Math.abs(W(s1,n)-m.dalam),pt=(k,n,z)=>{const s=m.dalam+m.d*k;return[...XY(s,n),z,0,0,s]};
  const bg=i=>{const n=-b+(n1+b)*i/M,l=lebar(n),f=Math.min((z2-z1)*1.2,l*.6),t=Math.min(.6,l*.1);return[pt(0,n,z1-.3),pt(f,n,z2+.5),pt(f+t,n,z2+.5),pt(f+t,n,z2),pt(l,n,z2)]};for(let i=0;i<M;i++){const a=bg(i),c=bg(i+1);for(let k=0;k<4;k++){let n=nm(a[k],a[k+1],c[k+1]);if(Math.hypot(...n)<.5)n=nm(a[k],c[k+1],c[k]);if(n[2]<0)n=n.map(v=>-v);empat(D,a[k],a[k+1],c[k+1],c[k],WR.beton,0,n)}}
  const u=bg(M),B=v=>[v[0],v[1],z1-tb*3,0,0,v[5]];for(let k=0;k<4;k++)empat(D,u[k],u[k+1],B(u[k+1]),B(u[k]),WR.beton)});
 const muka=Math.min(U.air,top),DALAM=[.97,0,0];
 const lantaiMin=(g,n)=>Math.min(...g.o.map(o=>lantai(g,o,n))),ruas=(g,f)=>{f(-b,b,1);f(b,g.nE,9);f(g.nE,g.nK,4)};// patahan lantai tepat di batas ruas
 for(const g of grup){gs=g.geser;const X=lajur(g),lt=o=>n=>lantai(g,o,n);X.forEach(({o,a,b:c},i)=>{const f=lt(o);ambang=o.e;ruas(g,(p,q,k)=>balok(a,c,p,q,n=>f(n)-tb,f,WR.beton,D,0,k));if(!o.samping&&masuk.length)balok(a,c,-b,-b+tw,lantaiMin(g,-b)-tb*2.5,f,WR.beton);
   // tebal air: di hulu mengikuti muka waduk, bukaan pintu, atau isi lengan samping, lalu menebal di peluncur supaya terlihat
   const da=Math.min(tb*.9,H*.05),d0=o===Q?Math.min(da,o.a*.35):o.samping?Math.min(da,(o.e-o.es)*.7):saja?da:Math.max(.15,Math.min(da,muka-o.e)),dalam=n=>n<=b?d0:d0+(da-d0)*Math.min(1,(n-b)/(g.nE-b)*3),alir=saja||muka>=o.e-.01;
   if(o===Q&&!o.samping){for(let q=0;q<=o.n;q++){const v=o.s0+q*(o.b+o.pilar);balok(v,v+o.pilar,-b,b,o.e-tb,top,WR.beton)}
     balok(o.s0,o.s1,uQ,-b,o.e-tb*2.5,o.e,WR.beton);bangunPintu(o,(v,u,z)=>[...XY(v+gs(uQ+u),uQ+u),z,0,0,v],[...Array(o.n+1)].map((_,q)=>o.s0+q*(o.b+o.pilar)),o.e-tb*2.5)}
   if(o.samping){if(g.arm)gs=n=>g.geser(n)+g.arm.n(n);const m=g.kiri?o.s1:o.s0,x0=Math.min(m,m+(g.kiri?1:-1)*tw*-1),w0=g.kiri?m-tw:m,w1=g.kiri?m:m+tw,nA=-b-o.w,f0=o===P?P.es:o.e;const dl=z0-tb*2,sg=g.kiri?-1:1,isiL=f0+d0;balok(o.s0,o.s1,nA-tw,-b,dl,f0,WR.beton);const l0=g.kiri?o.s0-tw:o.s1,l1=g.kiri?o.s0:o.s1+tw;balok(l0,l1,nA-tw,-b,dl,top,WR.beton);balok(o.s0-tw,o.s1+tw,nA-2*tw,nA-tw,dl,top,WR.beton);
     if(alir)balok(o.s0,o.s1,nA-tw,-b,0,isiL,WR.beton,A,1);
     if(o===P){balok(w0,w1,nA-tw,-b,dl,P.e,WR.beton);
      // air melimpah lewat ambang ke dalam lengan, hanya di bagian yang berhadapan dengan waduk
      if(alir){const h=saja?P.e+.3:Math.max(muka,P.e)+.1,n1=!saja?-b:-b-Math.max(0,U.mh*(top-h)),m1=m+sg*tw,m2=m+sg*tw*1.8,T=(s,n,z)=>[...XY(s+gs(n),n),z,0,0,s];if(n1>nA){empat(A,T(m,nA-tw,h),T(m1,nA-tw,h),T(m1,n1,h),T(m,n1,h),WR.beton,1,[0,0,1]);empat(A,T(m1,nA-tw,h),T(m2,nA-tw,isiL),T(m2,n1,isiL),T(m1,n1,h),WR.beton,1,[0,0,1])}}}
     else{balok(w0,w1,nA-tw,-b,dl,f0,WR.beton);balok(w0,w1,nA-tw,nA,f0,top,WR.beton);for(let q=0;q<=o.n;q++){const v=nA+o.pilar+q*(o.b+o.pilar);if(q===o.n)balok(w0,w1,v-o.pilar,-b,f0,top,WR.beton)}
      bangunPintu(o,(v,u,z)=>{const s=m+sg*u+gs(v);return[...XY(s,v),z,0,0,s]},[...Array(o.n+1)].map((_,q)=>nA+q*(o.b+o.pilar)),dl)}
    gs=g.geser}
   ruas(g,(p,q,k)=>{if(alir||p>=g.nE)balok(a,c,p<b&&o===Q&&!o.samping?uQ:p,q,0,n=>n>g.nE?Math.max(olak+da*2,zr+.2):f(n)+dalam(n),WR.beton,A,1,k)});
   // air waduk sampai ke daun pintu atau mercu
   if(!saja&&!o.samping&&o!==Q&&muka>o.e)balok(a,c,-b,-b*.98,0,muka,DALAM,A,1)});
  // dinding pinggir dan pemisah
  const f=n=>Math.max(...g.o.map(o=>lantai(g,o,n))),d=n=>n<=b?top:Math.max(f(n)+tb*1.5,n>g.nE?zr+tb:-1e9);balok(g.a-tw,g.a,-b,g.nK,n=>Math.min(...g.o.map(o=>lantai(g,o,n)))-tb*2.5,d,WR.beton,D,0,12);balok(g.b,g.b+tw,-b,g.nK,n=>Math.min(...g.o.map(o=>lantai(g,o,n)))-tb*2.5,d,WR.beton,D,0,12);
  if(X.length>1)balok(X[0].b,X[1].a,-b,g.nK,n=>Math.min(...g.o.map(o=>lantai(g,o,n)))-tb,d,WR.beton,D,0,12);
  if(!rd)jembatan(g);
  if(saja)continue;const J=g.jalur,tepi2=(k)=>J.map((p,i)=>{const a=J[Math.max(0,i-1)],c=J[Math.min(J.length-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return[p[0]-(c[1]-a[1])/l*k,p[1]+(c[0]-a[0])/l*k]}),ki=tepi2(g.w/2),ka=tepi2(-g.w/2),ki2=tepi2(g.w/2+tw),ka2=tepi2(-g.w/2-tw);
  for(let i=0;i+1<J.length;i++){const z=(p,h)=>[p[0],p[1],h];empat(A,z(ki[i],zr+.15),z(ka[i],zr+.15),z(ka[i+1],zr+.15),z(ki[i+1],zr+.15),WR.beton,1,[0,0,1]);if(i>J.length*.8)continue;[[ki,ki2],[ka,ka2]].forEach(([a,c])=>{empat(D,z(a[i],zr+tb*1.6),z(a[i+1],zr+tb*1.6),z(c[i+1],zr+tb*1.6),z(c[i],zr+tb*1.6),WR.beton,0,[0,0,1]);empat(D,z(a[i],zr+tb*1.6),z(a[i+1],zr+tb*1.6),z(a[i+1],zr-tb),z(a[i],zr-tb),WR.beton)})}}
 gs=()=>0;pagarJalan();
 if(saja)return{padat:D.isi(),air:A.isi(),XY,b,butir:Math.max(.25,H*.055)};
 // waduk: petak kisi yang tanahnya di bawah muka air, kecuali di dalam lengan samping; makin dalam makin pekat (angka pertama warna = kepekatan), jadi lereng di dasar waduk tidak tembus pandang
 const lengan=grup.flatMap(g=>g.o.filter(o=>o.samping).map(o=>[g.kiri?o.s0-tw:o.s0,g.kiri?o.s1:o.s1+tw,-b-o.w-tw])),daunQ=Q&&!Q.samping?[Q.s0,Q.s1,uQ]:null,pekat=v=>[.74+.245*Math.min(1,Math.max(0,muka-v[2])/(H*.16)),0,0];
 if(muka>z0)for(let k=0;k+1<N&&Kn[k+1]<=-b+E*2;k++)for(let i=0;i+1<Ks.length;i++){const q=[Z[i][k],Z[i+1][k],Z[i+1][k+1],Z[i][k+1]],sc=(Ks[i]+Ks[i+1])/2,nc=(Kn[k]+Kn[k+1])/2;if(Math.min(...q.map(v=>v[2]))>=muka||daunQ&&sc>daunQ[0]&&sc<daunQ[1]&&nc>daunQ[2]||lengan.some(l=>sc>l[0]&&sc<l[1]&&nc>l[2]))continue;
  [0,1,2,0,2,3].forEach(m=>{const v=q[m],c=pekat(v);A.push(v[0],v[1],muka,0,0,1,c[0],0,0,1,0,0,0,1)})}
 // sungai hilir: bidang datar, tepinya dipotong oleh permukaan tanah
 {const N=20;for(let i=0;i<N;i++){const a=toeD*.96+(nD-toeD*.96)*i/N,c=toeD*.96+(nD-toeD*.96)*(i+1)/N,T=(n,k)=>[...[U.titik(S/2,0)[0]+n,yS+lS*.06*Math.sin((n-toeD)/L*9)+k*lS*.55],zr];empat(A,T(a,1),T(a,-1),T(c,-1),T(c,1),WR.beton,1,[0,0,1])}}
 const tk=(s,n,z)=>[...XY(s,n),z],label=[['Waduk',tk(S/2,nU*.62,muka)],['Puncak bendungan',tk(S*.28,0,top)],['Sungai hilir',[...XY(S/2,nD*.93),zr]]];if(P)label.push([rd&&!P.pisah?'Peluap':'Spillway',P.samping?tk((P.s0+P.s1)/2+belok((P.s0+P.s1)/2,-b-P.w*.6),-b-P.w*.6,top):tk(P.s,rd&&!P.pisah?0:b+(P.peluncur-b)*.3,rd&&!P.pisah?P.e:P.e-(P.e-olak)*.3)]);if(Q)label.push(['Pintu',Q.samping?tk(Q.s,-b-Q.w*.6,top):tk(Q.samping?Q.s0+belok(Q.s0,-b-Q.w*.6):Q.s,Q.samping?-b-Q.w*.6:uQ,Q.lantaiRumah+(Q.rumah?Q.tinggiRumah*1.35:1))]);
 const c0=XY((sA+sB)/2,(nU+nD)/2);return{padat:D.isi(),air:A.isi(),label,butir:Math.max(.25,H*.075),trap:H<=20?3:H<=40?4:5,pusat:[c0[0],c0[1],z0+H*.3],jari:Math.hypot(nD-nU,L+sB-S-sA+2*tepi,H)*.5}}

// Arsiran bahan di permukaan 3D (dipakai juga bendungan-peta3d.js): urugan = butiran kerikil dan batu, beton = abu-abu dengan garis lapisan cor, bintik, dan segitiga kecil seperti arsiran gambar teknik.
// Bahan dikenali dari warna dasarnya. A = letak (m), n = arah muka, u = ukuran satu butir (m), dibesarkan supaya terlihat; e = lebar satu piksel (m), arsiran memudar saat terlalu kecil
const BAHAN=`vec2 acak2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
bool sama(vec3 a,vec3 b){return distance(a,b)<.03;}
vec3 bahan(vec3 c,vec3 A,vec3 n,float u,float e){bool tb=sama(c,vec3(.78,.67,.47)),bt=sama(c,vec3(.62,.59,.53)),tn=sama(c,vec3(.5,.39,.26));vec2 p=abs(n.y)>.75?A.xz:n.z>.35?A.yx:A.yz;float k=1.-smoothstep(.35,1.1,e/u);
 if(tb||bt||tn){vec3 g=tb?vec3(.66,.60,.50):bt?vec3(.58,.57,.54):vec3(.47,.37,.26);if(k<=0.)return g*.9;vec2 q=p/u,i=floor(q),f=q-i;float a=9.,b=9.;vec2 m=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),h=acak2(i+o),d=o+.15+.7*h-f;float l=dot(d,d);if(l<a){b=a;a=l;m=h;}else if(l<b)b=l;}
  float s=smoothstep(.03,.22,sqrt(b)-sqrt(a));vec3 w=g*(.72+.56*m.x);w=mix(w,vec3(dot(w,vec3(.333))),m.y*.5);w*=1.12-.45*a;return mix(g*.9,mix(g*.42,w,s),k);}
 if(sama(c,vec3(.8,.82,.84))||sama(c,vec3(.66,.68,.69))){vec3 g=vec3(.77,.78,.77);if(k<=0.)return g;float l=u*2.6,t=e*.5+u*.03;vec2 q=abs(fract(p/vec2(l*2.6,l)+.5)-.5)*vec2(l*2.6,l);float gr=1.-smoothstep(t,t+e,min(q.x,q.y));vec2 v=p/(u*1.15),i=floor(v),h=acak2(i),f=v-i-.25-.5*h;float r=length(f);
  float bk;if(h.x>.62){f.y+=.04;float d=max(abs(f.x)*.866+f.y*.5,-f.y);bk=1.-smoothstep(.025,.025+e/u,abs(d-.12));}else bk=1.-smoothstep(.05,.05+e/u,r);vec2 z=acak2(floor(p/(u*.35)));return mix(g,g*(.95+.1*z.x)*(1.-.24*gr)*(1.-.34*bk),k);}
 return c;}`;
// Trap beton di lereng galian: tiap h meter tinggi (3–5 m) ada muka miring curam lalu teras datar; arah muka diubah di sini supaya tepinya selalu tajam dan mendatar
const TRAP=`vec3 trap(vec3 A,inout vec3 n,float h,float e,float u){float t=fract(A.z/h),a=e/h,k=1.-smoothstep(.12,.45,a);vec3 g=vec3(.77,.78,.77),m=normalize(vec3(n.xy*3.,.9));float teras=smoothstep(.5-a,.5+a,t)*(1.-smoothstep(1.-a*2.,1.,t));vec3 c=mix(g*.9,g*1.06,teras);
 float parit=smoothstep(.86-a,.86,t)*(1.-smoothstep(.95,.95+a,t)),bibir=1.-smoothstep(.02,.02+a*1.5,abs(t-.5));c*=1.-.38*parit;c=mix(c,vec3(.93),bibir*.6);
 vec2 q=vec2(dot(A.xy,normalize(vec2(-n.y,n.x)+1e-5)),0.);float s=abs(fract(q.x/(h*2.)+.5)-.5)*h*2.;c*=1.-.2*(1.-teras)*(1.-smoothstep(e*.5,e*1.5+.05,s));n=normalize(mix(n,mix(m,vec3(0.,0.,1.),teras),k));return mix(g*.95,c,k);}`;
const VS='attribute vec3 p,n,c,d;attribute float k,v;uniform mat4 m;varying vec3 N,C,D,P;varying float K,V;void main(){N=n;C=c;D=d;V=v;P=p;K=k;gl_Position=m*vec4(p,1.);}';
const FS='#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec3 N,C,D,P;varying float K,V;uniform float r,u,h;'+BAHAN+TRAP+'void main(){vec3 l=normalize(vec3(-.45,.35,.85)),n=normalize(N);float d=max(dot(n,l),0.);if(K>.5){float g=sin(P.x/r*46.+sin(P.y/r*21.)*1.6)*sin(P.y/r*39.+P.x/r*13.);vec3 a=mix(vec3(.13,.45,.74),vec3(.36,.68,.9),.45+.12*g);float q=C.y<.1?C.x:.86;gl_FragColor=vec4(a*(1.06-.12*smoothstep(.74,.985,q)*step(C.y,.1)),q);}else{float t=fract(sin(dot(floor(P.xy/r*260.),vec2(12.99,78.23)))*43758.5);float e=r/300.;\n#ifdef GL_OES_standard_derivatives\ne=max(length(dFdx(P)),length(dFdy(P)));\n#endif\nvec3 w=V>0.?C:D;if(sama(w,vec3(.66,.55,.4))&&h>0.&&n.z>=.97)w=vec3(.8,.82,.84);if(sama(w,vec3(.66,.55,.4))&&h>0.){w=trap(P,n,h,e,u);d=max(dot(n,l),0.);}else w=bahan(w,P,n,u,e);gl_FragColor=vec4(w*(.52+.55*d)*(.97+.05*t),1.);}}';
// panggung: satu kanvas dengan putar, cubit, dan geser; buat(wadah) → {isi, gambar, lepas}
function panggung(wadah,o){const c=document.createElement('canvas'),lb=document.createElement('div'),gl=c.getContext('webgl',{antialias:true,preserveDrawingBuffer:true,alpha:true});if(!gl)return null;gl.getExtension('OES_standard_derivatives');c.className='gb3k';c.tabIndex=0;c.setAttribute('role','img');c.setAttribute('aria-label',o.nama);lb.className='gb3l notr';lb.setAttribute('aria-hidden','true');wadah.replaceChildren(c,lb);
 const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);
 const B=[gl.createBuffer(),gl.createBuffer()],um=gl.getUniformLocation(pr,'m'),ur=gl.getUniformLocation(pr,'r'),uu=gl.getUniformLocation(pr,'u'),uh=gl.getUniformLocation(pr,'h');let M=null,az=o.awal?o.awal[0]:-.72,el=o.awal?o.awal[1]:.62,jr=o.awal?o.awal[2]:1,raf=0;
 const kali=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let k=0;k<4;k++)for(let q=0;q<4;q++)r[k*4+i]+=a[q*4+i]*b[k*4+q];return r};
 const matriks=()=>{const W=c.width,H=c.height,f=1/Math.tan(.3),R=M.jari/Math.sin(.3)*.95*jr*Math.max(1,H/W*1.02),n=R*.05,x=R+M.jari*3,as=W/H;const ce=Math.cos(el),A=[M.pusat[0]+R*ce*Math.cos(az),M.pusat[1]+R*ce*Math.sin(az),M.pusat[2]+R*Math.sin(el)],z=[ce*Math.cos(az),ce*Math.sin(az),Math.sin(el)],xx=[-Math.sin(az),Math.cos(az),0],y=[-Math.sin(el)*Math.cos(az),-Math.sin(el)*Math.sin(az),ce],t=(v)=>-(v[0]*A[0]+v[1]*A[1]+v[2]*A[2]);
  return kali(new Float32Array([f/as,0,0,0,0,f,0,0,0,0,-(x+n)/(x-n),-1,0,0,-2*x*n/(x-n),0]),new Float32Array([xx[0],y[0],z[0],0,xx[1],y[1],z[1],0,xx[2],y[2],z[2],0,t(xx),t(y),t(z),1]))};
 function lukis(){raf=0;if(!M||!wadah.clientWidth)return;const d=Math.min(2,window.devicePixelRatio||1),W=Math.round(c.clientWidth*d),H=Math.round(c.clientHeight*d);if(!W||!H)return;if(c.width!==W||c.height!==H){c.width=W;c.height=H}const m=matriks();gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.uniformMatrix4fv(um,false,m);gl.uniform1f(ur,M.jari);gl.uniform1f(uu,M.butir);gl.uniform1f(uh,M.trap||0);
  [M.padat,M.air].forEach((v,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,B[i]);[['p',3,0],['n',3,3],['c',3,6],['k',1,9],['d',3,10],['v',1,13]].forEach(([q,x,y])=>{const a=gl.getAttribLocation(pr,q);if(a<0)return;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,x,gl.FLOAT,false,56,y*4)});if(i){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}gl.drawArrays(gl.TRIANGLES,0,v.length/14);gl.disable(gl.BLEND);gl.depthMask(true)});label(m,c.clientWidth,c.clientHeight)}
 // tulisan di atas gambar: digeser tegak sampai tidak bertumpuk
 let L=[];function label(m,W,H){const K=[];L=M.label.map(([t,p])=>{const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return{t:o.T(t),x:((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*W,y:(.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5)*H,w}}).filter(q=>q.w>0&&q.x>0&&q.x<W&&q.y>0&&q.y<H);
  lb.innerHTML=L.map(q=>`<i></i><span>${esc(q.t)}</span>`).join('');const T=[...lb.querySelectorAll('span')],G=[...lb.querySelectorAll('i')];L.forEach((q,i)=>{const w=T[i].offsetWidth,h=T[i].offsetHeight,X=Math.min(W-w-4,Math.max(4,q.x-w/2));let Y=q.y-h-16;for(let k=0;k<14;k++){const y=q.y-h-16+(k%2?-1:1)*Math.ceil(k/2)*(h+4);if(y<4||y+h>H-4)continue;Y=y;if(!K.some(b=>X<b[2]+4&&X+w>b[0]-4&&y<b[3]+3&&y+h>b[1]-3))break}K.push([X,Y,X+w,Y+h]);T[i].style.transform=`translate(${X}px,${Y}px)`;const a=Y+h<q.y?Y+h:q.y,e=Y+h<q.y?q.y:Y;G[i].style.cssText=`transform:translate(${q.x}px,${a}px);height:${Math.max(0,e-a)}px`;Object.assign(q,{X,Y,W:w,H:h})})}
 const minta=()=>{if(o.ubah)o.ubah([az,el,jr]);if(!raf)raf=requestAnimationFrame(lukis)},J=new Map();let d0=0;
 c.addEventListener('pointerdown',e=>{J.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);d0=0});
 c.addEventListener('pointermove',e=>{const l=J.get(e.pointerId);if(!l)return;const p=[e.clientX,e.clientY];J.set(e.pointerId,p);if(J.size===1){az-=(p[0]-l[0])*.009;el=Math.min(1.5,Math.max(.12,el+(p[1]-l[1])*.007))}else{const[a,b]=[...J.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0)jr=Math.min(1.6,Math.max(.18,jr*d0/d));d0=d}minta()});
 const pergi=e=>{J.delete(e.pointerId);d0=0};c.addEventListener('pointerup',pergi);c.addEventListener('pointercancel',pergi);c.addEventListener('wheel',e=>{e.preventDefault();api.zoom(e.deltaY<0?1.12:1/1.12)},{passive:false});
 c.addEventListener('keydown',e=>{const k={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];if(k){e.preventDefault();az+=k[0];el=Math.min(1.5,Math.max(.12,el+k[1]));minta()}else if(e.key==='+'||e.key==='=')api.zoom(1.2);else if(e.key==='-')api.zoom(1/1.2)});
 c.addEventListener('webglcontextlost',e=>e.preventDefault());c.addEventListener('webglcontextrestored',()=>{if(o.ulang)o.ulang()});
 const api={isi(m){M=m;[m.padat,m.air].forEach((v,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,B[i]);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)});minta()},minta,lukis,zoom(k){jr=Math.min(1.6,Math.max(.18,jr/k));minta()},pas(){az=-.72;el=.62;jr=1;minta()},sudut:()=>[az,el,jr],
  // gambar diam dengan tulisannya, untuk PNG dan laporan
  foto(){lukis();const q=document.createElement('canvas'),g=q.getContext('2d'),k=c.width/c.clientWidth;q.width=c.width;q.height=c.height;const l=g.createLinearGradient(0,0,0,q.height);l.addColorStop(0,'#cfe8f7');l.addColorStop(1,'#f3f8fc');g.fillStyle=l;g.fillRect(0,0,q.width,q.height);g.drawImage(c,0,0);g.scale(k,k);g.font='600 12px Inter,Arial,sans-serif';g.textBaseline='middle';g.textAlign='center';L.forEach(s=>{g.strokeStyle='#0f172a';g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x,s.Y+s.H/2);g.stroke()});L.forEach(s=>{g.fillStyle='#fff';g.beginPath();g.roundRect(s.X,s.Y,s.W,s.H,s.H/2);g.fill();g.fillStyle='#0f2a5c';g.fillText(s.t,s.X+s.W/2,s.Y+s.H/2+.5)});return q},
  lepas(){cancelAnimationFrame(raf);const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();wadah.replaceChildren()}};
 return api}
const st=document.createElement('style');st.textContent='.gb3{position:relative;height:min(78vw,440px);background:linear-gradient(#cfe8f7,#f3f8fc)}.gbdlg .gb3{height:100%}.gbdlg .gb3k{touch-action:none}.gb3k{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline-offset:-3px}.gb3l{position:absolute;inset:0;pointer-events:none;overflow:hidden}.gb3l span,.gb3l i{position:absolute;left:0;top:0}.gb3l span{background:#fff;color:#0f2a5c;font-size:12px;font-weight:600;line-height:1.2;border-radius:999px;padding:4px 9px;white-space:nowrap;box-shadow:0 1px 3px rgba(15,23,42,.25)}.gb3l i{width:1.5px;background:#0f172a}';document.head.appendChild(st);
window.HidroGeometri3D={susun,panggung,BAHAN};
})();
