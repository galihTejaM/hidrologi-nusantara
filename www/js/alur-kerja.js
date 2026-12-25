// ===== Web Worker alur sungai terbaru: hitungan berat dipisah supaya layar tetap bisa dipakai =====
// {dem: {z, nx, ny, bb, titik}} → {K, garis, lebar}; {citra: [...]} atau {ruas: [...]} → {garis, terbaca, ada, W}. K dan alur DEM diingat di antara pesan.
'use strict';
importScripts('genangan-medan.js','alur-sungai.js');
let A=null,K=null;
onmessage=e=>{const o=e.data,S=HidroAlurSungai;try{
 if(o.dem){const d=o.dem,g=HidroMedan.derajat((d.bb[1]+d.bb[3])/2),dx=(d.bb[2]-d.bb[0])/d.nx*g.x,dy=(d.bb[3]-d.bb[1])/d.ny*g.y;A=S.alurDem(d.z,HidroMedan.cariLaut(d.z,d.nx,d.ny,dx*dy),d.nx,d.ny,d.bb,d.titik);
  if(!A||A.J.length<20)throw new Error('alur DEM');K=S.koridor(A);return postMessage({K:{...K,M:null,dem:null},garis:S.garisDem(A),lebar:S.lebarDem(A)})}
 const t=o.citra?S.tandaAir(K,o.citra):{D:S.tandaGaris(K,o.ruas),W:null,ada:1},H=S.telusuri(K,t.D,o.citra?0:Math.round(S.lebarDem(A)));if(!H)throw new Error('garis');postMessage({...H,ada:t.ada,W:t.W},t.W?[t.W.buffer]:[])}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
