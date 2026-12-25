// ===== Web Worker banjir 2D di hulu bendungan: menyiapkan medan, menjatuhkan hujan, mengalirkannya, lalu menaksir rentang debitnya =====
// Masuk: {medan (lihat hulu-medan.js), pe: hujan efektif mm tiap jam, akhir, sel (detik), q2: debit 2 tahun di titik keluar (m³/s), lebar: lebar sungai terukur (m) atau 0}.
// Keluar: {tahap, p}, {b: bingkai}, {selesai: hasil}, {r: kemajuan rentang}, lalu {rentang: [terkecil, terbesar]}.
'use strict';
importScripts('genangan-medan.js','hulu-medan.js','hulu-mesin.js');
onmessage=async e=>{try{const o=e.data,U=HidroHuluMedan,X=HidroHuluMesin,G=U.susun(o.medan,p=>postMessage({tahap:'medan',p}));
 let wasm=null;try{wasm=await WebAssembly.compile(Uint8Array.from(atob(X.INTI),c=>c.charCodeAt(0)))}catch(_){}
 const buat=(kw,kn)=>{const sungai=U.ukuran(G,o.q2,o.lebar,kw),S=X.Genangan({nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,n:G.n,das:G.das,sungai,kn,wasm});return{S,sungai,A:X.hujan(S,o.pe)}};
 const{S,sungai:J,A}=buat(1,1),M=Math.round(o.akhir/o.sel)+1,luas=[];
 for(let j=0;j<M;j++){A.maju(j*o.sel);const b=S.bingkai(o.H);luas.push(+b.luas.toFixed(3));postMessage({b,p:j/(M-1)},[b.d.buffer,b.v.buffer])}
 // satuan ringkas sama dengan genangan-kerja.js: cm, cm/s, menit + 1
 const u=(X,k)=>Uint16Array.from(X,(v,i)=>G.laut[i]||!G.das[i]?0:Math.min(65535,k(v))),hm=u(S.hm,v=>Math.floor(v*100+1e-4)),vm=u(S.vm,v=>Math.round(Math.sqrt(v)*100)),tb=u(S.tiba,v=>v<0?0:Math.round(v/60)+1),bh=new Uint8Array(hm.length);
 for(let i=0;i<bh.length;i++)if(hm[i]>=10)bh[i]=HidroMedan.bahaya(S.hm[i],Math.sqrt(S.vm[i]),Math.sqrt(S.bm[i]));
 // sel sungai: dasarnya sedalam sungai di bawah tebing, dan selama belum meluap ≥ 0,1 m hanya sungainya yang basah (basah = bagian sel yang tergenang)
 const z=G.z.slice(),basah=new Float32Array(hm.length).fill(1);J.i.forEach((i,a)=>{z[i]-=J.D[a];if(S.hm[i]-J.D[a]<.1)basah[i]=Math.min(1,J.w[a]*J.L[a]/(G.dx*G.dy))});
 const q=U.lima(A.q),qp=q.reduce((a,b)=>Math.max(a,b[1]),0),k=J.h.indexOf(-1);
 postMessage({selesai:{G:{...G,z,n:null,sungai:null},titik:HidroMedan.titik(G),hm,vm,tb,bh,bagianBasah:basah,H:o.H,luas,q,masuk:A.masuk,keluar:S.keluar,sisa:S.volume(),lebar:J.w[k],dalam:J.D[k],cara:wasm?'wasm':'js'}});
 // rentang debit: kekasaran +25% dengan sungai 0,5 kali lebih sempit, lalu −25% dengan sungai 1,5 kali lebih lebar; lebar terukur tidak diubah.
 // Dihitung sampai 3 jam sesudah debit terakhir yang masih ≥ 70% puncak, karena sesudah itu puncaknya sudah lewat
 let akhir=0;for(const v of q)if(v[1]>=.7*qp)akhir=v[0];akhir=Math.min(o.akhir,Math.ceil(akhir+3)*3600);const T=[qp];
 for(const[c,kw,kn]of[[0,.5,1.25],[1,1.5,.75]]){const R=buat(o.lebar>0?1:kw,kn);for(let t=0;t<akhir;){t=Math.min(akhir,t+1800);R.A.maju(t);postMessage({r:(c+t/akhir)/2})}T.push(U.lima(R.A.q).reduce((a,b)=>Math.max(a,b[1]),0))}
 postMessage({rentang:[Math.min(...T),Math.max(...T)]})}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
