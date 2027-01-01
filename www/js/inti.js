// ===== Pusat impor data (1.1) dengan indikator status =====
const IMP={gpm:null,st:null,kml:''};
const HICO={jauh:'<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="10" fill="#b45309"/><path d="M12 6.8v6.4M12 16.8v.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',ok:'<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="10" fill="#16a34a"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 bad:'<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="10" fill="#dc2626"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
 none:'<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.5" fill="none" stroke="#9ca3af" stroke-width="1.6" stroke-dasharray="3 2.4"/><path d="M8 12h8" stroke="#9ca3af" stroke-width="2" stroke-linecap="round"/></svg>',
 def:'<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.5" fill="none" stroke="#9ca3af" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#9ca3af"/></svg>',
 busy:'<svg viewBox="0 0 24 24" width="22" height="22" class="hspin"><circle cx="12" cy="12" r="9" fill="none" stroke="#93c5fd" stroke-width="3"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/></svg>'};
const HUB=[{k:'gpm',t:'Data hujan GPM',n:'wajib',f:'Excel/CSV',u:'semua langkah',inp:'<input type="file" id="fl" accept=".xlsx,.xls,.csv">',x:HidroTemplate.tombol('gpm')+'<button type="button" class="btn sg" id="rst">Pakai data contoh</button>'},
 {k:'st',t:'Data stasiun hujan',n:'untuk koreksi bias',f:'Excel/CSV',u:'tab 2',inp:'<input type="file" id="fg" accept=".xlsx,.xls,.csv">',x:HidroTemplate.tombol('st')+'<button type="button" class="btn sg" id="rg2">Pakai data contoh</button>'},
 {k:'kml',t:'Sub-DAS',n:'wajib, atau isi Batas DAS',f:'KML/KMZ',u:'tab 3, 5, 6, 10',inp:'<input type="file" id="kml" aria-label="Berkas sub-DAS" accept=".kml,.kmz,.xml" multiple>'},
 {k:'kmldas',t:'Batas DAS',n:'wajib bila tanpa sub-DAS',f:'KML/KMZ',u:'tab 3, 10',inp:'<input type="file" id="kmldas" aria-label="Berkas batas DAS" accept=".kml,.kmz,.xml" multiple>',x:()=>HidroBatas.hapus('kmldas')},
 {k:'kmlriv',t:'Sungai',n:'untuk L, Lc, dan S',f:'KML/KMZ',u:'tab 3, 5, 6, 10',inp:'<input type="file" id="kmlriv" aria-label="Berkas sungai" accept=".kml,.kmz,.xml" multiple>',x:()=>HidroBatas.hapus('kmlriv')},
 {k:'dem',t:'DEM (elevasi)',n:'opsional',f:'GeoTIFF/ASCII grid',u:'tab 3, 10',inp:'<input type="file" id="dem" accept=".tif,.tiff,.asc,.txt">',x:()=>`<select id="demmax" title="Ukuran maksimum DEM hasil potong (pilih sebelum impor)" aria-label="Ukuran maksimum DEM">${[300,600,1000,1500].map(v=>`<option value="${v}"${PG.demMax==v?' selected':''}>maks. ${v} × ${v} sel${v==600?' (disarankan)':''}</option>`).join('')}</select>`},
 {k:'lc',t:'Tutupan lahan',n:'opsional, untuk CN',f:'KML/KMZ atau shapefile dalam ZIP',u:'tab 3, 5, 10',inp:'<input type="file" id="lcf" multiple accept=".kml,.kmz,.zip,.shp,.dbf,.prj,.cpg,.shx,.json">'},
 {k:'soil',t:'Jenis tanah',n:'opsional, untuk CN',f:'KML/KMZ atau shapefile dalam ZIP',u:'tab 3, 5, 10',inp:'<input type="file" id="soilf" multiple accept=".kml,.kmz,.zip,.shp,.dbf,.prj,.cpg,.shx,.json">'}];
function impStat(k){if(k==='hr')return hrStat();if(k==='gb')return HidroTemplateGeometri.status();if(k==='hb')return HidroGenanganAsal.status();if(k==='ps')return HidroPenampangKartu.status();
 if(k==='gpm'){if(IMP.gpm&&IMP.gpm.bad)return{s:'bad',t:IMP.gpm.t};return{s:!GPMALL.length?'none':/\(bawaan\)/.test(SRC)?'def':'ok',t:(/\(bawaan\)/.test(SRC)?'Data contoh (bawaan)':esc(SRC))+' · '+GPMALL.length+' titik GPM, '+YR[0]+'–'+YR[1]}}
 if(k==='st'){if(IMP.st&&IMP.st.busy)return{s:'busy',t:'Membaca berkas…'};if(IMP.st&&IMP.st.bad)return{s:'bad',t:IMP.st.t};return GSALL.length?{s:IMP.st&&IMP.st.f?'ok':'def',t:(IMP.st&&IMP.st.f?esc(IMP.st.f):'Data contoh (bawaan)')+' · '+GSALL.length+' stasiun'}:{s:'none',t:'Belum ada'}}
 if(k in HidroBatas.ID)return HidroBatas.status(k);
 if(k==='dem'){const m=PG.demMsg||'';if(/^Memproses/.test(m))return{s:'busy',t:m};if(/^Gagal/.test(m))return{s:'bad',t:m};return PG.dem?{s:'ok',t:esc(PG.dem.name)+' · '+PG.dem.nx+' × '+PG.dem.ny+' sel'}:HidroDemPerangkat.kurang('dem')?{s:'jauh',t:HidroDemPerangkat.ket('dem')}:{s:'none',t:'Belum ada'}}
 const m=PG[k+'Msg']||'',L=PG[k];if(/^Membaca/.test(m))return{s:'busy',t:m};if(/^Gagal/.test(m))return{s:'bad',t:m};return L?{s:'ok',t:esc(L.file)+' · '+L.lyrs[L.li].feats.length.toLocaleString(LOC)+' poligon'}:{s:'none',t:'Belum ada'}}
const HUBLBL={def:'Menggunakan data bawaan (belum ada berkas diunggah)',ok:'Berhasil dibaca',bad:'Gagal dibaca',none:'Belum diimpor',jauh:'Berkas ada di perangkat lain',busy:'Sedang dibaca'};
// berkas wajib tampil lebih dulu; berkas tambahan dilipat dan buka/tutupnya diingat selama sesi (terbuka sendiri bila ada yang gagal dibaca)
const HUBW=['gpm','kml','kmldas','kmlriv'];let HUBO=null;
const hubBaris=r=>{const S=impStat(r.k);const i=S.s==='ok'?S.t.indexOf(' · '):-1,st=i>0?`<span class="hubfn" title="${S.t.slice(0,i)}">${S.t.slice(0,i)}</span><span class="hubd">${S.t.slice(i+3)}</span>`:S.t;return `<div class="hubr ${S.s}" data-hub="${r.k}"><div class="hubi" title="${HUBLBL[S.s]}" role="img" aria-label="${HUBLBL[S.s]}">${HICO[S.s]}</div><div class="hubm"><div class="hubh"><b>${r.t}</b><span class="hubn">${r.n}</span></div><div class="sm hubf">${r.f} · digunakan di ${r.u}</div><div class="hubs">${st}</div></div><div class="hubc">${r.inp}${typeof r.x==='function'?r.x():(r.x||'')}</div></div>`};
function hubRender(){const el=document.getElementById('hub');if(!el)return;try{const W=HUB.filter(r=>HUBW.includes(r.k)),O=HUB.filter(r=>!HUBW.includes(r.k)),st=O.map(r=>impStat(r.k).s),ada=st.filter(s=>s==='ok'||s==='def').length,gagal=st.includes('bad')||st.includes('jauh');
  el.innerHTML=`<div class="hub">${W.map(hubBaris).join('')}</div>${HidroTemplate.pesan()}${HidroBatas.pesan()}<details class="nrc hubo"${gagal||HUBO?' open':''}><summary><span>Data tambahan (opsional)</span> <span class="hubo-n">${ada} dari ${O.length} terisi</span></summary><div><div class="hub">${O.map(hubBaris).join('')}</div></div></details>`}catch(_){return}
 if(window.subInfo)subInfo();
 const fl=document.getElementById('fl');if(fl&&typeof HUBFL==='function')fl.onchange=HUBFL;const rs=document.getElementById('rst');if(rs&&typeof HUBRST==='function')rs.onclick=HUBRST}
