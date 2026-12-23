// ===== Penyederhanaan tab 5.1 dan singkatan (penilaian kemudahan pakai di HP, Des 2026; U5, U6) =====
// U5: isian HSS yang jarang diubah dikumpulkan di "Pengaturan lanjutan" per HSS (id isian tetap, hanya letak);
//     bila ada nilai lanjutan yang berbeda dari bawaan, judulnya menyebut jumlahnya. Nomor bagian 5.1 dirapikan.
// U6: singkatan teknis (KGE, PBIAS, GEV, ARF, ...) bergaris titik-titik; ketuk untuk melihat artinya.
//     Teks halaman tidak diubah (memakai CSS Custom Highlight + caretRangeFromPoint), sehingga penerjemah DOM tetap bekerja.
(function(){'use strict';
const $=id=>document.getElementById(id),BHS=()=>(document.documentElement.lang||localStorage.getItem('hidro-bahasa')||'id').slice(0,2);
// ---------- U5 ----------
const LANJUT={iTc:['iTcY','iSS','iSH'],iCt:['iF','iN','iSN','iNH','iX','iXc'],iIv:['iIa','iIb'],iKa:['iKtr'],iQb:['iQbD','qbgama']};
const LBL={id:'Pengaturan lanjutan',en:'Advanced settings',zh:'高级设置',ja:'詳細設定'},UBAH={id:'# diubah',en:'# changed',zh:'已更改 #',ja:'# 件変更'};
const bawaan={};
const nilai=e=>e.type==='checkbox'?e.checked:e.value;
// nilai bawaan dari templat HTML (bukan nilai saat ini, yang mungkin sudah dipulihkan dari pekerjaan)
const awal=e=>e.type==='checkbox'?e.defaultChecked:e.tagName==='SELECT'?(([...e.options].find(o=>o.defaultSelected)||e.options[0]||{}).value||''):e.defaultValue;
function pasang(){const p2=$('p2');if(!p2)return;
 for(const [utama,daftar] of Object.entries(LANJUT)){const u=$(utama),sec=u&&u.closest('section.dsec');if(!sec||sec.querySelector('details.dadv'))continue;
  const d=document.createElement('details');d.className='dadv';d.innerHTML='<summary></summary><div class="dg"></div>';const dg=d.lastChild;
  daftar.forEach(id=>{const e=$(id),f=e&&e.closest('.fld');if(f&&sec.contains(f)){dg.appendChild(f);if(e.matches('input,select'))bawaan[id]=awal(e)}});
  if(dg.children.length)sec.appendChild(d)}
 // tc manual hanya tampil bila rumus tc = Isi manual
 const tm=$('iTcm');if(tm)tm.closest('.fld').classList.add('tcman');
 // nomor bagian 5.1 berurutan (bagian 2 Hujan rencana disembunyikan, pilihannya ada di bilah atas)
 let n=0;p2.querySelectorAll('section.dsec').forEach(s=>{if(s.style.display==='none')return;const dn=s.querySelector('h3 .dn');if(dn)dn.textContent=++n});
 perbarui()}
function perbarui(){const b=BHS();document.querySelectorAll('#p2 details.dadv').forEach(d=>{let k=0;d.querySelectorAll('input,select').forEach(e=>{if(e.id in bawaan&&String(nilai(e))!==String(bawaan[e.id]))k++});
  const s=d.querySelector('summary'),t=(LBL[b]||LBL.id)+(k?' · '+(UBAH[b]||UBAH.id).replace('#',k):'');if(s.textContent!==t)s.textContent=t;d.classList.toggle('ubah',!!k)});
 const tc=$('iTc'),tm=$('iTcm');if(tc&&tm)tm.closest('.fld').style.display=tc.value==='man'?'':'none'}
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#p2'))setTimeout(perbarui,0)});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#p2 details.dadv'))perbarui()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#nv button,[data-goto],[data-flow]'))setTimeout(perbarui,300)});
// ---------- U6 ----------
// [arti bahasa Indonesia, arti bahasa Inggris]; bahasa lain memakai arti bahasa Inggris
const G={
 DAS:['Daerah Aliran Sungai: wilayah yang mengalirkan hujan ke satu titik tinjau (outlet).','Catchment (watershed) draining to one outlet.'],
 GPM:['Global Precipitation Measurement: misi satelit pengukur hujan (NASA–JAXA).','Global Precipitation Measurement satellite mission (NASA–JAXA).'],
 IMERG:['Integrated Multi-satellitE Retrievals for GPM: produk hujan gabungan satelit GPM.','Integrated Multi-satellitE Retrievals for GPM rainfall product.'],
 CN:['Curve Number (SCS): angka 1–100 dari tutupan lahan dan jenis tanah; makin besar, makin banyak limpasan.','SCS Curve Number (1–100); higher means more runoff.'],
 AMC:['Antecedent Moisture Condition: kelembapan tanah sebelum hujan (I kering, II normal, III basah).','Antecedent Moisture Condition (I dry, II normal, III wet).'],
 HSG:['Hydrologic Soil Group: kelompok tanah A–D menurut kemampuan meresapkan air.','Hydrologic Soil Group A–D by infiltration capacity.'],
 DEM:['Digital Elevation Model: peta ketinggian permukaan tanah.','Digital Elevation Model (terrain height grid).'],
 DTA:['Daerah Tangkapan Air: sama dengan DAS sampai titik tinjau.','Catchment area up to the outlet.'],
 KML:['Format berkas peta Google Earth (KMZ = KML yang dikompres).','Google Earth map file format (KMZ = zipped KML).'],
 KMZ:['Berkas peta Google Earth terkompres (isi KML).','Zipped Google Earth map file (KML).'],
 PBIAS:['Percent Bias: selisih total data terhadap acuan dalam persen; 0 = tanpa bias.','Percent bias of totals versus reference; 0 = unbiased.'],
 KGE:['Kling-Gupta Efficiency: ukuran kecocokan gabungan korelasi, bias, dan variasi; 1 = sempurna.','Kling-Gupta Efficiency; 1 = perfect.'],
 NSE:['Nash-Sutcliffe Efficiency: ukuran kecocokan model; 1 = sempurna, di atas 0,6 sangat baik (Modul BTB 2022).','Nash-Sutcliffe Efficiency; 1 = perfect.'],
 RMSE:['Root Mean Square Error: rata-rata besar galat (satuan sama dengan data); makin kecil makin baik.','Root mean square error; smaller is better.'],
 MAE:['Mean Absolute Error: rata-rata selisih mutlak; makin kecil makin baik.','Mean absolute error; smaller is better.'],
 POD:['Probability of Detection: bagian hari hujan stasiun yang juga terdeteksi satelit; 1 = semua terdeteksi.','Probability of detection of rain days; 1 = all detected.'],
 CSI:['Critical Success Index: ketepatan deteksi hari hujan (memperhitungkan salah deteksi); 1 = sempurna.','Critical success index; 1 = perfect.'],
 HHMT:['Hujan Harian Maksimum Tahunan.','Annual maximum daily rainfall.'],
 GEV:['Generalized Extreme Value: sebaran nilai ekstrem untuk hujan maksimum.','Generalized Extreme Value distribution.'],
 MLE:['Maximum Likelihood Estimation: cara menaksir parameter sebaran.','Maximum likelihood estimation.'],
 PMP:['Probable Maximum Precipitation: hujan terbesar yang mungkin terjadi (metode Hershfield).','Probable Maximum Precipitation (Hershfield).'],
 PMF:['Probable Maximum Flood: banjir terbesar yang mungkin, dari PMP.','Probable Maximum Flood, from PMP.'],
 ARF:['Areal Reduction Factor: faktor pengubah hujan titik menjadi hujan rata-rata wilayah DAS.','Areal reduction factor (point to areal rainfall).'],
 IDF:['Intensity-Duration-Frequency: kurva intensitas hujan menurut durasi dan kala ulang.','Intensity-duration-frequency curve.'],
 RAPS:['Rescaled Adjusted Partial Sums: uji konsistensi (homogenitas) data hujan.','Rescaled adjusted partial sums homogeneity test.'],
 SNHT:['Standard Normal Homogeneity Test: uji perubahan rata-rata dalam deret data.','Standard normal homogeneity test.'],
 HSS:['Hidrograf Satuan Sintetis: hidrograf satuan dari karakteristik DAS tanpa data debit.','Synthetic unit hydrograph.'],
 SCS:['Soil Conservation Service (kini NRCS), Amerika Serikat: metode CN dan HSS SCS.','US Soil Conservation Service (now NRCS).'],
 NRCS:['Natural Resources Conservation Service (dahulu SCS), Amerika Serikat.','US Natural Resources Conservation Service (formerly SCS).'],
 ITB:['HSS ITB-1/ITB-2 dari Institut Teknologi Bandung (Natakusumah dkk., 2011).','ITB-1/ITB-2 unit hydrograph (Natakusumah et al., 2011).'],
 GIUH:['Geomorphological Instantaneous Unit Hydrograph: hidrograf satuan dari bentuk jaringan sungai.','Geomorphological instantaneous unit hydrograph.'],
 SNI:['Standar Nasional Indonesia (mis. SNI 2415:2016 tata cara debit banjir rencana).','Indonesian National Standard.'],
 BTB:['Balai Teknik Bendungan, Ditjen SDA Kementerian PUPR.','Dam Engineering Center, Ministry of Public Works (Indonesia).'],
 WMO:['World Meteorological Organization.','World Meteorological Organization.'],
 ABM:['Alternating Block Method: cara menyusun blok hujan jam-jaman, blok terbesar di tengah.','Alternating block method for hyetographs.'],
 PSA:['PSA-007: pola sebaran hujan jam-jaman untuk bendungan (Modul BTB 2022).','PSA-007 temporal pattern for dams.'],
 tc:['Waktu konsentrasi: waktu air mengalir dari titik terjauh DAS ke outlet (jam).','Time of concentration (hours).'],
 Tp:['Waktu puncak hidrograf satuan (jam).','Time to peak of the unit hydrograph (hours).'],
 Qp:['Debit puncak (m³/s).','Peak discharge (m³/s).'],
 Ct:['Koefisien waktu tunda HSS (Snyder/ITB); perlu dikalibrasi.','Lag-time coefficient (Snyder/ITB).'],
 Cp:['Koefisien puncak HSS (Snyder/ITB); perlu dikalibrasi.','Peak coefficient (Snyder/ITB).'],
 Lc:['Jarak dari outlet ke titik berat DAS, menyusuri sungai (km).','Distance from outlet to catchment centroid along the river (km).'],
 Pe:['Hujan efektif: hujan yang menjadi limpasan langsung (mm).','Effective (excess) rainfall (mm).']};
const KUNCI=Object.keys(G),RE=new RegExp('(^|[^A-Za-z0-9_])('+KUNCI.join('|')+')(?![A-Za-z0-9_])','g');
const bisaHL=!!(window.CSS&&CSS.highlights&&window.Highlight);
function tandai(){if(!bisaHL)return;const sec=document.querySelector('main section[id^="p"]:not(.hid)');const rs=[];if(sec){const sudah=new Set(),kartu=new Map([...sec.querySelectorAll('.card,.flow')].map((c,i)=>[c,i]));
  const w=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>{
   if(n.nodeType===1)return n.matches('script,style,svg,option,select,button,input,textarea,.stn,table,label,summary')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP;// lewati seluruh isinya
   return n.textContent.length>1?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}});
  let n;while(n=w.nextNode()){if(!n.parentElement.offsetParent)continue;const t=n.textContent;let m;RE.lastIndex=0;
   while(m=RE.exec(t)){const k=m[2],c=n.parentElement.closest('.card,.flow,section'),kk=k+'|'+(c?(c.id||(kartu.has(c)?kartu.get(c):-1)):'');if(sudah.has(kk))continue;sudah.add(kk);
    const r=new Range(),a=m.index+m[1].length;r.setStart(n,a);r.setEnd(n,a+k.length);rs.push(r)}}}
 CSS.highlights.set('hsingkat',new Highlight(...rs))}
