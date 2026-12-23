// Pecahan dari inti.js (perapian tahap E, isi tidak diubah): nomor subbab (noJ), pola hujan/hyetograf (tpPat, hyCalc), pembungkus grafik.
// Dimuat berurutan sebelum inti.js; semua nama tetap global seperti sebelumnya.
// Nomor subbab terkini menurut judul kartu (dipakai teks rujukan seperti "Diisi di 4.5" agar tidak usang saat urutan berubah)
function noJ(p,judul,cad){try{const sec=document.getElementById('p'+p);if(sec)for(const h of sec.querySelectorAll('h2')){const d=h.closest('details'),s=(d&&d.id!=='advd'?((d.parentElement.closest('.card')||h).querySelector('h2')||h):h).querySelector('.stn');if(!s)continue;const t=(h.dataset.k||h.textContent.replace(/^\d+\.\d+/,'')).trim();if(t.startsWith(judul))return s.textContent}}catch(_){}return cad}
// Lipatan "Rincian" tiap kartu: paling banyak tiga butir (rumus, rujukan, catatan); butir kosong dilewati
const rinci=(...b)=>{b=b.filter(Boolean);return b.length?`<details class="nrc rin"><summary>Rincian</summary><div><ul>${b.map(x=>`<li>${x}</li>`).join('')}</ul></div></details>`:''};
// Lipatan pilihan di dalam kartu (.lip); isiUlang menggambar ulang isi tanpa menutup lipatan yang sedang dibuka
const lip=(id,judul,isi,buka)=>`<details class="lip" id="${id}"${buka?' open':''}><summary>${judul}</summary><div>${isi}</div></details>`;
const lipBuka=el=>{const b=[...el.querySelectorAll('details[id][open]')].map(d=>d.id);return()=>b.forEach(k=>{const d=document.getElementById(k);if(d)d.open=true})};
const isiUlang=(el,html)=>{const p=lipBuka(el);el.innerHTML=html;p()};
// Pola hujan (tpPat) dan hyetograf (hyCalc) satu-satunya, dipakai semua kartu (dulu ada salinan lama di sini dan versi baru di hujan-jam-jaman.js).
// ===== Distribusi temporal hujan: pola baku dan pola empiris dari data jam-jaman =====
const TANI=[26,24,17,13,7,5.5,4,3.5],SCS2=[0,.011,.022,.034,.048,.063,.080,.098,.120,.147,.181,.235,.663,.772,.820,.854,.880,.902,.921,.937,.952,.965,.977,.989,1];
const HR={file:'',ser:null,dt:0,unit:'depth',iet:6,pmin:20,wet:0.1,ev:[],curve:null,msg:'',busy:false,nraw:0,t0:0,t1:0};
const HRN=20;
function hrInterp(C,x){if(x<=0)return 0;if(x>=1)return 1;const p=x*HRN,i=Math.floor(p);return C[i]+(C[i+1]-C[i])*(p-i)}
// SCS/NRCS 24 jam tipe I, IA, III (kumulatif per jam; WinTR-55 v2.00, NRCS 2009). Huff (1990, ISWS Circular 173) kurva median kuartil 1–4,
// kumulatif % hujan pada tiap 10% durasi: tabel 3 (titik, A ≤ 25,9 km²), tabel 4 (25,9–129,5 km²), tabel 1 (129,5–1036 km² dan lebih).
const SCS24={scs1:[0,.017,.035,.054,.076,.100,.125,.156,.194,.254,.515,.623,.684,.732,.770,.802,.832,.860,.886,.910,.932,.952,.970,.986,1],
 scs1a:[0,.020,.050,.082,.116,.156,.206,.268,.425,.520,.577,.624,.664,.701,.736,.769,.801,.831,.860,.887,.913,.937,.959,.980,1],
 scs3:[0,.010,.020,.031,.043,.057,.072,.090,.114,.146,.189,.250,.500,.750,.811,.854,.886,.909,.928,.943,.957,.969,.981,.991,1]};
const SCS24N={scs1:'SCS Tipe I',scs1a:'SCS Tipe IA',scs3:'SCS Tipe III'};
const HUFF={t3:[[0,33,52,66,75,82,86,90,94,97,100],[0,8,16,29,51,70,81,88,93,97,100],[0,6,12,19,27,38,57,79,89,95,100],[0,5,10,16,22,28,35,45,59,84,100]],
 t4:[[0,25,51,69,78,84,88,92,95,97,100],[0,6,14,30,52,72,83,90,94,97,100],[0,5,12,17,23,33,55,79,91,96,100],[0,4,9,13,18,24,30,40,57,88,100]],
 t1:[[0,17,50,71,80,86,90,93,96,98,100],[0,4,12,31,53,73,86,92,96,98,100],[0,4,10,14,19,29,54,79,92,97,100],[0,3,7,10,14,19,25,35,54,92,100]]};
