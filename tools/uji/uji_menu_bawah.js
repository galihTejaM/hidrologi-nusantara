const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const shots=[];
 for(const [lang,dark,w] of [['id',0,390],['en',1,390],['zh',0,360],['ja',1,412]]){const pg=await b.newPage();await pg.setViewport({width:w,height:800,deviceScaleFactor:2,isMobile:true,hasTouch:true});if(dark)await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);
  await pg.evaluateOnNewDocument(l=>localStorage.setItem('hidro-bahasa',l),lang);await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
  await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);await pg.evaluate(()=>document.querySelectorAll('#bnav button')[2].click());await sleep(800);
  const r=await pg.evaluate(()=>[...document.querySelectorAll('#bnav button')].map(b=>{const x=b.getBoundingClientRect(),s=b.querySelector('span');return [Math.round(x.left),Math.round(x.width),s.textContent,s.scrollWidth>s.clientWidth]}));console.log(lang,w,JSON.stringify(r));
  const f=`${require('./folder').TMP}/pt/nav_${lang}.png`;await pg.screenshot({path:f,clip:{x:0,y:800-90,width:w,height:90}});shots.push(f);await pg.close()}
 await b.close()})();
