const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const port=process.argv[2]||8774;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 await pg.evaluateOnNewDocument(()=>{sessionStorage.setItem('hidro-contoh','1');localStorage.setItem('hidro-bahasa','id')});await pg.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1200);
 for(const i of [0,1,2,3,4]){await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await sleep(1800);
  await pg.evaluate(()=>(document.querySelector('[data-flow="open"]')||{click(){}}).click());await sleep(800);
  const r=await pg.evaluate(()=>{const sec=[...document.querySelectorAll('main section')].find(s=>!s.classList.contains('hid'));const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
   const small=[],tiny=[],wide=[];
   sec.querySelectorAll('button,select,input:not([type=hidden]),summary,a').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();const isCk=e.type==='checkbox'||e.type==='radio';const h=isCk?(e.closest('label')||e).getBoundingClientRect().height:r.height;if(h<40)small.push((e.tagName+(e.type?':'+e.type:'')+' '+(e.textContent||e.value||e.id||'').trim().slice(0,22)+' h='+Math.round(h)))});
   const tw=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT);let n,fs={};while(n=tw.nextNode()){const t=n.textContent.trim();if(t.length<3)continue;const p=n.parentElement;if(!vis(p))continue;const s=parseFloat(getComputedStyle(p).fontSize);if(s<13){const k=p.tagName+'.'+[...p.classList].join('.')+' '+s+'px';fs[k]=(fs[k]||0)+1}}
   sec.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>window.innerWidth+2&&!e.closest('.sc,table,.fch,svg,canvas,.leaflet-container')&&vis(e))wide.push(e.tagName+'.'+[...e.classList].join('.')+' '+Math.round(r.right))});
   return {id:sec.id,small:small.length,smallEx:[...new Set(small)].slice(0,12),fontSmall:Object.entries(fs).sort((a,b)=>b[1]-a[1]).slice(0,8),docW:document.documentElement.scrollWidth,wide:[...new Set(wide)].slice(0,6)}});
  console.log(JSON.stringify(r))}
 await b.close()})();
