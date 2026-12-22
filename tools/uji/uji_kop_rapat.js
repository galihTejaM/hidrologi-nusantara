const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
 for(const dark of [0,1]){const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});if(dark)await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);
 // tiru status bar Android 15 (edge-to-edge): safe-area 38px
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','on');localStorage.setItem('hidro-cuaca-data',JSON.stringify({src:'BMKG',lok:['Namlea'],at:Date.now(),list:[{t:Date.now(),suhu:24,kode:1,rh:80,angin:5,hujan:0}]}));
  document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=':root{padding-top:38px!important}';document.head.appendChild(s)})});
 await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1200);
 console.log(dark,await pg.evaluate(()=>{const r=e=>Math.round(document.querySelector(e).getBoundingClientRect().top);return {chip:r('.wxc'),judul:r('.hhead h1'),kop:r('.hhead')}}));
 await pg.screenshot({path:`${require('./folder').TMP}/pt/kop2_${dark}.png`,clip:{x:0,y:0,width:390,height:190}});
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);await pg.screenshot({path:`${require('./folder').TMP}/pt/kop2p_${dark}.png`,clip:{x:0,y:0,width:390,height:190}});await pg.close()}
 await b.close()})();
