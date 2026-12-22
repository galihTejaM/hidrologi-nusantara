const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off')});await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);let tot=0;
 for(let i=0;i<11;i++){await pg.evaluate(i=>tab(i),i);await sleep(1400);const r=await pg.evaluate(i=>{const s=document.querySelector('#p'+i);return [s.querySelectorAll('.sc').length,s.querySelectorAll('.sc.tcut').length,Math.round(s.scrollHeight)]},i);tot+=r[1];console.log('tab',i,'tabel',r[0],'diringkas',r[1],'tinggi',r[2])}
 await pg.evaluate(()=>tab(4));await sleep(1500);const h=await pg.$('#p4 .sc.tcut');if(h){await h.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/tabel1.png')});
  await pg.evaluate(()=>document.querySelector('#p4 .tcbtn').click());await sleep(300);console.log('buka:',await pg.evaluate(()=>document.querySelector('#p4 .tcbtn').textContent))}
 console.log(errs);await b.close()})();
