// ===== Data untuk genangan 2D: elevasi hilir bendungan dan tutupan lahan (kartu tab 10) =====
// Urutan elevasi: berkas GeoTIFF pengguna (mis. DEMNAS atau LiDAR) → Copernicus DEM GLO-30 lewat server (server/hujan-worker, GET /medan)
// → Terrain Tiles, hanya bila server tidak bisa dihubungi, dengan peringatan karena di dataran rendah dapat beberapa meter lebih tinggi.
// Potongan berkas dari server disimpan di perangkat (simpanan-peta.js), jadi daerah yang sama tidak diunduh lagi walaupun aplikasi ditutup.
// Tutupan lahan: ESA WorldCover 2021 10 m lewat server yang sama; cadangannya WMS publik peta-lahan.js. Yang dikirim ke server hanya nomor ubin 1° dan token login.
(function(){'use strict';
const S=1/3600,SEL_MAKS=4.2e5,SISI_KM=60;// S = 1 detik busur; paling banyak 420.000 sel hitungan; sisi daerah hitungan paling panjang 60 km
const server=()=>String((window.HIDRO_HUJAN||{}).server||'').replace(/\/+$/,'');
const napas=()=>new Promise(r=>setTimeout(r));
// ---------- daerah hitungan ----------
// Jalur air ditelusuri dulu pada relief kasar supaya kotak hitungan mengikuti arah sungai, di mana pun letak bendungannya.
// titik jalur [bujur, lintang, jarak (m)] sampai km (atau laut), dan pembaca elevasi kasarnya
async function telusur(lon,lat,km){const g=HidroMedan.derajat(lat),R=Math.min(km,SISI_KM/2+10)*1000,bb=[lon-R/g.x,lat-R/g.y,lon+R/g.x,lat+R/g.y],n=360,z=await HidroPetaDasar.kisi(bb,n,n),dx=2*R/n;
 for(let i=0;i<z.length;i++)if(!isFinite(z[i]))z[i]=0;
 const laut=HidroMedan.cariLaut(z,n,n,dx*dx),m=n>>1;let a=m*n+m;for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){const i=(m+y)*n+m+x;if(z[i]<z[a])a=i}
 const J=HidroMedan.jalur(z,laut,n,n,a),P=HidroMedan.panjang(J,n,dx,dx),titik=[];
 for(let k=0;k<J.length&&P[k]<=km*1000;k++)titik.push([bb[0]+(J[k]%n+.5)/n*(bb[2]-bb[0]),bb[3]-(((J[k]/n)|0)+.5)/n*(bb[3]-bb[1]),P[k]]);
 return{titik,tinggi:(x,y)=>{const c=Math.floor((x-bb[0])/(bb[2]-bb[0])*n),r=Math.floor((bb[3]-y)/(bb[3]-bb[1])*n);return c<0||r<0||c>=n||r>=n?Infinity:z[r*n+c]}}}
// garis = ujung garis batas (garis-kartu.js) yang harus ikut termuat
async function daerah(lon,lat,km,garis=[]){const g=HidroMedan.derajat(lat),t=Math.min(7e3,Math.max(3e3,km*200));let w=lon,e=lon,s=lat,u=lat;
 for(const[x,y]of(await telusur(lon,lat,km)).titik){if((x-w)*g.x>SISI_KM*1e3-2*t||(e-x)*g.x>SISI_KM*1e3-2*t||(y-s)*g.y>SISI_KM*1e3-2*t||(u-y)*g.y>SISI_KM*1e3-2*t)break;w=Math.min(w,x);e=Math.max(e,x);s=Math.min(s,y);u=Math.max(u,y)}
 const o=[w-t/g.x,s-t/g.y,e+t/g.x,u+t/g.y];for(const[x,y]of garis){o[0]=Math.min(o[0],x-1e3/g.x);o[1]=Math.min(o[1],y-1e3/g.y);o[2]=Math.max(o[2],x+1e3/g.x);o[3]=Math.max(o[3],y+1e3/g.y)}
 if((o[2]-o[0])*g.x>SISI_KM*1e3+2*t||(o[3]-o[1])*g.y>SISI_KM*1e3+2*t)throw Object.assign(new Error('Garis batas terlalu jauh. Pasang garisnya dalam 60 km.'),{jelas:1});return o}
// Panjang sisi kelipatan 60 sel supaya kisi 1″ sama untuk semua ukuran sel.
// kisi 1″ sejajar piksel GLO-30 (pusat piksel di kelipatan 1″); k = banyaknya sel 1″ per sel hitungan
function kisi(bb,k){const luas=(bb[2]-bb[0])*(bb[3]-bb[1])/S/S;while(luas/k/k>SEL_MAKS||60%k)k++;const c0=Math.floor(bb[0]/S),r0=Math.ceil(bb[3]/S),q=60,nx=Math.ceil((bb[2]/S-c0)/q)*q,ny=Math.ceil((r0-bb[1]/S)/q)*q,w=(c0-.5)*S,n=(r0+.5)*S;
 return{nx,ny,k,bb:[w,n-ny*S,w+nx*S,n]}}
// ---------- GeoTIFF (berkas pengguna atau ubin server) → kisi K; hanya sel yang masih NaN yang diisi ----------
// Tiap sel memakai rata-rata sampai 4×4 titik yang diinterpolasi, jadi data yang lebih rapat ikut diringkas dan bukan dicuplik.
async function isiDariTiff(berkas,K,z){const T=await tiffOpen(berkas),G=tiffGeo(T);if(G.note==='utm?')G.crs=utmGuess((K.bb[0]+K.bb[2])/2,(K.bb[1]+K.bb[3])/2);
 const geo=!!G.crs.geo,fw=(x,y)=>geo?[x,y]:tmFwd(G.crs,x,y),sm=geo?S:S*111e3,X=[],Y=[];for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const q=fw(K.bb[0]+(K.bb[2]-K.bb[0])*i/8,K.bb[1]+(K.bb[3]-K.bb[1])*j/8);X.push(q[0]);Y.push(q[1])}
 const st=Math.max(1,Math.floor(sm/4/G.sx));let c0=Math.max(0,Math.floor((Math.min(...X)-G.x0)/G.sx)-2),r0=Math.max(0,Math.floor((G.y0-Math.max(...Y))/G.sy)-2);const c1=Math.min(T.W,Math.ceil((Math.max(...X)-G.x0)/G.sx)+3),r1=Math.min(T.H,Math.ceil((G.y0-Math.min(...Y))/G.sy)+3);if(c1-c0<2||r1-r0<2)return 0;
 const D=await tiffWindow(T,c0,r0,c1,r1,st),v=D.z,nod=T.nodata;for(let i=0;i<v.length;i++)if(!(v[i]>-500&&v[i]<9000)||(isFinite(nod)&&Math.abs(v[i]-nod)<1e-6))v[i]=NaN;
 const sx=G.sx*st,sy=G.sy*st,x0=G.x0+c0*G.sx,y0=G.y0-r0*G.sy,m=Math.max(1,Math.min(4,Math.round(sm/sx)));let isi=0;
 for(let r=0;r<K.ny;r++){if(r%150===149)await napas();for(let c=0;c<K.nx;c++){const i=r*K.nx+c;if(z[i]===z[i])continue;let a=0,n=0;
   for(let y=0;y<m;y++)for(let x=0;x<m;x++){const q=fw(K.bb[0]+(c+(x+.5)/m)*S,K.bb[3]-(r+(y+.5)/m)*S),fc=(q[0]-x0)/sx-.5,fr=(y0-q[1])/sy-.5,p=Math.floor(fc+1e-6),o=Math.floor(fr+1e-6);if(p<0||o<0||p>=D.ow||o>=D.oh)continue;
    const u=Math.max(0,fc-p),w=Math.max(0,fr-o),j=o*D.ow+p,A=v[j],B=p+1<D.ow?v[j+1]:A,C=o+1<D.oh?v[j+D.ow]:A,E=p+1<D.ow&&o+1<D.oh?v[j+D.ow+1]:A,h=u<1e-3&&w<1e-3?A:A*(1-u)*(1-w)+B*u*(1-w)+C*(1-u)*w+E*u*w;if(h===h){a+=h;n++}}
   if(n){z[i]=a/n;isi++}}}
 return isi}
