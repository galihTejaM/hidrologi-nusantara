const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);
 const tabs=await pg.evaluate(()=>document.querySelectorAll('main nav#nv button, #nv button').length);let k=0;
 for(let i=0;i<11;i++){await pg.evaluate(i=>{window.tab(i)},i);await sleep(1500);
  const hs=await pg.$$('section:not(.hid) .hubt');for(const h of hs){const vis=await h.evaluate(e=>e.offsetParent!==null);if(!vis)continue;
   const r=await h.evaluate(e=>{const x=e.querySelector('.hubx,span:nth-child(2)');const words=x?x.innerText.split(/\s+/).length:0;const lines=x?Math.round(x.getBoundingClientRect().height/17):0;return {w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,t:x?x.innerText.slice(0,50):'',lines}});
   console.log('tab',i,JSON.stringify(r));await h.evaluate(e=>{let c=e.closest('.coll,.collapsed,details');if(c&&c.tagName==='DETAILS')c.open=true;e.scrollIntoView({block:'center'})});await sleep(400);await h.evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-300));await sleep(300);await pg.screenshot({path:`${require('./folder').TMP}/pt/hub_${k++}.png`,clip:{x:0,y:150,width:390,height:330}})}}
 console.log(errs);await b.close()})();
