// Audit aksesibilitas (axe-core WCAG 2.1 A/AA) + ukuran huruf, target sentuh, zoom 200%, tema terang/gelap/kontras tinggi.
// Layar: login, beranda, langkah 1–5, Setelan. Lebar HP 360 px (HP kecil) dan 390 px.
// Siapkan: npx http-server www -p 8790 ; perlu paket axe-core (NODE_PATH).  Jalankan: node tools/uji/uji_aksesibilitas.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const AXE=require('fs').readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
const hasil=[];
(async()=>{await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'}).catch(()=>{});const br=await chromium.launch();
 async function audit(pg,layar,tema){await pg.addScriptTag({content:AXE});
  const r=await pg.evaluate(async()=>{const x=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},resultTypes:['violations']});
   return x.violations.map(v=>({id:v.id,imp:v.impact,n:v.nodes.length,help:v.help,contoh:v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.any[0]&&n.any[0].message||'').slice(0,140))}))});
  const m=await pg.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'};
   let kecil=0,tot=0,cth=[];document.querySelectorAll('body *').forEach(e=>{if(!vis(e))return;const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!t)return;tot++;const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<12){kecil++;if(cth.length<4)cth.push(fs+'px "'+e.textContent.trim().slice(0,30)+'"')}});
   let sentuh=0,ts=0,cs=[];document.querySelectorAll('button,a[href],select,input:not([type=hidden]),[role=switch],summary').forEach(e=>{if(!vis(e))return;ts++;const b=(e.type==='checkbox'||e.type==='radio')&&e.closest('label')?e.closest('label').getBoundingClientRect():e.getBoundingClientRect();if(b.height<24||b.width<24){sentuh++;if(cs.length<4)cs.push(Math.round(b.width)+'×'+Math.round(b.height)+' '+(e.getAttribute('aria-label')||e.textContent||e.id||e.className).trim().slice(0,25))}});
   return{teks:tot,huruf_kurang_12px:kecil,cth,kontrol:ts,target_kurang_24px:sentuh,cs,geserH:document.documentElement.scrollWidth>innerWidth+1}});
  hasil.push({layar,tema,...m,axe:r});const kritis=r.filter(v=>v.imp==='critical'||v.imp==='serious');
  console.log(`${layar.padEnd(22)} ${tema.padEnd(8)} axe: ${r.length} jenis (${kritis.length} serius/kritis) | huruf<12px ${m.huruf_kurang_12px}/${m.teks} | target<24px ${m.target_kurang_24px}/${m.kontrol} | geser samping ${m.geserH?'YA':'tidak'}`);
  r.forEach(v=>console.log(`     - [${v.imp}] ${v.id} ×${v.n}: ${v.help}\n         ${v.contoh.join('\n         ')}`))}
 for(const [tema,skema,kontras,w] of [['terang','light',0,390],['gelap','dark',0,390],['kontras','light',1,360]]){
  const c=await br.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,colorScheme:skema});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(k=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(k)localStorage.setItem('hidro-kontras','1')},kontras);
  const pg=await c.newPage();await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForSelector('#gform',{timeout:20000});await sleep(800);
  await audit(pg,'Login',tema);
  const em='a11y'+tema+'@uji.id';await pg.click('[data-g="up"]');await pg.fill('#gnm','Uji Akses');await pg.fill('#gwa','081234567890');await pg.fill('#gem',em);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,em);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});await sleep(1500);
  await pg.evaluate(()=>{const d=document.querySelector('dialog[open]');if(d)d.close()});
  await audit(pg,'Beranda',tema);
  await pg.evaluate(()=>document.querySelector('[data-ui="set"]').click());await sleep(800);await audit(pg,'Setelan',tema);await pg.evaluate(()=>{const b=document.querySelector('[data-ui="close"]');if(b)b.click()});await sleep(400);
  await pg.evaluate(()=>{sessionStorage.setItem('hidro-contoh','1')});await pg.evaluate(()=>{const b=document.querySelector('[data-ui="contoh"],[data-pj="contoh"]');if(b)b.click();else location.reload()});await sleep(5000);
  await pg.evaluate(()=>{const d=document.querySelector('dialog[open]');if(d)d.close()});
  for(const i of [0,1,2,3,4]){await pg.evaluate(i=>{const b=document.querySelectorAll('#nv button')[i];if(b)b.click()},i);await sleep(1500);await audit(pg,'Langkah '+(i+1),tema)}
  await c.close()}
 // zoom 200% (huruf sistem besar untuk lansia): halaman tidak boleh terpotong/geser samping
 const c=await br.newContext({viewport:{width:195,height:400},deviceScaleFactor:2,isMobile:true});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
 const pg=await c.newPage();await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForSelector('#gform');await sleep(600);
 console.log('Zoom 200% (setara layar 195 px) login: geser samping',await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1?'YA ('+document.documentElement.scrollWidth+'px)':'tidak'));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/a11y_zoom200.png')});
 require('fs').writeFileSync((require('./folder').TMP+'/pt/aksesibilitas.json'),JSON.stringify(hasil,null,1));await br.close()})();
