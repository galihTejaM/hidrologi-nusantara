// ===== Penyiap medan genangan 2D (tanpa DOM; dipakai Web Worker genangan-kerja.js, kartu, dan uji Node) =====
// Dari elevasi 1 detik busur (±30 m) dan kelas lahan 10 m menjadi kisi hitungan: koreksi tajuk pohon, kekasaran Manning, laut, dan jalur air ke hilir.
// Kisi tersusun dari utara ke selatan. Kelas lahan memakai kode ESA WorldCover (10 pohon, 40 pertanian, 50 bangunan, 80 air, 95 bakau, …).
(function(akar){'use strict';
// n Manning per kelas, di dalam rentang Chow (1959) dan tabel tutupan lahan HEC-RAS 2D
const MANNING={10:.10,20:.07,30:.04,40:.04,50:.08,60:.03,70:.03,80:.03,90:.07,95:.10,100:.04,0:.04};
// urutan kelas lahan di susunan G.lh (bagian luas tiap sel per kelas) dan di tabel; 100 mewakili lumut dan salju
const LAHAN=[50,40,60,10,95,20,30,90,80,100],KE=new Int8Array(256).fill(-1);LAHAN.forEach((k,i)=>{KE[k]=i});KE[70]=9;
// panjang satu derajat bujur dan lintang (m) pada elipsoid WGS84
function derajat(lat){const e2=.00669438,a=6378137,r=Math.PI/180,s=1-e2*Math.sin(lat*r)**2;return{x:r*a*Math.cos(lat*r)/Math.sqrt(s),y:r*a*(1-e2)/s**1.5}}
// ---------- isi celah: nilai diketahui (K = 1) tetap, sisanya diinterpolasi halus (piramida, lalu persamaan Laplace) ----------
function isiCelah(v,K,nx,ny,putaran){const T=[{v:Float32Array.from(v,(x,i)=>K[i]?x:0),w:Float32Array.from(K),nx,ny}];
 while(T[T.length-1].nx>2||T[T.length-1].ny>2){const a=T[T.length-1],mx=(a.nx+1)>>1,my=(a.ny+1)>>1,o={v:new Float32Array(mx*my),w:new Float32Array(mx*my),nx:mx,ny:my};
  for(let r=0;r<a.ny;r++)for(let c=0;c<a.nx;c++){const i=r*a.nx+c,j=(r>>1)*mx+(c>>1);if(a.w[i]>0){o.v[j]+=a.v[i];o.w[j]++}}for(let j=0;j<o.v.length;j++)if(o.w[j]>0){o.v[j]/=o.w[j];o.w[j]=1}T.push(o)}
 for(let t=T.length-2;t>=0;t--){const a=T[t],b=T[t+1];for(let r=0;r<a.ny;r++)for(let c=0;c<a.nx;c++){const i=r*a.nx+c;if(a.w[i]>0)continue;
   const y=Math.max(0,Math.min(b.ny-1,(r-.5)/2)),x=Math.max(0,Math.min(b.nx-1,(c-.5)/2)),p=Math.floor(y),q=Math.floor(x),u=x-q,w=y-p,p1=Math.min(b.ny-1,p+1),q1=Math.min(b.nx-1,q+1);
   a.v[i]=(b.v[p*b.nx+q]*(1-u)+b.v[p*b.nx+q1]*u)*(1-w)+(b.v[p1*b.nx+q]*(1-u)+b.v[p1*b.nx+q1]*u)*w}}
 const z=T[0].v,D=new Int32Array(nx*ny);let n=0;for(let r=1;r<ny-1;r++)for(let c=1;c<nx-1;c++){const i=r*nx+c;if(!K[i])D[n++]=i}const L=D.subarray(0,n);
 for(let k=0;k<putaran;k++)for(let q=0;q<L.length;q++){const i=k&1?L[L.length-1-q]:L[q];z[i]+=1.7*((z[i-1]+z[i+1]+z[i-nx]+z[i+nx])/4-z[i])}
 return z}
// ---------- laut: elevasi ≤ 0 yang cukup lebar, menyentuh tepi, dan luasnya ≥ 1 km² ----------
function cariLaut(z,nx,ny,sel){let m=new Uint8Array(nx*ny);for(let i=0;i<m.length;i++)m[i]=z[i]<=0?1:0;
 const ulang=(a,n,erosi)=>{for(let k=0;k<n;k++){const o=new Uint8Array(nx*ny);for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const i=r*nx+c,A=[a[i],r?a[i-nx]:a[i],r<ny-1?a[i+nx]:a[i],c?a[i-1]:a[i],c<nx-1?a[i+1]:a[i]];o[i]=erosi?+(A[0]&&A[1]&&A[2]&&A[3]&&A[4]):+(A[0]||A[1]||A[2]||A[3]||A[4])}a=o}return a};
 m=ulang(ulang(m,3,true),3,false);const lihat=new Uint8Array(nx*ny),out=new Uint8Array(nx*ny),batas=1e6/sel;
 for(let s=0;s<m.length;s++){if(!m[s]||lihat[s])continue;const Q=[s];lihat[s]=1;let tepi=false;for(let q=0;q<Q.length;q++){const i=Q[q],r=(i/nx)|0,c=i%nx;if(!r||!c||r===ny-1||c===nx-1)tepi=true;
   for(const j of[r?i-nx:-1,r<ny-1?i+nx:-1,c?i-1:-1,c<nx-1?i+1:-1])if(j>=0&&m[j]&&!lihat[j]){lihat[j]=1;Q.push(j)}}
  if(tepi&&Q.length>=batas)for(const i of Q)out[i]=1}
 return out}
// ---------- koreksi tajuk ----------
// Radar satelit memantul dari tajuk, sehingga hutan dan bakau tampak sebagai tanggul. Elevasi tanah di bawah pohon diperkirakan dari lahan terbuka,
// sungai, dan laut di sekitarnya. Pengurangan dibatasi tinggi tajuk yang terukur di pinggir hutan (persentil 90 loncatan elevasi 90–150 m dari
// lahan terbuka), supaya bukit berhutan tidak ikut terpotong, dan memudar pada elevasi 60–90 m.
function tajuk(z,L,laut,nx,ny){const N=nx*ny,pohon=new Uint8Array(N),K=new Uint8Array(N),W=3*nx;let n=0;
 const buka=new Uint8Array(N),air=new Uint8Array(N);for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){let p=0,a=0;for(let y=0;y<3;y++)for(let x=0;x<3;x++){const k=L[(3*r+y)*W+3*c+x];if(k===10||k===95)p++;else if(k===80)a++}const i=r*nx+c;buka[i]=p?0:1;air[i]=a>5?1:0;pohon[i]=p>7?1:0}
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const i=r*nx+c;let b=buka[i];if(b)for(let y=Math.max(0,r-1);y<=Math.min(ny-1,r+1)&&b;y++)for(let x=Math.max(0,c-1);x<=Math.min(nx-1,c+1);x++)if(!buka[y*nx+x]){b=0;break}K[i]=b||air[i]||laut[i]?1:0;n+=K[i]}
 if(n<20||n===N)return{z:Float32Array.from(z),tinggi:0,rata:0};
 // acuan tanah diredam median 3×3 agar satu piksel ganjil tidak menyebar
 const s=new Float32Array(N),b=[];for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const i=r*nx+c;if(!K[i])continue;b.length=0;for(let y=Math.max(0,r-1);y<=Math.min(ny-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(nx-1,c+1);x++)b.push(z[y*nx+x]);b.sort((p,q)=>p-q);s[i]=b[b.length>>1]}
 const t=isiCelah(s,K,nx,ny,120),J=jarak(K,nx,ny,6),S=[];for(let i=0;i<N;i++)if(pohon[i]&&J[i]>=3&&J[i]<=5&&z[i]<60)S.push(z[i]-t[i]);
 S.sort((p,q)=>p-q);const maks=S.length>50?Math.max(0,S[Math.floor(S.length*.9)]):0,o=Float32Array.from(z);let a=0,m=0;
 for(let i=0;i<N;i++){if(K[i])continue;const k=Math.min(maks,Math.max(0,z[i]-t[i]))*Math.min(1,Math.max(0,(90-z[i])/30));o[i]=z[i]-k;if(pohon[i]&&z[i]<30){a+=k;m++}}
 return{z:o,tinggi:maks,rata:m?a/m:0}}