function huffTab(){const A=+((document.getElementById('iA')||{}).value)||0;return A<=25.9?['t3','titik']:A<=129.5?['t4','DAS 26–130 km²']:['t1','DAS > 130 km²']}
function huffCum(q,x){const [t]=huffTab(),C=HUFF[t][q-1];if(x<=0)return 0;if(x>=1)return 1;const p=x*10,i=Math.floor(p);return (C[i]+(C[i+1]-C[i])*(p-i))/100}
// PSA-007 (Modul 1 BTB 2022, tabel 8.2): % R24 kumulatif pada durasi 0,5–24 jam per kala ulang; CMB = PMP
const PSA={h:[0,.5,.75,1,2,3,6,12,24],T:[5,10,25,50,100,1000],r:{5:[0,32,41,48,59,66,78,88,100],10:[0,30,38,45,57,64,76,88,100],25:[0,28,36,43,55,63,75,88,100],50:[0,27,35,42,53,61,73,88,100],100:[0,26,34,41,52,60,72,88,100],1000:[0,25,32,39,49,57,69,88,100],PMF:[0,20,27,34,45,52,64,88,100]}};
function psaRow(T){if(String(T).toUpperCase()==='PMF')return PSA.r.PMF;T=+T;if(!(T>0))T=50;const L=PSA.T;if(T<=L[0])return PSA.r[L[0]];if(T>=L[L.length-1])return PSA.r[L[L.length-1]];let i=0;while(T>L[i+1])i++;const w=(Math.log(T)-Math.log(L[i]))/(Math.log(L[i+1])-Math.log(L[i])),a=PSA.r[L[i]],b=PSA.r[L[i+1]];return a.map((v,k)=>v+(b[k]-v)*w)}
function psaD(T,t){const r=psaRow(T),h=PSA.h;if(t<=0)return 0;if(t>=24)return 1;let i=0;while(t>h[i+1])i++;return (r[i]+(r[i+1]-r[i])*(t-h[i])/(h[i+1]-h[i]))/100}
function abmArr(v){const n=v.length,srt=v.map((_,i)=>i).sort((a,b)=>v[b]-v[a]||a-b),o=new Array(n);let c=Math.floor((n-1)/2),lo=c,hi=c+1;srt.forEach((k,i)=>{let p;if(i==0)p=c;else if(i%2==1&&lo-1>=0)p=--lo;else if(hi<n)p=hi++;else p=--lo;o[p]=v[k]});return o}
const WMOR=[[4,.7],[6,.8],[9,.87],[12,.93],[24,1]];
function wmoF(Td){if(Td>=24)return 1;if(Td<=4)return .7;let i=0;while(Td>WMOR[i+1][0])i++;const [a,fa]=WMOR[i],[b,fb]=WMOR[i+1];return fa+(fb-fa)*(Td-a)/(b-a)}
function rdOn(){try{const e=document.getElementById('iRd');return !!e&&e.value==='wmo'}catch(_){return false}}
const RDHY=/^(td|unif|emp|huff[1-4])$/;
function hyT(T){return T!==undefined&&T!==null?T:(typeof window!=='undefined'&&window.HYT!==undefined?window.HYT:50)}
function tpPat(hy,Td,T){{const m=/^psa(48|72)?$/.exec(hy);if(m){T=hyT(T);const lb=String(T).toUpperCase()==='PMF'?'PMP':'T '+(+T),day=abmArr([...Array(24)].map((_,k)=>psaD(T,k+1)-psaD(T,k)));if(!m[1]){const n=Math.max(1,Math.min(24,Math.round(Td)||24)),v=abmArr([...Array(n)].map((_,k)=>psaD(T,k+1)-psaD(T,k)));return{f:v,nm:'PSA-007 ('+lb+', '+n+' jam)',dur:n,abm:1}}
  const w=m[1]==='48'?[1,.5]:[.5,1,.5];return{f:w.flatMap(x=>day.map(v=>v*x)),nm:'PSA-007 '+m[1]+' jam ('+lb+', '+w.map(x=>x*100).join('-')+'% R24 per hari)',dur:+m[1],abm:1}}}
 if(SCS24[hy]){const C=SCS24[hy];return{f:C.slice(1).map((v,i)=>v-C[i]),nm:SCS24N[hy],dur:24}}
 {const m=/^huff([1-4])$/.exec(hy);if(m){const q=+m[1];return{f:[...Array(Td)].map((_,k)=>huffCum(q,(k+1)/Td)-huffCum(q,k/Td)),nm:'Huff kuartil '+q+' ('+huffTab()[1]+')',dur:Td}}}
 if(hy==='tani')return{f:TANI.map(v=>v/100),nm:'Tadashi Tanimoto',dur:8};
 if(hy==='scs2')return{f:SCS2.slice(1).map((v,i)=>v-SCS2[i]),nm:'SCS Tipe II',dur:24};
 if(hy==='unif')return{f:Array(Td).fill(1/Td),nm:'seragam',dur:Td};
 if(hy==='emp'){if(!HR.curve)return{f:Array(Td).fill(1/Td),nm:'empiris (data jam-jaman belum ada, sementara seragam)',dur:Td};const C=HR.curve;return{f:[...Array(Td)].map((_,k)=>hrInterp(C,(k+1)/Td)-hrInterp(C,k/Td)),nm:'empiris dari data jam-jaman',dur:Td}}
 return null}
// Parameter kehilangan SCS-CN (Modul 2 BTB 2022 §3.4.1): Ia = λ·S (λ 0,1–0,3, umum 0,2), S dibatasi AWC (HWSD) bila diisi,
// bagian kedap air tanpa kehilangan: Pe = k·P + (1 − k)·Pe_CN (sama dengan isian Impervious HEC-HMS).
function lossK(){const v=id=>{const e=document.getElementById(id);if(!e||String(e.value).trim()==='')return NaN;return +String(e.value).replace(',','.')},l=v('iLam'),k=v('iImp'),w=v('iAwc');
 return{lam:isFinite(l)&&l>0?Math.min(1,l):0.2,imp:isFinite(k)&&k>0?Math.min(100,k):0,awc:isFinite(w)&&w>0?w:Infinity}}
