// ===== Penampang sungai dan tanggul isian pengguna untuk genangan 2D (tanpa DOM; dipakai kartu 10.4, genangan-medan.js, genangan-mesin.js, dan uji Node) =====
// Satu baris = [km dari titik awal, lebar (m), kedalaman dari tebing ke dasar (m), elevasi tebing (m), n Manning, tinggi tanggul kiri (m), tinggi tanggul kanan (m)]; null = tidak diisi.
// Di antara dua penampang nilainya diinterpolasi lurus. Di luar penampang ujung, lebar, kedalaman, dan n memakai penampang terdekat; elevasi tebing dan tanggul tidak diteruskan.
// Kolom yang seluruhnya kosong tetap memakai nilai dari DEM (genangan-palung.js).
(function(akar){'use strict';
const KOL=['km','b','d','e','n','ki','ka'],BATAS={km:[0,500],b:[1,5000],d:[.1,60],e:[-20,5000],n:[.01,.3],ki:[0,30],ka:[0,30]};
const ada=v=>typeof v==='number'&&isFinite(v);
// baris yang bisa dipakai (urut km) dan yang salah: [{i, k (kolom)}]; km kembar ditolak
function periksa(T){const salah=[],lihat=new Set(),baris=[];(T||[]).forEach((r,i)=>{const s=[];KOL.forEach((k,q)=>{const v=r[q];if(k==='km'?!ada(v)||v<BATAS.km[0]||v>BATAS.km[1]||lihat.has(v):ada(v)&&(v<BATAS[k][0]||v>BATAS[k][1]))s.push({i,k})});if(ada(r[0]))lihat.add(r[0]);if(s.length)salah.push(...s);else if(r.slice(1).some(ada))baris.push(r)});return{baris:baris.sort((a,b)=>a[0]-b[0]),salah}}
// nilai kolom q di km x; luar = false: null di luar penampang pertama dan terakhir yang mengisinya
function nilai(T,q,x,luar=true){const P=T.filter(r=>ada(r[q]));if(!P.length)return null;const a=P[0],b=P[P.length-1];if(x<=a[0]||x>=b[0])return luar||x===a[0]||x===b[0]?(x<=a[0]?a:b)[q]:null;const k=P.findIndex(r=>r[0]>x),u=P[k-1],v=P[k];return u[q]+(v[q]-u[q])*(x-u[0])/(v[0]-u[0])}
// tanggul hanya ada di antara dua penampang berurutan yang keduanya bertanggul di sisi itu (tepat di penampangnya juga)
function tanggulDi(T,q,x){for(let k=1;k<T.length;k++){const a=T[k-1],b=T[k];if(x>=a[0]&&x<=b[0]&&a[q]>0&&b[q]>0)return a[q]+(b[q]-a[q])*(x-a[0])/(b[0]-a[0])}return 0}
const median=a=>{const b=Float64Array.from(a).sort(),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:0};
// median di sekitar simpul a (±r m). Dipakai untuk tinggi tebing di atas muka air sungai, yang tidak ikut miring, jadi di ujung sungai cukup satu arah:
// tebing jurang tepat di hilir bendungan tidak menaikkan dasar sungainya
function sekitar(U,v,a,r){const J=U.jarak,n=J.length,o=[];for(let q=a;q>=0&&J[a]-J[q]<=r;q--)o.push(v[q]);for(let q=a+1;q<n&&J[q]-J[a]<=r;q++)o.push(v[q]);return median(o)}
// U = sungai dari DEM (genangan-palung.js); T = baris dari periksa(). Hasil: U baru dengan lebar, n, dan tebing isian; dasar(a) = elevasi dasar menurut isian atau null; ki, ka = tinggi tanggul di atas tebing
function terapkan(U,T){const n=U.i.length,km=Array.from(U.jarak,v=>v/1000),V={...U,isian:true,tebing:Float32Array.from(U.tebing)},isi=q=>T.some(r=>ada(r[q]));
 if(isi(1))V.w=Float32Array.from(km,x=>nilai(T,1,x));if(isi(4))V.n=Float32Array.from(km,x=>nilai(T,4,x));
 // elevasi tebing: selisih isian terhadap tebing DEM (median ±1 km) yang diinterpolasi, jadi bentuk lembah di antara dua penampang tetap dari DEM
 const t=Array.from(U.tebing,(v,a)=>v-U.muka[a]),halus=t.map((_,a)=>U.muka[a]+sekitar(U,t,a,1000)),E=T.filter(r=>ada(r[3])&&r[0]<=km[n-1]).map(r=>{let k=0;km.forEach((x,a)=>{if(Math.abs(x-r[0])<Math.abs(km[k]-r[0]))k=a});return[km[k],r[3]-halus[k]]}),geser=km.map(x=>nilai(E,1,x,false));
 geser.forEach((g,a)=>{if(g!==null)V.tebing[a]=halus[a]+g});
 const dep=isi(2)?km.map(x=>nilai(T,2,x)):null;
 return{U:V,ukur:!!dep,dasar:a=>!dep?null:geser[a]!==null?V.tebing[a]-dep[a]:U.muka[a]+sekitar(U,t,a,2000)-dep[a],ki:km.map(x=>tanggulDi(T,5,x)),ka:km.map(x=>tanggulDi(T,6,x))}}
// Sisi sel yang bertanggul. Tanggul terendah dari kedua sisi sudah menjadi tinggi sel sungai (z); sisi yang lebih tinggi dicatat di sini dan dialirkan sebagai ambang.
// K = {nx, ny, dx, dy, z, laut}. Hasil: i (sel sungai), j (sel sebelahnya), x (puncak tanggul di atas z sel sungai), L (panjang sisi), f (nomor sisi), t (1 = sisi utara–selatan, larik qy),
// batas[a] = tinggi puncak tanggul terendah di atas z simpul a (Infinity = tanpa tanggul)
function sisi(U,ki,ka,K){const A=[-K.nx,1,K.nx,-1],n=U.i.length,ke=new Map(),X=[],batas=new Float32Array(n).fill(Infinity),lihat=new Set(),o=[];U.i.forEach((i,a)=>ke.set(i,a));
 for(let a=0;a<n-1;a++){const d=A.indexOf(U.i[a+1]-U.i[a]),u=a?A.indexOf(U.i[a-1]-U.i[a]):(d+2)%4,m=Math.min(ki[a],ka[a]),x=[null,null,null,null];if(d<0||u<0)continue;
  // dari arah hulu searah jarum jam sampai arah hilir = sisi kiri (menghadap hilir)
  for(let q=(u+1)%4;q!==d;q=(q+1)%4)x[q]=ki[a]-m;for(let q=(d+1)%4;q!==u;q=(q+1)%4)x[q]=ka[a]-m;if(!a)x[u]=Math.max(ki[0],ka[0])-m;/* ujung hulu tertutup tubuh bendungan atau tebing */X.push([a,x]);if(ki[a]>0||ka[a]>0)batas[a]=m>0?0:Math.max(ki[a],ka[a])}
 const sebelah=new Map(X);for(const[a,x]of X){const i=U.i[a],r=i/K.nx|0,c=i%K.nx;for(let q=0;q<4;q++){if(x[q]===null||q===0&&!r||q===2&&r===K.ny-1||q===3&&!c||q===1&&c===K.nx-1)continue;const j=i+A[q],f=q===0?i:q===2?j:q===3?i:j,t=q%2?0:1,kunci=f*2+t;if(lihat.has(kunci))continue;lihat.add(kunci);
   let p=K.z[i]+x[q];const b=ke.get(j);if(b!==undefined&&sebelah.has(b)){const y=sebelah.get(b)[(q+2)%4];if(y!==null)p=Math.max(p,K.z[j]+y)}
   if(p>Math.max(K.z[i],K.laut[j]?-Infinity:K.z[j])+.01)o.push([i,j,p-K.z[i],t?K.dx:K.dy,f,t])}}
 const F=(q,J)=>J.from(o,v=>v[q]);return{i:F(0,Int32Array),j:F(1,Int32Array),x:F(2,Float32Array),L:F(3,Float32Array),f:F(4,Int32Array),t:F(5,Uint8Array),batas}}
// debit di atas puncak tanggul (m³/s): ambang lebar 1,7·L·H^1,5, dikurangi bila hilirnya ikut terendam (Villemonte, 1947). Hu, Hd = tinggi air di atas puncak
const ambang=(L,Hu,Hd)=>!(Hu>0)?0:1.7*L*Hu*Math.sqrt(Hu)*(Hd>0?Math.pow(Math.max(0,1-Math.pow(Math.min(1,Hd/Hu),1.5)),.385):1);
// Taksiran penampang dari sungai di data elevasi (P = G.palung): [km, lebar, kedalaman, elevasi tebing, null, null, null], tiap jarak bulat dan di ujungnya; nilai tengah ±1 km
function taksiran(P){const U=P.U,n=U.i.length-1,akhir=U.jarak[n]/1000,s=[.5,1,2,5,10].find(v=>akhir/v<=8)||20,K=[];for(let k=0;k<=akhir;k+=s)K.push(k);if(akhir-K[K.length-1]>s*.3)K.push(Math.floor(akhir*10)/10);
 const t=Array.from(U.tebing,(v,a)=>v-U.muka[a]),D=t.map((v,a)=>P.cepat.D[a]-v),w=Array.from(U.w);return K.map(km=>{let a=0;for(let q=0;q<n;q++)if(Math.abs(U.jarak[q]/1000-km)<Math.abs(U.jarak[a]/1000-km))a=q;const h=sekitar(U,t,a,1000);return[km,Math.max(1,Math.round(sekitar(U,w,a,1000))),+Math.max(.1,h+sekitar(U,D,a,1000)).toFixed(1),+(U.muka[a]+h).toFixed(1),null,null,null]})}
const API={taksiran,KOL,BATAS,periksa,nilai,tanggulDi,terapkan,sisi,ambang};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroPenampang=API;
})(typeof self!=='undefined'?self:this);
