// ===== Paket P2: dua pasangan metode (Modul 2 Balai Teknik Bendungan 2022, bab 3–4) =====
// Pasangan 1 = SCS-CN + HSS SCS (hasil utama aplikasi). Pasangan 2 = Green-Ampt + HSS Snyder.
// Green-Ampt: f = K·(1 + ψ·Δθ/F), Δθ = (1 − Se)·θe, dihitung tiap 1 menit (Chow dkk., 1988, §4.3–4.4),
//  bagian kedap air tanpa kehilangan (sama seperti HEC-HMS). Parameter tanah Rawls dkk. (1983) = tabel 3.4 Modul 2.
// Snyder: lag tp = 0,6·tc (Modul 2 §4.3–4.4, sama dengan lag SCS), Cp bawaan 0,6, atau tp HSS Snyder dari isian 5.1 (snyTp).
//  HSS dibentuk setara HEC-HMS (snyHms, Clark), jadi angka dapat diketik langsung ke HEC-HMS.
// Hujan jam-jaman tiap kala ulang sama persis dengan pasangan 1 (hyCalc), sehingga selisih hanya dari metode.
(function(){
'use strict';
const $=id=>document.getElementById(id),fx=(v,d=1)=>isFinite(v)?f(v,d):'-';
// porositas total η (Rawls dkk., 1983; Chow dkk. 1988 tabel 4.3.1), urutan sama dengan TANAH di kehilangan.js
const ETA={pasir:.437,lpasir:.437,lbp:.453,lempung:.463,ldebu:.501,llp:.398,ll:.464,lld:.471,lip:.430,lid:.479,liat:.475};
// saran tanah dari HSG dominan (NRCS NEH-630 bab 7: A pasir/pasir berlempung, B lempung/lempung berdebu, C lempung liat berpasir, D liat)
const HSGT={A:'lpasir',B:'lempung',C:'llp',D:'ll'};
const num=(v,d)=>{const x=+String(v).replace(',','.');return isFinite(x)?x:d};
const batas=(v,a,b)=>Math.min(b,Math.max(a,v));
// kedap air mengikuti kartu Parameter DAS (#iImp) dan Cp mengikuti HSS Snyder 5.1 (#iCp); lihat ikut-isian.js
const IMP=HidroIkut.ikut(()=>typeof lossK==='function'?lossK().imp:0),CP=HidroIkut.ikut(()=>{const e=$('iCp'),v=e?num(e.value,0):0;return v>0?batas(v,.05,2):.6});
const ST={soil:'',se:.3,sep:1,lag:'tc',auto:true,get imp(){return IMP.nilai()},set imp(v){IMP.isi(v)},get cp(){return CP.nilai()},set cp(v){CP.isi(v)}};
function hsgDom(){try{const C=typeof CNC!=='undefined'?CNC:null;if(!C||!C.cmb||!C.cmb.length)return null;const s={};C.cmb.forEach(o=>{const h=String(o.hsg||'').trim().toUpperCase().charAt(0);if(HSGT[h])s[h]=(s[h]||0)+(+o.area||0)});const k=Object.keys(s).sort((a,b)=>s[b]-s[a])[0];return k||null}catch(_){return null}}
function tanah(){const K=window.HidroKehilangan;if(!K)return null;const h=hsgDom();if(ST.auto||!ST.soil)ST.soil=h?HSGT[h]:'lempung';return K.TANAH.find(t=>t[0]===ST.soil)||K.TANAH[3]}
function gaPe(P,se){const K=window.HidroKehilangan,imp=Math.min(100,Math.max(0,ST.imp))/100,pe=K.peMetode(P,{m:'ga',soil:ST.soil,se});return P.map((p,i)=>imp*p+(1-imp)*pe[i])}
const puncak=q=>{let m=0,t=0;q.forEach((v,j)=>{if(v>m){m=v;t=j}});return{q,m,t}};
// lag dan Cp Snyder: p = parameter DAS atau sub-DAS (uhPar/sbPar), tc = waktu konsentrasinya
const lagSny=(p,tc)=>ST.lag==='tc'?0.6*tc:snyTp(p,tc),cpSny=L=>ST.lag==='tc'?ST.cp:L.Cp;
function hitung(L){const s=tanah();if(!s||typeof snyHms!=='function'||typeof hyCalc!=='function')return null;
 const tp=ST.lag==='tc'?0.6*L.tc:L.tp,cp=cpSny(L),U=snyHms(L.A,tp,cp),tpR=tp+0.25*(1-tp/5.5),QpU=0.278*cp*L.A/tpR;
 const PP=pmpArea()*arfK(1),list=R.T.map((t,i)=>({t,p:pq(L.met,i)*arfK(0,t),cn:L.CN})).filter(o=>isFinite(o.p));if(isFinite(PP))list.push({t:'PMF',p:PP,cn:L.CNp||L.CN});
 // kedua pasangan memakai model tab 5: sub-DAS dengan penelusuran sungai bila DAS dibagi, selain itu DAS utuh
 const uh=(p,V)=>({N:snyHms(p.A,lagSny(p,V.tc),cp).u});
 const amc3=(L.CNp||L.CN)!==L.CN,rows=list.map(o=>{const Z=hyCalc(o.p,L.Td,L.hy,o.cn,o.t),P=Z.H.map(h=>h.P),se=o.t==='PMF'&&amc3?ST.sep:ST.se,pe2=gaPe(P,se),D=sdBanjir(L,o.p,o.t,['S']),a=puncak(D.q.S),b=puncak(sdBanjir(L,o.p,o.t,['N'],{pe:()=>pe2,uh}).q.N),sP=P.reduce((x,y)=>x+y,0);
  return{T:o.t,P:sP,Pe1:D.Pe,Pe2:pe2.reduce((x,y)=>x+y,0),Q1:a.m,t1:a.t,Q2:b.m,t2:b.t,q1:a.q,q2:b.q,P0:P,se}});
 const sub=L.sd?L.sd.sub.map(x=>({nm:x.r.nm,A:x.r.A,tp:lagSny(x.p,x.U.tc)})):null;
 return{s,tp,cp,U,tpR,QpU,rows,amc3,sub}}
function isianHms(H){const s=H.s,eta=ETA[s[0]]||.45,dth=(1-ST.se)*s[2],r=(nm,v,u)=>`<tr><td>${nm}</td><td><b>${v}</b>${u==='–'?'':' '+u}</td></tr>`;
 return `<details class="mt"><summary style="cursor:pointer;font-weight:700">Isian HEC-HMS pasangan 2</summary><div class="sc"><table><tr><th>Isian HEC-HMS</th><th>Nilai</th></tr>
 ${r('Initial Content',fx(Math.max(0,eta-dth),3),'–')}${r('Saturated Content',fx(eta,3),'–')}${r('Suction',fx(s[3]*10,1),'mm')}${r('Conductivity',fx(s[4]*10,2),'mm/jam')}${r('Impervious',fx(ST.imp,1),'%')}${r('Standard Lag',H.sub?fx(Math.min(...H.sub.map(x=>x.tp)),2)+'–'+fx(Math.max(...H.sub.map(x=>x.tp)),2):fx(H.tp,2),'jam')}${r('Peaking Coefficient',fx(H.cp,2),'–')}</table></div>
 ${H.sub?`<div class="sc mt"><table><tr><th style="text-align:left">Sub-DAS</th><th>A (km²)</th><th>Standard Lag (jam)</th></tr>${H.sub.map(x=>`<tr><td style="text-align:left">${esc(x.nm)}</td><td>${fx(x.A,2)}</td><td>${fx(x.tp,2)}</td></tr>`).join('')}</table></div>`:''}
 <div class="sm">Loss: Green and Ampt; Transform: Snyder (Standard). Saturated Content = porositas total η; Initial Content = η − Δθ, dengan Δθ = (1 − Se)·θe.</div></details>`}
function kartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS||!window.HidroKehilangan)return '';const H=hitung(L);if(!H)return '';
 const K=window.HidroKehilangan,s=H.s,h=hsgDom(),cur=H.rows.find(r=>String(r.T)===String(L.Tk))||H.rows[0],QT=H.rows.filter(r=>r.T!=='PMF');
 const fl=(id,lab,v,u,hint,st)=>`<div class="fld"><label for="${id}">${lab}${u?` (${u})`:''}</label><input id="${id}" type="number" step="${st||'any'}" min="0" value="${v}">${hint?`<small>${hint}</small>`:''}</div>`;
 const bd=(a,b)=>a>0?(b-a)/a*100:NaN,sd=v=>isFinite(v)?`${v>=0?'+':''}${fx(v,0)}%`:'-',d=bd(cur.Q1,cur.Q2),Tn=r=>r.T==='PMF'?'PMF':f(r.T,r.T%1?2:0)+' tahun';
 const cmax=r=>Math.max(r.Q1,r.Q2);
 return `<div class="card" id="pmbox"><h2>Dua pasangan metode (Modul 2 BTB 2022)</h2>
 <div class="sub">Modul 2 menghitung banjir dengan dua pasangan lalu membandingkannya: <b>1</b> SCS-CN + HSS SCS (hasil utama di atas) dan <b>2</b> Green-Ampt + HSS Snyder. Hujan jam-jamannya sama.</div>
 <div class="k"><div${cur.Q1>=cur.Q2?' class="kmx"':''}><b>${fx(cur.Q1)} m³/s</b><span>Qp pasangan 1, jam ke-${cur.t1}</span></div><div${cur.Q2>cur.Q1?' class="kmx"':''}><b>${fx(cur.Q2)} m³/s</b><span>Qp pasangan 2, jam ke-${cur.t2} (${sd(d)})</span></div><div><b>${fx(cur.Pe1)} / ${fx(cur.Pe2)} mm</b><span>hujan efektif 1 / 2 (${Tn(cur)})</span></div></div>
 <div class="dg"><div class="fld"><label for="pmsoil">Jenis tanah (Green-Ampt)</label><select id="pmsoil"><option value="auto"${ST.auto?' selected':''}>Otomatis${h?' dari HSG '+h:''}</option>${K.TANAH.map(t=>`<option value="${t[0]}"${!ST.auto&&t[0]===ST.soil?' selected':''}>${t[1]}</option>`).join('')}</select><small><b>${esc((K.TANAH.find(t=>t[0]===ST.soil)||s)[1])}</b><br>K ${fx(s[4]*10,2)} mm/jam · ψ ${fx(s[3]*10,0)} mm · θe ${fx(s[2],3)}</small></div>
 ${fl('pmse','Kejenuhan awal Se',ST.se,'0–1','0 = kering, 1 = jenuh')}${H.amc3?fl('pmsep','Se untuk PMF',ST.sep,'0–1','PMF memakai CN AMC III (basah)'):''}${HidroIkut.fld('pmimp','Kedap air',fx(ST.imp,1)+' %',ST.imp,[6,'Parameter DAS','3.3'])}
 <div class="fld"><label for="pmlag">Lag Snyder tp</label><select id="pmlag"><option value="tc"${ST.lag==='tc'?' selected':''}>0,6·tc (Modul 2)</option><option value="ct"${ST.lag==='ct'?' selected':''}>Ikut HSS Snyder di 5.2</option></select><small>tp ${fx(H.tp,2)} jam${ST.lag==='tc'?` = 0,6 × ${fx(L.tc,2)}`:''}</small></div>
 ${ST.lag==='tc'?HidroIkut.fld('pmcp','Cp Snyder',fx(ST.cp,2),ST.cp,[2,'Parameter hidrograf','5.2'],'Modul 2: 0,4–0,9, bawaan 0,6'):''}</div>
 ${HidroIkut.kabar([...(IMP.beda()?[['Kedap air',fx(ST.imp,1)+' %',fx(lossK().imp,1)+' %']]:[]),...(ST.lag==='tc'&&CP.beda()?[['Cp Snyder',fx(ST.cp,2),fx(num($('iCp').value,NaN),2)]]:[])],'pm')}
 ${chart({t:'Hidrograf dua pasangan metode',mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:[...Array(Math.max(cur.q1.length,cur.q2.length)).keys()],xp:'Jam ke-',u:' m³/s',s:[{type:'line',c:'c1',n:`1 SCS-CN + SCS · Qp ${fx(cur.Q1)} m³/s`,y:cur.q1,smooth:1,area:1,pk:1},{type:'line',c:'c2',n:`2 Green-Ampt + Snyder · Qp ${fx(cur.Q2)} m³/s`,y:cur.q2,smooth:1,pk:1}],cap:`${Tn(cur)}, hujan ${fx(cur.P)} mm selama ${cur.P0.length} jam.`})}
 <div class="sc mt"><table><tr><th>Kala ulang</th><th>Hujan (mm)</th><th>Pe 1 SCS-CN (mm)</th><th>Pe 2 Green-Ampt (mm)</th><th>Qp 1 (m³/s)</th><th>Qp 2 (m³/s)</th><th>Selisih 2 thd 1</th></tr>
 ${H.rows.map(r=>{const m=cmax(r),c=v=>`<td${v===m&&m>0?' class="qmx"':''}>${fx(v)}</td>`;return `<tr${r.T==='PMF'?' style="font-weight:700"':''}${String(r.T)===String(L.Tk)?' class="on"':''}><td>${Tn(r)}</td><td>${fx(r.P)}</td><td>${fx(r.Pe1)}</td><td>${fx(r.Pe2)}</td>${c(r.Q1)}${c(r.Q2)}<td>${sd(bd(r.Q1,r.Q2))}</td></tr>`}).join('')}</table></div>
 <div class="sm"><span class="qmx" style="padding:0 6px;border-radius:4px">Hijau</span> = Qp lebih besar. ${H.sub?'<span>Kedua pasangan dihitung per sub-DAS.</span> ':''}HSS Snyder ${H.sub?'DAS utuh ':''}setara HEC-HMS: tp ${fx(H.tp,2)} jam, tpR ${fx(H.tpR,2)} jam, Cp ${fx(H.cp,2)}, Qp HSS ${fx(H.QpU,2)} m³/s/mm.</div>
 <div class="nt mt">${QT.length&&QT.every(r=>r.Q2<r.Q1)?'Pasangan 2 lebih kecil di semua kala ulang. ':QT.length&&QT.every(r=>r.Q2>r.Q1)?'Pasangan 2 lebih besar di semua kala ulang. ':''}Bila ada data debit atau TMA, pilih pasangan yang lebih cocok di tab 7 (Kalibrasi). Tanpa data teramati, Modul 2 menyarankan parameter tanah diukur di lapangan (uji infiltrasi).</div>
 ${isianHms(H)}
 <div class="sm mt"><details class="nrc"><summary>Rujukan</summary><div>Balai Teknik Bendungan (2022), <i>Modul 2 Analisis Debit Banjir</i>, Ditjen SDA, bab 3.3 (Green-Ampt, tabel 3.4) dan 4.3–4.4 (Snyder); Rawls, W.J., Brakensiek, D.L. &amp; Miller, N. (1983), <i>J. Hydraulic Eng.</i> 109(1); Chow, V.T., Maidment, D.R. &amp; Mays, L.W. (1988), <i>Applied Hydrology</i>, §4.3–4.4; USACE (2000), <i>HEC-HMS Technical Reference Manual</i>.</div></details></div></div>`}