function scsS(CN,K){K=K||lossK();const S0=25400/CN-254,S=Math.min(S0,K.awc);return{S0,S,Ia:K.lam*S,lam:K.lam,imp:K.imp/100,awc:K.awc}}
const fLam=v=>f(v,Math.round(v*1000)%10?3:Math.round(v*100)%10?2:1);
// keterangan tambahan bila λ, AWC, atau kedap air bukan bawaan (kalimat terpisah agar mudah diterjemahkan)
function lossNote(Z){const o=[];if(isFinite(Z.awc)&&Z.S0>Z.awc)o.push(`S dibatasi AWC: ${f(Z.S0,1)} → ${f(Z.awc,1)} mm (Modul 2 BTB 2022).`);if(Z.imp>0)o.push(`Kedap air ${f(Z.imp*100,1)}%: Pe = k·P + (1 − k)·Pe CN.`);return o.map(t=>' <span>'+t+'</span>').join('')}
// Aliran dasar (Modul 2 BTB 2022 bab 5; HEC-HMS Technical Reference): Konstan, atau Recession Qt = Q0·k^(t/24 jam)
// sampai debit total turun ke ambang (rasio × puncak) setelah puncak; sesudahnya debit total = Qambang·k^(Δt/24).
function qbPar(){const v=id=>{const e=document.getElementById(id);if(!e||String(e.value).trim()==='')return NaN;return +String(e.value).replace(',','.')},q=v('iQb'),k=v('iQbK'),r=v('iQbR'),m=(document.getElementById('iQbM')||{}).value;
 return{m:m==='rec'?'rec':'k',Q0:isFinite(q)&&q>0?q:0,k:isFinite(k)&&k>0?Math.min(1,k):0.5,r:isFinite(r)&&r>0?Math.min(0.99,r):0.1}}
// qd = limpasan langsung per jam (tanpa aliran dasar). Hasil: {q total, b aliran dasar, tc jam mulai resesi ambang atau -1, th ambang}
function qbSeri(qd,B){B=B||qbPar();const n=qd.length,rec=B.m==='rec',b=new Array(n),q=new Array(n);
 for(let t=0;t<n;t++){b[t]=rec?B.Q0*Math.pow(B.k,t/24):B.Q0;q[t]=qd[t]+b[t]}
 if(!rec)return{q,b,tc:-1,th:NaN};let m=-1,tp=0;q.forEach((v,t)=>{if(v>m){m=v;tp=t}});const th=B.r*m;let tc=-1;
 for(let t=tp+1;t<n;t++)if(q[t]<=th){tc=t;break}
 // setelah ambang: debit total = resesi ambang, tetapi limpasan langsung baru (puncak kedua, hujan susulan) tetap ditambahkan
 // ke aliran dasar sehingga tidak hilang. Untuk hidrograf satu puncak hasilnya sama dengan sebelumnya.
 if(tc>=0)for(let t=tc;t<n;t++){const rc=th*Math.pow(B.k,(t-tc)/24);q[t]=Math.max(rc,qd[t]+b[t]);b[t]=q[t]-qd[t]}
 return{q,b,tc,th}}
const qbTot=(qd,B)=>qbSeri(qd,B).q;
// tambahan volume oleh ekor resesi setelah ambang (dibanding limpasan langsung + Q0·k^(t/24) tanpa ambang), horizon 60 hari
function qbVol(qd,B){const x=qd.concat(new Array(1440).fill(0)),s=qbSeri(x,B);let a=0,d=0,b0=0;x.forEach((v,t)=>{a+=s.q[t];d+=v;b0+=B.Q0*Math.pow(B.k,t/24)});return{dV:(a-d-b0)*3600/1e6,Vd:d*3600/1e6,pct:d>0?(a-d-b0)/d*100:NaN,tc:s.tc}}
function peCum(c,Z){const q=c>Z.Ia?Math.pow(c-Z.Ia,2)/(c-Z.Ia+Z.S):0;return Z.imp*c+(1-Z.imp)*q}
function hyCalc(P24,Td,hy,CN,T){const PT=tpPat(hy,Td,T),rd=rdOn()&&Td<24&&RDHY.test(hy)?wmoF(Td):1;P24*=rd;let base,M,pos;
 if(PT){base=PT.f.length;let c=0;M=PT.f.map((fr,i)=>{c+=fr;const dR=P24*fr;return{t:i+1,It:dR,Rt:P24*c,dR}});pos=M.map((_,i)=>i)}
 else{base=hy=='td'?Td:24;const cum=t=>P24*Math.pow(t/base,1/3);M=[];for(let t=1;t<=Td;t++){const It=P24/base*Math.pow(base/t,2/3),Rt=cum(t),dR=Rt-cum(t-1);M.push({t,It,Rt,dR})}
  const srt=M.map((r,i)=>i).sort((a,b)=>M[b].dR-M[a].dR);pos=new Array(Td);let c=Math.floor((Td-1)/2),lo=c,hi=c+1;
  srt.forEach((k,i)=>{let p;if(i==0)p=c;else if(i%2==1&&lo-1>=0)p=--lo;else if(hi<Td)p=hi++;else p=--lo;pos[p]=k})}
 const RT=M.reduce((a,r)=>a+r.dR,0);M.forEach(r=>r.pct=RT>0?r.dR/RT*100:0);
 const rk=M.map((r,i)=>i).sort((a,b)=>M[b].dR-M[a].dR||a-b),rkOf=new Array(M.length);rk.forEach((k,i)=>rkOf[k]=i+1);
 const ZS=scsS(CN),Sx=ZS.S,Ia=ZS.Ia;let cp=0,prev=0;const H=pos.map((k,j)=>{const d=M[k].dR;cp+=d;const q=peCum(cp,ZS),o={j:j+1,rank:rkOf[k],pct:M[k].pct,P:d,cP:cp,cPe:q,Pe:q-prev,loss:d-(q-prev)};prev=q;return o});
 return{base,M,H,RT,Sx,Ia,Pe:prev,PT,rd,S0:ZS.S0,lam:ZS.lam,imp:ZS.imp,awc:ZS.awc}}
