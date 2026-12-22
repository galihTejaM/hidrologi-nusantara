const puppeteer=require('puppeteer-core');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 const dir=(require('../uji/folder').TMP+'/xl/unduh');fs.mkdirSync(dir,{recursive:true});const cdp=await pg.createCDPSession();await cdp.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-kenal','1')});await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(2000);
 await pg.evaluate(()=>{const s=document.getElementById('p3');[...document.querySelectorAll('main>section')].forEach(x=>x.classList.toggle('hid',x!==s));renderExp()});await sleep(500);
 const btn=await pg.$('#p3 [data-x="xlsf"]');await btn.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(300);await pg.screenshot({path:(require('../uji/folder').TMP+'/pt/xlsf.png')});
 const t0=Date.now();await btn.click();for(let i=0;i<60;i++){await sleep(500);const st=await pg.evaluate(()=>document.getElementById('xst').textContent);if(/Tersimpan|Gagal/.test(st)){console.log(st,'(',Date.now()-t0,'ms)');break}}
 await sleep(1500);console.log(fs.readdirSync(dir),errs);await b.close()})();
