// ===== Sajian tambahan tab 4 dan tab 5 (Paket A) =====
// 1. Grafik data hujan maksimum tahunan: batang per tahun, garis tren Sen (Sen, 1968), uji Mann-Kendall, dan histogram (Sturges).
// 2. Kepekaan hujan rencana bila tahun tertentu dikeluarkan (data asli tidak diubah; hanya pembanding berdampingan).
// 3. Grafik asal angka PMP Hershfield: kurva k1, k2, fN1, fN2, Km yang dipakai pmpFull() beserta titik bacaan deret wilayah.
// 4. Uji titik perubahan Pettitt/SNHT dipasang di kartu Uji konsistensi (bukan di kartu data). Durasi kritis pindah ke durasi-hujan.js (durKritis).
(function(){
'use strict';
const $=id=>document.getElementById(id);
const fx=(v,d=1)=>isFinite(v)?f(v,d):'-';
const ada=()=>typeof R!=='undefined'&&R&&Array.isArray(R.am)&&R.am.length>=3&&Array.isArray(R.years);
const med=a=>{const s=[...a].sort((p,q)=>p-q),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};

// ---- 1. Grafik data ----
// Kemiringan Sen dihitung di sini; Z Mann-Kendall diambil dari udTests() (kartu uji konsistensi) agar hanya ada satu rumus.
function senMK(t,x){const n=x.length,sl=[];let S=0;
 for(let i=0;i<n-1;i++)for(let j=i+1;j<n;j++){if(t[j]!==t[i])sl.push((x[j]-x[i])/(t[j]-t[i]));S+=Math.sign(x[j]-x[i])}
 const b=sl.length?med(sl):0,a=med(x.map((v,i)=>v-b*t[i]));
 let Z=NaN,p=NaN;try{const U=typeof udTests==='function'?udTests(x,t):null,r=U&&U.rows.find(r=>/Mann-Kendall/.test(r.u));if(r){Z=Math.sign(S)*r.v;p=+String(r.x||'').replace(/^p = /,'').replace(',','.')}}catch(_){}
 return{b,a,S,Z,p,nyata:Math.abs(Z)>1.96}}
// Titik perubahan: Pettitt (1979), p ≈ 2·exp(−6K²/(n³ + n²)); SNHT (Alexandersson, 1986), nilai kritis 95% dari simulasi
// Monte Carlo 2000 deret normal acak (seed tetap), cara yang sama dengan paket R trend::snh.test.
function pettitt(x){const n=x.length;let K=0,k0=1;for(let t=1;t<n;t++){let U=0;for(let i=0;i<t;i++)for(let j=t;j<n;j++)U+=Math.sign(x[i]-x[j]);if(Math.abs(U)>K){K=Math.abs(U);k0=t}}
 return{K,k:k0,p:Math.min(1,2*Math.exp(-6*K*K/(n*n*n+n*n)))}}
function snhtT(x){const n=x.length,m=x.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(x.reduce((a,b)=>a+(b-m)**2,0)/(n-1)),z=x.map(v=>(v-m)/sd);let T=0,k0=1,c=0;
 for(let k=1;k<n;k++){c+=z[k-1];const z1=c/k,z2=-c/(n-k),Tk=k*z1*z1+(n-k)*z2*z2;if(Tk>T){T=Tk;k0=k}}return{T,k:k0}}
const SNC={};function snhtKrit(n){if(SNC[n])return SNC[n];let a=20261209>>>0;const rnd=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 const nr=()=>{let u=0;while(!u)u=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd())},B=2000,T=[];for(let b=0;b<B;b++)T.push(snhtT(Array.from({length:n},nr)).T);T.sort((p,q)=>p-q);return SNC[n]=T[Math.ceil(0.95*B)-1]}
function cpHtml(yr,x){const n=x.length;if(n<10)return '<div id="sjcp" class="sm">Uji titik perubahan perlu minimal 10 tahun data.</div>';const P=pettitt(x),S=snhtT(x),sc=snhtKrit(n),m=(a,b)=>{const v=x.slice(a,b);return v.reduce((p,q)=>p+q,0)/v.length};
 const row=(nm,v,kr,k,ok)=>`<tr><td style="text-align:left">${nm}</td><td>${v}</td><td>${kr}</td><td>${yr[k-1]} | ${yr[k]}</td><td>${fx(m(0,k))} → ${fx(m(k,n))}</td><td><span class="${ok?'vok':'vng'}">${ok?'homogen':'ada perubahan'}</span></td></tr>`;
 const okP=P.p>0.05,okS=S.T<=sc;
 return `<div id="sjcp"><h3 style="font-size:15px;margin:16px 0 4px">Uji titik perubahan (homogenitas)</h3><div class="sc"><table><tr><th style="text-align:left">Uji</th><th>Nilai hitung</th><th>Batas (5%)</th><th>Perubahan sesudah | mulai tahun</th><th>Rata-rata sebelum → sesudah (mm)</th><th>Kesimpulan</th></tr>
 ${row('Pettitt',`K = ${f(P.K,0)}`,`p = ${fx(P.p,3)} (batas 0,05)`,P.k,okP)}${row('SNHT',`T₀ = ${fx(S.T,2)}`,`T₀ kritis = ${fx(sc,2)}`,S.k,okS)}</table></div>
 <div class="sm">${okP&&okS?'Kedua uji tidak menemukan perubahan rata-rata yang nyata: data dapat dianggap homogen.':'Ada indikasi perubahan rata-rata sekitar tahun itu. Untuk GPM IMERG, cek apakah bertepatan dengan pergantian era TRMM ke GPM (pertengahan 2014); untuk data stasiun, cek pergantian alat atau pindah lokasi.'}</div><details class="nrc"><summary>Rumus</summary><div>Pettitt: U<sub>t</sub> = Σ<sub>i≤t</sub>Σ<sub>j&gt;t</sub> sgn(x<sub>i</sub> − x<sub>j</sub>), K = maks|U<sub>t</sub>|, p ≈ 2exp(−6K²/(n³ + n²)) (Pettitt, 1979). SNHT: T<sub>k</sub> = k·z̄₁² + (n − k)·z̄₂², T₀ = maks T<sub>k</sub> (Alexandersson, 1986); nilai kritis dari 2.000 simulasi deret normal acak.</div></details></div>`}
function histo(x){const n=x.length,k=Math.max(4,Math.min(12,Math.ceil(1+3.322*Math.log10(n)))),lo=Math.min(...x),hi=Math.max(...x),st0=(hi-lo)/k||1;
 const st=typeof nice==='function'?nice(st0):st0,a=Math.floor(lo/st)*st,m=Math.max(1,Math.ceil((hi-a)/st+1e-9)),c=new Array(m).fill(0);
 x.forEach(v=>{c[Math.min(m-1,Math.floor((v-a)/st))]++});return{lab:c.map((_,i)=>f(a+i*st,0)+'–'+f(a+(i+1)*st,0)),c,st}}
function dataCard(){if(!ada())return '';const yr=R.years,x=R.am,n=x.length,m=x.reduce((p,q)=>p+q,0)/n,imx=x.indexOf(Math.max(...x)),imn=x.indexOf(Math.min(...x)),T=senMK(yr,x),H=histo(x);
 const tr=yr.map(y=>T.a+T.b*y),d10=T.b*10;
 return `<div class="card" id="sjdata"><h2>Data hujan harian maksimum tahunan</h2><div class="sub">Periksa tahun ekstrem dan kecenderungan data sebelum menghitung hujan rencana.</div>
 <div class="k"><div><b>${n} tahun</b><span>${yr[0]}–${yr[n-1]}</span></div><div><b>${fx(m)} mm</b><span>rata-rata</span></div><div><b>${fx(x[imx])} mm</b><span>tertinggi, tahun ${yr[imx]}</span></div><div><b>${fx(x[imn])} mm</b><span>terendah, tahun ${yr[imn]}</span></div></div>
 ${chart({t:'Hujan maksimum tahunan',mode:'band',xl:'Tahun',yl:'Hujan harian maks. (mm)',x:yr,xp:'Tahun ',u:' mm',ref:[{y:m,c:'mu',label:'rata-rata '+fx(m)+' mm'}],s:[{type:'bar',c:'c1',n:'Hujan maks. tahunan',y:x,hi:1},{type:'line',c:'c4',n:'Tren Sen',y:tr,dash:'6 4',td:1}],cap:'Batang oranye = tahun dengan hujan tertinggi. Garis putus-putus ungu = garis tren Sen.'})}
 <div class="sm"><b>Tren:</b> ${d10>=0?'naik':'turun'} ${fx(Math.abs(d10))} mm per 10 tahun (kemiringan Sen). Hasil uji trend ada di kartu Uji konsistensi.</div>
 <h3 style="font-size:15px;margin:16px 0 4px">Sebaran data (histogram)</h3>
 ${chart({t:'Histogram hujan maksimum tahunan',mode:'band',xl:'Kelas hujan (mm)',yl:'Jumlah tahun',x:H.lab,xp:'Kelas ',u:' tahun',s:[{type:'bar',c:'c3',n:'Jumlah tahun',y:H.c,lab:1,d:0,td:0}],cap:`${H.c.length} kelas selebar ${fx(H.st,0)} mm (aturan Sturges). Ekor panjang ke kanan berarti data menceng ke kanan, yang umum pada hujan ekstrem.`})}
 <details class="nrc"><summary>Rumus</summary><div>Kemiringan Sen b = median[(x<sub>j</sub> − x<sub>i</sub>)/(t<sub>j</sub> − t<sub>i</sub>)] untuk semua pasangan i &lt; j (Sen, 1968). Jumlah kelas histogram k = 1 + 3,322 log n (Sturges).</div></details></div>`}

// ---- 2. Kepekaan terhadap tahun tertentu ----
const EX=new Set();let THALL=false;
function gbYears(){try{const g=grubbs(R.years.map((y,i)=>[y,R.am[i]]));return g?new Set([...g.up,...g.dn].map(p=>p[0])):new Set()}catch(_){return new Set()}}
function thnTable(){const m=($('iM')||{}).value||'gev',x=R.am,y=R.years,keep=x.filter((_,i)=>!EX.has(y[i])),TT=[2,5,10,25,50,100,1000].filter(t=>R.T.includes(t));
 if(!EX.size)return `<div class="nt">Ketuk satu atau beberapa tahun di atas untuk melihat hasil tanpa tahun itu.</div>`;
 if(keep.length<5)return `<div class="er">Sisa data ${keep.length} tahun, terlalu sedikit (minimal 5 tahun).</div>`;
 let q0=null,q1=null;try{q0=qFor(x,m);q1=qFor(keep,m)}catch(_){}
 if(!q0||!q1)return `<div class="er">${esc(ML[m]||m)} tidak dapat dihitung untuk sisa data ini. Pilih distribusi lain di ${noJ(1,'Pemilihan metode','4.5')}.</div>`;
 const rows=TT.map(t=>{const i=R.T.indexOf(t),a=q0[i],b=q1[i],d=(b-a)/a*100;return `<tr><td>${f(t,0)}</td><td>${fx(a)}</td><td><b>${fx(b)}</b></td><td class="${Math.abs(d)>=10?'vng':''}">${d>0?'+':''}${fx(d)}%</td></tr>`}).join('');
 const i100=R.T.indexOf(100),d100=i100>=0?(q1[i100]-q0[i100])/q0[i100]*100:NaN;
 return `<div class="sc"><table><tr><th>T (tahun)</th><th>Semua (mm)</th><th>Tanpa (mm)</th><th>Selisih</th></tr>${rows}</table></div>
 <div class="sm"><b>${esc(ML[m]||m)}</b><span>: ${x.length} tahun dibanding ${keep.length} tahun, tanpa tahun </span><b>${[...EX].sort().join(', ')}</b><span>.</span> ${isFinite(d100)?`<span>Hujan rencana 100 tahun ${d100>=0?'naik':'turun'} ${fx(Math.abs(d100))}%.</span> `:''}<span>${Math.abs(d100)>=10?'Hasil sangat bergantung pada tahun itu: pastikan kejadiannya benar (cocokkan dengan stasiun atau berita banjir) sebelum memutuskan. Data asli tidak diubah.':'Hasil tidak terlalu bergantung pada tahun itu. Data asli tidak diubah.'}</span></div>`}
function thnCard(){if(!ada())return '';const gb=gbYears(),o=R.years.map((y,i)=>[y,R.am[i]]).sort((p,q)=>q[1]-p[1]);
 [...EX].forEach(y=>{if(!R.years.includes(y))EX.delete(y)});
 return `<div class="card" id="sjthn"><h2>Kepekaan hujan rencana terhadap tahun tertentu</h2><div class="sub">Ketuk tahun untuk mengeluarkannya sementara, lalu bandingkan hasilnya berdampingan. Tahun diurutkan dari hujan terbesar${gb.size?'; garis putus-putus = pencilan Grubbs-Beck':''}.</div>
 <div class="thchips" role="group" aria-label="Pilih tahun yang dikeluarkan">${o.filter(([y],i)=>THALL||i<8||EX.has(y)||gb.has(y)).map(([y,v])=>`<button type="button" data-thn="${y}" aria-pressed="${EX.has(y)}"${gb.has(y)?' class="gb"':''}>${y} · ${fx(v,0)} mm</button>`).join('')}${o.length>8?`<button type="button" data-thall="1" class="sg">${THALL?'Ringkas':'Semua '+o.length+' tahun'}</button>`:''}</div>
 <div id="sjthnout">${thnTable()}</div>${EX.size?'<button type="button" class="btn sg" data-thn="reset">Kembalikan semua tahun</button>':''}</div>`}
function thnRe(){const el=$('sjthn');if(el)el.outerHTML=thnCard()}

// ---- 3. Grafik asal angka PMP Hershfield ----
function pmpCard(){if(!ada()||typeof pmpFull!=='function'||typeof PMPTB==='undefined')return '';const p=pmpFull(R.am);if(!p)return '';
 let t=PMPTB[0];PMPTB.forEach(r=>{if(p.N>=r[0])t=r});const pw=(v,e)=>Math.pow(Math.max(0,v),e);
 const k1=r=>t[1]*r+t[2],k2=r=>t[3]*r+t[4],fN1=N=>Math.pow(10,pw(-.00762*N+.38887,1/.3)),fN2=N=>Math.pow(10,pw(-.00886*N+.454877,1/.4)),Km=X=>Math.pow(10,pw(-.00038*X+1.108443,1/.4));
 const rg=(a,b,n)=>[...Array(n+1).keys()].map(i=>a+(b-a)*i/n);
 const g=(o,dt)=>chart({...o,mode:'lin',s:[...o.s,{type:'dots',c:'c2',n:'Bacaan deret wilayah',x:dt.x,y:dt.y,tt:dt.t}]});
 const x1=rg(Math.min(.6,p.r1-.05),1,40),x2=rg(Math.min(.3,p.r2-.05),1,40),xN=rg(5,60,55),xK=rg(0,Math.max(600,Math.ceil(p.Xc*1.3/50)*50),60);
 return `<div class="card" id="sjpmp"><h2>Asal angka PMP Hershfield</h2><div class="sub">Deret hujan wilayah: N = ${p.N} tahun, Xn = ${fx(p.Xn)} mm, Sn = ${fx(p.Sn)} mm → PMP = ${fx(p.pmp)} mm. Titik oranye = nilai yang dibaca untuk data ini.</div>
 <details><summary style="cursor:pointer;font-weight:600">Lihat 4 grafik pembacaan faktor</summary><div class="pmpg mt">
 <div>${g({t:'Faktor k1',xst:.1,xtl:v=>f(v,1),xl:'Xn-m/Xn',yl:'k1',x:x1,xp:'Xn-m/Xn = ',xf:v=>f(v,3),s:[{type:'line',c:'c1',n:'k1',y:x1.map(k1),td:3}],cap:`k1 = ${fx(k1(p.r1),3)} pada Xn-m/Xn = ${fx(p.r1,3)} (rata-rata tanpa nilai terbesar dibanding rata-rata semua data).`},{x:[p.r1],y:[k1(p.r1)],t:['k1 = '+fx(k1(p.r1),3)]})}</div>
 <div>${g({t:'Faktor k2',xst:.1,xtl:v=>f(v,1),xl:'Sn-m/Sn',yl:'k2',x:x2,xp:'Sn-m/Sn = ',xf:v=>f(v,3),s:[{type:'line',c:'c1',n:'k2',y:x2.map(k2),td:3}],cap:`k2 = ${fx(k2(p.r2),3)} pada Sn-m/Sn = ${fx(p.r2,3)} (simpangan baku tanpa nilai terbesar dibanding semua data).`},{x:[p.r2],y:[k2(p.r2)],t:['k2 = '+fx(k2(p.r2),3)]})}</div>
 <div>${g({t:'Koreksi panjang data',xl:'Panjang data N (tahun)',yl:'Faktor koreksi',x:xN,xp:'N = ',xf:v=>f(v,0)+' tahun',s:[{type:'line',c:'c1',n:'fN rata-rata',y:xN.map(fN1),td:3},{type:'line',c:'c3',n:'fN simpangan baku',y:xN.map(fN2),td:3,dash:'6 4'}],cap:`N = ${p.N} tahun: fN rata-rata ${fx(fN1(p.N),3)}, fN simpangan baku ${fx(fN2(p.N),3)}. Makin panjang data, koreksi makin kecil (mendekati 1).`},{x:[p.N,p.N],y:[fN1(p.N),fN2(p.N)],t:['fN rata-rata','fN simpangan baku']})}</div>
 <div>${g({t:'Faktor Km',xl:'Xn terkoreksi (mm)',yl:'Km',x:xK,xp:'Xn = ',xf:v=>f(v,0)+' mm',s:[{type:'line',c:'c1',n:'Km',y:xK.map(Km),td:2}],cap:`Km = ${fx(p.Km,2)} pada Xn terkoreksi = ${fx(p.Xc)} mm. Xm = Xn + Km·Sn = ${fx(p.Xm)} mm; PMP = 1,13·Xm = ${fx(p.pmp)} mm.`},{x:[p.Xc],y:[p.Km],t:['Km = '+fx(p.Km,2)]})}</div>
 </div><div class="sm">Kurva adalah rumus pendekatan grafik Hershfield (WMO) yang dipakai aplikasi untuk menghitung PMP. Faktor 1,13 mengubah hujan pengamatan harian tetap menjadi hujan 24 jam sembarang.</div></details></div>`}

// ---- 4. Durasi kritis: digabung ke kartu "Durasi hujan rencana" (durasi-hujan.js, durKritis) agar hanya ada satu saran durasi ----

// ---- pemasangan ----
let sib=0;
function pasangP1(){const p=$('p1');if(!p||!ada()||sib)return;sib=1;try{
 if(!$('sjdata'))p.insertAdjacentHTML('afterbegin',dataCard());
 if(!$('sjthn')){const d=$('sjdata'),h=[...p.querySelectorAll(':scope > .card')].find(c=>/Uji konsistensi|Uji pencilan/.test((c.querySelector('h2')||{}).textContent||''));const a=[...p.querySelectorAll(':scope > .card')].filter(c=>/Uji konsistensi/.test((c.querySelector('h2')||{}).textContent||'')).pop()||h||d;
  if(a)a.insertAdjacentHTML('afterend',thnCard());else p.insertAdjacentHTML('beforeend',thnCard())}
 {const u=[...p.querySelectorAll(':scope > .card')].find(c=>/^(\d+\.\d+)?Uji konsistensi/.test((c.querySelector('h2')||{}).textContent||''));if(u&&!u.querySelector('#sjcp')){const z=u.querySelector('#udtam > div');const h=cpHtml(R.years,R.am);if(z)z.insertAdjacentHTML('beforeend',h);else u.insertAdjacentHTML('beforeend',h)}}
 if(!$('sjpmp')){const c=$('arfbox');if(c&&p.contains(c))c.insertAdjacentHTML('beforebegin',pmpCard());else p.insertAdjacentHTML('beforeend',pmpCard())}
}catch(e){console.warn('sajian',e)}finally{sib=0}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-thall]')){THALL=!THALL;thnRe();return}const b=e.target.closest&&e.target.closest('[data-thn]');if(b){const v=b.dataset.thn;if(v==='reset')EX.clear();else{const y=+v;EX.has(y)?EX.delete(y):EX.add(y)}thnRe();const n=document.querySelector(`#sjthn [data-thn="${v}"]`);if(n)n.focus();return}
});
document.addEventListener('change',e=>{if(e.target.id==='iM'){const o=$('sjthnout');if(o)o.innerHTML=thnTable()}});
const p1=$('p1');if(p1)new MutationObserver(()=>{if(!sib&&(!$('sjdata')||!$('sjthn')||!$('sjpmp')||!$('sjcp')))pasangP1()}).observe(p1,{childList:true});
window.HidroSajian={senMK,histo,pettitt,snhtT,snhtKrit,cpHtml,dkHitung:(L,hy)=>typeof durKritis==='function'?durKritis(L,hy):null,thnTable,EX};
const mulai=()=>{pasangP1()};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mulai);else mulai();
})();