const IKW='<svg class="ikw" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17.2v.1"/></svg>';
// DEF dimuat dari data/wayapu.js
const mkC=(w,s,e,n)=>({w,s,e,n,lon:(w+e)/2,lat:(s+n)/2,dx:Math.abs(e-w)/2,dy:Math.abs(n-s)/2}),ctrC=(lon,lat,h)=>mkC(lon-h,lat-h,lon+h,lat+h);
DEF.T=DEF.T.filter(t=>t!==250);
const PG={polys:[],coords:Object.fromEntries(Object.entries(GPMB).map(([k,v])=>[k,mkC(...v)])),method:'grid',cell:0.1,alpha:.3,pw:2,date:'',T:100,apply:false,msg:'',vb:null},PGM={grid:'sel grid (persentase luas sub-DAS terhadap sel GPM)',thiessen:'poligon Thiessen',isohyet:'isohyet (interpolasi IDW)',aritmetik:'rata-rata aritmetik'};let AW=null,AWm='',GAw=null;const wOf=n=>AW?(AW[n]||0):1;let R=DEF;
const $=s=>document.querySelector(s),LOC=window.HidroI18n?HidroI18n.locale():'id-ID',NFc={},f=(v,d=1)=>(NFc[d]||(NFc[d]=new Intl.NumberFormat(LOC,{minimumFractionDigits:d,maximumFractionDigits:d}))).format(Number(v)); // pemformat di-cache: toLocaleString membuat ulang tiap panggilan (lambat di HP)
const TABS=[[0,'1. Data'],[4,'2. Koreksi bias'],[6,'3. DAS & hujan wilayah'],[1,'4. Hujan rencana'],[2,'5. Hidrograf banjir'],[11,'6. Analisis lanjutan'],[8,'7. Kalibrasi & validasi'],[9,'8. Penelusuran waduk'],[10,'9. Debit andalan'],[7,'10. Plotting peta'],[3,'11. Export & laporan'],[5,'12. Readme']];
const TIC={"0": "<ellipse cx=\"12\" cy=\"5.5\" rx=\"7\" ry=\"3\"/><path d=\"M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6\"/><path d=\"M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6\"/>", "4": "<path d=\"M4 7h9M17 7h3M4 17h3M11 17h9M4 12h5M13 12h7\"/><circle cx=\"15\" cy=\"7\" r=\"2\"/><circle cx=\"9\" cy=\"17\" r=\"2\"/><circle cx=\"11\" cy=\"12\" r=\"2\"/>", "1": "<path d=\"M7 14a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 5.5a3.5 3.5 0 0 1 .5 7\"/><path d=\"M8 17v3M12 16v4M16 17v3\"/>", "2": "<path d=\"M3 20h18\"/><path d=\"M3 17c3 0 3-10 6-10s3 8 6 8 2-4 6-4\"/>", "3": "<path d=\"M12 4v11M7.5 10.5L12 15l4.5-4.5\"/><path d=\"M5 19h14\"/>", "6": "<path d=\"M9 4L3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7z\"/><path d=\"M9 4v13M15 7v13\"/>", "5": "<path d=\"M5 4.5A2.5 2.5 0 0 1 7.5 2H19v17H7.5A2.5 2.5 0 0 0 5 21.5z\"/><path d=\"M5 4.5v17M9 7h6M9 11h6\"/>"};
TIC[8]='<path d="M3 20h18"/><path d="M5 17l4-6 4 3 6-9"/><circle cx="19" cy="5" r="1.6"/><path d="M4 9.5l2 2 3.5-4"/>';TIC[9]='<path d="M3 6h4l2 14h6l2-14h4"/><path d="M9.5 11c1 .8 2 .8 3 0s2-.8 3 0"/><path d="M10.2 15.5c.9.7 1.8.7 2.7 0"/>';TIC[11]='<path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l3-4 3 2 4-6"/><circle cx="17" cy="7" r="1.4"/><path d="M7 9h3M7 6h2"/>';TIC[10]='<path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/><path d="M4 21h16"/>';$('#nv').innerHTML=TABS.map(([i,t])=>`<button data-i="${i}"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TIC[i]||'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'}</svg><span>${window.T?window.T(t):t}</span></button>`).join('');
function tab(i){if(i==7)setTimeout(()=>{try{pgRender()}catch(_){}},40);setTimeout(()=>{if(typeof flowShow==='function')flowShow(i)},0);if(i==6)setTimeout(()=>{if(LF.map&&$('#lfmap')&&$('#lfmap').offsetWidth)LF.map.invalidateSize();else lfInit(true)},60);[0,1,2,3,4,5,6,7,8,9,10,11].forEach(j=>{$('#p'+j).classList.toggle('hid',j!=i);$('#nv button[data-i="'+j+'"]').classList.toggle('on',j==i)})}
$('#nv').onclick=e=>{const b=e.target.closest&&e.target.closest('button[data-i]');if(b)tab(+b.dataset.i)};
let CHN=0;const CHD={};
// Koordinat layar → koordinat viewBox SVG. Memakai getScreenCTM agar benar walau SVG di-letterbox (max-height di desktop.css,
// preserveAspectRatio), diskalakan, atau digeser; cara lama (lebar kotak / lebar viewBox) salah bila rasio kotak ≠ rasio viewBox.
const svgXY=(sv,cx,cy)=>{const m=sv.getScreenCTM&&sv.getScreenCTM();if(m){const p=new DOMPoint(cx,cy).matrixTransform(m.inverse());return [p.x,p.y]}const r=sv.getBoundingClientRect(),v=sv.viewBox.baseVal;return [v.x+(cx-r.left)/r.width*v.width,v.y+(cy-r.top)/r.height*v.height]};
const CW=()=>Math.max(320,Math.min(640,document.documentElement.clientWidth-60));
const nice=v=>{const p=10**Math.floor(Math.log10(v)),m=v/p;return(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};
const rr=(x,y,w,h,r)=>{r=Math.max(0,Math.min(r,h,w/2));return`M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`};
function mono(P){const n=P.length;if(n<3)return'M'+P.map(p=>p.join(',')).join('L');const d=[],m=[];
 for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/((P[i+1][0]-P[i][0])||1e-9));
 m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
 for(let i=0;i<n-1;i++){if(d[i]==0){m[i]=m[i+1]=0}else{const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);m[i]=k*a*d[i];m[i+1]=k*b*d[i]}}}
 let s='M'+P[0].join(',');for(let i=0;i<n-1;i++){const h=(P[i+1][0]-P[i][0])/3;s+=`C${P[i][0]+h},${P[i][1]+m[i]*h} ${P[i+1][0]-h},${P[i+1][1]-m[i+1]*h} ${P[i+1][0]},${P[i+1][1]}`}return s}