function hubTag(k,short){let S;try{S=impStat(k)}catch(_){S={s:'none',t:''}}const t=S.s==='jauh'?'<span>DEM ada di perangkat lain.</span>':short&&(S.s==='ok'||S.s==='def')&&S.t.includes(' · ')?S.t.split(' · ').pop():S.t;return `<div class="hubt ${S.s}"><span class="hubi">${HICO[S.s]}</span><span class="hubx"><small>${t}</small></span><small class="hubg"><span>Diimpor di</span> <span class="notr">1.1</span></small></div>`}
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('hubo'))HUBO=d.open},true);
document.addEventListener('change',e=>{const el=e.target;if(!el.closest||!el.closest('#hub')||el.type!=='file'||!el.files.length)return;
 const row=el.closest('.hubr');if(row){row.className='hubr busy';const i=row.querySelector('.hubi');if(i)i.innerHTML=HICO.busy;const s=row.querySelector('.hubs');if(s)s.textContent='Sedang membaca '+[...el.files].map(f=>f.name).join(', ')+'…'}
 if(/^kml(das|riv)?$/.test(el.id))IMP[el.id]=[...el.files].map(f=>f.name).join(', ');
 if(el.id==='fg'){const fl=el.files[0];IMP.st={busy:1};HidroTemplate.catat('st',null);readSeries(fl,(S,par,crd,tpl)=>{try{if(tpl&&tpl.jenis!=='st')throw new Error('Ini template GPM. Impor di baris Data hujan GPM.');const n=applyStations(S);HidroTemplate.catat('st',tpl);IMP.st={f:fl.name};BCMSG='<div class="ok">Berhasil membaca '+n+' stasiun dari '+esc(fl.name)+'.</div>';refreshAll()}catch(er){IMP.st={bad:1,t:esc(er.message)};BCMSG='<div class="er">'+esc(er.message)+'</div>';renderBC()}hubRender()},m=>{IMP.st={bad:1,t:esc(m)};BCMSG='<div class="er">'+esc(m)+'</div>';renderBC();hubRender()})}},true);
document.addEventListener('click',e=>{if(e.target.id!=='rg2')return;GSALL=mkSeries(RAW.gs);BC.off={};bcCompute();IMP.st=null;HidroTemplate.catat('st',null);BCMSG='<div class="ok">Ground station contoh dipulihkan.</div>';refreshAll();hubRender()});

let HUBFL=null,HUBRST=null;
$('#imp').innerHTML=`<div class="card"><h2>Impor data</h2><div class="sub kk">Pilih data hujan GPM dan batas DAS untuk memulai.</div><div id="hub"></div><div id="st"></div>
<details class="nrc rin"><summary>Format berkas</summary><div><ul><li><b>GPM:</b> .xlsx atau .csv dengan kolom tanggal dan satu kolom per titik GPM; satu sheet per titik dan unduhan Giovanni juga dikenali. Sel kosong berarti tidak ada data.</li><li><b>Stasiun:</b> kolom selain “GPM …” dibaca sebagai stasiun hujan.</li><li><b>Sheet DAS (opsional):</b> pasangan nama dan nilai A, L, S, Lc, CN, Ct, Cp, F, Td.</li></ul></div></details></div>`;
const msg=(h,bad)=>{IMP.gpm=bad?{bad:1,t:h}:null;setTimeout(hubRender,0);$('#st').innerHTML='<div class="'+(bad?'er':'ok')+'">'+h+'</div>'};
HUBFL=e=>{const fl=e.target.files[0];if(!fl)return;HidroTemplate.catat('gpm',null);readSeries(fl,(S,par,crd,tpl)=>{try{if(tpl&&tpl.jenis!=='gpm')throw new Error('Ini template stasiun hujan. Impor di baris Data stasiun hujan.');const x=applyGPM(S,fl.name);HidroTemplate.catat('gpm',tpl);let pn='';
  if(par){const mp={a:'A',l:'L',s:'S',lc:'Lc',cn:'CN',ct:'Ct',cp:'Cp',f:'F',n:'N',td:'Td'},ok=[];par.forEach(r=>{const k=mp[String(r&&r[0]||'').trim().toLowerCase()],v=r&&NUM(r[1]);if(k&&!isNaN(v)){$('#i'+k).value=v;ok.push(k)}});pn=' Parameter DAS terisi: '+(ok.includes('Ct')&&($('#iTpN').value='ct'),ok.join(', ')||'tidak ada yang cocok')+'.'}
  const G=GPMALL,cf=tpl?tpl.koor:readCoords(G,crd),bw=tpl?{}:GPMB;/* titik template tanpa koordinat tidak memakai koordinat contoh */G.forEach(s=>{if(cf[s.name])PG.coords[s.name]=cf[s.name];else if(bw[s.name])PG.coords[s.name]=mkC(...bw[s.name]);else delete PG.coords[s.name]});PG.msg='';const nc=G.filter(s=>cf[s.name]).length,nd=G.filter(s=>!cf[s.name]&&bw[s.name]).length,nm=G.length-nc-nd;
  render();calc();renderExp();renderBC();try{pgRender(true)}catch(_){}msg('Berhasil: '+x.g+' titik GPM, '+f(R.nd,0)+' hari, '+R.am.length+' tahun'+(x.o?'; '+x.o+' stasiun ikut terbaca dari file yang sama':'')+'.'+pn+' Batas sel grid (tab 3, Hujan wilayah): '+(nc?nc+' dibaca dari file':'')+(nc&&nd?', ':'')+(nd?nd+' menggunakan nilai bawaan (nama sama)':'')+(nm?(nc||nd?', ':'')+nm+' belum ada koordinatnya, '+(tpl?'isi di sheet Koordinat pada template lalu impor lagi':'isi manual di tab 3 atau tambahkan sheet bernama Grid (kolom: nama, bujur barat, lintang selatan, bujur timur, lintang utara)'):'')+'.',0)}catch(er){msg(er.message,1)}},m=>msg(m,1))};
HUBRST=()=>{HidroTemplate.catat('gpm',null);GPMALL=mkSeries(RAW.gpm);GSALL=mkSeries(RAW.gs);SRC='GPM_mentah_dan_Ground_Station.xlsx (bawaan)';YR=yearsOf(GPMALL);BC.use=false;BC.off={};bcCompute();R=computeR();PG.coords=Object.fromEntries(Object.entries(GPMB).map(([k,v])=>[k,mkC(...v)]));render();calc();renderExp();renderBC();try{pgRender()}catch(_){}$('#st').innerHTML='';$('#fl').value='';IMP.gpm=null;hubRender()};setTimeout(hubRender,0);
// pekerjaan akan dipulihkan: gambar awal data contoh ditahan (tahan.js), dijalankan sekali setelah berkas pekerjaan dibaca
if(window.HidroTahan)HidroTahan.awal();
YR=yearsOf(GPMALL);bcCompute();R=computeR();render();renderExp();if($('#p4').classList.contains('hid'))window.__bcPend=1;else renderBC();


// ===== Peta DAS, poligon Thiessen, Isohyet =====
const nrmK=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const parea=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a)/2};

PG.iv=PG.iv||'design';
const ICO={plus:'<path d="M8 3v10M3 8h10"/>',minus:'<path d="M3 8h10"/>',full:'<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>',awal:'<path d="M3 8a5 5 0 1 0 1.6-3.7L3 5.8M3 2.6v3.2h3.2"/>',zoom:'<circle cx="7"cy="7" r="4.5"/><path d="M10.5 10.5 14 14M5 7h4M7 5v4"/>'};
const ico=(k,t)=>`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">${ICO[k]}</svg>`;
// Batas luar DAS = tepi sub-DAS yang tidak dipakai bersama (tepi bersama saling meniadakan); dipakai lapisan "Batas DAS"
const SBW='#be123c';let DLC=null;
// ===== Plotting peta (layout cetak A4/A3) =====
PG.pl=PG.pl||{paper:'A4',ori:'L',title:'Peta DAS Way Apu',sub:'',lv:null,dpi:200,das:'DAS Way Apu',base:'satelit'};PG.luar='abu';// peta dasar dan warna di luar batas DAS (peta-dasar.js)
const fnSafe=t=>String(t).replace(/[()\[\],;:\/\\'"&#%+]+/g,' ').replace(/\s*-\s*/g,'-').trim().replace(/\s+/g,'-').replace(/-{2,}/g,'-');
;
const PAL={tx:'#111827',mu:'#6b7280',sf:'#ffffff',bd:'#d1d5db',glb:'#e5e7eb',c1:'#2563eb',c2:'#ea580c',c3:'#16a34a',bg:'#ffffff',gl:'#f3f4f6',gin:'#ffffff'};
const palFix=s=>s.replace(/var\(--([a-z0-9]+)\)/g,(m,k)=>PAL[k]||'#111827');
const nice125=v=>{const p=Math.pow(10,Math.floor(Math.log10(v))),r=v/p;return(r<1.5?1:r<3.5?2:r<7.5?5:10)*p};
const dms=(v,lat)=>{const a=Math.abs(v),d=Math.floor(a+1e-9),mm=(a-d)*60,mi=Math.floor(mm+1e-6),s=Math.round((mm-mi)*60);return `${d}°${String(mi).padStart(2,'0')}'${s?String(s).padStart(2,'0')+'"':''} ${lat?(v<0?'LS':'LU'):(v<0?'BB':'BT')}`};


// ===== Grid teratur, persentase luas sub-DAS terhadap sel GPM, halaman 2 lampiran =====

document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('pgtp'))PG.tpOpen=d.open;const k={selbox:'selOpen',bsubbox:'bsOpen',irisbox:'irOpen',wbbox:'wbOpen'}[d&&d.id];if(k)PG[k]=d.open},true);
document.addEventListener('change',e=>{if(e.target&&(e.target.id==='iM'||e.target.id==='mrM'))setTimeout(pgIkut,0)});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-mruse]'))setTimeout(pgIkut,0)});
// ===== Tutupan lahan, jenis tanah, dan CN (SCS/NRCS TR-55, AMC II) =====
const CNX=[['Badan air (sungai, danau, waduk, tambak, rawa)',98,98,98,98],
// CN Indonesia (Modul 2 BTB 2022 tabel 3.2, Ramadan dkk. 2018) dan kolom ke-6 = % kedap air (tabel 3.3). Ditambah di belakang agar indeks lama tetap.
 ['Indonesia: Permukiman',61,75,83,87,30],['Indonesia: Kebun',57,73,82,86,5],['Indonesia: Rawa',100,100,100,100,100],['Indonesia: Semak belukar',48,67,77,83,5],
 ['Indonesia: Padang rumput / tanah kosong',72,82,87,89,0],['Indonesia: Tanah ladang',66,77,85,89,5],['Indonesia: Air tawar',100,100,100,100,100],['Indonesia: Hutan',57,73,82,86,5],
 ['Indonesia: Sawah irigasi',62,71,78,81,5],['Indonesia: Sawah tadah hujan',72,81,88,91,5],['Indonesia: Pasir darat',72,82,87,89,0]];
