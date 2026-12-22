// Uji ringkasan langkah 1–5 (pemandu.js) yang dibawa tombol Asisten AI melayang, dan memastikan kartu
// "Pemandu langkah N", tombol "Tanya pemandu", dan tombol "?" di peringatan sudah dihapus (digantikan tombol AI melayang).
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_pemandu.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,400))};
const OUT=process.env.OUT||(require('./folder').TMP+'/pt');require('fs').mkdirSync(OUT,{recursive:true});
async function siap(br,lg,server){const c=await br.newContext({viewport:{width:360,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.route('**/js/asisten-config.js',r=>r.fulfill({contentType:'application/javascript',body:`window.HIDRO_ASISTEN={server:'${server||''}',uji:true};`}));
 await c.route(/tile\.openstreetmap|arcgisonline|opentopomap/,r=>r.abort());
 await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')},lg);
 const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);
 await pg.click('#home >> text=/Way Apu/');await sleep(4500);return {c,pg,err}}
const keTab=async(pg,i)=>{await pg.evaluate(i=>document.querySelector(`#nv button[data-i="${i}"]`).click(),i);await sleep(2200)};
(async()=>{const br=await chromium.launch();
 {console.log('Kartu Pemandu lama sudah tidak ada; ringkasan tiap langkah');const {c,pg,err}=await siap(br,'id','');
  for(const [i,n] of [[0,1],[4,2],[6,3],[1,4],[2,5]]){await keTab(pg,i);
   const r=await pg.evaluate(()=>({kartu:document.querySelectorAll('#pmd,.pmd').length,tombol:document.querySelectorAll('.pmq,[data-pmai],[data-pmgo]').length}));
   cek(`langkah ${n}: tanpa kartu Pemandu, tanpa tombol Tanya pemandu dan tombol ?`,!r.kartu&&!r.tombol,r);
   const s=await pg.evaluate(p=>HidroPemandu.ringkasan(p),String(i));
   cek(`langkah ${n}: ringkasan berisi judul langkah dan saran`,s&&s.langkah.startsWith(n+'.')&&s.saran_pemandu&&s.saran_pemandu.length>20&&Array.isArray(s.peringatan),s)}
  await pg.evaluate(()=>scrollTo(0,0));await pg.screenshot({path:OUT+'/langkah5_tanpa_kartu.png'});
  cek('tanpa galat JS',!err.length,err);await c.close()}
 {console.log('Tombol AI melayang di langkah 5 membawa ringkasan (server tiruan)');const {c,pg,err}=await siap(br,'id','https://tiruan.example');const minta=[];
  await c.route('https://tiruan.example/**',r=>{minta.push(JSON.parse(r.request().postData()||'{}'));r.fulfill({contentType:'application/json',body:JSON.stringify({model:'Uji',jawaban:'ok'})})});
  await pg.evaluate(()=>{window.HidroCloud=Object.assign(window.HidroCloud||{},{user:()=>({getIdToken:async()=>'tok'})})});
  await keTab(pg,2);await pg.tap('#aifab');await sleep(700);
  cek('judul chat: Pemandu langkah 5',/Pemandu langkah 5/.test(await pg.$eval('#sheet .ais-ht small',e=>e.textContent)));
  cek('ada 3 pertanyaan cepat',(await pg.$$('#sheet .ais-qb')).length===3);
  await pg.click('#sheet .ais-qb >> nth=2');await sleep(900);
  const k=minta[0]&&minta[0].konteks;cek('terkirim dengan ringkasan angka langkah 5',k&&k.pemandu&&/^5\./.test(k.pemandu.langkah)&&k.pemandu.hidrograf&&isFinite(k.pemandu.hidrograf.Qp_m3s.SCS),k);
  const js=JSON.stringify(minta[0]||{});cek('privasi: tanpa nama Pekerjaan dan tanpa deret hujan mentah',!/"nama"|Way Apu/.test(js)&&js.length<8000,{len:js.length});
  cek('tanpa galat JS',!err.length,err);await c.close()}
 for(const lg of ['en','zh','ja']){const {c,pg,err}=await siap(br,lg,'');await keTab(pg,1);
  const s=await pg.evaluate(()=>HidroPemandu.ringkasan('1').saran_pemandu||'');
  cek(`bahasa ${lg}: saran dalam ringkasan diterjemahkan`,s&&!/\b(langkah|Pilih|lanjut|Distribusi)\b/i.test(s),s);cek(`bahasa ${lg}: tanpa galat JS`,!err.length,err);await c.close()}
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