function chart0(o){const id='c'+CHN++,W=CW(),H=Math.max(240,Math.round(W*.46)),M={l:o.yl?60:48,r:16,t:24,b:o.xl?46:30},pw=W-M.l-M.r,ph=H-M.t-M.b,S=o.s,mode=o.mode||'band',n=o.x.length;
 const SV=S.filter(s=>!s.off),SA=SV.length?SV:S,allY=SA.flatMap(s=>s.y).filter(isFinite).concat((o.ref||[]).map(r=>r.y)),y0r=o.y0||0,top=o.y1??(Math.max(...allY)*1.1||1),step=nice(Math.max(top-y0r,1e-9)/4),y0=y0r?Math.floor(y0r/step)*step:0,nt=Math.ceil((top-y0)/step-1e-9),ym=y0+step*nt,dec=step>=1?0:step>=.1?1:2;
 // skala log sumbu Y (tombol Skala log): hanya posisi gambar yang berubah, angka data dan tooltip tetap
 const yl0=o.ylog?(()=>{const P=allY.filter(v=>v>0&&isFinite(v)),mx=Math.max(...P,1e-9),mn=Math.max(Math.min(...P,mx),mx/1e4);let a=Math.floor(Math.log10(mn)+1e-9),b=Math.ceil(Math.log10(mx*1.05)-1e-9);if(b<=a)b=a+1;return[a,b]})():null;
 const yy=yl0?v=>M.t+ph-(Math.log10(Math.max(v,10**yl0[0]))-yl0[0])/(yl0[1]-yl0[0])*ph:v=>M.t+ph-(v-y0)/(ym-y0)*ph,base=yl0?M.t+ph:yy(y0);let xx,xt=[];
 if(mode=='band')xx=i=>M.l+(i+.5)*pw/n;
 else{const xa=SA.flatMap(s=>s.x||o.x).filter(isFinite);let a=o.xlo??Math.min(...xa),b=o.xhi??Math.max(...xa);
  if(mode=='log'){xt=o.xt;a=xt[0];b=xt[xt.length-1];const la=Math.log10(a),lb=Math.log10(b);xx=v=>M.l+(Math.log10(v)-la)/(lb-la)*pw}
  else if(mode=='fn'){xt=o.xt;const tf=o.tf,la=tf(xt[0]),lb=tf(xt[xt.length-1]);xx=v=>M.l+(tf(v)-la)/(lb-la)*pw}
  else{const st=o.xst||Math.max(1,nice((b-a)/6));for(let v=Math.ceil(a/st)*st;v<=b+1e-9;v+=st)xt.push(v);if(o.xlo!=null&&(!xt.length||xt[0]-a>st*.3))xt.unshift(a);xx=v=>M.l+(v-a)/((b-a)||1)*pw}}
 const px=(s,i)=>mode=='band'?xx(i):xx((s.x||o.x)[i]);
 let g=`<svg class="ch" data-id="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.t)}"><defs>${['c1','c2','c3'].map(c=>`<linearGradient id="${id}${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--${c});stop-opacity:.95"/><stop offset="1" style="stop-color:var(--${c});stop-opacity:.5"/></linearGradient><linearGradient id="${id}a${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--${c});stop-opacity:.3"/><stop offset="1" style="stop-color:var(--${c});stop-opacity:0"/></linearGradient>`).join('')}</defs>`;
 if(yl0){const [a,b]=yl0,m=b-a<=2?[1,2,5]:[1];for(let k=a;k<=b;k++)for(let j=1;j<10;j++){const v=j*10**k;if(k===b&&j>1)break;const y=yy(v),lab=m.includes(j);g+=`<line x1="${M.l}" x2="${W-M.r}" y1="${y}" y2="${y}" style="stroke:var(--${k===a&&j===1?'mu':'bd'})" stroke-width="1" opacity="${j===1?.7:.35}"/>${lab?`<text x="${M.l-8}" y="${y+4}" font-size="11" text-anchor="end" style="fill:var(--mu)">${f(v,Math.max(0,-k))}</text>`:''}`}}
 else for(let k=0;k<=nt;k++){const y=yy(y0+k*step);g+=`<line x1="${M.l}" x2="${W-M.r}" y1="${y}" y2="${y}" style="stroke:var(--${k?'bd':'mu'})" stroke-width="1" ${k?'opacity=".7"':'opacity=".45"'}/><text x="${M.l-8}" y="${y+4}" font-size="11" text-anchor="end" style="fill:var(--mu)">${f(y0+k*step,dec)}</text>`}
 if(mode=='band'){const st=Math.max(1,Math.ceil((Math.max(...o.x.map(v=>String(v).slice(0,9).length))*6.4+8)/(pw/n)));o.x.forEach((v,i)=>{if(i%st==0)g+=`<text x="${xx(i)}" y="${base+16}" font-size="11" text-anchor="middle" style="fill:var(--mu)">${esc(String(v).slice(0,9))}</text>`})}
 else xt.forEach(v=>{const x=xx(v);g+=`<line x1="${x}" x2="${x}" y1="${base}" y2="${base+4}" style="stroke:var(--mu)" opacity=".6"/>${mode=='log'||mode=='fn'?`<line x1="${x}" x2="${x}" y1="${M.t}" y2="${base}" style="stroke:var(--bd)" stroke-dasharray="2 4"/>`:''}<text x="${x}" y="${base+16}" font-size="11" text-anchor="middle" style="fill:var(--mu)">${o.xtl?o.xtl(v):f(v,0)}</text>`});
 if(o.xl)g+=`<text x="${M.l+pw/2}" y="${H-6}" font-size="11" text-anchor="middle" style="fill:var(--mu)">${esc(o.xl)}</text>`;
 if(o.yl)g+=`<text transform="translate(13 ${M.t+ph/2}) rotate(-90)" font-size="11" text-anchor="middle" style="fill:var(--mu)">${esc(o.yl)}</text>`;
 g+=`<line class="xh" x1="0" x2="0" y1="${M.t}" y2="${base}" style="stroke:var(--tx)" opacity="0"/>`;
 // z = urutan gambar (besar = paling atas), sw = tebal garis; tanpa keduanya sama seperti biasa
 [...SV].sort((a,b)=>(a.z||0)-(b.z||0)).forEach(s=>{const c=s.c,N=s.y.length;
  if(s.type=='bar'){const bw=pw/n*(s.w||.62),hi=s.hi?s.y.indexOf(Math.max(...s.y)):-1;
   const sel=bw<24,mx=s.y.indexOf(Math.max(...s.y)),mn=s.y.indexOf(Math.min(...s.y.filter(isFinite)));
   s.y.forEach((v,i)=>{const x=xx(i)-bw/2,y=yy(v),cc=i==hi?'c2':c;g+=`<path d="${rr(x,y,bw,base-y,Math.min(4,bw/3))}" style="fill:var(--${cc})" opacity="${i==hi?1:.85}"/>`;
    if(s.lab&&(!sel||i==mx||i==mn))g+=`<text x="${xx(i)}" y="${y-6}" font-size="10.5" font-weight="600" text-anchor="middle" style="fill:var(--tx)">${f(v,s.d??1)}</text>`})}
  else if(s.type=='line'){const P=s.y.map((v,i)=>[px(s,i),yy(v)]),d=s.smooth?mono(P):'M'+P.map(p=>p.join(',')).join('L');
   if(s.area)g+=`<path d="${d}L${P[N-1][0]},${base}L${P[0][0]},${base}Z" fill="url(#${id}a${c})"/>`;
   g+=`<path d="${d}" fill="none" stroke-width="${s.sw||2}" stroke-linecap="round" stroke-linejoin="round" style="stroke:${s.col||'var(--'+c+')'}" ${s.dash?'stroke-dasharray="'+(typeof s.dash==='string'?s.dash:'6 4')+'"':''}/>`;
   if(s.pk){const k=s.y.indexOf(Math.max(...s.y)),[x,y]=P[k];g+=`<line x1="${x}" x2="${x}" y1="${y}" y2="${base}" style="stroke:var(--${c})" stroke-dasharray="2 3" opacity=".7"/><circle cx="${x}" cy="${y}" r="5" style="fill:var(--sf);stroke:var(--${c})" stroke-width="2.5"/><text x="${x}" y="${y-10}" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--${c})">${f(s.y[k],1)}</text>`}}
  else if(s.type=='dots')s.y.forEach((v,i)=>{g+=`<circle cx="${px(s,i)}" cy="${yy(v)}" r="4.5" style="fill:var(--${c});stroke:var(--sf)" stroke-width="1.5"><title>${esc(s.n)}: ${f(v,1)}${o.u||''}${s.tt?' · '+esc(s.tt[i]):''}</title></circle>`})});
 (o.ref||[]).forEach(r=>{const y=yy(r.y);g+=`<line x1="${M.l}" x2="${W-M.r}" y1="${y}" y2="${y}" stroke-dasharray="5 4" stroke-width="1.4" style="stroke:var(--${r.c||'mu'})"/>`});
 g+=`<rect x="${M.l}" y="${M.t}" width="${pw}" height="${ph}" fill="transparent"/></svg>`;
 CHD[id]={px:o.x.map((v,i)=>mode=='band'?xx(i):xx(v)),xw:mode=='band'?pw/n:1,xo:mode=='band'?.07:.4,tip:o.x.map((v,i)=>`<b>${esc((o.xp||'')+(o.xf?o.xf(v):v))}</b>`+SV.filter(s=>!s.x&&s.n).map(s=>`<div><i style="background:${s.col||'var(--'+s.c+')'}"></i>${esc(s.tn||s.n)}: <b>${f(s.y[i],s.td??1)}${o.u||''}</b></div>`).join(''))};
 return g+(o.nolg?'':`<div class="lg">${S.filter(s=>s.n).map(s=>`<span><i class="${s.type=='line'?'l':s.type=='dots'?'d':''}" style="background:var(--${s.c})"></i>${esc(s.n)}</span>`).join('')}${(o.ref||[]).filter(r=>r.label).map(r=>`<span><i class="r"${r.c?` style="border-color:var(--${r.c})"`:''}></i>${esc(r.label)}</span>`).join('')}</div>`)+`${o.cap?`<div class="cp">${o.cap}</div>`:''}`}
