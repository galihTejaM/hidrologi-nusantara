const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844});
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);
 for(let i=0;i<11;i++){await pg.evaluate(i=>tab(i),i);await sleep(900)}
 console.log(await pg.evaluate(()=>(document.body.innerHTML.match(/.{30}\$\{.{20}/g)||[]).filter(x=>!/<script/.test(x)).slice(0,10)));await b.close()})();
