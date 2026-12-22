const puppeteer=require('puppeteer-core');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-kenal','1')});await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(2000);
 const set=JSON.parse(process.argv[2]||'{}');
 await pg.evaluate(async s=>{for(const [id,v] of Object.entries(s)){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}},set);await sleep(1500);
 if(process.argv[4]){await pg.evaluate(c=>{eval(c)},process.argv[4]);await sleep(2500)}
 await pg.addScriptTag({url:'js/excel-analisa.js'});
 const D=await pg.evaluate(()=>{const d=HidroExcel.data();d.L_={...d.L_};return d});
 fs.writeFileSync(process.argv[3]||(require('../uji/folder').TMP+'/xl/D.json'),JSON.stringify(D));console.log('ok',D.bias&&D.bias.cara,D.bias&&D.bias.meth,D.nama,D.met,D.T[D.Tidx],D.P24,D.L_.mS,D.L_.ts.length,errs);await b.close()})();