// ===== Pembungkus grafik: pilih kurva (kotak centang) + skala linier/log (alat-grafik.js) =====
// Status disimpan per kunci grafik (judul + label sumbu) sehingga tetap berlaku saat kartu dihitung ulang.
// Tidak mengubah angka: kurva yang disembunyikan hanya tidak digambar; skala log hanya mengubah posisi gambar.
const CHALT=new Set(),CHHID={},CHO={};
function chKey(o){return o.k||[o.t,o.xl||'',o.yl||''].join('|')}
function chart(o){const K=chKey(o),named=o.s.filter(s=>s.n),pick=!o.nolg&&!o.nopick&&named.length>=3,hid=CHHID[K]||(CHHID[K]=new Set());
 const S=o.s.map(s=>pick&&s.n&&hid.has(s.n)?{...s,off:1}:s),yv=o.s.flatMap(s=>s.y).concat((o.ref||[]).map(r=>r.y)).filter(isFinite);
 const sc=o.nolog?'':(o.mode=='log'||o.mode=='fn')&&o.xt?'x':(!o.y0&&yv.length&&yv.every(v=>v>=0)&&Math.max(...yv)>0)?'y':'',alt=!!sc&&CHALT.has(K);
 const p={...o,s:S,nolg:pick?1:o.nolg};
 if(alt&&sc=='x'){p.mode='lin';p.xlo=o.xt[0];p.xhi=o.xt[o.xt.length-1];delete p.xt;delete p.xtl;delete p.tf;if(p.xl)p.xl=p.xl.replace(/,\s*skala log\)/,')').replace(/^Kala ulang \(tahun\), sumbu kertas \w+$/,'Kala ulang (tahun)')}
 if(alt&&sc=='y')p.ylog=1;
 let h=chart0(p);const id=h.match(/data-id="([^"]+)"/)[1];
 h=h.replace('<svg class="ch" ',`<svg class="ch" data-k="${esc(K)}"${sc?` data-sc="${sc}" data-log="${(sc=='x')!==alt?1:0}"`:''} `);
 CHO[id]={o,K,sc,alt,S:S.filter(s=>!s.off),x:o.x,xl:p.xl};
 if(pick){const i0=h.indexOf('</svg>')+6,sw=s=>`<i class="${s.type=='line'?'l':s.type=='dots'?'d':''}" style="background:${s.col||'var(--'+s.c+')'}"></i>`;
  const sh=named.length>=5?`<span class="lgb notr">${o.rank?`<button type="button" data-lga="top">${T0c('5 teratas')}</button>`:''}<button type="button" data-lga="all">${T0c('Semua')}</button><button type="button" data-lga="none">${T0c('Tidak ada')}</button></span>`:'';
  const lg=`<div class="lg lgp" data-id="${id}">${o.s.map((s,i)=>s.n?`<span class="lgc${hid.has(s.n)?' off':''}"><input type="checkbox" data-lgs="${i}"${hid.has(s.n)?'':' checked'} aria-label="${esc(s.n)}">${sw(s)}${esc(s.n)}</span>`:'').join('')}${(o.ref||[]).filter(r=>r.label).map(r=>`<span><i class="r"${r.c?` style="border-color:var(--${r.c})"`:''}></i>${esc(r.label)}</span>`).join('')}${sh}</div>`;
  h=h.slice(0,i0)+lg+h.slice(i0)}
 return h}
