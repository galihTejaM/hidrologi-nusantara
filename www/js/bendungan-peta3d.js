// ===== Bendungan hasil desain (kartu 8.1) di peta banjir 3D kartu 10.4: tubuh, rekahan yang membesar, muka air waduk, dan air yang lewat =====
// Hanya gambar. Muka waduk dan ukuran rekahan dibaca dari hasil hitungan, jadi angka debit dan genangan tidak berubah.
// Satuan model: meter; x ke hilir, y negatif ke sandaran kanan, z elevasi. Satuan peta: satu sel (hulu-peta3d.js).
(function(){'use strict';
const ada=v=>typeof v==='number'&&isFinite(v),PG=typeof window!=='undefined'?window.HidroPengosongan:require('./pengosongan-waduk.js');
// nilai pada saat t dari titik-titik [[t, nilai]] yang berurutan (lurus antar titik)
function pada(L,t){let i=1;while(i<L.length-1&&t>L[i][0])i++;const a=L[i-1],b=L[i]||a,u=b[0]>a[0]?Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))):0;return a[1]+(b[1]-a[1])*u}
// Perkiraan muka air waduk saat runtuh bila debitnya memakai rumus empiris (hidrograf segitiga seluas volume tampungan): volume tersisa = V − air yang sudah keluar,
// lalu elevasinya dari lengkung tampungan; tanpa lengkung dipakai waduk berbentuk kerucut terbalik (V ∝ h³). B: {V (m³), tp, tb (jam)}, e: muka air saat runtuh, zb: dasar rekahan, mulai (jam)
function perkiraanMuka(B,e,zb,mulai,akhir,E,S){const kurva=E&&E.length>1&&e>E[0],T=kurva?PG.tampungan(E,S):null,V=T?Math.min(B.V,T(e)-T(Math.max(zb,E[0]))):B.V,o=mulai>0?[[0,e]]:[];
 const keluar=t=>t<=B.tp?t*t/B.tp/B.tb:1-(B.tb-t)**2/B.tb/(B.tb-B.tp);// bagian volume segitiga yang sudah lewat pada jam t
 for(let i=0;i<=20;i++){const t=B.tb*i/20,s=V*(1-Math.min(1,keluar(t)));let h;if(T){let a=Math.max(zb,E[0]),b=e;const s0=T(a);for(let k=0;k<40;k++){const m=(a+b)/2;T(m)-s0>s?b=m:a=m}h=b}else h=zb+(e-zb)*Math.cbrt(s/V);o.push([+(mulai+t).toFixed(3),+h.toFixed(2)]);if(mulai+t>akhir)break}return o}
// Letak bendungan di peta. Dari koordinat dua sandaran, atau (kira) arah yang paling sempit antara dua tebing setinggi puncak di sekitar titik bendungan.
// p: {nx, ny, dx, dy, bb, awal (sel), jalur (sel ke hilir), z(x, y) elevasi m}. Hasil dalam meter dari sudut barat laut: {a: sandaran kiri, d: arah hilir, r: arah kiri ke kanan, kira, geser: beda tinggi yang ditambahkan}
function letak(G,U,p){const M=(x,y)=>p.z(x/p.dx,y/p.dy),L=U.L,W=p.nx*p.dx,Hp=p.ny*p.dy,dari=(lo,la)=>[(lo-p.bb[0])/(p.bb[2]-p.bb[0])*W,(p.bb[3]-la)/(p.bb[3]-p.bb[1])*Hp],di=q=>q[0]>0&&q[1]>0&&q[0]<W&&q[1]<Hp;let a,r,kira=false;
 if(U.dariKoordinat){a=dari(G.loK,G.laK);const b=dari(G.loR,G.laR),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!di(a)||!di(b)||!(l>0))return null;r=[(b[0]-a[0])/l,(b[1]-a[1])/l]}
 else{kira=true;const c=[(p.awal%p.nx+.5)*p.dx,((p.awal/p.nx|0)+.5)*p.dy],J=p.jalur,q=J[Math.min(J.length-1,Math.max(4,Math.round((L+U.lb)/p.dx)))],h=[(q%p.nx+.5)*p.dx-c[0],((q/p.nx|0)+.5)*p.dy-c[1]],lh=Math.hypot(...h)||1,puncak=M(...c)+U.H,sel=Math.min(p.dx,p.dy)/2;let m=null;
  for(let i=0;i<36;i++){const s=i*Math.PI/36,v=[Math.cos(s),Math.sin(s)],w=[1,-1].map(k=>{for(let n=sel;n<=1.5*L;n+=sel)if(M(c[0]+k*n*v[0],c[1]+k*n*v[1])>=puncak)return n;return Infinity}),miring=Math.abs(v[0]*h[0]+v[1]*h[1])/lh;if(miring<.8&&(!m||w[0]+w[1]<m.w))m={w:w[0]+w[1],v,w0:w}}
  let v=m&&isFinite(m.w)?m.v:[-h[1]/lh,h[0]/lh],o=m&&isFinite(m.w)?(m.w0[0]-m.w0[1])/2:0;/* menghadap hilir, kanan = r; hilir = (r.y, −r.x) */if(v[1]*h[0]-v[0]*h[1]<0){v=[-v[0],-v[1]];o=-o}r=v;a=[c[0]+v[0]*(o-L/2),c[1]+v[1]*(o-L/2)]}
 const d=[r[1],-r[0]],t=[a[0]+r[0]*L/2,a[1]+r[1]*L/2],R0=U.lb/2+1.5*Math.max(p.dx,p.dy);let dasar=Infinity;for(let y=-R0;y<=R0;y+=p.dy/2)for(let x=-R0;x<=R0;x+=p.dx/2)dasar=Math.min(dasar,M(t[0]+x,t[1]+y));
 // elevasi rancangan yang jauh dari data elevasi peta (mis. angka contoh): gambarnya didudukkan di dasar sungai peta
 const beda=dasar-G.dasar;return{a,r,d,kira,geser:Math.abs(beda)>10?beda:0}}
