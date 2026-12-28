// Inti hitungan genangan 2D untuk WebAssembly SIMD; rumus sama dengan www/js/genangan-mesin.js (Bates dkk. 2010; de Almeida dkk. 2012).
// Bangun lalu salin base64-nya ke INTI di genangan-mesin.js:
// clang --target=wasm32 -O3 -msimd128 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export=langkah -Wl,--import-memory -o genangan-inti.wasm genangan-inti.c && base64 -w0 genangan-inti.wasm
#define G 9.81f
#define HM 1e-3f
#define EX __attribute__((visibility("default")))
typedef float F;typedef int I;
static inline F mx(F a,F b){return a>b?a:b;}
static inline F mn(F a,F b){return a<b?a:b;}
static inline F ab(F a){return a<0?-a:a;}
static inline F ak3(F x){union{F f;I i;}u;u.f=x;u.i=(I)((F)u.i*0.33333333f)+709921077;F y=u.f;y=(2*y+x/(y*y))*0.33333333f;return (2*y+x/(y*y))*0.33333333f;}
static void sisi(I n,const F*restrict hi,const F*restrict hj,const F*restrict zi,const F*restrict zj,const F*restrict ni,const F*restrict nj,const F*restrict li,const F*restrict lj,
 const F*restrict q,const F*restrict qa,const F*restrict qb,F*restrict a,F th,F t1,F g,F gd){
 for(I c=0;c<n;c++){F ei=zi[c]+hi[c],ej=zj[c]+hj[c],h=mx(ei,ej)-mx(zi[c],zj[c]),ok=(h>HM)?1.f:0.f;ok*=1.f-li[c]*lj[c];F hf=mx(h,HM);
  F q3=hf*hf*ak3(hf),w=(th*q[c]+t1*(qa[c]+qb[c])-g*hf*(ei-ej))/(1.f+gd*(ni[c]+nj[c])*0.5f*ab(q[c])/q3);
  F m=hf*__builtin_sqrtf(G*hf);w=mn(mx(w,-m),m);F d=w>0?hj[c]:hi[c];a[c]=d>0?w*ok:0.f;}}
// fx, fy = bagian lebar sisi yang tidak ditempati palung sungai (1 bila tidak ada sungai)
// p menunjuk susunan larik: h z n2 lt qx qy ax ay R (masing-masing (ny+2)*nx + pengaman)
EX void langkah(I nx,I ny,F*h,F*z,F*n2,F*lt,F*qx,F*qy,F*ax,F*ay,F*R,F*fx,F*fy,I*lo,I*hi,F dt,F dx,F dy,F th,double*keluar){
 F t1=(1-th)*0.5f,gx=G*dt/dx,gy=G*dt/dy,gd=G*dt,kx=dt/dx,ky=dt/dy;
 for(I r=0;r<ny;r++){if(hi[r]<lo[r])continue;I o=r*nx+lo[r],n=hi[r]-lo[r]+1;I s=lo[r]<1?1:0;I p=o+s;
  sisi(n-s,h+p,h+p-1,z+p,z+p-1,n2+p,n2+p-1,lt+p,lt+p-1,qx+p,qx+p-1,qx+p+1,ax+p,th,t1,gx,gd);
  if(r)sisi(n,h+o,h+o-nx,z+o,z+o-nx,n2+o,n2+o-nx,lt+o,lt+o-nx,qy+o,qy+o-nx,qy+o+nx,ay+o,th,t1,gy,gd);}
 for(I r=0;r<ny;r++){I o=r*nx+lo[r],n=hi[r]-lo[r]+1;F*restrict P=R+o;const F*restrict A=ax+o,*restrict B=ay+o,*restrict H=h+o,*restrict U=fx+o,*restrict V=fy+o;
  for(I c=0;c<n;c++){F k=(mx(-A[c],0)*U[c]+mx(A[c+1],0)*U[c+1])*kx+(mx(-B[c],0)*V[c]+mx(B[c+nx],0)*V[c+nx])*ky;P[c]=mn(1.f,H[c]*0.999999f/mx(k,1e-20f));}}
 for(I r=0;r<ny;r++){I o=r*nx+lo[r],n=hi[r]-lo[r]+1;F*restrict A=ax+o,*restrict B=ay+o;const F*restrict P=R+o;
  for(I c=0;c<n;c++)A[c]*=A[c]>0?P[c-1]:P[c];
  if(r)for(I c=0;c<n;c++)B[c]*=B[c]>0?P[c-nx]:P[c];}
 double out=0;
 for(I r=0;r<ny;r++){I o=r*nx+lo[r],n=hi[r]-lo[r]+1;F*restrict H=h+o,*restrict X=qx+o,*restrict Y=qy+o;const F*restrict A=ax+o,*restrict B=ay+o,*restrict L=lt+o,*restrict U=fx+o,*restrict V=fy+o;F s=0;
  for(I c=0;c<n;c++){F d=(A[c]*U[c]-A[c+1]*U[c+1])*kx+(B[c]*V[c]-B[c+nx]*V[c+nx])*ky;s+=L[c]*d;H[c]=mx(H[c]+d*(1.f-L[c]),0.f);X[c]=A[c];Y[c]=B[c];}out+=s;}
 *keluar+=out*dx*dy;}