function T0c(s){return window.T?window.T(s):s}
// gambar ulang satu grafik di tempatnya (svg + legenda pilih), kartu lain tidak ikut dihitung ulang
function chRedraw(id){const c=CHO[id],sv=document.querySelector(`svg.ch[data-id="${id}"]`);if(!c||!sv)return null;
 const t=document.createElement('div');t.innerHTML=chart(c.o);const nv=t.querySelector('svg.ch'),nl=t.querySelector('.lgp'),ol=sv.parentElement.querySelector(`.lgp[data-id="${id}"]`);
 sv.replaceWith(nv);if(ol&&nl)ol.replaceWith(nl);delete CHO[id];delete CHD[id];
 return nv}
document.addEventListener('change',e=>{const el=e.target;if(!el.matches||!el.matches('.lgp input[data-lgs]'))return;const id=el.closest('.lgp').dataset.id,c=CHO[id];if(!c)return;
 const n=c.o.s[+el.dataset.lgs].n,h=CHHID[c.K];if(el.checked)h.delete(n);else h.add(n);chRedraw(id)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.lgp [data-lga]');if(b){const id=b.closest('.lgp').dataset.id,c=CHO[id];if(!c)return;const h=CHHID[c.K],nm=c.o.s.filter(s=>s.n).map(s=>s.n),v=b.dataset.lga;
  h.clear();if(v==='none')nm.forEach(n=>h.add(n));else if(v==='top'){const top=new Set((c.o.rank||[]).slice(0,5));nm.forEach(n=>{if(!top.has(n)&&(c.o.rank||[]).includes(n))h.add(n)})}chRedraw(id);return}
 const sp=e.target.closest&&e.target.closest('.lgp .lgc');if(sp&&e.target.tagName!=='INPUT'){const cb=sp.querySelector('input');cb.checked=!cb.checked;cb.dispatchEvent(new Event('change',{bubbles:true}))}});
let cur=null;const hide=()=>{if(cur){cur.querySelector('.xh').setAttribute('opacity',0);cur=null}$('#tip').style.display='none'};
const chHover=e=>{const sv=e.target.closest&&e.target.closest('svg.ch'),d=sv&&CHD[sv.dataset.id];if(!d){hide();return}
 const x=svgXY(sv,e.clientX,e.clientY)[0];let b=0;d.px.forEach((p,i)=>{if(Math.abs(p-x)<Math.abs(d.px[b]-x))b=i});
 if(cur&&cur!==sv)cur.querySelector('.xh').setAttribute('opacity',0);cur=sv;const xh=sv.querySelector('.xh');xh.setAttribute('x1',d.px[b]);xh.setAttribute('x2',d.px[b]);xh.setAttribute('stroke-width',d.xw);xh.setAttribute('opacity',d.xo);
 const tp=$('#tip');tp.innerHTML=d.tip[b];tp.style.display='block';let lx=e.clientX+14;if(lx+tp.offsetWidth>innerWidth-8)lx=e.clientX-tp.offsetWidth-14;tp.style.left=Math.max(8,lx)+'px';tp.style.top=Math.max(8,e.clientY-tp.offsetHeight-12)+'px'};