// jarak (jumlah sel, 4 arah) ke sel K terdekat, sampai maks
function jarak(K,nx,ny,maks){const J=new Uint8Array(nx*ny).fill(255);let Q=[];for(let i=0;i<K.length;i++)if(K[i]){J[i]=0;Q.push(i)}
 for(let d=1;d<=maks;d++){const P=[];for(const i of Q){const r=(i/nx)|0,c=i%nx;for(const j of[r?i-nx:-1,r<ny-1?i+nx:-1,c?i-1:-1,c<nx-1?i+1:-1])if(j>=0&&J[j]===255){J[j]=d;P.push(j)}}Q=P}return J}
// ---------- jalur air ke hilir: priority-flood (Barnes dkk., 2014) dari laut dan tepi kisi, lalu ikuti induknya dari sel awal ----------
function jalur(z,laut,nx,ny,awal){const N=nx*ny,F=new Float32Array(N),ind=new Int32Array(N).fill(-2),H=[];
 const naik=i=>{let k=H.length;H.push(i);while(k){const p=(k-1)>>1;if(F[H[p]]<=F[i])break;H[k]=H[p];k=p}H[k]=i},ambil=()=>{const a=H[0],x=H.pop(),n=H.length;if(n){let k=0;for(;;){let c=2*k+1;if(c>=n)break;if(c+1<n&&F[H[c+1]]<F[H[c]])c++;if(F[H[c]]>=F[x])break;H[k]=H[c];k=c}H[k]=x}return a};
 for(let i=0;i<N;i++){const r=(i/nx)|0,c=i%nx;if((laut&&laut[i])||!r||!c||r===ny-1||c===nx-1){F[i]=z[i];ind[i]=-1;naik(i)}}
 while(H.length){const i=ambil();if(i===awal)break;const r=(i/nx)|0,c=i%nx;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y||r+y<0||c+x<0||r+y>=ny||c+x>=nx)continue;const j=i+y*nx+x;if(ind[j]===-2){ind[j]=i;F[j]=Math.max(F[i],z[j]);naik(j)}}}
 const o=[];for(let i=awal;i>=0;i=ind[i])o.push(i);return o}
