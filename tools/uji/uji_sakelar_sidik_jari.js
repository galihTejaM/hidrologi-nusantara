const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='bi'+Date.now()+'@contoh.id';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 // tiru plugin sidik jari Capacitor
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');window.Capacitor={isNativePlatform:()=>true,Plugins:{},registerPlugin:n=>n==='BiometricAuthNative'?{checkBiometry:async()=>({isAvailable:true}),internalAuthenticate:async()=>{window.__bio=(window.__bio||0)+1}}:{}}});
 await pg.goto('http://127.0.0.1:8785/index.html');await sleep(2500);
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gnm','Galih');await pg.type('#gem',EM);await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(4000);
 await pg.evaluate(()=>{const d=document.getElementById('cldlg');if(d&&d.open)d.querySelector('[data-cl="bio-no"]').click()});await sleep(300);
 await pg.evaluate(()=>document.querySelector('[data-ui="set"]').click());await sleep(600);
 const st=()=>pg.evaluate(()=>[document.querySelector('#sheet [data-ui="bio"]').getAttribute('aria-checked'),document.getElementById('biost').textContent,localStorage.getItem('hidro-bio')]);
 console.log('awal',await st());await pg.evaluate(()=>document.querySelector('#sheet [data-ui="bio"]').click());await sleep(500);console.log('aktif',await st(),await pg.evaluate(()=>window.__bio));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/bio_set.png')});
 await pg.evaluate(()=>document.querySelector('#sheet [data-ui="bio"]').click());await sleep(300);console.log('mati',await st());
 console.log(errs);await b.close()})();
