// Uji versi website di Chrome desktop (Des 2026):
// 1) tata letak layar lebar 1366x768 dan 1920x1080: menu langkah di kolom kiri, tidak ada tabel yang perlu digeser
//    (semua kartu dibuka), isian parameter berkolom, grafik tidak raksasa, tombol kartu langkah terbaca;
// 2) tampilan HP (390 px) tidak berubah: desktop.css tidak berlaku;
// 3) kunci layar: website lebar dikunci setelah tab tersembunyi > 5 menit atau diam 15 menit; browser HP tetap 10 detik;
// 4) Setelan di website menawarkan "Unduh aplikasi Android" dan "Cek versi website".
// Siapkan: emulator (auth,firestore; demo-hidro), python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_desktop.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const TABS=[0,6,1,2,11,7,3,4,5,8,9,10];
(async()=>{const br=await chromium.launch();const err=[];
 const contoh=async(W,H)=>{const c=await br.newContext({viewport:{width:W,height:H}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(U);
  await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);return {c,pg}};
 for(const [W,H] of [[1366,768],[1920,1080]]){console.log(`1. Layar ${W}x${H}`);const {c,pg}=await contoh(W,H);
  const nav=await pg.evaluate(()=>{const n=document.getElementById('nv'),r=n.getBoundingClientRect(),s=document.querySelector('main section:not(.hid)').getBoundingClientRect();return {kol:getComputedStyle(n).flexDirection,pos:getComputedStyle(n).position,navKanan:r.right,isiKiri:s.left,isiLebar:s.width,tombol:n.querySelectorAll('button').length}});
  cek('menu langkah 1–12 menjadi kolom kiri yang menempel (sticky)',nav.kol==='column'&&nav.pos==='sticky'&&nav.tombol>=12&&nav.navKanan<=nav.isiKiri,nav);
  cek(`isi memakai layar lebar (lebar isi ${Math.round(nav.isiLebar)} px > 920 px versi lama)`,nav.isiLebar>(W>1500?1300:1000),nav);
  let geser=[],tabel=0,svgBesar=[],kolom=0,fnav=null;
  for(const t of TABS){await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),t);await sleep(1200);
   await pg.evaluate(p=>{(document.querySelector('[data-flow="open"]')||{click(){}}).click();document.querySelectorAll(`#p${p} details`).forEach(d=>d.open=true)},t);await sleep(800);
   const r=await pg.evaluate(()=>{const T=[...document.querySelectorAll('main section:not(.hid) table')].filter(t=>t.offsetParent);
    const g=T.map(t=>{let p=t.parentElement;while(p&&p.scrollWidth<=p.clientWidth+1&&p!==document.body)p=p.parentElement;return p&&p!==document.body?{id:(t.closest('[id]')||{}).id,w:t.scrollWidth,cw:p.clientWidth}:null}).filter(Boolean);
    const sv=[...document.querySelectorAll('main section:not(.hid) svg[viewBox]')].filter(s=>!s.closest('.leaflet-container')&&s.getBoundingClientRect().height>innerHeight*0.6).map(s=>[(s.closest('[id]')||{}).id,s.getAttribute('viewBox'),getComputedStyle(s).maxHeight,s.getAttribute('style')]);
    const gr=[...document.querySelectorAll('main section:not(.hid) .g,main section:not(.hid) .dg')].filter(e=>e.offsetParent&&e.querySelectorAll('input,select').length>=4).map(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
    return {n:T.length,g,sv,gr}});
   tabel+=r.n;geser.push(...r.g.map(x=>Object.assign({tab:t},x)));svgBesar.push(...r.sv);kolom=Math.max(kolom,...r.gr,0);
   if(t===6)fnav=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.flow .fcc .btn,#fakhir .btn:not(.fnx)')].find(b=>b.offsetParent);if(!b)return null;const s=getComputedStyle(b);return {c:s.color,bg:s.backgroundColor}})}
  cek(`tidak ada tabel yang perlu digeser (${tabel} tabel di 12 tab, semua kartu dibuka)`,geser.length===0,geser.slice(0,5));
  cek(`isian parameter berkolom (grid isian terlebar ${kolom} kolom)`,kolom>=(W>1500?7:5),kolom);
  cek('grafik tidak lebih tinggi dari 60% layar',svgBesar.length===0,svgBesar.slice(0,5));
  cek('tombol kepala halaman dan akhir tab (Buka semua, sebelumnya) terbaca: bukan teks putih di latar terang',fnav&&fnav.c!=='rgb(255, 255, 255)',fnav);
  await c.close()}
 console.log('2. Tampilan HP 390 px tidak berubah');{const {c,pg}=await contoh(390,844);
  const r=await pg.evaluate(()=>({css:[...document.styleSheets].some(s=>/desktop\.css/.test(s.href||'')&&s.media.mediaText.includes('1100')),mw:getComputedStyle(document.querySelector('body>main')).maxWidth,nav:getComputedStyle(document.getElementById('nv')).flexDirection,disp:getComputedStyle(document.querySelector('body>main')).display}));
  cek('desktop.css hanya untuk layar >= 1100 px; di HP main tetap blok 920 px dan menu tidak berkolom',r.css&&r.mw==='920px'&&r.nav!=='column'&&r.disp==='block',r);await c.close()}
 console.log('3. Kunci layar website');
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});
 const pergi=(pg,ms)=>pg.evaluate(ms=>{let h=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'));const n=Date.now;Date.now=()=>n()+ms;h=false;document.dispatchEvent(new Event('visibilitychange'));Date.now=n},ms);
 const terkunci=pg=>pg.evaluate(()=>document.documentElement.classList.contains('locked'));
 const masuk=async(W,H,em)=>{const c=await br.newContext({viewport:{width:W,height:H}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.click('[data-g="up"]');await pg.fill('#gnm','Uji Desktop');await pg.fill('#gwa','081234567890');await pg.fill('#gem',em);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');
  await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const o=r.oobCodes.filter(x=>x.email===em&&x.requestType==='VERIFY_EMAIL').pop();await fetch(o.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(em);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});return {c,pg}};
 {const {c,pg}=await masuk(1366,768,'desk'+Date.now()+'@uji.id');
  await pergi(pg,11000);await sleep(200);cek('website lebar: pindah ke Excel/tab lain 11 dtk tidak mengunci',!(await terkunci(pg)));
  await pergi(pg,4*60*1000);await sleep(200);cek('website lebar: ditinggal 4 menit tidak mengunci',!(await terkunci(pg)));
  await pergi(pg,6*60*1000);await sleep(300);cek('website lebar: ditinggal > 5 menit terkunci',await terkunci(pg));
  await pg.click('[data-g="buka"]');await sleep(500);cek('dibuka lagi dengan tombol Buka (Ingat kata sandi)',!(await terkunci(pg)));
  await pg.evaluate(()=>{const n=Date.now;Date.now=()=>n()+16*60*1000});await sleep(31500);cek('website lebar: tab terbuka tapi diam 15 menit terkunci',await terkunci(pg));
  await pg.evaluate(()=>{delete Date.now});
  await c.close()}
 {const {c,pg}=await masuk(390,844,'hp'+Date.now()+'@uji.id');
  await pergi(pg,11000);await sleep(300);cek('browser HP (390 px): aturan APK tetap, ditinggal 11 dtk terkunci',await terkunci(pg));
  await pg.click('[data-g="buka"]');await sleep(500);
  // Setelan > Keamanan > Kunci otomatis
  const pilih=async v=>{await pg.evaluate(()=>{const b=document.querySelector('[data-ui="set"]');b&&b.click()});await sleep(600);await pg.click('#sheet [data-ui="kunci"]');await sleep(600);
   const n=await pg.$$eval('#sheet [data-ui^="kunci:"]',x=>x.length);await pg.click(`#sheet [data-ui="kunci:${v}"]`);await sleep(500);return n};
  const n=await pilih('0');cek('Setelan > Kunci otomatis punya 6 pilihan (bawaan, 10 dtk, 1/5/15 menit, Mati)',n===6,n);
  await pergi(pg,60*60*1000);await sleep(300);cek('Kunci otomatis Mati: ditinggal 1 jam tidak mengunci',!(await terkunci(pg)));
  await pilih('60');await pergi(pg,30000);await sleep(300);const a=await terkunci(pg);await pergi(pg,70000);await sleep(300);
  cek('Kunci otomatis 1 menit: 30 dtk tidak mengunci, 70 dtk terkunci',!a&&await terkunci(pg));
  await pg.click('[data-g="buka"]');await sleep(500);await pilih('');await pergi(pg,11000);await sleep(300);cek('kembali ke Bawaan: HP 11 dtk terkunci lagi',await terkunci(pg));
  await c.close()}
 console.log('4. Setelan website');{const {c,pg}=await contoh(1366,768);
  await pg.evaluate(()=>{const b=document.querySelector('[data-ui="set"],[data-ui="menu"]');b&&b.click()});await sleep(700);
  if(!(await pg.$('[data-ui="apk"],[data-ui="upd"]'))){await pg.evaluate(()=>{const b=document.querySelector('#sheet [data-ui="set"]');b&&b.click()});await sleep(700)}
  const r=await pg.evaluate(()=>({apk:!!document.querySelector('[data-ui="apk"]'),upd:!!document.querySelector('[data-ui="upd"]'),bio:(document.getElementById('biost')||{}).textContent||''}));
  cek('Setelan menawarkan "Unduh aplikasi Android" dan "Cek versi website"',r.apk&&r.upd,r);await c.close()}
 cek('tidak ada galat JavaScript',err.length===0,err.slice(0,5));
 console.log(`\nHasil: ${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
