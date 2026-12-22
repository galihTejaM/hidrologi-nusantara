const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const U='http://127.0.0.1:8766/index.html';
const vals=pg=>pg.evaluate(()=>({am:R.am.slice(0,3).map(v=>+(+v).toFixed(3)),g100:R.gumbel[R.T.indexOf(100)],mS:+LAST.mS.toFixed(4),mN:+LAST.mN.toFixed(4),cn:document.getElementById('iCN').value,npoly:PG.polys.length}));
async function br(){const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('dialog',d=>d.accept('DAS Uji Cloud'));return[b,pg]}
(async()=>{let [b,pg]=await br();await pg.goto(U);await sleep(3000);
 await pg.click('[data-cl="login"]');await sleep(300);await pg.type('#clem','uji@contoh.id');await pg.type('#clpw','rahasia123');await pg.click('[data-cl="signup"]');await sleep(3000);
 console.log('A bar:',await pg.$eval('#pjbar',e=>e.innerText.replace(/\n/g,' | ')));
 await Promise.all([pg.waitForNavigation(),pg.click('[data-pj="new"]')]);await sleep(4000);
 await (await pg.$('#fl')).uploadFile((require('./folder').TMP+'/pt/gpm_uji.csv'));await sleep(4000);await (await pg.$('#kml')).uploadFile((require('./folder').TMP+'/pt/das_uji.kml'));await sleep(4000);
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='83';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(9000);
 const A=await vals(pg);console.log('A',A,await pg.$eval('#pjst',e=>e.innerText));await b.close();
 [b,pg]=await br();await pg.goto(U);await sleep(3000);console.log('B awal',await vals(pg));
 await pg.click('[data-cl="login"]');await sleep(300);await pg.type('#clem','uji@contoh.id');await pg.type('#clpw','rahasia123');await pg.click('[data-cl="signin"]');await sleep(8000);
 console.log('B status',await pg.$eval('#pjst',e=>e.innerText));const ps=await pg.evaluate(async()=>(await HidroProyek.list()).map(p=>[p.id,p.name,p.files]));console.log(JSON.stringify(ps));
 await Promise.all([pg.waitForNavigation(),pg.evaluate(id=>HidroProyek.open(id),ps[0][0])]);await sleep(14000);const B=await vals(pg);console.log('B',B,'SAMA',JSON.stringify(A)===JSON.stringify(B));await b.close()})();