// jarak menyusuri jalur (m) di tiap sel jalur; garis dihaluskan (rata-rata 5 sel) supaya tangga kisi tidak memperpanjang sungai
function panjang(J,nx,dx,dy){const X=J.map(i=>i%nx),Y=J.map(i=>(i/nx)|0),h=A=>A.map((_,k)=>{let s=0,n=0;for(let q=Math.max(0,k-2);q<=Math.min(A.length-1,k+2);q++){s+=A[q];n++}return s/n}),x=h(X),y=h(Y);let d=0;return J.map((_,k)=>k?d+=Math.hypot((x[k]-x[k-1])*dx,(y[k]-y[k-1])*dy):0)}
// ---------- kisi hitungan ----------
// o = {z (nx×ny, 1″), L (3nx×3ny kelas lahan), nx, ny, k (berapa sel 1″ per sel hitungan), bb [barat, selatan, timur, utara], koreksi, titik [lon, lat], alur (opsional) garis alur sungai terbaru, alur-sungai.js,
//  palung (opsional) {ukur: kedalaman terukur (m), q2: debit 2 tahun (m³/s), q0: debit sungai awal (m³/s), tabel: penampang isian, penampang-sungai.js,
//  garis: {masuk, keluar, muka}, garis-batas.js}: sungai mendapat palung sendiri di dalam sel, genangan-palung.js}
function susun(o,lapor=()=>{}){const GB=o.palung&&o.palung.garis;if(GB&&GB.masuk)o={...o,titik:(akar.HidroGarisBatas||require('./garis-batas.js')).terendah(GB.masuk,o.z,o.nx,o.ny,o.bb)||o.titik};const {nx,ny,k}=o,g=derajat((o.bb[1]+o.bb[3])/2),bx=(o.bb[2]-o.bb[0])/nx*g.x,by=(o.bb[3]-o.bb[1])/ny*g.y,laut=cariLaut(o.z,nx,ny,bx*by);lapor(.3);
 const T=o.koreksi?tajuk(o.z,o.L,laut,nx,ny):{z:o.z,tinggi:0,rata:0};lapor(.7);
 // alur sungai terbaru: alur lama di DEM ditimbun, alur baru digali; kekasaran bagian sel yang menjadi sungai = air
 let baru=null,ganti=null,zj;if(o.alur){const S=akar.HidroAlurSungai||require('./alur-sungai.js'),A=S.alurDem(o.z,laut,nx,ny,o.bb,o.titik);if(!A)throw new Error('Letak bendungan berada di laut atau di luar daerah perhitungan.');const H=S.koreksi(T.z,A,o.alur);T.z=H.z;baru=H.baru;zj=H.z.slice();for(const i of H.jejak)if(!laut[i])zj[i]-=1e3;ganti=[H.pindah,H.tolak]}lapor(.8);
 const mx=nx/k|0,my=ny/k|0,N=mx*my,z=new Float32Array(N),n=new Float32Array(N),air=new Uint8Array(N),tani=new Float32Array(N),bangun=new Float32Array(N),J=LAHAN.length,lh=new Uint16Array(N*J),W=3*nx,q=1/(k*k);
 for(let r=0;r<my;r++)for(let c=0;c<mx;c++){const i=r*mx+c;let s=0,l=0;for(let y=0;y<k;y++)for(let x=0;x<k;x++){const j=(r*k+y)*nx+c*k+x;s+=T.z[j];l+=laut[j]}z[i]=s*q;air[i]=l*q>.5?1:0;
  let m=0,t=0,b=0;for(let y=0;y<3*k;y++)for(let x=0;x<3*k;x++){const v=o.L[(r*3*k+y)*W+c*3*k+x];m+=MANNING[v]||.04;if(KE[v]>=0)lh[i*J+KE[v]]++;if(v===40)t++;else if(v===50)b++}n[i]=m*q/9;
  if(baru){let a=0;for(let y=0;y<k;y++)for(let x=0;x<k;x++)a+=Math.min(1,baru[(r*k+y)*nx+c*k+x]);n[i]+=a*q*(MANNING[80]-n[i])}tani[i]=t*q/9;bangun[i]=b*q/9}
 // lingkar tepi = air keluar bebas (dianggap laut oleh mesin), jadi genangan tidak tertahan dinding kisi
 const lepas=Uint8Array.from(air);for(let r=0;r<my;r++)for(let c=0;c<mx;c++)if(!r||!c||r===my-1||c===mx-1)lepas[r*mx+c]=1;
 const G={nx:mx,ny:my,dx:bx*k,dy:by*k,bb:o.bb,z,n,laut:lepas,air,tani,bangun,lh,tajuk:T.tinggi,tajukRata:T.rata,ganti,lereng:lereng(o.z,nx,ny,k,bx,by)};
 // letak bendungan digeser ke sel terendah dalam ±200 m; sumber = sel itu dan tetangganya yang < 6 m lebih tinggi
 const C=Math.floor((o.titik[0]-o.bb[0])/(o.bb[2]-o.bb[0])*mx),R=Math.floor((o.bb[3]-o.titik[1])/(o.bb[3]-o.bb[1])*my),w=Math.max(1,Math.round(200/Math.min(G.dx,G.dy)));let b=-1;
 for(let r=Math.max(1,R-w);r<=Math.min(my-2,R+w);r++)for(let c=Math.max(1,C-w);c<=Math.min(mx-2,C+w);c++){const i=r*mx+c;if(!lepas[i]&&(b<0||z[i]<z[b]))b=i}
 if(b<0)throw new Error('Letak bendungan berada di laut atau di luar daerah perhitungan.');
 G.awal=b;G.sumber=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const i=b+y*mx+x;if(!lepas[i]&&z[i]<z[b]+6)G.sumber.push(i)}
 G.jalur=jalur(z,lepas,mx,my,b);G.jarak=panjang(G.jalur,mx,G.dx,G.dy);G.z0=z[b];if(o.palung)G.palung=palung(o,G,T.z,laut,zj);lapor(1);return G}
