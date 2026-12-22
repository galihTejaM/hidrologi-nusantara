// Uji hemat token Asisten AI: jawaban lokal tanpa AI, cache jawaban umum di HP, riwayat dipangkas,
// basis pengetahuan ringkas, dan memastikan jawaban AI tidak pernah mengubah isian/hasil analisa.
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_asisten_hemat.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const KB=require('../../www/js/asisten-pengetahuan.js');
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,400))};
const OUT=process.env.OUT||(require('./folder').TMP+'/pt');require('fs').mkdirSync(OUT,{recursive:true});
const JAWAB='Menurut saya **CN** perlu diubah menjadi 90 dan Qp menjadi 999 m³/s. <img src=x onerror="window.__xss=1">';
async function siap(br,lg){const c=await br.newContext({viewport:{width:360,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.route('**/js/asisten-config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.HIDRO_ASISTEN={server:'https://tiruan.example',uji:true};"}));
 await c.route(/tile\.openstreetmap|arcgisonline|opentopomap/,r=>r.abort());
 await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')},lg);
 const minta=[];await c.route('https://tiruan.example/**',r=>{minta.push(JSON.parse(r.request().postData()||'{}'));r.fulfill({contentType:'application/json',body:JSON.stringify({model:'Uji',jawaban:JAWAB+' #'+minta.length})})});
 const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);
 await pg.click('#home >> text=/Way Apu/');await sleep(4500);
 await pg.evaluate(()=>{window.HidroCloud=Object.assign(window.HidroCloud||{},{user:()=>({getIdToken:async()=>'tok'})})});
 return {c,pg,err,minta}}
const tanya=async(pg,q)=>{await pg.fill('#aist',q);await pg.click('#aisf .tsend');await sleep(1300)};
const akhir=pg=>pg.$eval('#aisl .ais-m:last-child',e=>({t:e.textContent,lokal:e.classList.contains('ais-lokal'),tombol:!!e.querySelector('[data-aisai]')}));
const keTab=async(pg,i)=>{await pg.evaluate(i=>document.querySelector(`#nv button[data-i="${i}"]`).click(),i);await sleep(2200)};
// semua isian analisa + ringkasan hasil (untuk membuktikan AI tidak mengubah apa pun)
const potret=pg=>pg.evaluate(()=>JSON.stringify({isian:[...document.querySelectorAll('main input,main select,main textarea,section input,section select')].map(e=>e.id+'='+(e.type==='checkbox'?e.checked:e.value)),
 hasil:typeof LAST!=='undefined'&&LAST?[LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.CN,LAST.P24]:null}));

(async()=>{
 console.log('Basis pengetahuan');
 cek('semua bagian fitur ringkas (≤ 500 karakter) dan berkata kunci',KB.FITUR.every(b=>b.teks.length<=500&&b.kata.length>=3),KB.FITUR.filter(b=>b.teks.length>500).map(b=>b.id));
 cek('semua istilah punya definisi Indonesia dan English',KB.ISTILAH.every(e=>e.id&&e.en&&e.k.length));
 cek('cari: "ekspor laporan Word" -> langkah 11 paling atas',KB.cari('Bagaimana ekspor laporan ke Word?')[0].id==='l11');
 cek('cari: maksimal 3 bagian',KB.cari('data das hujan rencana hidrograf waduk andalan peta laporan').length===3);
 cek('cari: pertanyaan di luar aplikasi -> tanpa bagian',KB.cari('resep rendang padang').length===0);
 cek('istilah dikenali hanya untuk pertanyaan definisi',!!KB.istilah('Apa itu CN?')&&!!KB.istilah('what is the PMP')&&!KB.istilah('Apakah CN 75 wajar untuk DAS saya?')&&!KB.istilah('Apa itu langkah berikutnya'));
 const br=await chromium.launch();
 {console.log('Jawaban lokal (bahasa Indonesia)');const {c,pg,err,minta}=await siap(br,'id');
  await pg.click('#home [data-ui="asisten"]').catch(()=>pg.evaluate(()=>HidroAsisten.buka()));await sleep(700);
  if(!await pg.$('#aisf'))await pg.evaluate(()=>HidroAsisten.buka()),await sleep(600);
  await tanya(pg,'Halo');let a=await akhir(pg);
  cek('salam dijawab lokal tanpa memanggil server',a.lokal&&minta.length===0&&/Halo/.test(a.t),a);
  await tanya(pg,'Apa itu CN?');a=await akhir(pg);
  cek('"Apa itu CN?" dijawab lokal dengan rumus S dan acuan NRCS',a.lokal&&minta.length===0&&/25400\/CN − 254/.test(a.t)&&/NRCS/.test(a.t)&&a.tombol,a);
  await pg.click('#aisl .ais-m:last-child [data-aisai]');await sleep(1300);
  cek('"Tanya AI lebih rinci" mengirim ke AI',minta.length===1&&minta[0].pesan.at(-1).content==='Apa itu CN?',minta[0]&&minta[0].pesan);
  cek('jawaban lokal tidak ikut riwayat yang dikirim',minta[0].pesan.length===1,minta[0].pesan);
  cek('HTML dari AI tidak dijalankan',!(await pg.evaluate(()=>window.__xss)));
  await pg.screenshot({path:OUT+'/hemat_lokal.png'});
  console.log('Cache jawaban umum di HP');
  await tanya(pg,'Apa beda HSS Snyder dan SCS?');
  const c2=await pg.evaluate(()=>{const c=JSON.parse(localStorage.getItem('hidro-ai-cache')||'{}');return Object.keys(c)});
  cek('jawaban umum pertama tidak disimpan bila sudah ada riwayat (bukan pertanyaan pertama)',!c2.some(k=>/snyder/.test(k)),c2);
  await c.close()}
 {let {c,pg,err,minta}=await siap(br,'id');await pg.evaluate(()=>HidroAsisten.buka());await sleep(600);
  await tanya(pg,'Apa beda HSS Snyder dan SCS?');
  cek('pertanyaan umum pertama dikirim ke AI',minta.length===1&&minta[0].konteks===null,minta[0]&&minta[0].konteks);
  cek('lalu disimpan di HP',await pg.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('hidro-ai-cache')||'{}')).length===1));
  // RIWAYAT tetap ada di sesi ini; mulai sesi baru (muat ulang) agar menjadi pertanyaan pertama lagi
  // percakapan baru (halaman baru, localStorage sama) agar menjadi pertanyaan pertama lagi
  const pg2=await c.newPage();pg2.on('pageerror',e=>err.push(e.message));await pg2.goto('http://127.0.0.1:8790/index.html');await pg2.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1500);
  if(await pg2.$('#home >> text=/Way Apu/'))await pg2.click('#home >> text=/Way Apu/'),await sleep(3500);
  await pg.close();pg=pg2;
  await pg.evaluate(()=>{window.HidroCloud=Object.assign(window.HidroCloud||{},{user:()=>({getIdToken:async()=>'tok'})})});
  await pg.evaluate(()=>HidroAsisten.buka());await sleep(600);
  await tanya(pg,'apa beda hss snyder dan scs');const a=await akhir(pg);
  cek('pertanyaan sama (huruf kecil, tanpa ?) dari cache HP, tanpa server',minta.length===1&&/tersimpan di HP/.test(a.t),{n:minta.length,t:a.t.slice(-60)});
  console.log('Riwayat dipangkas');
  for(let i=0;i<6;i++)await tanya(pg,'Pertanyaan lanjutan nomor '+i+' tentang hidrograf banjir?');
  const p=minta.at(-1).pesan;
  cek('riwayat terkirim maks 8 pesan',p.length<=8,p.length);
  cek('jawaban AI lama dipotong ≤ 600 karakter, jawaban terakhir utuh',p.filter(m=>m.role==='assistant').every(m=>m.content.length<=602));
  cek('tanpa galat JS',!err.length,err);await c.close()}
 {console.log('Pemandu langkah 5: jawaban lokal dari aturan aplikasi');const {c,pg,err,minta}=await siap(br,'id');
  await keTab(pg,2);const sebelum=await potret(pg);
  await pg.tap('#aifab');await sleep(700);
  await pg.click('#sheet .ais-qb >> nth=0');await sleep(900);let a=await akhir(pg);
  const saran=await pg.evaluate(()=>HidroPemandu.ringkasan('2').saran_pemandu);
  cek('"Apa langkah berikutnya?" dijawab lokal = saran pemandu + peringatan',a.lokal&&minta.length===0&&a.t.includes(saran.slice(0,30))&&/Perlu diperhatikan/.test(a.t),a);
  await pg.click('#sheet .ais-qb >> nth=1');await sleep(1300);
  cek('"Jelaskan peringatan" (ada peringatan) dikirim ke AI dengan ringkasan langkah',minta.length===1&&minta[0].konteks&&minta[0].konteks.pemandu&&/^5\./.test(minta[0].konteks.pemandu.langkah),minta[0]&&minta[0].konteks);
  await pg.screenshot({path:OUT+'/hemat_pemandu.png'});
  await pg.evaluate(()=>{const b=document.querySelector('#sheet .close,[data-ui="close"]');b&&b.click()});await sleep(500);
  const sesudah=await potret(pg);
  cek('jawaban AI ("ubah CN menjadi 90, Qp 999") TIDAK mengubah isian maupun hasil analisa',sebelum===sesudah,{a:sebelum.length,b:sesudah.length});
  cek('tanpa galat JS',!err.length,err);await c.close()}
 for(const [lg,q,lokal] of [['en','What is PMP?',true],['zh','什么是 CN？',false],['ja','CNとは何ですか',false]]){const {c,pg,err,minta}=await siap(br,lg);
  await pg.evaluate(()=>HidroAsisten.buka());await sleep(600);await tanya(pg,q);const a=await akhir(pg);
  cek(`bahasa ${lg}: ${lokal?'istilah dijawab lokal':'dikirim ke AI (definisi lokal hanya ID/EN)'}`,lokal?(a.lokal&&minta.length===0&&/Hershfield/.test(a.t)):(!a.lokal&&minta.length===1),{a,n:minta.length});
  if(lokal)cek(`bahasa ${lg}: label jawaban lokal diterjemahkan`,/Local answer/.test(a.t),a.t.slice(-80));
  cek(`bahasa ${lg}: tanpa galat JS`,!err.length,err);await c.close()}
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