const cnImp=i=>{const r=cnRow(i);return r&&r.length>5?r[5]:0},cnIdx=l=>[...CNT,...CNX].findIndex(r=>r[0]===l);
const cnRow=i=>i<CNT.length?CNT[i]:CNX[i-CNT.length],cnLab=()=>[...CNT,...CNX].map(r=>r[0]),HSG=['A','B','C','D'];
let CNVR=0,CNC=null,DSL=null;
const RARMSG='Format RAR tidak didukung. Gunakan ZIP, atau pilih berkas .shp, .dbf, dan .prj sekaligus.';
const cnVal=(q,fd)=>{const v=q.a[fd];return v===undefined||v===null||String(v).trim()===''?'(kosong)':String(v).trim()};
// ---- peta CN (raster tumpang susun, nilai per sel; dipakai Peta DAS, Plotting peta, Globe) ----
const CNR0=40,CNR1=100,CNST=[[0,'#1a9850'],[.25,'#a6d96a'],[.5,'#fee08b'],[.75,'#fdae61'],[1,'#d73027']];
const cnColHex=v=>'#'+cnCol(v).map(x=>x.toString(16).padStart(2,'0')).join('');
// gambar CN (rata-rata blok k×k bila grid besar); at(lon,lat) memberi CN sel terdekat
let CNRC=null;
// ---- peta ----
const LCC=[[/hutan, tutupan baik/i,'#1b6e34'],[/hutan, tutupan sedang/i,'#2f8f46'],[/hutan, tutupan buruk/i,'#69b35f'],[/semak/i,'#9cc75a'],[/kebun/i,'#b9b23d'],[/tanaman semusim/i,'#f1d24c'],[/padang|meadow|ruang terbuka/i,'#d6e58b'],[/badan air/i,'#4aa3df'],[/gundul/i,'#c49a6c'],[/permukiman|pekarangan/i,'#e06c57'],[/komersial|industri|kedap|jalan/i,'#a23b3b']];
const PALX=['#8dd3c7','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5','#bc80bd','#ccebc5','#ffed6f'];
document.addEventListener('change',async e=>{const el=e.target,d=el.dataset||{};
 if(el.id==='lcf'||el.id==='soilf'){const kind=el.id==='lcf'?'lc':'soil',fl=[...el.files];if(!fl.length)return;PG[kind+'Msg']='Membaca berkas…';try{const L=await cnLoad(fl);if(!L){PG[kind]=null;PG[kind+'Msg']='';CNVR++;CNC=null;pgRender();return}PG[kind]=L;PG[kind+'Msg']='';L.field=cnField(kind,L);cnRemap(kind);if(kind==='soil'&&PG.lc)PG.hide.soil=true;if(kind==='lc')PG.hide.lc=false;CNVR++}catch(err){PG[kind+'Msg']='Gagal membaca '+(kind==='lc'?'tutupan lahan':'jenis tanah')+': '+esc(err.message)}pgRender();return}
 if(d.cnm){const L=PG[d.cnm];L.map[d.c]=el.value===''?null:d.cnm==='lc'?+el.value:el.value;if(L.guess)L.guess[d.c]=false;pgRender();return}
 if(d.cnfd){const L=PG[d.cnfd];L.field=el.value;L.map={};cnRemap(d.cnfd);CNVR++;pgRender();return}
 if(d.cnly){const L=PG[d.cnly];L.li=+el.value;L.field=cnField(d.cnly,L);L.map={};cnRemap(d.cnly);CNVR++;pgRender();return}
 if(el.id==='cnslope'){PG.cnSlope=el.checked;pgRender();return}
 if(el.id==='cnref'){PG.cnRef=el.value==='id'?'id':'tr55';const L=PG.lc;if(L){Object.keys(L.map).forEach(c=>{if(L.map[c]===null||(L.guess&&L.guess[c]))delete L.map[c]});cnRemap('lc')}CNVR++;pgRender();return}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cndel],#cnsend,#impsend');if(!b)return;
 if(b.dataset.cndel){PG[b.dataset.cndel]=null;CNVR++;CNC=null;pgRender();return}
 const R=CNC;if(!R||!R.both)return;if(b.id==='impsend'){const ac=R.cmb.reduce((a,o)=>a+o.area,0),ki=ac>0?R.cmb.reduce((a,o)=>a+(o.imp||0)*o.area,0)/ac:0,el=$('#iImp');if(el){el.value=+ki.toFixed(1);el.dispatchEvent(new Event('change',{bubbles:true}));calc()}return}const v=R.slope?R.tot.cns:R.tot.cn;if(!isFinite(v))return;const el=$('#iCN');if(el){el.value=+v.toFixed(1);calc();const m=$('#cnmsg');if(m)m.textContent='CN DAS = '+f(v,1)+' digunakan.'}});

