// ===== Web Worker genangan 2D: menyiapkan medan lalu menghitung, supaya layar tetap bisa dipakai =====
// Masuk: {medan: {z, L, nx, ny, k, bb, koreksi, titik, alur, palung}, debit: {t (detik), q}, akhir, sel (detik), cepat: true = hitung juga waktu tiba tercepat,
// laut (opsional): {v: muka laut tetap (m)} atau {t0: awal simulasi (ms UTC), P: titik pasang surut di sekitarnya}}.
// Keluar: {tahap, p}, {b: bingkai, dengan l = sebaran di laut (ilustrasi, genangan-muara.js)}, {selesai: hasil}, lalu bila cepat {r: kemajuan} dan {cepat: jam tiba tercepat di tiap titik km, null = tidak tiba}.
'use strict';
importScripts('penampang-sungai.js','garis-batas.js','genangan-palung.js','genangan-mesin.js','genangan-medan.js','genangan-muara.js','pasang-surut.js','alur-sungai.js');
// muka laut (m) di muara selama simulasi; null bila tetap 0 atau sungainya tidak sampai laut
function mukaLaut(G,L,akhir){if(!L)return null;const j=G.jalur[G.jalur.length-1],b=G.bb,o={muara:[b[0]+(j%G.nx+.5)/G.nx*(b[2]-b[0]),b[3]-((j/G.nx|0)+.5)/G.ny*(b[3]-b[1])].map(v=>+v.toFixed(4))};if(!G.air[j])return{...o,tak:1};
 if(L.v!==undefined)return{...o,tetap:true,eta:()=>L.v,maks:L.v};L.P.K=i=>L.P.k[i];const t=HidroPasut.dekat(L.P,...o.muara);if(!t||t.km>HidroPasut.JAUH)throw new Error('Data pasang surut tidak ada di dekat muara ini. Pilih Isi sendiri untuk muka lautnya.');
 const eta=s=>HidroPasut.ramal(t.K,L.t0+s*1e3),e=[];for(let s=0;s<=akhir;s+=3600)e.push(+eta(s).toFixed(2));let maks=0;for(let s=-HidroMuara.AWAL;s<=akhir;s+=HidroMuara.JEDA)maks=Math.max(maks,eta(s));return{...o,eta,maks,e,ujung:HidroPasut.ujung(t.K,L.t0,L.t0+akhir*1e3).map(([m,v])=>[m,+v.toFixed(3)]),titik:[+t.lon.toFixed(3),+t.lat.toFixed(3)],km:+t.km.toFixed(1)}}
// penampang isian sesudah dihitung: ma = [km, dasar, tebing, muka air tertinggi (m)] di tiap penampang; tg = [panjang bertanggul, panjang yang dilimpasi (km), km dan jam limpasan pertama]
function ukuran(P,S){const U=P.U,n=U.i.length-1,T=e=>P.titik.map(x=>{let k=0;for(let a=0;a<n;a++)if(Math.abs(U.jarak[a]-x*1000)<Math.abs(U.jarak[k]-x*1000))k=a;return x*1000>U.jarak[n]+500?null:[x,...[U.tebing[k]+P.tg[k]-P.D[k],U.tebing[k],U.tebing[k]+P.tg[k]-P.D[k]+S.hm[U.i[k]]].map(v=>+v.toFixed(2))]}).filter(Boolean);
 const o={ma:T()};if(P.tanggul){let a=0,b=0,p=-1;for(let q=0;q<n;q++)if(P.tanggul.batas[q]<Infinity){a+=U.L[q];if(S.lewat[q]>=0){b+=U.L[q];if(p<0||S.lewat[q]<S.lewat[p])p=q}}o.tg=[+(a/1000).toFixed(1),+(b/1000).toFixed(1),...(p<0?[]:[+(U.jarak[p]/1000).toFixed(1),+(S.lewat[p]/3600).toFixed(2)])]}return o}
