// ===== Mesin skenario hujan ekstrem 1, 2, dan 3 hari berturut-turut (tanpa DOM; tampilan di skenario-harian-kartu.js) =====
// 1. Hujan rencana n hari: maksimum tahunan jumlah n hari berturut-turut dari hujan wilayah harian yang sama dengan R.am (koreksi bias, bobot,
//    rentang tahun), lalu analisis frekuensi dengan distribusi yang dipakai di tab 5.
// 2. Susunan hari diambil dari data: kejadian n hari terbesar tiap tahun (pecahan hujan hariannya) diskalakan ke hujan rencana n hari. Semua kejadian
//    dihitung; yang dipakai kejadian dengan Qp tengah (median; bila jumlahnya genap, yang lebih besar dari dua nilai tengah).
// 3. Hujan jam-jaman tiap hari memakai pola dan durasi 5.1 (hyCalc). Hujan efektif SCS-CN kumulatif menerus sepanjang kejadian, jadi tanah makin
//    jenuh dari hari ke hari. Laju resapan minimum fc (mm/jam) menjaga air tetap meresap walaupun tanah jenuh: pe ≤ p − min(p, fc).
//    fc menurut kelompok tanah HSG: Musgrave (1955), dikutip TR-55 Lampiran A: A 7,6–11,4; B 3,8–7,6; C 1,3–3,8; D 0–1,3 mm/jam (dipakai nilai tengah).
// 4. HSS, sub-DAS, Muskingum, dan aliran dasar sama dengan tab 5 (sdRun, qbTot). Skenario 1 hari = hidrograf tab 5.
// 5. PMF: PMP n hari = Xn' + Km·Sn' (Hershfield, pmpFull) dari seri maksimum tahunan n hari × faktor jam tetap n hari. Km berasal dari kurva hujan 24 jam,
//    jadi PMP 48 dan 72 jam hanya taksiran (pemakaian cara ini untuk hujan 2 hari: Rakhecha & Soman, 1994, doi:10.1007/BF00868192). CN untuk PMF
//    sama dengan tab 5 (sbCnPmf), ARF sesuai pilihan "ARF juga untuk PMP".
(function(){
'use strict';
const FC={A:9.5,B:5.7,C:2.55,D:0.65},MIN_TAHUN=10,HARI=864e5;
// Faktor pengamatan jam tetap untuk 1, 2, 3 hari (NOAA Atlas 14 Vol. 6, tabel 4.5.1); hanya bila faktor 1,13 dipakai di kartu ARF
const JAM_TETAP=[0,1.13,1.05,1.04];
const puncak=q=>{let m=-Infinity,t=0;for(let i=0;i<q.length;i++)if(q[i]>m){m=q[i];t=i}return[m,t]},jumlah=a=>a.reduce((x,v)=>x+v,0);
// hujan wilayah harian [hari ke-, mm, tahun], aturan sama dengan computeR0 dan analyze
function harian(){const[y0,y1]=YR,cor=okCF(),m=new Map();
 GPMALL.forEach(s=>{const w=wOf(s.name),ada=new Set();if(!(w>0))return;s.pts.forEach(([t,v])=>{const y=yrOf(t);if(y<y0||y>y1||!(v>=0)||ada.has(t))return;ada.add(t);if(cor)v*=coefAt(t);const e=m.get(t);if(e){e[0]+=v*w;e[1]+=w}else m.set(t,[v*w,w])})});
 return[...m].sort((a,b)=>a[0]-b[0]).map(([t,e])=>[Math.round(t/HARI),e[0]/e[1],yrOf(t)])}
// kejadian n hari berturut-turut terbesar tiap tahun (tahun = tahun hari terakhir); deret yang terputus tidak dipakai
function kejadian(A,n){const o={};let s=0;for(let i=0;i<A.length;i++){s+=A[i][1];if(i>=n)s-=A[i-n][1];if(i<n-1||A[i][0]-A[i-n+1][0]!==n-1)continue;const y=A[i][2];if(!o[y]||s>o[y].tot)o[y]={thn:y,tot:s,i}}
 return Object.values(o).sort((a,b)=>a.thn-b.thn).map(e=>({thn:e.thn,tot:e.tot,mm:A.slice(e.i-n+1,e.i+1).map(x=>x[1])}))}
// laju resapan minimum rata-rata DAS dari luas tiap HSG pada tumpang susun CN; null = jenis tanah belum ada
function fcTanah(cmb){let a=0,s=0;const L={};(cmb||[]).forEach(o=>{const h=String(o.hsg||'').trim().toUpperCase().slice(-1),v=+o.area||0;if(!(h in FC)||!(v>0))return;a+=v;s+=v*FC[h];L[h]=(L[h]||0)+v});return a>0?{fc:s/a,luas:L,A:a}:null}
// hujan efektif per jam (mm): SCS-CN menerus, dibatasi laju resapan minimum pada bagian yang tidak kedap air; K = lossK() atau penggantinya
function hujanEfektif(P,cn,fc,K){const Z=scsS(cn,K),Z0=Object.assign({},Z,{imp:0});let c=0,g=0;return P.map(p=>{c+=p;const e=peCum(c,Z0),d=Math.min(e-g,p-Math.min(p,fc));g=e;return Z.imp*p+(1-Z.imp)*Math.max(0,d)})}
const konvolusi=(pe,uh)=>{const q=new Array(pe.length+uh.length).fill(0);pe.forEach((v,i)=>{if(v)for(let k=1;k<uh.length;k++)q[i+k]+=v*uh[k]});return q};
// Penghitung limpasan langsung di titik tinjau dan hujan efektif rata-rata DAS per jam, model sama dengan tab 5.
// Muskingum linier: HSS tiap sub-DAS cukup ditelusuri sekali (hujan efektif 1 mm pada jam pertama), lalu dipakai untuk semua kejadian.
// Muskingum-Cunge bergantung pada debit, jadi setiap kejadian ditelusuri utuh lewat sdRun.
// o (opsional) = {cnF: pengubah CN untuk hujan efektif, K: pengganti lossK, tMul: pengali waktu respons HSS}
function penghitung(L,k,fc,o){o=o||{};const cnF=o.cnF||(c=>c),K=o.K||lossK(),pe=(p,cn)=>hujanEfektif(p,cnF(cn),fc,K);let G;
 if(L.sd){const base=o.tMul?Object.assign({},L.sd.base,{tMul:o.tMul}):L.sd.base,rows=sbRows(),aktif=rows.filter(r=>r.on&&r.A>0),A=jumlah(aktif.map(r=>r.A));
  if(SB.m==='mc')return(P,T)=>{const R=sdRun(base,rows,1,'II',T,[k],null,{P,pe}),e=new Array(P.length).fill(0);R.sub.forEach(s=>s.pe.forEach((v,i)=>{e[i]+=v*s.r.A/R.A}));return{qd:R.q[k].qd,pe:e}};
  G=[...new Set(aktif.map(r=>r.CN))].map(cn=>({cn,w:jumlah(aktif.filter(r=>r.CN===cn).map(r=>r.A))/A,uh:sdRun(base,rows,1,'II',L.Tk,[k],null,{P:[1],pe:(p,c)=>[c===cn?1:0]}).q[k].qd}))}
 else G=[{cn:L.CN,w:1,uh:o.tMul?uhBuild(uhPar({Td:L.Td,hy:L.hy,tMul:o.tMul}))[k]:L['uh'+k]}];
 return P=>{const e=new Array(P.length).fill(0),qd=new Array(P.length+Math.max(...G.map(g=>g.uh.length))).fill(0);G.forEach(g=>{const x=pe(P,g.cn);x.forEach((v,i)=>{e[i]+=v*g.w});konvolusi(x,g.uh).forEach((v,i)=>{qd[i]+=v})});return{qd,pe:e}}}
const ringkas=(QB,qd,P,pe)=>{const q=qbTot(qd,QB),[qp,tp]=puncak(q),H=[];for(let d=0;d<P.length;d+=24)H.push({P:jumlah(P.slice(d,d+24)),Pe:jumlah(pe.slice(d,d+24))});
 return{q,qp,tp,P:jumlah(P),Pe:jumlah(pe),vol:jumlah(qd)*3600/1e6,hari:H,jamP:P,jamPe:pe}};
const susun=(mm,R,jam)=>{const t=jumlah(mm);return mm.flatMap(v=>jam.map(f=>f*R*v/t))};// hujan per jam dari hujan rencana, pecahan hari, dan pola jam
const bulat2=E=>E.map(e=>Math.round(e.tot*100)/100);
// bahan yang sama untuk semua kala ulang; {kurang:...} bila datanya belum cukup
function bahan(L,k,fc){if(!L||!L['q'+k])return{kurang:'hss'};
 const A=GPMALL.length?harian():[];if(!A.length)return{kurang:'harian'};const E=[0,1,2,3].map(n=>n?kejadian(A,n):[]);if(E[1].length<MIN_TAHUN||E[3].length<MIN_TAHUN)return{kurang:'tahun',n:Math.min(E[1].length,E[3].length)};
 const tetap=/^psa(48|72)$/.test(L.hy),RT=[0,1,2,3].map(n=>n>1?arfQ(L.met,bulat2(E[n])):null);
 const cnF=T=>T==='PMF'?sbCnPmf:c=>c,P=[0,1,2,3].map(n=>n?pmpFull(n>1?bulat2(E[n]):R.am):null),J=new Map(),jalan=T=>{const m=T==='PMF';if(!J.has(m))J.set(m,penghitung(L,k,fc,{cnF:cnF(T)}));return J.get(m)};
 return{L,k,fc,E,tetap,RT,cnF,jalan,pmp:P,
  // hujan n hari sebelum ARF: PMP atau hujan rencana
  hujan:(n,T)=>T!=='PMF'?(n>1?RT[n]:R.T.map((_,i)=>pq(L.met,i)))[R.T.indexOf(T)]:P[n]?P[n].Xm*JAM_TETAP[n]:NaN,
  jam:T=>{const a=hyCalc(1,tetap?24:L.Td,tetap?'psa':L.hy,75,T).H.map(h=>h.P);while(a.length<24)a.push(0);return a},
  arf:(n,T)=>T==='PMF'?(!ARF.pmp?1:ARF.m==='arr'?arfARR(L.A,'pmp',ARF.reg,1440*n):arfF('pmp')):(ARF.m==='arr'?arfARR(L.A,T,ARF.reg,1440*n):arfF(T))*(ARF.f113?JAM_TETAP[n]:1)}}
// skenario 1, 2, 3 hari untuk satu kala ulang (anggota R.T atau 'PMF'); null bila distribusi tidak dapat dihitung
function skenario(B,T){const{L,k,E}=B,h1={cnF:B.cnF(T)},pilih=T===L.Tk,jam=B.jam(T),r=[1,2,3].map(n=>{
  if(n===1&&pilih&&!B.tetap){const qd=L.sd?L.sd.q[k].qd:konvolusi(L.pe,L['uh'+k]),P=L.ord.slice(),pe=L.sd?penghitung(L,k,0,h1)(P,T).pe:L.pe;return Object.assign({n,R:L.P24},ringkas(L.QB,qd,P,pe),{q:L['q'+k],qp:L['m'+k],tp:L['t'+k]})}
  const Rn=B.hujan(n,T)*B.arf(n,T);if(!isFinite(Rn))return null;
  if(n===1){const P=B.tetap?jam.map(f=>f*Rn):hyCalc(Rn,L.Td,L.hy,75,T).H.map(h=>h.P),h=penghitung(L,k,0,h1)(P,T);return Object.assign({n,R:Rn},ringkas(L.QB,h.qd,P,h.pe))}
  const uji=E[n].filter(e=>e.tot>0).map(e=>{const P=susun(e.mm,Rn,jam),h=B.jalan(T)(P,T);return Object.assign({thn:e.thn,data:e.mm},ringkas(L.QB,h.qd,P,h.pe))}).sort((a,b)=>a.qp-b.qp);
  return Object.assign({n,R:Rn,semua:uji.map(u=>({thn:u.thn,qp:u.qp,vol:u.vol,q:u.q}))},uji[Math.floor(uji.length/2)])});
 return r.some(x=>!x)?null:{T,r}}
// kala ulang yang dirinci: pilihan di bilah atas ('PMF' bila PMF dipilih)
const kalaRinci=(L,ada=[...R.T,'PMF'])=>ada.includes(L.Tk)?L.Tk:ada.includes(100)?100:ada[ada.length-1];
// L = LAST (hasil tab 5), k = S/N/I/K, fc = laju resapan minimum (mm/jam).
// Hasil: {r:[1 hari, 2 hari, 3 hari]} atau {kurang: 'hss'|'harian'|'tahun'|'distribusi'|'pmp'}
function hitung(L,k,fc){const B=bahan(L,k,fc);if(B.kurang)return B;const T=kalaRinci(L),S=skenario(B,T);if(!S)return{kurang:T==='PMF'?'pmp':'distribusi'};const r=S.r;
 return{r,T,k,fc,B,tahun:B.E[1].length,tetap:B.tetap,naik:r[1].R>=r[0].R&&r[2].R>=r[1].R,am:B.E.map(e=>e.map(x=>x.tot))}}
// semua kala ulang yang hujan rencananya dapat dihitung: [{T, r:[1, 2, 3 hari]}]
const semuaKala=B=>R.T.map(T=>skenario(B,T)).filter(Boolean),pmf=B=>skenario(B,'PMF');
// urutan hari: pecahan hari kejadian yang dipakai (x), diurutkan kecil ke besar dan besar ke kecil
function urutan(B,x,T){const jam=B.jam(T),h=mm=>{const P=susun(mm,x.R,jam),q=B.jalan(T)(P,T);return ringkas(B.L.QB,q.qd,P,q.pe)},a=[...x.data].sort((p,q)=>p-q);return{kecil:h(a),besar:h([...a].reverse())}}
// pembanding: SCS-CN dimulai lagi dari tanah kering setiap hari (hujan efektif rata-rata DAS per hari, mm)
function keringLagi(B,x,T){const L=B.L,cnF=B.cnF(T),rows=L.sd?sbRows().filter(r=>r.on&&r.A>0):[{CN:L.CN,A:1}],A=jumlah(rows.map(r=>r.A));return x.hari.map((d,i)=>({P:d.P,Pe:jumlah(rows.map(r=>r.A/A*jumlah(hujanEfektif(x.jamP.slice(i*24,i*24+24),cnF(r.CN),B.fc))))}))}
// Kepekaan debit puncak hujan 2 hari: satu parameter diubah tiap kali, yang lain tetap (x = hasil 2 hari, r1 = hasil 1 hari).
// Rentang 90% hujan: bootstrap non-parametrik (Efron & Tibshirani, 1993), tahun diambil ulang bersama untuk seri 1 dan 2 hari.
function kepekaan(B,x,r1,T,ulang){const{L,k,fc}=B,iT=R.T.indexOf(T),cnT=B.cnF(T),rencana=(x,n)=>{if(T!=='PMF')return arfQ(L.met,x)[iT];const p=pmpFull(x);return p?p.Xm*JAM_TETAP[n]:NaN},K0=lossK(),j0=B.jam(T);
 const jalan=o=>{const P=susun(o.mm||x.data,o.R||x.R,o.jam||j0),h=(o.ubah?penghitung(L,k,o.fc==null?fc:o.fc,Object.assign({},o,{cnF:o.amc||(c=>cnT(o.cnF?o.cnF(c):c))})):B.jalan(T))(P,T),z=ringkas(o.Qb==null?L.QB:Object.assign({},L.QB,{Q0:o.Qb}),h.qd,P,h.pe);return{qp:z.qp,loss:z.hari[1].P-z.hari[1].Pe}};
 const x1=bulat2(B.E[1]),x2=bulat2(B.E[2]),thn=B.E[1].map(e=>e.thn),ada=new Map(B.E[2].map((e,i)=>[e.thn,x2[i]])),pas=thn.map((y,i)=>[x1[i],ada.get(y)]).filter(p=>p[1]!=null),rnd=ciRng(20261224),a=[],c=[];
 for(let b=0;b<ulang;b++){const s=pas.map(()=>pas[Math.floor(rnd()*pas.length)]);if(new Set(s).size<3)continue;let p,q;try{p=rencana(s.map(v=>v[0]),1);q=rencana(s.map(v=>v[1]),2)}catch(_){continue}if(p>0&&q>0&&isFinite(p+q)){a.push(q);c.push(q/p)}}
 a.sort((p,q)=>p-q);c.sort((p,q)=>p-q);const arf=B.arf(2,T),naik=[...x.data].sort((p,q)=>p-q),r24=r1.R/B.arf(1,T),pola=(h,Td)=>{const v=hyCalc(1,Td,h,75,T).H.map(z=>z.P);while(v.length<24)v.push(0);return v.slice(0,24)},cn=m=>c=>Math.min(99,c*m),fcAtas=fc>2.55?11.4:3.8,Qb=Math.max(.05*L.A,2*(L.QB.Q0||0));
 const D=[['amc',{ubah:1,amc:cn1},{ubah:1,amc:cn3}],['urut',{mm:[...naik].reverse()},{mm:naik}],['pola',{jam:pola('psa',24)},{jam:pola('td',6)}],['cn',{ubah:1,cnF:cn(.9)},{ubah:1,cnF:cn(1.1)}],
  ['fc',{ubah:1,fc:fcAtas},{ubah:1,fc:0}],['lam',{ubah:1,K:Object.assign({},K0,{lam:.3})},{ubah:1,K:Object.assign({},K0,{lam:.1})}],['lag',{ubah:1,tMul:1.2},{ubah:1,tMul:.8}],['qb',{Qb:0},{Qb}]];
 if(a.length>50)D.push(['hujan',{R:ciPct(a,.05)*arf},{R:ciPct(a,.95)*arf}],['rasio',{R:ciPct(c,.05)*r24*arf},{R:ciPct(c,.95)*r24*arf}]);
 if(/^(td|m24)$/.test(L.hy)&&!B.tetap)D.push(['durasi',{jam:pola(L.hy,12)},{jam:pola(L.hy,4)}]);
 return{dasar:jalan({}),fcAtas,Qb,n:a.length,rentang:{hujan:[ciPct(a,.05)*arf,ciPct(a,.95)*arf],rasio:[ciPct(c,.05),ciPct(c,.95)]},baris:D.map(([id,p,q])=>({id,a:jalan(p),b:jalan(q)})).sort((p,q)=>Math.abs(q.b.qp-q.a.qp)-Math.abs(p.b.qp-p.a.qp))}}
window.HidroBerurutan={hitung,skenario,kalaRinci,semuaKala,pmf,JAM_TETAP,urutan,keringLagi,kepekaan,bahan,harian,kejadian,fcTanah,hujanEfektif,FC,MIN_TAHUN};
})();
