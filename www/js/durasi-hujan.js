
// ===== Durasi hujan rencana: satu kartu untuk saran durasi dan durasi kritis =====
// Dulu ada dua kartu (Saran durasi di sini dan Durasi kritis di sajian.js) dengan aturan berbeda sehingga sarannya bisa bertentangan.
// Kini satu aturan: durasi 1–24 jam dicoba dengan pola hujan, HSS, CN, dan kala ulang yang sama; dari durasi yang tidak kurang
// dari tc, durasi dengan debit puncak terbesar (selubung 4 HSS) menjadi durasi kritis = durasi disarankan.
const TDFIX=['tani','scs1','scs1a','scs2','scs3','psa48','psa72'];
function qPuncak(pe,u,Qb){const n=pe.length+u.length,q=new Array(n).fill(0);pe.forEach((v,i)=>{for(let j=1;j<u.length&&i+j<n;j++)q[i+j]+=v*u[j]});return Math.max(...qbTot(q,Object.assign({},((typeof LAST!=="undefined"&&LAST)||{}).QB||qbPar(),{Q0:Qb||0})))}
function durKritis(L,hy){if(!L||!L.uhS||typeof hyCalc!=='function')return null;const H=simpanL(L,'d',hy,()=>durHitung(L,hy));return{...H,out:H.out.map(r=>({...r}))}}// tdData menambah keterangan pada barisnya
function durHitung(L,hy){const U=[['S','SCS',L.uhS],['N','Snyder',L.uhN],['I','ITB-'+L.itV,L.uhI],['K','Nakayasu',L.uhK]],out=[];
 for(let D=1;D<=24;D++){const Z=hyCalc(L.P24,D,hy,L.CNe,L.isPMF?'PMF':L.Tk),pe=Z.H.map(h=>h.Pe),r={D,P:Z.H.reduce((a,h)=>a+h.P,0),Pe:Z.Pe,mx:Math.max(...Z.H.map(h=>h.P))};
  // wajib sub-DAS: debit puncak tiap durasi dari model sub-DAS yang sama dengan hidrograf utama
  const SD=L.sd&&typeof sdRun==='function'?sdRun(Object.assign({},L.sd.base,{Td:D,hy}),sbRows(),L.P24,L.isPMF?'III':'II',L.isPMF?'PMF':L.Tk,U.map(x=>x[0])):null;
  if(SD){r.Pe=SD.Pe;U.forEach(([k])=>{r[k]=Math.max(...qbTot(SD.q[k].qd,L.QB))})}else
  U.forEach(([k,,u])=>{r[k]=u?qPuncak(pe,u,L.Qb):NaN});r.env=Math.max(...U.map(([k])=>r[k]).filter(isFinite));out.push(r)}
 const kr={};U.forEach(([k,nm])=>{let b=out[0];out.forEach(r=>{if(r[k]>b[k])b=r});kr[k]={nm,D:b.D,Q:b[k]}});return{U,out,kr}}
function tdData(){const L=LAST;if(!L||!L.uhS)return null;
 const fixed=TDFIX.includes(L.hy),hy=fixed?'td':L.hy,tc=L.tc,emp=typeof HR!=='undefined'&&HR.curve&&HR.Dmed>0?Math.max(1,Math.min(24,Math.round(HR.Dmed))):null;
 const H=durKritis(L,hy);if(!H)return null;const Dmin=Math.max(1,Math.ceil(tc-1e-9));let rec,naik=false;
 if(Dmin>24)rec=24;else{let b=null;H.out.forEach(r=>{if(r.D>=Dmin&&(!b||r.env>b.env+1e-9))b=r});rec=b.D;naik=rec===24&&H.out[23].env>H.out[22].env+1e-9}
 H.out.forEach(r=>{r.ok=r.D>=tc-1e-9;r.st=!r.ok?'Terlalu pendek (< tc)':r.D===rec?'Durasi kritis, disarankan':'Memenuhi, debit lebih kecil'});
 const pn=hy==='td'?'Mononobe + ABM, R24 dalam Td':hy==='m24'?'Mononobe + ABM, IDF 24 jam':(typeof tpPat==='function'&&tpPat(hy,6)?tpPat(hy,6).nm:hy);
 const why=Dmin>24?'waktu konsentrasi lebih dari 24 jam, sehingga dipakai durasi terpanjang':'durasi kritis: dari durasi yang tidak kurang dari waktu konsentrasi, durasi ini memberi debit puncak terbesar';
 const cara=hy==='td'?'Seluruh hujan rencana turun dalam D jam, jadi makin pendek durasinya makin deras hujannya dan biasanya makin besar debit puncaknya.':hy==='m24'?'Total hujan D jam = R24 × (D/24)^(1/3). Durasi pendek: hujan deras tetapi totalnya kecil. Durasi panjang: total besar tetapi lebih landai.':'Total hujan rencana yang sama dibagi ke D jam menurut pola yang dipilih.';
 // baris ringkas untuk laporan (durasi umum + durasi dipakai + durasi kritis)
 const rows=[...new Set([4,6,8,12,24,rec,L.Td,...(emp?[emp]:[])])].filter(d=>d>=1&&d<=24).sort((a,b)=>a-b).map(d=>{const r=H.out[d-1];return{Td:d,mx:r.mx,q:['S','N','I','K'].map(k=>r[k]),ok:r.ok,st:r.st}});
 return{L,H,tc,emp,rec,naik,fixed,hy,pn,why,cara,rows,cur:L.Td,P:L.P24,it:'ITB-'+L.itV}}