// d: ringkasan hasil kartu 10.4 (wd.ht atau mk = muka waduk, rb = [lebar, tebing, jam, dasar, lubang], mulai)
function siap(R,d,G,U){if(!U||!U.siap||!d||d.air==='banjir'||!window.HidroGeometri3D)return null;const ht=d.wd&&d.wd.ht||d.mk;if(!ht||!ht.length)return null;const Z=R.G.rupa||R.G.z,nx=R.nx,ny=R.ny,B=d.rb;
 const z=(x,y)=>{x=Math.max(0,Math.min(nx-1.001,x-.5));y=Math.max(0,Math.min(ny-1.001,y-.5));const c=x|0,r=y|0,u=x-c,v=y-r,i=r*nx+c;return(Z[i]*(1-u)+Z[i+1]*u)*(1-v)+(Z[i+nx]*(1-u)+Z[i+nx+1]*u)*v};
 const t=letak(G,U,{nx,ny,dx:R.dx,dy:R.dy,bb:R.bb,awal:R.awal,jalur:R.G.jalur,z});if(!t)return null;const Rk=B?{B:B[0],z:B[1],zb:B[3],...(ada(B[4])?{lubang:B[4]}:{})}:null,mulai=B?(d.wd?d.wd.mulai:d.mulai)||0:null;
 const s0=U.R?U.R.s:U.S/2,maks=ht.reduce((m,q)=>Math.max(m,q[1]),-1e9);
 // Celah antara ujung bendungan dan tebing: elevasi sel peta (puluhan meter) sering lebih rendah dari puncak tepat di sandaran. Celahnya ditutup tebing (sayap, hanya gambar) sepanjang as
 // sampai medan setinggi puncak; terbuka = tebing setinggi itu tidak ditemukan sampai 1,2 kali panjang bendungan
 const puncak=G.puncak+t.geser,cari=k=>{const m=1.2*U.L;for(let e=0;e<=m;e+=10){const q=k<0?-e:U.L+e;if(z((t.a[0]+t.r[0]*q)/R.dx,(t.a[1]+t.r[1]*q)/R.dy)>=puncak-.5)return e?e+10:0}return Infinity},cr=[cari(-1),cari(1)],terbuka=!cr.every(isFinite),
  sayap=cr.map((w,i)=>[U.P,U.D].some(o=>o&&o.pisah&&(o.sisi==='kiri')===!i)?0:isFinite(w)?w:.6*U.L);
 return{...t,G,U,z,jalur:R.G.jalur,terbuka,sayap,nx,ny,dx:R.dx,dy:R.dy,maks,s0,mulai,lama:B?B[2]:0,kiraMuka:!(d.wd&&d.wd.ht),tengah:[(t.a[0]+t.r[0]*U.L/2)/R.dx,(t.a[1]+t.r[1]*U.L/2)/R.dy],
  // keadaan pada jam t: h muka waduk, k bagian rekahan (0–1), X bentuk rekahan
  saat(t){const k=Rk?Math.max(0,Math.min(1,(t-mulai)/this.lama)):0;return{h:pada(ht,t),k,X:k>0?PG.rekahan(Rk,k,G.puncak):null}},mati:!!(d.wd&&d.wd.mati)}}
