// ===== Alur sungai terbaru untuk genangan 2D (tanpa DOM; dipakai Web Worker alur-kerja.js, genangan-kerja.js, kartu, dan uji Node) =====
// 1. Alur lama = jalur air di DEM dan petak datar di sekitarnya (Copernicus GLO-30 mendatarkan permukaan sungai).
// 2. Alur terbaru = lintasan berbiaya terkecil di atas tanda air: citra Sentinel-2, atau garis sungai milik pengguna.
// 3. DEM dikoreksi di ruas yang berpindah saja: alur lama ditimbun setinggi tanah di sekitarnya, alur terbaru digali sampai muka air sungai di DEM.
//    Citra hanya menunjukkan letak dan lebar air, bukan dasar sungai, jadi tidak ada kedalaman yang dikarang.
// Garis = [[bujur, lintang, lebar (m)], …] dari hulu ke hilir.
(function(akar){'use strict';
const Medan=typeof module!=='undefined'&&module.exports?require('./genangan-medan.js'):akar.HidroMedan;
const KORIDOR=1500,LANGKAH=50,DATAR=.4,LEBAR_MAKS=400;// lebar pencarian di kiri-kanan alur DEM (m); jarak titik garis (m); beda muka air petak sungai DEM (m)
const jepit=(v,a,b)=>v<a?a:v>b?b:v,median=a=>{const b=Float64Array.from(a).sort(),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:NaN};
// ---------- nama petak Sentinel-2 (MGRS 100 km) yang memuat satu titik ----------
// Huruf kolom berulang tiap 3 zona, huruf baris tiap 2.000 km dan bergeser 5 huruf di zona genap (NGA.STND.0037, 2014). E, N = koordinat UTM (m).
const HURUF='ABCDEFGHJKLMNPQRSTUVWXYZ',PITA='CDEFGHJKLMNPQRSTUVWX';
function petak(lon,lat,E,N){const z=Math.floor((lon+180)/6)+1;return{zona:z,pita:PITA[jepit(Math.floor((lat+80)/8),0,19)],kotak:HURUF[(z-1)%3*8+Math.floor(E/1e5)-1]+HURUF[(((Math.floor(N/1e5)%20)+20)%20+(z%2?0:5))%20]}}
// ---------- alat garis ----------
function haluskan(P,s){const w=[];for(let k=-3*s;k<=3*s;k++)w.push(Math.exp(-k*k/2/s/s));const n=P.length;return P.map((_,i)=>{const o=[0,0];let t=0;
 // ujung garis tidak ikut tertarik ke dalam: jendelanya menyempit simetris
 const r=Math.min(3*s,i,n-1-i);for(let k=-r;k<=r;k++){const v=w[k+3*s];o[0]+=v*P[i+k][0];o[1]+=v*P[i+k][1];t+=v}return[o[0]/t,o[1]/t]})}
// titik berjarak tetap (m) di sepanjang garis; P dan hasilnya dalam sel, dx, dy = ukuran sel (m)
function bagi(P,dx,dy,jarak=LANGKAH){const o=[P[0]];let sisa=jarak;for(let i=1;i<P.length;i++){let a=P[i-1];const b=P[i];for(;;){const L=Math.hypot((b[0]-a[0])*dx,(b[1]-a[1])*dy);if(L<sisa){sisa-=L;break}const u=sisa/L;a=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];o.push(a);sisa=jarak}}
 const e=P[P.length-1],q=o[o.length-1];if(Math.hypot((e[0]-q[0])*dx,(e[1]-q[1])*dy)>jarak/2)o.push(e);return o}
// lintasan berbiaya terkecil 8 arah (Dijkstra) di antara sel M = 1; biaya(i) > 0
function lintasan(M,nx,ny,biaya,a,b){const D=new Float64Array(nx*ny).fill(Infinity),I=new Int32Array(nx*ny).fill(-1),H=[],K=[];
 const naik=(i,d)=>{let k=H.length;H.push(i);K.push(d);while(k){const p=(k-1)>>1;if(K[p]<=d)break;H[k]=H[p];K[k]=K[p];k=p}H[k]=i;K[k]=d};
 const ambil=()=>{const o=[H[0],K[0]],x=H.pop(),d=K.pop(),n=H.length;if(n){let k=0;for(;;){let c=2*k+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=d)break;H[k]=H[c];K[k]=K[c];k=c}H[k]=x;K[k]=d}return o};
 const C=Float64Array.from(M,(m,i)=>m?biaya(i):0);D[a]=0;naik(a,0);while(H.length){const[i,d]=ambil();if(i===b)break;if(d>D[i])continue;const r=(i/nx)|0,c=i%nx;
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y||r+y<0||c+x<0||r+y>=ny||c+x>=nx)continue;const j=i+y*nx+x;if(!M[j])continue;const e=d+(C[i]+C[j])/2*(x&&y?Math.SQRT2:1);if(e<D[j]){D[j]=e;I[j]=i;naik(j,e)}}}
 if(D[b]===Infinity)return null;const o=[];for(let i=b;i>=0;i=I[i])o.push(i);return o.reverse()}
