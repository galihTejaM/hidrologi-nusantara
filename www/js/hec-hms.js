// ===== Isian HEC-HMS (tab 11) =====
// Menyiapkan nilai yang diketik/ditempel ke HEC-HMS 4.x (satuan Metric) agar hidrograf aplikasi dapat dijalankan ulang
// dan dibandingkan. Nama isian mengikuti label HEC-HMS 4.14: SCS Curve Number (Initial Abstraction MM, Curve Number,
// Impervious %), SCS Unit Hydrograph (Graph Type Standard, Lag Time MIN), Snyder (Standard, Standard Lag HR, Peaking
// Coefficient), User-Specified Unit Hydrograph (M3/S per 1 mm), Muskingum (K HR, X, Number of Subreaches).
(function(){
const g=(v,d)=>isFinite(v)?(+v).toFixed(d):'-';
function hmsData(){const L=LAST;if(!L||!L.uhS)return null;
 const lagMin=0.6*L.tc*60,Ia=L.Ia,S=L.Sx,KL=typeof lossK==='function'?lossK():{lam:.2,imp:0,awc:Infinity},CNh=S<25400/L.CNe-254-1e-9?25400/(S+254):L.CNe;// S dibatasi AWC: HEC-HMS menghitung S dari CN, jadi CN disetarakan
 const t0=Date.UTC(2000,0,1,0,0),mon=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],p2=n=>String(n).padStart(2,'0');
 const tstr=h=>{const d=new Date(t0+h*3600e3);return p2(d.getUTCDate())+mon[d.getUTCMonth()]+d.getUTCFullYear()+', '+p2(d.getUTCHours())+':00'};
 const nEnd=Math.max(L.ts.length-1,L.ord.length+48);
 const sub=[];
 try{if(typeof SB!=='undefined'&&SB.rows&&SB.rows.length){const base=uhPar({Td:L.Td,hy:L.hy,Qb:0});
  SB.rows.forEach(r=>{if(!r.on)return;const p=typeof sbPar==='function'?sbPar(base,r):Object.assign({},base,{A:r.A,L:r.L,Lc:r.Lc,S:r.S,CN:r.CN}),TCA=tcAll(r.A,r.L,r.S,r.CN,p.Y),tc=(p.tcm==='man'&&p.tcman>0?p.tcman:TCA[p.tcm==='man'?'kir':p.tcm]),
   cn0=L.isPMF?sbCnPmf(r.CN):r.CN,Si=Math.min(25400/cn0-254,KL.awc),cn=25400/(Si+254),tp=snyTp(p,tc),// Muskingum-Cunge: debit acuan dari Qp lokal HSS SCS
   KX=sbAlur(r,SB.m==='mc'&&r.Lr>0?qMax(dfFlood(p,L.P24,cn0,uhBuild(p).S))[0]:0,L.Qb||0,SB.S0>0?SB.S0:L.S),K=KX.Kt,n=K>0?KX.ns*Math.max(1,Math.ceil(2*KX.K*KX.X-1e-9)):0;
   sub.push({nm:r.nm,A:r.A,cn,Ia:KL.lam*Si,lag:0.6*tc*60,tp,Cp:p.Cp,Lr:r.Lr,K,X:KX.X,n})})}}catch(_){}
 return{L,lagMin,Ia,S,K:KL,CNh,tstr,nEnd,sub,warnDt:1>0.29*lagMin/60}}
// Muskingum-Cunge: K dan X mengikuti debit acuan tiap kala ulang; cara lain tidak berubah antar kala ulang (null = pakai hmsData)
function hmsAlur(L,o){if(typeof SB==='undefined'||SB.m!=='mc')return null;const base=uhPar({Td:L.Td,hy:L.hy,Qb:0}),p0=r=>typeof sbPar==='function'?sbPar(base,r):Object.assign({},base,{A:r.A,L:r.L,Lc:r.Lc,S:r.S,CN:r.CN});
 return SB.rows.filter(r=>r.on).map(r=>{const p=p0(r),KX=sbAlur(r,r.Lr>0?qMax(dfFlood(p,o.P,o.T==='PMF'?sbCnPmf(r.CN):r.CN,uhBuild(p).S))[0]:0,L.Qb||0,SB.S0>0?SB.S0:L.S),K=KX.Kt;return{K,X:KX.X,n:K>0?KX.ns*Math.max(1,Math.ceil(2*KX.K*KX.X-1e-9)):0}})}
function hmsCard(){const D=hmsData();if(!D)return '';const L=D.L,it='ITB-'+L.itV,W='white-space:normal;text-align:left;',row=(a,b,c)=>`<tr><td style="${W}min-width:110px">${a}</td><td style="${W}min-width:90px"><b>${c}</b></td><td class="sm" style="${W}min-width:110px">${b}</td></tr>`;
 const hd='<tr><th style="text-align:left">Isian HEC-HMS</th><th style="text-align:left">Nilai</th><th style="text-align:left">Keterangan</th></tr>';
 return `<h2>Isian HEC-HMS</h2><div class="sub kk">Unduh proyeknya lalu buka di HEC-HMS 4.14, atau salin nilainya satu per satu.</div>
 <div class="mt"><button type="button" class="btn pri" id="hmspj">Unduh proyek HEC-HMS (.zip)</button> <button type="button" class="btn" id="hmsdl">Unduh isian (.xlsx)</button> <button type="button" class="btn" id="hmscp">Salin hyetograf</button> <span class="sm" id="hmsst" role="status"></span></div>
 <div class="sm mt norc"><b>Di laptop:</b> <span>ekstrak zip, pilih File lalu Open di HEC-HMS, dan buka berkas .hms.</span></div>
 ${D.warnDt?`<div class="w mt">Lag ${g(D.lagMin,0)} menit terlalu pendek untuk Δt 1 jam; gunakan Δt lebih kecil dan bandingkan debit puncaknya saja.</div>`:''}
 ${lip('hms0','Isi proyek HEC-HMS',`<div class="sc"><table><tr><th style="text-align:left">Bagian</th><th style="text-align:left">Isi</th></tr>
 ${[['Model DAS',D.sub.length>1&&L.sd?'Sub-DAS dengan Muskingum, dan DAS utuh':'DAS utuh'],['HSS','SCS dan Snyder'],['Hujan','Semua kala ulang dan PMF, per jam'],['Aliran dasar','Dibagi ke sub-DAS menurut luas'],['Belum termasuk','Waduk, HSS ITB, dan HSS Nakayasu']].map(r=>`<tr><td style="${W}">${r[0]}</td><td style="${W}">${r[1]}</td></tr>`).join('')}</table></div>
 <div class="sm mt">Snyder diganti SCS pada sub-DAS yang terlalu kecil untuk HEC-HMS; namanya tercatat di BACA-DULU.txt dalam zip.</div>`).replace('class="lip"','class="lip norc"')}
 ${lip('hms1','Basin Model dan Subbasin',`<div class="sc"><table>${hd}
 ${row('Area (KM2)','Luas DAS',g(L.A,2))}
 ${row('Canopy','Intersepsi sudah termasuk dalam Ia','None')}
 ${row('Surface','','None')}
 ${row('Loss','','SCS Curve Number')}
 ${row('Initial Abstraction (MM)','= '+String(+D.K.lam.toFixed(3)).replace('.',',')+'·S',g(D.Ia,2))}
 ${row('Curve Number',(L.CNe!==L.CN?'AMC III':'AMC II')+(D.CNh!==L.CNe?'; setara S dibatasi AWC':''),g(D.CNh,1))}
 ${row('Impervious (%)','',g(D.K.imp,1))}
 ${row('Transform (HSS SCS)','Graph Type: Standard','SCS Unit Hydrograph')}
 ${row('Lag Time (MIN)','= 0,6·tc',g(D.lagMin,1))}
 ${row('Transform (HSS Snyder)','Snyder Method: Standard','Snyder Unit Hydrograph')}
 ${row('Standard Lag (HR)','= tp',g(L.tp,3))}
 ${row('Peaking Coefficient','= Cp',g(L.Cp,2))}
 ${row('Transform (HSS '+it+', Nakayasu)','Isi dari Ordinat HSS 1 jam (M3/S untuk 1 mm)','User-Specified Unit Hydrograph')}
 ${L.QB&&L.QB.m==='rec'?row('Baseflow','Recession: Initial Type Discharge (M3/S)',g(L.Qb,2))+row('Recession Constant','= k per hari',g(L.QB.k,3))+row('Threshold Type','Ratio To Peak',g(L.QB.r,3)):L.Qb>0?row('Baseflow','Constant Monthly, semua bulan (M3/S)',g(L.Qb,2)):row('Baseflow','','None')}</table></div>`)}
 ${lip('hms2','Meteorologic Model dan Control Specifications',`<div class="sc"><table>${hd}
 ${row('Precipitation','Total Storm Gage = hujan total per jam','Specified Hyetograph')}
 ${row('Time-Series Gage','Manual Entry, Incremental Millimeters','Precipitation Gage')}
 ${row('Time Interval','','1 Hour')}
 ${row('Start Date, Time','',D.tstr(0))}
 ${row('End Date, Time','',D.tstr(D.nEnd))}</table></div>`)}
 ${lip('hms3','Hujan total per jam (mm)',`<div class="sm">Tempel ke tabel Time-Series Gage.</div>
 <div class="sc"><table><tr><th style="text-align:left">Waktu</th><th>Hujan (mm)</th></tr>${L.ord.map((p,i)=>`<tr><td style="text-align:left">${D.tstr(i+1)}</td><td>${g(p,2)}</td></tr>`).join('')}<tr style="font-weight:700"><td style="text-align:left">Jumlah</td><td>${g(L.cp,2)}</td></tr></table></div>`)}
 ${lip('hms4','Ordinat HSS 1 jam (m³/s per 1 mm)',`<div class="sc"><table><tr><th>Jam</th><th>HSS ${it}</th><th>HSS Nakayasu</th></tr>${[...Array(Math.max(L.uhI.length,L.uhK.length)).keys()].map(k=>`<tr><td>${k}</td><td>${g(L.uhI[k]||0,3)}</td><td>${g(L.uhK[k]||0,3)}</td></tr>`).join('')}</table></div>`)}
 ${D.sub.length?lip('hms5','Sub-DAS dan Reach Muskingum',`<div class="sm"><span>Tiap sub-DAS menjadi Subbasin; Lr &gt; 0 diberi Reach Muskingum menuju titik tinjau.</span>${SB.m==='mc'?' <span>K dan X dari Muskingum-Cunge dengan debit acuan HSS SCS.</span>':''}</div>
 <div class="sc"><table><tr><th style="text-align:left">Sub-DAS</th><th>Area (KM2)</th><th>Curve Number</th><th>Initial Abstraction (MM)</th><th>SCS Lag Time (MIN)</th><th>Snyder Standard Lag (HR)</th><th>Muskingum K (HR)</th><th>Muskingum X</th><th>Number of Subreaches</th></tr>
 ${D.sub.map(s=>`<tr><td style="text-align:left">${esc(s.nm)}</td><td>${g(s.A,2)}</td><td>${g(s.cn,1)}</td><td>${g(s.Ia,2)}</td><td>${g(s.lag,1)}</td><td>${g(s.tp,3)}</td><td>${s.K>0?g(s.K,2):'-'}</td><td>${s.K>0?g(s.X,2):'-'}</td><td>${s.K>0?s.n:'-'}</td></tr>`).join('')}</table></div>`):''}
 ${lip('hms6','Hasil aplikasi untuk dibandingkan',`<div class="sc"><table><tr><th style="text-align:left">HSS</th><th>Qp (m³/s)</th><th>Waktu puncak</th></tr>
 ${[['SCS'+(L.shS==='hms'?' (setara HEC-HMS)':L.shS==='curv'?' (kurvilinier)':' (segitiga)'),L.mS,L.tS],['Snyder'+(L.shN==='hms'?' (setara HEC-HMS)':''),L.mN,L.tN],[it,L.mI,L.tI],['Nakayasu',L.mK,L.tK]].map(r=>`<tr><td style="text-align:left">${r[0]}</td><td>${g(r[1],1)}</td><td>${D.tstr(r[2])}</td></tr>`).join('')}</table></div>`)}
 ${rinci('<b>Langkah waktu:</b> gunakan Δt 1 jam di HEC-HMS 4.x dengan satuan Metric agar sama dengan aplikasi.','<b>HSS SCS dan Snyder:</b> centang “Setara HEC-HMS” di tab 5, karena HEC-HMS menggunakan kurva SCS tak berdimensi (PRF 484) dan membentuk Snyder dari model Clark.','<b>Hujan:</b> isikan hujan total, bukan hujan efektif, karena HEC-HMS menghitung sendiri kehilangan SCS-CN.')}`}
function hmsBook(){const D=hmsData();if(!D||typeof XLSX==='undefined')return null;const L=D.L,it='ITB-'+L.itV,r=v=>isFinite(v)?+(+v).toFixed(4):'';
 const wb=XLSX.utils.book_new(),add=(n,a,w)=>{const ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=(w||a[0].map(()=>22)).map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,ws,n)};
 add('Subbasin',[['Komponen','Isian HEC-HMS','Nilai','Satuan'],['Area','Area',r(L.A),'KM2'],['Canopy','None','',''],['Surface','None','',''],['Loss','SCS Curve Number: Initial Abstraction',r(D.Ia),'MM'],['Loss','Curve Number',r(D.CNh),''],['Loss','Impervious',r(D.K.imp),'%'],
  ['Transform SCS','SCS Unit Hydrograph, Graph Type Standard: Lag Time',r(D.lagMin),'MIN'],['Transform Snyder','Snyder Unit Hydrograph, Method Standard: Standard Lag',r(L.tp),'HR'],['Transform Snyder','Peaking Coefficient',r(L.Cp),''],
  ['Transform '+it+' / Nakayasu','User-Specified Unit Hydrograph (lembar UH)','',''],...(L.QB&&L.QB.m==='rec'?[['Baseflow','Recession: Initial Type Discharge, Initial Discharge',r(L.Qb),'M3/S'],['Baseflow','Recession Constant',r(L.QB.k),''],['Baseflow','Threshold Type Ratio To Peak: Ratio',r(L.QB.r),'']]:[['Baseflow',L.Qb>0?'Constant Monthly':'None',L.Qb>0?r(L.Qb):'',L.Qb>0?'M3/S':'']]),
  ['Control','Start','01Jan2000, 00:00',''],['Control','End',D.tstr(D.nEnd),''],['Control','Time Interval','1 Hour',''],['Meteorologic','Specified Hyetograph; gage Manual Entry, Incremental Millimeters, 1 Hour','','']],[24,58,18,8]);
 add('Hyetograf',[['Waktu','Hujan total (mm)'],...L.ord.map((p,i)=>[D.tstr(i+1),r(p)])],[20,16]);
 add('UH',[['Jam','HSS '+it+' (M3/S per 1 mm)','HSS Nakayasu (M3/S per 1 mm)'],...[...Array(Math.max(L.uhI.length,L.uhK.length)).keys()].map(k=>[k,r(L.uhI[k]||0),r(L.uhK[k]||0)])],[8,28,28]);
 if(D.sub.length)add('Sub-DAS',[['Sub-DAS','Area (KM2)','Curve Number','Initial Abstraction (MM)','SCS Lag Time (MIN)','Snyder Standard Lag (HR)','Peaking Coefficient','Muskingum K (HR)','Muskingum X','Number of Subreaches'],...D.sub.map(s=>[s.nm,r(s.A),r(s.cn),r(s.Ia),r(s.lag),r(s.tp),r(s.Cp),s.K>0?r(s.K):'',s.K>0?r(s.X):'',s.K>0?s.n:''])]);
 add('Hasil aplikasi',[['HSS','Qp (m3/s)','Waktu puncak','Jam ke-'],['SCS '+(L.shS==='hms'?'setara HEC-HMS':L.shS==='curv'?'kurvilinier':'segitiga'),r(L.mS),D.tstr(L.tS),L.tS],['Snyder'+(L.shN==='hms'?' (setara HEC-HMS)':''),r(L.mN),D.tstr(L.tN),L.tN],[it,r(L.mI),D.tstr(L.tI),L.tI],['Nakayasu',r(L.mK),D.tstr(L.tK),L.tK],[],['Waktu','Q SCS','Q Snyder','Q '+it,'Q Nakayasu'],...L.ts.map(t=>[D.tstr(t),r(L.qS[t]),r(L.qN[t]),r(L.qI[t]),r(L.qK[t])])],[20,14,18,14,14]);
 return wb}
