const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);await pg.evaluate(()=>tab(1));await sleep(800);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/k0.png')});
 await pg.evaluate(()=>{document.querySelector('[data-ui="menu"],[data-ui="set"]').click()});await sleep(500);
 const ada=await pg.evaluate(()=>!!document.querySelector('#sheet [data-ui="kontras"]'));console.log('baris kontras di sheet:',ada);
 if(ada){await pg.evaluate(()=>document.querySelector('#sheet [data-ui="kontras"]').click());await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/k_sheet.png')});console.log('sheet masih terbuka:',await pg.evaluate(()=>!!document.querySelector('#sheet [data-ui="kontras"]')))}
 else await pg.evaluate(()=>{document.documentElement.classList.add('kontras');localStorage.setItem('hidro-kontras','1')});
 await pg.evaluate(()=>window.HidroUI&&HidroUI.closeSheet&&HidroUI.closeSheet());await sleep(400);await pg.screenshot({path:(require('./folder').TMP+'/pt/k1.png')});
 await pg.reload();await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(500);console.log('tetap aktif setelah muat ulang:',await pg.evaluate(()=>document.documentElement.classList.contains('kontras')));
 console.log(errs);await b.close()})();
