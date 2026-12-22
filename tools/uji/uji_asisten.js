// Uji menu Asisten AI di 4 bahasa: tombol di beranda dan Setelan, layar "Segera hadir" tanpa panggilan jaringan,
// lalu mode aktif dengan server tiruan. Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_asisten.js (tangkapan: /tmp/pt/asisten_*.png)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i))};
require('fs').mkdirSync((require('./folder').TMP+'/pt'),{recursive:true});
async function siap(br,lg,server,tema){const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,colorScheme:tema||'light'});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.route('**/js/asisten-config.js',r=>r.fulfill({contentType:'application/javascript',body:`window.HIDRO_ASISTEN={server:'${server}',uji:true};`}));
 await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')},lg);
 const pg=await c.newPage(),err=[],luar=[];pg.on('pageerror',e=>err.push(e.message));pg.on('request',q=>{if(!/127\.0\.0\.1/.test(q.url())&&!q.url().startsWith('data:'))luar.push(q.url())});
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);return {c,pg,err,luar}}
(async()=>{const br=await chromium.launch();
 for(const lg of ['id','en','zh','ja']){console.log('Bahasa',lg);const {c,pg,err,luar}=await siap(br,lg);
  const chip=await pg.$('#home [data-ui="asisten"]');cek('tombol Asisten AI di beranda (tanpa login)',!!chip);
  cek('keterangan Segera hadir di kartu',/Segera|Coming|即将|近日/.test(await pg.$eval('#home [data-ui="asisten"]',e=>e.textContent)));
  if(lg==='id')await pg.screenshot({path:(require('./folder').TMP+'/pt/asisten_beranda.png')});
  const n0=luar.length;await chip.click();await sleep(700);
  const r=await pg.evaluate(()=>({mode:(document.querySelector('#sheet .ais')||{}).dataset,teks:document.querySelector('#sheet').innerText,form:!!document.querySelector('#aisf')}));
  cek('layar Segera hadir terbuka',r.mode&&r.mode.ais==='segera');cek('tidak ada kolom kirim aktif',!r.form);
  cek('tidak ada panggilan jaringan keluar',luar.length===n0,luar.slice(n0));
  if(lg!=='id')cek('tidak ada teks Indonesia tersisa',!/\b(dan|untuk|yang|hujan|segera|pekerjaan|donatur|belum)\b/i.test(r.teks),r.teks.match(/.{0,30}\b(dan|untuk|yang|hujan|segera|pekerjaan|donatur|belum)\b.{0,30}/i));
  await pg.screenshot({path:`${require('./folder').TMP}/pt/asisten_segera_${lg}.png`});
  await pg.click('#sheet [data-ui="about"]');await sleep(600);cek('tombol Hubungi penyusun membuka Tentang aplikasi',!!await pg.$('#sheet .abl'));
  await pg.evaluate(()=>document.querySelector('[data-ui="set"]').click());await sleep(700);
  cek('Setelan punya Asisten AI',!!await pg.$('#sheet [data-ui="asisten"]'));
  await pg.click('#sheet [data-ui="asisten"]');await sleep(700);cek('dari Setelan membuka layar Asisten',!!await pg.$('#sheet .ais[data-ais="segera"]'));
  cek('tanpa galat JS',!err.length,err);await c.close()}
 {console.log('Tema gelap');const {c,pg}=await siap(br,'id',null,'dark');await pg.click('#home [data-ui="asisten"]');await sleep(700);await pg.screenshot({path:(require('./folder').TMP+'/pt/asisten_segera_gelap.png')});await c.close()}
 {console.log('Mode aktif (server tiruan)');const {c,pg,err}=await siap(br,'id','https://tiruan.example');let tanya=null;
  await c.route('https://tiruan.example/**',r=>{tanya=r.request();r.fulfill({contentType:'application/json',body:JSON.stringify({model:'Gemini 3.8 Flash',jawaban:'## Bilangan Kurva\n**CN** (Curve Number) menggambarkan kemampuan lahan meloloskan *limpasan*.\n\n* Retensi: $S = \\frac{25400}{CN} - 254$ mm\n* Limpasan: $Q = \\frac{(P - 0{,}2S)^{2}}{P + 0{,}8S}$\n\n| Kelompok tanah | CN hutan | CN sawah | CN permukiman |\n|---|---|---|---|\n| A | 30 | 62 | 77 |\n| D | 77 | 81 | 92 |\n\n<b>bukan HTML</b>'})})});
  cek('kartu tanpa Segera, tertulis Mode uji coba',await pg.$eval('#home [data-ui="asisten"]',e=>!/Segera/.test(e.textContent)&&/uji coba/.test(e.textContent)));
  await pg.click('#home [data-ui="asisten"]');await sleep(700);cek('layar chat terbuka',!!await pg.$('#sheet .ais[data-ais="chat"] #aisf'));cek('peringatan data pribadi mode uji coba',!!await pg.$('#sheet .ais-priv'));
  await pg.evaluate(()=>{window.HidroCloud=Object.assign(window.HidroCloud||{},{user:()=>({getIdToken:async()=>'tok123'})})});
  await pg.fill('#aist','Berapa CN wajar untuk sawah di tanah liat?');await pg.click('#aisf .tsend');await sleep(900);
  cek('permintaan membawa token login',!!tanya&&tanya.headers().authorization==='Bearer tok123');
  cek('jawaban tampil',(await pg.$$('#aisl .ais-m')).length===2);
  const fm=await pg.$eval('#aisl .ais-md',e=>({t:e.textContent,b:e.querySelectorAll('b').length,li:e.querySelectorAll('li').length,tb:!!e.querySelector('table'),h:!!e.querySelector('.ais-h'),sup:!!e.querySelector('sup'),
   mdl:(e.querySelector('.ais-mdl')||{}).textContent||'',lebar:document.documentElement.scrollWidth<=innerWidth,tbg:(()=>{const w=e.querySelector('.ais-tb');return w.clientWidth<=e.clientWidth})()}));
  cek('Markdown dirender (judul, tebal, daftar, tabel, pangkat)',fm.h&&fm.b===1&&fm.li===2&&fm.tb&&fm.sup,fm);
  cek('tanpa simbol mentah ** $ \\frac',!/\*\*|\$|\\frac|##/.test(fm.t),fm.t);
  cek('HTML dari AI tidak dijalankan',/<b>bukan HTML<\/b>/.test(fm.t));
  cek('nama model + waktu tampil',/Gemini 3\.8 Flash · [\d.,]+ s/.test(fm.mdl),fm.mdl);
  cek('tidak melebar di HP (tabel bergulir sendiri)',fm.lebar&&fm.tbg,fm);await pg.screenshot({path:(require('./folder').TMP+'/pt/asisten_aktif.png')});cek('tanpa galat JS',!err.length,err);await c.close()}
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