const namaPj=()=>{const pj=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();return pj&&pj.name?pj.name:'DAS Way Apu (contoh)'};
function namaHms(){const t=new Date(),p=n=>String(n).padStart(2,'0');
 const nm=String(namaPj()).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'Pekerjaan';
 return `isian_HEC-HMS_${nm}_${t.getFullYear()}-${p(t.getMonth()+1)}-${p(t.getDate())}.xlsx`}
async function proyekHms(){const X=window.HidroProyekHms,B=LAST&&X.bahan(LAST);if(!B)return null;B.nama=namaPj().replace(/\s*\(contoh\)\s*$/,'');const r=X.buat(B);r.blob=await X.zip(r.nama,r.berkas);r.file=r.nama+'_HEC-HMS.zip';return r}
let TM=0;function re(){clearTimeout(TM);TM=setTimeout(()=>{const el=document.getElementById('hmsbox');if(el&&el.isConnected){try{isiUlang(el,hmsCard())}catch(err){console.error(err)}}},60)}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#hmsdl,#hmscp,#hmspj');if(!b)return;const st=document.getElementById('hmsst'),say=t=>{if(st)st.textContent=t},simpanOk=n=>{if(st)st.innerHTML='<span>Tersimpan:</span> <span class="notr">'+esc(n)+'</span>'};
 if(b.id==='hmscp'){const L=LAST;if(!L)return;const txt=L.ord.map(p=>p.toFixed(2)).join('\n');try{await navigator.clipboard.writeText(txt);say('Hyetograf disalin ('+L.ord.length+' jam).')}catch(_){say('Gagal menyalin. Gunakan tombol unduh.')}return}
 if(b.id==='hmspj'){b.disabled=true;say('Menyiapkan proyek…');try{const r=await proyekHms();if(!r){say('Hidrograf belum dapat dihitung, periksa parameter DAS.');return}const d=typeof claude!=='undefined'?await claude.use('downloads'):null;if(!d){say('Unduhan tidak tersedia di tampilan ini.');return}await d.save({filename:r.file,data:r.blob});simpanOk(r.file)}catch(err){say(err&&err.code==='declined'?'Penyimpanan dibatalkan.':'Gagal menyimpan'+(err&&err.message?': '+err.message:'.'))}finally{b.disabled=false}return}
 try{await HidroXlsx()}catch(err){say(err.message);return}const wb=hmsBook();if(!wb){say('Pustaka Excel belum dimuat.');return}const name=namaHms();
 try{const d=typeof claude!=='undefined'?await claude.use('downloads'):null;if(!d){say('Unduhan tidak tersedia di tampilan ini.');return}
  await d.save({filename:name,data:new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})])});simpanOk(name)}catch(err){say(err&&err.code==='declined'?'Penyimpanan dibatalkan.':'Gagal menyimpan'+(err&&err.message?': '+err.message:'.'))}});
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#sbbox,#sbhasil'))re()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#sbreset'))re()});
(function mount(){const o=document.getElementById('out');if(!o)return;if(!document.getElementById('hmsbox')){(document.getElementById('p3')||o.parentNode).insertAdjacentHTML('beforeend','<div class="card" id="hmsbox"></div>')/* di tab 11 bersama berkas unduhan (Des 2026) */}re();
 new MutationObserver(()=>re()).observe(o,{childList:true})})();
window.HidroHms={data:hmsData,alur:hmsAlur,proyek:proyekHms,book:hmsBook,nama:namaHms};
})();
