// ===== Web Worker banjir 2D di hulu bendungan: menyiapkan medan, menjatuhkan hujan, mengalirkannya, lalu menaksir rentang debitnya =====
// Masuk: {medan (lihat hulu-medan.js), pe: hujan efektif mm tiap jam, akhir, sel (detik), q2: debit 2 tahun di titik keluar (m³/s), lebar: lebar sungai terukur (m) atau 0,
//  gpu: true = pakai chip grafis bila lebih cepat dari prosesor di perangkat ini; 'selalu' = tanpa adu waktu, hanya untuk uji}.
// Keluar: {tahap, p}, {b: bingkai}, {ulang: true} (GPU gagal, bingkai diulang dari awal dengan CPU), {selesai: hasil}, {r: kemajuan rentang}, lalu {rentang: [terkecil, terbesar]}; dua yang terakhir dilewati bila isian rentang: false.
'use strict';
importScripts('genangan-medan.js','hulu-medan.js','hulu-mesin.js');
onmessage=async e=>{try{const o=e.data,U=HidroHuluMedan,X=HidroHuluMesin,G=U.susun(o.medan,p=>postMessage({tahap:'medan',p}));
 let wasm=null;try{wasm=await WebAssembly.compile(Uint8Array.from(atob(X.INTI),c=>c.charCodeAt(0)))}catch(_){}
 const isian=(kw,kn)=>({nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,n:G.n,das:G.das,sungai:U.ukuran(G,o.q2,o.lebar,kw),kn}),utama=isian(1,1),J=utama.sungai;
 // mesin CPU dalam bentuk yang sama dengan HidroHuluGpu.Genangan
 const cpu=p=>{const S=X.Genangan({...p,wasm}),A=X.hujan(S,o.pe);return{maju:t=>A.maju(t),bingkai:H=>S.bingkai(H),debit:()=>A.q,hasil:()=>({hm:S.hm,vm:S.vm,bm:S.bm,tiba:S.tiba,q:A.q,masuk:A.masuk,keluar:S.keluar,sisa:S.volume()}),tutup(){}}};
 let alat=null;if(o.gpu)try{importScripts('hulu-gpu.js');alat=await HidroHuluGpu.siap();if(alat&&o.gpu!=='selalu'&&!await HidroHuluGpu.menang(alat,utama,wasm))alat=null}catch(_){alat=null}
 // GPU yang gagal di tengah jalan tidak dipakai lagi; hitungan yang sama diulang dari awal dengan CPU
 const jalan=async(p,kerja,ulang)=>{if(alat){let S=null;try{S=await HidroHuluGpu.Genangan(alat,p,o.pe,o.akhir);return await kerja(S)}catch(_){alat=null;ulang()}finally{if(S)S.tutup()}}return kerja(cpu(p))};
 const M=Math.round(o.akhir/o.sel)+1;let luas,cara;
 const S=await jalan(utama,async S=>{luas=[];cara=alat?'gpu':'cpu';for(let j=0;j<M;j++){await S.maju(j*o.sel);const b=await S.bingkai(o.H);luas.push(+b.luas.toFixed(3));postMessage({b,p:j/(M-1)},[b.d.buffer,b.v.buffer])}return S.hasil()},()=>postMessage({ulang:true}));
 // satuan ringkas sama dengan genangan-kerja.js: cm, cm/s, menit + 1
 const u=(X,k)=>Uint16Array.from(X,(v,i)=>G.laut[i]||!G.das[i]?0:Math.min(65535,k(v))),hm=u(S.hm,v=>Math.floor(v*100+1e-4)),vm=u(S.vm,v=>Math.round(Math.sqrt(v)*100)),tb=u(S.tiba,v=>v<0?0:Math.round(v/60)+1),bh=new Uint8Array(hm.length);
 for(let i=0;i<bh.length;i++)if(hm[i]>=10)bh[i]=HidroMedan.bahaya(S.hm[i],Math.sqrt(S.vm[i]),Math.sqrt(S.bm[i]));
 // sel sungai: dasarnya sedalam sungai di bawah tebing, dan selama belum meluap ≥ 0,1 m hanya sungainya yang basah (basah = bagian sel yang tergenang)
 const z=G.z.slice(),basah=new Float32Array(hm.length).fill(1);J.i.forEach((i,a)=>{z[i]-=J.D[a];if(S.hm[i]-J.D[a]<.1)basah[i]=Math.min(1,J.w[a]*J.L[a]/(G.dx*G.dy))});
 const q=U.lima(S.q),qp=q.reduce((a,b)=>Math.max(a,b[1]),0),k=J.h.indexOf(-1);
 postMessage({selesai:{G:{...G,z,n:null,sungai:null},titik:HidroMedan.titik(G),hm,vm,tb,bh,bagianBasah:basah,H:o.H,luas,q,masuk:S.masuk,keluar:S.keluar,sisa:S.sisa,lebar:J.w[k],dalam:J.D[k],cara}});
 if(o.rentang===false)return;
 // rentang debit: kekasaran +25% dengan sungai 0,5 kali lebih sempit, lalu −25% dengan sungai 1,5 kali lebih lebar; lebar terukur tidak diubah.
 // Dihitung sampai 3 jam sesudah debit terakhir yang masih ≥ 70% puncak, karena sesudah itu puncaknya sudah lewat
 let akhir=0;for(const v of q)if(v[1]>=.7*qp)akhir=v[0];akhir=Math.min(o.akhir,Math.ceil(akhir+3)*3600);const T=[qp];
 for(const[c,kw,kn]of[[0,.5,1.25],[1,1.5,.75]]){const q=await jalan(isian(o.lebar>0?1:kw,kn),async R=>{for(let t=0;t<akhir;){t=Math.min(akhir,t+1800);await R.maju(t);postMessage({r:(c+t/akhir)/2})}return R.debit()},()=>{});T.push(U.lima(q).reduce((a,b)=>Math.max(a,b[1]),0))}
 postMessage({rentang:[Math.min(...T),Math.max(...T)]})}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
