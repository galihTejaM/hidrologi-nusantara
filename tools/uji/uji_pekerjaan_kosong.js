// Uji pekerjaan "Mulai kosong" untuk DAS mana pun: tidak ada sisa data contoh Way Apu di tab, kepala halaman, isian, dan laporan,
// sebelum maupun sesudah data pengguna diimpor. Data uji: DAS rekaan di belahan utara (lintang 3,35–3,43°), jadi lintang bawaan
// Way Apu (selatan) yang terbawa langsung ketahuan. Simpanan versi lama dibersihkan, isian pengguna dan data contoh tetap.
const {chromium}=require('playwright');const {TMP}=require('./folder');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
// 4 titik, 2001–2020, hujan harian acak dengan benih tetap
const csv=(()=>{let s=7;const a=()=>(s=(s*16807)%2147483647)/2147483647,b=['Tanggal,GPM 1,GPM 2,GPM 3,GPM 4'];
 for(let t=Date.UTC(2001,0,1);t<=Date.UTC(2020,11,31);t+=864e5){const h=a()<.55;b.push(new Date(t).toISOString().slice(0,10)+','+[1,2,3,4].map(()=>h?(-9*Math.log(1-a()*.999)).toFixed(2):0).join(','))}return b.join('\n')})();
const kotak=(n,x0,x1)=>`<Placemark><name>${n}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${[[x0,3.35],[x1,3.35],[x1,3.43],[x0,3.43],[x0,3.35]].map(p=>p+',0').join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`;
const kml=sungai=>`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${kotak('SUB A',116.9,117)}${kotak('SUB B',117,117.08)}${sungai?'<Placemark><name>Sungai Uji</name><LineString><coordinates>116.905,3.39,15 116.99,3.395,90 117.07,3.4,420</coordinates></LineString></Placemark>':''}</Document></kml>`;
const DAS={iA:'310',iL:'36',iS:'0.012',iLc:'17',iCN:'72'};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(contoh,w=1300,bhs='id')=>{const c=await br.newContext({viewport:{width:w,height:w<500?780:900}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(([ct,b])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(ct)sessionStorage.setItem('hidro-contoh','1');
   window.jeda=t=>new Promise(r=>setTimeout(r,t));
   window.diam=async(min=300)=>{let akhir=performance.now();const t0=akhir,m=new MutationObserver(()=>{akhir=performance.now()});m.observe(document.querySelector('main'),{childList:true,subtree:true});
    while(performance.now()-t0<15000&&(performance.now()-akhir<600||performance.now()-t0<min))await jeda(100);m.disconnect()};
   window.ubah=async o=>{for(const id in o){const e=document.getElementById(id);e.value=o[id];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}await diam(900)};
   window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(350)};
   window.nilai=(...k)=>k.map(i=>{const e=document.getElementById(i);return e?e.value:null});
   // sisa data contoh: nama lokasi, luas 451,26, L 43,63, Lc 19,06, elevasi 520/312/96, S, lintang -3,5x, rentang 1998–2024, R2 96,4, PMP 739,2, Qp 518,9
   window.SISA=/way.?apu|\b(?:pulau )?buru\b|maluku|451[,.]26|43[,.]63|19[,.]06\b|0[,.]00971|520,0 − 96,0|[-−]3[,.]5\d*°|1998–2024|96[,.]4\b|739[,.]2|518[,.]9|\bNaN\b|undefined|Infinity/i;
   // teks yang tampil di sebuah bagian; nama tombol "Pakai data contoh Way Apu", Readme, dan daftar pilihan bukan data hitungan
   window.sisa=async ps=>{const o=[];for(const p of ps){await ke(p);const s=document.getElementById('p'+p);for(const r of [s,document.querySelector('header'),document.getElementById('sub')]){if(!r)continue;const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);
     while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(e.closest('script,style,option,.leaflet-container,#benchbox,[data-kg]')||!e.checkVisibility())continue;const t=n.textContent.replace(/\s+/g,' '),m=t.match(SISA);if(m)o.push(p+': '+t.slice(Math.max(0,m.index-40),m.index+40))}
     r.querySelectorAll('input,textarea').forEach(e=>{if(e.checkVisibility()&&SISA.test(e.value))o.push(p+': '+(e.id||'isian')+'='+e.value.slice(0,60))})}}return[...new Set(o)]};
   // kapsul angka di kepala digambar ulang sesaat sesudah isi berubah
  window.kapsul=async()=>{for(let i=0;i<40&&!document.querySelector('.sbxg');i++)await jeda(50);await jeda(300);return(document.querySelector('.sbxg')||{}).textContent};
   // Lampiran D (uji acuan rumus) memang memakai data uji tetap, jadi tidak diperiksa
   window.lapor=async()=>{const o=[];for(const [n,f] of [['11.1',rpBuild0],['11.2',rcIR]])for(const b of (I=>{const i=I.findIndex(b=>b.n==='Lampiran D');return i<0?I:I.slice(0,i)})(await f())){const s=JSON.stringify(b,(k,v)=>typeof v==='string'&&v.length>3000?undefined:v),m=s.match(SISA)||s.match(/Tabel null/);if(m&&b.t!=='ref')o.push(n+': '+s.slice(Math.max(0,m.index-50),m.index+50))}return o}},[contoh,bhs]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());
  pg.siap=async()=>{await pg.waitForFunction(()=>{const c=document.documentElement.classList;return window.HidroProyek&&typeof HidroProyek.create==='function'&&!c.contains('booting')&&!c.contains('restoring')&&!document.getElementById('skel')},null,{timeout:60000});await pg.evaluate(()=>diam(900))};
  pg.kosong=async nm=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(nm=>{HidroProyek.create({name:nm,meta:{awal:'kosong'}})},nm)]);await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current(),null,{timeout:60000});await pg.siap()};
  pg.berkas=async(id,name,isi)=>{await pg.setInputFiles(id,{name,mimeType:'text/plain',buffer:Buffer.from(isi)});await pg.evaluate(()=>diam(1500))};
  pg.muat=async()=>{await pg.evaluate(()=>HidroProyek.save());await pg.reload({waitUntil:'commit'});await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current(),null,{timeout:60000});await pg.siap()};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.siap();return pg};
 const SEMUA=[0,4,6,1,2,11,8,9,10,7,3];

 const baru=(async()=>{const pg=await buka(false);await pg.kosong('DAS Uji Utara');
  const a=await pg.evaluate(async()=>({s:await sisa([0,4,6,1,2,10]),kap:await kapsul(),sub:document.getElementById('sub').textContent,k:Object.keys(PG.coords).length,v:nilai('iA','iL','iLc','iS','iCN','eH','eM','eD','dalat','daz'),j:nilai('rpt','rpte','rct'),pl:[PG.pl.title,PG.pl.das],cat:!!document.getElementById('dasnote'),lereng:document.getElementById('slout').textContent}));
  cek('baru dibuat: tidak ada sisa data Way Apu di tab dan kepala halaman',!a.s.length&&a.kap===''&&/Belum ada data hujan/.test(a.sub),[a.s,a.kap,a.sub]);
  cek('koordinat sel, parameter DAS, elevasi sungai, lintang, dan elevasi tab 9 kosong',a.k===0&&a.v.every(x=>x==='')&&!a.cat&&!/43/.test(a.lereng),[a.k,a.v,a.cat,a.lereng]);
  cek('judul laporan dan peta memakai nama pekerjaan',a.j.every(x=>x.includes('DAS Uji Utara'))&&a.pl[0]==='Peta DAS Uji Utara'&&a.pl[1]==='DAS Uji Utara',[a.j,a.pl]);
  await pg.berkas('#fl','gpm.csv',csv);
  const b=await pg.evaluate(async S=>{const s=await sisa(S);await ke(10);const k=rpCardEl(10,'Debit bulanan');return{s,k:Object.keys(PG.coords).length,v:nilai('dalat','daz'),t:k.textContent,n:daQ().length,kap:await kapsul(),et:!!document.getElementById('daet')}},SEMUA).catch(e=>({s:[e.message],v:[],t:''}));
  cek('sesudah impor GPM: semua tab tanpa sisa data Way Apu',!b.s.length&&b.k===0,[b.s,b.k]);
  cek('9.2 tanpa luas dan lintang: diminta dilengkapi, bukan 0 m³/s',/data perlu dilengkapi/.test(b.t)&&/luas DAS/.test(b.t)&&/lintang DAS/.test(b.t)&&!/0,00/.test(b.t)&&b.n===0&&b.kap===''&&b.et,b);
  const l=await pg.evaluate(()=>lapor());cek('laporan 11.1 dan 11.2 sebelum DAS diisi: tanpa sisa, tanpa rujukan tabel kosong',!l.length,l);
  const x=await pg.evaluate(async v=>{await ubah(v);const D=HidroExcel.data();return{t:rpCardEl(10,'Debit bulanan').textContent,da:D.da,nama:D.nama,s:JSON.stringify(D).match(/.{0,30}way.?apu.{0,30}/i)}},DAS);
  cek('luas terisi, lintang belum ada: 9.2 hanya meminta lintang; Excel tanpa lembar debit andalan dan tanpa nama Way Apu',!/luas DAS/.test(x.t)&&/lintang DAS/.test(x.t)&&x.da===null&&!x.s,x);
  // batas DAS tanpa sungai: lintang dari titik tengah batas (3,35+3,43)/2
  await pg.berkas('#kml','das.kml',kml(false));const c=await pg.evaluate(()=>nilai('dalat','daz'));cek('batas DAS tanpa sungai: lintang 3,39 dari titik tengah batas, elevasi tetap kosong',Math.abs(c[0]-3.39)<.0011&&c[1]==='',c);
  await pg.berkas('#kml','das.kml',kml(true));await pg.evaluate(v=>ubah(v),DAS);
  const d=await pg.evaluate(async S=>({s:await sisa(S),v:nilai('dalat','daz'),n:daQ().length,A:LAST&&LAST.A,q:daQ().every(r=>isFinite(r.Q)&&r.Q>=0),kap:(await ke(10),await kapsul())}),SEMUA);
  cek('DAS lengkap: lintang utara dan elevasi 90 m dari sungai pengguna, 240 bulan debit terhitung',d.v[0]==='3.39'&&d.v[1]==='90'&&d.n===240&&d.q&&d.A===310&&/Q80/.test(d.kap),d);
  cek('DAS lengkap: semua tab tanpa sisa data Way Apu',!d.s.length,d.s);
  const l2=await pg.evaluate(()=>lapor());cek('laporan 11.1 dan 11.2 lengkap: tanpa sisa data Way Apu',!l2.length,l2);
  // isian pengguna, termasuk nilai yang kebetulan sama dengan bawaan, tetap sesudah disimpan dan dibuka lagi
  await pg.evaluate(()=>ubah({daz:'100',eH:'410'}));const q0=await pg.evaluate(()=>[LAST.mS,daQ()[7].Q]);await pg.muat();
  const e=await pg.evaluate(()=>({v:nilai('iA','iL','iS','iLc','iCN','eH','dalat','daz','rpt'),q:[LAST.mS,daQ()[7].Q]}));
  cek('simpan dan buka lagi: isian pengguna (termasuk elevasi 100 m) dan angka tetap',JSON.stringify(e.v.slice(0,8))===JSON.stringify([...Object.values(DAS).slice(0,2),DAS.iS,DAS.iLc,DAS.iCN,'410','3.39','100'])&&/DAS Uji Utara/.test(e.v[8])&&e.q.every((x,i)=>Math.abs(x-q0[i])<1e-9),[e,q0]);
  const f=await pg.evaluate(async()=>{await ubah({daz:'',dalat:''});return[DA.z,DA.lat,...nilai('dalat','daz')]});cek('isian lintang dan elevasi yang dihapus kembali ke nilai dari DAS, bukan 0',f[0]===null&&f[1]===null&&f[2]==='3.39'&&f[3]==='90',f);
  await pg.context().close()})();

 const lama=(async()=>{const pg=await buka(false);await pg.kosong('DAS Lama');await pg.berkas('#fl','gpm.csv',csv);await pg.evaluate(v=>ubah(v),DAS);await pg.evaluate(()=>HidroProyek.save());
  // simpanan seperti versi sebelum ini: judul, elevasi, dan lintang contoh ikut tersimpan
  const isi=o=>pg.evaluate(async o=>{const p=await HidroProyek.get(HidroProyek.current().id);Object.assign(p.fields,o);await HidroProyek.put(p)},o),buka2=async()=>{await pg.reload({waitUntil:'commit'});await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current(),null,{timeout:60000});await pg.siap()};
  const J={'#rpt':'Analisis Hujan Rencana dan Hidrograf Banjir DAS Way Apu Berbasis Data Satelit GPM IMERG','#rct':'Laporan Hasil Perhitungan Hidrologi DAS Way Apu','#pltit':'Peta DAS Way Apu','#plnm':'DAS Way Apu','#dalat':'-3.5','#daz':'100'};
  await isi({...J,'#eH':'520','#eM':'312','#eD':'96'});await buka2();
  const a=await pg.evaluate(()=>({v:nilai('eH','eM','eD','dalat','daz'),j:nilai('rpt','rct'),pl:[PG.pl.title,PG.pl.das],A:nilai('iA','iCN'),lat:daLat()}));
  cek('simpanan lama: elevasi, lintang, dan judul contoh dibersihkan; parameter DAS pengguna tetap',a.v.every(x=>x==='')&&a.j.every(x=>x.includes('DAS Lama'))&&a.pl.join()==='Peta DAS Lama,DAS Lama'&&a.A.join()==='310,72'&&Number.isNaN(a.lat)===true,a);
  await isi({...J,'#rpt':'Kajian Banjir Sungai Lama','#eH':'520','#eM':'300','#eD':'96','#dalat':'3.2','#daz':'250'});await buka2();
  const b=await pg.evaluate(()=>nilai('rpt','eH','eM','eD','dalat','daz'));cek('simpanan lama yang sudah diisi pengguna tidak berubah',b.join('|')==='Kajian Banjir Sungai Lama|520|300|96|3.2|250',b);
  await pg.context().close()})();

 const lain=(async()=>{const pg=await buka(true);await pg.evaluate(()=>diam(1500));const a=await pg.evaluate(()=>({v:nilai('eH','eM','eD','dalat','daz','iA'),j:nilai('rpt'),n:Object.keys(PG.coords).length,cat:!!document.getElementById('dasnote'),q:LAST.mS}));
  cek('data contoh Way Apu tidak berubah (elevasi, lintang, judul, Qp 518,9 m³/s)',a.v.join()==='520,312,96,-3.561,312,451.26'&&/DAS Way Apu/.test(a.j[0])&&a.n===8&&a.cat&&Math.abs(a.q-518.94)<.05,a);await pg.context().close();
  const hp=await buka(false,360,'en');await hp.kosong('Upper Basin');await hp.berkas('#fl','gpm.csv',csv);await hp.evaluate(()=>ke(10));
  const h=await hp.evaluate(()=>{const k=rpCardEl(10,'Debit bulanan')||document.getElementById('damock');return{t:k.textContent,p:document.getElementById('dacl').textContent,z:document.querySelector('#daz~small').textContent,w:document.documentElement.scrollWidth,wk:Math.round(k.getBoundingClientRect().right)}});await hp.screenshot({path:TMP+'/uji-kosong-hp.png'});
  cek('HP 360 px, bahasa Inggris: pesan 9.1 dan 9.2 diterjemahkan, tanpa geser samping',/data to be completed/.test(h.t)&&/Enter the catchment area/.test(h.t)&&/Enter the catchment latitude/.test(h.p)&&/blank = 100 m/.test(h.z)&&h.w<=361&&h.wk<=360,h);await hp.context().close()})();
 await Promise.all([baru,lama,lain].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