// sel di hulu as yang bersambung dan lebih rendah dari muka air tertinggi: bidang waduk digambar di atasnya, tepinya dipotong medan
function selHulu(b){const{nx,ny,dx,dy,a,d}=b,m=b.maks+b.geser,N=nx*ny,T=new Uint8Array(N),n=(x,y)=>((x+.5)*dx-a[0])*d[0]+((y+.5)*dy-a[1])*d[1],q=[],ambil=i=>{const x=i%nx,y=i/nx|0;if(!T[i]&&n(x,y)<=0&&b.z(x+.5,y+.5)<m){T[i]=1;q.push(i)}};
 for(let k=0;k<6;k++){const c=[b.tengah[0]-d[0]*(b.U.lb/2+k*dx*.5)/dx,b.tengah[1]-d[1]*(b.U.lb/2+k*dy*.5)/dy];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const X=(c[0]|0)+x,Y=(c[1]|0)+y;if(X>=0&&Y>=0&&X<nx&&Y<ny)ambil(Y*nx+X)}}
 while(q.length){const i=q.pop(),x=i%nx;if(x)ambil(i-1);if(x<nx-1)ambil(i+1);if(i>=nx)ambil(i-nx);if(i<N-nx)ambil(i+nx)}
 return T}
// segitiga bidang waduk
function kolam(b,T=selHulu(b)){const{nx,ny}=b;
 // melebar satu sel supaya tepinya selalu masuk ke medan; sel dekat as juga ikut supaya menempel ke bendungan
 const o=[];for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++)if(T[y*nx+x]||T[y*nx+x+1]||T[y*nx+nx+x]||T[y*nx+nx+x+1]){const P=(p,q)=>[x+p+.5,y+q+.5,b.z(x+p+.5,y+q+.5)];o.push(...P(0,0),...P(1,0),...P(0,1),...P(1,0),...P(1,1),...P(0,1))}return new Float32Array(o)}
// Air hasil hitungan 2D berupa sel puluhan sampai ratusan meter yang menyebar dari satu titik, jadi di dekat bendungan gambarnya melewati tubuh dan lereng. Di sekitar bendungan
// air itu hanya digambar melebar dari tempat keluarnya (rekahan, puncak yang dilimpas, spillway, pintu); hasil hitungannya tidak diubah.
// Tempat keluar pada keadaan K: [[letak s, setengah lebar, letak n], …], paling banyak 4
function keluar(b,K){const{G,U}=b,{X,h}=K,o=[],kaki=U.bt/2+U.ml*U.H*.9;if(X&&h>X.zb+.05)o.push([b.s0,X.b/2+X.z*Math.min(h-X.zb,G.puncak-X.zb)*.5,kaki]);if(h>G.puncak)o.push([U.S/2,U.S/2,kaki]);
 if(!b.mati)for(const p of[U.P,U.D])if(p&&h>p.e+.02&&o.length<4)o.push([(p.s0+p.s1)/2,Math.max(4,(p.s1-p.s0)/2),kaki]);return o}
