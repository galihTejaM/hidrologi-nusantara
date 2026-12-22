const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='l'+Date.now()+'@contoh.id';const U='http://127.0.0.1:8766/index.html';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--lang=id'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:412,height:860,deviceScaleFactor:1});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message+' @ '+String(e.stack).split('\n')[1]));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('dialog',d=>d.accept());
 await pg.goto(U);await sleep(2500);
 const txt=async s=>pg.$eval(s,e=>e.innerText.replace(/\s+/g,' ').slice(0,160)).catch(()=>'-');
 console.log('ID gate:',await txt('.gcard'));
 for(const l of ['id','zh','ja']){await Promise.all([pg.waitForNavigation(),pg.click(`#glang [data-lang="${l}"]`)]);await sleep(2500);console.log(l,'gate:',await txt('.gcard'),'| lang=',await pg.evaluate(()=>document.documentElement.lang));await pg.screenshot({path:`${require('./folder').TMP}/pt/lang_gate_${l}.png`})}
 // daftar dalam bahasa Jepang
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gem',EM);await pg.type('#gpw','rahasia123');await pg.type('#gpw2','beda');await pg.click('#gsub');await sleep(300);console.log('ja msg:',await txt('#gmsg'));
 await pg.$eval('#gpw2',e=>e.value='');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(3500);
 console.log('ja home:',await txt('#home'));await pg.screenshot({path:(require('./folder').TMP+'/pt/lang_home_ja.png')});
 await pg.click('.fab');await sleep(600);console.log('ja form:',await txt('#npf'));await pg.select('#np-prov','Maluku');await sleep(200);console.log('ja saran:',await txt('#np-crs-s'));await pg.screenshot({path:(require('./folder').TMP+'/pt/lang_form_ja.png')});
 await pg.type('#np-nama','DAS テスト');await Promise.all([pg.waitForNavigation(),pg.click('#np-ok')]);await sleep(5000);
 console.log('ja bnav:',await txt('#bnav'),'| tb:',await txt('#pjbar'));console.log('ja tabs:',await pg.evaluate(()=>[...document.querySelectorAll('#nv button')].map(b=>b.textContent.trim()).join(' | ')));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/lang_app_ja.png')});
 await pg.click('[data-ui="menu"]');await sleep(600);console.log('ja menu:',await txt('#sheet .shp'));await pg.screenshot({path:(require('./folder').TMP+'/pt/lang_menu_ja.png')});
 await pg.click('[data-ui="lang"]');await sleep(600);console.log('lang sheet:',await txt('#sheet .shp'));
 await Promise.all([pg.waitForNavigation(),pg.click('[data-ui="lang:zh"]')]);await sleep(5000);
 console.log('zh bnav:',await txt('#bnav'),'| tb:',await txt('#pjbar'));await pg.screenshot({path:(require('./folder').TMP+'/pt/lang_app_zh.png')});
 const v=await pg.evaluate(()=>{calc();return {g100:R.gumbel[R.T.indexOf(100)],qp:LAST&&LAST.Qp}});console.log('hitung tetap:',JSON.stringify(v));
 await pg.click('[data-ui="menu"]');await sleep(500);await pg.click('[data-ui="lang"]');await sleep(500);await Promise.all([pg.waitForNavigation(),pg.click('[data-ui="lang:id"]')]);await sleep(5000);console.log('id bnav:',await txt('#bnav'));
 console.log('errors:',errs);await b.close()})();