// ---------- alur menurut DEM ----------
// z = elevasi 1″ (nx×ny), titik = [bujur, lintang] bendungan. Hasil: jalur (sel), S = 1 pada petak sungai DEM, muka = elevasi air di tiap titik jalur.
// zj (opsional) = elevasi yang dipakai mencari jalurnya saja
function alurDem(z,laut,nx,ny,bb,titik,zj=z){const g=Medan.derajat((bb[1]+bb[3])/2),dx=(bb[2]-bb[0])/nx*g.x,dy=(bb[3]-bb[1])/ny*g.y,C=Math.floor((titik[0]-bb[0])/(bb[2]-bb[0])*nx),R=Math.floor((bb[3]-titik[1])/(bb[3]-bb[1])*ny),w=Math.round(200/dx);let a=-1;
 for(let r=Math.max(1,R-w);r<=Math.min(ny-2,R+w);r++)for(let c=Math.max(1,C-w);c<=Math.min(nx-2,C+w);c++){const i=r*nx+c;if(!laut[i]&&(a<0||z[i]<z[a]))a=i}if(a<0)return null;
 const J=Medan.jalur(zj,laut,nx,ny,a).filter(i=>!laut[i]),muka=Float32Array.from(J,i=>z[i]);for(let k=1;k<muka.length;k++)muka[k]=Math.min(muka[k],muka[k-1]);
 // petak sungai: menyambung dengan jalur, paling jauh 200 m, dan elevasinya hampir sama dengan muka air di situ
 const S=new Uint8Array(nx*ny),e=Math.max(1,Math.round(LEBAR_MAKS/2/dx));J.forEach((i,k)=>{const r0=(i/nx)|0,c0=i%nx,m=muka[k]+DATAR,Q=[i];S[i]=1;const L=new Set(Q);for(let q=0;q<Q.length;q++){const j=Q[q],r=(j/nx)|0,c=j%nx;for(const[y,x]of[[-1,0],[1,0],[0,-1],[0,1]]){const u=r+y,v=c+x,t=u*nx+v;if(u<0||v<0||u>=ny||v>=nx||Math.hypot(u-r0,v-c0)>e||L.has(t)||laut[t]||z[t]>m||z[t]<muka[k]-DATAR)continue;L.add(t);S[t]=1;Q.push(t)}}});
 return{J,S,muka,dx,dy,nx,ny,bb}}