// berkas semu di atas server: potongan byte diambil saat diperlukan; kepala berkas (32 KB) sekali ambil
function ubinServer(nama,tok,maju,jenis=''){const KEP=32768;let kepala=null;const ambil=async(a,n)=>{const k=`medan|${nama}${jenis}|${a}|${n}`,s=await HidroSimpananPeta.ambil(k);if(s){maju(s.byteLength);return s.byteLength?s:null}// kosong = ubin tidak ada (laut)
  const token=await tok(),h=new AbortController(),tm=setTimeout(()=>h.abort(),60000);
  try{const r=await fetch(`${server()}/medan?ubin=${nama}&a=${a}&n=${n}${jenis}`,{signal:h.signal,headers:{Authorization:'Bearer '+token}});if(r.status===204){HidroSimpananPeta.taruh(k,'medan',new ArrayBuffer(0),0);return null}if(!r.ok)throw new Error('server '+r.status);const b=await r.arrayBuffer();HidroSimpananPeta.taruh(k,'medan',b,b.byteLength);maju(b.byteLength);return b}finally{clearTimeout(tm)}};
 return{siap:async()=>(kepala=await ambil(0,KEP))!==null,slice:(a,b)=>({arrayBuffer:async()=>b<=KEP?kepala.slice(a,b):ambil(a,b-a)})}}
