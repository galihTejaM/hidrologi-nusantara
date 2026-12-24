// Uji isi laporan 11.1 dan 11.2 mengikuti analisa terkini: peta tab 10 tiap tema, kartu 6.1 (sembilan skenario) dan 6.3 (kejadian nyata),
// model sub-DAS sebagai hitungan utama, versi produk GPM tidak ditulis tetap, rujukan antarbagian, dan pilihan pengguna yang tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_isi_laporan.js [folder gambar]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html',DIR=path.join(__dirname,'..','..','cn-data'),OUT=process.argv[2];
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async w=>{const c=await br.newContext({viewport:{width:w,height:850}});await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
  await c.route(/\/cn-data\//,r=>{const p=path.join(DIR,decodeURIComponent(new URL(r.request().url()).pathname.split('/cn-data/')[1]));return fs.existsSync(p)?r.fulfill({headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(p)}):r.fulfill({status:404,body:''})});
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t));
   window.pilihan=()=>JSON.stringify([PG.pl.tema,PG.pl.title,PG.pl.sub,PG.hide,document.getElementById('iT').value,LAST.mS,LAST.lump.mS]);
   window.isi=IR=>({peta:IR.filter(b=>b.peta).map(b=>({k:b.peta,cap:b.cap,w:b.w,src:b.src})),cap:IR.filter(b=>b.cap).map(b=>b.cap),bab:IR.filter(b=>/^(h2c?|sec|h1)$/.test(b.t)).map(b=>(b.n+' '+b.x).trim()),x:IR.filter(b=>b.x).map(b=>b.x).join('\n'),id:Object.fromEntries(IR.filter(b=>b.t==='sec'&&b.app).map(b=>[b.app,b.x])),
    rows:IR.filter(b=>b.t==='tbl').map(b=>[b.cap,b.head,b.rows])})});
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(URL_);await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroCNA&&!document.getElementById('boot'),null,{timeout:90000});await p.waitForTimeout(2000);return p};
 const lapor=p=>p.evaluate(async()=>isi(await rcIR()));
 const p=await buka(1300);
 console.log('Laporan 11.2, data contoh Way Apu');
 const P0=await p.evaluate(()=>pilihan()),A=await lapor(p);
 cek('satu peta, tema tanpa data ditandai',A.peta.length===1&&A.peta[0].k==='hujan'&&/Peta elevasi DEM, jenis tanah dan tutupan lahan belum dapat ditampilkan.*\[data perlu dilengkapi\]/.test(A.x),A.peta.map(q=>q.cap));
 cek('sembilan skenario CN dan lag masuk laporan',A.rows.some(r=>/Sembilan skenario CN dan lag$/.test(r[0])&&r[2].length===9),A.cap.filter(c=>/kenario/.test(c)));
 const SK=(X,awal)=>[24,48,72].every(n=>X.cap.some(c=>c.includes(`Hidrograf hujan ${n} jam, semua kala ulang`))&&X.rows.some(r=>awal(n).test(r[0]||'')&&r[2].length>=8));
 cek('skenario 24, 48, 72 jam: grafik dan tabel semua kala ulang, resapan, kejadian tercatat, urutan hari, dan parameter',SK(A,n=>new RegExp(`Rincian hujan ${n} jam`))&&[/Hujan tiap jam dan hidrograf/,/Hujan yang meresap/,/27 kejadian tercatat, hujan 2/,/27 kejadian tercatat, hujan 3/,/urutan hari, hujan 2/,/urutan hari, hujan 3/,/Parameter yang memengaruhi debit puncak/].every(r=>A.cap.some(c=>r.test(c))),A.cap.filter(c=>/hujan/i.test(c)));
 cek('kejadian nyata belum ada: bagiannya tidak muncul',!A.bab.some(b=>/kejadian nyata/i.test(b)));
 cek('sub-DAS + Muskingum disebut hitungan utama, bukan pembanding',/17 sub-DAS: hidrograf setiap sub-DAS ditelusuri/.test(A.x)&&!/cara lain[^.]*Muskingum/.test(A.x));
 cek('versi produk GPM tidak ditulis tetap',!/V06|versi 06/.test(A.x+JSON.stringify(A.rows))&&/versi produk: data perlu dilengkapi/.test(A.x));
 const langkah=(A.x.match(/.*⟪P:\d⟫.*/g)||[]),ke=q=>{const l=langkah.find(t=>q.test(t));return l&&A.id[l.match(/P:(\d)/)[1]]};
 cek('tahapan merujuk bagian yang benar',ke(/kepekaan/)==='Analisis lanjutan'&&ke(/alibrasi/)==='Kalibrasi dan validasi'&&ke(/debit andalan/)==='Debit andalan',langkah);
 cek('pilihan peta, kala ulang, dan debit tetap (518,9 dan 636,7)',await p.evaluate(()=>pilihan())===P0&&Math.abs(JSON.parse(P0)[5]-518.9)<.05&&Math.abs(JSON.parse(P0)[6]-636.7)<.05,P0);
 cek('kartu 5.5, 6.1, dan 6.3 kembali tidak ikut laporan sesudah selesai',await p.evaluate(()=>['hdbox','kpbox','bkbox'].every(i=>document.getElementById(i).classList.contains('norc'))));

 console.log('Semua peta dan satu kejadian nyata');
 await p.evaluate(async()=>{document.querySelector('#nv button[data-i="6"]').click();await jeda(600);document.getElementById('cnaget').click()});await p.waitForFunction(()=>CNA.st==='siap'||CNA.st==='gagal',null,{timeout:60000});
 await p.evaluate(()=>document.getElementById('cnause').click());await p.waitForFunction(()=>PG.lc&&PG.soil&&CNC,null,{timeout:60000});
 // DEM tiruan: bidang miring; hanya tampilannya yang diuji
 await p.evaluate(async()=>{const V=PG.polys.flatMap(q=>q.rings.flat()),X=V.map(v=>v[0]),Y=V.map(v=>v[1]),b=[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)],g=.02,w=b[0]-g,s=b[1]-g,e=b[2]+g,n=b[3]+g,nx=200,ny=160,z=new Float32Array(nx*ny);for(let r=0;r<ny;r++)for(let k=0;k<nx;k++)z[r*nx+k]=10+k*6;PG.dem={w,s,e,n,nx,ny,z,url:null,name:'tiruan.tif',info:'uji'};demMask();PG.dem.url=demImg();
  const jam=Array(48).fill(0);[2,5,12,20,14,8,3].forEach((v,i)=>jam[14+i]=v);const d=document.getElementById('bkdata');d.value=JSON.stringify({v:1,pil:0,e:[{m:'2012-07-26',s:'2012-07-27',z:9,src:'berkas',p:{'*':jam}}]});d.dispatchEvent(new Event('change',{bubbles:true}));
  PG.pl.tema='soil';PG.pl.title='Judul saya';PG.hide.riv=true;PG.hide.soil=true;pgRender();await jeda(800)});
 const P1=await p.evaluate(()=>pilihan()),t0=Date.now(),B=await p.evaluate(async()=>{let tanah;const A=HidroTemaPeta.semua;HidroTemaPeta.semua=g=>A(async k=>{if(k==='soil')tanah={img:!!document.querySelector('#plsvg image[data-op="soil"]'),t:[...document.querySelectorAll('#plsvg text')].map(t=>t.textContent)};return g(k)});try{return{...isi(await rcIR()),tanah}}finally{HidroTemaPeta.semua=A}});console.log(`    (disusun ${((Date.now()-t0)/1000).toFixed(1)} dtk)`);
 cek('empat peta: hujan, elevasi, jenis tanah, tutupan lahan',B.peta.map(q=>q.k).join()==='hujan,dem,soil,lc'&&['Peta DAS, jaringan','Peta Elevasi DAS','Peta Jenis Tanah DAS','Peta Tutupan Lahan DAS'].every((t,i)=>B.peta[i].cap.includes(t)),B.peta.map(q=>q.cap));
 cek('gambar keempat peta berbeda dan cukup tajam',new Set(B.peta.map(q=>q.src)).size===4&&B.peta.every(q=>q.w>=1700&&q.src.length>50000),B.peta.map(q=>[q.w,q.src.length]));
 cek('tanpa catatan data kurang; kelas terluas ditulis',!/belum dapat ditampilkan/.test(B.x)&&/Kelompok tanah terluas adalah HSG D/.test(B.x)&&/Tutupan lahan terluas adalah/.test(B.x)&&/berkisar [\d.,]+ sampai [\d.,]+ m/.test(B.x),B.x.match(/.*terluas adalah.*/g));
 cek('kejadian nyata masuk laporan dengan tabel dan hidrograf',B.bab.some(b=>/Banjir kejadian nyata/.test(b))&&B.rows.some(r=>r[1]&&r[1].includes('Hujan terlebat (mm/jam)')&&r[2].length===1&&!r[1].includes(''))&&B.cap.some(c=>/Gambar.*Hidrograf kejadian nyata/.test(c)),[B.bab.filter(b=>/nyata/.test(b)),B.cap.filter(c=>/ejadian/.test(c))]);
 cek('peta jenis tanah tetap memuat warna tanah walau lapisannya sedang dimatikan; judul pilihan dipakai',B.tanah.t.includes('Judul saya')&&B.tanah.img&&!B.tanah.t.some(t=>/Sel GPM/.test(t)),B.tanah);
 cek('penjelasan hidrograf kejadian nyata tidak menyebut hujan rencana 2 tahun',await p.evaluate(async()=>{await rcMake(()=>{});return RC.svgs.some(s=>/bukan\s+dari\s+hujan\s+rencana/.test(s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')))}));
 cek('tema, judul, dan lapisan pilihan pengguna tetap',await p.evaluate(()=>pilihan())===P1,[P1]);
 if(OUT)B.peta.forEach(q=>fs.writeFileSync(path.join(OUT,q.k+'.png'),Buffer.from(q.src.split(',')[1],'base64')));
 console.log('Jurnal 11.1');
 const J=await p.evaluate(async()=>isi(await rpBuild()));
 cek('kejadian nyata, tanpa versi GPM tetap, rujukan V07 bila tak diketahui versinya',J.bab.some(b=>/Banjir Kejadian Nyata/.test(b))&&J.cap.some(c=>/hujan kejadian nyata/.test(c))&&!/V06|versi 06/.test(J.x)&&/perlu dilengkapi\]/.test(J.x),J.bab);
 cek('jurnal: skenario 24, 48, 72 jam dengan grafik dan tabel semua kala ulang',J.bab.some(b=>/Skenario Hujan Ekstrem 1, 2, dan 3 Hari/.test(b))&&SK(J,n=>new RegExp(`Hasil skenario hujan ${n} jam`)),[J.bab,J.cap]);
 cek('Muskingum dijelaskan sekali, sebagai cara utama',(J.x.match(/O₂ = C₀·I₂/g)||[]).length===1&&!/Model sub-DAS menghitung hidrograf tiap sub-DAS/.test(J.x));
 cek('tanpa undefined atau NaN',!/undefined|NaN/.test(A.x+B.x+J.x+JSON.stringify([A.rows,B.rows,J.rows])));
 // PMF dipilih di bilah atas: bagian skenario lengkap; laporan 11.2 dirinci untuk PMF, jurnal 11.1 untuk kala ulang desain jurnal (100 tahun), keduanya memuat hidrograf PMF
 const M=await p.evaluate(async()=>{const e=document.getElementById('iT'),v=e.value;e.value='pmf';calc();const o=[isi(await rcIR()),isi(await rpBuild())];e.value=v;calc();return o});
 cek('PMF dipilih: grafik dan tabel skenario 24, 48, 72 jam ada, rincian ditulis PMF, taksiran PMP diberi tanda',SK(M[0],n=>new RegExp(`Rincian hujan ${n} jam`))&&SK(M[1],n=>new RegExp(`Hasil skenario hujan ${n} jam`))&&/hujan rencana 1, 2, dan 3 hari untuk PMF/.test(M[0].x)&&/hujan tiap jam dan debit sungai untuk PMF/.test(M[0].x)&&M[1].cap.some(c=>/hujan 1, 2, dan 3 hari \(T = 100 tahun\)/.test(c))&&M.every(m=>m.cap.some(c=>/Hidrograf PMF hujan 24, 48, dan 72 jam/.test(c))&&m.cap.some(c=>/Perhitungan PMP 24, 48, dan 72 jam/.test(c))&&/taksiran karena faktor K/.test(m.x))&&!/PMF tahun/.test(JSON.stringify(M)),M.map(m=>m.cap.filter(c=>/hujan/i.test(c))));
 // tata letak: peta tidak keluar halaman
 const L=await p.evaluate(async()=>{await rcMake(()=>{});return{n:RC.n,peta:RC.IR.filter(b=>b.peta).length,g:RC.svgs.filter(s=>/Peta (Elevasi|Jenis Tanah|Tutupan Lahan) DAS/.test(s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '))).length,i:RC.svgs.findIndex(s=>/Peta\s+Jenis\s+Tanah\s+DAS/.test(s.replace(/<[^>]+>/g,' '))&&/<image/.test(s))}});
 cek(`laporan tersusun ${L.n} halaman`,L.n>40&&L.peta===4&&L.g>=3,L);
 if(OUT)fs.writeFileSync(path.join(OUT,'hal.svg'),await p.evaluate(i=>RC.svgs[i].replace('%W%',794).replace('%H%',1123),L.i));
 cek('tanpa galat halaman',!err.length,err);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
