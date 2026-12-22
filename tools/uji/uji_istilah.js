const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
 for(const lang of ['id','en']){const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});await pg.evaluateOnNewDocument(l=>localStorage.setItem('hidro-bahasa',l),lang);
 await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 const grab=async w=>{const t=await pg.evaluate(()=>document.body.innerText);const hits=(t.match(/[^\n]*\b(proyek|Proyek|PROYEK)\b[^\n]*/g)||[]);console.log(lang,w,'sisa "proyek":',hits.slice(0,8))};
 await grab('beranda');if(lang==='id')await pg.screenshot({path:(require('./folder').TMP+'/pt/ist_home.png')});
 await pg.evaluate(()=>document.querySelector('.fab').click());await sleep(700);await grab('form baru');if(lang==='id')await pg.screenshot({path:(require('./folder').TMP+'/pt/ist_form.png')});
 await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);await pg.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(600);await grab('menu');
 if(lang==='en')console.log('en menu:',await pg.evaluate(()=>[...document.querySelectorAll('#sheet .mtx b')].map(e=>e.textContent).join(' | ')));
 if(lang==='id')await pg.screenshot({path:(require('./folder').TMP+'/pt/ist_menu.png')});await pg.close()}
 await b.close()})();