// bagian air 2D yang digambar (0–1) di titik peta (x, y) dalam meter; rumus yang sama dipakai shader SARING
const lunakan=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},jari=b=>b.U.L/2+4*Math.max(b.dx,b.dy);
function saring(b,L,x,y){const p=x-b.a[0],q=y-b.a[1],n=p*b.d[0]+q*b.d[1],s=p*b.r[0]+q*b.r[1],R=jari(b),r=Math.hypot(n,s-b.U.L/2);if(r>=R)return 1;let m=0;for(const[c,w,k]of L){const d=n-k;if(d>-12)m=Math.max(m,lunakan(-6,14+Math.max(0,d)*.12,w+Math.max(0,d)*.9-Math.abs(s-c)))}const t=lunakan(R*.7,R,r);return m+(1-m)*t}
const SARING=`uniform vec4 bn[4];uniform vec4 bp;uniform vec3 bq;float saring(vec2 p){if(bq.z<=0.)return 1.;p-=bp.xy;vec2 d=bp.zw;float m2=dot(d,d),n=dot(p,d)/m2,s=dot(p,vec2(-d.y,d.x))/m2,r=length(vec2(n,s-bq.x*.5));if(r>=bq.z)return 1.;float m=0.;for(int i=0;i<4;i++){if(bn[i].w<.5)continue;float e=n-bn[i].z;if(e>-12.)m=max(m,smoothstep(-6.,14.+max(0.,e)*.12,bn[i].y+max(0.,e)*.9-abs(s-bn[i].x)));}return mix(m,1.,smoothstep(bq.z*.7,bq.z,r));}`;
const TANAH=[.5,.39,.26],BETON=[.66,.68,.69];
// dinding dan dasar rekahan, dan air yang lewat, untuk satu keadaan. Titik: letak (3), terang (1, dinding rekahan) atau (buih, arah alir, lintang)
function bentuk(b,XY,K){const{G,U}=b,{X,h}=K,D=[],A=[],top=G.puncak,z0=G.dasar,hb=U.bt/2,hu=Z=>-hb-U.mh*(top-Z),hi=Z=>hb+U.ml*(top-Z),titik=(s,n,z)=>[...XY(s,n),z];
 const segi=(o,p,q,r,t,c)=>{for(const v of[p,q,r,p,r,t])o.push(v[0],v[1],v[2],...(c||v.slice(3)))};
 if(X){const atas=Math.min(top,X.atap),N=10,J=8,lebar=Z=>X.b/2+X.z*(Z-X.zb),muka=(Z0,Z1,s0,s1,gelap)=>{for(let k=0;k<J;k++){const P=(Z,s,k)=>titik(s,hu(Z)+(hi(Z)-hu(Z))*k/J,Z),c=[gelap,0,0];segi(D,P(Z0,s0,k),P(Z0,s0,k+1),P(Z1,s1,k+1),P(Z1,s1,k),c)}};
  for(let i=0;i<N;i++){const a=X.zb+(atas-X.zb)*i/N,c=X.zb+(atas-X.zb)*(i+1)/N,g=.72+.28*((i*7)%5)/5;[-1,1].forEach(q=>muka(a,c,b.s0+q*lebar(a),b.s0+q*lebar(c),g))}
  muka(X.zb,X.zb,b.s0-X.b/2,b.s0+X.b/2,.7);if(X.atap<top)muka(atas,atas,b.s0-lebar(atas),b.s0+lebar(atas),.6)}
 // pita air: S = [[n, elevasi, setengah lebar, buih]]
 const pita=(S,s)=>{let u=0;for(let i=0;i+1<S.length;i++){const p=S[i],q=S[i+1],l=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let k=0;k<6;k++){const v=(o,e,u)=>[...titik(s+o[2]*(e/3-1),o[0],o[1]),o[3],u,(e/3-1)*o[2]];segi(A,v(p,k,u),v(q,k,u+l),v(q,k+1,u+l),v(p,k+1,u))}u+=l}};
 if(X&&h>X.zb+.05){const H=Math.min(h,X.atap)-X.zb,setengah=y=>X.b/2+X.z*Math.min(y,top-X.zb),y=[.67*H,.4*H,.25*H],S=[[hu(h)-U.H*.05,h,setengah(h-X.zb),0]];if(h>X.atap)S.length=0;
  // penampang kritis (2/3 tinggi energi) di puncak, lalu menipis ke hilir; dalam airnya hanya untuk gambar
  S.push([hu(X.zb+H),X.zb+H*.98,setengah(H),.1],[-hb,X.zb+H*.8,setengah(H*.8),.35],[hb,X.zb+y[0],setengah(y[0]),.6]);const m=hi(X.zb);if(m>hb+1)S.push([m,X.zb+y[1],setengah(y[1]),.85]);
  const turun=X.zb-z0;for(let k=1;k<=5;k++){const Z=X.zb-turun*k/5;if(turun>1)S.push([hi(Z)+y[2],Z+y[2],setengah(y[2])*(1+.05*k),1])}
  const n=S[S.length-1];for(let k=1;k<=5;k++)S.push([n[0]+U.H*.45*k,z0+Math.max(y[2]*(1-.12*k),.5),n[2]*(1+.16*k),1-.14*k]);pita(S,b.s0)}
 if(h>top){const H=h-top,t=Math.max(.2,U.H*.004),sisa=X&&X.atap>=top?X.b/2+X.z*(top-X.zb):0,R=[[0,sisa?Math.max(0,b.s0-sisa):U.S],...(sisa?[[Math.min(U.S,b.s0+sisa),U.S]]:[])];
  const S=[[-hb-U.mh*.5,h+t,0],[-hb,top+H*.8+t,.2],[hb,top+H*.67+t,.6],...[1,2,3,4,5,6].map(k=>{const Z=top-U.H*k/6;return[hi(Z)+t,Z+H*.3+t,.95]})];
  R.forEach(([a,c])=>{if(c-a<1)return;const n=Math.max(2,Math.round((c-a)/U.S*24));for(let i=0;i<n;i++){const s0=a+(c-a)*i/n,s1=a+(c-a)*(i+1)/n;let u=0;for(let k=0;k+1<S.length;k++){const p=S[k],q=S[k+1],l=Math.hypot(q[0]-p[0],q[1]-p[1]),v=(s,o,u)=>[...titik(s,o[0],o[1]),o[2],u,s];segi(A,v(s0,p,u),v(s0,q,u+l),v(s1,q,u+l),v(s1,p,u));u+=l}}})}
 return{D:new Float32Array(D),A:new Float32Array(A)}}