// garis batas sesudah dihitung: q = debit rata-rata (m³/s) di garis keluar tiap selang, S = kemiringan sungainya, ujung = garis yang ujungnya tergenang (terlalu pendek)
const garis=(g,S,V,s)=>({ujung:['masuk','keluar'].filter(k=>g[k]&&g[k].ujung.some(i=>S.hm[i]>=.1)),...(g.keluar?{q:V.slice(1).map((v,i)=>+((v-V[i])/s).toPrecision(4)),S:g.keluar.S}:{})});
onmessage=async e=>{try{const o=e.data,G=HidroMedan.susun(o.medan,p=>postMessage({tahap:'medan',p})),P=G.palung;
 // hanya menaksir penampang sungai untuk tabel isian
 if(o.taksir){if(!P)throw new Error('Sungai tidak terbaca dari data elevasi.');return postMessage({taksir:HidroPenampang.taksiran(P)})}
 if(P&&P.tg)P.titik=o.medan.palung.tabel.map(r=>r[0]);
 // tanpa WebAssembly SIMD (WebView lama) hitungan memakai inti JavaScript yang rumusnya sama, lebih lambat
 let wasm=null;try{wasm=await WebAssembly.compile(Uint8Array.from(atob(HidroGenangan.INTI),c=>c.charCodeAt(0)))}catch(_){}
 const M=mukaLaut(G,o.laut,o.akhir),pesisir=M&&M.eta?HidroMuara.pesisir(G):null,q0=P?o.debit.q[0]:0,baru=(c,acuan,debit)=>HidroGenangan.Genangan({nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,z:G.z,n:G.n,laut:G.laut,sumber:G.sumber,wasm,acuan,pesisir,debit,palung:P&&{U:P.U,D:c.D,n:c.n,laut:P.laut,naik:M&&M.eta?Math.max(0,M.maks):0,tanggul:P.tanggul,garis:P.garis}}),banjir=()=>HidroGenangan.debitDari(o.debit.t,o.debit.q);
 const mesin=c=>M&&M.eta?HidroMuara.pasangSurut(a=>baru(c,a,a?banjir():()=>q0),M.eta,M.tetap):baru(c,undefined,banjir());
 const t0=performance.now(),S=mesin(P),R=HidroGenangan.perekam(S,G,{akhir:o.akhir,sel:o.sel,H:o.H}),kipas=HidroMuara.kipas(G,o.sel),GK=P&&P.garis&&P.garis.keluar,Vk=[];
 for(let lagi=true;lagi;){lagi=R.langkah();if(GK)Vk.push(S.lepas());const j=R.F.length-1,b=R.F[j];R.F[j]=0;kipas(S,b);postMessage({b,p:j/(R.M-1)},[b.d.buffer,b.v.buffer,...(b.l?[b.l.buffer]:[])])}
 // satuan ringkas: kedalaman cm, kecepatan cm/s, waktu tiba menit + 1 (0 = tidak tiba)
 const u=(A,k)=>Uint16Array.from(A,(v,i)=>G.laut[i]?0:Math.min(65535,k(v))),hm=u(S.hm,v=>Math.floor(v*100+1e-4)),vm=u(S.vm,v=>Math.round(Math.sqrt(v)*100)),tb=u(S.tiba,v=>v<0?0:Math.round(v/60)+1),bh=new Uint8Array(hm.length);
 for(let i=0;i<bh.length;i++)if(hm[i]>=10)bh[i]=HidroMedan.bahaya(S.hm[i],Math.sqrt(S.vm[i]),Math.sqrt(S.bm[i]));
 // sel sungai: dasarnya sedalam palung di bawah tebing, dan selama belum meluap ≥ 0,1 m hanya sungainya yang basah (basah = bagian sel yang tergenang)
 const titik=HidroMedan.titik(G),z=G.z.slice();let basah=null;if(P){basah=new Float32Array(hm.length).fill(1);const U=P.U;U.i.forEach((i,a)=>{if(G.laut[i])return;z[i]-=P.D[a];if(S.hm[i]-P.D[a]<.1)basah[i]=Math.min(1,U.w[a]*U.L[a]/(G.dx*G.dy))})}
 const bersih=D=>P.tg?D.map((v,a)=>v-P.tg[a]):D,tengah=A=>Array.from(A).sort((a,b)=>a-b)[A.length>>1],cepat=!!(P&&o.cepat);
 postMessage({selesai:{G:{...G,z,n:null,palung:null},titik,hm,vm,tb,bh,bagianBasah:basah,H:R.H,luas:R.luas,masuk:S.masuk,keluar:S.keluar,keLaut:S.keLaut?S.keLaut(q0):S.keluar,pasut:M&&(({eta,maks,tetap,...x})=>x)(M),sisa:S.volume(),palung:P&&{w:tengah(P.U.w),D:tengah(bersih(P.D)),Dc:tengah(bersih(P.cepat.D)),laut:P.laut,...(P.tg?{pn:ukuran(P,S)}:{}),...(P.garis?{gb:garis(P.garis,S,Vk,o.sel)}:{})},cepat,ms:performance.now()-t0,cara:wasm?'wasm':'js'}});
 // waktu tiba tercepat: palung lebih dalam dan lebih licin; berhenti begitu semua titik km tercapai
 if(cepat){const C=mesin(P.cepat),ada=()=>titik.every(p=>C.tiba[p.i]>=0);for(let t=0;t<o.akhir&&!ada();){t=Math.min(o.akhir,t+1800);C.maju(t);postMessage({r:t/o.akhir})}
  postMessage({cepat:titik.map(p=>C.tiba[p.i]>=0?+(C.tiba[p.i]/3600).toFixed(3):null)})}}
 catch(err){postMessage({galat:String(err&&err.message||err)})}};
