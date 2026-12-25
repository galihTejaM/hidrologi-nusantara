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
// K = koridor (alur-sungai.js). Hasil: {petak: [{p, C: [tanggal terpilih]}], byte: unduhan yang masih diperlukan, cerah, tgl}
async function cari(K,maju,sah,kini=new Date()){const P=petakKoridor(K),n=K.I.length,o=[];let total=0,cerah=0;const tgl=new Set();
 for(let q=0;q<P.length;q++){const p=P[q],C=new Map();for(let b=0;b<BULAN&&sah();b++){const L=await bulan(p,new Date(Date.UTC(kini.getUTCFullYear(),kini.getUTCMonth()-b,1)));for(let k=0;k<L.length&&sah();k+=5)for(const x of await Promise.all(L.slice(k,k+5).map(c=>nilai(c,p,n))))if(x&&(!C.has(x.tgl)||C.get(x.tgl).cerah<x.cerah))C.set(x.tgl,x);
   maju((q+(b+1)/BULAN)/P.length);if([...C.values()].filter(c=>c.cerah>=CERAH).length>=TANGGAL)break}
  if(!sah())return null;
  // tiga tanggal terbaru yang cerah; bila kurang, ditambah yang paling cerah
  const A=[...C.values()].sort((a,b)=>a.tgl<b.tgl?1:-1),U=A.filter(c=>c.cerah>=CERAH).slice(0,TANGGAL),S=[...U,...A.filter(c=>!U.includes(c)&&c.cerah>.1).sort((a,b)=>b.cerah-a.cerah).slice(0,2*TANGGAL-U.length*2)];
  for(const c of S){c.o=await Promise.all(PITA.map(([,k,l])=>bukaBerkas(c.url+k+'.tif',l)));for(const{F,T,G}of c.o)for(const b of blok(p,T,G).keys())if(T.tc[b]>0&&!await F.ada(T.to[b],T.tc[b]))total+=T.tc[b];tgl.add(c.tgl)}
  // bagian koridor yang terlihat sedikitnya pada satu tanggal
  let m=0;for(const k of p.i)if(S.some(c=>{const s=c.scl[k];return s>1&&s!==3&&s!==8&&s!==9&&s!==10}))m++;cerah+=m;o.push({p,C:S})}
 return{petak:o,byte:total,cerah:cerah/n,tgl:[...tgl].sort()}}
// larik per tanggal berurutan sesuai K.I, siap untuk HidroAlurSungai.tandaAir
async function unduh(H,n,maju,sah){const J=H.petak.flatMap(({p,C})=>C.map((c,i)=>({p,c,i}))),R=[];let tot=0,jd=0;for(const{p,c}of J)for(const{T,G}of c.o)for(const b of blok(p,T,G).keys())tot+=T.tc[b]||0;
 for(const{p,c,i}of J){const r=R[i]=R[i]||{hijau:new Uint16Array(n),nir:new Uint16Array(n),swir:new Uint16Array(n),scl:new Uint8Array(n)};for(const k of p.i)r.scl[k]=c.scl[k];for(let q=0;q<PITA.length;q++){if(!sah())return null;await isi(c.o[q],p,r[PITA[q][0]],b=>{jd+=b;maju(tot?jd/tot:1)})}}
 return R}
window.HidroAlurCitra={cari,unduh};
})();