const keLL=(P,bb,nx,ny)=>P.map(v=>[bb[0]+v[0]/nx*(bb[2]-bb[0]),bb[3]-v[1]/ny*(bb[3]-bb[1]),...v.slice(2)]);
const keSel=(P,bb,nx,ny)=>P.map(v=>[(v[0]-bb[0])/(bb[2]-bb[0])*nx,(bb[3]-v[1])/(bb[3]-bb[1])*ny,...v.slice(2)]);
const pusat=(J,nx)=>J.map(i=>[i%nx+.5,((i/nx)|0)+.5]);
const panjang=(P,g)=>{let d=0;for(let i=1;i<P.length;i++)d+=Math.hypot((P[i][0]-P[i-1][0])*g.x,(P[i][1]-P[i-1][1])*g.y);return d};
// lebar rata-rata petak sungai DEM (m) = luas ÷ panjang
function lebarDem(A){let n=0;for(const v of A.S)n+=v;const P=haluskan(pusat(A.J,A.nx),2);let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot((P[i][0]-P[i-1][0])*A.dx,(P[i][1]-P[i-1][1])*A.dy);return jepit(n*A.dx*A.dy/Math.max(L,1),20,LEBAR_MAKS)}
const garisDem=A=>A.garis=A.garis||keLL(ketengah(A,A.S,bagi(haluskan(pusat(A.J,A.nx),2),A.dx,A.dy)),A.bb,A.nx,A.ny);
// ---------- daerah pencarian: sel kisi citra (2/3″, ±20 m) yang berjarak ≤ KORIDOR dari alur DEM ----------
function koridor(A,lebar=KORIDOR){const nx=A.nx*3/2,ny=A.ny*3/2,dx=A.dx*2/3,dy=A.dy*2/3,U=10,ux=Math.ceil(nx/U),uy=Math.ceil(ny/U),T=new Uint8Array(ux*uy),kx=lebar/dx/U,ky=lebar/dy/U;
 for(let k=0;k<A.J.length;k+=4){const c=(A.J[k]%A.nx+.5)*1.5/U,r=(((A.J[k]/A.nx)|0)+.5)*1.5/U;for(let y=Math.max(0,Math.floor(r-ky));y<=Math.min(uy-1,r+ky);y++)for(let x=Math.max(0,Math.floor(c-kx));x<=Math.min(ux-1,c+kx);x++)if(((x+.5-c)/kx)**2+((y+.5-r)/ky)**2<=1)T[y*ux+x]=1}
 const M=new Uint8Array(nx*ny);let n=0;for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)if(T[((r/U)|0)*ux+((c/U)|0)]){M[r*nx+c]=1;n++}const I=new Int32Array(n);n=0;for(let i=0;i<M.length;i++)if(M[i])I[n++]=i;
 // petak sungai DEM pada kisi ini: dipakai sebagai petunjuk lemah di ruas yang tidak terlihat di citra
 const dem=new Uint8Array(nx*ny);for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)if(A.S[((r/1.5)|0)*A.nx+((c/1.5)|0)])dem[r*nx+c]=1;
 const p=i=>Math.min(ny-1,Math.floor((((i/A.nx)|0)+.5)*1.5))*nx+Math.min(nx-1,Math.floor((i%A.nx+.5)*1.5));return{nx,ny,dx,dy,bb:A.bb,M,I,dem,awal:p(A.J[0]),akhir:p(A.J[A.J.length-1])}}