// token hanya diminta bila ada potongan yang belum tersimpan
const masuk=async()=>{const u=window.HidroCloud&&HidroCloud.user&&HidroCloud.user();if(!server()||!u)throw new Error('belum masuk akun');return u.getIdToken()};
const namaUbin=(x,y)=>(y<0?'S':'N')+String(Math.abs(y)).padStart(2,'0')+'E'+String(x).padStart(3,'0');
async function dariServer(K,z,maju){const N=[];
 for(let y=Math.floor(K.bb[1]+S);y<K.bb[3]-S;y++)for(let x=Math.floor(K.bb[0]+S);x<K.bb[2]-S;x++)N.push(namaUbin(x,y));
 let k=0;for(const n of N){const U=ubinServer(n,masuk,()=>maju(Math.min(.95,(k+.5)/N.length)));if(await U.siap())await isiDariTiff(U,K,z);maju(++k/N.length)}
 for(let i=0;i<z.length;i++)if(!(z[i]===z[i]))z[i]=0}// ubin yang tidak ada = laut
// o = {bb, k, berkas}; hasil {nx, ny, k, bb, z, sumber: 'berkas'|'glo30'|'ubin', bagian (0–1 terisi dari berkas)}
let EL=null,LH=null;// data daerah terakhir di memori, jadi mengganti bukaan atau ukuran sel tidak mengunduh ulang
const kunci=(K,b)=>K.bb.map(v=>v.toFixed(6)).join()+(b?'|'+b.name+b.size+b.lastModified:'');
async function elevasi(bb,k,berkas,maju){const K=kisi(bb,k),kc=kunci(K,berkas);if(EL&&EL.kc===kc)return{...EL.o,k:K.k,z:EL.o.z.slice()};const o=await ambilElevasi(K,berkas,maju);if(o.isi!=='ubin')EL={kc,o:{...o,z:o.z.slice()}};return o}
async function ambilElevasi(K,berkas,maju){const z=new Float32Array(K.nx*K.ny).fill(NaN);let n=0;
 if(berkas){n=await isiDariTiff(berkas,K,z);maju(.4);if(!n)throw Object.assign(new Error('Berkas DEM tidak mencakup daerah perhitungan.'),{jelas:1})}
 const o={...K,z,bagian:n/z.length,sumber:berkas?'berkas':'glo30',isi:''};if(o.bagian>.999)return o;
 try{await dariServer(K,z,p=>maju(berkas?.4+.6*p:p));o.isi='glo30'}
 catch(e){const t=await HidroPetaDasar.kisi(K.bb,K.nx,K.ny);for(let i=0;i<z.length;i++)if(!(z[i]===z[i]))z[i]=isFinite(t[i])?t[i]:0;o.isi='ubin';if(!berkas)o.sumber='ubin'}
 maju(1);return o}
