// ===== Ringkas (minimize) bagian yang tidak utama =====
const CCMIN=['Uji Kolmogorov-Smirnov, seluruh','MLE untuk GEV-Max','Hujan rencana per titik GPM','Kurva hujan rencana: GPM dan stasiun'];
let CCS={};try{CCS=JSON.parse(localStorage.getItem('gpm-cc')||'{}')||{}}catch(_){CCS={}}
const ccKey=h=>[...h.childNodes].filter(n=>!(n.classList&&(n.classList.contains('stn')||n.classList.contains('ccb')||n.classList.contains('cch')))).map(n=>n.textContent).join('').trim();
// Tab 2–5: hanya subbab inti yang terbuka bawaan (penilaian HP 360 px, Des 2026); subbab lain diringkas, tetap bisa dibuka
const CCINTI={0:['Impor data','Rentang tahun'],4:['Data stasiun','Metode koreksi','Keputusan'],6:['Parameter DAS'],1:['Data hujan harian maksimum tahunan','Pemilihan metode','Hujan harian maksimum rencana'],2:['Parameter DAS','Hidrograf banjir']};
// Di HP hanya satu kartu per tab yang terbuka (permintaan pengguna, Des 2026): bawaannya kartu CCHP atau kartu pertama tab itu
const CCHP={6:'Parameter DAS',1:'Hujan harian maksimum rencana',2:'Hidrograf banjir'};
const ccHp=()=>matchMedia('(max-width:760px),(max-height:500px) and (pointer:coarse)').matches;
const ccUtama=p=>{if(CCHP[p])return CCHP[p];const h=document.querySelector(`#p${p} .cc>h2[data-k]`);return h?h.dataset.k:''};
const ccDef=(k,p)=>ccHp()?!k.startsWith(ccUtama(p)):CCMIN.some(m=>k.startsWith(m))||(p in CCINTI&&!CCINTI[p].some(m=>k.startsWith(m)));
// subbab yang diringkas tetapi berisi peringatan diberi tanda agar tidak terlewat
const ccWarn=box=>[...box.querySelectorAll('.w,.er')].some(e=>!e.closest('.cc>h2')&&e.textContent.trim()&&!e.closest('details:not([open])'));
// Tampilan bersih: subbab yang diringkas menampilkan nilai utamanya di bawah judul (kotak angka .k, bila tidak ada: pilihan
// yang sedang dipakai), sehingga hasil tetap terbaca tanpa membuka kartu. Hanya membaca isi kartu; tidak ada yang diubah.
function ccNilai(box){if(box.dataset.nilai!==undefined)return box.dataset.nilai;const out=[],pot=s=>{s=s.replace(/\s+/g,' ').trim();return s.length>34?s.slice(0,33)+'…':s};
 box.querySelectorAll('.k>div').forEach(d=>{if(out.length>=2||d.closest('details:not([open])'))return;const b=d.querySelector(':scope>b'),sp=d.querySelector(':scope>span');const v=b&&b.textContent.trim();if(v)out.push(pot(v+(sp&&sp.textContent.trim()&&sp.textContent.length<26?' '+sp.textContent.trim():'')))});
 if(!out.length)box.querySelectorAll('select').forEach(s=>{if(out.length>=2||s.closest('table,details:not([open]),.hid'))return;const o=s.selectedOptions&&s.selectedOptions[0];const v=o&&o.textContent.trim();if(v)out.push(pot(v))});
 return out.join(' · ')}