// ===== Laporan hasil analisa (Word .docx dan PDF) =====
const DPIO=[['150','150 DPI · layar (berkas kecil)'],['200','200 DPI · cetak biasa'],['300','300 DPI · cetak tajam (disarankan untuk dicetak)'],['400','400 DPI · cetak sangat tajam (berkas besar)']];
const RP={title:'',auth:'',inst:'',mail:'',msg:'',busy:false};
document.addEventListener('input',e=>{const id=e.target.id;if(id==='rpk')RP.kop=e.target.value;else if(id==='rpte')RP.titleEn=e.target.value});
const RPREF={worldcover:'Zanaga, D., Van De Kerchove, R., Daems, D., De Keersmaecker, W., Brockmann, C., Kirches, G., dkk. (2022). *ESA WorldCover 10 m 2021 v200*. Zenodo. https://doi.org/10.5281/zenodo.7254221 (© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium; CC BY 4.0).',hysogs:'Ross, C. W., Prihodko, L., Anchang, J. Y., Kumar, S. S., Ji, W., & Hanan, N. P. (2018). HYSOGs250m, global gridded hydrologic soil groups for curve-number-based runoff modeling. *Scientific Data*, 5, 180091. https://doi.org/10.3334/ORNLDAAC/1566',gupta:'Gupta, H. V., Kling, H., Yilmaz, K. K., & Martinez, G. F. (2009). Decomposition of the mean squared error and NSE performance criteria: Implications for improving hydrological modelling. *Journal of Hydrology*, 377(1–2), 80–91.',thiessen:'Thiessen, A. H. (1911). Precipitation averages for large areas. *Monthly Weather Review*, 39(7), 1082–1084.',barnes:'Barnes, R., Lehman, C., & Mulla, D. (2014). Priority-flood: An optimal depression-filling and watershed-labeling algorithm for digital elevation models. *Computers & Geosciences*, 62, 117–127.',ocallaghan:'O’Callaghan, J. F., & Mark, D. M. (1984). The extraction of drainage networks from digital elevation data. *Computer Vision, Graphics, and Image Processing*, 28(3), 323–344.',chow:'Chow, V. T., Maidment, D. R., & Mays, L. W. (1988). *Applied hydrology*. New York: McGraw-Hill.',
 huff19:'Huffman, G. J., Stocker, E. F., Bolvin, D. T., Nelkin, E. J., & Tan, J. (2023). *GPM IMERG final precipitation L3 1 day 0.1 degree x 0.1 degree V07*. Greenbelt, MD: NASA Goddard Earth Sciences Data and Information Services Center.',
 iacwd:'Interagency Advisory Committee on Water Data. (1982). *Guidelines for determining flood flow frequency* (Bulletin 17B). Reston, VA: U.S. Geological Survey.',
 nata:'Natakusumah, D. K., Hatmoko, W., & Harlan, D. (2011). Prosedur umum perhitungan hidrograf satuan sintetis dengan cara ITB dan beberapa contoh penerapannya. *Jurnal Teknik Sipil, 18*(3), 251–291.',
 snyder:'Snyder, F. F. (1938). Synthetic unit-graphs. *Transactions, American Geophysical Union, 19*(1), 447–454.',
 sosro:'Sosrodarsono, S., & Takeda, K. (1977). *Hidrologi untuk pengairan*. Jakarta: Pradnya Paramita.',
 nrcs04:'USDA-NRCS. (2004). *National engineering handbook, Part 630 hydrology, Chapter 10: Estimation of direct runoff from storm rainfall*. Washington, DC: United States Department of Agriculture.',
 nrcs07:'USDA-NRCS. (2007). *National engineering handbook, Part 630 hydrology, Chapter 16: Hydrographs*. Washington, DC: United States Department of Agriculture.',
 nrcs10:'USDA-NRCS. (2010). *National engineering handbook, Part 630 hydrology, Chapter 15: Time of concentration*. Washington, DC: United States Department of Agriculture.',
 allen:'Allen, R. G., Pereira, L. S., Raes, D., & Smith, M. (1998). *Crop evapotranspiration: Guidelines for computing crop water requirements* (FAO Irrigation and Drainage Paper 56). Rome: FAO.',
 nreca:'Crawford, N. H., & Thurin, S. M. (1981). *Hydrologic estimates for small hydroelectric projects*. Washington, DC: National Rural Electric Cooperative Association (NRECA).',
 mock:'Mock, F. J. (1973). *Land capability appraisal Indonesia: Water availability appraisal*. Bogor: FAO/UNDP.',
 gud:'Gudmundsson, L., Bremnes, J. B., Haugen, J. E., & Engen-Skaugen, T. (2012). Technical note: Downscaling RCM precipitation to the station scale using statistical transformations. *Hydrology and Earth System Sciences, 16*(9), 3383–3390.',
 soemarto:'Soemarto, C. D. (1987). *Hidrologi teknik*. Surabaya: Usaha Nasional.',
 efron:'Efron, B., & Tibshirani, R. J. (1993). *An introduction to the bootstrap*. New York: Chapman & Hall.',
 kirpich:'Kirpich, Z. P. (1940). Time of concentration of small agricultural watersheds. *Civil Engineering, 10*(6), 362.',
 pilgrim:'Pilgrim, D. H., & Cordery, I. (1993). Flood runoff. Dalam D. R. Maidment (Ed.), *Handbook of hydrology* (Bab 9). New York: McGraw-Hill.',
 buishand:'Buishand, T. A. (1982). Some methods for testing the homogeneity of rainfall records. *Journal of Hydrology, 58*(1–2), 11–27.',
 huff67:'Huff, F. A. (1967). Time distribution of rainfall in heavy storms. *Water Resources Research, 3*(4), 1007–1019.',
 leclerc:'Leclerc, G., & Schaake, J. C. (1972). *Derivation of hydrologic frequency curves* (Report 142). Cambridge, MA: Massachusetts Institute of Technology.',
 moriasi:'Moriasi, D. N., Arnold, J. G., Van Liew, M. W., Bingner, R. L., Harmel, R. D., & Veith, T. L. (2007). Model evaluation guidelines for systematic quantification of accuracy in watershed simulations. *Transactions of the ASABE, 50*(3), 885–900.',
 nash:'Nash, J. E., & Sutcliffe, J. V. (1970). River flow forecasting through conceptual models part I — A discussion of principles. *Journal of Hydrology, 10*(3), 282–290.',
 mann:'Mann, H. B. (1945). Nonparametric tests against trend. *Econometrica, 13*(3), 245–259.',
 hosking:'Hosking, J. R. M., & Wallis, J. R. (1997). *Regional frequency analysis: An approach based on L-moments*. Cambridge: Cambridge University Press.',
 sni2415:'Badan Standardisasi Nasional. (2016). *SNI 2415:2016 Tata cara perhitungan debit banjir rencana*. Jakarta: BSN.',
 bell76:'Bell, F. C. (1976). *The areal reduction factor in rainfall frequency estimation* (Report No. 35). Wallingford: Institute of Hydrology.',
 arr19:'Ball, J., Babister, M., Nathan, R., Weeks, W., Weinmann, E., Retallick, M., & Testoni, I. (Eds.). (2019). *Australian rainfall and runoff: A guide to flood estimation*, Buku 2 Bab 4: Areal reduction factors. Canberra: Commonwealth of Australia (Geoscience Australia).',
 wmo:'World Meteorological Organization. (2009). *Manual on estimation of probable maximum precipitation (PMP)* (WMO-No. 1045). Geneva: WMO.',
 scs86:'USDA-SCS. (1986). *Urban hydrology for small watersheds* (Technical Release 55). Washington, DC: United States Department of Agriculture.',
 triat:'Triatmodjo, B. (2008). *Hidrologi terapan*. Yogyakarta: Beta Offset.',
 soewarno:'Soewarno. (1995). *Hidrologi: Aplikasi metode statistik untuk analisa data*. Bandung: Nova.'};
Object.assign(RPREF,{stephens74:'Stephens, M. A. (1974). EDF statistics for goodness of fit and some comparisons. *Journal of the American Statistical Association, 69*(347), 730–737.',
 filliben:'Filliben, J. J. (1975). The probability plot correlation coefficient test for normality. *Technometrics, 17*(1), 111–117.',
 vogel86:'Vogel, R. M. (1986). The probability plot correlation coefficient test for the normal, lognormal, and Gumbel distributional hypotheses. *Water Resources Research, 22*(4), 587–590.',
 stute93:'Stute, W., Gonzáles Manteiga, W., & Presedo Quindimil, M. (1993). Bootstrap based goodness-of-fit-tests. *Metrika, 40*(1), 243–256.',
 cohn13:'Cohn, T. A., England, J. F., Berenbrock, C. E., Mason, R. R., Stedinger, J. R., & Lamontagne, J. R. (2013). A generalized Grubbs-Beck test statistic for detecting multiple potentially influential low outliers in flood series. *Water Resources Research, 49*(8), 5047–5058.',
 england19:'England, J. F., Jr., Cohn, T. A., Faber, B. A., Stedinger, J. R., Thomas, W. O., Jr., Veilleux, A. G., Kiang, J. E., & Mason, R. R., Jr. (2019). *Guidelines for determining flood flow frequency: Bulletin 17C* (Techniques and Methods 4-B5). Reston, VA: U.S. Geological Survey.'});
Object.assign(RPREF,{pettitt:'Pettitt, A. N. (1979). A non-parametric approach to the change-point problem. *Journal of the Royal Statistical Society, Series C (Applied Statistics), 28*(2), 126–135.',
 alex:'Alexandersson, H. (1986). A homogeneity test applied to precipitation data. *Journal of Climatology, 6*(6), 661–675.',
 lillie:'Lilliefors, H. W. (1967). On the Kolmogorov-Smirnov test for normality with mean and variance unknown. *Journal of the American Statistical Association, 62*(318), 399–402.',
 akaike:'Akaike, H. (1974). A new look at the statistical model identification. *IEEE Transactions on Automatic Control, 19*(6), 716–723.',
 schwarz:'Schwarz, G. (1978). Estimating the dimension of a model. *The Annals of Statistics, 6*(2), 461–464.',
 green:'Green, W. H., & Ampt, G. A. (1911). Studies on soil physics, part I: The flow of air and water through soils. *The Journal of Agricultural Science, 4*(1), 1–24.',
 rawls:'Rawls, W. J., Brakensiek, D. L., & Miller, N. (1983). Green-Ampt infiltration parameters from soils data. *Journal of Hydraulic Engineering, 109*(1), 62–70.',
 kerby:'Kerby, W. S. (1959). Time of concentration for overland flow. *Civil Engineering, 29*(3), 174.',
 sriharto:'Sri Harto, B. (1993). *Analisis hidrologi*. Jakarta: Gramedia Pustaka Utama.',
 giuh:'Rodríguez-Iturbe, I., & Valdés, J. B. (1979). The geomorphologic structure of hydrologic response. *Water Resources Research, 15*(6), 1409–1420.',
 bmkg:'Badan Meteorologi, Klimatologi, dan Geofisika. (2026). *Pemutakhiran prediksi musim hujan 2026/2027 di Indonesia*. Jakarta: BMKG.'});
document.addEventListener('input',e=>{const id=e.target.id;if(id==='rpt')RP.title=e.target.value;else if(id==='rpa')RP.auth=e.target.value;else if(id==='rpi')RP.inst=e.target.value;else if(id==='rpm')RP.mail=e.target.value});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-rp]');if(!b||RP.busy)return;const k=b.dataset.rp,say=t=>{RP.msg=t;const s=document.getElementById('rpst');if(s)s.innerHTML=t};
 RP.busy=true;document.querySelectorAll('[data-rp]').forEach(x=>x.disabled=true);try{say('Menyusun laporan… (mengambil tabel dan gambar)');const IR=await rpBuild(),nm=fnSafe(((PG.pl&&PG.pl.das)||'DAS')+'_Laporan_'+YR[0]+'-'+YR[1]);
  if(k==='prev'&&window.HidroPratinjau){const T_=(x,v)=>window.T?T(x,v):x;say(T_('Menyusun pratinjau…'));const Lo=rpLayout(IR,{});
   HidroPratinjau.buka({judul:T_('Pratinjau jurnal'),sub:(RP.title||rpDefTitle()),svgs:Lo.svgs,catatan:T_('Isi naskah tetap berbahasa Indonesia. Word berisi teks yang sama dan dapat diedit.')+(window.HidroNarasi?' '+HidroNarasi.keterangan(T_):''),unduh:[
    {label:T_('Unduh Word'),fn:async s=>{await rpSave(nm+'.docx',rpDocx(IR),s)}},
    {label:T_('Unduh PDF'),fn:async s=>{const b=await rpRaster(Lo.svgs,{dpi:+RP.dpi||150,q:DPIQ(RP.dpi),prog:(i,n)=>s(`Membuat PDF… halaman ${i+1} dari ${n}`)});await rpSave(nm+'.pdf',b,s)}}]});
   say(T_('Pratinjau siap: {n} halaman.',{n:Lo.n}));if(window.HidroNarasi)HidroNarasi.segar()}
  else{let blob;if(k==='docx'){say('Membuat berkas Word…');blob=rpDocx(IR)}else{say('Membuat halaman PDF…');blob=await rpPdf(IR)}
  await rpSave(nm+(k==='docx'?'.docx':'.pdf'),blob,say)}}catch(er){say('Gagal membuat laporan: '+esc(er&&er.message||er))}RP.busy=false;document.querySelectorAll('[data-rp]').forEach(x=>x.disabled=false)});