// kelas lahan 10 m (3×3 per sel 1″); potongan yang gagal diulang sampai 3 kali; null bila layanan tidak bisa dihubungi
async function lahan(K,maju){const kc=kunci(K);if(LH&&LH.kc===kc)return LH.L.slice();let L=null;try{L=await lahanServer(K,maju)}catch(_){L=await lahanWms(K,maju)}if(L)LH={kc,L:L.slice()};return L}
// berkas asli WorldCover lewat server: kelas dibaca langsung, per lajur supaya hemat memori
async function lahanServer(K,maju){const W=3*K.nx,H=3*K.ny,L=new Uint8Array(W*H),d=S/3,N=[];for(let y=Math.floor(K.bb[1]/3)*3;y<K.bb[3];y+=3)for(let x=Math.floor(K.bb[0]/3)*3;x<K.bb[2];x+=3)N.push([x,y]);
 for(let k=0;k<N.length;k++){const U=ubinServer(namaUbin(...N[k]),masuk,()=>{},'&isi=lahan');if(!await U.siap())continue;const T=await tiffOpen(U),G=tiffGeo(T),X=new Int32Array(W),Y=new Int32Array(H);
  // letak piksel sumber (12.000 per 1°) untuk tiap sel lahan (10.800 per 1°): piksel yang memuat pusat selnya
  for(let c=0;c<W;c++)X[c]=Math.floor((K.bb[0]+(c+.5)*d-G.x0)/G.sx);for(let r=0;r<H;r++)Y[r]=Math.floor((G.y0-K.bb[3]+(r+.5)*d)/G.sy);
  const c0=Math.max(0,X[0]),c1=Math.min(T.W,X[W-1]+1);if(c1<=c0)continue;for(let r=0;r<H;){if(Y[r]<0){r++;continue}if(Y[r]>=T.H)break;const y0=Y[r],y1=Math.min(T.H,(Math.floor(y0/1024)+1)*1024,Y[H-1]+1),D=await tiffWindow(T,c0,y0,c1,y1,1);
   for(;r<H&&Y[r]<y1;r++)for(let c=0;c<W;c++){const x=X[c];if(x>=c0&&x<c1)L[r*W+c]=D.z[(Y[r]-y0)*D.ow+x-c0]||0}maju((k+r/H)/N.length);await napas()}}
 maju(1);return L}
async function lahanWms(K,maju){const W=3*K.nx,H=3*K.ny,L=new Uint8Array(W*H),U=1620,job=[];for(let y=0;y<H;y+=U)for(let x=0;x<W;x+=U)job.push([x,y,Math.min(U,W-x),Math.min(U,H-y)]);const n=job.length;let k=0,gagal=0;
 const kerja=async()=>{while(job.length){const[x,y,w,h,ke=0]=job.shift(),b=[K.bb[3]-(y+h)*S/3,K.bb[0]+x*S/3,K.bb[3]-y*S/3,K.bb[0]+(x+w)*S/3];
   try{const im=await HidroPetaDasar.gambar(`${HidroPetaLahan.WMS}&bbox=${b.map(v=>v.toFixed(7)).join(',')}&width=${w}&height=${h}`,20000),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(im,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
    for(let r=0;r<h;r++)for(let q=0;q<w;q++){const i=4*(r*w+q);if(d[i+3]>127)L[(y+r)*W+x+q]=HidroPetaLahan.kelasWarna(d[i]<<16|d[i+1]<<8|d[i+2])}}catch(_){if(ke<3){await new Promise(r=>setTimeout(r,1500*(ke+1)));job.push([x,y,w,h,ke+1]);continue}gagal++}
   maju(++k/n);await napas()}};
 await Promise.all([kerja(),kerja(),kerja()]);return gagal?null:L}
window.HidroGenanganSumber={telusur,daerah,kisi,elevasi,lahan,isiDariTiff};
})();
