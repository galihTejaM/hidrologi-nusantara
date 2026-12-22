const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='pf'+Date.now()+'@contoh.id';const U='http://127.0.0.1:8785/index.html';
const FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const errs=[];
 const mk=async ctx=>{const p=await ctx.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));return p};
 const pg=await mk(b.defaultBrowserContext());await pg.goto(U);await sleep(2500);
 await pg.click('[data-g="up"]');await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/pf_daftar.png')});
 await pg.type('#gem',EM);await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(800);console.log('tanpa nama:',await pg.$eval('#gmsg',e=>e.textContent));
 await pg.type('#gnm','Galih Teja Mukti');await pg.click('#gsub');await sleep(4500);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/pf_home.png'),clip:{x:0,y:0,width:390,height:200}});
 const uid=await pg.evaluate(()=>HidroCloud.user().uid);const get=async path=>(await fetch(FS+path,{headers:{Authorization:'Bearer owner'}})).json();
 let d=await get(`/users/${uid}`);console.log('cloud nama:',d.fields&&d.fields.nama);
 await pg.evaluate(()=>document.querySelector('[data-ui="set"]').click());await sleep(700);await pg.screenshot({path:(require('./folder').TMP+'/pt/pf_set.png')});
 await pg.evaluate(()=>document.querySelector('#sheet [data-ui="profil"]').click());await sleep(700);
 const inp=await pg.$('#pfgal');await inp.uploadFile((require('./folder').TMP+'/pt/foto_uji.jpg'));await sleep(2000);console.log('info:',await pg.$eval('#pfinfo',e=>e.textContent));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/pf_sheet.png')});
 await pg.evaluate(()=>document.querySelector('[data-ui="pfsave"]').click());await sleep(2500);
 d=await get(`/users/${uid}`);const f=d.fields.foto.stringValue;console.log('cloud foto bytes ~',Math.round(f.length*.75/1024),'KB', f.slice(0,23));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/pf_home2.png'),clip:{x:0,y:0,width:390,height:200}});
 // perangkat lain: layar kunci / beranda memakai profil dari cloud
 const ctx2=await b.createBrowserContext();const p2=await mk(ctx2);await p2.goto(U);await sleep(2500);await p2.type('#gem',EM);await p2.type('#gpw','rahasia123');await p2.click('#gsub');await sleep(5000);
 console.log('HP2 kop:',await p2.evaluate(()=>[document.querySelector('.hhead p').textContent,!!document.querySelector('.hhead .hav img')]));
 // layar kunci (buka ulang)
 await pg.evaluate(()=>sessionStorage.clear());await pg.reload();await sleep(4000);await pg.screenshot({path:(require('./folder').TMP+'/pt/pf_kunci.png')});console.log('kunci:',await pg.evaluate(()=>document.querySelector('.glock')&&document.querySelector('.glock').innerText.slice(0,80)));
 console.log('errs',errs);await b.close()})();