// ---------- tanda air dari citra ----------
// Reflektan median beberapa tanggal tanpa awan. MNDWI = (hijau − SWIR)/(hijau + SWIR), Xu (2006) Int. J. Remote Sens. 27; NDWI = (hijau − NIR)/(hijau + NIR),
// McFeeters (1996) Int. J. Remote Sens. 17. Tanda air = rata-rata keduanya dikurangi median daerah ±750 m di sekitarnya, jadi tidak bergantung pada ambang tetap.
const AWAN=new Set([0,1,3,8,9,10]);// kelas SCL: kosong, jenuh, bayangan awan, awan, awan tipis tinggi
// citra = [{hijau, nir, swir, scl}] berurutan sesuai K.I (0 = kosong)
function tandaAir(K,citra){const n=K.I.length,X=new Float32Array(n).fill(NaN),W=new Uint8Array(3*n),B=[],med=(k,i)=>{B.length=0;for(const c of citra)if(!AWAN.has(c.scl[i])&&c.hijau[i]&&c.nir[i]&&c.swir[i])B.push(c[k][i]);B.sort((a,b)=>a-b);const m=B.length;return m?(B[(m-1)>>1]+B[m>>1])/2:NaN};let ada=0;
 for(let i=0;i<n;i++){const g=med('hijau',i);if(!(g>0))continue;const r=med('nir',i),s=med('swir',i);X[i]=((g-s)/(g+s)+(g-r)/(g+r))/2;ada++;W[3*i]=255*Math.min(1,s/4000)**.7;W[3*i+1]=255*Math.min(1,r/4500)**.7;W[3*i+2]=255*Math.min(1,g/2500)**.7}
 const U=25,ux=Math.ceil(K.nx/U),uy=Math.ceil(K.ny/U),T=Array.from({length:ux*uy},()=>null);for(let i=0;i<n;i+=2){if(!(X[i]===X[i]))continue;const q=((((K.I[i]/K.nx)|0)/U)|0)*ux+(((K.I[i]%K.nx)/U)|0);(T[q]=T[q]||[]).push(X[i])}
 const L=new Float32Array(ux*uy).fill(NaN);for(let y=0;y<uy;y++)for(let x=0;x<ux;x++){if(!T[y*ux+x])continue;const a=[];for(let v=Math.max(0,y-1);v<=Math.min(uy-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(ux-1,x+1);u++){const t=T[v*ux+u];if(t)for(const w of t)a.push(w)}L[y*ux+x]=median(a)}
 const D=new Float32Array(K.nx*K.ny).fill(NaN);for(let i=0;i<n;i++){const j=K.I[i],l=L[((((j/K.nx)|0)/U)|0)*ux+(((j%K.nx)/U)|0)];D[j]=X[i]-l}
 return{D,W,ada:n?ada/n:0}}
// tanda air dari garis pengguna: 0,6 di garisnya, 0 di luar. ruas = [[[bujur, lintang], …], …]
function tandaGaris(K,ruas){const D=new Float32Array(K.nx*K.ny);for(const r of ruas){const P=keSel(r,K.bb,K.nx,K.ny);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))*2)+1;for(let k=0;k<=n;k++){const c=Math.floor(a[0]+(b[0]-a[0])*k/n),q=Math.floor(a[1]+(b[1]-a[1])*k/n);if(c>=0&&q>=0&&c<K.nx&&q<K.ny)D[q*K.nx+c]=.6}}}return D}
// Garis dari awal ke akhir yang sebanyak mungkin melewati tanda air; di ruas tanpa tanda air garis mengikuti sungai DEM (setara tanda air 0,2). terbaca = bagian garis yang tanda airnya jelas (> 0,2).
function telusuri(K,D,lebarTetap){const b=lintasan(K.M,K.nx,K.ny,i=>Math.exp(-13*jepit(D[i]===D[i]?D[i]:0,K.dem[i]?.2:-.1,.55)),K.awal,K.akhir);if(!b)return null;let t=0;for(const i of b)if(D[i]>.2)t++;
 let P=bagi(haluskan(pusat(b,K.nx),2),K.dx,K.dy);if(!lebarTetap)P=ketengah(K,D,P);const L=lebarTetap?P.map(()=>lebarTetap):lebarAir(K,D,P);return{garis:keLL(P.map((p,i)=>[p[0],p[1],L[i]]),K.bb,K.nx,K.ny),terbaca:t/b.length}}
