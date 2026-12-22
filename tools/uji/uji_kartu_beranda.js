const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='k'+Date.now()+'@contoh.id';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off')});await pg.goto('http://127.0.0.1:8785/index.html');await sleep(2500);
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gnm','Galih');await pg.type('#gem',EM);await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(3500);
 await pg.evaluate(()=>{const d=document.getElementById('cldlg');if(d&&d.open)d.close()});
 // pekerjaan 1: sampai hidrograf
 await Promise.all([pg.waitForNavigation(),pg.click('.fab').then(()=>sleep(500)).then(()=>pg.type('#np-nama','Bendungan Way Apu')).then(()=>pg.click('#np-ok'))]);await sleep(5000);
 for(const i of [1,2,3,4]){await pg.evaluate(i=>document.querySelectorAll('#bnav button')[i].click(),i);await sleep(1500)}
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='78';e.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(3000);
 await pg.evaluate(()=>document.querySelector('[data-ui="home"]').click());await sleep(2500);
 // pekerjaan 2: baru
 await Promise.all([pg.waitForNavigation(),pg.click('.fab').then(()=>sleep(500)).then(()=>pg.type('#np-nama','Embung Desa Sukamaju')).then(()=>pg.click('#np-ok'))]);await sleep(4000);
 await pg.evaluate(()=>document.querySelectorAll('#bnav button')[1].click());await sleep(2500);
 await pg.evaluate(()=>document.querySelector('[data-ui="home"]').click());await sleep(2500);
 console.log(await pg.evaluate(()=>[...document.querySelectorAll('.hcard:not(.hdemo)')].map(c=>c.innerText.replace(/\n+/g,' | '))));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/kartu.png')});await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/kartu_d.png')});
 console.log(errs);await b.close()})();
