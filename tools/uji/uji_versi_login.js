const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
 const errs=[];
 // 1) halaman masuk + info pembaruan
 let pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});pg.on('pageerror',e=>errs.push(e.message));
 await pg.setRequestInterception(true);pg.on('request',r=>{if(r.url().startsWith('https://demo-hidro.web.app/version.json'))r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({build:9,version:'0.1.9',url:'https://example.com/a.apk'})});else r.continue()});
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));
 await pg.goto('http://127.0.0.1:8783/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'),{timeout:20000});await sleep(2500);
 console.log('gver:',await pg.$eval('#gver',e=>e.innerText));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/gver_light.png')});
 await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/gver_dark.png')});
 // tanpa versi baru
 await pg.close();pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await pg.setRequestInterception(true);pg.on('request',r=>{if(r.url().startsWith('https://demo-hidro.web.app/version.json'))r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({build:5,version:'0.1.5'})});else r.continue()});
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','en'));
 await pg.goto('http://127.0.0.1:8783/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'),{timeout:20000});await sleep(2500);
 console.log('gver same (en):',await pg.$eval('#gver',e=>e.innerText));await pg.screenshot({path:(require('./folder').TMP+'/pt/gver_same.png')});
 // 2) kotak data stasiun
 await pg.close();pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));
 await pg.goto('http://127.0.0.1:8784/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);await pg.evaluate(()=>document.querySelectorAll('#nv button')[1].click());await sleep(1800);
 const h=await pg.$('#p4 .hubt');await h.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(300);
 const bb=await h.boundingBox();console.log('hubt h:',bb.height);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/hubt_light.png'),clip:{x:0,y:Math.max(0,bb.y-140),width:390,height:330}});
 await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);await sleep(300);const bb2=await h.boundingBox();
 await pg.screenshot({path:(require('./folder').TMP+'/pt/hubt_dark.png'),clip:{x:0,y:Math.max(0,bb2.y-140),width:390,height:330}});
 await pg.evaluate(()=>document.querySelector('#p4 .hubt .hubg').click());await sleep(800);console.log('after click tab:',await pg.evaluate(()=>[...document.querySelectorAll('section')].filter(s=>!s.classList.contains('hid')).map(s=>s.id)));
 console.log('errs',errs);await b.close()})();
