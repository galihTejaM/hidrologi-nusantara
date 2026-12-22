// ===== Uji acuan (benchmark) =====
const BX=[67.57,124.01,162.45,149.06,50.54,111.85,61.13,70,114.98,105.24,92.95,57.31,121.81,99.84,134.21,89.35,71.49,130.41,90.87,138.79,83.14,56.16,73.11,84.05,77.97,98.92,174.28],BY=BX.map((_,i)=>1998+i);
function benchRun(){const out=[],T=[100],add=(grp,nm,src,ref,fn,tol)=>{let v=NaN;try{v=fn()}catch(_){}out.push({grp,nm,src,ref,v,tol,ok:isFinite(v)&&Math.abs(v-ref)<=tol})};
 const o=fillQ({am:BX,T}),G=gevQs(BX,KAP),gb=grubbs(BY.map((y,i)=>[y,BX[i]])),U=udTests(BX,BY),gf=gof(BX),gu=gf.out.find(r=>r.nm==='Gumbel');
 add('Analisis frekuensi','Gumbel momen, R100 (mm)','SciPy (perhitungan independen)',205.0,()=>o.gumbel[0],0.2);
 add('Analisis frekuensi','Gumbel SNI 2415: Yn (n = 27)','Tabel Gumbel reduced mean',0.5332,()=>o.Yn,0.0005);
 add('Analisis frekuensi','Gumbel SNI 2415: Sn (n = 27)','Tabel Gumbel reduced std',1.1004,()=>o.Sn,0.0005);
 add('Analisis frekuensi','Log Pearson III, R100 (mm)','SciPy stats.pearson3',206.2,()=>o.lp3[0],0.2);
 add('Analisis frekuensi','Log Normal (log10, SNI), R100 (mm)','SciPy stats.norm',207.8,()=>o.logn[0],0.2);
 add('Analisis frekuensi','GEV L-moment, R100 (mm)','Hosking, κ eksak (SciPy brentq)',202.9,()=>G[1][R.T.indexOf(100)],0.5);
 add('Uji data','Grubbs-Beck Kn (n = 27)','Tabel Bulletin 17B (IACWD, 1982)',2.519,()=>gb.Kn,0.001);
 add('Uji data','Grubbs-Beck batas atas X_H (mm)','Python independen',221.82,()=>gb.hi,0.05);
 add('Uji data','Mann-Kendall |Z|','Python independen (S = −9)',0.1668,()=>U.rows[2].v,0.002);
 add('Uji data','Spearman KP (trend)','SciPy stats.spearmanr',-0.0232,()=>U.rows[3].kp,0.001);
 add('Uji data','Uji F varian','SciPy (rasio varian paruh)',1.2189,()=>U.rows[4].v,0.001);
 add('Uji data','t kritis (α = 5%, df = 25)','SciPy stats.t.ppf',2.0595,()=>U.rows[3].c,0.001);
 add('Uji kecocokan','Smirnov-Kolmogorov Δ maks Gumbel','Python independen',0.0731,()=>gu.dm,0.0005);
 add('Uji kecocokan','Chi-kuadrat Gumbel (6 kelas)','Python independen',1.222,()=>gu.chi,0.002);
 const A=451.26,L=43.63,S=0.00971,tc=tcAll(A,L,S,75,0).kir;
 add('Hidrograf','tc Kirpich (jam), L = 43,63 km, S = 0,00971','Perhitungan tangan',7.235,()=>tc,0.001);
 add('Hidrograf','Qp HSS SCS (m³/s/mm)','0,208·A/(0,5 + 0,6tc)',19.389,()=>0.208*A/(0.5+0.6*tc),0.001);
 add('Hidrograf','Qp HSS Nakayasu rumus (m³/s/mm)','A/(3,6(0,3Tp + T0,3))',17.958,()=>uhBuild(uhPar({A,L,S,Lc:19.06,CN:75,tcm:'kir',tMul:1,kA:2,ktr:1})).QpK,0.001);
 add('Hidrograf','Volume HSS SCS, Snyder, ITB, Nakayasu (mm)','Definisi hidrograf satuan = 1 mm',1,()=>{const U=uhBuild(uhPar({A,L,S,Lc:19.06,CN:75}));return Math.max(...['S','N','I','K'].map(k=>Math.abs(U[k].reduce((a,b)=>a+b,0)*3600/(A*1e6)*1000-1)))+1},0.0005);
 add('Hujan','ARF TP-29 (A = 451,26 km², 24 jam)','Leclerc & Schaake (1972)',0.9277,()=>arfTP29(A,24),0.0001);
 add('Hujan','Mononobe I (R24 = 96,44 mm, t = 5 menit)','(R24/24)(24/t)^(2/3)',175.2,()=>96.44/24*Math.pow(24/(5/60),2/3),0.1);
 add('Penelusuran','Muskingum Qmaks keluar (K = 2 jam, X = 0,2)','Python independen',35.5936,()=>Math.max(...muskingum([0,10,30,50,40,25,15,8,4,2,1,0,0,0],2,0.2,1)),0.0005);
 add('Penelusuran','Modified Puls TMA maks (m)','Python independen (brentq)',121.5631,()=>{const keep={...RV};Object.assign(RV,{E:[100,105,110,115,120,125,130],S:[0,2.5,8,18,32,50,75],crest:120,B:40,C:2.1,Qo:0,E0:120});rvGrid();const r=rvRoute([0,100,300,600,500,350,200,100,50,20,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);const m=Math.max(...r.E);Object.keys(RV).forEach(k=>delete RV[k]);Object.assign(RV,keep);return m},0.005);
 add('Ketersediaan air','Ra FAO-56 Contoh 8 (20° LS, 3 Sept), MJ/m²/hari','Allen dkk. (1998)',32.2,()=>daRaJ(-20,246),0.05);
 return out}
function daRaJ(lat,J){const phi=lat*Math.PI/180,dr=1+0.033*Math.cos(2*Math.PI*J/365),de=0.409*Math.sin(2*Math.PI*J/365-1.39),ws=Math.acos(-Math.tan(phi)*Math.tan(de));return 24*60/Math.PI*0.082*dr*(ws*Math.sin(phi)*Math.sin(de)+Math.cos(phi)*Math.cos(de)*Math.sin(ws))}
function benchHtml(){const B=benchRun(),ok=B.filter(b=>b.ok).length,g=v=>isFinite(v)?(Math.abs(v)<10?f(v,4):f(v,2)):'-';
 return `<h2>Uji acuan perhitungan (benchmark)</h2><div class="sub">Rumus inti aplikasi dijalankan pada data uji tetap (27 hujan maksimum tahunan Way Apu 1998–2024 dan parameter DAS bawaan), lalu dibandingkan dengan nilai acuan dari tabel baku, contoh FAO-56, atau perhitungan independen di Python (SciPy). Uji ini tidak bergantung pada data yang sedang dimuat.</div>
 <div class="k"><div><b style="color:var(--${ok===B.length?'c3':'c2'})">${ok} dari ${B.length}</b><span>uji lolos</span></div></div>
 <div class="sc mt"><table><tr><th style="text-align:left">Kelompok</th><th style="text-align:left">Uji</th><th style="text-align:left">Sumber acuan</th><th>Acuan</th><th>Aplikasi</th><th>Toleransi</th><th>Hasil</th></tr>${B.map(b=>`<tr><td style="text-align:left">${b.grp}</td><td style="text-align:left">${b.nm}</td><td style="text-align:left">${b.src}</td><td>${g(b.ref)}</td><td>${g(b.v)}</td><td>±${g(b.tol)}</td><td style="color:var(--${b.ok?'c3':'c2'})"><b>${b.ok?'Lolos':'Gagal'}</b></td></tr>`).join('')}</table></div>
 <div class="mt"><button type="button" class="btn" id="benchrun">Jalankan ulang</button></div>
 <div class="sm mt">Hidrograf sudah dibandingkan langsung dengan HEC-HMS 4.14 (Readme bagian 9). Analisis frekuensi belum dibandingkan dengan HEC-SSP.</div>`}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#benchrun')){const el=document.getElementById('benchbox');if(el)el.innerHTML=benchHtml()}});
(function(){const p=document.getElementById('p5');if(p&&!document.getElementById('benchbox')){p.insertAdjacentHTML('beforeend','<div class="card" id="benchbox"></div>');try{document.getElementById('benchbox').innerHTML=benchHtml()}catch(err){console.error(err)}}})();
