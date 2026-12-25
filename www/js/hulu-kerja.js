// ===== Web Worker banjir 2D di hulu bendungan: menyiapkan medan, menjatuhkan hujan, lalu mengalirkannya =====
// Masuk: {medan (lihat hulu-medan.js), pe: hujan efektif mm tiap jam, akhir, sel (detik)}. Keluar: {tahap, p}, {b: bingkai}, lalu {selesai: hasil}.
'use strict';
importScripts('genangan-mesin.js','genangan-medan.js','hulu-medan.js');
onmessage=async e=>{try{const o=e.data,G=HidroHuluMedan.susun(o.medan,p=>postMessage({tahap:'medan',p}));
 let wasm=null;try{wasm=await WebAssembly.compile(Uint8Array.from(atob(HidroGenangan.INTI),c=>c.charCodeAt(0)))}catch(_){}
 const S=HidroGenangan.Genangan({nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,n:G.n,laut:G.laut,sumber:[],wasm,theta:HidroHuluMedan.THETA}),A=HidroHuluMedan.hujan(S,G,o.pe),M=Math.round(o.akhir/o.sel)+1,luas=[];
 for(let j=0;j<M;j++){A.maju(j*o.sel);const b=HidroGenangan.bingkai(S,G,o.H);luas.push(+b.luas.toFixed(3));postMessage({b,p:j/(M-1)},[b.d.buffer,b.v.buffer])}
 // satuan ringkas sama dengan genangan-kerja.js: cm, cm/s, menit + 1
 const u=(X,k)=>Uint16Array.from(X,(v,i)=>G.laut[i]||!G.das[i]?0:Math.min(65535,k(v))),hm=u(S.hm,v=>Math.floor(v*100+1e-4)),vm=u(S.vm,v=>Math.round(Math.sqrt(v)*100)),tb=u(S.tiba,v=>v<0?0:Math.round(v/60)+1),bh=new Uint8Array(hm.length);
 for(let i=0;i<bh.length;i++)if(hm[i]>=10)bh[i]=HidroMedan.bahaya(S.hm[i],Math.sqrt(S.vm[i]),Math.sqrt(S.bm[i]));
 postMessage({selesai:{G:{...G,n:null,hujan:null},titik:HidroMedan.titik(G),hm,vm,tb,bh,H:o.H,luas,q:HidroHuluMedan.lima(A.q),masuk:A.masuk,keluar:S.keluar,sisa:S.volume(),cara:wasm?'wasm':'js'}})}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