// tepi air di kiri dan kanan tiap titik garis (m, tegak lurus garis): tempat tanda air turun ke setengah puncaknya; null bila tidak ada tanda air. K = kisi {nx, ny, dx, dy}
function tepiAir(K,D,P){const amb=(x,y)=>{const c=x-.5,r=y-.5,a=Math.floor(c),b=Math.floor(r),u=c-a,v=r-b,q=(i,j)=>i<0||j<0||i>=K.nx||j>=K.ny?0:D[j*K.nx+i]||0;return(q(a,b)*(1-u)+q(a+1,b)*u)*(1-v)+(q(a,b+1)*(1-u)+q(a+1,b+1)*u)*v},n=P.length;
 return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],ax=(b[0]-a[0])*K.dx,ay=(b[1]-a[1])*K.dy,l=Math.hypot(ax,ay)||1,ux=-ay/l/K.dx,uy=ax/l/K.dy,v=s=>amb(p[0]+ux*s,p[1]+uy*s);let m=0,q=0;for(let s=-60;s<=60;s+=5){const w=v(s);if(w>m){m=w;q=s}}if(m<.2)return null;
  let x=q,y=q;while(x>-LEBAR_MAKS/2&&v(x-5)>m/2)x-=5;while(y<LEBAR_MAKS/2&&v(y+5)>m/2)y+=5;return{x,y,ux,uy}})}
