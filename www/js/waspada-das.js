// ===== Kewajaran parameter sub-DAS menurut kondisi DAS itu sendiri (tanpa DOM; tampilan di waspada-kartu.js) =====
// Hanya menilai dan memberi rentang; tidak mengubah isian. Batas bertanda "aplikasi" bukan patokan baku.
(function(akar){'use strict';
const BEDA=.25,PANJANG=6;// batas aplikasi: beda 25% dari hasil ukur peta; L > 6·√A biasanya salah satuan
// Kedalaman normal dan kecepatan rambat c = dQ/dA (Cunge, 1969) pada penampang persegi selebar B, rumus Manning
function rambat(Q,B,S,n){const A=y=>B*y,q=y=>A(y)*Math.pow(A(y)/(B+2*y),2/3)*Math.sqrt(S)/n;let lo=0,hi=1;while(q(hi)<Q&&hi<1e3)hi*=2;for(let i=0;i<70;i++){const m=(lo+hi)/2;if(q(m)<Q)lo=m;else hi=m}const y=(lo+hi)/2,d=y*1e-4;return{y,R:A(y)/(B+2*y),c:(q(y+d)-q(y-d))/(B*2*d)}}
// Rentang v untuk sungai dengan kemiringan S (m/m) dan debit 2 tahun Q2 (m³/s, dianggap debit penuh tebing).
// Lebar 7,2·√Q2 (Andreadis dkk., 2013). Kekasaran: S 0,002–0,09 n = 0,32·S^0,38·R^−0,16 (Jarrett, 1984; R 0,15–2,1 m) ±25%;
// S < 0,002 sungai alam n 0,030–0,050 (Chow, 1959). Debit acuan ½·Q2 (terendah) sampai Q2 (tertinggi).
function rentangV(S,Q2){if(!(S>0))return{kurang:'S'};if(!(Q2>0))return{kurang:'Q2'};if(S>.09)return{kurang:'curam',S};const B=7.2*Math.sqrt(Q2),landai=S<.002;
 const c=(Q,k,nl)=>{if(landai)return rambat(Q,B,S,nl).c;let n=.05,r;for(let i=0;i<40;i++){r=rambat(Q,B,S,n);n=k*.32*Math.pow(S,.38)*Math.pow(Math.min(2.1,Math.max(.15,r.R)),-.16)}return rambat(Q,B,S,n).c};
 return{lo:c(Q2/2,1.25,.05),hi:c(Q2,.75,.03),S,Q2,B,landai}}
const nilaiV=(v,r)=>r.kurang||!(v>0)?'':v<r.lo?'rendah':v>r.hi?'tinggi':'wajar';
// rows = baris sub-DAS (SB.rows), ukur = nilai awal hasil ukur peta tiap baris, Ld = panjang sungai utama (km), o = {ukurSah, cnPeta(nm), kecil(r) = sub-DAS sangat kecil, sudah punya peringatan sendiri}
function baris(rows,ukur,Ld,o){const W=[],add=(j,r,i,k,x)=>W.push(Object.assign({j,i,nm:r.nm,k,v:r[k]},x));o=o||{};
 rows.forEach((r,i)=>{if(!r.on||!(r.A>0))return;const u=ukur&&ukur[i]&&ukur[i].nm===r.nm?ukur[i]:null,ed=r.ed||{},sah=o.ukurSah!==false&&u;
  // semua titik sub-DAS berjarak ≤ L dari titik keluarnya, jadi luasnya ≤ π·L²: L tidak mungkin kurang dari √(A/π)
  if(!(r.L>=Math.sqrt(r.A/Math.PI)*(1-1e-9)))add('Lpendek',r,i,'L',{b:Math.sqrt(r.A/Math.PI)});else if(r.L>PANJANG*Math.sqrt(r.A))add('Lpanjang',r,i,'L',{b:PANJANG*Math.sqrt(r.A)});
  if(r.Lc>r.L)add('Lc',r,i,'Lc',{b:r.L});if(!(r.Lc>0))add('nol',r,i,'Lc');if(!(r.S>0))add('nol',r,i,'S');else if(r.S>=1)add('Ssatuan',r,i,'S',{b:r.S/100});if(Ld>0&&r.Lr>Ld*1.001)add('Lr',r,i,'Lr',{b:Ld});
  // nilai yang diketik dibandingkan dengan hasil ukur peta sub-DAS itu
  if(sah)for(const k of ['L','Lc','S']){const m=u[k],ok=k==='S'?u.sS!=='DAS':u.sL!=='skala';if(ok&&ed[k]&&m>0&&r[k]>0&&Math.abs(r[k]/m-1)>BEDA)add('beda',r,i,k,{u:m})}
  // belum terukur: masih diturunkan dari nilai DAS utuh
  if(!(o.kecil&&o.kecil(r))){if(r.sL==='skala'&&!ed.L)add('taksir',r,i,'L');if(r.sS==='DAS'&&!ed.S)add('taksir',r,i,'S')}
  if(r.CN<30||r.CN>100)add('CN',r,i,'CN');else if(o.cnPeta&&r.cnEd){const m=o.cnPeta(r.nm);if(m>0&&Math.abs(r.CN/m-1)>.1)add('CNbeda',r,i,'CN',{u:m})}});return W}
const API={rentangV,nilaiV,baris,rambat,BEDA,PANJANG};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroWaspada=API;
})(typeof self!=='undefined'?self:this);
