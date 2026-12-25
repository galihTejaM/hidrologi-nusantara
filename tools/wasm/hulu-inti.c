// Inti hitungan banjir 2D di hulu bendungan untuk WebAssembly SIMD; rumus sama dengan www/js/hulu-mesin.js
// (Bates dkk. 2010 untuk lereng dan bantaran; Neal dkk. 2012 untuk sungai selebar w di dalam sel).
// Bangun lalu salin base64-nya ke INTI di hulu-mesin.js:
// clang --target=wasm32 -O3 -msimd128 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export=lereng -Wl,--export=alur -Wl,--import-memory -o hulu-inti.wasm hulu-inti.c && base64 -w0 hulu-inti.wasm
#define G 9.81f
#define HM 1e-3f
#define EX __attribute__((visibility("default")))
typedef float F;typedef int I;
static inline F mx(F a,F b){return a>b?a:b;}
static inline F mn(F a,F b){return a<b?a:b;}
static inline F ab(F a){return a<0?-a:a;}
static inline F ak3(F x){union{F f;I i;}u;u.f=x;u.i=(I)((F)u.i*0.33333333f)+709921077;F y=u.f;y=(2*y+x/(y*y))*0.33333333f;return (2*y+x/(y*y))*0.33333333f;}
// gesekan diselesaikan implisit penuh, q(1 + k|q|) = v, jadi q = 2v / (1 + √(1 + 4k|v|)): tidak berayun di lapisan air tipis
static void sisi(I n,const F*restrict hi,const F*restrict hj,const F*restrict zi,const F*restrict zj,const F*restrict ni,const F*restrict nj,const F*restrict q,F*restrict a,F g,F gd){
 for(I c=0;c<n;c++){F ei=zi[c]+hi[c],ej=zj[c]+hj[c],h=mx(ei,ej)-mx(zi[c],zj[c]),ok=h>HM?1.f:0.f,hf=mx(h,HM);
  F v=q[c]-g*hf*(ei-ej),w=2*v/(1.f+__builtin_sqrtf(1.f+2*gd*(ni[c]+nj[c])*ab(v)/(hf*hf*ak3(hf)))),m=hf*__builtin_sqrtf(G*hf);w=mn(mx(w,-m),m);F d=w>0?hj[c]:hi[c];a[c]=d>0?w*ok:0.f;}}
// satu langkah di lereng dan bantaran; fx, fy = bagian lebar sisi yang tidak ditempati sungai; p = hujan (m) di sel DAS
EX F lereng(I nx,I ny,F*h,F*z,F*n2,F*qx,F*qy,F*ax,F*ay,F*R,F*fx,F*fy,F*das,I*lo,I*hi,F dt,F dx,F dy,F p){
 F gx=G*dt/dx,gy=G*dt/dy,gd=G*dt,kx=dt/dx,ky=dt/dy,mk=0;
 for(I r=0;r<ny;r++){if(hi[r]<lo[r])continue;I o=r*nx+lo[r],n=hi[r]-lo[r]+1,s=lo[r]<1?1:0,q=o+s;
  sisi(n-s,h+q,h+q-1,z+q,z+q-1,n2+q,n2+q-1,qx+q,ax+q,gx,gd);if(r)sisi(n,h+o,h+o-nx,z+o,z+o-nx,n2+o,n2+o-nx,qy+o,ay+o,gy,gd);}
 for(I r=0;r<ny;r++){I o=r*nx+lo[r],n=hi[r]-lo[r]+1;F*restrict P=R+o;const F*restrict A=ax+o,*restrict B=ay+o,*restrict H=h+o,*restrict X=fx+o,*restrict Y=fy+o;
  for(I c=0;c<n;c++){F k=(mx(-A[c],0)*X[c]+mx(A[c+1],0)*X[c+1])*kx+(mx(-B[c],0)*Y[c]+mx(B[c+nx],0)*Y[c+nx])*ky;P[c]=mn(1.f,H[c]*0.999999f/mx(k,1e-20f));}}
 for(I r=0;r<ny;r++){I o=r*nx+lo[r],n=hi[r]-lo[r]+1;F*restrict A=ax+o,*restrict B=ay+o;const F*restrict P=R+o;
  for(I c=0;c<n;c++)A[c]*=A[c]>0?P[c-1]:P[c];if(r)for(I c=0;c<n;c++)B[c]*=B[c]>0?P[c-nx]:P[c];}
 for(I r=0;r<ny;r++){I o=r*nx+lo[r],n=hi[r]-lo[r]+1;F*restrict H=h+o,*restrict Q=qx+o,*restrict T=qy+o;const F*restrict A=ax+o,*restrict B=ay+o,*restrict X=fx+o,*restrict Y=fy+o,*restrict M=das+o;
  for(I c=0;c<n;c++){F d=H[c]+(A[c]*X[c]-A[c+1]*X[c+1])*kx+(B[c]*Y[c]-B[c+nx]*Y[c+nx])*ky+p*M[c];d=mx(d,0.f);H[c]=d;mk=mx(mk,d);Q[c]=A[c];T[c]=B[c];}}
 return mk;}