// tab 3 dan tab 5 sama-sama punya kartu "Parameter DAS": buka/tutupnya disimpan terpisah
const ccSimpan=(k,p)=>p==6&&k==='Parameter DAS'?'3.'+k:k;
// pekerjaan kosong: kartu tab 1 selain Impor data belum bisa dibuka sampai data hujan diimpor
const menunggu=box=>!!box.closest('#dat')&&!!window.HidroKosong&&HidroKosong.blok();
function ccApply(p){const sec=document.getElementById('p'+p);if(!sec)return;sec.querySelectorAll('h2').forEach(h=>{const box=h.parentElement;if(!box||box===sec||h.closest('.flow')||box.tagName==='DETAILS')return;const k=h.dataset.k||(h.dataset.k=ccKey(h));if(!k)return;
 box.classList.add('cc');const tg=p==0&&menunggu(box),sk=ccSimpan(k,p),min=tg||(sk in CCS?CCS[sk]:ccDef(k,p));box.classList.toggle('tunggu',tg);box.classList.toggle('min',!!min);
 let b=h.querySelector(':scope>.ccb');if(!b){h.insertAdjacentHTML('beforeend','<span class="cch">diringkas · klik untuk membuka</span><button type="button" class="ccb" aria-label="Buka atau ringkas bagian ini"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>');b=h.querySelector(':scope>.ccb')}
 b.setAttribute('aria-expanded',min?'false':'true');const ch=h.querySelector(':scope>.cch'),wr=!!min&&!(box.dataset.nilaiW&&box.dataset.nilai)&&ccWarn(box),sm=min&&!wr?ccNilai(box):'',tx=tg?'menunggu data hujan':wr?'ada peringatan · ketuk untuk membuka':sm||'diringkas · klik untuk membuka';if(ch){ch.classList.toggle('cchw',wr||(!!sm&&!!box.dataset.nilaiW));ch.classList.toggle('ccv',!!sm);if(ch.dataset.t!==tx){ch.dataset.t=tx;ch.textContent=tx}}})}
function ccSet(k,v){CCS[k]=v;try{localStorage.setItem('gpm-cc',JSON.stringify(CCS))}catch(_){}}
// HP: kartu yang dibuka pengguna menutup kartu lain di tab yang sama; judul yang diketuk tetap di tempatnya di layar. Isian tidak berubah.
function ccSatu(box){if(!ccHp())return;const sec=box.closest('section[id^="p"]'),h=box.querySelector(':scope>h2');if(!sec||!h)return;const p=+sec.id.slice(1),y=h.getBoundingClientRect().top;let n=0;
 sec.querySelectorAll('.cc:not(.min)').forEach(c=>{const k=c!==box&&!c.contains(box)&&!box.contains(c)&&(c.querySelector(':scope>h2')||{dataset:{}}).dataset.k;if(k){ccSet(ccSimpan(k,p),true);n++}});
 if(n){ccApply(p);window.scrollBy({top:h.getBoundingClientRect().top-y,behavior:'instant'})}}
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('.cc>h2');if(!h||e.target.closest('a,input,select,label,button:not(.ccb)'))return;const box=h.parentElement,min=!box.classList.contains('min');if(box.classList.contains('tunggu'))return;ccSet(ccSimpan(h.dataset.k,+h.closest('section').id.slice(1)),min);box.classList.toggle('min',min);const b=h.querySelector('.ccb');if(b)b.setAttribute('aria-expanded',min?'false':'true');if(!min)ccSatu(box)});

// ===== Kepala tiap tab: nomor, judul, satu kalimat (k), satu baris ringkasan (#sub), dan urutan kartu =====
const FLOW=[{p:0,n:1,t:'Data',k:'Masukkan berkas hujan harian dan batas DAS, lalu pilih rentang tahun.'},
 {p:4,n:2,t:'Koreksi bias',k:'Memeriksa dan mengoreksi hujan satelit GPM dengan data stasiun hujan.'},
 {p:6,n:3,t:'DAS & hujan wilayah',k:'Menghitung luas, sungai, CN, dan hujan rata-rata DAS.'},
 {p:1,n:4,t:'Hujan rencana',k:'Menghitung hujan rencana tiap kala ulang dari hujan harian maksimum tahunan.'},
 {p:2,n:5,t:'Hidrograf banjir rencana',k:'Mengubah hujan rencana menjadi debit banjir.'},
 {p:11,n:6,t:'Analisis lanjutan',k:'Membandingkan hasil dengan metode lain dan menguji kepekaannya.'},
 {p:8,n:7,t:'Kalibrasi & validasi',k:'Mencocokkan hidrograf dengan banjir yang pernah diukur.'},
 {p:9,n:8,t:'Penelusuran waduk',k:'Menghitung muka air dan debit keluar waduk saat banjir.'},
 {p:10,n:9,t:'Debit andalan',k:'Memperkirakan debit sungai bulanan yang bisa diandalkan.'},
 {p:7,n:10,t:'Plotting peta',k:'Menyusun peta DAS siap cetak.'},
 {p:3,n:11,t:'Export & laporan',k:'Mengunduh hasil dan menyusun laporan.'},
 {p:5,n:12,t:'Readme',k:'Panduan, rujukan, dan uji acuan aplikasi.'}];