// ===== Leaflet (peta dasar, default Indonesia) =====
const LF={map:null,view:{c:[-2.5,118],z:5},base:'osm',loading:false,fail:'',layers:[]};
// ===== KMZ, jaringan sungai, DEM (GeoTIFF/ASC) =====
// DEFGIS dimuat dari data/wayapu.js
Object.assign(PG,{hide:{},zoomBB:null,rivers:[],outlet:null,dem:null,demMsg:'',demMax:600,demAlpha:.75,kmsg:''});
if(!PG.polys.length){PG.polys=DEFGIS.polys.map(p=>({name:p.name,rings:p.rings,on:true}));PG.rivers=DEFGIS.rivers.map(r=>({name:r.name,pts:r.pts,z:r.z}));PG.msg='Data bawaan: '+DEFGIS.src+', '+PG.polys.length+' sub-DAS dan '+PG.rivers.length+' ruas sungai. Unggah KML/KMZ lain untuk menggantinya.'}

// ---- proyeksi Transverse Mercator (WGS84) ----
const TMA=6378137,TMF=1/298.257223563,TME2=TMF*(2-TMF),TMEP=TME2/(1-TME2);
const tmM=p=>{const e2=TME2,e4=e2*e2,e6=e4*e2;return TMA*((1-e2/4-3*e4/64-5*e6/256)*p-(3*e2/8+3*e4/32+45*e6/1024)*Math.sin(2*p)+(15*e4/256+45*e6/1024)*Math.sin(4*p)-(35*e6/3072)*Math.sin(6*p))};
const utmP=(z,south)=>({lon0:6*z-183,lat0:0,k0:0.9996,fe:500000,fn:south?10000000:0,name:'UTM zona '+z+(south?'S':'N')});
const utmGuess=(lon,lat)=>utmP(Math.floor((lon+180)/6)+1,lat<0);



let RIV=null;

let PLH='';
PGON('change',async e=>{const el=e.target,d=el.dataset;
 if(el.id=='kml'){const fls=[...el.files];if(!fls.length)return;try{const K=await HidroBatas.baca(fls),used=K.nama;
   if(!K.polys.length&&!K.pts.length&&!K.lines.length)throw new Error('Tidak ada poligon, garis, atau titik (Placemark) pada berkas.');
   const k={polys:mergePolys(K.polys),pts:K.pts};if(k.polys.length){PG.polys=k.polys;HidroNamaSub.bersih();HidroDelineasi.bacaAsal(K.isi)}const nr=HidroBatas.sub(k.polys,K.lines);RIV=null;const m=HidroBatas.titik(k.pts);
   if(PG.dem){demMask();PG.dem.url=demImg()}
   PG.msg=`Terbaca dari ${used.map(esc).join(', ')}: ${k.polys.length} sub-DAS${nr?', '+nr+' ruas sungai':''}${k.pts.length?`, ${k.pts.length} titik (${m} cocok dengan nama titik GPM)`:''}. Catatan: lubang (inner boundary) pada poligon diabaikan.`;
   if(!PG.date){const A=getA();let bt=0,bv=-1;A.forEach((v,t)=>{const y=yrOf(t);if(y>=YR[0]&&y<=YR[1]&&v>bv){bv=v;bt=t}});if(bt)PG.date=new Date(bt).toISOString().slice(0,10)}}catch(err){PG.msg='Gagal membaca KML/KMZ: '+esc(err.message)}}
 else if(el.id=='kmldas'||el.id=='kmlriv'){if(!el.files.length)return;await HidroBatas.impor(el)}
 else if(el.id=='dem'){const fl=el.files[0];if(!fl)return;PG.demMsg='Memproses DEM…';const nn=$('#p6');try{await demLoad(fl);PG.demMsg='';RIV=null;PG.outlet=null}catch(err){PG.demMsg='Gagal membaca DEM: '+esc(err.message)}pgRender(true);return}
 else if(el.id=='demmax'){PG.demMax=+el.value;pgRender();return}
 else if(el.id=='dema'){PG.demAlpha=+el.value;pgRender();return}
 else if(el.id=='rivout'){PG.outlet=el.value;RIV=null;pgRender();return}
 else if(el.id=='lfbase'){}else if(el.id=='lfpick'){return}else if(d.pp!==undefined){PG.polys[+d.pp].on=el.checked;RIV=null;if(PG.dem){demMask();PG.dem.url=demImg()}}
 else if(d.cx){const v=parseFloat(String(el.value).replace(',','.')),c=PG.coords[d.cx]=PG.coords[d.cx]||{};c[d.k]=isFinite(v)?v:NaN;if(['w','s','e','n'].every(k=>isFinite(c[k]))&&c.e!=c.w&&c.n!=c.s)Object.assign(c,mkC(c.w,c.s,c.e,c.n));else{c.lon=NaN;c.lat=NaN}}
 else if(el.id=='plbase'){plSetDasar('base',el.value);return}else if(el.id=='plluar'||el.id=='lfluar'){plSetDasar('luar',el.value);lfInit();return}else if(d.ly){PG.hide[d.ly]=!el.checked;pgRender();return}else if(el.id=='plpap'||el.id=='plori'){PG.pl[el.id=='plpap'?'paper':'ori']=el.value;PG.pl.lv=null;pgRender();return}else if(el.id=='pltit'){PG.pl.title=el.value;pgRender();return}else if(el.id=='plnm'){PG.pl.das=el.value;pgRender();return}else if(el.id=='plsub'){PG.pl.sub=el.value;pgRender();return}else if(el.id=='pldpi'){PG.pl.dpi=+el.value;return}else if(el.id=='pgm')PG.method=el.value;else if(el.id=='pga')PG.alpha=Math.min(1,Math.max(0,+el.value));else if(el.id=='pgc')PG.cell=Math.min(1,Math.max(.01,+el.value||.1));else if(el.id=='pgp')PG.pw=Math.min(4,Math.max(1,+el.value||2));else if(el.id=='pgd')PG.date=el.value;else if(el.id=='pgiv')PG.iv=el.value;else if(el.id=='pgt')PG.T=+el.value;
 else if(el.id=='pgapply'){PG.apply=el.checked;pgApply();return}else return;
 if(el.id=='lfbase'){LF.base=el.value;pgRender();return}
if(PG.apply)pgApply();else pgRender(/^kml/.test(el.id))});
if(!PG.date){try{const A=getA();let bt=0,bv=-1;A.forEach((v,t)=>{const y=yrOf(t);if(y>=YR[0]&&y<=YR[1]&&v>bv){bv=v;bt=t}});if(bt)PG.date=new Date(bt).toISOString().slice(0,10)}catch(_){}}
PGON('click',async e=>{const px=e.target.closest&&e.target.closest('button[data-plx]');if(px){const k=px.dataset.plx,st=document.getElementById('plst'),nm=plFileName();try{if(k==='reset'){PG.pl.lv=null;pgRender();return}if(st)st.textContent='Menyiapkan berkas…';const two=!!document.getElementById('plsvg2'),pg=['plsvg','plsvg2'].filter(i=>document.getElementById(i));if(k==='svg'){await plSiap();for(const [j,i] of pg.entries())await plSave(nm+(two?'_hal'+(j+1):'')+'.svg',new Blob([plSvgText(i)],{type:'image/svg+xml'}))}else if(k==='png'){for(const [j,i] of pg.entries()){const r=await plRaster(PG.pl.dpi,'image/png',i);await plSave(nm+(two?'_hal'+(j+1):'')+'.png',r.blob)}}else await plSave(nm+'.pdf',await plPdf(PG.pl.dpi))}catch(err){if(st)st.textContent='Gagal: '+err.message}return}
 const zb=e.target.closest&&e.target.closest('button[data-zl],button[data-zt]');if(zb){const C=pgCompute();if(zb.dataset.zl){lyrZoom(lyrBB(zb.dataset.zl,C))}else{const t=zb.dataset.zt;if(t==='full'){PG.zoomBB=null;PG.pl.lv=null;pgRender();if(LF.map){const b=lyrBB('all',C);if(b)try{LF.map.fitBounds([[b[1],b[0]],[b[3],b[2]]],{padding:[20,20]})}catch(_){}}}else{plZoom(t==='in'?.7:1.43);if(LF.map)try{t==='in'?LF.map.zoomIn():LF.map.zoomOut()}catch(_){}}}return}
 if(e.target.id=='demdel'){PG.dem=null;PG.demMsg='';RIV=null;pgRender();return}
 if(e.target.id=='rivsend')rivSend(false)});
$('#p2').addEventListener('click',e=>{if(e.target.id==='rivsend2')rivSend(true)});
pgRender();

// ===== Readme dan diagram alur =====


