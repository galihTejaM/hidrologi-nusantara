// ===== Gambar rinci lapisan tutupan lahan WorldCover untuk Plotting peta (tab 10) =====
// Kelas 10 m: ESA WorldCover 2021 v200 (CC BY 4.0) dari WMS publik Terrascope/VITO (docs.terrascope.be), dikenali dari warna resminya.
// Bayangan relief: HidroPetaDasar (Terrain Tiles, Horn 1981). Hanya tampilan: luas kelas dan CN tetap dari raster PG.lc.
(function(){'use strict';
const WMS='https://titiler.terrascope.be/wms?service=WMS&version=1.3.0&request=GetMap&layers=esa-worldcover-map-10m-2021-v2_map&styles=&crs=EPSG:4326&format=image/png&transparent=true&time=2021-01-01',MAKS=1600,napas=()=>new Promise(r=>setTimeout(r));// 1600 px cukup untuk A4 200 dpi; napas = beri kesempatan layar menanggapi sentuhan
// kode kelas -> [warna resmi di layanan, warna di aplikasi]
const KELAS={10:['006400','#5ea05c'],20:['ffbb22','#b9b85a'],30:['ffff4c','#e6e596'],40:['f096ff','#ecaa60'],50:['fa0000','#d65448'],60:['b4b4b4','#cbaa82'],70:['f0f0f0','#eef2f5'],80:['0064c8','#4a92d6'],90:['0096a0','#78c8b4'],95:['00cf75','#2e8b74'],100:['fae6a0','#d9cfa0']};
const kode=nama=>+(/\(WorldCover (\d+)\)$/.exec(nama||'')||[])[1]||0,warna=nama=>(KELAS[kode(nama)]||[])[1];
const DARI=new Map(Object.entries(KELAS).map(([k,q])=>[parseInt(q[0],16),+k])),kelasWarna=w=>DARI.get(w)||0;// warna layanan (0xRRGGBB) -> kode kelas
const HASIL=new Map(),JALAN=new Map(),kunci=(L,W)=>L.uid+'|'+[...W.values()].join();
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// indeks kelas tiap piksel w×h dari raster dasar R; bila P (piksel layanan 10 m) ada, dipakai kelas rincinya selama kelas itu ada di legenda
async function kelasPiksel(R,nama,w,h,P){const o=new Uint8Array(w*h),K=new Map();nama.forEach((n,i)=>{const q=KELAS[kode(n)];if(q)K.set(parseInt(q[0],16),i)});const ada=new Uint8Array(256);R.a.forEach(v=>{ada[v]=1});
 for(let j=0;j<h;j++){if(j&&j%300===0)await napas();const r=Math.min(R.ny-1,Math.floor((j+.5)/h*R.ny))*R.nx;for(let i=0;i<w;i++){let v=R.a[r+Math.min(R.nx-1,Math.floor((i+.5)/w*R.nx))];if(P&&v){const q=4*(j*w+i),k=P[q+3]>127?K.get(P[q]<<16|P[q+1]<<8|P[q+2]):0;if(k&&ada[k])v=k}o[j*w+i]=v}}return o}
async function buat(L,W){const R=L.ras,D=HidroPetaDasar,s=R.n-R.ny*R.d,e=R.w+R.nx*R.d,m=111320*Math.cos((R.n+s)/2*Math.PI/180),sk=Math.min(1,MAKS/Math.max((e-R.w)*m/10,(R.n-s)*110574/10)),w=Math.max(2,Math.round((e-R.w)*m/10*sk)),h=Math.max(2,Math.round((R.n-s)*110574/10*sk));
 const kv=(a,b)=>{const c=document.createElement('canvas');c.width=a;c.height=b;return c},rw=Math.min(w,640),rh=Math.max(2,Math.round(h*rw/w));
 const [im,re]=await Promise.all([D.gambar(`${WMS}&bbox=${[s,R.w,R.n,e].map(v=>v.toFixed(6)).join(',')}&width=${w}&height=${h}`).catch(()=>null),D.relief([R.w,s,e,R.n],rw,rh).catch(()=>null)]);if(!im&&!re)throw new Error('peta rinci tidak dapat dimuat');
 const c=kv(w,h),g=c.getContext('2d',{willReadFrequently:true});let P=null,S=null;if(im){g.imageSmoothingEnabled=false;g.drawImage(im,0,0,w,h);P=g.getImageData(0,0,w,h).data;await napas()}
 if(re){const b=kv(rw,rh),q=b.getContext('2d'),I=q.createImageData(rw,rh);for(let i=0;i<rw*rh;i++){I.data[4*i]=re[i]*255;I.data[4*i+3]=255}q.putImageData(I,0,0);g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(b,0,0,w,h);S=g.getImageData(0,0,w,h).data;await napas()}
 const V=await kelasPiksel(R,L.nama,w,h,P),C=L.nama.map(n=>rgb(n&&W.get(n)||'#ffffff')),I=g.createImageData(w,h),d=I.data;for(let i=0;i<V.length;i++){if(i&&i%4e5===0)await napas();const q=C[V[i]]||C[0],k=S?.42+.85*S[4*i]/255:1;d[4*i]=q[0]*k;d[4*i+1]=q[1]*k;d[4*i+2]=q[2]*k;d[4*i+3]=255}
 g.putImageData(I,0,0);const b=await new Promise(o=>c.toBlob(o,'image/jpeg',.92)),data=await new Promise((o,x)=>{const r=new FileReader();r.onload=()=>o(r.result);r.onerror=x;r.readAsDataURL(b)});
 // url = alamat pendek untuk layar (peta digambar ulang lebih cepat), data = isi gambar untuk berkas unduhan
 return{url:URL.createObjectURL(b),data,rinci:!!im,relief:!!re}}
const layak=L=>!!(L&&L.src==='wc'&&L.ras&&L.nama);
// gambar yang sudah jadi untuk lapisan ini, atau null
const ambil=(L,W)=>layak(L)&&HASIL.get(kunci(L,W))||null;
// siapkan gambar bila belum ada, lalu ganti gambar sederhana di peta; gagal = peta tetap memakai raster dasar
function siap(){const L=PG.lc;if(!layak(L)||PG.hide.lc)return Promise.resolve();const W=cnWarna('lc'),k=kunci(L,W);if(HASIL.has(k))return Promise.resolve();if(JALAN.has(k))return JALAN.get(k);
 const p=buat(L,W).then(r=>{if(HASIL.size>2){const [k0,r0]=HASIL.entries().next().value;HASIL.delete(k0);URL.revokeObjectURL(r0.url)}HASIL.set(k,r);document.querySelectorAll('image[data-lahan]').forEach(e=>{if(e.dataset.lahan===k){e.setAttribute('href',r.url);e.style.imageRendering='auto'}});HidroTemaPeta.segarkan()}).catch(()=>{}).finally(()=>JALAN.delete(k));JALAN.set(k,p);return p}
// salinan SVG untuk unduhan: alamat pendek diganti isi gambarnya
const isiData=svg=>svg.querySelectorAll('image[data-lahan]').forEach(e=>{const r=HASIL.get(e.dataset.lahan);if(r)e.setAttribute('href',r.data)});
const relief=()=>{const L=PG.lc,r=layak(L)&&!PG.hide.lc&&ambil(L,cnWarna('lc'));return!!(r&&r.relief)};
window.HidroPetaLahan={WMS,KELAS,kelasWarna,warna,kunci,layak,ambil,siap,relief,isiData};
})();
