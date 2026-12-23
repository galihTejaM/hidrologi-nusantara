// Uji lebar grafik SVG per tab (Des 2026): cetak tabel lebar gambar vs lebar kartu. Siapkan: python3 -m http.server 8790 -d www; lalu: node tools/uji/uji_lebar_grafik.js 1440 900
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';const TABS=[0,6,1,2,11,7,3,4,5,8,9,10];
const W=+process.argv[2]||1440,H=+process.argv[3]||900,shot=process.argv[4];
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:W,height:H}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto(U);
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);
 const out=[];
 for(const t of TABS){await pg.evaluate(p=>{const b=document.querySelector(`#nv button[data-i="${p}"]`)||document.querySelector(`#bnav [data-i="${p}"]`);b&&b.click()},t);await sleep(1200);
  await pg.evaluate(p=>{(document.querySelector('[data-flow="open"]')||{click(){}}).click();document.querySelectorAll(`#p${p} details`).forEach(d=>d.open=true)},t);await sleep(800);
  const r=await pg.evaluate(()=>[...document.querySelectorAll('main section:not(.hid) svg[viewBox]')].filter(s=>s.offsetParent!==null||s.getBoundingClientRect().width).filter(s=>!s.closest('.leaflet-container')).map(s=>{const vb=s.getAttribute('viewBox').split(/[ ,]+/).map(Number);if(vb[2]<120)return null;const b=s.getBoundingClientRect();if(!b.width)return null;const dw=Math.min(b.width,b.height*vb[2]/vb[3]);const card=s.closest('.card,details,.dsec')||s.parentElement;const cw=card.clientWidth-40;return {id:(s.closest('[id]')||{}).id,lbl:s.getAttribute('aria-label')||s.getAttribute('class')||'',vb:vb.slice(2).join('x'),box:Math.round(b.width)+'x'+Math.round(b.height),gambar:Math.round(dw),kartu:Math.round(cw),pct:Math.round(dw/cw*100),fs:Math.round(13*dw/vb[2])}}).filter(Boolean));
  r.forEach(x=>out.push(Object.assign({tab:t},x)))}
 out.sort((a,b)=>a.pct-b.pct);console.table(out);
 if(shot){await pg.evaluate(()=>{const b=document.querySelector('#nv button[data-i="6"]');b.click()});await sleep(1200);await pg.evaluate(()=>{(document.querySelector('[data-flow="open"]')||{click(){}}).click()});await sleep(600);
  const e=await pg.$('svg[aria-label="Profil memanjang sungai utama"]');if(e){await e.scrollIntoViewIfNeeded();await sleep(300);const card=await e.evaluateHandle(s=>s.parentElement.parentElement);await card.asElement().screenshot({path:shot})}else console.log('profil tidak ada')}
 console.log('err',err.slice(0,5));await br.close()})();