$('#p5').innerHTML=readmeHtml();
// Tab 3
const IN=[['A','Luas DAS (km²)',451.26],['L','Panjang sungai utama (km)',43.63],['S','Kemiringan sungai (m/m)',0.00971],['Lc','Jarak ke titik berat DAS (km)',19.06],['CN','Curve Number',75],['Ct','Koefisien Ct Snyder',1.5],['Cp','Koefisien Cp Snyder',0.6],['F','Faktor tp (1 = Snyder klasik, 0,75 = Snyder–Alexeyev)',1],['N','Pangkat n pada tp = F·Ct·(L·Lc)^n (baku 0,3; kisaran 0,2–0,3)',0.3],['Td','Durasi hujan (jam)',6]];
const DV=Object.fromEntries(IN.map(([k,,v])=>[k,v]));
const nI=(k,l,u,h)=>`<div class="fld"><label for="i${k}">${l}${u?` <span class="un">(${u})</span>`:''}</label><input id="i${k}" type="number" step="any" value="${DV[k]}">${h?`<small>${h}</small>`:''}</div>`;
const sI=(id,l,a,b)=>{const u=b&&b.startsWith('<')?'':'',opts=a.startsWith('<')?a:b,h=a.startsWith('<')?b:'';return `<div class="fld${id=='iSS'?' w2':''}"><label for="${id}">${l}${!a.startsWith('<')?` <span class="un">(${a})</span>`:''}</label><select id="${id}">${opts}</select>${h?`<small>${h}</small>`:''}</div>`};
const dSec=(n,t,sub,items)=>`<section class="dsec"><h3><span class="dn">${n}</span>${t}</h3><div class="sm" style="margin:-2px 0 10px">${sub}</div><div class="dg">${items.join('')}</div></section>`;
$('#p2').innerHTML=`<div class="card" id="jjbox"><h2>Hujan jam-jaman</h2><div class="sub kk">Pilih pola dan durasi untuk membagi hujan harian menjadi hujan per jam.</div><div class="g" id="tphy"></div><div id="tdinfo"></div>
${lip('tdlip','Durasi kritis','<div class="card" id="tdbox"></div>')}${lip('hylip','Hujan per jam dan hujan efektif','<div id="hyout"></div>')}${lip('tplip','Perbandingan pola hujan','<div class="card" id="tpbox"></div>')}</div>
<div class="card" id="parbox"><h2>Parameter hidrograf</h2><div class="sub kk">Isi waktu konsentrasi, koefisien HSS, dan aliran dasar.</div>
${dSec('1','Karakteristik DAS','Diukur dari peta DAS sampai titik tinjau.',[nI('A','Luas DAS','km²','Luas tangkapan sampai titik tinjau'),nI('L','Panjang sungai utama','km','Dari hulu terjauh ke titik tinjau'),nI('S','Kemiringan sungai','m/m','Kemiringan rata-rata sungai utama'),nI('Lc','Jarak ke titik berat','km','Dari titik tinjau ke titik berat DAS, menyusuri sungai'),nI('CN','Curve Number','','1–100; lihat tabel CN di bawah'),`<div class="fld"><label for="iLam">Rasio abstraksi awal λ</label><input id="iLam" type="number" step="0.01" min="0.01" max="1" value="0.2"><small>Ia = λ·S; Modul 2 BTB: 0,1–0,3, umum 0,2</small></div>`,`<div class="fld"><label for="iImp">Kedap air <span class="un">(%)</span></label><input id="iImp" type="number" step="any" min="0" max="100" value="0"><small>Permukiman 30%, tubuh air 100%, lainnya 0–5%</small></div>`,`<div class="fld"><label for="iAwc">Batas S oleh AWC <span class="un">(mm)</span></label><input id="iAwc" type="number" step="any" min="0" placeholder="tanpa batas"><small>Air tersedia tanah HWSD; S = min(S, AWC)</small></div>`])}
<details class="slb" id="slbox"><summary>Hitung kemiringan sungai dari elevasi</summary>
<div class="sm" style="margin:6px 0 10px">Panjang sungai utama diambil dari kolom L di atas. Elevasi dalam meter di atas muka laut (dari peta topografi atau DEM).</div>
<div class="dg"><div class="fld"><label for="eH">Elevasi hulu <span class="un">(m)</span></label><input id="eH" type="number" step="any" value="520"><small>Ujung hulu sungai utama</small></div><div class="fld"><label for="eM">Elevasi titik tengah <span class="un">(m)</span></label><input id="eM" type="number" step="any" value="312"><small>Pada ½ L dari hilir</small></div><div class="fld"><label for="eD">Elevasi hilir <span class="un">(m)</span></label><input id="eD" type="number" step="any" value="96"><small>Titik tinjau (outlet)</small></div></div>
<div id="slout" class="mt"></div></details><div id="rivinfo"></div>
${dSec('2','Hujan rencana','Hujan harian rencana yang diubah menjadi hujan jam-jaman.',[sI('iM','Metode hujan rencana',Object.keys(ML).map(k=>`<option value="${k}">${ML[k]}</option>`).join(''),'Distribusi dari tab 4'),sI('iT','Kala ulang','tahun',R.T.map((t,i)=>`<option value="${i}"${t==2?' selected':''}>${f(t,t%1?2:0)}</option>`).join('')+'<option value="pmf">PMF (dari PMP)</option>'),sI('iPa','CN untuk PMF','<option value="3">AMC III (basah, disarankan)</option><option value="2">Sama dengan CN (AMC II)</option>','Digunakan untuk PMF saja'),nI('Td','Durasi hujan','jam','1–24 jam'),sI('iHy','Pola hujan jam-jaman','<option value="td">Mononobe + ABM, R24 dalam Td</option><option value="m24">Mononobe + ABM, IDF 24 jam</option><option value="tani">Tadashi Tanimoto (8 jam)</option><option value="scs1">SCS Tipe I (24 jam)</option><option value="scs1a">SCS Tipe IA (24 jam)</option><option value="scs2">SCS Tipe II (24 jam)</option><option value="scs3">SCS Tipe III (24 jam)</option><option value="huff1">Huff kuartil 1 (puncak awal)</option><option value="huff2">Huff kuartil 2</option><option value="huff3">Huff kuartil 3</option><option value="huff4">Huff kuartil 4 (puncak akhir)</option><option value="psa">PSA-007 (Modul BTB 2022), ABM dalam Td</option><option value="psa48">PSA-007 48 jam (1,5 × R24)</option><option value="psa72">PSA-007 72 jam (2 × R24)</option><option value="unif">Seragam dalam Td</option><option value="emp">Empiris dari data jam-jaman</option>','Tanimoto, SCS, dan PSA 48/72 jam menggunakan durasi tetap'),sI('iRd','Reduksi hujan durasi < 24 jam','<option value="">Tanpa reduksi</option><option value="wmo">Faktor WMO (Modul BTB 2022)</option>','4 jam 0,70; 6 jam 0,80; 12 jam 0,93. Untuk Mononobe dalam Td, Huff, seragam, empiris'),`<div class="fld"><label for="iK">Kappa κ</label><input id="iK" type="number" step="0.01" value="${KAP}"><small>Hanya untuk GEV kappa specified</small></div>`])}
<div class="dsr">
${dSec('3','HSS SCS','Waktu konsentrasi tc menentukan waktu puncak.',[sI('iTc','Rumus waktu konsentrasi tc','<option value="kir">Kirpich (DAS kecil)</option><option value="bw">Bransby-Williams</option><option value="nrcs">NRCS lag</option><option value="kerby">Kerby–Kirpich</option><option value="vel">NRCS kecepatan (sheet, shallow, alur)</option><option value="man">Isi manual</option>','Bandingkan rumusnya di bawah'),`<div class="fld"><label for="iTcm">tc manual <span class="un">(jam)</span></label><input id="iTcm" type="number" step="any" min="0.1" disabled><small>Dari kalibrasi atau kecepatan aliran</small></div>`,`<div class="fld"><label for="iTcY">Kemiringan lahan rata-rata Y <span class="un">(%)</span></label><input id="iTcY" type="number" step="any" min="0"><small>Untuk NRCS, Kerby; kosong = kemiringan sungai × 100</small></div>`,`<div class="fld tcx" data-tc="kerby"><label for="iKbL">Panjang aliran permukaan Lo <span class="un">(m)</span></label><input id="iKbL" type="number" step="any" min="1" value="100"><small>Kerby: dari punggung bukit ke alur, ±300 m</small></div>`,`<div class="fld tcx" data-tc="kerby"><label for="iKbN">Koefisien hambatan Kerby N</label><input id="iKbN" type="number" step="any" min="0.01" value="0.4"><small>0,02 licin · 0,2 lahan olah · 0,4 rumput · 0,6–0,8 hutan</small></div>`,`<div class="fld tcx" data-tc="vel"><label for="iShL">Panjang sheet flow <span class="un">(m)</span></label><input id="iShL" type="number" step="any" min="1" value="30"><small>TR-55: maks. 100 ft (±30 m)</small></div>`,`<div class="fld tcx" data-tc="vel"><label for="iShN">n Manning sheet flow</label><input id="iShN" type="number" step="any" min="0.005" value="0.4"><small>0,15 rumput pendek · 0,24 rumput rapat · 0,4 hutan jarang · 0,8 hutan lebat</small></div>`,`<div class="fld tcx" data-tc="vel"><label for="iScL">Panjang shallow flow <span class="un">(m)</span></label><input id="iScL" type="number" step="any" min="0" value="300"><small>Aliran alur kecil sebelum sungai utama</small></div>`,`<div class="fld tcx" data-tc="vel"><label for="iChN">n Manning sungai</label><input id="iChN" type="number" step="any" min="0.01" value="0.04"><small>0,03 bersih · 0,04 alami · 0,06 berbatu/bervegetasi</small></div>`,`<div class="fld tcx" data-tc="vel"><label for="iChR">Jari-jari hidraulik sungai R <span class="un">(m)</span></label><input id="iChR" type="number" step="any" min="0.05" value="1"><small>Saat banjir; V = R^(2/3)·S^0,5/n</small></div>`,sI('iSS','Bentuk kurva','<option value="tri">Segitiga (Tb = 2,67 Tp)</option><option value="curv">Kurvilinier SCS (Tb = 5 Tp)</option>','Volume dijaga tepat 1 mm. Kurvilinier menggunakan tabel SCS lama; kurva NEH-4 melalui Setara HEC-HMS'),`<div class="fld"><label class="ck" style="margin-top:22px"><input type="checkbox" id="iSH"> Setara HEC-HMS</label><small>Kurva NEH-4 seperti HEC-HMS. Tidak dicentang = cara aplikasi</small></div>`])}
${dSec('4','HSS Snyder','Bentuk hidrograf dari waktu tunda tp dan koefisien puncak Cp.',[sI('iTpN','Waktu tunda tp','<option value="tc">0,6·tc, sama dengan SCS</option><option value="ct">Koefisien Ct (hasil kalibrasi)</option>','0,6·tc: Modul 2 BTB 2022; Ct: tp = F·Ct·(L·Lc)^n'),nI('Ct','Koefisien Ct','','Waktu tunda; lihat tabel Ct, Cp di bawah'),nI('Cp','Koefisien Cp','','Koefisien puncak'),nI('F','Faktor tp (F)','','1 = Ct langsung dalam jam (praktik Indonesia); 0,75 = bentuk SI Chow dkk. (1988)'),nI('N','Pangkat n','','Baku 0,3 (kisaran 0,2–0,3)'),sI('iSN','Bentuk kurva','<option value="tri">Segitiga</option><option value="alx">Alexeyev (Snyder-Alexeyev)</option><option value="gam">Kurva tipe gamma (faktor X)</option>','Alexeyev: Q/Qp = 10^(−a(1−x)²/x)'),`<div class="fld"><label class="ck" style="margin-top:22px"><input type="checkbox" id="iNH"> Setara HEC-HMS</label><small>Bentuk Clark seperti HEC-HMS. Tidak dicentang = cara aplikasi</small></div>`,`<div class="fld dx"><label for="iX">Faktor bentuk X</label><input id="iX" type="number" step="0.1" min="0.5" max="6" value="2.5"><small>Hanya kurva tipe gamma</small></div>`,`<div class="fld dx"><label for="iXc">Pilih X dari karakter DAS</label><select id="iXc"><option value="">(isi manual)</option><option value="3.5">Perkotaan / terjal: 3,5</option><option value="2.5">Alami / standar: 2,5</option><option value="1.5">Datar / hutan: 1,5</option></select><small>Mengisi kolom X</small></div>`])}
${dSec('5','HSS ITB','Bentuk hidrograf dari varian, Ct, dan Cp.',[`<div class="fld"><label for="iIv">Varian</label><select id="iIv"><option value="1">ITB-1 (satu persamaan)</option><option value="2">ITB-2 (lengkung naik dan turun)</option></select><small>ITB-1: q = [exp(2 − t − 1/t)]^(α·Cp); ITB-2: q = t^α (t ≤ 1), exp(1 − t^(β·Cp)) (t &gt; 1)</small></div>`,`<div class="fld"><label for="iIct">Koefisien Ct</label><input id="iIct" type="number" step="any" value="1"><small>Bawaan 1,0; kalibrasi waktu</small></div>`,`<div class="fld"><label for="iIcp">Koefisien Cp</label><input id="iIcp" type="number" step="any" value="1"><small>Bawaan 1,0 (kisaran 0,3–1,5)</small></div>`,`<div class="fld"><label for="iIa">Faktor bentuk α</label><input id="iIa" type="number" step="any" value="1.5"><small>Bawaan ITB-1: 1,5; ITB-2: 2,5</small></div>`,`<div class="fld"><label for="iIb">Faktor bentuk β</label><input id="iIb" type="number" step="any" value="1"><small>Hanya ITB-2, bawaan 1,0</small></div>`])}
${dSec('6','HSS Nakayasu','Parameter α menentukan cepat lambatnya debit surut.',[`<div class="fld"><label for="iKa">Parameter α</label><input id="iKa" type="number" step="any" value="2"><small>1,5 (naik lambat, turun cepat) – 3 (naik cepat, turun lambat); bawaan 2</small></div>`,`<div class="fld"><label for="iKtr">Satuan waktu hujan tr <span class="un">(jam)</span></label><input id="iKtr" type="number" step="any" value="1"><small>Bawaan 1 jam = langkah hyetograf; sebagian buku menggunakan 0,5–1·tg</small></div>`])}
${dSec('7','Aliran dasar','Ditambahkan pada semua hidrograf banjir dan PMF.',[`<div class="fld"><label for="iQbM">Metode aliran dasar</label><select id="iQbM"><option value="k">Konstan</option><option value="rec">Recession (HEC-HMS)</option></select><small>Recession: Qt = Q0·k^(t/24); setelah puncak, debit di bawah ambang surut eksponensial</small></div>`,`<div class="fld"><label for="iQb">Aliran dasar Qb / Q0 awal <span class="un">(m³/s)</span></label><input id="iQb" type="number" step="any" min="0" value="0"><small>Dari debit musim hujan teramati atau Qb = 0,4751·A^0,6444·D^0,943 (Gama I, D = kerapatan jaringan km/km²)</small></div>`,`<div class="fld qbx"><label for="iQbK">Recession constant k <span class="un">(per hari)</span></label><input id="iQbK" type="number" step="any" min="0" max="1" value="0.5"><small>Rasio debit hari ini terhadap kemarin. Nilai lazim: air tanah 0,95; aliran antara 0,8–0,9; limpasan permukaan 0,3–0,8 (Pilgrim &amp; Cordery, 1992)</small></div>`,`<div class="fld qbx"><label for="iQbR">Ambang rasio terhadap puncak</label><input id="iQbR" type="number" step="any" min="0" max="1" value="0.1"><small>Modul 2: disarankan ratio to peak, mis. 0,1 × Qp</small></div>`,HidroIkut.fld('iQbD','Kerapatan jaringan D <span class="un">(km/km²)</span>','-','',[11,'HSS Gama I','6.5'],'Untuk menghitung Qb rumus Gama I.'),`<div class="fld"><label>&nbsp;</label><button type="button" class="btn" id="qbgama">Hitung Qb Gama I</button></div><div id="qbdk"></div>`])}
</div><div class="g" id="parpmf"></div>${lip('tcband','Bandingkan rumus waktu konsentrasi','<div id="tcout"></div>')}
<details class="lip" id="ctbox"><summary>Tabel koefisien Ct dan Cp Snyder</summary><div id="ctc"></div></details>
${rinci('<b>Rumus:</b> SCS Tp = D/2 + 0,6·tc; Snyder tp = 0,6·tc atau F·Ct·(L·Lc)<sup>n</sup>; ITB TL = Ct·0,81225·L<sup>0,6</sup>; Nakayasu tg = 0,4 + 0,058·L (L ≥ 15 km) atau 0,21·L<sup>0,7</sup>.','<b>Rujukan:</b> SNI 2415:2016; Modul 2 BTB 2022; Natakusumah dkk. (2011); Soemarto (1987).')}</div>
<details class="card" id="cnbox"><summary>Tabel CN dan kalkulator CN gabungan (SCS)</summary><div id="cnc"></div></details>
<div id="out"></div>
<div class="card" id="cwbox"><h2>Pemeriksaan kewajaran</h2><div class="sub kk">Periksa peringatan di sini sebelum debit digunakan.</div><div id="ckisi"></div><div id="crinfo" class="norc"></div>${lip('crlip','Kurva Creager','<div id="crisi"></div>')}</div>`;
// ===== Hyetograf hujan rencana: Mononobe + ABM + SCS-CN (tabel lengkap) =====