// saluran dari kaki spillway atau pintu ke sungai (hanya gambar): pita air di atas medan peta, dari letak s menuju alur sungai di hilir bendungan. Titik sama dengan pita air di bentuk()
function saluran(b,o){const{U,G}=b,z=(n,s)=>b.z((b.a[0]+b.d[0]*n+b.r[0]*s)/b.dx,(b.a[1]+b.d[1]*n+b.r[1]*s)/b.dy)-b.geser,hb=U.bt/2,kaki=hb+U.ml*U.H,s0=(o.s0+o.s1)/2,w=Math.max(3,(o.s1-o.s0)*.4),keModel=i=>{const x=(i%b.nx+.5)*b.dx-b.a[0],y=((i/b.nx|0)+.5)*b.dy-b.a[1];return[x*b.d[0]+y*b.d[1],x*b.r[0]+y*b.r[1]]};let k=hb;/* mulai di tempat peluncurnya masuk ke medan peta */while(k<kaki&&o.e-(o.e-G.dasar)*(k-hb)/Math.max(1,kaki-hb)>z(k,s0)+1)k+=2;const J=b.jalur.map(keModel),q=J.find(p=>p[0]>k+Math.max(U.L*.35,Math.abs(s0-U.L/2)*.9))||[k+U.L*.6,U.L/2],h=(q[0]-k)*.5,A=[],N=20;
 const T=[...Array(N+1)].map((_,i)=>{const t=i/N,u=1-t;return[u*u*u*k+3*u*u*t*(k+h)+3*u*t*t*(q[0]-h*.6)+t*t*t*q[0],u*u*u*s0+3*u*u*t*s0+3*u*t*t*(s0+(q[1]-s0)*.7)+t*t*t*q[1]]});let l=0;
 const tepi=T.map((p,i)=>{const a=T[Math.max(0,i-1)],c=T[Math.min(N,i+1)],m=Math.hypot(c[0]-a[0],c[1]-a[1])||1,x=-(c[1]-a[1])/m*w,y=(c[0]-a[0])/m*w,L=[p[0]-x,p[1]-y],R=[p[0]+x,p[1]+y],e=Math.max(z(...L),z(...R),z(...p))+1.2;if(i)l+=Math.hypot(p[0]-T[i-1][0],p[1]-T[i-1][1]);const f=i<N*.6?.55:.55-1.55*(i-N*.6)/(N*.4);/* di bawah nol = memudar ke air sungai */return[[L[0],-L[1],e,f,l,-w],[R[0],-R[1],e,f,l,w]]});
 for(let i=0;i<N;i++)for(const v of[tepi[i][0],tepi[i+1][0],tepi[i+1][1],tepi[i][0],tepi[i+1][1],tepi[i][1]])A.push(...v);return A}
