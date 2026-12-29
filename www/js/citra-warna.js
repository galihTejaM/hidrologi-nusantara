// ===== Warna alami citra Sentinel-2 10 m supaya tajam di peta (kartu 10.4), berjalan sebagai Web Worker =====
// Pesan masuk: {i, b: isi blok TCI terkompresi, w, h, s: letak piksel contoh} untuk tiap blok, lalu {selesai: 1}. Pesan keluar: {siap: i}, lalu {i, g: ImageBitmap} tiap blok.
// Hanya untuk dilihat, tidak dipakai hitungan. Langkahnya: kabut tipis dikurangi dari titik tergelap tiap warna (Chavez, 1988, Remote Sens. Environ. 24:459–479,
// hanya sebagian supaya warnanya tidak bergeser), terang diregangkan sampai persentil 98, lalu tepi dipertajam (unsharp mask 3×3).
(function(akar){'use strict';
const KABUT=[.9,.55,.7],GAMMA=.72,WARNA=1,TAJAM=.8;// bagian titik gelap yang dikurangi (merah, hijau, biru); anggapan hasil banding pada citra Way Apu
// pembeda mendatar TIFF (predictor 2) dikembalikan ke nilai asli, 3 warna 8 bit, di tempat
function urai(v,w,h){for(let r=0;r<h;r++)for(let i=r*w*3+3,e=(r+1)*w*3;i<e;i++)v[i]+=v[i-3];return v}
const persentil=(a,p)=>a[Math.min(a.length-1,Math.floor(p*a.length))];
// C = contoh piksel [r, g, b, …] di sekitar sungai yang bebas awan → {gelap: [r, g, b], skala}
function batas(C){const n=C.length/3;if(n<50)return{gelap:[0,0,0],skala:1/255};const g=[0,1,2].map(k=>persentil(Uint8Array.from({length:n},(_,i)=>C[3*i+k]).sort(),.005)*KABUT[k]),m=Float32Array.from({length:n},(_,i)=>Math.max(C[3*i]-g[0],C[3*i+1]-g[1],C[3*i+2]-g[2])).sort();return{gelap:g,skala:1/Math.max(20,persentil(m,.98))}}
// RGBA berukuran (w+2)×(h+2): tepi diulang satu piksel supaya sambungan antarblok tidak terlihat. Piksel tanpa data (0, 0, 0) tembus pandang.
function perjelas(v,w,h,B){const T=B.gelap.map(g=>Float32Array.from({length:256},(_,x)=>255*Math.min(1,Math.max(0,(x-g)*B.skala))**GAMMA)),W=w+2,o=new Uint8ClampedArray(W*(h+2)*4),a=new Float32Array(w*h*3);
 for(let i=0,n=w*h;i<n;i++){const j=3*i,r=T[0][v[j]],g=T[1][v[j+1]],b=T[2][v[j+2]],l=(r+g+b)/3;a[j]=l+(r-l)*WARNA;a[j+1]=l+(g-l)*WARNA;a[j+2]=l+(b-l)*WARNA}
 for(let y=0;y<h;y++){const u=(y?y-1:0)*w,m=y*w,d=(y<h-1?y+1:y)*w;for(let x=0;x<w;x++){const i=m+x,q=4*((y+1)*W+x+1);if(!(v[3*i]||v[3*i+1]||v[3*i+2]))continue;const k=x?x-1:0,n=x<w-1?x+1:x;
  for(let c=0;c<3;c++){const z=a[3*i+c],s=(a[3*(u+k)+c]+a[3*(u+n)+c]+a[3*(d+k)+c]+a[3*(d+n)+c]+2*(a[3*(u+x)+c]+a[3*(d+x)+c]+a[3*(m+k)+c]+a[3*(m+n)+c])+4*z)/16;o[q+c]=z+TAJAM*(z-s)}o[q+3]=255}}
 const p=new Uint32Array(o.buffer);for(let y=1;y<=h;y++){p[y*W]=p[y*W+1];p[y*W+W-1]=p[y*W+W-2]}p.copyWithin(0,W,2*W);p.copyWithin((h+1)*W,h*W,(h+1)*W);return o}
if(typeof module!=='undefined')module.exports={urai,batas,perjelas};
if(typeof importScripts!=='function')return;
const P=[],C=[];let antre=Promise.resolve();
async function terima(d){if(d.selesai){const B=batas(C);for(const{i,v,w,h}of P){const g=await createImageBitmap(new ImageData(perjelas(v,w,h,B),w+2,h+2));akar.postMessage({i,g},[g])}return}
 const v=urai(new Uint8Array(await new Response(new Blob([d.b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),d.w,d.h);for(const k of d.s){const r=v[3*k],g=v[3*k+1],b=v[3*k+2];if(r||g||b)C.push(r,g,b)}P.push({i:d.i,v,w:d.w,h:d.h});akar.postMessage({siap:d.i})}
akar.onmessage=e=>{antre=antre.then(()=>terima(e.data)).catch(x=>akar.postMessage({galat:String(x&&x.message||x)}))};
})(typeof self!=='undefined'?self:globalThis);
