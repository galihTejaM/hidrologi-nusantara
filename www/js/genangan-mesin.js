// ===== Mesin genangan banjir 2D (tanpa DOM; dipakai Web Worker genangan-kerja.js dan uji Node) =====
// Persamaan inersia lokal (suku adveksi diabaikan): Bates, Horritt & Fewtrell (2010) J. Hydrol. 387;
// skema berpusat-q dengan bobot theta: de Almeida dkk. (2012) Water Resour. Res. 48, W05528, pers. 41;
// langkah waktu dt = alfa*dx/akar(g*hmaks): pers. 15.
// Grid baris dari utara. qx[i] = debit per lebar (m2/s) di sisi barat sel i (positif ke timur); qy[i] di sisi utara (positif ke selatan).
(function(akar){'use strict';
const G=9.81;
// akar pangkat tiga lewat tabel: akar3(x) = f(akar x), f(s) = s^(2/3), interpolasi linier selang 1/512 (galat relatif < 0,02% untuk x >= 1 mm)
const TB=new Float64Array(8194);for(let i=0;i<TB.length;i++)TB[i]=Math.pow(i/512,2/3);
const akar3s=s=>{const u=s*512,k=u|0;return k<8192?TB[k]+(TB[k+1]-TB[k])*(u-k):Math.pow(s,2/3)};
const AG=Math.sqrt(G);
// p: {nx,ny,dx,dy,z,n (Manning per sel),laut (1 = muka air tetap 0),sumber:[indeks sel],debit:t(detik)->m3/s,theta,alfa,h0}
// Hasil: h kedalaman kini, hm kedalaman maks (m), vm kuadrat kecepatan maks, bm kuadrat (kedalaman x kecepatan) maks, tiba (detik, -1 = tidak tiba)
function Genangan(p){
 const {nx,ny,dx,dy}=p,N=nx*ny,th=p.theta==null?0.9:p.theta,al=p.alfa||0.7,HM=1e-3;
 const LT=p.laut||new Uint8Array(N),W=p.wasm;
 // dengan inti WebAssembly, larik berada di memori modul; satu baris pengaman sebelum dan sesudah tiap larik
 let ptr=0,mem=null;if(W){ptr=65536*2;const perlu=ptr+10*4*(N+2*nx+16)+64*ny;mem=new WebAssembly.Memory({initial:Math.ceil(perlu/65536)+1})}
 const buat=(n,J)=>{if(!W)return new(J||Float32Array)(n);const a=ptr+nx*4;ptr=(a+(n+nx)*4+63)&~63;return new(J||Float32Array)(mem.buffer,a,n)};
 const z=buat(N),n2=buat(N),h=buat(N),qx=buat(N+1),qy=buat(N+nx),ax=buat(N+1),ay=buat(N+nx),LF=W?buat(N):null,RF=W?buat(N):null;z.set(p.z);if(W)LF.set(LT);
 const ekspor=W?new WebAssembly.Instance(W,{env:{memory:mem}}).exports:null;
 for(let i=0;i<N;i++){n2[i]=p.n[i]*p.n[i];if(LT[i]){if(z[i]>-3)z[i]=-3;h[i]=-z[i]}else if(p.h0)h[i]=p.h0[i]}
 const hm=new Float32Array(N),vm=new Float32Array(N),bm=new Float32Array(N),tib=new Float32Array(N).fill(-1);
 const lo=buat(ny,Int32Array),hi=buat(ny,Int32Array),kel=W?new Float64Array(mem.buffer,(ptr+7)&~7,1):null,lb=new Int32Array(ny),hb=new Int32Array(ny);
 const S={t:0,langkah:0,sel:0,masuk:0,keluar:0,batasFr:0,sisi:0,h,z,qx,qy,hm,vm,bm,tiba:tib,lo,hi,dt:0};
 const src=p.sumber||[],AS=dx*dy;
 // rentang kolom basah tiap baris (hanya di dalam rentang lama); sel laut tidak dihitung kecuali disentuh aliran
 const l0=new Int32Array(ny),h0=new Int32Array(ny);
 function rentang(awal){for(let r=0;r<ny;r++){let a=nx,b=-1;const o=r*nx,p0=l0[r]=awal?0:lo[r],p1=h0[r]=awal?nx-1:hi[r];for(let c=p0;c<=p1;c++)if(h[o+c]>0&&!LT[o+c]){if(a===nx)a=c;b=c}lo[r]=a;hi[r]=b}
  for(const i of src){const r=(i/nx)|0,c=i%nx;if(c<lo[r])lo[r]=c;if(c>hi[r])hi[r]=c}}
 function lebar(){for(let r=0;r<ny;r++){let a=lo[r],b=hi[r];if(b>=0){a--;b++}if(r>0&&hi[r-1]>=0){if(lo[r-1]<a)a=lo[r-1];if(hi[r-1]>b)b=hi[r-1]}if(r<ny-1&&hi[r+1]>=0){if(lo[r+1]<a)a=lo[r+1];if(hi[r+1]>b)b=hi[r+1]}
   lb[r]=a<0?0:a;hb[r]=b>nx-1?nx-1:b}lo.set(lb);hi.set(hb)}
 // debit lama di luar rentang basah dinolkan
 function bersih(){for(let r=0;r<ny;r++){if(h0[r]<l0[r])continue;const o=r*nx,kosong=hi[r]<lo[r],b=kosong?h0[r]+1:Math.min(lo[r],h0[r]+1),e=kosong?h0[r]+1:Math.max(hi[r]+1,l0[r]);
  for(const A of[qx,qy,ax,ay]){if(b>l0[r])A.fill(0,o+l0[r],o+b);if(e<=h0[r])A.fill(0,o+e,o+h0[r]+1)}}}
 let hmaks=0;
 function catat(){let m=0;for(let r=0;r<ny;r++){const o=r*nx;for(let i=o+lo[r],e=o+hi[r];i<=e;i++){const d=h[i];if(d>m)m=d;if(d>hm[i])hm[i]=d;if(d>=0.1){if(tib[i]<0)tib[i]=S.t;
    const c=i-o,u=(qx[i]+(c<nx-1?qx[i+1]:0))*0.5/d,v=(qy[i]+qy[i+nx])*0.5/d,s=u*u+v*v;if(s>vm[i])vm[i]=s;const b=s*d*d;if(b>bm[i])bm[i]=b}}}hmaks=m}
 rentang(true);catat();
 function isi(dt){if(src.length){const V=p.debit(S.t+dt/2)*dt;S.masuk+=V;for(const i of src)h[i]+=V/src.length/AS}}
 function maju(tAkhir){while(S.t<tAkhir-1e-9){
  if(S.langkah%4===0){rentang();lebar();bersih()}else lebar();
  if(S.langkah%8===0)catat();
  let dt=al*Math.min(dx,dy)/Math.sqrt(G*Math.max(hmaks*1.05,0.5));if(dt>30)dt=30;if(S.t+dt>tAkhir)dt=tAkhir-S.t;S.dt=dt;
  if(W){let n=0;for(let r=0;r<ny;r++)n+=hi[r]>=lo[r]?hi[r]-lo[r]+1:0;const a=x=>x.byteOffset;ekspor.langkah(nx,ny,a(h),a(z),a(n2),a(LF),a(qx),a(qy),a(ax),a(ay),a(RF),a(lo),a(hi),dt,dx,dy,th,a(kel));S.keluar=kel[0];isi(dt);S.t+=dt;S.langkah++;S.sel+=n;continue}
  const gx=G*dt/dx,gy=G*dt/dy,gd=G*dt,t1=(1-th)*0.5;let sel=0;
  // 1) debit sisi
  for(let r=0;r<ny;r++){const a=lo[r],b=hi[r];if(b<a)continue;const o=r*nx;sel+=b-a+1;
   for(let c=a<1?1:a,e=b;c<=e;c++){const i=o+c,j=i-1,hi_=h[i],hj=h[j];if((hi_<=0&&hj<=0)||(LT[i]&LT[j])){ax[i]=0;continue}
    const ei=z[i]+hi_,ej=z[j]+hj,hf=(ei>ej?ei:ej)-(z[i]>z[j]?z[i]:z[j]);
    if(hf<=HM){ax[i]=0;continue}const q=qx[i],k=(n2[i]+n2[j])*0.5,rs=Math.sqrt(hf),q3=hf*hf*akar3s(rs);
    let w=(th*q+t1*(qx[i-1]+qx[i+1])-gx*hf*(ei-ej))/(1+gd*k*(q<0?-q:q)/q3);
    const m=hf*rs*AG;if(w>m){w=m;S.batasFr++}else if(w<-m){w=-m;S.batasFr++}ax[i]=w>0?(hj>0?w:0):hi_>0?w:0}
   if(r>0)for(let c=a,e=b;c<=e;c++){const i=o+c,j=i-nx,hi_=h[i],hj=h[j];if((hi_<=0&&hj<=0)||(LT[i]&LT[j])){ay[i]=0;continue}
    const ei=z[i]+hi_,ej=z[j]+hj,hf=(ei>ej?ei:ej)-(z[i]>z[j]?z[i]:z[j]);
    if(hf<=HM){ay[i]=0;continue}const q=qy[i],k=(n2[i]+n2[j])*0.5,rs=Math.sqrt(hf),q3=hf*hf*akar3s(rs);
    let w=(th*q+t1*(qy[i-nx]+qy[i+nx])-gy*hf*(ei-ej))/(1+gd*k*(q<0?-q:q)/q3);
    const m=hf*rs*AG;if(w>m){w=m;S.batasFr++}else if(w<-m){w=-m;S.batasFr++}ay[i]=w>0?(hj>0?w:0):hi_>0?w:0}}
  // 2) air yang keluar dari satu sel tidak boleh melebihi isinya (kedalaman tidak pernah negatif, volume tetap)
  const kx=dt/dx,ky=dt/dy;
  for(let r=0;r<ny;r++){const o=r*nx;for(let i=o+lo[r],e=o+hi[r];i<=e;i++){const d=h[i];if(d<=0)continue;const c=i-o,w=ax[i],s=ay[i],E=c<nx-1?ax[i+1]:0,T=ay[i+nx];
    const k=((w<0?-w:0)+(E>0?E:0))*kx+((s<0?-s:0)+(T>0?T:0))*ky;if(k>d){const f=d/k*0.999999;if(w<0)ax[i]=w*f;if(E>0)ax[i+1]=E*f;if(s<0)ay[i]=s*f;if(T>0)ay[i+nx]=T*f}}}
  // 3) kekekalan volume
  for(let r=0;r<ny;r++){const o=r*nx;for(let i=o+lo[r],e=o+hi[r];i<=e;i++){const c=i-o;const E=c<nx-1?ax[i+1]:0;let d=h[i]+(ax[i]-E)*kx+(ay[i]-ay[i+nx])*ky;
    if(LT[i]){S.keluar+=(d+z[i])*AS;d=-z[i]}else if(d<0){S.sisi+=d*AS;d=0}h[i]=d;qx[i]=ax[i];qy[i]=ay[i]}}
  isi(dt);
  S.t+=dt;S.langkah++;S.sel+=sel}catat()}
 S.maju=maju;S.periksaUlang=()=>rentang(true);S.volume=()=>{let s=0;for(let i=0;i<N;i++)if(!(LT[i]))s+=h[i];return s*AS};
 return S}
// interpolasi linier hidrograf {t (detik), q}
function debitDari(t,q){let k=0;return x=>{if(x<=t[0])return q[0];if(x>=t[t.length-1])return q[q.length-1];if(t[k]>x)k=0;while(t[k+1]<x)k++;return q[k]+(q[k+1]-q[k])*(x-t[k])/(t[k+1]-t[k])}}
// ---------- bingkai animasi: kedalaman uint8 (skala akar, H = kedalaman penuh) dan kecepatan int8 (skala akar, 20 m/s) tiap 2 sel ----------
function bingkai(S,G,H){const {nx,ny}=G,N=nx*ny,d=new Uint8Array(N),nvx=nx>>1,nvy=ny>>1,v=new Int8Array(nvx*nvy*2);let n=0;
 for(let i=0;i<N;i++){const h=S.h[i];if(G.laut[i]||h<0.05)continue;if(h>=0.1)n++;d[i]=Math.max(1,Math.min(255,Math.round(Math.sqrt(h/H)*255)))}
 const kod=w=>{const a=Math.min(127,Math.round(Math.sqrt(Math.abs(w)/20)*127));return w<0?-a:a};
 for(let r=0;r<nvy;r++)for(let c=0;c<nvx;c++){let u=0,w=0,m=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++){const R=r*2+a,C=c*2+b,i=R*nx+C,h=S.h[i];if(h<0.1||G.laut[i])continue;const x=(S.qx[i]+(C<nx-1?S.qx[i+1]:0))/2,y=(S.qy[i]+S.qy[i+nx])/2;u+=x;w+=y;m+=h}
  if(m>0){v[(r*nvx+c)*2]=kod(u/m);v[(r*nvx+c)*2+1]=kod(w/m)}}
 return{d,v,luas:n*G.dx*G.dy/1e6}}
function perekam(S,G,s){const H=s.H||36,M=Math.round(s.akhir/s.sel)+1,F=[],luas=[];let j=0;return{H,M,F,luas,nvx:G.nx>>1,nvy:G.ny>>1,langkah(){if(j>=M)return false;S.maju(j*s.sel);const b=bingkai(S,G,H);F.push(b);luas.push(+b.luas.toFixed(2));j++;return j<M}}}
// inti hitungan WebAssembly SIMD (4,5 KB) dalam base64; sumber dan cara membangun: tools/wasm/genangan-inti.c
const INTI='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';
const API={Genangan,debitDari,akar3s,perekam,bingkai,INTI};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroGenangan=API;
})(typeof self!=='undefined'?self:this);