function tdLuas(L,tc){const A=+L.A;if(!(A>0))return '';const g=(v,d=1)=>f(v,d),Tb=+L.TbS;let k,s;
 if(A>100){k='DAS besar';s='durasi hujan setidaknya 24 jam'+(isFinite(Tb)&&Tb<12?'; karena waktu dasar HSS SCS '+g(Tb)+' jam (< 12 jam), disarankan 12 jam':'')+'. Untuk banjir dengan beberapa puncak dapat dipakai pola PSA-007 48 atau 72 jam'}
 else if(A>10){k='DAS menengah';s='durasi hujan paling lama 24 jam'}else{k='DAS kecil';s='durasi hujan kurang dari 24 jam'}
 if(A<=100&&tc>=2&&tc<=3)s+='; tc '+g(tc,2)+' jam (2–3 jam) sehingga disarankan 6 jam';
 return `<div class="sm mt">Menurut luas (Modul 1 BTB 2022 tabel 8.1): ${g(A)} km² termasuk ${k}, ${s}. Saran ini pelengkap; durasi kritis di atas tetap diutamakan.</div>`}
function tdCard(){const D=tdData();if(!D)return '';const g=(v,d=0)=>isFinite(v)?f(v,d):'-',{L,H,tc,emp,rec,naik,fixed,hy,pn,cara,cur,P,it}=D,fx=fixed?(L.hy==='tani'?8:/^psa(48|72)$/.test(L.hy)?+L.hy.slice(3):24):null,ks=['S','N','I','K'],cl={S:'c1',N:'c2',I:'c3',K:'c4'};
 const same=!fixed&&cur===rec,Tl=L.isPMF?'PMF':'kala ulang '+f(L.Tk,L.Tk%1?2:0)+' tahun';
 const dec=fixed?`<div class="${fx>=tc?'ok':'w'}">Pola ${L.hy==='tani'?'Tanimoto':/^psa/.test(L.hy)?'PSA-007 '+fx+' jam':'SCS 24 jam'} memakai durasi tetap ${fx} jam, sehingga isian durasi tidak berpengaruh. Durasi ${fx} jam ${fx>=tc?'sudah':'belum'} memenuhi syarat tidak kurang dari tc (${g(tc,2)} jam). Grafik dan tabel di bawah memakai Mononobe + ABM sebagai pembanding.</div>`
  :same?`<div class="ok"><b>Durasi yang dipakai sekarang (${cur} jam) sudah durasi kritis.</b></div>`
  :`<div class="w"><b>Durasi yang dipakai sekarang ${cur} jam${cur<tc?', lebih pendek dari tc':''}.</b> Disarankan ${rec} jam (durasi kritis). <button type="button" class="btn" data-tduse="${rec}" style="margin-left:6px">Pakai durasi ${rec} jam</button></div>`;
 return `<h2>Durasi hujan rencana dan durasi kritis</h2><div class="sub">Durasi hujan 1–24 jam dicoba satu per satu dengan pola hujan, HSS, CN, dan ${Tl} yang sama (hujan rencana ${g(P,1)} mm). Syaratnya, durasi tidak boleh lebih pendek dari waktu konsentrasi (tc = ${g(tc,2)} jam), yaitu waktu air dari ujung DAS sampai ke titik tinjau. Dari durasi yang memenuhi, durasi dengan debit puncak terbesar adalah durasi kritis dan dipakai sebagai saran.</div>
 <div class="k"><div class="kmx"><b>${rec} jam</b><span>durasi kritis (disarankan)</span></div><div><b>${g(tc,2)} jam</b><span>waktu konsentrasi tc</span></div><div><b>${emp?emp+' jam':'-'}</b><span>${emp?'median lama hujan setempat':'belum ada data hujan jam-jaman'}</span></div><div><b>${fixed?fx:cur} jam</b><span>durasi dipakai sekarang</span></div></div>
 <div class="mt">${dec}</div>${tdLuas(L,tc)}
 ${naik?`<div class="w">Debit puncak masih naik sampai durasi 24 jam. Artinya DAS ini lambat merespons (waktu dasar HSS panjang), sehingga durasi kritisnya 24 jam atau lebih. Pakai 24 jam.</div>`:''}
 ${emp&&emp!==rec?`<div class="sm">Hujan setempat (data jam-jaman) umumnya berlangsung ${emp} jam. Bila durasi kritis jauh lebih panjang dari itu, kejadian hujan sepanjang durasi kritis jarang terjadi; pertimbangkan saat memilih durasi.</div>`:''}
 ${chart({t:'Debit puncak menurut durasi hujan',mode:'band',xl:'Durasi hujan D (jam)',yl:'Debit puncak Qp (m³/s)',x:H.out.map(r=>r.D),xp:'Durasi ',xf:v=>v+' jam',u:' m³/s',s:ks.map(k=>({type:'line',c:cl[k],n:H.kr[k].nm,y:H.out.map(r=>r[k]),smooth:1})),cap:`${cara} Durasi di bawah tc (${g(tc,2)} jam) tidak dipakai.`})}
 <details class="mt"><summary style="cursor:pointer;font-weight:600">Tabel durasi 1–24 jam</summary><div class="sc"><table><tr><th>D (jam)</th><th>Hujan (mm)</th><th>Hujan jam terderas (mm)</th><th>Hujan efektif (mm)</th><th>Qp SCS (m³/s)</th><th>Qp Snyder (m³/s)</th><th>Qp ${it} (m³/s)</th><th>Qp Nakayasu (m³/s)</th><th style="text-align:left">Keterangan</th></tr>
 ${H.out.map(r=>`<tr${r.D===rec?' style="font-weight:700;background:var(--sf2,rgba(37,99,235,.08))"':''}><td>${r.D}${!fixed&&r.D===cur?' (dipakai)':''}</td><td>${g(r.P,1)}</td><td>${g(r.mx,1)}</td><td>${g(r.Pe,1)}</td>${ks.map(k=>`<td${H.kr[k].D===r.D?' class="qmx"':''}>${g(r[k],1)}</td>`).join('')}<td style="color:var(--${r.ok?'c3':'c2'});text-align:left;white-space:normal;min-width:130px">${r.st}</td></tr>`).join('')}</table></div></details>
 <div class="sm mt">Aturan: durasi ≥ tc agar seluruh DAS ikut menyumbang aliran; dari durasi itu dipilih debit puncak terbesar dari keempat HSS supaya aman untuk desain. Pola hujan diubah di kartu Distribusi hujan jam-jaman.</div>`}
let TDT=0;function tdRe(){clearTimeout(TDT);TDT=setTimeout(()=>{const el=document.getElementById('tdbox');if(el&&el.isConnected){try{el.innerHTML=tdCard()}catch(err){console.error(err)}}},0)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tduse]');if(!b)return;$('#iTd').value=b.dataset.tduse;if(typeof tpRender==='function')tpRender();calc()});
(function(){const tp=document.getElementById('tpbox');if(tp&&!document.getElementById('tdbox'))tp.insertAdjacentHTML('afterend','<div class="card" id="tdbox"></div>');const o=document.getElementById('out');if(o)new MutationObserver(tdRe).observe(o,{childList:true});tdRe()})();