// tebing penutup celah di kedua ujung: penampang trapesium setinggi puncak, warna tanah berumput. 14 angka tiap titik seperti geometri-3d.js; s = −1e9 supaya tidak terpotong rekahan
const TEBING=[.42,.47,.29];
function tebing(b){const{G,U}=b,o=[],top=G.puncak,z0=G.dasar-U.H*.6,hb=U.bt/2+1;b.sayap.forEach((w,i)=>{if(!w)return;const N=Math.max(2,Math.ceil(w/12)),P=k=>{const e=k/N*w,s=i?U.L-2+e:2-e,g=k?(Math.sin(e*.11+i)+Math.sin(e*.043))*U.H*.012:0,h=top+(k?U.H*.02:0)+g,l=1.6+.09*Math.sin(e*.07+i*2),q=(n,z)=>[n,-s,z];return[q(-hb-l*(h-z0),z0),q(-hb,h),q(hb,h),q(hb+l*(h-z0),z0)]};
  const segi=(p,q,r,t)=>{for(const v of[p,q,r,p,r,t])o.push(...v,0,0,1,...TEBING,-1e9,...TEBING,1)};for(let k=0;k<N;k++){const p=P(k),q=P(k+1);for(let m=0;m<3;m++)segi(p[m],q[m],q[m+1],p[m+1])}const p=P(0);segi(p[0],p[1],p[2],p[3])});return new Float32Array(o)}
