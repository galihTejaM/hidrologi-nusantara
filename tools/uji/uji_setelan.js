const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='g'+Date.now()+'@contoh.id';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));await pg.goto('http://127.0.0.1:8785/index.html');await sleep(2500);
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gem','nama.yang.uji.panjang@gmail.com'.replace('uji',Date.now()));await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(3500);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/gear_home.png'),clip:{x:0,y:0,width:390,height:200}});
 await pg.evaluate(()=>document.querySelector('[data-ui="set"]').click());await sleep(800);await pg.screenshot({path:(require('./folder').TMP+'/pt/gear_sheet.png')});
 console.log(await pg.evaluate(()=>[...document.querySelectorAll('#sheet .mtx b')].map(e=>e.textContent)));
 await pg.evaluate(()=>document.querySelector('#sheet [data-ui="tema"]').click());await sleep(500);console.log('tema sheet:',await pg.evaluate(()=>document.querySelector('#sheet .mhd').textContent));
 console.log(errs);await b.close()})();
