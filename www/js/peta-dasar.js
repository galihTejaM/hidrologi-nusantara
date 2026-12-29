// ===== Peta dasar gratis untuk Plotting peta (tab 10) dan peta tab 3 =====
// Citra dan peta jalan: EOX::Maps (Sentinel-2 cloudless 2024, CC BY-NC-SA 4.0, nonkomersial; peta jalan data OpenStreetMap).
// Relief: Terrain Tiles di AWS (Mapzen/Tilezen, tanpa akun), format Terrarium: z = R·256 + G + B/256 − 32768 m.
// Lereng dan bayangan: Horn (1981), Proc. IEEE 69(1):14–47; sumber cahaya barat laut (azimut 315°, tinggi 45°).
(function(){'use strict';
const WMS='https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&srs=EPSG:4326&styles=',WMTS='https://tiles.maps.eox.at/wmts/1.0.0/',
 TER=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const EOXA='Peta dasar: Sentinel-2 cloudless (https://cloudless.eox.at) oleh EOX IT Services GmbH, berisi data Copernicus Sentinel 2024 yang diubah',TERA='relief Terrain Tiles (Mapzen, NASA SRTM, dan lainnya)';
const EOXS='<a href="https://cloudless.eox.at" target="_blank" rel="noopener">Sentinel-2 cloudless 2024 EOX</a>',TERS='<a href="https://registry.opendata.aws/terrain-tiles" target="_blank" rel="noopener">Terrain Tiles</a>';// sumber ringkas di sudut peta tab 3
const JENIS={satelit:{t:'Satelit + relief',a:EOXA+'; '+TERA+'; jalan dan sungai © kontributor OpenStreetMap'},relief:{t:'Relief',a:'Peta dasar: '+TERA},
 jalan:{t:'Peta jalan',a:'Peta dasar: Peta jalan © kontributor OpenStreetMap, digambar oleh EOX; '+TERA},polos:{t:'Polos (tanpa peta dasar)',a:''}},
 LUAR={abu:'Abu-abu',putih:'Putih',warna:'Tetap berwarna'};
const rad=Math.PI/180,tinggi=(r,g,b)=>r*256+g+b/256-32768;
// warna elevasi: 0 = terendah, 1 = tertinggi di dalam bingkai
const WARNA=[[0,120,166,128],[.15,150,186,130],[.4,196,205,146],[.7,214,196,148],[1,186,156,122]];
function warna(t){let i=1;while(i<WARNA.length-1&&t>WARNA[i][0])i++;const a=WARNA[i-1],b=WARNA[i],u=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])));return[1,2,3].map(k=>a[k]+(b[k]-a[k])*u)}
// bayangan relief 0–1 dari kisi tinggi z (baris 0 = utara), ukuran sel dx, dy (m), zf = pembesaran tegak. Tepi diteruskan lurus agar ubin menyambung.
function bayangan(z,nx,ny,dx,dy,zf=1,az=315,al=45){const o=new Float32Array(nx*ny),zen=(90-al)*rad,cz=Math.cos(zen),sz=Math.sin(zen),A=(360-az+90)*rad,ca=Math.cos(A),sa=Math.sin(A);
 const Z=(i,j)=>{if(i<0)return 2*Z(0,j)-Z(1,j);if(i>=nx)return 2*Z(nx-1,j)-Z(nx-2,j);if(j<0)return 2*z[i]-z[nx+i];if(j>=ny)return 2*z[(ny-1)*nx+i]-z[(ny-2)*nx+i];return z[j*nx+i]};
 for(let j=0;j<ny;j++){const tj=j===0||j===ny-1;for(let i=0;i<nx;i++){let a,b,c,d,e,g,h,k;
  if(tj||i===0||i===nx-1){a=Z(i-1,j-1);b=Z(i,j-1);c=Z(i+1,j-1);d=Z(i-1,j);e=Z(i+1,j);g=Z(i-1,j+1);h=Z(i,j+1);k=Z(i+1,j+1)}
  else{const q=j*nx+i;a=z[q-nx-1];b=z[q-nx];c=z[q-nx+1];d=z[q-1];e=z[q+1];g=z[q+nx-1];h=z[q+nx];k=z[q+nx+1]}
  // p = kemiringan ke timur, s = kemiringan ke utara; cahaya = n·l dengan n = (−p, −s, 1)/|n|
  const p=zf*((c+2*e+k)-(a+2*d+g))/(8*dx),s=zf*((a+2*b+c)-(g+2*h+k))/(8*dy);
  o[j*nx+i]=Math.max(0,(cz-sz*(p*ca+s*sa))/Math.sqrt(1+p*p+s*s))}}
 return o}
