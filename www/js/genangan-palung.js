// ===== Palung sungai di dalam sel untuk genangan 2D di hilir bendungan (tanpa DOM; dipakai genangan-medan.js, genangan-mesin.js, dan uji Node) =====
// Sel hitungan (±60–120 m) memakai elevasi rata-rata, jadi sungai yang lebih sempit atau tidak tepat di dalam selnya kehilangan palungnya dan air berhenti
// di dataran sebelum sampai laut. Di sini sungai punya lebar, kedalaman, dan panjang sendiri di dalam sel (Neal, Schumann & Bates, 2012, Water Resour. Res. 48, W11506).
// Letak, lebar, dan muka air sungai dibaca dari DEM. Dasar sungai tidak ada di DEM: tanpa data ukur dasar = muka air sungai di DEM (palung paling dangkal),
// dan untuk waktu tiba tercepat palungnya dianggap tepat mengalirkan debit 2 tahun (debit penuh tebing, sama dengan kartu hulu bendungan) menurut Manning.
(function(akar){'use strict';
const G=9.81,HM=1e-3,N0=.04,SMIN=1e-4;// n Manning sungai alam (Chow, 1959: berkelok, ada lubuk dan gosong); kemiringan terkecil yang dipakai rumus kedalaman
const jepit=(v,a,b)=>v<a?a:v>b?b:v,median=a=>{const b=Float64Array.from(a).sort(),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:0};
// kedalaman normal Manning penampang persegi selebar w (m) untuk debit Q (m³/s) dan kemiringan S
function normal(Q,w,S,n=N0){if(!(Q>0))return 0;const s=Math.sqrt(Math.max(SMIN,S));let y=1;for(let k=0;k<60;k++){const R=w*y/(w+2*y);y=Math.pow(Q*n/(w*s)*Math.pow(y/R,2/3),.6)}return y}
// ---------- letak dan ukuran palung ----------
// A = HidroAlurSungai.alurDem (jalur sungai 1″ dari bendungan, petak airnya S, dan muka airnya), z1 = elevasi 1″ sesudah koreksi, k = sel 1″ per sel hitungan,
// K = {nx, ny, dx, dy, z (rata-rata sel), laut (1 = laut atau tepi kisi)}, hilir(sel) = jalur sel ke laut atau tepi.
// Hasil: i (sel, 4 arah), h (simpul hilir, −1 = ujung), L, w, muka, tebing, s (kemiringan), jarak (m dari bendungan); null bila sungainya tidak terbaca
function susun(A,z1,k,K,hilir){const{J,S,muka,nx}=A,n=J.length;if(n<8)return null;const halus=(B,r)=>B.map((_,q)=>{let s=0,m=0;const e=Math.min(r,q,B.length-1-q);for(let t=q-e;t<=q+e;t++){s+=B[t];m++}return s/m});
 const x=halus(J.map(i=>i%nx+.5),3),y=halus(J.map(i=>(i/nx|0)+.5),3),d=x.map((_,q)=>q?Math.hypot((x[q]-x[q-1])*A.dx,(y[q]-y[q-1])*A.dy):0);
 // lebar setempat = luas petak air DEM yang terdekat ke ruas ±20 titik ÷ panjang ruas itu
 const P=new Float64Array(n);{const kotak=new Map(),kk=(r,c)=>(r>>3)*65536+(c>>3);for(let q=0;q<n;q++){const a=kk(y[q]|0,x[q]|0);if(!kotak.has(a))kotak.set(a,[]);kotak.get(a).push(q)}
  for(let i=0;i<S.length;i++)if(S[i]){const r=i/nx|0,c=i%nx;let b=-1,m=Infinity;for(let v=-8;v<=8;v+=8)for(let u=-8;u<=8;u+=8)for(const q of kotak.get(kk(r+v,c+u))||[]){const e=(x[q]-c-.5)**2+(y[q]-r-.5)**2;if(e<m){m=e;b=q}}if(b>=0)P[b]++}}
 const lebar=J.map((_,q)=>{let a=0,l=0;for(let t=Math.max(0,q-20);t<=Math.min(n-1,q+20);t++){a+=P[t];l+=d[t]}return jepit(a*A.dx*A.dy/Math.max(l,1),20,400)});
 // garis sungai → sel hitungan yang bersambung 4 arah; m = muka air terendah di sel itu
 let U=[];const taruh=(r,c,m,w,l,j)=>{const i=r*K.nx+c,e=U[U.length-1];if(e&&e.i===i){e.L+=l;e.w+=w;e.n++;e.m=Math.min(e.m,m)}else U.push({i,L:l,w,n:1,m,j})},sambung=(r,c,...o)=>{const e=U[U.length-1];if(e){const a=e.i/K.nx|0,b=e.i%K.nx;if(a!==r&&b!==c)taruh(r,b,o[0],o[1],0,o[3])}taruh(r,c,...o)};
 let D=0;for(let q=0;q<n;q++){const s=q?Math.max(1,Math.ceil(d[q]/10)):1;for(let t=1;t<=s;t++){const u=q?t/s:0,p=q?q-1:0;D+=q?d[q]/s:0;sambung(jepit((y[p]+(y[q]-y[p])*u)/k|0,0,K.ny-1),jepit((x[p]+(x[q]-x[p])*u)/k|0,0,K.nx-1),muka[q],lebar[q],q?d[q]/s:0,D)}}
 // sungai yang belum menyentuh laut atau tepi kisi diteruskan lewat jalur air
 const e=U[U.length-1];if(!U.some(u=>K.laut[u.i]))for(const i of hilir(e.i).slice(1)){const a=U[U.length-1].i,l=Math.hypot((i%K.nx-a%K.nx)*K.dx,((i/K.nx|0)-(a/K.nx|0))*K.dy);D+=l;sambung(i/K.nx|0,i%K.nx,e.m,e.w/e.n,l,D)}
 // sel yang dilewati dua kali (kelokan di dalam satu sel): putarannya dibuang
 {const V=[],ke=new Map();for(const u of U){const p=ke.get(u.i);if(p===undefined){ke.set(u.i,V.length);V.push(u);continue}let l=u.L;while(V.length>p+1){const v=V.pop();ke.delete(v.i);l+=v.L}V[p].L+=l;V[p].m=Math.min(V[p].m,u.m)}U=V}
 const akhir=U.findIndex(u=>K.laut[u.i]);if(akhir>=0)U.length=akhir+1;const N=U.length;if(N<4)return null;
 for(let a=1;a<N;a++)U[a].m=Math.min(U[a].m,U[a-1].m);
 // panjang tiap ruas paling sedikit setengah sel, lalu disamakan lagi supaya panjang seluruh sungai tetap
 const L=Float32Array.from(U,u=>Math.max(u.L,.5*Math.min(K.dx,K.dy))),asli=U.reduce((a,u)=>a+u.L,0),kira=L.reduce((a,v)=>a+v,0);for(let a=0;a<N;a++)L[a]*=asli/kira;
 const jarak=Float32Array.from(U,u=>u.j),s=Float32Array.from(U,(_,a)=>{let p=a,q=a;while(p>0&&jarak[a]-jarak[p]<2000)p--;while(q<N-1&&jarak[q]-jarak[a]<2000)q++;return Math.max(SMIN,(U[p].m-U[q].m)/Math.max(1,jarak[q]-jarak[p]))});
 // tinggi tebing = rata-rata tanah di sel itu tanpa petak sungainya
 const tebing=Float32Array.from(U,u=>{const r=u.i/K.nx|0,c=u.i%K.nx;let a=0,m=0;for(let v=0;v<k;v++)for(let q=0;q<k;q++){const i=(r*k+v)*nx+c*k+q;if(!S[i]){a+=z1[i];m++}}return Math.max(u.m,m?a/m:K.z[u.i])});
 return{i:Int32Array.from(U,u=>u.i),h:Int32Array.from(U,(_,a)=>a<N-1?a+1:-1),L,w:Float32Array.from(U,u=>u.w/u.n),muka:Float32Array.from(U,u=>u.m),tebing,s,jarak}}
// ---------- kedalaman ----------
// Kedalaman dihitung dari tebing. o = {ukur (m, kedalaman terukur), q2 (m³/s, penuh tebing), q0 (m³/s, debit sungai awal)}. Muka air di DEM dianggap muka air saat debit q0,
// jadi dasar paling dangkal = muka air itu dikurangi kedalaman normal q0.
// Tebing tiap sel naik turun, jadi yang dibandingkan adalah tinggi tebing median ±2 km; kekurangannya digali di bawah muka air DEM. Hasil: D per simpul
function dalam(U,o={}){const n=U.i.length,t=Array.from(U.tebing,(v,a)=>v-U.muka[a]),D=new Float32Array(n);
 for(let a=0;a<n;a++){let g=0;if(o.ukur>0||o.q2>0){const B=[];for(let q=a;q>=0&&U.jarak[a]-U.jarak[q]<2000;q--)B.push(t[q]);for(let q=a+1;q<n&&U.jarak[q]-U.jarak[a]<2000;q++)B.push(t[q]);g=Math.max(0,(o.ukur>0?o.ukur:normal(o.q2,U.w[a],U.s[a]))-median(B))}D[a]=Math.max(.05,t[a]+Math.max(g,normal(o.q0,U.w[a],U.s[a],U.n?U.n[a]:N0)))}return D}
// ---------- hitungan palung ----------
// Muka air di sepanjang sungai diselesaikan implisit (tridiagonal), sama dengan sungai di hulu-mesin.js. b = kedalaman di atas tebing (larik h mesin 2D).
// p = {U, D, n (satu nilai atau per simpul), b, z (tebing, per sel), dx, dy, laut (1 = ujungnya di laut, muka air 0), naik (m, pasang tertinggi: dasar di laut dibuat sedalam itu di bawah muara supaya tidak menjadi ambang), Q0,
// batas (opsional) = {S, muka}: ujungnya garis keluar (garis-batas.js); muka air di sana sejajar kemiringan S, atau tetap setinggi muka (m)}
function Palung(p){const{U,D,b,z,dx,dy}=p,n=U.i.length,A=dx*dy,F=()=>new Float64Array(n),kn=typeof p.n==='object'?Float64Array.from(p.n):F().fill(p.n||N0),V=F(),hc=F(),Q=F(),e=F(),ou=F(),C=F(),dg=F(),rh=F(),zc=F(),vb=F(),ao=F(),y0=F(),ci=U.i,w=U.w,L=U.L,ujung=n-1;
 for(let a=0;a<n;a++){zc[a]=z[ci[a]]-D[a];vb[a]=w[a]*L[a]*D[a];ao[a]=Math.max(A,w[a]*L[a])}
 // ujung sungai: muka air laut 0, atau jatuh bebas bila sungai keluar lewat tepi kisi
 zc[ujung]=p.laut?Math.min(zc[ujung-1]-(p.naik||0),-.5):zc[ujung-1]-1;const BT=p.batas||null;if(BT)zc[ujung]=zc[ujung-1]-BT.S*L[ujung-1];let ve=p.laut?-zc[ujung]*w[ujung]*L[ujung]:0;vb[ujung]=Infinity;
 // taksiran keadaan awal: kedalaman normal untuk debit awal Q0; lubuk di dasar sungai terisi sampai ambang hilirnya dan hilir sungai sampai muka laut
 {let ambang=p.laut?0:BT&&BT.muka!==null?BT.muka:-Infinity;for(let a=ujung-1;a>=0;a--){ambang=Math.max(ambang,zc[a]);V[a]=Math.min(D[a],Math.max(normal(p.Q0,w[a],U.s[a],kn[a]),p.Q0>0||ambang===0||BT?ambang-zc[a]:0))*w[a]*L[a]}}V[ujung]=ve;
 const S={V,Q,D,Q0:p.Q0||0,awal:0,keluar:0};S.volume=()=>{let v=0;for(let a=0;a<ujung;a++)v+=V[a];return v};
 S.muka=a=>V[a]<=vb[a]?zc[a]+V[a]/(w[a]*L[a]):zc[a]+D[a]+(V[a]-vb[a])/ao[a];S.kedalaman=a=>S.muka(a)-zc[a];S.naik=a=>S.kedalaman(a)-y0[a];
 S.laju=a=>{if(a===ujung)return 0;const f=Math.max(e[a],e[a+1])-Math.max(zc[a],zc[a+1]);return f>.02?Q[a]/((w[a]+w[a+1])/2*f):0};
 // kedalaman di luar garis keluar sama dengan di simpul terakhir, jadi muka airnya turun sebesar S: alirannya menjadi normal
 const luar=()=>{ve=V[ujung]=Math.max(0,BT.muka===null?S.kedalaman(ujung-1):BT.muka-zc[ujung])*w[ujung]*L[ujung]};
 S.maju=dt=>{if(BT)luar();for(let a=0;a<n;a++){const v=V[a]=a===ujung?V[a]:Math.max(0,V[a]+(b[ci[a]]-hc[a])*A),l=w[a]*L[a],k=v<=vb[a];e[a]=k?zc[a]+v/l:zc[a]+D[a]+(v-vb[a])/ao[a];dg[a]=k?l:ao[a];rh[a]=C[a]=ou[a]=0}
  for(let a=0;a<ujung;a++){const j=a+1,hf=Math.max(e[a],e[j])-Math.max(zc[a],zc[j]);if(hf<=HM){Q[a]=0;continue}
   const l=(w[a]+w[j])/2,nn=(kn[a]+kn[j])/2,s=l*hf,r=s/(l+2*Math.min(hf,D[a])),c=G*s*dt/L[a],v=Q[a]-c*(e[j]-e[a]),B=2/(1+Math.sqrt(1+4*G*dt*nn*nn*Math.abs(v)/(s*r*Math.cbrt(r))));
   Q[a]=v*B;C[a]=c*B;const x=dt*c*B,q=dt*v*B;dg[a]+=x;dg[j]+=x;rh[a]-=q;rh[j]+=q}
  for(let a=0;a<ujung;a++){const x=dt*C[a]/dg[a];dg[a+1]-=x*dt*C[a];rh[a+1]+=x*rh[a]}
  rh[ujung]=0;for(let a=ujung-1;a>=0;a--)rh[a]=(rh[a]+dt*C[a]*rh[a+1])/dg[a];
  for(let a=0;a<ujung;a++){if(C[a]<=0)continue;const j=a+1,hf=Math.max(e[a],e[j])-Math.max(zc[a],zc[j]),x=(w[a]+w[j])/2*hf*Math.sqrt(G*hf);let u=jepit(Q[a]+C[a]*(rh[a]-rh[j]),-x,x);if((u>0?V[a]:V[j])<=0)u=0;Q[a]=u;if(u>0)ou[a]+=u;else ou[j]-=u}
  for(let a=0;a<n;a++)ou[a]=Math.min(1,V[a]*.999999/Math.max(ou[a]*dt,1e-12));
  for(let a=0;a<ujung;a++){Q[a]*=Q[a]>0?ou[a]:ou[a+1];const d=Q[a]*dt;V[a]-=d;V[a+1]+=d}
  S.keluar+=V[ujung]-ve;V[ujung]=ve;for(let a=0;a<ujung;a++)b[ci[a]]=hc[a]=V[a]>vb[a]?(V[a]-vb[a])/ao[a]:0;
  // yang tersimpan di larik h berketelitian tunggal, jadi pembandingnya juga dibaca dari sana
  for(let a=0;a<ujung;a++)hc[a]=b[ci[a]]};
 // sungai dijalankan dulu dengan debit tetap Q0 sampai muka airnya tenang, supaya kenaikan air di hitungan hanya berasal dari banjirnya
 const asli=b.slice(),tenangkan=(dt,K)=>{for(let k=0,m=1;k<K&&m>1e-4;k++){if(k%60===0){m=0;for(let a=0;a<ujung;a++){const y=S.kedalaman(a);m=Math.max(m,Math.abs(y-y0[a]));y0[a]=y}if(!k)m=1}V[0]+=(p.Q0||0)*dt;S.maju(dt)}};tenangkan(60,4320);
 // dengan penampang isian, langkah 60 detik bisa berayun di ruas pendek yang curam; diteruskan dengan langkah sebesar hitungan utama
 if(U.isian)tenangkan(10,4320);
 b.set(asli);for(let a=0;a<ujung;a++){V[a]=Math.min(V[a],vb[a]);hc[a]=b[ci[a]];y0[a]=S.kedalaman(a)}S.keluar=0;S.awal=S.volume();
 // pasang surut (lihat S.geser dan S.salin di genangan-mesin.js)
 S.geser=d=>{for(let a=0;a<ujung;a++)zc[a]-=d;S.geserke+=d};S.geserke=0;
 S.salin=A=>{S.geser(A.geserke-S.geserke);V.set(A.V);Q.set(A.Q);for(let a=0;a<ujung;a++)hc[a]=b[ci[a]];S.keluar=0};
 return S}
// bagian lebar tiap sisi sel yang tidak ditempati sungai (bantaran saja); fx, fy berisi 1 di sisi lain
function sisa(U,nx,dx,dy,fx,fy){for(let a=0;a+1<U.i.length;a++){const i=U.i[a],j=U.i[a+1],d=j-i,s=q=>Math.max(0,1-U.w[a]/q);if(d===-1)fx[i]=s(dy);else if(d===1)fx[j]=s(dy);else if(d===-nx)fy[i]=s(dx);else if(d===nx)fy[j]=s(dx)}}
const API={N0,normal,susun,dalam,Palung,sisa};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroPalung=API;
})(typeof self!=='undefined'?self:this);