// satu langkah di sungai; muka airnya implisit (semi-implisit, Casulli 1990), jadi tidak ikut dibatasi syarat Courant dan tidak berayun di ruas curam.
// Sungai bercabang seperti pohon dan simpulnya urut dari hulu (hl[a] > a), jadi persamaannya selesai dengan sekali sapuan ke hilir dan sekali ke hulu.
// Simpul a: sel ci, simpul hilir hl (-1 = titik keluar), panjang L, lebar w, dasar zc, volume penuh vb, luas di atas tebing ao,
// ks = 0,32 S^0,38 (Jarrett, 1984), T = R^-0,16 untuk R 0,15-2,1 m (257 titik), nm = n terkecil, kn = pengali n. V = volume air, hc = kedalaman di atas tebing sesudah langkah lalu
EX F alur(I na,const I*ci,const I*hl,F*h,F*V,F*hc,F*Q,F*e,F*ou,F*C,F*dg,F*rh,const F*L,const F*w,const F*zc,const F*D,const F*vb,const F*ao,const F*ks,const F*T,F nm,F kn,F A,F dt,double*kel){
 F mk=0;for(I a=0;a<na;a++){F v=mx(0,V[a]+(h[ci[a]]-hc[a])*A),l=w[a]*L[a];V[a]=v;e[a]=v<=vb[a]?zc[a]+v/l:zc[a]+D[a]+(v-vb[a])/ao[a];dg[a]=v<=vb[a]?l:ao[a];rh[a]=0;C[a]=0;ou[a]=0;mk=mx(mk,e[a]-zc[a]);}
 for(I a=0;a<na;a++){I b=hl[a];if(b<0)continue;F hf=mx(e[a],e[b])-mx(zc[a],zc[b]);if(hf<=HM){Q[a]=0;continue;}
  F S=(w[a]+w[b])*0.5f*hf,R=S/((w[a]+w[b])*0.5f+2*mn(hf,mx(D[a],0))),x=(mn(2.1f,mx(.15f,R))-.15f)*131.2820513f;I k=(I)x;k=k>255?255:k;F n=mx(nm,ks[a]*(T[k]+(T[k+1]-T[k])*(x-k)))*kn;
  F c=G*S*dt/L[a],v=Q[a]-c*(e[b]-e[a]),B=2/(1+__builtin_sqrtf(1+4*G*dt*n*n*ab(v)/(S*R*ak3(R))));Q[a]=v*B;C[a]=c*B;F o=dt*c*B,q=dt*v*B;dg[a]+=o;dg[b]+=o;rh[a]-=q;rh[b]+=q;}
 for(I a=0;a<na;a++){I b=hl[a];if(b<0)continue;F m=dt*C[a]/dg[a];dg[b]-=m*dt*C[a];rh[b]+=m*rh[a];}
 for(I a=na-1;a>=0;a--){I b=hl[a];rh[a]=b<0?0:(rh[a]+dt*C[a]*rh[b])/dg[a];}
 for(I a=0;a<na;a++){I b=hl[a];if(b<0||C[a]<=0)continue;F hf=mx(e[a],e[b])-mx(zc[a],zc[b]),m=(w[a]+w[b])*0.5f*hf*__builtin_sqrtf(G*hf),u=mn(mx(Q[a]+C[a]*(rh[a]-rh[b]),-m),m);if((u>0?V[a]:V[b])<=0)u=0;Q[a]=u;if(u>0)ou[a]+=u;else ou[b]-=u;}
 for(I a=0;a<na;a++)ou[a]=mn(1.f,V[a]*0.999999f/mx(ou[a]*dt,1e-12f));
 for(I a=0;a<na;a++){I b=hl[a];if(b<0)continue;Q[a]*=Q[a]>0?ou[a]:ou[b];F d=Q[a]*dt;V[a]-=d;V[b]+=d;}
 for(I a=0;a<na;a++){if(hl[a]<0){*kel+=V[a];V[a]=0;}F x=V[a]>vb[a]?(V[a]-vb[a])/ao[a]:0.f;h[ci[a]]=x;hc[a]=x;}
 return mk;}