let tt=0;const jadwal=()=>{clearTimeout(tt);tt=setTimeout(tandai,250)};
new MutationObserver(jadwal).observe(document.querySelector('main')||document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
// ketuk singkatan → gelembung arti
let gel=null;function tutup(){if(gel){gel.remove();gel=null}}
function kataDi(x,y){let node,off;if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(!p)return null;node=p.offsetNode;off=p.offset}else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);if(!r)return null;node=r.startContainer;off=r.startOffset}
 if(!node||node.nodeType!==3)return null;const t=node.textContent;let a=off,b=off;while(a>0&&/[A-Za-z0-9]/.test(t[a-1]))a--;while(b<t.length&&/[A-Za-z0-9]/.test(t[b]))b++;const k=t.slice(a,b);
 if(!G[k])return null;const r=new Range();r.setStart(node,a);r.setEnd(node,b);const q=r.getBoundingClientRect();return x>=q.left-2&&x<=q.right+2&&y>=q.top-2&&y<=q.bottom+2?{k,q}:null}
document.addEventListener('click',e=>{if(gel&&gel.contains(e.target))return;tutup();if(!e.target.closest||e.target.closest('a,button,input,select,textarea,label,summary,svg,.cc>h2'))return;if(!e.target.closest('main'))return;
 const h=kataDi(e.clientX,e.clientY);if(!h)return;const b=BHS(),[ia,en]=G[h.k];
 gel=document.createElement('div');gel.className='gsing';gel.setAttribute('role','tooltip');gel.innerHTML='<b></b><span></span>';gel.firstChild.textContent=h.k;gel.lastChild.textContent=b==='id'?ia:en;document.body.appendChild(gel);
 const W=gel.offsetWidth,Hh=gel.offsetHeight,x=Math.max(8,Math.min(innerWidth-W-8,h.q.left+h.q.width/2-W/2)),y=h.q.top-Hh-8<60?h.q.bottom+8:h.q.top-Hh-8;gel.style.left=x+'px';gel.style.top=y+'px'},true);
addEventListener('scroll',tutup,{passive:true});
function mulai(){pasang();tandai()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(mulai,300));else setTimeout(mulai,300);
window.HidroSederhana={perbarui,tandai,G};
})();
