const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const crypto=require('crypto');
async function grab(port){const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:412,height:860});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>sessionStorage.setItem('hidro-contoh','1'));await pg.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1000);
 for(let i=0;i<11;i++){await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await sleep(1500)}
 // ketik CN dan tunggu
 await pg.evaluate(()=>document.querySelectorAll('#nv button')[4].click());await sleep(800);await pg.evaluate(()=>{const e=document.getElementById('iCN');e.focus();e.select()});await pg.keyboard.type('77');await sleep(1500);
 const out=await pg.evaluate(()=>{const o={};for(let j=0;j<11;j++){const s=document.getElementById('p'+j);o['p'+j]=s.innerText.replace(/\d+(\.\d+)? ?ms/g,'').replace(/\s+/g,' ')}o.R=JSON.stringify(R.gumbel)+JSON.stringify(R.T);o.L=JSON.stringify(LAST,(k,v)=>typeof v==='number'?+v.toPrecision(10):v).slice(0,200000);return o});
 await b.close();return {out,errs}}
(async()=>{const a=await grab(8768),c=await grab(8770);console.log('errs',a.errs,c.errs);for(const k of Object.keys(a.out)){const eq=a.out[k]===c.out[k];console.log(k,eq?'SAMA':'BEDA',a.out[k].length,c.out[k].length);if(!eq){let i=0;while(a.out[k][i]===c.out[k][i])i++;console.log('  ',JSON.stringify(a.out[k].slice(i-60,i+80)),'\n  ',JSON.stringify(c.out[k].slice(i-60,i+80)))}}})();