const cn3=c=>23*c/(10+0.13*c);
// AMC I (kering): CN_I = 4,2·CN/(10 − 0,058·CN) (Chow dkk., 1988, pers. 5.5.6); dipakai kartu Skenario otomatis
const cn1=c=>4.2*c/(10-0.058*c);
// ===== Waktu konsentrasi (pilihan rumus) =====
const TCN={kir:'Kirpich',bw:'Bransby-Williams',nrcs:'NRCS lag',kerby:'Kerby–Kirpich',vel:'NRCS kecepatan',man:'isi manual'};
// Isian Kerby dan metode kecepatan NRCS (Modul 2 BTB 2022 §4.5; SNI 2415:2016; NRCS NEH-630 bab 15 / TR-55 bab 3)
const TCPD={KbN:0.4,KbL:100,ShN:0.4,ShL:30,ScL:300,ChN:0.04,ChR:1};

let LAST_ALX={lam:NaN,aa:NaN};
// Kurva tak berdimensi SCS NEH-4 (Tabel 16-1) yang dipakai HEC-HMS (Standard, PRF 484); diuji 2026-12-08: Qp Way Apu 672,0 vs HEC-HMS 673,6
const SCTH=[[0,0],[.1,.03],[.2,.1],[.3,.19],[.4,.31],[.5,.47],[.6,.66],[.7,.82],[.8,.93],[.9,.99],[1,1],[1.1,.99],[1.2,.93],[1.3,.86],[1.4,.78],[1.5,.68],[1.6,.56],[1.7,.46],[1.8,.39],[1.9,.33],[2,.28],[2.2,.207],[2.4,.147],[2.6,.107],[2.8,.077],[3,.055],[3.2,.04],[3.4,.029],[3.6,.021],[3.8,.015],[4,.011],[4.5,.005],[5,0]];
// Snyder setara HEC-HMS: HEC-HMS membentuk HSS Snyder dari model Clark (Tc, R). Tc dan R dicari (Nelder-Mead) agar HSS 1 jam
// memenuhi puncak Qp = Cp·A/(3,6·tpR) dan waktu puncak (verteks parabola) = tpR + Δt/2; R minimum 0,5 jam seperti HEC-HMS.
// Kurva waktu-luas HEC-HMS: A_t/A = 1,414(t/Tc)^1,5 (t ≤ Tc/2), 1 − 1,414(1 − t/Tc)^1,5. Diuji 2026-12-08: Way Apu Qp 259,2 vs HEC-HMS 260,0.
const SNYH={};
document.addEventListener('change',e=>{const el=e.target,d=el.dataset;if(!el.closest||!el.closest('#cdfbox'))return;let hit=true;if(el.id=='cdfm'){if(CDM[el.value])CDF.meth=el.value}else if(el.id=='cdfs')CDF.scale=el.value;else if(d.cd)CDF.on[d.cd]=el.checked;else if(el.id=='cdfg')CDF.gb=el.value;else if(el.id=='cdfsh')CDF.short=el.checked;else hit=false;if(hit)isiUlang($('#cdfbox'),cdfInner())});
document.addEventListener('change',e=>{if(e.target.id=='pmpk'){PMPK=Math.min(30,Math.max(1,+e.target.value||15));render()}else if(e.target.id=='pmpm'){PMPM=e.target.value;render()}});
document.addEventListener('change',e=>{if(e.target.id==='ud50'){UD50=e.target.checked;render()}});
$('#p1').addEventListener('input',e=>{if(e.target.id=='kap')setKap(parseFloat(e.target.value),'kap')});
$('#p2').addEventListener('input',e=>{if(e.target.id=='iK')setKap(parseFloat(e.target.value),'iK')});
{let tc=0;const run=()=>{clearTimeout(tc);tc=0;calc()};$('#p2').addEventListener('input',()=>{clearTimeout(tc);tc=setTimeout(run,180)});$('#p2').addEventListener('change',()=>{if(tc)run()});window.calcFlush=()=>{if(tc)run()}}try{rivInfo()}catch(_){};$('#p2').addEventListener('input',e=>{if(['eH','eM','eD','iL'].includes(e.target.id))slCalc()});$('#p2').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-sl]');if(b){$('#iS').value=(+b.dataset.sl).toPrecision(4);calc();slCalc()}});slCalc();$('#p2').addEventListener('change',e=>{if(e.target.id=='iSN'||e.target.id=='iTpN')dasX();if(e.target.id=='iIv'){$('#iIa').value=e.target.value=='1'?1.5:2.5;calc()}});dasX();cnForm();ctForm();calc();tab(0);
$('#cnbox').addEventListener('change',e=>{const d=e.target.dataset;if(d.f){CR[+d.i][d.f]=d.f=='a'?e.target.value:+e.target.value}cnOut();renderExp()});
$('#cnbox').addEventListener('input',e=>{const d=e.target.dataset;if(d.f=='a'){CR[+d.i].a=e.target.value;cnOut()}});
$('#cnbox').addEventListener('click',e=>{const d=e.target.dataset;if(d.add){CR.push({k:21,g:1,a:0});cnForm()}else if(d.del!==undefined){if(CR.length>1)CR.splice(+d.del,1);cnForm()}else if(d.cn==='imp'){setP('iImp',Math.round(CNV.ki*10)/10);calc()}else if(d.cn!==undefined){setP('iCN',Math.round(CNV.cn*10)/10);if(d.cn=='1'&&CNV.a>0)setP('iA',Math.round(CNV.a*100)/100);calc()}});
$('#ctbox').addEventListener('input',e=>{if(e.target.id=='cTp'||e.target.id=='cQp')ctCal()});
$('#ctbox').addEventListener('click',e=>{const d=e.target.dataset;if(d.ct!==undefined){const [a,b,c]=d.ct.split(',');setP('iCt',a);setP('iCp',b);setP('iF',c);calc()}});
$('#p0').addEventListener('change',e=>{if(e.target.id=='yr0'||e.target.id=='yr1')setYR(+$('#yr0').value,+$('#yr1').value)});
$('#p4').addEventListener('change',e=>{const el=e.target,d=el.dataset;
 if(el.id=='fg'){const fl=el.files[0];if(!fl)return;readSeries(fl,S=>{try{const n=applyStations(S);BCMSG='<div class="ok">Berhasil membaca '+n+' stasiun dari '+esc(fl.name)+'.</div>';refreshAll()}catch(er){BCMSG='<div class="er">'+esc(er.message)+'</div>';renderBC()}},m=>{BCMSG='<div class="er">'+esc(m)+'</div>';renderBC()});return}
 if(d.st!==undefined){BC.off[d.st]=!el.checked;bcCompute();refreshAll();return}
 if(el.id=='bclag'){BC.lag=+el.value;bcCompute();refreshAll()}
 else if(el.id=='bcmode'){BC.mode=el.value;refreshAll()}
 else if(el.id=='bcmeth'){BC.meth=el.value;bcCompute();refreshAll()}
 else if(el.id=='bcqmekor'){BC.qmEkor=ekKey(el.value);bcCompute();refreshAll();qmBuka()}
 else if(el.id=='bcedge'){let e=[...new Set(el.value.split(/[;,\s]+/).map(Number).filter(x=>isFinite(x)&&x>0))].sort((a,b)=>a-b).slice(0,10);if(!e.length)e=[2.5,5,10,15,20,40];BC.edges=e;bcCompute();refreshAll()}
 else if(el.id=='bccrit'){BC.crit=el.value;bcCompute();refreshAll()}
 else if(el.id=='bcmono'){BC.mono=el.checked;bcCompute();refreshAll()}
 else if(el.id=='bcz0'){BC.z0=el.checked;bcCompute();refreshAll()}
 else if(el.id=='bcfix'){BC.fix=el.value=='1';bcCompute();refreshAll()}
 else if(el.id=='bcfk'){const v=el.value.split(/[;\s]+/).filter(Boolean).map(x=>+x.replace(',','.')).filter(x=>isFinite(x)&&x>=0).slice(0,11);if(v.length)BC.fk=v;bcCompute();refreshAll()}
 else if(el.id=='bcser'){BC.ser=el.value;bcCompute();refreshAll()}
 else if(el.id=='bcn'){BC.nmin=Math.max(5,+el.value||30);bcCompute();refreshAll()}
 else if(el.id=='bcdup'){BC.skipdup=el.checked;bcCompute();refreshAll()}
 else if(el.id=='bcuse'){BC.use=el.checked&&!!CF&&!CF.err;refreshAll()}});