// ---------- WebGL2; dipanggil mesin peta 3D. o: {gl, program, zmin} ----------
function pasang(b,o){const{BAHAN}=window.HidroGeometri3D,warnaR=`vec3(${(window.HidroGeometri.urugan(b.G.jenis)?TANAH:BETON).map(v=>v.toFixed(2)).join()})`,{gl,program,zmin}=o,M=window.HidroGeometri3D.susun(b.G,b.U,true),B=b.U.B,ry=b.dy/b.dx;
 // ruang(): model → satuan peta. Kedalaman gambar memakai tinggi paling sedikit 0,25 kali supaya bagian yang lebih tinggi tetap di atas saat peta dilihat 2D
 const RUANG=`uniform vec2 a0,dv,rv;uniform vec2 zg;vec3 ruang(vec3 p,float e){return vec3(a0+dv*p.x-rv*p.y,(p.z*zg.x+zg.y)*e);}vec4 letak(vec3 p){vec4 q=proj(ruang(p,ex)),t=proj(ruang(p,max(ex,.25)));q.z=t.z/t.w*q.w;return q;}`;
 const SINAR='vec3 terang(vec3 c,vec3 n,float k){float l=max(dot(n,vec3(-.596,-.596,.538)),0.),u=.5+.5*n.z;c=pow(c,vec3(2.2))*(vec3(1.,.95,.86)*l*1.25*k+vec3(.42,.5,.62)*u*.75+.06);return pow(clamp(c,0.,1.),vec3(.4545));}';
 // tubuh dan bangunannya; bagian yang sudah menjadi rekahan tidak digambar: Rk = (letak s, dasar, setengah lebar dasar, tebing), atap = batas atas lubang rembesan
 const pB=program(`layout(location=0)in vec3 a;layout(location=1)in vec3 c1;layout(location=2)in float s;layout(location=3)in vec3 c2;layout(location=4)in float v;${RUANG}out vec3 A,C1,C2;out float S,V;void main(){A=a;C1=c1;C2=c2;S=s;V=v;gl_Position=letak(a);}`,
  `in vec3 A,C1,C2;in float S,V;uniform vec4 Rk;uniform float atap,ada,z0,datar,butir;uniform vec2 dv,rv;${SINAR}${BAHAN}void main(){if(ada>.5&&A.z>Rk.y&&A.z<atap&&abs(S-Rk.x)<Rk.z+Rk.w*(A.z-Rk.y))discard;if(datar>.5&&A.z<z0)discard;vec3 ax=dFdx(A),ay=dFdy(A),n=normalize(cross(ax,ay));if(n.z<0.)n=-n;vec3 w=vec3(normalize(dv)*n.x-normalize(rv)*n.y,n.z);if(w.z<0.)w=-w;o=vec4(terang(bahan(V>0.?C1:C2,A,n,butir,max(length(ax),length(ay))),normalize(w),1.),0.);}`);
 const pR=program(`layout(location=0)in vec3 a;layout(location=1)in vec3 c;${RUANG}out vec3 A,C;void main(){A=a;C=c;gl_Position=letak(a);}`,`in vec3 A,C;uniform vec2 dv,rv;uniform float butir;${SINAR}${BAHAN}void main(){vec3 ax=dFdx(A),ay=dFdy(A),n=normalize(cross(ax,ay));if(n.z<0.)n=-n;o=vec4(terang(bahan(${warnaR},A,n,butir,max(length(ax),length(ay)))*C.x,normalize(vec3(normalize(dv)*n.x-normalize(rv)*n.y,n.z)),.9),0.);}`);
 // waduk: bidang datar setinggi muka air, hanya di atas tanah yang lebih rendah dan di hulu as (as melengkung: lk = (jari-jari, tinggi busur, panjang tali, arah))
 const pW=program(`layout(location=0)in vec3 a;uniform vec2 zg;uniform float h;out vec2 p;out float t;out vec3 dn;void main(){t=a.z-h;p=vec2(a.x,a.y*${ry.toFixed(6)});dn=vec3(p,(h*zg.x+zg.y)*ex);vec4 q=proj(dn),e=proj(vec3(p,(h*zg.x+zg.y)*max(ex,.25)));q.z=e.z/e.w*q.w;gl_Position=q;}`,
  `in vec2 p;in float t;in vec3 dn;uniform vec2 a0,dv,rv;uniform float buka;uniform vec4 lk;uniform vec3 eye;uniform float opa;void main(){if(t>0.)discard;float m=dot(dv,dv);vec2 q=vec2(dot(p-a0,dv),dot(p-a0,rv))/m;float x=0.;if(lk.w!=0.){float y=q.y-lk.z*.5;x=lk.w*(sqrt(max(0.,lk.x*lk.x-y*y))-lk.x+lk.y);x*=step(abs(y),lk.z*.5);}if(q.x>x)discard;
  float f=pow(1.-max(normalize(eye-dn).z,0.),3.);vec3 c=mix(vec3(.10,.36,.52),vec3(.03,.19,.36),clamp(-t/40.,0.,1.));c=mix(c,vec3(.62,.75,.86),f*.5);c+=.10*(1.-smoothstep(0.,.8+fwidth(t),-t));float al=opa*smoothstep(0.,.4,-t);if(buka>.5)al*=1.-smoothstep(0.,lk.z*.05,abs(q.y-lk.z*.5)-lk.z*.5-buka+1.+q.x*.6);if(al<.01)discard;o=vec4(c,al);}`);
 // air yang lewat rekahan, melimpas puncak, dan di spillway: buihnya bergerak searah aliran
 const pA=program(`layout(location=0)in vec3 a;layout(location=1)in vec3 c;${RUANG}out vec3 C,A;void main(){A=a;C=c;gl_Position=letak(a);}`,
  `in vec3 A,C;uniform float waktu,sk,opa;float ac(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
  void main(){float bu=max(C.x,0.);vec2 p=vec2(C.y*.55-waktu*5.4,C.z*1.6)/sk;float n=ac(p)*.6+ac(p*2.7+3.)*.4,b=smoothstep(.75-.62*bu,1.05-.45*bu,n);vec3 c=mix(vec3(.17,.42,.58),vec3(.93,.97,.99),b);o=vec4(c,opa*mix(.94,1.,bu)*(1.+min(C.x,0.)));}`);
 const buf=(d,g)=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,d,g||gl.STATIC_DRAW);return q},vao=(q,st,L)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,q);L.forEach(([l,n,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st*4,f*4)});gl.bindVertexArray(null);return v};
 const TH=selHulu(b),KL=kolam(b,TH),TB=tebing(b),padat=new Float32Array(M.padat.length+TB.length),bB=(padat.set(M.padat),padat.set(TB,M.padat.length),buf(padat)),vB=vao(bB,14,[[0,3,0],[1,3,6],[2,1,9],[3,3,10],[4,1,13]]),vW=vao(buf(KL),3,[[0,3,0]]),bD=buf(new Float32Array(6),gl.DYNAMIC_DRAW),vD=vao(bD,6,[[0,3,0],[1,3,3]]),bA=buf(new Float32Array(6),gl.DYNAMIC_DRAW),vA=vao(bA,6,[[0,3,0],[1,3,3]]);
 // air di spillway dan pintu: hanya bagian yang ambangnya lebih rendah dari muka waduk; [letak, buih, jarak alir, lintang, ambang]
 const Kp=[];for(let i=0;i<M.air.length;i+=14)Kp.push([M.air[i],M.air[i+1],M.air[i+2],M.air[i]>M.b?.75:.15,M.air[i],M.air[i+1],M.air[i+9]]);const amb=[...new Set(Kp.map(v=>v[6]))].map(e=>{const T=Kp.filter(v=>v[6]===e);const S=[b.U.P,b.U.D].filter(o=>o&&Math.abs(o.e-e)<.001).flatMap(o=>saluran(b,o));return{e,n:T.length+S.length/6,v:vao(buf(new Float32Array([...T.flatMap(v=>v.slice(0,6)),...S])),6,[[0,3,0],[1,3,3]])}});
 /* butir dibesarkan di peta supaya arsirannya terlihat dari jarak pandang bawaan */const butir=M.butir*(window.HidroGeometri.urugan(b.G.jenis)?2.2:1.5);let kunci='',nD=0,nA=0;const f=1/b.dx,umum=u=>{gl.uniform2f(u.a0,b.a[0]*f,b.a[1]*f);gl.uniform2f(u.dv,b.d[0]*f,b.d[1]*f);gl.uniform2f(u.rv,b.r[0]*f,b.r[1]*f);gl.uniform2f(u.zg,f,(b.geser-zmin)*f)};
 // digambar sesudah medan, sebelum garis sungai; t = jam simulasi, dasar = pengisi kamera
 function gambar(t,ex,waktu,opa,dasar){const K=b.saat(t),X=K.X,k=[K.h.toFixed(3),K.k.toFixed(4)].join();if(k!==kunci){kunci=k;const s=bentuk(b,M.XY,K);nD=s.D.length/6;nA=s.A.length/6;[[bD,s.D],[bA,s.A]].forEach(([q,d])=>{gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW)})}
  gl.disable(gl.BLEND);gl.depthMask(true);dasar(pB);umum(pB.u);gl.uniform1f(pB.u.butir,butir);gl.uniform1f(pB.u.ada,X?1:0);gl.uniform1f(pB.u.z0,b.G.dasar);gl.uniform1f(pB.u.datar,ex<.2?1:0);if(X){gl.uniform4f(pB.u.Rk,b.s0,X.zb,X.b/2,X.z);gl.uniform1f(pB.u.atap,Math.min(1e6,X.atap))}gl.bindVertexArray(vB);gl.drawArrays(gl.TRIANGLES,0,padat.length/14);
  if(nD){dasar(pR);umum(pR.u);gl.uniform1f(pR.u.butir,butir);gl.bindVertexArray(vD);gl.drawArrays(gl.TRIANGLES,0,nD)}
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);dasar(pW);umum(pW.u);gl.uniform1f(pW.u.h,K.h+b.geser);gl.uniform2f(pW.u.zg,f,-zmin*f);gl.uniform1f(pW.u.buka,b.terbuka?1+Math.max(...b.sayap):0);gl.uniform4f(pW.u.lk,B?B.R:0,B?B.f:0,b.U.L,B?(b.G.cembung==='hilir'?1:-1):0);gl.uniform1f(pW.u.opa,opa);gl.bindVertexArray(vW);gl.drawArrays(gl.TRIANGLES,0,KL.length/3);
  dasar(pA);umum(pA.u);gl.uniform1f(pA.u.waktu,waktu);gl.uniform1f(pA.u.sk,Math.max(2,b.U.H*.12));gl.uniform1f(pA.u.opa,Math.max(.5,opa));if(!b.mati)for(const q of amb)if(K.h>q.e+.02){gl.bindVertexArray(q.v);gl.drawArrays(gl.TRIANGLES,0,q.n)}if(nA){gl.bindVertexArray(vA);gl.drawArrays(gl.TRIANGLES,0,nA)}
  gl.bindVertexArray(null);return K}
 // penyaring air 2D untuk shader u; TH = sel di hulu bendungan
 const isiSaring=(u,t)=>{const L=t===null?[]:keluar(b,b.saat(t)),v=new Float32Array(16);L.forEach((q,i)=>v.set([...q,1],i*4));gl.uniform4fv(u.bn,v);gl.uniform4f(u.bp,b.a[0]*f,b.a[1]*f,b.d[0]*f,b.d[1]*f);gl.uniform3f(u.bq,b.U.L,0,t===null?0:jari(b))};
 const saringDi=t=>{const L=keluar(b,b.saat(t));return(x,y)=>TH[(y|0)*b.nx+(x|0)]?0:saring(b,L,x*b.dx,y*b.dy)};
 return{gambar,isiSaring,saringDi,hulu:TH,titik:M.padat.length/14,kolam:KL.length/18}}
const API={pada,perkiraanMuka,letak,siap,selHulu,kolam,keluar,saring,SARING,saluran,tebing,bentuk,pasang};
if(typeof window!=='undefined')window.HidroBendunganPeta=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
