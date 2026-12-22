const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>{sessionStorage.setItem('hidro-contoh','1');localStorage.setItem('hidro-bahasa','id')});await pg.goto('http://127.0.0.1:8779/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 const open=async a=>{await pg.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(500);if(a){await pg.evaluate(a=>document.querySelector(`#sheet [data-ui="${a}"]`).click(),a);await sleep(600)}};
 await open();await pg.evaluate(()=>document.querySelector('#sheet .shp').style.maxHeight='100vh');await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/m_menu.png')});
 await open('tema');await pg.screenshot({path:(require('./folder').TMP+'/pt/m_tema.png')});await pg.evaluate(()=>document.querySelector('#sheet [data-ui="tema:gelap"]').click());await sleep(500);
 await open();await pg.evaluate(()=>document.querySelector('#sheet .shp').style.maxHeight='100vh');await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/m_menu_gelap.png')});
 await open('fz');await pg.screenshot({path:(require('./folder').TMP+'/pt/m_fz.png')});
 console.log(errs);await b.close()})();
