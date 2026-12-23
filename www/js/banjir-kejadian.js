// ===== Mesin banjir kejadian nyata: hujan jam-jaman satu kejadian → hidrograf (tanpa DOM; tampilan di banjir-kejadian-kartu.js) =====
// Tidak ada rumus baru. Yang berbeda dari tab 5 hanya hujannya: hujan per jam teramati menggantikan hujan rencana × pola.
// - Hujan efektif: SCS-CN kumulatif (kvPe, sama dengan Kalibrasi 7.1), jadi λ, batas AWC, dan kedap air mengikuti kartu Parameter DAS.
// - Hidrograf: HSS dan model sub-DAS tab 5 (sdRun) bila dipakai, selain itu HSS DAS utuh; aliran dasar tab 5 (qbTot).
// - Tanah awal: kering = AMC I, normal = AMC II (bawaan, sama dengan tab 5), basah = AMC III (NEH-4; cn1 dan cn3).
// Hujan dan debit linier terhadap HSS, sehingga dua kelompok hujan dengan sendirinya memberi dua puncak.
(function(){
'use strict';
const JAM=36e5,HARI=864e5,MAKS_HARI=10,AMC={kering:'I',normal:'II',basah:'III!'};
const tgl=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');if(!m)return NaN;const t=Date.UTC(+m[1],+m[2]-1,+m[3]);return new Date(t).toISOString().slice(0,10)===s?t:NaN};
const iso=t=>new Date(t).toISOString().slice(0,10);
// periksa rentang kejadian; hasil = pesan galat atau ''
function periksa(m,s){const a=tgl(m),b=tgl(s);if(!isFinite(a)||!isFinite(b))return 'Isi tanggal mulai dan tanggal selesai.';if(b<a)return 'Tanggal selesai harus sesudah tanggal mulai.';
 if((b-a)/HARI+1>MAKS_HARI)return 'Satu kejadian paling lama 10 hari.';return ''}
const banyakJam=e=>Math.round((tgl(e.s)-tgl(e.m))/JAM)+24;
// waktu UTC awal jam ke-i kejadian; tanggal kejadian memakai waktu setempat (UTC + z)
const utc=(e,i)=>tgl(e.m)+(i-e.z)*JAM;
// laju hujan 30 menit (mm/jam) → tebal hujan per jam (mm) = (laju1 + laju2)·0,5. Satu data hilang: jam itu dianggap hilang.
function perJam(v,n){return Array.from({length:n},(_,i)=>{const a=v[2*i],b=v[2*i+1];return a==null||b==null||!isFinite(a)||!isFinite(b)?null:+((a+b)*.5).toFixed(3)})}
// hujan rata-rata DAS per jam dengan bobot hujan wilayah w(nama); titik yang datanya hilang pada suatu jam dikeluarkan dari bobot jam itu (sama dengan getA)
function wilayah(e,w){const n=banyakJam(e),P=new Array(n).fill(0),nm=Object.keys(e.p);let hilang=0;
 for(let i=0;i<n;i++){let a=0,b=0;for(const k of nm){const v=e.p[k][i],x=k==='*'?1:w(k);if(v==null||!isFinite(v)||!(x>0))continue;a+=v*x;b+=x}if(b>0)P[i]=a/b;else hilang++}
 return{P,hilang}}
// koefisien koreksi bias tab 2 per hari UTC (batas hari GPM harian); k(tUTC, hujan hari itu)
function koreksi(e,P,k){const H=new Map();P.forEach((v,i)=>{const d=Math.floor(utc(e,i)/HARI)*HARI;H.set(d,(H.get(d)||0)+v)});const K=new Map([...H].map(([d,v])=>[d,k(d,v)]));
 return P.map((v,i)=>{const c=K.get(Math.floor(utc(e,i)/HARI)*HARI);return isFinite(c)&&c>=0?v*c:v})}
// puncak yang menonjol ≥ 10% dari kenaikan debit terbesar (terhadap lembah di kedua sisinya)
function puncak(q){const mx=Math.max(...q),mn=Math.min(...q),amb=.1*(mx-mn),o=[];if(!(mx>mn))return o;
 for(let i=0;i<q.length;i++){if(!(q[i]>(q[i-1]??-1)&&q[i]>=(q[i+1]??-1)))continue;let a=q[i],b=q[i],j=i-1,k=i+1;
  while(j>=0&&q[j]<=q[i])a=Math.min(a,q[j--]);while(k<q.length&&q[k]<=q[i])b=Math.min(b,q[k++]);
  if(q[i]-Math.max(a,b)>=amb)o.push({i,q:q[i]})}
 return o}
// L = LAST (hasil tab 5), k = S/N/I/K, P = hujan rata-rata DAS per jam (mm), tanah = kering/normal/basah
function hitung(L,k,P,tanah){if(!L||!L['q'+k]||!P.length)return null;const amc=AMC[tanah]||'II',ingat={},pe1=(P,cn)=>ingat[cn]||(ingat[cn]=kvPe(P,cn));let qd,Pe,pe;
 if(L.sd){const R=sdRun(L.sd.base,sbRows(),0,amc,undefined,[k],null,{P,pe:pe1});if(!R)return null;qd=R.q[k].qd;Pe=R.Pe;pe=P.map((_,i)=>R.sub.reduce((a,o)=>a+o.pe[i]*o.r.A,0)/R.A)}
 else{const cn=amc==='I'?cn1(L.CN):amc==='III!'?cn3(L.CN):L.CN,u={S:L.uhS,N:L.uhN,I:L.uhI,K:L.uhK}[k];pe=pe1(P,cn);Pe=pe.reduce((a,v)=>a+v,0);qd=new Array(P.length+u.length).fill(0);pe.forEach((p,i)=>{if(p>0)for(let j=1;j<u.length;j++)qd[i+j]+=p*u[j]})}
 const q=qbTot(qd,L.QB),qp=Math.max(...q);
 return{q,qd,pe,Pe,qp,tp:q.indexOf(qp),pk:puncak(q),P,hujan:P.reduce((a,v)=>a+v,0),lebat:Math.max(...P),vol:qd.reduce((a,v)=>a+v,0)*3600/1e6}}
// pasangan kejadian yang paling jelas memperlihatkan pengaruh kelebatan: hujan i lebih kecil dari j, tetapi puncaknya lebih besar
function berlawanan(H){let b=null;H.forEach((x,i)=>H.forEach((y,j)=>{if(!(x.hujan<y.hujan&&x.qp>y.qp))return;const dP=(1-x.hujan/y.hujan)*100,dQ=(x.qp/y.qp-1)*100;if(dP<1||dQ<1)return;if(!b||dP+dQ>b.dP+b.dQ)b={i,j,dP,dQ}}));return b}
// n hari hujan terbesar pada rentang a–b (waktu UTC, ujung ikut); hari yang berjarak ≤ 3 hari dianggap satu kejadian dan diwakili hari terbesarnya
function langka(X,a,b,n){const o=[];for(const [t,v] of X.filter(x=>x[0]>=a&&x[0]<=b&&x[1]>0).sort((p,q)=>q[1]-p[1]||p[0]-q[0])){if(o.every(x=>Math.abs(x[0]-t)>3*HARI))o.push([t,v]);if(o.length>=n)break}return o}
// letak hujan v di antara hujan rencana q tiap kala ulang T, tanpa interpolasi: '< 2', '50–100', '> 1000'
function kalaUlang(v,q,T){const X=T.map((t,i)=>[t,q[i]]).filter(x=>isFinite(x[1])).sort((p,r)=>p[0]-r[0]);if(!X.length||!isFinite(v))return '';const i=X.findIndex(x=>v<x[1]);return i===0?'< '+X[0][0]:i<0?'> '+X[X.length-1][0]:X[i-1][0]+'–'+X[i][0]}
window.HidroKejadian={MAKS_HARI,MAKS:4,tgl,iso,periksa,banyakJam,utc,perJam,wilayah,koreksi,puncak,hitung,berlawanan,langka,kalaUlang};
})();
