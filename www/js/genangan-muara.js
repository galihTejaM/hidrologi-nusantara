// ===== Muara dan muka laut untuk genangan 2D di hilir bendungan (tanpa DOM; dipakai Web Worker genangan-kerja.js dan uji Node) =====
// 1. pasangSurut: muka laut yang bukan 0 atau berubah menurut waktu. Di mesin muka laut tetap 0, jadi datumnya yang digeser: elevasi darat = z − muka laut.
//    Sebelum banjir dihitung, pasang surut dijalankan 24 jam supaya pantai rendah terisi dulu. Hitungan kedua tanpa banjir berjalan bersama sebagai acuan,
//    jadi tanah yang basah hanya karena pasang tidak tercatat sebagai genangan banjir.
// 2. kipas: gambar sebaran air banjir di laut. Hanya ilustrasi: tidak masuk luas, kedalaman, tabel, unduhan GeoTIFF, atau laporan.
(function(akar){'use strict';
const JEDA=600,AWAL=86400;// detik: selang geser datum dan lama putaran awal
// buat(acuan) = mesin baru; acuan undefined = hitungan tanpa banjir. eta(t) = muka laut (m) pada detik t dari awal simulasi (mulai −24 jam); tetap = true bila tidak berubah
function pasangSurut(buat,eta,tetap){const A=buat(),pas=t=>eta(tetap?0:t);let e=pas(JEDA/2-AWAL);A.geser(e);
 const geser=(t,...M)=>{const d=pas(t+JEDA/2)-e;if(d){for(const m of M)m.geser(d);e+=d}};for(let t=-AWAL;t<0;t+=JEDA){A.maju(t+JEDA+AWAL);geser(t+JEDA,A)}
 const S=buat(A);S.salin(A);const maju=S.maju,mula=S.volume(),k0=A.keluar,v0=S.volume;
 S.maju=t=>{while(S.t<t-1e-6){const b=(Math.floor(S.t/JEDA+1e-6)+1)*JEDA,s=Math.min(t,b);if(!tetap)A.maju(s+AWAL);maju(s);if(s===b)geser(s,A,S)}};
 S.volume=()=>v0()-mula;// air dari darat ke laut tanpa bolak-baliknya pasang; q0 = debit sungai awal
 S.keLaut=q0=>S.keluar-(tetap?0:A.keluar-k0-q0*S.t);return S}
// pasangan [sel laut, sel darat di sebelahnya, …] untuk masukan pesisir di mesin; darat di tepi kisi tidak ikut
function pesisir(G){const{nx}=G,o=[];for(const i of pantai(G))for(const j of[i-1,i+1,i-nx,i+nx])if(!G.laut[j])o.push(i,j);return Int32Array.from(o)}
// debit banjir (m³/s) yang masuk ke tiap sel laut dari darat dan dari ujung palung sungai; dengan pasang surut dikurangi debit hitungan tanpa banjir, dan tanpa pasang surut dikurangi debit sungai awalnya
function pantai(G){const{nx,ny,air}=G,P=[];for(let r=1;r<ny-1;r++)for(let c=1;c<nx-1;c++){const i=r*nx+c;if(air[i]&&!(air[i-1]&&air[i+1]&&air[i-nx]&&air[i+nx]))P.push(i)}return P}
// d (opsional) = kedalaman di bingkai animasi: hanya air yang di gambar sudah menyentuh garis pantai yang dihitung, supaya sebaran di laut tidak mendahului air di darat
function keLaut(S,G,P,d){const{nx,dx,dy,air}=G,m=new Map(),A=S.acuan,kering=j=>air[j]||d&&!d[j],q=(M,i)=>(kering(i-1)?0:M.qx[i]*M.fx[i]*dy)-(kering(i+1)?0:M.qx[i+1]*M.fx[i+1]*dy)+(kering(i-nx)?0:M.qy[i]*M.fy[i]*dx)-(kering(i+nx)?0:M.qy[i+nx]*M.fy[i+nx]*dx);
 for(const i of P){const v=q(S,i)-(A?q(A,i):0);if(v>1e-3)m.set(i,v)}
 if(S.palung){const U=S.sungai.i,n=U.length-1,j=U[n];if(air[j]&&!(d&&!d[U[n-1]])){const v=S.palung.Q[n-1]-(A?A.palung.Q[n-1]:S.palung.Q0)+(m.get(j)||0);if(v>1e-3)m.set(j,v)}}return m}
// Arah sebaran = aliran potensial dari sel pantai ke laut lepas (Laplace; pantai kedap, tepi kisi terbuka). Luasnya = volume yang sudah masuk ÷ tebal lapisan andaian 1 m,
// diisi mulai dari muara dan memudar ke ujung. Hasil tiap bingkai: l = kepekatan 0–255 tiap sel laut (urutan sel G.air), dan arah gerak di kisi kecepatan b.v
const TEBAL=1;
function kipas(G,jeda){const{nx,ny,dx,dy,air}=G,N=nx*ny,A=dx*dy,L=[];for(let i=0;i<N;i++)if(air[i])L.push(i);const n=L.length,P=pantai(G),ke=new Int32Array(N).fill(-1);L.forEach((i,k)=>{ke[i]=k});if(!n||!P.length)return()=>{};
 // tetangga sel laut (n = di luar laut) dan jumlah koefisiennya
 const B=[dy/dx,dy/dx,dx/dy,dx/dy],T=[0,1,2,3].map(()=>new Int32Array(n).fill(n)),dg=new Float64Array(n);L.forEach((i,k)=>{const r=i/nx|0,c=i%nx;[c?i-1:-1,c<nx-1?i+1:-1,r?i-nx:-1,r<ny-1?i+nx:-1].forEach((j,a)=>{if(j<0)dg[k]+=2*B[a];else if(air[j]){T[a][k]=ke[j];dg[k]+=B[a]}});dg[k]+=1e-9});
 const x=new Float64Array(n+1),r=new Float64Array(n+1),z=new Float64Array(n+1),p=new Float64Array(n+1),q=new Float64Array(n+1),b=new Float64Array(n+1),[a0,a1,a2,a3]=T,w0=B[0],w2=B[2],kali=(v,o)=>{for(let k=0;k<n;k++)o[k]=dg[k]*v[k]-w0*(v[a0[k]]+v[a1[k]])-w2*(v[a2[k]]+v[a3[k]])};
 // gradien konjugat dengan prasyarat SSOR; mulai dari jawaban bingkai sebelumnya
 const pra=()=>{for(let k=0;k<n;k++){let s=r[k];const i=a0[k],j=a2[k];if(i<k)s+=w0*z[i];if(j<k)s+=w2*z[j];z[k]=s/dg[k]}for(let k=n-1;k>=0;k--){let s=0;const i=a1[k],j=a3[k];if(i<n)s+=w0*z[i];if(j<n)s+=w2*z[j];z[k]+=s/dg[k]}};
 function selesaikan(){kali(x,q);let bb=0,rz=0;for(let k=0;k<n;k++){r[k]=b[k]-q[k];bb+=b[k]*b[k]}z.fill(0);pra();for(let k=0;k<n;k++){p[k]=z[k];rz+=r[k]*z[k]}let t=0;for(;t<600;t++){let rr=0;for(let k=0;k<n;k++)rr+=r[k]*r[k];if(rr<1e-6*bb)break;kali(p,q);let pq=0;for(let k=0;k<n;k++)pq+=p[k]*q[k];const a=rz/pq;for(let k=0;k<n;k++){x[k]+=a*p[k];r[k]-=a*q[k]}z.fill(0);pra();let s=0;for(let k=0;k<n;k++)s+=r[k]*z[k];const c=s/rz;rz=s;for(let k=0;k<n;k++)p[k]=z[k]+c*p[k]}return t}
 let V=0,q0=-1;const kod=w=>{const a=Math.min(127,Math.round(Math.sqrt(Math.abs(w)/20)*127));return w<0?-a:a};
 return(S,f)=>{const m=keLaut(S,G,P,f.d);let q1=0;for(const v of m.values())q1+=v;if(q0>=0)V+=(q0+q1)/2*jeda;const lama=q0;q0=q1;if(V<A*TEBAL)return 0;
  // bila debitnya berhenti, sebarannya tinggal diam
  if(q1>0){b.fill(0);for(const[i,v]of m)b[ke[i]]=v;if(lama>0)for(let k=0;k<n;k++)x[k]*=q1/lama;selesaikan()}
  const u=x.slice(0,n).sort(),l=f.l=new Uint8Array(n),K=Math.min(n,Math.ceil(V/(A*TEBAL)));/* urutan sel = banyaknya sel yang potensialnya lebih besar */for(let k=0;k<n;k++){if(x[k]<u[n-K])continue;let i=n-K,j=n;while(i<j){const t=(i+j)>>1;if(u[t]<=x[k])i=t+1;else j=t}l[k]=Math.max(1,255*(1-(n-i)*A*TEBAL/V)**1.05)}if(!(q1>0))return V;
  // laju gerak jejak partikel hanya untuk gambar: 0,5 m/s di tempat terderas, sebanding akar debitnya
  const nv=nx>>1,mv=ny>>1,W=[];let qm=0;for(let y=0;y<mv;y++)for(let c=0;c<nv;c++){const o=2*(y*nv+c);if(f.v[o]||f.v[o+1])continue;let s=0,t=0,h=0;for(let d=0;d<4;d++){const k=ke[(2*y+(d>>1))*nx+2*c+(d&1)];if(k<0||!l[k])continue;h++;const g=(a,j)=>a[k]<n?j*(x[k]-x[a[k]]):0;s+=(g(a1,1)+g(a0,-1))/dx;t+=(g(a3,1)+g(a2,-1))/dy}if(!h)continue;s/=h;t/=h;const w=Math.hypot(s,t);if(w>0){W.push([o,s,t,w]);qm=Math.max(qm,w)}}
  for(const[o,s,t,w]of W){const k=.5*Math.sqrt(w/qm)/w;f.v[o]=kod(s*k);f.v[o+1]=kod(t*k)}return V}}
const API={JEDA,AWAL,TEBAL,pasangSurut,keLaut,pantai,pesisir,kipas};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroMuara=API;
})(typeof self!=='undefined'?self:this);
