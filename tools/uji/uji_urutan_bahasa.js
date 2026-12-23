// Uji urutan subbab, nomor, dan status ringkas semua tab sama di bahasa id, en, zh (flowOrder memakai judul Indonesia data-k).
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_urutan_bahasa.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const br=await chromium.launch();const R0={};for(const L of ['id','en','zh']){const c=await br.newContext({viewport:{width:1400,height:900}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.route('**/tile.openstreetmap.org/**',r=>r.abort());
 await c.addInitScript(L=>{localStorage.setItem('hidro-bahasa',L);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},L);
 const pg=await c.newPage();await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 for(const p of [4,6,1,2,7,8,9,10,11,3]){await pg.evaluate(p=>{const b=document.querySelector(`#nv button[data-i="${p}"]`);b&&b.click()},p);await sleep(1000)}
 await pg.evaluate(()=>{$('#iM').value='lp3';$('#iM').dispatchEvent(new Event('change',{bubbles:true}));calc()});await sleep(1500);
 R0[L]=await pg.evaluate(()=>[...document.querySelectorAll('main section')].map(s=>s.id+':'+[...s.querySelectorAll('h2')].map(h=>(h.querySelector('.stn')||{}).textContent+'~'+(h.dataset.k||ccKey(h)||'').slice(0,12)+(h.parentElement.classList.contains('min')?'-':'+')).join(',')).join('\n'));await c.close()}
 let beda=0;const a=R0.id.split('\n');for(const L of ['en','zh']){const b=R0[L].split('\n');a.forEach((x,i)=>{if(x!==b[i]&&++beda)console.log(L,'BEDA\n id:',x,'\n '+L+':',b[i])})}console.log(beda?beda+' tab berbeda':'✓ urutan, nomor, dan status ringkas sama di id/en/zh');await br.close();process.exit(beda?1:0)})();
