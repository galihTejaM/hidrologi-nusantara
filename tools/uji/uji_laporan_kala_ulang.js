// Uji laporan 11.2: tabel semua kartu memakai kala ulang yang dipilih pengguna, juga bila laporan dibuat tepat sesudah artikel 11.1
// tepat sesudah kala ulang diganti, atau saat gambar grid hidrograf lambat dibuat. Artikel dan grid hidrograf mengganti #iT sementara, sedangkan sebagian kartu digambar tertunda (setTimeout).
const {chromium}=require('playwright'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,900))};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(vp,cpu)=>{const c=await br.newContext({viewport:vp});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await sleep(2500);
  if(cpu)await(await c.newCDPSession(pg)).send('Emulation.setCPUThrottlingRate',{rate:cpu});
  await pg.evaluate(()=>{const f=v=>v.toFixed(1).replace('.',',');window.JEDA=t=>new Promise(r=>setTimeout(r,t));window.GANTI=v=>{$('#iT').value=v;calc()};
   // isi tabel laporan yang bergantung pada kala ulang, dan nilai seharusnya dari LAST
   window.BACA=async()=>{document.querySelectorAll('.card').forEach(c=>{delete c.__st;delete c.__hg});const B=(await rcIR()).filter(b=>b.t==='tbl'),a=k=>(B.flatMap(b=>b.rows).find(x=>x[0]===k)||[]).slice(1);
    return{T:$('#iT').value,semua:JSON.stringify(B.map(b=>[b.cap,b.head,b.rows])),hujan:a('hujan total')[0],amc:a('Curve Number')[1]===undefined?(B.flatMap(b=>b.rows).find(x=>x[0]==='Curve Number'&&x[2])||[])[2]:a('Curve Number')[1],qp:a('SCS-CN (hasil utama)')[0],harus:[f(LAST.P24)+' mm',LAST.isPMF?'AMC III':'AMC II',LAST.mS]}}});
  return pg};
 const samakan=(n,h)=>cek(n,h.hujan===h.harus[0]&&h.amc===h.harus[1]&&Math.abs(parseFloat(String(h.qp).replace(/\./g,'').replace(',','.'))-h.harus[2])<.06,{...h,semua:undefined});
 await Promise.all([(async()=>{const pg=await buka({width:1300,height:900}),a=await pg.evaluate(async()=>{await rpSiap();return BACA()});samakan('laporan saja: hujan, CN, dan Qp sesuai kala ulang 2 tahun',a);cek('Qp Way Apu 518,9 m³/s',a.qp==='518,9',a.qp);
   const b=await pg.evaluate(async()=>{await rpBuild();return BACA()});const A=JSON.parse(a.semua),Z=JSON.parse(b.semua);cek('laporan tepat sesudah artikel: semua tabel sama dengan laporan saja',b.semua===a.semua,[A.length,Z.length,...A.map((t,i)=>[t,Z[i]]).filter(([t,z])=>JSON.stringify(t)!==JSON.stringify(z)).map(([t,z])=>[t[0],(z||[])[2]])]);
   const d=await pg.evaluate(async()=>{GANTI('pmf');await JEDA(900);GANTI('0');return BACA()});samakan('laporan tepat sesudah PMF diganti ke kala ulang pertama',d)})(),
  // gambar tiap kala ulang dibuat lambat (kartu tertunda sempat digambar dengan kala ulang sementara), sesudahnya cepat (kartu dibaca segera)
  (async()=>{const pg=await buka({width:1300,height:900}),d=await pg.evaluate(async()=>{const asli=rpSvg,T0=$('#iT').value;let im=null;await rpSiap();
    window.rpSvg=async(...x)=>{if($('#iT').value!==T0){await JEDA(230);return im||(im=await asli(...x))}return im||(im=await asli(...x))};const h=await BACA();window.rpSvg=asli;return h});samakan('gambar grid hidrograf lambat: tabel tetap memakai kala ulang pilihan',d)})(),
  (async()=>{const pg=await buka({width:360,height:780},4),d=await pg.evaluate(async()=>{const T0=$('#iT').value;GANTI('pmf');await JEDA(900);GANTI(T0);return BACA()});samakan('HP 360 px, CPU 4x: laporan tepat sesudah PMF diganti kembali',d);
   const p=await pg.evaluate(async()=>{GANTI('pmf');return BACA()});samakan('HP 360 px, CPU 4x: laporan PMF memakai PMF di semua tabel',p)})()]);
 cek('tidak ada galat halaman',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
