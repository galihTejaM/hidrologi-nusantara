// ===== Web Worker genangan 2D: menyiapkan medan lalu menghitung, supaya layar tetap bisa dipakai =====
// Masuk: {medan: {z, L, nx, ny, k, bb, koreksi, titik, alur}, debit: {t (detik), q}, akhir, sel (detik)}. Keluar: {tahap, p}, {b: bingkai}, lalu {selesai: hasil}.
'use strict';
importScripts('genangan-mesin.js','genangan-medan.js','alur-sungai.js');
onmessage=async e=>{try{const o=e.data,G=HidroMedan.susun(o.medan,p=>postMessage({tahap:'medan',p}));
 // tanpa WebAssembly SIMD (WebView lama) hitungan memakai inti JavaScript yang rumusnya sama, lebih lambat
 let wasm=null;try{wasm=await WebAssembly.compile(Uint8Array.from(atob(HidroGenangan.INTI),c=>c.charCodeAt(0)))}catch(_){}
 const t0=performance.now(),S=HidroGenangan.Genangan({nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,n:G.n,laut:G.laut,sumber:G.sumber,wasm,debit:HidroGenangan.debitDari(o.debit.t,o.debit.q)}),
  R=HidroGenangan.perekam(S,G,{akhir:o.akhir,sel:o.sel,H:o.H});
 for(let lagi=true;lagi;){lagi=R.langkah();const j=R.F.length-1,b=R.F[j];R.F[j]=0;postMessage({b,p:j/(R.M-1)},[b.d.buffer,b.v.buffer])}
 // satuan ringkas: kedalaman cm, kecepatan cm/s, waktu tiba menit + 1 (0 = tidak tiba)
 const u=(A,k)=>Uint16Array.from(A,(v,i)=>G.laut[i]?0:Math.min(65535,k(v))),hm=u(S.hm,v=>Math.floor(v*100+1e-4)),vm=u(S.vm,v=>Math.round(Math.sqrt(v)*100)),tb=u(S.tiba,v=>v<0?0:Math.round(v/60)+1),bh=new Uint8Array(hm.length);
 for(let i=0;i<bh.length;i++)if(hm[i]>=10)bh[i]=HidroMedan.bahaya(S.hm[i],Math.sqrt(S.vm[i]),Math.sqrt(S.bm[i]));
 postMessage({selesai:{G:{...G,n:null},titik:HidroMedan.titik(G),hm,vm,tb,bh,H:R.H,luas:R.luas,masuk:S.masuk,keluar:S.keluar,sisa:S.volume(),ms:performance.now()-t0,cara:wasm?'wasm':'js'}})}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