const FORD={1:['Data hujan harian maksimum tahunan','Uji pencilan','Uji konsistensi','Uji kecocokan distribusi','Pemilihan metode hujan rencana','Hujan harian maksimum rencana','Kurva frekuensi','Kepekaan hujan rencana','Asal angka PMP','Faktor reduksi luas','Selang kepercayaan','Kurva IDF','Uji Kolmogorov','MLE untuk GEV','Statistik lanjutan','Hujan rencana per titik','Kurva hujan rencana: GPM'],
 6:['Batas DAS dan sungai','Nilai CN','Parameter DAS','Hujan wilayah','Bobot titik GPM','Ct dan Cp tanpa data debit'],
 11:['Uji sensitivitas','Skenario otomatis','HSS Gama I','Pembanding hujan efektif','Metode Rasional','Metode pembanding SNI 2415','Hujan rencana per titik','Kurva hujan rencana']};
// parameter DAS dan CN tab 5 dibanding hasil tab 3: {das:true|false|null, cn:{v,ok}|null}
function flowBeda(){const o={das:null,cn:null};
 try{const N=PG.rivers.length?(RIV||rivNet()):null,a=+($('#iA')||{}).value;if(N&&isFinite(N.A)&&a>0)o.das=Math.abs(a-N.A)/N.A<0.005}catch(_){}
 try{const R=typeof CNC!=='undefined'?CNC:null,cn=+($('#iCN')||{}).value;if(R&&R.both){const v=R.slope?R.tot.cns:R.tot.cn;o.cn={v,ok:Math.abs(cn-v)<0.06}}}catch(_){}return o}
// keadaan langkah sebelumnya sebagai teks, dibaca Asisten AI (pemandu.js)
function flowStatus(p){const S=FLOW.find(s=>s.p==p),o=[];if(!S)return o;
 if(S.n>=2)o.push(`Langkah 1: ${GPMALL.length} titik GPM · ${YR[0]}–${YR[1]}`);
 if(S.n>=3)o.push('Langkah 2: '+(okCF()?'GPM terkoreksi':'GPM tanpa koreksi'));
 if(S.n>=4)o.push('Langkah 3: hujan wilayah '+(AW?'berbobot ('+(PG.method==='grid'?'sel grid':PGM[PG.method])+')':'rata-rata aritmetik'));
 if(S.n>=5){const m=$('#iM'),t=$('#iT'),B=flowBeda(),beda=ok=>ok?'sama dengan langkah 3':'berbeda dari langkah 3';
  if(m&&t)o.push('Langkah 4: '+(ML[m.value]||m.value)+', T = '+(t.options[t.selectedIndex]?t.options[t.selectedIndex].text:'')+' th');
  if(B.das!==null)o.push('Parameter DAS '+beda(B.das));if(B.cn)o.push('CN '+beda(B.cn.ok)+' ('+f(B.cn.v,1)+')')}
 if(S.n>=6&&LAST&&LAST.mS!=null)o.push('Langkah 5: Qp '+f(LAST.mS,0)+' / '+f(LAST.mN,0)+' / '+f(LAST.mI,0)+' m³/s (SCS/Snyder/ITB), '+(LAST.isPMF?'PMF':'T = '+f(LAST.Tk,LAST.Tk%1?2:0)+' th'));
 if(S.n>=8&&typeof KV!=='undefined'){const c=KV.pakai;o.push('Langkah 7: '+(c?KVN[c.hss]+' terkalibrasi, CN '+f(c.cn,1)+', kT '+f(c.kt,2):KV.cn!=null?'hasil kalibrasi belum dipakai':'parameter belum dikalibrasi'))}
 return o}
