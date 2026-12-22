const puppeteer=require('puppeteer-core');const fs=require('fs');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
const cdp=await pg.createCDPSession();await cdp.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:(require('./folder').TMP+'/pt/dl')});
let name='Proyek GPM KML';pg.on('dialog',async d=>{if(d.type()==='prompt')await d.accept(name);else await d.accept()});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const vals=()=>pg.evaluate(()=>({am:R.am.slice(0,5).map(v=>+(+v).toFixed(3)),g100:R.gumbel[R.T.indexOf(100)],A:LAST&&LAST.A,mS:LAST&&+LAST.mS.toFixed(4),mN:LAST&&+LAST.mN.toFixed(4),npoly:PG.polys.length,iA:document.getElementById('iA').value,cn:document.getElementById('iCN').value}));
await pg.goto('http://127.0.0.1:8767/index.html');await sleep(2500);console.log('contoh',await vals());
await Promise.all([pg.waitForNavigation(),pg.click('.fab')]);await sleep(3000);
const up=async(id,f)=>{const el=await pg.$('#'+id);await el.uploadFile(f);await sleep(4000)};
await up('fl',(require('./folder').TMP+'/pt/gpm_uji.csv'));await up('kml',(require('./folder').TMP+'/pt/das_uji.kml'));
await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='82';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(2000);
const before=await vals();console.log('sebelum',before);
await pg.reload();await sleep(12000);const after=await vals();console.log('sesudah',after,'SAMA',JSON.stringify(before)===JSON.stringify(after));
// ekspor
fs.rmSync((require('./folder').TMP+'/pt/dl'),{recursive:true,force:true});await pg.click('[data-ui="menu"]');await sleep(500);await pg.click('#sheet [data-pj="export"]');await sleep(3000);const fl=fs.readdirSync((require('./folder').TMP+'/pt/dl'));console.log('ekspor',fl,fs.statSync((require('./folder').TMP+'/pt/dl/')+fl[0]).size);
// hapus lalu impor
const id=await pg.evaluate(()=>HidroProyek.current().id);
await pg.evaluate(()=>HidroProyek.listDlg());await sleep(500);await Promise.all([pg.waitForNavigation(),pg.click(`[data-pjd="${id}"]`)]);await sleep(3000);console.log('setelah hapus',await vals(),await pg.evaluate(async()=>(await HidroProyek.list()).length));
await pg.evaluate(()=>HidroProyek.listDlg());await sleep(500);const inp=await pg.$('#pjimp');await Promise.all([pg.waitForNavigation(),inp.uploadFile((require('./folder').TMP+'/pt/dl/')+fl[0])]);await sleep(12000);
const imp=await vals();console.log('impor',imp,'SAMA',JSON.stringify(before)===JSON.stringify(imp),await pg.$eval('#pjbar',e=>e.innerText.replace(/\n/g,' | ')));
console.log('errors',errs);await b.close()})();
