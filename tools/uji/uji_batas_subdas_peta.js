// Uji lapisan Batas DAS dan Batas sub-DAS (layout Plotting peta tab 10 dan peta Leaflet 3.5), sakelar, legenda, angka tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_batas_subdas_peta.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ok=0,gg=0;const cek=(n,v,i)=>{v?ok++:gg++;console.log(v?'  ✓':'  ✗',n,v?'':JSON.stringify(i??''))};
(async()=>{const br=await chromium.launch();const err=[];
for(const [vp,lang,dsf] of [[{width:360,height:780},'id',2],[{width:1440,height:900},'en',1]]){
const c=await br.newContext({viewport:vp,deviceScaleFactor:dsf});
await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(1500);
const bukaKartu=q=>pg.evaluate(async q=>{const k=document.querySelector(q).closest('.cc');if(k.classList.contains('min'))k.querySelector('h2').click();await new Promise(r=>setTimeout(r,900))},q);
const qp0=await pg.evaluate(()=>JSON.stringify([LAST.qS&&Math.max(...LAST.qS.map(q=>q[1]||q)),iA&&iA.value]));
await pg.evaluate(()=>tab(7));await sleep(2500);
const st=()=>pg.evaluate(()=>{const m=document.getElementById('plvek'),sv=document.getElementById('plsvg');return{sub:m.querySelectorAll('path[stroke="#be123c"]').length,das:m.querySelectorAll('path[stroke="#111827"]').length,leg:sv.textContent,ck:[...document.querySelectorAll('#p7 [data-ly]')].map(x=>x.dataset.ly+':'+x.checked).join(','),lbl:document.querySelector('#p7 .lyrls').textContent}});
let s=await st();console.log(lang,s.ck);
cek(lang+' 17 garis batas sub-DAS di layout',s.sub===17,s.sub);cek(lang+' batas luar DAS di layout',s.das>=1,s.das);
cek(lang+' sakelar das & sub tersedia dan tercentang',/das:true/.test(s.ck)&&/sub:true/.test(s.ck),s.ck);
cek(lang+' legenda layout memuat batas sub-DAS',lang=='id'?/Batas sub-DAS \(17\)/.test(s.leg):/Sub-catchments \(17\)/.test(s.leg),s.leg.slice(0,300));
if(lang=='id'){await bukaKartu('#plsvg');const el=await pg.$('#plsvg');await el.screenshot({path:''+(process.argv[2]||require('./folder').TMP)+'/hp-layout.png'});await bukaKartu('#p7 .lyrbar');await (await pg.$('#p7 .lyrbar')).screenshot({path:''+(process.argv[2]||require('./folder').TMP)+'/hp-sakelar.png'})}else{await bukaKartu('#plsvg');await (await pg.$('#plsvg')).screenshot({path:''+(process.argv[2]||require('./folder').TMP)+'/laptop-layout-en.png'})}
await pg.evaluate(()=>{const x=document.querySelector('#p7 [data-ly="sub"]');x.click()});await sleep(1500);s=await st();
cek(lang+' matikan sub: garis sub hilang, batas luar tetap',s.sub===0&&s.das>=1,s);
await pg.evaluate(()=>{const x=document.querySelector('#p7 [data-ly="das"]');x.click()});await sleep(1500);s=await st();cek(lang+' matikan das: semua hilang',s.sub===0&&s.das===0,s);
await pg.evaluate(()=>{document.querySelector('#p7 [data-ly="das"]').click()});await sleep(800);await pg.evaluate(()=>{document.querySelector('#p7 [data-ly="sub"]').click()});await sleep(1500);s=await st();cek(lang+' hidupkan lagi',s.sub===17&&s.das>=1,s);
await pg.evaluate(()=>tab(6));await sleep(1000);await bukaKartu('#lfmap');await sleep(2000);const m36=await pg.evaluate(()=>{const m=document.getElementById('lfmap');return m?[m.querySelectorAll('path[stroke="#be123c"]').length,m.querySelectorAll('path[stroke="#111827"]').length]:-1});cek(lang+' peta Leaflet 3.5 menggambar batas sub-DAS dan DAS',m36[0]>=17&&m36[1]>=1,m36);
if(lang=='id'){const el=await pg.$('#lfmap');await el.scrollIntoViewIfNeeded();await sleep(800);await el.screenshot({path:''+(process.argv[2]||require('./folder').TMP)+'/hp-leaflet.png'})}
const qp1=await pg.evaluate(()=>JSON.stringify([LAST.qS&&Math.max(...LAST.qS.map(q=>q[1]||q)),iA&&iA.value]));cek(lang+' angka tidak berubah',qp0===qp1,[qp0,qp1]);
await c.close()}
cek('tanpa galat halaman',!err.length,err);console.log(ok,'lulus',gg,'gagal');await br.close()})();
