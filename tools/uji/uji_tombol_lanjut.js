const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off')});await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);await pg.evaluate(()=>document.querySelectorAll('#bnav button')[1].click());await sleep(1500);
 const st=()=>pg.evaluate(()=>[document.getElementById('nextbar').classList.contains('on'),document.querySelector('#nextbar .nbx').textContent.trim(),(document.querySelector('#nv button.on')||{}).textContent]);
 console.log('atas',await st());await pg.evaluate(()=>window.scrollTo(0,1500));await sleep(600);console.log('gulir',await st());await pg.screenshot({path:(require('./folder').TMP+'/pt/next.png')});
 await pg.evaluate(()=>document.querySelector('#nextbar .nbx').click());await sleep(1500);console.log('setelah ketuk',await st(),await pg.evaluate(()=>scrollY));
 console.log(errs);await b.close()})();