// hal yang perlu diperhatikan: satu baris jingga per butir
function flowIngat(S){const o=[],baris=(t,b='')=>o.push(`<div class="fwr"><span>${IKW}${t}</span>${b}</div>`);
 if(S.n>=4&&S.n<=5&&!AW&&PG.polys.length)baris('Bobot hujan wilayah dari tab 3 belum dipakai.','<button type="button" class="btn fbtn" data-flow="apply">Pakai bobot</button>');
 if(S.p==2){const B=flowBeda(),C=LAST&&LAST.TCA;
  if(B.das===false)baris('Parameter DAS berbeda dari hasil ukur di tab 3.');
  if(B.cn&&!B.cn.ok)baris(`CN berbeda dari CN otomatis di tab 3 (${f(B.cn.v,1)}).`);
  // Kirpich (1940): data asal 0,4–45 ha
  if(C&&LAST.A>0.45&&($('#iTc')||{}).value==='kir')o.push(`<details class="fwr"><summary>${IKW}tc Kirpich hanya untuk DAS kecil; DAS ini ${f(LAST.A,1)} km².</summary><div>Pembanding tc: Kirpich ${f(C.kir,1)} jam, Bransby-Williams ${f(C.bw,1)} jam, NRCS lag ${f(C.nrcs,1)} jam. Rumus tc dipilih di 5.1 (HSS SCS).</div></details>`)}
 if([7,8].includes(S.n)&&typeof KV!=='undefined'&&KV.cn!=null&&!KV.pakai)baris('Hasil kalibrasi di tab 7 belum dipakai.');
 return o.join('')}
function flowHtml(p){const S=FLOW.find(s=>s.p==p);if(!S)return '';
 return `<div class="flow"><div class="fhd"><span class="fno">${S.n}</span><div><b>${S.t}</b><p class="fkt">${S.k}</p></div></div>
 ${S.p==5?'':'<div id="sub" class="notr" role="status"></div>'}${flowIngat(S)}
 <div class="fcc">${S.p==2&&LAST&&isFinite(LAST.mS)?'<button type="button" class="frb" data-flowgo="Hidrograf banjir">Lihat grafik hidrograf ↓</button>':''}<span><button type="button" class="btn" data-flow="open">Buka semua</button><button type="button" class="btn" data-flow="min">Ringkas bawaan</button></span></div></div>`}
// tombol pindah tab di akhir halaman, sesudah hasil dilihat
function flowAkhir(p){const k=FLOW.findIndex(s=>s.p==p),pv=FLOW[k-1],nx=FLOW[k+1],nm=S=>`<span class="notr">${S.n}.</span> <span>${S.t}</span>`;if(p==5)return '';
 return (pv?`<button type="button" class="btn" data-flow="${pv.p}">← ${nm(pv)}</button>`:'')+(nx&&nx.p!=5?`<button type="button" class="btn fnx" data-flow="${nx.p}"><span>Lanjut ke</span> ${nm(nx)} →</button>`:'')}
let FCUR=0;
function flowShow(p){FCUR=p;[['flow',flowHtml],['fakhir',flowAkhir]].forEach(([id,fn])=>{const el=document.getElementById(id);if(!el)return;let h='';try{h=fn(p)}catch(_){}
  if(el._h!==h){const buka=!!el.querySelector('details.fwr[open]');el._h=h;el.innerHTML=h;const d=el.querySelector('details.fwr');if(d&&buka)d.open=true;if(id==='flow'&&window.subInfo)subInfo()}})}
function flowOrder(p){const sec=document.getElementById('p'+p),O=FORD[p];if(!sec||!O)return;sec.querySelectorAll(':scope>.grp.fx,:scope>#sdtab').forEach(x=>x.remove());const kids=[...sec.children],key=c=>{const h=c.querySelector('h2');const t=h?(h.dataset.k||h.textContent.replace(/^\d+\.\d+\s*/,'')):'';const i=O.findIndex(o=>t.startsWith(o));return i<0?99:i};
 const want=kids.map((c,i)=>({c,i,k:key(c)})).sort((a,b)=>a.k-b.k||a.i-b.i).map(o=>o.c);if(want.every((c,i)=>c===kids[i]))return;want.forEach(c=>sec.appendChild(c))}
