// ===== Web Worker genangan 2D: menyiapkan medan lalu menghitung, supaya layar tetap bisa dipakai =====
// Masuk: {medan: {z, L, nx, ny, k, bb, koreksi, titik, alur, palung}, debit: {t (detik), q}, akhir, sel (detik), cepat: true = hitung juga waktu tiba tercepat}.
// Keluar: {tahap, p}, {b: bingkai}, {selesai: hasil}, lalu bila cepat {r: kemajuan} dan {cepat: jam tiba tercepat di tiap titik km, null = tidak tiba}.
'use strict';
importScripts('genangan-palung.js','genangan-mesin.js','genangan-medan.js','alur-sungai.js');
onmessage=async e=>{try{const o=e.data,G=HidroMedan.susun(o.medan,p=>postMessage({tahap:'medan',p})),P=G.palung;
 // tanpa WebAssembly SIMD (WebView lama) hitungan memakai inti JavaScript yang rumusnya sama, lebih lambat
 let wasm=null;try{wasm=await WebAssembly.compile(Uint8Array.from(atob(HidroGenangan.INTI),c=>c.charCodeAt(0)))}catch(_){}
 const mesin=c=>HidroGenangan.Genangan({nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,n:G.n,laut:G.laut,sumber:G.sumber,wasm,debit:HidroGenangan.debitDari(o.debit.t,o.debit.q),palung:P&&{U:P.U,D:c.D,n:c.n,laut:P.laut}});
 const t0=performance.now(),S=mesin(P),R=HidroGenangan.perekam(S,G,{akhir:o.akhir,sel:o.sel,H:o.H});
 for(let lagi=true;lagi;){lagi=R.langkah();const j=R.F.length-1,b=R.F[j];R.F[j]=0;postMessage({b,p:j/(R.M-1)},[b.d.buffer,b.v.buffer])}
 // satuan ringkas: kedalaman cm, kecepatan cm/s, waktu tiba menit + 1 (0 = tidak tiba)
 const u=(A,k)=>Uint16Array.from(A,(v,i)=>G.laut[i]?0:Math.min(65535,k(v))),hm=u(S.hm,v=>Math.floor(v*100+1e-4)),vm=u(S.vm,v=>Math.round(Math.sqrt(v)*100)),tb=u(S.tiba,v=>v<0?0:Math.round(v/60)+1),bh=new Uint8Array(hm.length);
 for(let i=0;i<bh.length;i++)if(hm[i]>=10)bh[i]=HidroMedan.bahaya(S.hm[i],Math.sqrt(S.vm[i]),Math.sqrt(S.bm[i]));
 // sel sungai: dasarnya sedalam palung di bawah tebing, dan selama belum meluap ≥ 0,1 m hanya sungainya yang basah (basah = bagian sel yang tergenang)
 const titik=HidroMedan.titik(G),z=G.z.slice();let basah=null;if(P){basah=new Float32Array(hm.length).fill(1);const U=P.U;U.i.forEach((i,a)=>{if(G.laut[i])return;z[i]-=P.D[a];if(S.hm[i]-P.D[a]<.1)basah[i]=Math.min(1,U.w[a]*U.L[a]/(G.dx*G.dy))})}
 const tengah=A=>Array.from(A).sort((a,b)=>a-b)[A.length>>1],cepat=!!(P&&o.cepat);
 postMessage({selesai:{G:{...G,z,n:null,palung:null},titik,hm,vm,tb,bh,bagianBasah:basah,H:R.H,luas:R.luas,masuk:S.masuk,keluar:S.keluar,sisa:S.volume(),palung:P&&{w:tengah(P.U.w),D:tengah(P.D),Dc:tengah(P.cepat.D),laut:P.laut},cepat,ms:performance.now()-t0,cara:wasm?'wasm':'js'}});
 // waktu tiba tercepat: palung lebih dalam dan lebih licin; berhenti begitu semua titik km tercapai
 if(cepat){const C=mesin(P.cepat),ada=()=>titik.every(p=>C.tiba[p.i]>=0);for(let t=0;t<o.akhir&&!ada();){t=Math.min(o.akhir,t+1800);C.maju(t);postMessage({r:t/o.akhir})}
  postMessage({cepat:titik.map(p=>C.tiba[p.i]>=0?+(C.tiba[p.i]/3600).toFixed(3):null)})}}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
