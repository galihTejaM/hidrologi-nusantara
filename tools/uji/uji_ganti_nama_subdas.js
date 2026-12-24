// Uji ganti nama sub-DAS SD-n menurut letak (nama-subdas.js): hanya nama yang berubah, isian baris dan Qp tetap, ikut ke Excel,
// tersimpan dan pulih saat pekerjaan dibuka lagi, kembali semula, impor baru memakai nama berkasnya, 4 bahasa. Tidak perlu internet.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_ganti_nama_subdas.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(b='id',lebar=360,tema='light')=>{const c=await br.newContext({viewport:{width:lebar,height:780},colorScheme:tema});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=t=>new Promise(r=>setTimeout(r,t));
   window.kmlDari=P=>'<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'+P.map(p=>`<Placemark><name>${p.name}</name><MultiGeometry>${p.rings.map(r=>`<Polygon><outerBoundaryIs><LinearRing><coordinates>${r.concat([r[0]]).map(v=>v.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`).join('')}</MultiGeometry></Placemark>`).join('')+'</Document></kml>';
   // sub-DAS contoh diberi nama SD-n dengan urutan dibalik: pencocokan harus menurut letak, bukan urutan
   window.kmlSd=()=>kmlDari(DEFGIS.polys.map((p,i,a)=>({name:'SD-'+(i+1),rings:a[a.length-1-i].rings})));
   window.benar=()=>DEFGIS.polys.map(p=>p.name).reverse().join();
   window.klik=async(k,t=2500)=>{document.querySelector(`[data-nm="${k}"]`).click();await jeda(t)};
   window.st=()=>({q:[LAST.mS,LAST.mN,LAST.mI,LAST.mK].join(),nama:PG.polys.map(p=>p.name).join(),tabel:SB.rows.map(r=>r.nm).join(),isi:JSON.stringify(SB.rows.map(r=>[r.A,r.L,r.Lc,r.S,r.CN,r.Lr])),das:['iA','iL','iLc','iS'].map(k=>document.getElementById(k).value).join(),cat:document.getElementById('sbnama').value})},b);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const k=document.documentElement.classList,s=typeof LAST==='undefined'||!LAST||!LAST.sd||!window.HidroProyek||!HidroProyek.current()||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},null,{timeout:120000,polling:100});
  pg.sd=async()=>{const k=await pg.evaluate(()=>kmlSd());await pg.setInputFiles('#kml',{name:'sub-das-otomatis.kml',mimeType:'text/xml',buffer:Buffer.from(k)});await sleep(3500)};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await sleep(1500);return pg};
 const utama=async()=>{const pg=await buka();
  const kunci=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);cek('Qp SCS T2 Way Apu tetap 518,9 (sub-DAS) dan 636,7 (DAS utuh)',Math.abs(kunci[0]-518.9)<.06&&Math.abs(kunci[1]-636.7)<.06,kunci);
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji nama',meta:{data:'contoh'}})})]);await sleep(1500);await pg.siap();await pg.sd();
  // isian pengguna di baris ke-3 dan CN baris ke-5 tidak boleh hilang
  const a=await pg.evaluate(async()=>{for(const [i,k,v] of [[2,'L',7.77],[4,'CN',66]]){const e=document.querySelector(`#sbbox [data-sb="${i}"][data-k="${k}"]`);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await jeda(800)}document.querySelector('#nv button[data-i="6"]').click();await jeda(1500);return st()});
  cek('awal: SD-1 … SD-17, isian baris diketik',/^SD-1,SD-2/.test(a.nama)&&/7\.77/.test(a.isi)&&/66/.test(a.isi),a);
  const u=await pg.evaluate(async()=>{await klik('contoh',400);return{t:[...document.querySelectorAll('#nmbox tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent)),nama:PG.polys[0].name,lebar:document.documentElement.scrollWidth}});
  cek('usulan 17 baris menurut letak (cocok 100%), belum diterapkan, HP 360 px tidak melebar',u.t.length===17&&u.t.every(r=>r[2]==='100')&&u.nama==='SD-1'&&u.lebar<=360,u);
  const b=await pg.evaluate(async()=>{await klik('pakai');return st()}),w=await pg.evaluate(()=>benar());
  cek('nama menjadi W… sesuai letak di peta dan tabel',b.nama===w&&b.tabel===w,b);
  cek('Qp empat HSS, isian tiap baris, dan Parameter DAS tidak berubah',b.q===a.q&&b.isi===a.isi&&b.das===a.das,[a,b]);
  const x=await pg.evaluate(async()=>{await new Promise(r=>{const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=r;document.head.append(s)});const wb=HidroExcel.build(ExcelJS,HidroExcel.data()),h=wb.getWorksheet('Sub-DAS'),o=[];h.eachRow(r=>o.push(r.getCell(1).value));let sd=0;wb.eachSheet(s=>s.eachRow(r=>r.eachCell(c=>{if(/^SD-\d+$/.test(c.value))sd++})));return{n:o.filter(v=>/^W\d+$/.test(v)).join(),sd}});
  cek('Excel memakai nama W…, tidak ada SD-n',x.n===w&&x.sd===0,x);
  // CN per sub-DAS dari peta dicari lewat nama: ikut diganti
  const cn=await pg.evaluate(async()=>{const L=CNC;CNC={subs:PG.polys.map((p,i)=>({name:p.name,cn:60+i}))};const c0=PG.polys.map(p=>sbCnOf(p.name)).join(),gambar=window.pgRender;window.pgRender=()=>{};const e=document.getElementById('sbnama'),v=e.value,ub=async v=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
   ub('{}');const c1=PG.polys.map(p=>sbCnOf(p.name)).join(),n1=PG.polys[0].name;ub(v);const c2=PG.polys.map(p=>sbCnOf(p.name)).join();CNC=L;window.pgRender=gambar;await jeda(1500);return{c0,c1,c2,n1}});
  cek('CN sub-DAS dari peta tetap menempel pada sub-DAS yang sama',cn.n1==='SD-1'&&/^60,61/.test(cn.c0)&&cn.c0===cn.c1&&cn.c0===cn.c2,cn);
  await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(1000);await pg.siap();const d=await pg.evaluate(()=>st());
  cek('pekerjaan dibuka lagi: nama W…, isian, dan Qp sama',d.nama===w&&d.tabel===w&&d.isi===b.isi&&d.q===b.q,[b,d]);
  const s=await pg.evaluate(async()=>{await klik('asal');return st()});cek('"Kembalikan nama semula": SD-n lagi, Qp tetap',s.nama===a.nama&&s.q===a.q&&s.cat==='{}',s);
  // nama dari berkas KML lewat tombol
  const k=await pg.evaluate(()=>kmlDari(DEFGIS.polys.map(p=>({name:'K'+p.name,rings:p.rings})))),pilih=async(isi)=>{const[f]=await Promise.all([pg.waitForEvent('filechooser'),pg.evaluate(()=>{document.querySelector('[data-nm="kml"]').click()})]);await f.setFiles({name:'nama.kml',mimeType:'text/xml',buffer:Buffer.from(isi)});await sleep(700)};
  await pilih(k);const m=await pg.evaluate(async()=>{await klik('pakai');return st()});cek('nama dari berkas KML pengguna, Qp tetap',m.nama===w.replace(/W/g,'KW')&&m.q===a.q,m);
  await pilih(k.replace(/(\d+\.\d+),(-\d)/g,(_,p,q)=>(+p+5)+','+q));const j=await pg.evaluate(()=>({t:document.getElementById('nmbox').textContent,n:PG.polys[0].name}));cek('KML dari lokasi lain ditolak dengan keterangan',/tidak cocok/.test(j.t)&&/^KW/.test(j.n),j);
  await pilih('bukan kml');cek('berkas rusak: ada keterangan',await pg.evaluate(()=>/tidak dapat dibaca/.test(document.getElementById('nmbox').textContent)));
  await pg.sd();const z=await pg.evaluate(()=>st());cek('batas baru diimpor: nama mengikuti berkas baru',z.nama===a.nama&&z.cat==='{}',z);await pg.context().close()};
 const belah=async()=>{const pg=await buka('id',1366,'dark'),r=await pg.evaluate(()=>{const kt=(n,a,b,c,d)=>({name:n,rings:[[[a,b],[c,b],[c,d],[a,d]]],area:(c-a)*(d-b)}),P=[kt('SD-1',0,0,3,1),kt('SD-2',3,0,5,1),kt('SD-3',5,0,9,1),kt('SD-4',50,0,51,1)],Q=[kt('W1',0,0,5,1),kt('W2',5,0,8,1)];return HidroNamaSub.cocokkan(P,Q).map(q=>[q.baru,Math.round(q.cocok*100)])});
  cek('bagian terluas memakai W1, sisanya W1-2; tumpang 75% terhitung; di luar batas tetap SD-4',JSON.stringify(r)==='[["W1",100],["W1-2",100],["W2",75],["SD-4",0]]',r);
  await pg.sd();const g=await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="6"]').click();await jeda(1000);await klik('contoh',500);const h=document.querySelector('#nmbox h3');return{w:document.documentElement.scrollWidth,h:!!h}});cek('laptop tema gelap: tabel usulan tampil, tidak melebar',g.h&&g.w<=1366,g);await pg.context().close()};
 const bahasa=async h=>{const pg=await buka(h);await pg.sd();const t=await pg.evaluate(async()=>{const e=()=>document.getElementById('nmbox').innerText+' ';document.querySelector('#nv button[data-i="6"]').click();await jeda(1200);let o=e();await klik('contoh',900);o+=e();await klik('pakai');o+=document.getElementById('nmbox').textContent;return o});
  cek(h.toUpperCase()+': semua teks diterjemahkan',t.length>80&&!/Nama|Ambil|Pakai|Samakan|Letak|Hanya|Batal|Kembalikan|adalah/.test(t),t);await pg.context().close()};
 await Promise.all([utama(),belah(),bahasa('en')]);await Promise.all(['zh','ja'].map(bahasa));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
