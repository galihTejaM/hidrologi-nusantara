// Ukur kinerja setara HP Android kelas menengah (CPU diperlambat 4×, layar 412×860): waktu buka, tugas panjang (>50 ms),
// waktu pindah tab, waktu hitung ulang setelah parameter diubah, memori JS, dan ukuran unduhan. Contoh DAS Way Apu.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/ukur/ukur_kinerja_hp.js [lambat=4]
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const RATE=+(process.argv[2]||4);
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860},isMobile:true,hasTouch:true});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
  window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(e.duration))).observe({type:'longtask',buffered:true})});
 const pg=await c.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));let bytes=0,nreq=0;pg.on('response',async r=>{try{const b=await r.body();bytes+=b.length;nreq++}catch(_){}});
 const cdp=await c.newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});await cdp.send('Performance.enable');
 const out={lambat:RATE+'×'};const t0=Date.now();await pg.goto('http://127.0.0.1:8790/index.html',{waitUntil:'load',timeout:120000});out.muat_ms=Date.now()-t0;
 await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:120000});out.siap_ms=Date.now()-t0;
 const lt=async()=>{const r=await pg.evaluate(()=>{const x=window.__lt;window.__lt=[];return x});return{n:r.length,total:Math.round(r.reduce((a,b)=>a+b,0)),maks:Math.round(Math.max(0,...r))}};
 await sleep(2000);out.awal_tugas_panjang=await lt();out.unduhan_awal_MB=+(bytes/1048576).toFixed(2);out.permintaan=nreq;
 out.tab={};const nTab=await pg.evaluate(()=>document.querySelectorAll('#nv button').length);
 for(let i=0;i<nTab;i++){const s=Date.now();await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))));const ms=Date.now()-s;await sleep(800);out.tab['tab'+(i+1)]={ms,...await lt()}}
 // hitung ulang setelah CN diubah (tab hidrograf), rata-rata 5 kali
 await pg.evaluate(()=>{const b=[...document.querySelectorAll('#nv button')].find(x=>/hidrograf/i.test(x.textContent))||document.querySelectorAll('#nv button')[5];b.click()});await sleep(1000);
 const hs=[];for(const cn of[70,75,80,85,75]){const s=await pg.evaluate(cn=>{const e=document.getElementById('iCN'),t=performance.now();e.value=cn;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return performance.now()-t},cn);hs.push(s);await sleep(500)}
 out.hitung_ulang_CN_ms={rata:Math.round(hs.reduce((a,b)=>a+b)/hs.length),maks:Math.round(Math.max(...hs))};
 const yr=await pg.evaluate(()=>{const t=performance.now();refreshAll();return performance.now()-t});out.hitung_ulang_semua_ms=Math.round(yr);
 const m=await cdp.send('Performance.getMetrics'),g=k=>(m.metrics.find(x=>x.name===k)||{}).value;out.memori_JS_MB=+(g('JSHeapUsedSize')/1048576).toFixed(1);out.simpul_DOM=g('Nodes');
 out.galat_JS=errs;console.log(JSON.stringify(out,null,1));require('fs').mkdirSync((require('../uji/folder').TMP+'/pt'),{recursive:true});require('fs').writeFileSync((require('../uji/folder').TMP+'/pt/kinerja_')+RATE+'.json',JSON.stringify(out));await br.close()})();
