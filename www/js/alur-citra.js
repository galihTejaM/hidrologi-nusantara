// ===== Citra Sentinel-2 terbaru untuk letak sungai (kartu 10.4) =====
// Data terbuka Copernicus Sentinel-2 L2A di AWS (bucket sentinel-cogs, bisa dibaca peramban tanpa kunci atau server). Yang diminta hanya potongan
// berkas di sepanjang sungai pada ketelitian 20 m, dan potongan itu disimpan di perangkat (simpanan-peta.js) supaya tidak diunduh dua kali.
// cari() memilih tanggal dari awan di sepanjang sungai, bukan awan seluruh citra, lalu menghitung ukuran unduhannya; unduh() mengambilnya.
(function(){'use strict';
const AWS='https://sentinel-cogs.s3.us-west-2.amazonaws.com/',KEP=16384,BULAN=12,TANGGAL=3,CERAH=.9;// paling jauh 12 bulan ke belakang; 3 tanggal; bagian koridor yang harus bebas awan
const PITA=[['hijau','B03',1],['nir','B08',1],['swir','B11',0]];// 1 = berkas 10 m, dibaca dari ringkasan 20 m di dalam berkasnya
async function minta(url,o={}){for(let k=0;;k++){const h=new AbortController(),t=setTimeout(()=>h.abort(),45000);try{const r=await fetch(url,{...o,signal:h.signal});if(r.ok)return await r.arrayBuffer();if(r.status<500)throw Object.assign(new Error('citra '+r.status),{tetap:1})}catch(e){if(e.tetap||k>1)throw e}finally{clearTimeout(t)}if(k>1)throw new Error('citra');await new Promise(r=>setTimeout(r,800*(k+1)))}}
// berkas semu: potongan byte dari simpanan atau internet. geserIfd = letak kepala ringkasan yang menggantikan kepala utama
function berkas(url,catat){let kepala=null,ifd=0;const ambil=async(a,n)=>{const k=`citra|${url}|${a}|${n}`,s=await HidroSimpananPeta.ambil(k);if(s)return s;const b=await minta(AWS+url,{headers:{Range:`bytes=${a}-${a+n-1}`}});HidroSimpananPeta.taruh(k,'medan',b,b.byteLength);if(catat)catat(b.byteLength);return b};
 return{ifd(o){ifd=o},slice:(a,b)=>({arrayBuffer:async()=>{if(b>KEP)return ambil(a,b-a);kepala=kepala||await ambil(0,KEP);const o=kepala.slice(a,b);if(!a&&ifd)new DataView(o).setUint32(4,ifd,true);return o}}),
  ada:async(a,n)=>!!await HidroSimpananPeta.ambil(`citra|${url}|${a}|${n}`)}}
// buka berkas; lompat = pakai ringkasan pertama (setengah ketelitian). Berkas ringkasan tidak memuat letak, jadi diambil dari kepala utama.
async function bukaBerkas(url,lompat,catat){const F=berkas(url,catat),T=await tiffOpen(F),G=tiffGeo(T);if(!lompat)return{F,T,G};const h=new DataView(await F.slice(0,8).arrayBuffer()),a=h.getUint32(4,true),n=new DataView(await F.slice(a,a+2).arrayBuffer()).getUint16(0,true),b=new DataView(await F.slice(a+2+12*n,a+6+12*n).arrayBuffer()).getUint32(0,true);
 if(!b||b+4096>KEP)throw new Error('ringkasan citra');F.ifd(b);const R=await tiffOpen(F),s=Math.round(T.W/R.W);return{F,T:R,G:{...G,sx:G.sx*s,sy:G.sy*s}}}
// ---------- petak citra yang menutup koridor ----------
// Tiap sel koridor masuk ke satu petak MGRS 100 km. p.i = urutan sel di K.I, p.x, p.y = koordinat UTM petak itu. Petak yang terpotong batas pita
// lintang (kelipatan 8°) hanya memakai satu huruf pita di AWS, jadi pita tetangganya ikut dicari (p.lain).
function petakKoridor(K){const T=new Map(),sx=(K.bb[2]-K.bb[0])/K.nx,sy=(K.bb[3]-K.bb[1])/K.ny,U={};
 for(let k=0;k<K.I.length;k++){const i=K.I[k],lon=K.bb[0]+(i%K.nx+.5)*sx,lat=K.bb[3]-(((i/K.nx)|0)+.5)*sy,z=Math.floor((lon+180)/6)+1,s=lat<0,u=U[z+(s?'S':'N')]=U[z+(s?'S':'N')]||utmP(z,s),q=tmFwd(u,lon,lat),m=HidroAlurSungai.petak(lon,lat,q[0],q[1]),n=`${m.zona}/${m.pita}/${m.kotak}`;
  let p=T.get(n);if(!p){const e=((lat+80)%8+8)%8,a=e<1?-1:e>7?1:0;T.set(n,p={n,i:[],x:[],y:[],lain:a?`${m.zona}/${HidroAlurSungai.petak(lon,lat+a,q[0],q[1]).pita}/${m.kotak}`:''})}p.i.push(k);p.x.push(q[0]);p.y.push(q[1])}return[...T.values()]}
// piksel tiap sel, dikelompokkan per blok berkas: blok → [[k, letak di blok], …]
function blok(p,T,G){const B=new Map(),na=Math.ceil(T.W/T.tw);for(let j=0;j<p.i.length;j++){const c=Math.floor((p.x[j]-G.x0)/G.sx),r=Math.floor((G.y0-p.y[j])/G.sy);if(c<0||r<0||c>=T.W||r>=T.H)continue;const b=((r/T.th)|0)*na+((c/T.tw)|0);let L=B.get(b);if(!L)B.set(b,L=[]);L.push(p.i[j],(r%T.th)*T.tw+c%T.tw)}return B}
async function isi(o,p,keluar,maju){const{T,G}=o,na=Math.ceil(T.W/T.tw),B=[...blok(p,T,G)],kerja=async()=>{while(B.length){const[b,L]=B.pop();if(T.tc[b]>0){const v=tiffVals(T,await tiffChunk(T,T.to[b],T.tc[b],T.tw*T.th*T.bps/8),T.tw,T.th);for(let j=0;j<L.length;j+=2)keluar[L[j]]=v[L[j+1]]}if(maju)maju(T.tc[b]||0)}};await Promise.all([kerja(),kerja(),kerja(),kerja()])}
// ---------- memilih tanggal ----------
const bulan=async(p,t)=>(await Promise.all([p.n,p.lain].filter(Boolean).map(n=>daftar(n,t)))).flat().sort((a,b)=>a.tgl<b.tgl?1:-1);
const daftar=(n,t)=>minta(`${AWS}?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/${n}/${t.getUTCFullYear()}/${t.getUTCMonth()+1}/`).then(b=>[...new TextDecoder().decode(b).matchAll(/<Prefix>([^<]*L2A\/)<\/Prefix>/g)].map(m=>{const n=m[1].split('/').slice(-2)[0],d=/_(\d{4})(\d\d)(\d\d)_/.exec(n);return d&&{url:m[1],tgl:`${d[1]}-${d[2]}-${d[3]}`}}).filter(Boolean));
async function nilai(c,p,n){try{const S=await bukaBerkas(c.url+'SCL.tif',0),v=new Uint8Array(n);await isi(S,p,v);let b=0;for(const k of p.i){const s=v[k];if(s>1&&s!==3&&s!==8&&s!==9&&s!==10)b++}return{...c,scl:v,cerah:b/p.i.length}}catch(e){if(e.tetap)return null;throw e}}
// tanggal citra petak p dari yang terbaru, mundur sampai ada tiga yang cerah
async function terang(p,n,maju,sah,kini=new Date()){const C=new Map();for(let b=0;b<BULAN&&sah();b++){const L=await bulan(p,new Date(Date.UTC(kini.getUTCFullYear(),kini.getUTCMonth()-b,1)));for(let k=0;k<L.length&&sah();k+=5)for(const x of await Promise.all(L.slice(k,k+5).map(c=>nilai(c,p,n))))if(x&&(!C.has(x.tgl)||C.get(x.tgl).cerah<x.cerah))C.set(x.tgl,x);
  maju((b+1)/BULAN);if([...C.values()].filter(c=>c.cerah>=CERAH).length>=TANGGAL)break}
 return[...C.values()].sort((a,b)=>a.tgl<b.tgl?1:-1)}
// K = koridor (alur-sungai.js). Hasil: {petak: [{p, C: [tanggal terpilih]}], byte: unduhan yang masih diperlukan, cerah, tgl}
async function cari(K,maju,sah,kini=new Date()){const P=petakKoridor(K),n=K.I.length,o=[];let total=0,cerah=0;const tgl=new Set();
 for(let q=0;q<P.length;q++){const p=P[q],A=await terang(p,n,b=>maju((q+b)/P.length),sah,kini);
  if(!sah())return null;
  // tiga tanggal terbaru yang cerah; bila kurang, ditambah yang paling cerah
  const U=A.filter(c=>c.cerah>=CERAH).slice(0,TANGGAL),S=[...U,...A.filter(c=>!U.includes(c)&&c.cerah>.1).sort((a,b)=>b.cerah-a.cerah).slice(0,2*TANGGAL-U.length*2)];
  for(const c of S){c.o=await Promise.all(PITA.map(([,k,l])=>bukaBerkas(c.url+k+'.tif',l)));for(const{F,T,G}of c.o)for(const b of blok(p,T,G).keys())if(T.tc[b]>0&&!await F.ada(T.to[b],T.tc[b]))total+=T.tc[b];tgl.add(c.tgl)}
  // bagian koridor yang terlihat sedikitnya pada satu tanggal
  let m=0;for(const k of p.i)if(S.some(c=>{const s=c.scl[k];return s>1&&s!==3&&s!==8&&s!==9&&s!==10}))m++;cerah+=m;o.push({p,C:S})}
 return{petak:o,byte:total,cerah:cerah/n,tgl:[...tgl].sort()}}
// larik per tanggal berurutan sesuai K.I, siap untuk HidroAlurSungai.tandaAir
async function unduh(H,n,maju,sah){const J=H.petak.flatMap(({p,C})=>C.map((c,i)=>({p,c,i}))),R=[];let tot=0,jd=0;for(const{p,c}of J)for(const{T,G}of c.o)for(const b of blok(p,T,G).keys())tot+=T.tc[b]||0;
 for(const{p,c,i}of J){const r=R[i]=R[i]||{hijau:new Uint16Array(n),nir:new Uint16Array(n),swir:new Uint16Array(n),scl:new Uint8Array(n)};for(const k of p.i)r.scl[k]=c.scl[k];for(let q=0;q<PITA.length;q++){if(!sah())return null;await isi(c.o[q],p,r[PITA[q][0]],b=>{jd+=b;maju(tot?jd/tot:1)})}}
 return R}
// ---------- latar warna alami 10 m (berkas TCI), hanya untuk dilihat ----------
// daerah contoh selebar 600 m di kiri dan kanan garis G ([bujur, lintang]), sel 100 m; bentuknya sama dengan koridor alur-sungai.js
function sekitar(G){const g=HidroMedan.derajat(G[0][1]),R=6,dx=100/g.x,dy=100/g.y,X=G.map(v=>v[0]),Y=G.map(v=>v[1]),w=Math.min(...X)-7*dx,u=Math.max(...Y)+7*dy,nx=Math.ceil((Math.max(...X)-w)/dx)+7,ny=Math.ceil((u-Math.min(...Y))/dy)+7,S=new Set();
 for(let k=1;k<G.length;k++){const a=G[k-1],b=G[k],n=Math.max(1,Math.ceil(Math.hypot((b[0]-a[0])/dx,(b[1]-a[1])/dy)));for(let t=0;t<=n;t++){const c=Math.floor((a[0]+(b[0]-a[0])*t/n-w)/dx),r=Math.floor((u-a[1]-(b[1]-a[1])*t/n)/dy);for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)if(x*x+y*y<=R*R)S.add((r+y)*nx+c+x)}}
 return{I:[...S],nx,ny,bb:[w,u-ny*dy,w+nx*dx,u]}}
// tanggal terbaru di antara yang paling cerah (selisih ≤ 2%). Hasil: {petak: [{p, c, o, B}], byte: unduhan yang masih diperlukan, tgl: [awal, akhir]}
async function cariWarna(G,maju,sah){const K=sekitar(G),P=petakKoridor(K),J=[];let byte=0;for(let q=0;q<P.length;q++){const p=P[q],A=await terang(p,K.I.length,b=>maju((q+b)/P.length),sah);if(!sah())return null;
  const U=A.filter(c=>c.cerah>=CERAH).slice(0,TANGGAL),X=U.length?U:A,m=Math.max(0,...X.map(c=>c.cerah)),c=X.find(c=>c.cerah>=m-.02);if(!c||m<.1)continue;
  const o=await bukaBerkas(c.url+'TCI.tif',0),B=[...blok(p,o.T,o.G)].filter(([b])=>o.T.tc[b]>0);if(o.T.spp!==3||o.T.bps!==8||o.T.pred!==2)throw new Error('bentuk citra');for(const[b]of B)if(!await o.F.ada(o.T.to[b],o.T.tc[b]))byte+=o.T.tc[b];J.push({p,c,o,B})}
 const t=J.map(j=>j.c.tgl).sort();return{petak:J,byte,tgl:[t[0],t[t.length-1]]}}
// blok citra siap gambar: [{g: ImageBitmap (tepi 1 piksel), n: ukuran blok, x0, y0, s: letak UTM dan ukuran piksel, u: proyeksi}]
async function warna(H,maju,sah){const J=H.petak.flatMap(j=>j.B.map(([b,L])=>({...j,b,L}))),R=[],W=new Worker('js/citra-warna.js');let jd=0,siap;const tot=J.reduce((s,j)=>s+j.o.T.tc[j.b],0);
 try{const habis=new Promise((ok,no)=>{let n=0;siap=ok;W.onerror=()=>no(new Error('kerja warna'));W.onmessage=({data:d})=>{if(d.galat)return no(new Error(d.galat));if(!d.g)return;const{o:{T,G},b,p}=J[d.i],na=Math.ceil(T.W/T.tw),[z,h]=p.n.split('/');
    R.push({g:d.g,n:T.tw,s:G.sx,x0:G.x0+b%na*T.tw*G.sx,y0:G.y0-((b/na)|0)*T.th*G.sy,u:utmP(+z,h<'N')});maju(.9+.1*++n/J.length);if(n===J.length)ok()}});habis.catch(()=>{});
  const Q=J.map((_,i)=>i),kerja=async()=>{while(Q.length&&sah()){const i=Q.shift(),{o:{F,T},b,L,c}=J[i],s=[];for(let k=0;k<L.length;k+=2){const v=c.scl[L[k]];if(v>1&&v!==3&&v!==8&&v!==9&&v!==10)s.push(L[k+1])}const d=await F.slice(T.to[b],T.to[b]+T.tc[b]).arrayBuffer();W.postMessage({i,b:d,w:T.tw,h:T.th,s});/* disalin, bukan dipindah: potongan yang sama sedang disimpan di perangkat */jd+=T.tc[b];maju(.9*jd/tot)}};
  await Promise.all([kerja(),kerja(),kerja()]);if(!sah())return null;W.postMessage({selesai:1});await habis;if(sah())return R;R.forEach(r=>r.g.close());return null}finally{W.terminate()}}
// lapisan Leaflet: tiap blok digambar dengan letak sudutnya (UTM → bujur, lintang → layar), rapat piksel mengikuti layar
function lapisan(L,R,opsi){for(const r of R){const e=r.n*r.s;r.S=[[0,0],[e,0],[0,e],[e,e]].map(([x,y])=>{const q=tmInv(r.u,r.x0+x,r.y0-y);return L.latLng(q[1],q[0])});r.B=L.latLngBounds(r.S)}
 const X=L.GridLayer.extend({createTile(k){const c=document.createElement('canvas'),d=Math.min(3,window.devicePixelRatio||1),n=256*d,g=c.getContext('2d'),a=k.scaleBy(L.point(256,256)),m=this._map,B=L.latLngBounds(m.unproject(a,k.z),m.unproject(a.add([256,256]),k.z));c.width=c.height=n;g.imageSmoothingQuality='high';
   for(const r of R)if(r.B.intersects(B)){const[p,x,y]=r.S.map(v=>m.project(v,k.z).subtract(a).multiplyBy(d));g.setTransform((x.x-p.x)/r.n,(x.y-p.y)/r.n,(y.x-p.x)/r.n,(y.y-p.y)/r.n,p.x,p.y);g.drawImage(r.g,-1,-1)}return c}});
 const l=new X({maxZoom:17,...opsi});l.tutup=()=>R.forEach(r=>r.g.close());return l}
window.HidroAlurCitra={cari,unduh,cariWarna,warna,lapisan};
})();