function re(){const o=$('out');if(!o)return;let el=$('pmbox');const h=kartu();if(!h){if(el)el.remove();return}if(el){el.outerHTML=h;return}const p=$('p11');if(p){p.insertAdjacentHTML('beforeend',h);try{flowFix(11)}catch(_){}}}
let t=0;const nanti=()=>{clearTimeout(t);t=setTimeout(()=>{try{re()}catch(e){console.warn('pasangan',e)}},200)};
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#pmbox'))e.stopPropagation()},true);
document.addEventListener('change',e=>{const id=e.target.id;if(!/^pm(soil|se|sep|imp|lag|cp)$/.test(id))return;e.stopPropagation();const v=e.target.value;
 if(id==='pmsoil'){ST.auto=v==='auto';if(!ST.auto)ST.soil=v}else if(id==='pmse')ST.se=Math.min(1,Math.max(0,num(v,ST.se)));else if(id==='pmsep')ST.sep=Math.min(1,Math.max(0,num(v,ST.sep)));
 else if(id==='pmimp')ST.imp=batas(num(v,ST.imp),0,100);else if(id==='pmlag')ST.lag=v==='ct'?'ct':'tc';else if(id==='pmcp')ST.cp=batas(num(v,ST.cp),.05,2);re();if(window.HidroKehilangan&&HidroKehilangan.gambar)HidroKehilangan.gambar()},true);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-samakan="pm"]')){IMP.sendiri=CP.sendiri=null;re()}});
// isian tersembunyi langsung ikut, sebelum kartu digambar ulang, agar simpanan selalu sama dengan yang dihitung
const selaras=()=>[['pmimp','imp'],['pmcp','cp']].forEach(([i,k])=>{const e=$(i);if(e)e.value=ST[k]});
const asli=window.calc;if(typeof asli==='function')window.calc=function(){const r=asli.apply(this,arguments);selaras();nanti();return r};
window.HidroPasangan={tanah:()=>{const s=tanah();return{soil:s?s[0]:'lempung',se:ST.se}},hitung:()=>typeof LAST!=='undefined'&&LAST?hitung(LAST):null,gaPe,ST,ETA,HSGT};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',nanti);else nanti();
})();
