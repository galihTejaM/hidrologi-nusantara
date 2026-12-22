const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:412,height:860,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await pg.evaluateOnNewDocument(()=>{sessionStorage.setItem('hidro-contoh','1');window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})});
 const cdp=await pg.target().createCDPSession();await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const t0=Date.now();await pg.goto('http://127.0.0.1:8768/index.html',{waitUntil:'load',timeout:90000});console.log('load',Date.now()-t0,'ms');
 await pg.waitForFunction(()=>!document.getElementById('boot'),{timeout:90000});console.log('boot gone',Date.now()-t0,'ms');
 const lt=async lbl=>{const r=await pg.evaluate(()=>{const x=window.__lt;window.__lt=[];return x});console.log(lbl,'longtasks:',r.length,'total',r.reduce((a,b)=>a+b[1],0),'max',Math.max(0,...r.map(x=>x[1])))};
 await lt('startup');
 for(const i of [3,4,1,9,0]){const s=Date.now();await pg.evaluate(i=>{document.querySelectorAll('#nv button')[i].click()},i);await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))));console.log('tab',i,Date.now()-s,'ms');await sleep(1500);await lt(' after tab '+i)}
 await pg.evaluate(()=>{document.querySelectorAll('#nv button')[4].click()});await sleep(1500);await lt('pre-type');
 const el=await pg.$('#iCN');if(el){await pg.evaluate(()=>{const e=document.getElementById('iCN');e.scrollIntoView();e.focus();e.select()});await pg.keyboard.type('75',{delay:50});await sleep(2000);await lt(' typing iCN')}
 await pg.evaluate(()=>window.scrollTo(0,0));const fps=await pg.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;window.scrollBy(0,15);if(performance.now()-t<2000)requestAnimationFrame(f);else r(n/2)};requestAnimationFrame(f)}));console.log('scroll fps',fps);await lt(' scroll');
 await b.close()})();