$('#p4').addEventListener('toggle',e=>{if(e.target.id=='advd')BC.adv=e.target.open},true);
$('#p4').addEventListener('click',e=>{const hf=e.target.closest&&e.target.closest('button[data-hhfix]');if(hf){BC.meth='mae';BC.ser='amax';BC.fix=false;BC.adv=true;bcCompute();refreshAll();return}
 const gb=e.target.closest&&e.target.closest('button[data-gen]');if(gb){genRun();refreshAll();return}
 const sb=e.target.closest&&e.target.closest('button[data-bcm],button[data-bcc]');if(sb){const d=sb.dataset;if(d.bcm=='auto')BC.fix=false;else if(d.bcm=='manual')BC.fix=true;else if(d.bcm=='preset'){BC.fix=true;BC.z0=false;BC.edges=PRE_E.slice();BC.fk=PRE_K.slice()}if(d.bcc)BC.crit=d.bcc;BC.adv=true;bcCompute();refreshAll();return}
 if(e.target.id=='bclight'){const t=CF&&CF.light?CF.light.tau:0;if(t>0){BC.meth='bin';BC.fix=false;BC.z0=true;BC.edges=[t,...BC.edges.filter(x=>x>t+1e-9)].slice(0,10);BC.adv=true;bcCompute();refreshAll()}return}if(e.target.id=='bcpre'){BC.meth='bin';BC.fix=true;BC.edges=[2.5,5,10,15,20,40];BC.z0=false;BC.fk=[0,1,1.1,1.14,1.16,1.18,1.2];BC.adv=true;bcCompute();refreshAll();return}if(e.target.id=='rg'){GSALL=mkSeries(RAW.gs);BC.off={};bcCompute();BCMSG='<div class="ok">Ground station contoh dipulihkan.</div>';refreshAll()}});
let lw=CW(),rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(CW()!=lw){lw=CW();render();calc()}},200)});
// pilihan X dari karakter DAS (dulu atribut onchange; atribut sebaris diblokir aturan skrip website)
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='iXc'&&t.value){document.getElementById('iX').value=t.value;calc()}});
