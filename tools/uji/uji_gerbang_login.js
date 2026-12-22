const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='u'+Date.now()+'@contoh.id';const U='http://127.0.0.1:8766/index.html';
const vals=pg=>pg.evaluate(()=>{calc();return{g100:R.gumbel[R.T.indexOf(100)],mS:+LAST.mS.toFixed(4),cn:document.getElementById('iCN').value,npoly:PG.polys.length}});
const vis=pg=>pg.evaluate(()=>({locked:document.documentElement.classList.contains('locked'),mainShown:getComputedStyle(document.querySelector('main')).display!=='none'}));
async function br(){const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:412,height:860,deviceScaleFactor:2});pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('dialog',d=>d.accept('DAS Gerbang'));return[b,pg]}
(async()=>{let [b,pg]=await br();await pg.goto(U);await sleep(2500);console.log('awal',await vis(pg));await pg.screenshot({path:(require('./folder').TMP+'/pt/gate1.png')});
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gem',''+EM+'');await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia12');await pg.click('#gsub');await sleep(500);console.log('beda sandi:',await pg.$eval('#gmsg',e=>e.innerText));
 await pg.$eval('#gpw2',e=>e.value='');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(3000);console.log('setelah daftar',await vis(pg));
 await Promise.all([pg.waitForNavigation(),pg.click('.fab')]);await sleep(4000);console.log('setelah reload',await vis(pg));
 await (await pg.$('#fl')).uploadFile((require('./folder').TMP+'/pt/gpm_uji.csv'));await sleep(4000);
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='84';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(8000);const A=await vals(pg);console.log('A',A);
 await pg.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(400);await pg.click('#sheet [data-cl="menu"]');await sleep(300);await Promise.all([pg.waitForNavigation({timeout:60000}),pg.click('[data-cl="logout"]')]);await sleep(3000);
 console.log('email terisi otomatis:',await pg.$eval('#gem',(e,EM)=>e.value===EM,EM));await pg.$eval('#gem',e=>e.value='');console.log('setelah keluar',await vis(pg),'proyek lokal:',await pg.evaluate(async()=>(await HidroProyek.list()).length));
 await pg.type('#gem',''+EM+'');await pg.type('#gpw','salah999');await pg.click('#gsub');await sleep(2000);console.log('salah sandi:',await pg.$eval('#gmsg',e=>e.innerText));
 await pg.$eval('#gpw',e=>e.value='');await pg.type('#gpw','rahasia123');await pg.click('#gsub');await sleep(6000);
 const ps=await pg.evaluate(async()=>(await HidroProyek.list()).map(p=>p.id));console.log('proyek setelah masuk lagi',ps.length);
 await Promise.all([pg.waitForNavigation(),pg.evaluate(id=>HidroProyek.open(id),ps[0])]);await sleep(12000);const B=await vals(pg);console.log('B',B,'SAMA',JSON.stringify(A)===JSON.stringify(B));await b.close()})();
