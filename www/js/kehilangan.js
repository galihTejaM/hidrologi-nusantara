// ===== Pembanding hujan efektif: indeks Phi, Horton, Green-Ampt (tab 5) =====
// Hasil utama tetap SCS-CN. Kartu ini memakai hujan jam-jaman yang sama (LAST.ord) dan model yang sama dengan tab 5 (sdBanjir: sub-DAS atau DAS utuh),
// lalu menghitung hujan efektif dan debit puncak dengan metode kehilangan lain sebagai pembanding.
//  Phi   : Pe = maks(0, P − φ·Δt)
//  Horton: kapasitas f(t) = fc + (f0 − fc)·e^(−k·t), t sejak awal hujan; kehilangan jam ke-j = min(P, ∫ f dt) (Horton, 1940)
//  Green-Ampt: f = K·(1 + ψ·Δθ/F), Δθ = (1 − Se)·θe; dihitung tiap 1 menit, kehilangan = min(hujan, f) (Chow dkk., 1988, §4.3–4.4)
// Parameter tanah Green-Ampt: Rawls, Brakensiek & Miller (1983) dalam Chow dkk. (1988) Tabel 4.3.1 (θe, ψ cm, K cm/jam).
(function(){
'use strict';
const $=id=>document.getElementById(id),fx=(v,d=1)=>isFinite(v)?f(v,d):'-';
const TANAH=[['pasir','Pasir',.417,4.95,11.78],['lpasir','Pasir berlempung',.401,6.13,2.99],['lbp','Lempung berpasir',.412,11.01,1.09],['lempung','Lempung',.434,8.89,.34],
 ['ldebu','Lempung berdebu',.486,16.68,.65],['llp','Lempung liat berpasir',.330,21.85,.15],['ll','Lempung liat',.309,20.88,.10],['lld','Lempung liat berdebu',.432,27.30,.10],
 ['lip','Liat berpasir',.321,23.90,.06],['lid','Liat berdebu',.423,29.22,.05],['liat','Liat',.385,31.63,.03]];
// tanah dan Se Green-Ampt mengikuti kartu Dua pasangan metode (tab 6); lihat ikut-isian.js
const sumber=()=>window.HidroPasangan?HidroPasangan.tanah():{soil:'lempung',se:.3},SOIL=HidroIkut.ikut(()=>sumber().soil),SE=HidroIkut.ikut(()=>sumber().se);
const ST={m:'phi',phi:5,f0:50,fc:10,k:2,get soil(){return SOIL.nilai()},set soil(v){SOIL.isi(v)},get se(){return SE.nilai()},set se(v){SE.isi(v)}};
function peMetode(P,o){const n=P.length;
 if(o.m==='phi')return P.map(p=>Math.max(0,p-o.phi));
 if(o.m==='horton'){const cap=j=>o.fc+(o.f0-o.fc)/o.k*(Math.exp(-o.k*(j-1))-Math.exp(-o.k*j));return P.map((p,i)=>Math.max(0,p-Math.min(p,cap(i+1))))}
 const s=TANAH.find(t=>t[0]===o.soil)||TANAH[3],th=s[2],psi=s[3]*10,K=s[4]*10,dth=(1-Math.min(1,Math.max(0,o.se)))*th;let F=0;
 return P.map(p=>{const i=p/60;let inf=0;for(let m=0;m<60;m++){const cap=F>0?K*(1+psi*dth/F)/60:Infinity,d=Math.min(i,cap);F+=d;inf+=d}const r=p-inf;return r>1e-9?r:0})}
function phiSetara(P,tot){let lo=0,hi=Math.max(...P);for(let i=0;i<60;i++){const m=(lo+hi)/2,s=P.reduce((a,p)=>a+Math.max(0,p-m),0);if(s>tot)lo=m;else hi=m}return(lo+hi)/2}
const num=(v,d)=>{const x=+String(v).replace(',','.');return isFinite(x)?x:d};
function isian(){const fl=(id,lab,v,u,h)=>`<div class="fld"><label for="${id}">${lab}${u?` (${u})`:''}</label><input id="${id}" type="number" step="any" min="0" value="${v}">${h?`<small>${h}</small>`:''}</div>`;
 if(ST.m==='phi')return fl('khphi','Indeks φ',ST.phi,'mm/jam','kehilangan tetap tiap jam');
 if(ST.m==='horton')return fl('khf0','f0 kapasitas awal',ST.f0,'mm/jam','')+fl('khfc','fc kapasitas akhir',ST.fc,'mm/jam','')+fl('khk','k peluruhan',ST.k,'1/jam','');
 const s=TANAH.find(t=>t[0]===ST.soil)||TANAH[3];
 const nm=k=>(TANAH.find(t=>t[0]===k)||TANAH[3])[1],no=[11,'Dua pasangan metode','6.3'],A=sumber();
 return HidroIkut.fld('khsoil','Jenis tanah',nm(ST.soil),ST.soil,no,`K ${fx(s[4]*10,1)} mm/jam · ψ ${fx(s[3]*10,0)} mm · θe ${fx(s[2],3)}`)+HidroIkut.fld('khse','Kejenuhan awal Se',fx(ST.se,2),ST.se,no,'0 = kering, 1 = jenuh')
  +HidroIkut.kabar([...(SOIL.beda()?[['Jenis tanah',nm(ST.soil),nm(A.soil)]]:[]),...(SE.beda()?[['Kejenuhan awal Se',fx(ST.se,2),fx(A.se,2)]]:[])],'kh')}
function kartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS||!L.ord)return '';
 const D=L.sd,P=L.ord,peS=D?P.map((_,i)=>D.sub.reduce((a,x)=>a+x.pe[i]*x.r.A,0)/D.A):L.pe||[],peM=peMetode(P,ST),sP=P.reduce((a,b)=>a+b,0),sS=peS.reduce((a,b)=>a+b,0),sM=peM.reduce((a,b)=>a+b,0),QM=sdBanjir(L,L.P24,undefined,['S','N','I','K'],{pe:()=>peM}).q;
 const U=[['SCS','S',L.mS],['Snyder','N',L.mN],['ITB-'+L.itV,'I',L.mI],['Nakayasu','K',L.mK]],nmM={phi:'Indeks φ',horton:'Horton',ga:'Green-Ampt'}[ST.m];
 const ph=phiSetara(P,sS),beda=sS>0?(sM-sS)/sS*100:NaN;
 return `<div class="card" id="khbox"><h2>Metode hujan efektif</h2><div class="sub kk">Bandingkan SCS-CN dengan indeks φ, Horton, dan Green-Ampt.</div>
 <div class="dg"><div class="fld"><label for="khm">Metode kehilangan</label><select id="khm"><option value="phi"${ST.m==='phi'?' selected':''}>Indeks φ (phi)</option><option value="horton"${ST.m==='horton'?' selected':''}>Horton</option><option value="ga"${ST.m==='ga'?' selected':''}>Green-Ampt</option></select></div>${isian()}</div>
 <div class="k"><div><b>${fx(sP)} mm</b><span>hujan total</span></div><div><b>${fx(sS)} mm</b><span>hujan efektif SCS-CN (CN ${D&&D.cnMin!==D.cnMax?fx(D.cnMin,1)+'–'+fx(D.cnMax,1):fx(L.CNe,1)})</span></div><div class="kmx"><b>${fx(sM)} mm</b><span>hujan efektif ${nmM}${isFinite(beda)?` (${beda>=0?'+':''}${fx(beda)}%)`:''}</span></div></div>
 ${chart({t:'Hujan dan hujan efektif',mode:'band',xl:'Jam ke-',yl:'Hujan (mm)',x:P.map((_,i)=>i+1),xp:'Jam ke-',u:' mm',s:[{type:'bar',c:'c1',n:'Hujan',y:P},{type:'line',c:'c2',n:'Efektif SCS-CN',y:peS.length===P.length?peS:P.map(()=>0)},{type:'line',c:'c3',n:'Efektif '+nmM,y:peM,dash:'6 4'}]})}
 <div class="sc mt"><table><tr><th style="text-align:left">Debit puncak (m³/s)</th>${U.map(u=>`<th>${u[0]}</th>`).join('')}</tr>
 <tr><td style="text-align:left">SCS-CN (hasil utama)</td>${U.map(u=>`<td>${fx(u[2])}</td>`).join('')}</tr>
 <tr><td style="text-align:left"><b>${nmM}</b></td>${U.map(u=>`<td><b>${fx(Math.max(...QM[u[1]]))}</b></td>`).join('')}</tr></table></div>
 <div class="sm">Indeks φ yang memberi hujan efektif sama dengan SCS-CN: <b>${fx(ph,2)} mm/jam</b>.</div>
 ${rinci('<b>Cara:</b> hujan jam-jaman dan HSS sama dengan hasil utama; hanya cara menghitung kehilangan air yang berbeda.',ST.m==='ga'?'<b>Rujukan:</b> parameter tanah dari Rawls dkk. (1983).':'',ST.m==='ga'?'<b>Catatan:</b> untuk desain, parameter tanah sebaiknya diukur di lapangan (uji infiltrasi).':ST.m==='horton'?'<b>Catatan:</b> f0, fc, dan k sebaiknya dari uji infiltrasi cincin ganda di lokasi.':'<b>Catatan:</b> φ biasanya dikalibrasi dari banjir yang tercatat.')}</div>`}