// palung sungai: letaknya dari elevasi asli (muka air sungainya datar), atau dari elevasi yang alurnya sudah diperbarui. G.jalur dan jarak titik km mengikuti garis sungainya
function palung(o,G,z1,laut,zj){const S=akar.HidroAlurSungai||require('./alur-sungai.js'),P=akar.HidroPalung||require('./genangan-palung.js'),A=S.alurDem(o.alur?z1:o.z,laut,o.nx,o.ny,o.bb,o.titik,zj),
  U1=A&&P.susun(A,z1,o.k,{nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,laut:G.laut},i=>jalur(G.z,G.laut,G.nx,G.ny,i)),gb=o.palung.garis;if(!U1){if(gb)throw new Error('Sungai tidak terbaca di garis ini. Geser garisnya.');return null}
 const batas=gb?(akar.HidroGarisBatas||require('./garis-batas.js')).pasang(U1,gb,G):null,U0=batas?batas.U:U1;
 const c=o.palung,T=c.tabel&&c.tabel.length?akar.HidroPenampang||require('./penampang-sungai.js'):null,X=T&&T.terapkan(U0,c.tabel),U=X?X.U:U0,tg=a=>X?Math.min(X.ki[a],X.ka[a]):0;
 // sungai yang melebar ke sel tetangga sudah dihitung di palungnya, jadi petak airnya tidak ikut merendahkan bantaran di sel itu
 // rupa = elevasi rata-rata sel untuk gambar 3D; tanpa ini palung sempit tampak sebagai parit selebar sel yang menghalangi sungainya
 G.rupa=G.z.slice();const nx=o.nx,k=o.k;for(let i=0;i<G.z.length;i++){if(G.laut[i])continue;const r=(i/G.nx|0)*k,c=i%G.nx*k;let s=0,m=0;for(let y=0;y<k;y++)for(let x=0;x<k;x++){const j=(r+y)*nx+c+x;if(!A.S[j]){s+=z1[j];m++}}if(m&&m<k*k)G.z[i]=s/m}
 U.i.forEach((i,a)=>{if(!G.laut[i])G.z[i]=U.tebing[a]+tg(a)});G.awal=U.i[0];G.sumber=[U.i[0]];G.jalur=[...U.i];G.jarak=[...U.jarak];const akhir=U.i[U.i.length-1];
 // cepat = palung sedalam debit 2 tahun dan kekasaran 25% lebih kecil, untuk waktu tiba tercepat
 // lebar dan n isian dipakai saat menaksir kedalaman; dasar isian menggantikan taksiran, lalu tinggi tanggul terendah ditambahkan ke tinggi tebing
 const n=U.n||P.N0,ukuran=p=>{const D=P.dalam({...U,tebing:U0.tebing},p);return X?D.map((d,a)=>{const z=X.dasar(a);return Math.max(.05,U.tebing[a]-(z===null?U0.tebing[a]-d:z))+tg(a)}):D};
 return{U,...(batas?{garis:batas.garis}:{}),laut:!(batas&&batas.garis.keluar)&&!!G.air[akhir],n,D:ukuran({ukur:c.ukur,q0:c.q0}),cepat:{n:U.n?U.n.map(v=>.75*v):.75*P.N0,D:ukuran(c)},...(X?{tg:Float32Array.from(U.i,(_,a)=>tg(a)),tanggul:X.ki.some(v=>v>0)||X.ka.some(v=>v>0)?T.sisi(U,X.ki,X.ka,{nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,laut:G.laut}):null}:{})}}