// lebar air (m), diredam median 9 titik; tidak lebih sempit dari satu piksel
function lebarAir(K,D,P){const L=tepiAir(K,D,P).map(t=>t?Math.max(20,t.y-t.x+5):NaN),umum=median(L.filter(v=>v===v))||20;return L.map((_,i)=>Math.round(median(L.slice(Math.max(0,i-4),i+5).filter(v=>v===v))||umum))}
// lintasan termurah memotong sisi dalam kelokan; titiknya digeser ke tengah air (geseran diredam median 5 titik)
function ketengah(K,D,P){const T=tepiAir(K,D,P),G=T.map(t=>t?(t.x+t.y)/2:0);return bagi(haluskan(P.map((p,i)=>{const t=T[i];if(!t)return p;const g=median(G.slice(Math.max(0,i-2),i+3));return[p[0]+t.ux*g,p[1]+t.uy*g]}),1),K.dx,K.dy)}
// ---------- koreksi DEM ----------
// Alur terbaru dibagi menjadi ruas pindah: bagian yang berjarak lebih dari satu sel DEM (30 m) dari alur lama. Di luar ruas itu DEM dibiarkan.
// Ruas pindah yang menembus tanah lebih dari 10 m di atas muka sungai sepanjang ±250 m tidak dipakai (bukan dataran banjir: jalan, saluran, atau terowongan).
const TETAP=30,BUKIT=10;
// z = elevasi 1″ sesudah koreksi tajuk; A = alurDem dari elevasi asli; garis = alur terbaru.
// Hasil: {z, baru (bagian tiap sel yang menjadi sungai, 0–1), pindah, tolak (panjang ruas alur terbaru yang dipakai dan yang tidak, m)}.
function koreksi(z,A,garis){const{nx,ny}=A,N=nx*ny,P=bagi(keSel(garis,A.bb,nx,ny),A.dx,A.dy),lebar=lebarDi(garis,A,P),J=pusat(A.J,nx),n=P.length,dekat=new Int32Array(n),L0=garisDem(A),g={x:A.dx*nx/(A.bb[2]-A.bb[0]),y:A.dy*ny/(A.bb[3]-A.bb[1])},jarak=keLL(P,A.bb,nx,ny).map(p=>geser([p],L0,g).maks);
 P.forEach((p,k)=>{let d=Infinity;J.forEach((q,i)=>{const e=Math.hypot((q[0]-p[0])*A.dx,(q[1]-p[1])*A.dy);if(e<d){d=e;dekat[k]=i}})});
 // muka air di alur baru = muka air DEM di titik alur lama terdekat, dibuat tidak pernah naik ke hilir (rata-rata selubung atas dan bawah)
 const v=Float64Array.from(dekat,i=>A.muka[i]),a=v.slice(),b=v.slice();for(let k=1;k<n;k++)a[k]=Math.min(a[k],a[k-1]);for(let k=n-2;k>=0;k--)b[k]=Math.max(b[k],b[k+1]);const muka=a.map((x,k)=>(x+b[k])/2);
 const tinggi=P.map((p,k)=>{const c=jepit(Math.floor(p[0]),1,nx-2),r=jepit(Math.floor(p[1]),1,ny-2),t=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)t.push(z[(r+y)*nx+c+x]);return median(t)-muka[k]});
 const pakai=new Uint8Array(n).fill(1),F=new Uint8Array(N*9),U=3,W=nx*U,isi=new Uint8Array(A.J.length),R=[];let pindah=0,tolak=0;
 for(let k=0;k<n;k++){if(jarak[k]<=TETAP)continue;let e=k;while(e+1<n&&jarak[e+1]>TETAP)e++;const m=(e-k+1)*LANGKAH;let t=-Infinity;for(let i=k;i<=e;i++)t=Math.max(t,median(tinggi.slice(Math.max(k,i-2),Math.min(e,i+2)+1)));
  if(t>BUKIT){tolak+=m;pakai.fill(0,k,e+1)}else{pindah+=m;const u=Math.max(0,k-1),w=Math.min(n-1,e+1);R.push([u,w]);for(let i=Math.min(dekat[u],dekat[w]);i<=Math.max(dekat[u],dekat[w]);i++)isi[i]=1}k=e}
 // cap lingkaran selebar sungai tiap ±10 m di sepanjang ruas pindah, pada subsel 1/3″; M = muka air sel yang digali
 const baru=new Float32Array(N),M=new Float32Array(N).fill(Infinity);
 for(const[u,w]of R)for(let k=u+1;k<=w;k++)for(let q=0;q<=5;q++){const s=q/5,x=(P[k-1][0]+(P[k][0]-P[k-1][0])*s)*U,y=(P[k-1][1]+(P[k][1]-P[k-1][1])*s)*U,e=Math.max(10,(lebar[k-1]+(lebar[k]-lebar[k-1])*s)/2),m=muka[k-1]+(muka[k]-muka[k-1])*s,ex=e/A.dx*U,ey=e/A.dy*U;
   for(let r=Math.max(0,Math.floor(y-ey));r<=Math.min(ny*U-1,y+ey);r++)for(let c=Math.max(0,Math.floor(x-ex));c<=Math.min(W-1,x+ex);c++)if(((c+.5-x)/ex)**2+((r+.5-y)/ey)**2<=1){const i=((r/U)|0)*nx+((c/U)|0);if(!F[r*W+c]){F[r*W+c]=1;baru[i]+=1/9}if(m<M[i])M[i]=m}}
 // petak sungai lama yang ditimbun: yang titik alur terdekatnya berada di ruas yang ditinggalkan
 const T=new Uint8Array(N),D=new Float32Array(N).fill(Infinity),e=Math.ceil(LEBAR_MAKS/2/A.dx)+1;A.J.forEach((j,k)=>{const r0=(j/nx)|0,c0=j%nx;for(let r=Math.max(0,r0-e);r<=Math.min(ny-1,r0+e);r++)for(let c=Math.max(0,c0-e);c<=Math.min(nx-1,c0+e);c++){const i=r*nx+c;if(!A.S[i])continue;const d=(r-r0)**2+(c-c0)**2;if(d<D[i]){D[i]=d;T[i]=isi[k]}}});
 // tinggi timbunan = tanah di sekitar alur lama; satu sel tepi ikut dibuang karena tercampur air
 const K=new Uint8Array(N).fill(1);for(let i=0;i<N;i++)if(A.S[i]){const r=(i/nx)|0,c=i%nx;for(let y=Math.max(0,r-1);y<=Math.min(ny-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(nx-1,c+1);x++)K[y*nx+x]=0}for(let i=0;i<N;i++)if(baru[i]>0)K[i]=0;
 const tanah=Medan.isiCelah(z,K,nx,ny,60),o=Float32Array.from(z);for(let i=0;i<N;i++){if(T[i])o[i]=Math.max(o[i],tanah[i]);if(baru[i]>0)o[i]-=Math.min(1,baru[i])*Math.max(0,o[i]-M[i])}
 // sel di sepanjang alur terbaru yang dipakai, untuk jalur sungainya: di dataran pantai yang hampir datar jalur terendah bisa memotong ke laut sebelum muaranya
 const jejak=new Set();for(let k=1;k<n;k++)if(pakai[k]&&pakai[k-1])for(let q=0;q<=10;q++){const c=Math.floor(P[k-1][0]+(P[k][0]-P[k-1][0])*q/10),r=Math.floor(P[k-1][1]+(P[k][1]-P[k-1][1])*q/10);if(r>=0&&c>=0&&r<ny&&c<nx)jejak.add(r*nx+c)}
 return{z:o,baru,pindah,tolak,jejak}}