const FGRP={1:[['Data hujan harian maksimum tahunan','A. Pengujian data'],['Uji kecocokan distribusi','B. Pemilihan metode hujan rencana'],['Hujan harian maksimum rencana','C. Hujan rencana'],['Uji Kolmogorov','D. Pembanding (Hydrognomon dan MLE)']],2:[['Parameter DAS','A. Masukan dan parameter'],['Hyetograf hujan rencana','B. Hasil perhitungan'],['Isian HEC-HMS','C. HEC-HMS dan pembanding software lain'],['Keruntuhan bendungan','D. Keruntuhan bendungan']],11:[['Uji sensitivitas','A. Hidrograf: kepekaan dan pembanding'],['Hujan rencana per titik','B. Hujan rencana: pembanding']]};
function flowGrp(p){const sec=document.getElementById('p'+p),G=FGRP[p];if(!sec||!G)return;const kids=[...sec.children].filter(c=>!c.classList.contains('fx')),want=[];kids.forEach(c=>{const h=c.querySelector('h2');const t=h?(h.dataset.k||h.textContent.replace(/^\d+\.\d+\s*/,'')):'';const g=G.find(q=>t.startsWith(q[0]));if(g)want.push([c,g[1]])});
 const cur=[...sec.querySelectorAll(':scope>.grp.fx')];if(cur.length===want.length&&want.every(([c,l],i)=>cur[i].nextElementSibling===c&&cur[i].textContent===l))return;cur.forEach(x=>x.remove());want.forEach(([c,l])=>{const d=document.createElement('div');d.className='grp fx';d.textContent=l;sec.insertBefore(d,c)})}
function flowNum(p){const sec=document.getElementById('p'+p),S=FLOW.find(s=>s.p==p);if(!sec||!S||S.p==5)return;let j=0;sec.querySelectorAll('h2').forEach(h=>{if(h.closest('.flow'))return;const dt=h.closest('details');if(dt&&dt.id!=='advd'){const sp=h.querySelector('.stn');if(sp)sp.remove();return}j++;const sp=h.querySelector('.stn'),t=S.n+'.'+j;if(sp){if(sp.textContent!==t)sp.textContent=t}else h.insertAdjacentHTML('afterbegin',`<span class="stn">${t}</span>`)})}
function flowFix(p){flowOrder(p);flowGrp(p);flowNum(p);ccApply(p);if(p===6&&window.HidroSdTab)try{HidroSdTab.pasang()}catch(_){}}
(function(){const obs=new MutationObserver(ms=>{const ps=new Set();ms.forEach(m=>{const s=m.target.closest&&m.target.closest('section[id^="p"]');if(s)ps.add(+s.id.slice(1))});ps.forEach(p=>{obs.disconnect();try{flowFix(p)}catch(_){}obs.observe(document.querySelector('main'),{childList:true,subtree:true});if(p===FCUR)clearTimeout(flowShow._t),flowShow._t=setTimeout(()=>flowShow(FCUR),30)})});
 const go=()=>{const m=document.querySelector('main');if(!m)return setTimeout(go,50);[0,1,2,3,4,6,7,8,9,10,11].forEach(p=>{try{flowFix(p)}catch(_){}});obs.observe(m,{childList:true,subtree:true})};go()})();
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('[data-flowgo]');if(!g)return;const sec=document.getElementById('p'+FCUR);if(!sec)return;const h=[...sec.querySelectorAll('h2')].find(x=>x.textContent.replace(/^\d+\.\d+\s*/,'').startsWith(g.dataset.flowgo));if(!h)return;const c=h.closest('.cc');if(c&&c.classList.contains('min'))h.click();const go=()=>{h.style.scrollMarginTop='72px';h.scrollIntoView({block:'start'})};setTimeout(go,60);setTimeout(go,400);setTimeout(go,900)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-flow]');if(!b)return;const v=b.dataset.flow;if(v==='open'||v==='min'){const sec=document.getElementById('p'+FCUR);if(sec)sec.querySelectorAll('.cc>h2').forEach(h=>{const k=ccSimpan(h.dataset.k,FCUR);if(v==='open')ccSet(k,false);else{delete CCS[k];ccSet(k,ccDef(h.dataset.k,FCUR))}});ccApply(FCUR);return}if(v==='apply'){PG.apply=true;pgApply();flowShow(FCUR);return}tab(+v);window.scrollTo({top:0,behavior:'smooth'})});

(function(){const v=[0,1,2,3,4,5,6,7,8,9,10,11].find(i=>{const e=document.getElementById('p'+i);return e&&!e.classList.contains('hid')});flowShow(v===undefined?0:v)})();

// ===== Tombol "ke generator koreksi" ([data-gogen]): gulir dan sorot tombol Generator (dulu app-03.js) =====
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('[data-gogen]'))return;const b=document.getElementById('genbtn');if(!b)return;b.scrollIntoView({behavior:'smooth',block:'center'});b.animate([{boxShadow:'0 0 0 0 rgba(37,99,235,.7)'},{boxShadow:'0 0 0 10px rgba(37,99,235,0)'}],{duration:900,iterations:2})});