const lebarX=z=>2**z,xU=(lon,z)=>(lon+180)/360*lebarX(z),yU=(lat,z)=>(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*lebarX(z);
const kanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function gambar(url,ms=20000){return new Promise((ok,no)=>{const i=new Image(),t=setTimeout(()=>{i.src='';no(new Error('waktu habis'))},ms);i.crossOrigin='anonymous';i.onload=()=>{clearTimeout(t);ok(i)};i.onerror=()=>{clearTimeout(t);no(new Error('tidak dapat dimuat'))};i.src=url})}
const pikselTinggi=im=>{const c=kanvas(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,256,256).data,z=new Float32Array(65536);for(let i=0;i<65536;i++)z[i]=tinggi(d[4*i],d[4*i+1],d[4*i+2]);return z};
// kisi tinggi teratur dalam bujur dan lintang untuk bingkai bb = [barat, selatan, timur, utara]
async function kisi(bb,nx,ny){let z=Math.min(13,Math.max(1,Math.ceil(Math.log2(nx*360/((bb[2]-bb[0])*256))))),x0,x1,y0,y1;
 for(;;z--){x0=Math.floor(xU(bb[0],z));x1=Math.floor(xU(bb[2],z));y0=Math.floor(yU(bb[3],z));y1=Math.floor(yU(bb[1],z));if((x1-x0+1)*(y1-y0+1)<=30||z<=1)break}
 const U=new Map(),kerja=[],n=lebarX(z);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)kerja.push(HidroSimpananPeta.gambar(TER(z,((x%n)+n)%n,y)).then(im=>U.set(x+','+y,pikselTinggi(im))));await Promise.all(kerja);
 const titik=(px,py)=>{px=Math.min((x1+1)*256-1,Math.max(x0*256,px));py=Math.min((y1+1)*256-1,Math.max(y0*256,py));const tx=px>>8,ty=py>>8;return U.get(tx+','+ty)[(py-ty*256)*256+px-tx*256]};
 const o=new Float32Array(nx*ny);for(let j=0;j<ny;j++){const lat=bb[3]-(j+.5)/ny*(bb[3]-bb[1]),py=yU(lat,z)*256-.5,q=Math.floor(py),v=py-q;for(let i=0;i<nx;i++){const px=xU(bb[0]+(i+.5)/nx*(bb[2]-bb[0]),z)*256-.5,p=Math.floor(px),u=px-p;
  o[j*nx+i]=(titik(p,q)*(1-u)+titik(p+1,q)*u)*(1-v)+(titik(p,q+1)*(1-u)+titik(p+1,q+1)*u)*v}}return o}
