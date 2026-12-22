const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const EM='h'+Date.now()+'@contoh.id';const U='http://127.0.0.1:8780/index.html';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});let pg=await b.newPage();await pg.setViewport({width:390,height:844});
 const errs=[];const hook=p=>{p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept())};hook(pg);
 const st=p=>p.evaluate(()=>({locked:document.documentElement.classList.contains('locked'),home:document.documentElement.classList.contains('home'),tab:(document.querySelector('#nv button.on')||{}).textContent,lock:!!document.getElementById('glkf')}));
 const away=(p,ms)=>p.evaluate(ms=>{let h=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'));const n=Date.now;Date.now=()=>n()+ms;h=false;document.dispatchEvent(new Event('visibilitychange'));Date.now=n},ms);
 await pg.goto(U);await sleep(2500);
 await pg.click('[data-g="up"]');await sleep(200);await pg.type('#gem',EM);await pg.type('#gpw','rahasia123');await pg.type('#gpw2','rahasia123');await pg.click('#gsub');await sleep(3500);console.log('1 daftar -> ',await st(pg));
 // buat proyek, pindah ke tab Hidrograf (indeks 4)
 await Promise.all([pg.waitForNavigation(),pg.click('.fab').then(()=>sleep(500)).then(()=>pg.type('#np-nama','DAS A')).then(()=>pg.click('#np-ok'))]);await sleep(5000);
 console.log('2 buka proyek baru (muat ulang) -> ',await st(pg));
 await pg.evaluate(()=>document.querySelectorAll('#nv button')[4].click());await sleep(500);await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='80';e.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(2500);
 // kembali ke beranda lalu buka proyek lagi: harus kembali ke tab Hidrograf, tidak terkunci
 await pg.evaluate(()=>document.querySelector('[data-ui="home"]').click());await sleep(3000);console.log('3 beranda -> ',await st(pg));
 const t0=Date.now();await Promise.all([pg.waitForNavigation(),pg.evaluate(()=>document.querySelector('.hcard[data-ho]:not(.hdemo)').click())]);
 const seen=new Set();for(let i=0;i<40;i++){const s=await st(pg).catch(()=>null);if(s&&s.tab)seen.add(await pg.evaluate(()=>getComputedStyle(document.querySelector('main>section:not(.hid)')||document.body).visibility+':'+(document.querySelector('#nv button.on')||{}).textContent));await sleep(150)}
 console.log('4 buka proyek: tab terlihat selama memuat =',[...seen].filter(x=>x.startsWith('visible')),'| akhir',await st(pg));
 await away(pg,11000);await sleep(300);console.log('5 ditinggal 11 dtk -> ',await st(pg));
 await pg.type('#glpw','rahasia123');await pg.click('#glsub');await sleep(2500);console.log('6 buka kunci (lanjut di tempat) -> ',await st(pg));
 // aplikasi dibuka baru (tab baru = sessionStorage kosong)
 const p2=await b.newPage();hook(p2);await p2.setViewport({width:390,height:844});await p2.goto(U);await sleep(3500);console.log('7 aplikasi dibuka baru -> ',await st(p2));
 await p2.type('#glpw','rahasia123');await p2.click('#glsub');await sleep(2500);console.log('8 setelah buka kunci -> ',await st(p2));
 console.log('errors',errs);await b.close()})();
