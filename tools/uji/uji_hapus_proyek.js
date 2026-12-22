const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='hp'+Date.now()+'@contoh.id';const U='http://127.0.0.1:8785/index.html';
const FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
 const errs=[];const mk=async(ctx)=>{const p=await ctx.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('DIALOG '+d.message());d.accept()});await p.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));return p};
 let pg=await mk(b.defaultBrowserContext());await pg.goto(U);await sleep(2500);
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gem',EM);await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(3500);
 await Promise.all([pg.waitForNavigation(),pg.click('.fab').then(()=>sleep(500)).then(()=>pg.type('#np-nama','DAS Uji Hapus')).then(()=>pg.click('#np-ok'))]);await sleep(5000);
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='77';e.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(4500);
 const uid=await pg.evaluate(()=>HidroCloud.user().uid),pid=await pg.evaluate(()=>HidroProyek.current().id);
 const tok='Bearer owner';const get=async path=>(await fetch(FS+path,{headers:{Authorization:tok}})).json();
 console.log('cloud sebelum:',((await get(`/users/${uid}/projects`)).documents||[]).length);
 // perangkat kedua: masuk dengan akun yang sama
 const ctx2=await b.createBrowserContext();const p2=await mk(ctx2);await p2.goto(U);await sleep(2500);await p2.type('#gem',EM);await p2.type('#gpw','rahasia123');await p2.click('#gsub');await sleep(5000);
 console.log('HP2 sebelum:',await p2.evaluate(async()=>(await HidroProyek.list()).map(x=>x.name)));
 // buka menu > Hapus proyek
 await pg.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(600);await pg.screenshot({path:(require('./folder').TMP+'/pt/hp_menu.png')});
 await pg.evaluate(()=>document.querySelector('[data-pj="del"]').click());await sleep(600);
 const dis0=await pg.$eval('[data-hp="ok"]',e=>e.disabled);await pg.screenshot({path:(require('./folder').TMP+'/pt/hp_dlg.png')});
 await pg.type('#hpin','hapus');const dis1=await pg.$eval('[data-hp="ok"]',e=>e.disabled);
 await pg.click('#hpin',{clickCount:3});await pg.keyboard.press('Backspace');await pg.type('#hpin','HAPUS');const dis2=await pg.$eval('[data-hp="ok"]',e=>e.disabled);
 console.log('tombol nonaktif awal/huruf kecil/HAPUS:',dis0,dis1,dis2);await pg.screenshot({path:(require('./folder').TMP+'/pt/hp_dlg2.png')});
 await Promise.all([pg.waitForNavigation(),pg.click('[data-hp="ok"]')]);await sleep(3000);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/hp_home.png')});
 console.log('HP1 sesudah:',await pg.evaluate(async()=>({home:document.documentElement.classList.contains('home'),list:(await HidroProyek.list()).map(x=>x.name),toast:(document.getElementById('hptoast')||{}).textContent})));
 console.log('cloud proyek:',((await get(`/users/${uid}/projects`)).documents||[]).length,'chunks:',((await get(`/users/${uid}/projects/${pid}/chunks`)).documents||[]).length,'nisan:',((await get(`/users/${uid}/dihapus`)).documents||[]).map(d=>d.name.split('/').pop()));
 await p2.evaluate(()=>HidroCloud.syncAll());await sleep(3000);
 console.log('HP2 setelah sinkron:',await p2.evaluate(async()=>(await HidroProyek.list()).map(x=>x.name)),'cloud:',((await get(`/users/${uid}/projects`)).documents||[]).length);
 await await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);
 console.log('errs',errs);await b.close()})();