// Kartu pembanding diletakkan di tab 6 Analisis lanjutan (sesudah Uji sensitivitas dan HSS Gama I).
function re(){const o=$('out');if(!$('p11')&&!o)return;let el=$('khbox');const h=kartu();if(!h){if(el)el.remove();return}if(el){const b=lipBuka(el);el.outerHTML=h;b();return}const t=$('p11');if(t)t.insertAdjacentHTML('beforeend',h);else o.insertAdjacentHTML('afterend',h)}
let t=0;const nanti=()=>{clearTimeout(t);t=setTimeout(()=>{try{re()}catch(e){console.warn('kehilangan',e)}},180)};
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#khbox'))e.stopPropagation()},true);
document.addEventListener('change',e=>{const id=e.target.id;if(!/^kh/.test(id))return;const v=e.target.value;
 if(id==='khm')ST.m=['phi','horton','ga'].includes(v)?v:'phi';else if(id==='khsoil')ST.soil=v;else if(id==='khphi')ST.phi=Math.max(0,num(v,ST.phi));else if(id==='khf0')ST.f0=Math.max(0,num(v,ST.f0));
 else if(id==='khfc')ST.fc=Math.max(0,num(v,ST.fc));else if(id==='khk')ST.k=Math.max(1e-6,num(v,ST.k));else if(id==='khse')ST.se=Math.min(1,Math.max(0,num(v,ST.se)));re()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-samakan="kh"]')){SOIL.sendiri=SE.sendiri=null;re()}});
const selaras=()=>[['khsoil','soil'],['khse','se']].forEach(([i,k])=>{const e=$(i);if(e)e.value=ST[k]});
const asli=window.calc;if(typeof asli==='function')window.calc=function(){const r=asli.apply(this,arguments);selaras();nanti();return r};
window.HidroKehilangan={gambar:()=>{selaras();nanti()},peMetode,phiSetara,TANAH,ST};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',nanti);else nanti();
})();