const kmBujur=lat=>111320*Math.cos(lat*rad);
// bayangan relief 0–1 untuk bingkai bb, dipakai juga oleh peta-lahan.js
const reliefKisi=(z,bb,nx,ny)=>bayangan(z,nx,ny,(bb[2]-bb[0])*kmBujur((bb[1]+bb[3])/2)/nx,(bb[3]-bb[1])*110574/ny,2),relief=async(bb,nx,ny)=>reliefKisi(await kisi(bb,nx,ny),bb,nx,ny);
// di luar batas DAS: abu-abu, putih, atau tetap berwarna
function luarDas(d,m,luar){if(luar==='warna')return;for(let i=0;i<d.length;i+=4){const a=m[i+3]/255;if(a>.99)continue;const y=.299*d[i]+.587*d[i+1]+.114*d[i+2],v=luar==='putih'?255-(255-y)*.12:150+y*.38;for(let k=0;k<3;k++)d[i+k]=d[i+k]*a+v*(1-a)}}
// ---------- citra dari petak (kartu 10.4 dan 10.5) ----------
// Petak 256×256 (Web Mercator) yang sama dipakai lagi saat peta digeser atau diperbesar, dan tersimpan di perangkat lewat simpanan-peta.js.
// Citra Esri World Imagery (sama dengan pilihan "Citra satelit (Esri)" di tab 3): hanya untuk layar kartu 10.4 dan 10.5, tidak disimpan di perangkat dan tidak dipakai untuk cetak, unduhan, atau laporan.
// blankTile=false: petak yang belum ada dijawab 404, bukan gambar kosong; petak itu diganti petak yang lebih kasar.
const ESRI='© Esri, Vantor, Earthstar Geographics',ZESRI=18,EI=new Map(),EN=new Set();
// Citra setajam ±0,6 m per piksel; zoom 19 di Indonesia hanya ada di kota besar. EN = petak yang belum ada, supaya tidak diminta lagi.
// Jawaban 404 dari Esri tidak membawa izin CORS, jadi di sini terlihat sama dengan sambungan gagal: di zoom 17 ke atas dianggap belum ada, sedangkan petak zoom 16 ke bawah selalu ada,
// jadi bila itu pun gagal padahal ada internet, layanannya menolak (misalnya jatahnya habis) dan galatnya bertanda tolak.
async function unduhEsri(k){const h=new AbortController(),t=setTimeout(()=>h.abort(),15000);try{const r=await fetch(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${k}?blankTile=false`,{signal:h.signal,referrerPolicy:'origin'});if(!r.ok)throw new Error('Esri '+r.status);const u=URL.createObjectURL(await r.blob()),i=new Image();try{i.src=u;await i.decode();return i}finally{URL.revokeObjectURL(u)}}catch(e){if(e.name!=='AbortError'&&navigator.onLine){if(+k.split('/')[0]>16)EN.add(k);else e.tolak=true}throw e}finally{clearTimeout(t)}}
function petakEsri(z,x,y){const k=z+'/'+y+'/'+x;if(EN.has(k))return Promise.reject(new Error('petak belum ada'));let p=EI.get(k);if(p)EI.delete(k);else{p=unduhEsri(k);p.catch(()=>EI.delete(k))}EI.set(k,p);if(EI.size>120)EI.delete(EI.keys().next().value);return p}
const esri=(bb,w,h)=>mosaik(['esri'],bb,w,h,ZESRI,true);
const petak=(l,z,x,y)=>`${WMTS}${l}_3857/default/g/${z}/${y}/${x}.${/^s2/.test(l)?'jpg':'png'}`;
// L = lapisan dari bawah ke atas. Petak yang gagal diunduh diganti petak lebih kasar yang sudah tersimpan; tanpa pengganti: wajib → galat, selain itu dibiarkan kosong.
async function mosaik(L,bb,w,h,zMaks,wajib){const z=Math.min(zMaks,Math.max(1,Math.ceil(Math.log2(w*360/((bb[2]-bb[0])*256))-.3))),n=lebarX(z),ax=xU(bb[0],z)*256,bx=xU(bb[2],z)*256,Y=lat=>yU(lat,z)*256,ay=Y(bb[3]),by=Y(bb[1]),x0=Math.floor(ax),y0=Math.floor(ay),M=kanvas(Math.ceil(bx)-x0+1,Math.ceil(by)-y0+1),q=M.getContext('2d'),T=[];
 for(let y=y0>>8;y<=(y0+M.height-1)>>8;y++)for(let x=x0>>8;x<=(x0+M.width-1)>>8;x++)T.push([x,y]);
 const satu=async(l,x,y)=>{const m=((x%n)+n)%n;if(l==='esri'){let g;for(let k=0;k<=6&&z-k>0;k++)try{return{i:await petakEsri(z-k,m>>k,y>>k),k}}catch(e){g=e;if(e.tolak||!navigator.onLine)break}throw g}try{return{i:await HidroSimpananPeta.gambar(petak(l,z,m,y)),k:0}}catch(e){for(let k=1;k<=5&&z-k>0;k++){const i=await HidroSimpananPeta.gambar(petak(l,z-k,m>>k,y>>k),{luring:true});if(i)return{i,k}}if(wajib)throw e;return null}};
 for(const G of await Promise.all(L.map(l=>Promise.all(T.map(([x,y])=>satu(l,x,y))))))G.forEach((g,a)=>{if(!g)return;const[x,y]=T[a],s=256>>g.k,b=(1<<g.k)-1;q.drawImage(g.i,(x&b)*s,(y&b)*s,s,s,x*256-x0,y*256-y0,256,256)});
 // Mercator ke lintang teratur: satu gambar bila lengkungnya di bawah seperempat piksel, selain itu dibagi beberapa lajur mendatar
 const C=kanvas(w,h),g=C.getContext('2d'),lk=Math.abs(Y((bb[1]+bb[3])/2)-(ay+by)/2),N=Math.max(1,Math.ceil(Math.sqrt(lk*4)));g.imageSmoothingQuality='high';
 for(let k=0;k<N;k++){const a=Math.round(h*k/N),b=Math.round(h*(k+1)/N),u=Y(bb[3]-a/h*(bb[3]-bb[1])),v=Y(bb[3]-b/h*(bb[3]-bb[1]));g.drawImage(M,ax-x0,u-y0,bx-ax,v-u,0,a,w,b-a)}return C}
const SIMPAN=new Map();
// satu gambar siap pakai untuk bingkai bb; o = {bb, w, h, jenis, luar, cincin:[[lon,lat],…][], petak: citra dari petak yang tersimpan di perangkat}. Hasil: {url, zmn, zmx, a}
function susun(o){const k=JSON.stringify([o.bb.map(v=>+v.toFixed(5)),o.w,o.h,o.jenis,o.luar,o.kunci||'',!!o.petak]);if(SIMPAN.has(k))return SIMPAN.get(k);
 const p=buat(o).catch(e=>{SIMPAN.delete(k);throw e});SIMPAN.set(k,p);if(SIMPAN.size>4)SIMPAN.delete(SIMPAN.keys().next().value);return p}
async function buat({bb,w,h,jenis,luar,cincin,petak}){// k = perkecilan ukuran permintaan; nama tempat di peta jalan jadi lebih besar di kertas
 const url=(l,f,k=1)=>WMS+`&layers=${l}&bbox=${bb.map(v=>v.toFixed(6)).join(',')}&width=${Math.round(w*k)}&height=${Math.round(h*k)}&format=image/${f}`;
 const rw=Math.min(w,900),rh=Math.max(2,Math.round(h*rw/w)),rel=kisi(bb,rw,rh);
 const [zk,ci,ga]=await Promise.all([jenis==='relief'?rel:rel.catch(()=>null),jenis==='satelit'?petak?mosaik(['s2cloudless-2024'],bb,w,h,14,true):gambar(url('s2cloudless-2024','jpeg')):jenis==='jalan'?gambar(url('osm','png',.65)):null,jenis==='satelit'?(petak?mosaik(['hydrography','streets'],bb,w,h,16):gambar(url('hydrography,streets','png')+'&transparent=true')).catch(()=>null):null]);
 const C=kanvas(w,h),g=C.getContext('2d',{willReadFrequently:true});let zmn=NaN,zmx=NaN,S=null;
 if(zk){const sh=reliefKisi(zk,bb,rw,rh),r=kanvas(rw,rh),q=r.getContext('2d'),I=q.createImageData(rw,rh),d=I.data;
  if(jenis==='relief'){const u=Array.from(zk).filter((v,i)=>i%7===0).sort((a,b)=>a-b);zmn=Math.max(0,u[Math.floor(u.length*.01)]);zmx=Math.max(zmn+10,u[Math.floor(u.length*.99)])}
  for(let i=0;i<rw*rh;i++){const s=sh[i];if(jenis==='relief'){const c=zk[i]<=0?[150,180,205]:warna((zk[i]-zmn)/(zmx-zmn)),m=.45+.75*s;for(let j=0;j<3;j++)d[4*i+j]=c[j]*m}else d[4*i]=d[4*i+1]=d[4*i+2]=s*255;d[4*i+3]=255}
  q.putImageData(I,0,0);g.imageSmoothingQuality='high';g.drawImage(r,0,0,w,h);if(jenis!=='relief')S=g.getImageData(0,0,w,h).data}
 if(ci){g.drawImage(ci,0,0,w,h);const I=g.getImageData(0,0,w,h),d=I.data;
  if(jenis==='satelit'){const T=Uint8ClampedArray.from({length:256},(_,v)=>255*Math.min(1,v/255*1.8+.06)**.85);for(let i=0;i<d.length;i+=4){const m=S?.4+.85*S[i]/255:1;d[i]=T[d[i]]*m;d[i+1]=T[d[i+1]]*m;d[i+2]=T[d[i+2]]*m}}
  else if(S)for(let i=0;i<d.length;i+=4){const m=Math.min(1,.72+.4*S[i]/255);d[i]*=m;d[i+1]*=m;d[i+2]*=m}
  g.putImageData(I,0,0)}
 if(ga)g.drawImage(ga,0,0,w,h);
 if(luar!=='warna'&&cincin&&cincin.length){const M=kanvas(w,h),q=M.getContext('2d'),X=v=>(v-bb[0])/(bb[2]-bb[0])*w,Y=v=>(bb[3]-v)/(bb[3]-bb[1])*h;q.beginPath();cincin.forEach(r=>{r.forEach((v,i)=>i?q.lineTo(X(v[0]),Y(v[1])):q.moveTo(X(v[0]),Y(v[1])));q.closePath()});q.fill('nonzero');q.lineWidth=1.5;q.stroke();
  const I=g.getImageData(0,0,w,h);luarDas(I.data,q.getImageData(0,0,w,h).data,luar);g.putImageData(I,0,0)}
 return{url:C.toDataURL('image/jpeg',.88),zmn,zmx,a:JENIS[jenis].a}}

// ---------- peta tab 3 (Leaflet) ----------
function lapisRelief(L,warnai){const K=L.GridLayer.extend({createTile(c,selesai){const e=kanvas(256,256);e.className='leaflet-tile';const n=lebarX(c.z);
  HidroSimpananPeta.gambar(TER(c.z,((c.x%n)+n)%n,c.y)).then(im=>{const z=pikselTinggi(im),lat=Math.atan(Math.sinh(Math.PI*(1-2*(c.y+.5)/n)))/rad,d=kmBujur(lat)*360/n/256,s=bayangan(z,256,256,d,d,2),g=e.getContext('2d'),I=g.createImageData(256,256),q=I.data;
   for(let i=0;i<65536;i++){const w=warnai?(z[i]<=0?[150,180,205]:warna(z[i]/1200)):[255,255,255],m=warnai?.45+.75*s[i]:.4+.85*s[i];for(let j=0;j<3;j++)q[4*i+j]=w[j]*m;q[4*i+3]=255}g.putImageData(I,0,0);selesai(null,e)}).catch(er=>selesai(er,e));return e}});
 return new K({maxNativeZoom:13,maxZoom:17,attribution:warnai?TERS:''})}
// lapisan petak yang memakai simpanan perangkat: dibuka lagi tanpa unduhan
function lapisSimpan(L,u,o){const K=L.GridLayer.extend({createTile(c,selesai){const e=kanvas(256,256),n=lebarX(c.z);e.className='leaflet-tile';HidroSimpananPeta.gambar(L.Util.template(u,{z:c.z,y:c.y,x:((c.x%n)+n)%n})).then(i=>{e.getContext('2d').drawImage(i,0,0,256,256);selesai(null,e)},g=>selesai(g,e));return e}});return new K(o)}
// simpan = petak citra dan jalan ikut simpanan perangkat (peta isian kartu 10.4, yang selalu tampil)
function keLeaflet(L,m,jenis,gagal,simpan){const petak=(l,o)=>simpan?lapisSimpan(L,l,o):L.tileLayer(l,o);const pane=(n,z,css)=>{const p=m.getPane(n)||m.createPane(n);p.style.zIndex=z;Object.assign(p.style,css||{});return n};
 if(jenis==='relief'){lapisRelief(L,true).on('tileerror',gagal).addTo(m);return}
 const u=(l,f)=>`${WMTS}${l}_3857/default/g/{z}/{y}/{x}.${f}`;
 petak(u('s2cloudless-2024','jpg'),{maxNativeZoom:14,maxZoom:17,attribution:EOXS+', '+TERS+', © kontributor OpenStreetMap',pane:pane('hnsat',201,{filter:'brightness(1.6) saturate(.9)'})}).on('tileerror',gagal).addTo(m);
 const r=lapisRelief(L,false);r.options.pane=pane('hnrel',202,{mixBlendMode:'multiply',pointerEvents:'none'});r.addTo(m);
 ['hydrography','streets'].forEach(l=>petak(u(l,'png'),{maxNativeZoom:16,maxZoom:17,pane:pane('hnjal',203,{pointerEvents:'none'})}).addTo(m))}
// bidang di luar batas DAS: dunia dikurangi semua sub-DAS (aturan ganjil-genap)
function tirai(L,m,cincin,luar){if(luar==='warna'||!cincin.length)return;const p=m.getPane('hntirai')||m.createPane('hntirai');p.style.zIndex=350;p.style.pointerEvents='none';
 L.polygon([[[-85,-180],[85,-180],[85,180],[-85,180]],...cincin.map(r=>r.map(v=>[v[1],v[0]]))],{pane:'hntirai',stroke:false,fillColor:luar==='putih'?'#fff':'#b4b8be',fillOpacity:luar==='putih'?.85:.72,interactive:false}).addTo(m)}
window.HidroPetaDasar={ESRI,esri,JENIS,LUAR,WARNA,susun,kisi,bayangan,relief,gambar,tinggi,keLeaflet,tirai};
})();