document.addEventListener('pointermove',chHover);document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')chHover(e)});
document.addEventListener('scroll',hide,true);
const MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function gbCard(){const g=grubbs(R.years.map((y,i)=>[y,R.am[i]]));if(!g)return '';const o=[...g.up.map(p=>p[0]+': '+f(p[1],1)+' mm (atas)'),...g.dn.map(p=>p[0]+': '+f(p[1],1)+' mm (bawah)')],ok=!o.length;
 return `<div class="card"><h2>Uji pencilan (outlier) Grubbs-Beck deret hujan maksimum tahunan</h2><div class="sm">${ok?'Tidak ada tahun yang menyimpang jauh.':'Periksa tahun pencilan sebelum lanjut.'} <span>Rentang wajar</span> ${f(g.lo,1)} – ${f(g.hi,1)} mm.</div>
 ${(()=>{const yv=R.years.map((y,i)=>[y,R.am[i]]).filter(p=>p[1]>0),L=yv.map(p=>Math.log10(p[1])),ym=HM.mean(L),sy=HM.sd(L),gs=HM.skew?HM.skew(L):NaN,st=v=>v>g.hi?['Pencilan atas','c2']:v<g.lo?['Pencilan bawah','c2']:['Lolos','c3'];
 return `<div class="sc mt"><table><tr><th style="text-align:left">Parameter</th><th>Nilai</th><th style="text-align:left">Keterangan</th></tr>
 <tr><td style="text-align:left">Jumlah data n</td><td>${g.n}</td><td style="text-align:left">tahun</td></tr>
 <tr><td style="text-align:left">Rata-rata log ȳ</td><td>${f(ym,4)}</td><td style="text-align:left">ȳ = Σ log Xᵢ / n</td></tr>
 <tr><td style="text-align:left">Simpangan baku log s</td><td>${f(sy,4)}</td><td style="text-align:left">s = √(Σ(log Xᵢ − ȳ)² / (n − 1))</td></tr>
 ${isFinite(gs)?`<tr><td style="text-align:left">Kemencengan log Cs</td><td>${f(gs,3)}</td><td style="text-align:left">${Math.abs(gs)<=0.4?'|Cs| ≤ 0,4: uji pencilan atas dan bawah bersamaan':gs>0.4?'Cs &gt; 0,4: Bulletin 17B mendahulukan uji pencilan atas':'Cs &lt; −0,4: Bulletin 17B mendahulukan uji pencilan bawah'}</td></tr>`:''}
 <tr><td style="text-align:left">Nilai Kn (taraf 10%)</td><td>${f(g.Kn,3)}</td><td style="text-align:left">Kn = −3,62201 + 6,28446n^¼ − 2,49835n^½ + 0,491436n^¾ − 0,037911n</td></tr>
 <tr><td style="text-align:left">Batas atas X<sub>H</sub></td><td><b>${f(g.hi,2)}</b></td><td style="text-align:left">10^(ȳ + Kn·s) mm</td></tr>
 <tr><td style="text-align:left">Batas bawah X<sub>L</sub></td><td><b>${f(g.lo,2)}</b></td><td style="text-align:left">10^(ȳ − Kn·s) mm</td></tr>
 <tr><td style="text-align:left">Data terbesar / terkecil</td><td>${f(Math.max(...R.am),2)} / ${f(Math.min(...R.am.filter(v=>v>0)),2)}</td><td style="text-align:left">${f(Math.max(...R.am),2)} ${Math.max(...R.am)>g.hi?'&gt;':'≤'} X<sub>H</sub>; ${f(Math.min(...R.am.filter(v=>v>0)),2)} ${Math.min(...R.am.filter(v=>v>0))<g.lo?'&lt;':'≥'} X<sub>L</sub></td></tr></table></div>
 ${chart({t:'Uji pencilan',xl:'Tahun',yl:'Hujan harian maks. (mm)',x:R.years,xp:'Tahun ',u:' mm',td:1,y1:Math.max(g.hi,...R.am)*1.1,ref:[{y:g.hi,label:'Batas atas X_H = '+f(g.hi,1)+' mm',c:'c2'},{y:g.lo,label:'Batas bawah X_L = '+f(g.lo,1)+' mm',c:'c2'}],s:[{type:'bar',c:'c1',n:'Hujan harian maksimum tahunan wilayah',y:R.am,td:1}],cap:'Batang di luar kedua garis putus-putus adalah pencilan.'})}
 <details class="mt"><summary style="cursor:pointer;font-weight:600">Tabel uji pencilan (outlier) per tahun (${yv.length} data)</summary><div class="sc"><table><tr><th>No</th><th>Tahun</th><th>X (mm)</th><th>log X</th><th>X<sub>L</sub> (mm)</th><th>X<sub>H</sub> (mm)</th><th>Hasil</th></tr>
 ${yv.map((p,i)=>{const t=st(p[1]);return `<tr><td>${i+1}</td><td>${p[0]}</td><td>${f(p[1],2)}</td><td>${f(L[i],4)}</td><td>${f(g.lo,2)}</td><td>${f(g.hi,2)}</td><td style="color:var(--${t[1]})"><b>${t[0]}</b></td></tr>`}).join('')}</table></div></details>`})()}
 ${ok?'':`<div class="w">Pencilan: <b>${o.join('; ')}</b>. ${g.up.length?'Pencilan atas dibuang hanya bila terbukti salah. ':''}${g.dn.length?'Pencilan bawah boleh dibuang (Modul 1 BTB 2022). ':''}Perbaiki data di tab 1.</div>`}
 ${rinci('<b>Rumus:</b> batas = 10^(ȳ ± Kn·s) dari logaritma hujan maksimum tahunan.','<b>Rujukan:</b> Grubbs-Beck, Bulletin 17B, taraf 10%.',g.n<10?'<b>Catatan:</b> rumus Kn disusun untuk 10–149 tahun data; di bawah 10 tahun hasilnya hanya indikatif.':'')}</div>`}
