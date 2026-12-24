// Uji Setelan > Fitur yang tersedia di 4 bahasa: tombol ada, semua modul tampil, tidak ada teks Indonesia tersisa di EN/ZH/JA.
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_fitur_setelan.js  (tangkapan: /tmp/pt/fitur_<bahasa>.png)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i))};
(async()=>{const br=await chromium.launch();
 for(const lg of ['id','en','zh','ja']){const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-kenal-baru','9999')},lg);
  const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);
  console.log('Bahasa',lg);
  await pg.evaluate(()=>{const b=document.querySelector('[data-ui="set"]');if(b)b.click()});await sleep(700);
  const ada=await pg.$('#sheet [data-ui="fitur"]');cek('Setelan punya "Fitur yang tersedia"',!!ada);if(!ada){await c.close();continue}
  cek('subjudul jumlah modul/fitur',await pg.$eval('#sheet [data-ui="fitur"]',e=>/13/.test(e.textContent)&&/49/.test(e.textContent)),await pg.$eval('#sheet [data-ui="fitur"]',e=>e.textContent));
  await pg.click('#sheet [data-ui="fitur"]');await sleep(700);
  const r=await pg.evaluate(()=>({mod:document.querySelectorAll('#sheet .ftm').length,li:document.querySelectorAll('#sheet .ftm li').length,teks:document.querySelector('#sheet').innerText}));
  cek('13 modul, 49 fitur tampil',r.mod===13&&r.li===49,[r.mod,r.li]);
  if(lg!=='id')cek('tidak ada teks Indonesia tersisa',!/\b(dan|untuk|yang|hujan|sungai|pekerjaan)\b/i.test(r.teks),r.teks.match(/.{0,30}\b(dan|untuk|yang|hujan|sungai|pekerjaan)\b.{0,30}/i));
  cek('tanpa galat JS',!err.length,err);
  await pg.screenshot({path:`${require('./folder').TMP}/pt/fitur_${lg}.png`});await c.close()}
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
