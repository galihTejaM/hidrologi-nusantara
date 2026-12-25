// ===== Penyiap medan banjir 2D di hulu bendungan (tanpa DOM; dipakai Web Worker hulu-kerja.js dan uji Node) =====
// Dari elevasi 1 detik busur, kelas lahan 10 m, dan batas DAS menjadi kisi hitungan yang alur sungainya menerus sampai titik keluar.
// 1. Titik keluar = sel tepi DAS terendah di sekitar outlet Pekerjaan.
// 2. Arah alir: priority-flood 4 arah dari titik keluar, hanya di dalam DAS (Barnes dkk., 2014, Computers & Geosciences 62).
// 3. Sel yang menampung ≥ ambang luas dianggap alur sungai dan memakai elevasi terendah di dalam selnya, bukan rata-ratanya.
// 4. Punggungan semu di tengah alur (tajuk, jembatan, rata-rata sel) dipotong sampai setinggi alur di hulunya (breaching), jadi air tidak tertahan.
// 5. Kekasaran lereng dan bantaran menurut tutupan lahan. Sungai punya lebar, kedalaman, dan panjang sendiri (lihat ukuran()); kekasarannya di hulu-mesin.js.
(function(akar){'use strict';
const D=typeof module!=='undefined'&&module.exports?require('./genangan-medan.js'):akar.HidroMedan;
const LUAR=9000,AMBANG=1;// elevasi dinding di luar DAS (m); ambang alur sungai (km²)
// ---------- ukuran sungai ----------
// Debit penuh tebing dianggap sama dengan debit 2 tahun (lazimnya kala ulang 1,5–2 tahun) dan sebanding luas tampungan^0,75.
// Lebar (m) = 7,2 Q^0,5 (Andreadis, Schumann & Pavelsky, 2013, Water Resour. Res. 49, pers. 2a), atau lebar terukur di titik keluar yang mengecil ke hulu menurut Q^0,5.
// Kedalaman = kedalaman normal Manning yang tepat mengalirkan debit itu, dengan n Jarrett (1984); jadi sungai yang lebih sempit otomatis lebih dalam.
const PANGKAT=.75,lebar=Q=>7.2*Math.sqrt(Q),nJarrett=(S,R)=>Math.max(.04,.32*Math.pow(Math.min(.09,Math.max(.002,S)),.38)*Math.pow(Math.min(2.1,Math.max(.15,R)),-.16));
function dalam(Q,w,S){const s=Math.sqrt(Math.min(.09,Math.max(.002,S)));let D=1;for(let k=0;k<40;k++){const R=w*D/(w+2*D);D=Math.pow(Q*nJarrett(S,R)/(w*s)*Math.pow(D/R,2/3),.6)}return D}
// q2 = debit 2 tahun di titik keluar (m³/s), w0 = lebar terukur di titik keluar (m, boleh kosong), kw = pengali lebar untuk uji kepekaan
function ukuran(G,q2,w0,kw=1){const U=G.sungai,a0=U.a[U.h.indexOf(-1)],n=U.i.length,w=new Float32Array(n),d=new Float32Array(n);for(let k=0;k<n;k++){const Q=q2*Math.pow(U.a[k]/a0,PANGKAT);w[k]=Math.max(1,(w0>0?w0*Math.sqrt(Q/q2):lebar(Q))*kw);d[k]=dalam(Q,w[k],U.s[k])}return{...U,w,D:d}}
// ---------- batas DAS → sel ----------
// poligon = [[cincin, …], …]; pusat sel di dalam (aturan genap-ganjil tiap poligon), lubang di tengah ditutup, bagian terpisah yang kecil dibuang
function daerah(P,bb,nx,ny){const m=new Uint8Array(nx*ny),sx=(bb[2]-bb[0])/nx,sy=(bb[3]-bb[1])/ny;
 for(const C of P)for(let r=0;r<ny;r++){const y=bb[3]-(r+.5)*sy,X=[];for(const R of C)for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[j],b=R[i];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
  X.sort((a,b)=>a-b);for(let k=0;k+1<X.length;k+=2){const a=Math.max(0,Math.ceil((X[k]-bb[0])/sx-.5)),b=Math.min(nx-1,Math.floor((X[k+1]-bb[0])/sx-.5));for(let c=a;c<=b;c++)m[r*nx+c]=1}}
 const isi=(v,mulai)=>{const L=[],lihat=new Uint8Array(nx*ny);for(const s of mulai){if(lihat[s]||m[s]!==v)continue;const Q=[s];lihat[s]=1;for(let q=0;q<Q.length;q++){const i=Q[q],c=i%nx;for(const j of[c?i-1:-1,c<nx-1?i+1:-1,i-nx,i+nx<nx*ny?i+nx:-1])if(j>=0&&!lihat[j]&&m[j]===v){lihat[j]=1;Q.push(j)}}L.push(Q)}return{L,lihat}};
 const tepi=[];for(let c=0;c<nx;c++)tepi.push(c,(ny-1)*nx+c);for(let r=0;r<ny;r++)tepi.push(r*nx,r*nx+nx-1);
 const luar=isi(0,tepi).lihat;for(let i=0;i<m.length;i++)if(!m[i]&&!luar[i])m[i]=1;
 const semua=isi(1,m.keys()).L,besar=semua.reduce((a,b)=>b.length>a.length?b:a,[]);m.fill(0);for(const i of besar)m[i]=1;return{m,sel:besar.length}}
// ---------- priority-flood dari sel keluar ----------
// Antrean menurut (tinggi banjir, elevasi terendah sel, nomor sel): di cekungan datar air mengikuti dasar lembah, bukan arah nomor sel.
function alir(z,m,nx,ny,o){const N=nx*ny,F=new Float64Array(N),ind=new Int32Array(N).fill(-1),ada=new Uint8Array(N),H=[],u=[];
 const kecil=(a,b)=>F[a]!==F[b]?F[a]<F[b]:z[a]!==z[b]?z[a]<z[b]:a<b,masuk=i=>{let k=H.length;H.push(i);while(k){const p=(k-1)>>1;if(!kecil(i,H[p]))break;H[k]=H[p];k=p}H[k]=i},ambil=()=>{const a=H[0],x=H.pop(),n=H.length;if(n){let k=0;for(;;){let c=2*k+1;if(c>=n)break;if(c+1<n&&kecil(H[c+1],H[c]))c++;if(!kecil(H[c],x))break;H[k]=H[c];k=c}H[k]=x}return a};
 F[o]=z[o];ada[o]=1;masuk(o);while(H.length){const i=ambil(),c=i%nx;u.push(i);for(const j of[c?i-1:-1,c<nx-1?i+1:-1,i-nx,i+nx<N?i+nx:-1])if(j>=0&&m[j]&&!ada[j]){ada[j]=1;ind[j]=i;F[j]=Math.max(F[i],z[j]);masuk(j)}}
 return{u,ind}}
// luas yang ditampung tiap sel (km²)
function tampung(A,nx,ny,sel){const{u,ind}=A,a=new Float64Array(nx*ny);for(const i of u)a[i]=sel;for(let k=u.length-1;k>=0;k--){const i=u[k];if(ind[i]>=0)a[ind[i]]+=a[i]}return a}
// ---------- kisi hitungan ----------
// o = {z (nx×ny, 1″), L (3nx×3ny kelas lahan), nx, ny, k (sel 1″ per sel hitungan), bb, batas: [[cincin [lon, lat]…]…], keluar: [lon, lat] atau null}
function susun(o,lapor=()=>{}){const{nx,ny,k,bb}=o,g=D.derajat((bb[1]+bb[3])/2),dx=(bb[2]-bb[0])/nx*g.x*k,dy=(bb[3]-bb[1])/ny*g.y*k,mx=nx/k|0,my=ny/k|0,N=mx*my,W=3*nx,J=D.LAHAN.length;
 const rata=new Float32Array(N),dasar=new Float32Array(N),n=new Float32Array(N),tani=new Float32Array(N),bangun=new Float32Array(N),lh=new Uint16Array(N*J);
 const{m,sel}=daerah(o.batas,bb,mx,my);if(sel<50)throw new Error('Batas DAS terlalu kecil atau tidak terbaca untuk hitungan 2D.');lapor(.1);
 for(let r=0;r<my;r++)for(let c=0;c<mx;c++){const i=r*mx+c;let s=0,b=Infinity;for(let y=0;y<k;y++)for(let x=0;x<k;x++){const v=o.z[(r*k+y)*nx+c*k+x];s+=v;if(v<b)b=v}rata[i]=s/k/k;dasar[i]=b;
  let q=0,t=0,h=0;for(let y=0;y<3*k;y++)for(let x=0;x<3*k;x++){const v=o.L[(r*3*k+y)*W+c*3*k+x];q+=D.MANNING[v]||.04;if(D.KE[v]>=0)lh[i*J+D.KE[v]]++;if(v===40)t++;else if(v===50)h++}n[i]=q/9/k/k;tani[i]=t/9/k/k;bangun[i]=h/9/k/k}
 lapor(.4);
 // sel keluar: sel tepi DAS terendah dalam 500 m dari outlet; bila outlet tidak diketahui atau jauh dari batas, sel tepi terendah seluruh DAS
 let keluar=-1,zk=Infinity;const X=o.keluar?(o.keluar[0]-bb[0])/(bb[2]-bb[0])*mx-.5:0,Y=o.keluar?(bb[3]-o.keluar[1])/(bb[3]-bb[1])*my-.5:0,tepi=i=>{const c=i%mx;return!c||c===mx-1||i<mx||i>=N-mx||!m[i-1]||!m[i+1]||!m[i-mx]||!m[i+mx]};
 for(const jauh of o.keluar?[Math.max(500,2*Math.max(dx,dy)),2000,Infinity]:[Infinity]){for(let i=0;i<N;i++)if(m[i]&&dasar[i]<zk&&tepi(i)&&(jauh===Infinity||Math.hypot((i%mx-X)*dx,((i/mx|0)-Y)*dy)<=jauh)){zk=dasar[i];keluar=i}if(keluar>=0)break}
 const A1=dx*dy/1e6,luas=sel*A1,ambang=Math.min(AMBANG,Math.max(luas/50,4*A1));
 let A=alir(rata,m,mx,my,keluar),ac=tampung(A,mx,my,A1);const z=Float32Array.from(rata,(v,i)=>ac[i]>=ambang?dasar[i]:v);lapor(.6);
 A=alir(z,m,mx,my,keluar);ac=tampung(A,mx,my,A1);const{u,ind}=A;
 for(let q=u.length-1;q>=0;q--){const i=u[q],j=ind[i];if(j>=0&&z[j]>z[i])z[j]=z[i]}
 // sungai utama: dari titik keluar ke hulu mengikuti anak sungai dengan luas tampungan terbesar
 const anak=new Int32Array(N).fill(-1);for(const i of u)if(ind[i]>=0&&(anak[ind[i]]<0||ac[i]>ac[anak[ind[i]]]))anak[ind[i]]=i;const jl=[keluar];for(let i=anak[keluar];i>=0&&ac[i]>=ambang;i=anak[i])jl.push(i);
 const laut=new Uint8Array(N);laut[keluar]=1;for(let i=0;i<N;i++)if(!m[i])z[i]=LUAR;
 lapor(1);const alur=garisAlur(u,ind,ac,mx,Math.min(ambang,Math.max(ambang/4,4*A1)));return{nx:mx,ny:my,dx,dy,bb,z,n,laut,das:m,sungai:sungai(alur,z,ac,ambang,mx,dx,dy),ac:Float32Array.from(ac),tani,bangun,lh,luas,ambang,rupa:rata,relief:relief(o.z,nx,ny,k,dx/k,dy/k),awal:keluar,keluar,jalur:jl,jarak:D.panjang(jl,mx,dx,dy),alur,tajuk:0}}
// ---------- bayangan medan untuk peta ----------
// Lambert, matahari dari barat laut setinggi 48°, lereng ditegaskan 1,6 kali; 170 = bidang datar. Kisi 1″ diperkecil sampai paling besar 2.048.
function relief(z,nx,ny,k,dx,dy){const q=Math.max(1,Math.ceil(Math.max(nx,ny)/2048)),X=nx/q|0,Y=ny/q|0,s=new Uint8Array(X*Y),t=48*Math.PI/180,l=Math.cos(t)*Math.SQRT1_2,u=Math.sin(t);
 for(let r=0;r<Y;r++)for(let c=0;c<X;c++){const x=c*q,y=r*q,a=Math.max(0,x-q),b=Math.min(nx-1,x+q),d=Math.max(0,y-q),e=Math.min(ny-1,y+q),gx=(z[y*nx+b]-z[y*nx+a])/((b-a)*dx)*1.6,gy=(z[e*nx+x]-z[d*nx+x])/((e-d)*dy)*1.6;s[r*X+c]=Math.max(0,Math.min(255,170*(gx*l+gy*l+u)/u/Math.sqrt(gx*gx+gy*gy+1)))}return{nx:X,ny:Y,s}}
// ---------- garis alur untuk peta ----------
// Sel dengan tampungan ≥ min km² menjadi garis yang dihaluskan; hanya untuk menggambar, hitungan tetap per sel.
// Hasil: i = nomor sel (anak sungai kecil lebih dulu), h = urutan sel hilirnya (−1 di titik keluar), a = urutan sel hulu utamanya, x dan y = letak halus (satuan sel), b = besar relatif 0–1
function garisAlur(u,ind,ac,nx,min){const L=u.filter(i=>ac[i]>=min).sort((a,b)=>ac[a]-ac[b]),n=L.length,ke=new Map(L.map((i,k)=>[i,k])),h=Int32Array.from(L,i=>ind[i]>=0?ke.get(ind[i]):-1),a=new Int32Array(n).fill(-1);
 for(let k=0;k<n;k++)if(h[k]>=0)a[h[k]]=k;// urut menaik, jadi yang tersisa adalah anak sungai terbesar
 let x=Float32Array.from(L,i=>i%nx+.5),y=Float32Array.from(L,i=>((i/nx)|0)+.5);for(let p=0;p<8;p++){const X=x.slice(),Y=y.slice();for(let k=0;k<n;k++)if(h[k]>=0&&a[k]>=0){X[k]=x[k]/2+(x[h[k]]+x[a[k]])/4;Y[k]=y[k]/2+(y[h[k]]+y[a[k]])/4}x=X;y=Y}
 return{i:Int32Array.from(L),h,a,x,y,b:Float32Array.from(L,i=>Math.sqrt(ac[i]/ac[L[n-1]]))}}
// ---------- simpul sungai untuk mesin ----------
// B = garis alur; yang menampung ≥ ambang menjadi sungai. Panjang ruas menurut garis halusnya; kemiringan dasar diukur ±600 m ke hilir.
function sungai(B,z,ac,ambang,nx,dx,dy){const P=[...B.i.keys()].filter(k=>ac[B.i[k]]>=ambang),ke=new Map(P.map((k,q)=>[k,q])),n=P.length,L=new Float32Array(n),s=new Float32Array(n),h=Int32Array.from(P,k=>B.h[k]<0?-1:ke.get(B.h[k])),kecil=.5*Math.min(dx,dy);
 P.forEach((k,q)=>{const o=B.h[k];L[q]=o<0?.8*dx:Math.max(kecil,Math.hypot((B.x[k]-B.x[o])*dx,(B.y[k]-B.y[o])*dy))});
 for(let q=0;q<n;q++){let j=q,t=0;while(t<600&&h[j]>=0){t+=L[j];j=h[j]}s[q]=t?(z[B.i[P[q]]]-z[B.i[P[j]]])/t:.002}
 return{i:Int32Array.from(P,k=>B.i[k]),h,L,s,a:Float32Array.from(P,k=>ac[B.i[k]])}}
// debit rata-rata 5 menit supaya riak antar langkah tidak dibaca sebagai puncak; hasil [[jam, m³/s], …]
const lima=q=>{const o=[];for(let i=0;i+5<=q.length;i+=5)o.push([(i+2.5)/60,(q[i]+q[i+1]+q[i+2]+q[i+3]+q[i+4])/5]);return o};
const API={susun,ukuran,lebar,dalam,nJarrett,daerah,alir,tampung,lima,LUAR};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroHuluMedan=API;
})(typeof self!=='undefined'?self:this);