// lebar (m) di titik-titik P = lebar titik garis terdekat
function lebarDi(garis,A,P){const G=keSel(garis,A.bb,A.nx,A.ny);return P.map(p=>{let d=Infinity,l=20;for(const q of G){const e=((q[0]-p[0])*A.dx)**2+((q[1]-p[1])*A.dy)**2;if(e<d){d=e;l=q[2]}}return l})}
// ---------- ukuran pergeseran: jarak tiap titik alur DEM ke alur terbaru (m) ----------
function geser(lama,baru,g){const D=lama.map(p=>{let d=Infinity;for(let i=1;i<baru.length;i++){const a=baru[i-1],b=baru[i],ux=(b[0]-a[0])*g.x,uy=(b[1]-a[1])*g.y,vx=(p[0]-a[0])*g.x,vy=(p[1]-a[1])*g.y,l=ux*ux+uy*uy,t=l?jepit((ux*vx+uy*vy)/l,0,1):0;d=Math.min(d,Math.hypot(vx-ux*t,vy-uy*t))}return d}).sort((a,b)=>a-b);return{tengah:median(D),p90:D[Math.min(D.length-1,Math.floor(.9*D.length))],maks:D[D.length-1]}}
// ---------- bentuk simpanan ringkas: selisih bujur dan lintang (1e-5°) dan lebar ----------
// Titik yang letaknya bisa diperkirakan dari tetangganya (≤ 6 m) dibuang (Douglas–Peucker, 1973).
function ringkas(P,g,tol=6){const K=new Uint8Array(P.length);K[0]=K[P.length-1]=1;const T=[[0,P.length-1]];while(T.length){const[a,b]=T.pop();let m=0,q=-1;const ux=(P[b][0]-P[a][0])*g.x,uy=(P[b][1]-P[a][1])*g.y,l=Math.hypot(ux,uy);for(let i=a+1;i<b;i++){const vx=(P[i][0]-P[a][0])*g.x,vy=(P[i][1]-P[a][1])*g.y,d=l?Math.abs(ux*vy-uy*vx)/l:Math.hypot(vx,vy);if(d>m){m=d;q=i}}if(m>tol){K[q]=1;T.push([a,q],[q,b])}}
 const o=[];let x=0,y=0;P.forEach((p,i)=>{if(!K[i])return;const a=Math.round(p[0]*1e5),b=Math.round(p[1]*1e5);o.push(a-x,b-y,Math.round(p[2]));x=a;y=b});return o}
function buka(o){const P=[];let x=0,y=0;for(let i=0;i+2<o.length;i+=3){x+=o[i];y+=o[i+1];P.push([x/1e5,y/1e5,o[i+2]])}return P}
const API={KORIDOR,petak,alurDem,garisDem,lebarDem,koridor,tandaAir,tandaGaris,telusuri,koreksi,geser,panjang,ringkas,buka,lintasan,bagi};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroAlurSungai=API;
})(typeof self!=='undefined'?self:this);
