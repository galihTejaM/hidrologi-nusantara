const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const port=process.argv[2]||8784,pre=process.argv[3]||'g';
 await pg.evaluateOnNewDocument(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','off')});await pg.goto('http://127.0.0.1:'+port+'/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());await sleep(1500);
 for(let i=0;i<11;i++){await pg.evaluate(i=>tab(i),i);await sleep(1200);const sv=await pg.$$('#p'+i+' svg[viewBox]');let k=0;for(const s of sv){const bb=await s.boundingBox();if(!bb||bb.width<200||bb.height<120)continue;await s.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(200);await pg.screenshot({path:(require('./folder').TMP+'/pt/')+pre+i+'_'+k+'.png'});k++;if(k>=2)break}console.log('tab',i,'grafik',k,'total svg',sv.length)}
 await b.close()})();