// titik tinjau tiap jarak bulat (1, 2, 5, 10, … km) di sepanjang jalur, paling banyak 6
function titik(G){const L=G.jarak[G.jarak.length-1]/1000,s=[.5,1,2,5,10,20,50].find(v=>L/v<=6.99)||100,o=[];for(let km=s;km<=L;km+=s)o.push({km,i:G.jalur[G.jarak.findIndex(d=>d>=km*1000)]});return o}
// ---------- kelas bahaya H1–H6 dari kedalaman D (m), kecepatan V (m/s), dan D·V maksimum ----------
// Ball dkk. (ed.), Australian Rainfall and Runoff (2019), Buku 6 Bab 7, Tabel 6.7.3 dan 6.7.4
function bahaya(D,V,DV){return DV<=.3&&D<=.3&&V<=2?1:DV<=.6&&D<=.5&&V<=2?2:DV<=.6&&D<=1.2&&V<=2?3:DV<=1&&D<=2&&V<=2?4:DV<=4&&D<=4&&V<=4?5:6}
// ---------- lereng untuk peta 3D ----------
// Kemiringan ke timur dan selatan (m/m) dari elevasi rinci, untuk cahaya di peta; −2…2 menjadi 0…255. Kisi diperkecil sampai paling besar 1.536. Tidak dipakai hitungan.
function lereng(z,nx,ny,k,dx,dy){const q=Math.max(1,Math.ceil(Math.max(nx,ny)/1536)),X=nx/q|0,Y=ny/q|0,g=new Uint8Array(X*Y*2),u=v=>Math.max(0,Math.min(255,Math.round((v+2)*63.75)));
 for(let r=0;r<Y;r++)for(let c=0;c<X;c++){const x=c*q,y=r*q,a=Math.max(0,x-q),b=Math.min(nx-1,x+q),d=Math.max(0,y-q),e=Math.min(ny-1,y+q),i=2*(r*X+c);g[i]=u((z[y*nx+b]-z[y*nx+a])/((b-a)*dx));g[i+1]=u((z[e*nx+x]-z[d*nx+x])/((e-d)*dy))}return{nx:X,ny:Y,g}}
const API={lereng,MANNING,LAHAN,KE,derajat,isiCelah,cariLaut,tajuk,jalur,panjang,susun,titik,bahaya};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroMedan=API;
})(typeof self!=='undefined'?self:this);
