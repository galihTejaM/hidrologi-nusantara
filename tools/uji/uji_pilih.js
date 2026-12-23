// Uji pemilih bertema (js/pilih.js): ketukan <select> di HP membuka lembar bawah bertema,
// bukan popup bawaan; pilihan mengubah nilai + memicu change (saran zona UTM dari provinsi tetap jalan).
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
(async()=>{await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});
 const br=await chromium.launch();const hasil=[];
 for(const gelap of [false,true]){
  const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,colorScheme:gelap?'dark':'light'});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  const em=`pilih${gelap?2:1}@uji.id`;
  await pg.click('[data-g="up"]');await pg.fill('#gnm','Uji Pilih');await pg.fill('#gwa','081234567890');await pg.fill('#gem',em);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,em);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(1500);
  console.log(gelap?'2. Tema gelap':'1. Tema terang');
  await pg.evaluate(()=>HidroUI.newForm());await pg.waitForSelector('#np-crs');await sleep(400);
  await pg.tap('#np-prov');const ty=[];for(const ms of [40,40,300]){await sleep(ms);ty.push(await pg.$eval('#pilih .plp',e=>new DOMMatrix(getComputedStyle(e).transform).m42))}
  cek('lembar meluncur halus dari bawah (animasi berjalan, lalu berhenti di posisi)',ty[0]>ty[1]&&ty[1]>0&&Math.abs(ty[2])<0.5,ty);
  await pg.waitForSelector('#pilih.on .plit',{timeout:5000});
  cek('ketuk provinsi membuka lembar bertema',await pg.$eval('#pilih',d=>d.open));
  cek('daftar panjang punya kotak cari',!!(await pg.$('#pilih .plq')));
  await pg.fill('#pilih .plq','maluku');const n=await pg.$$eval('#pilih .plit',b=>b.map(x=>x.textContent.trim()));cek('cari "maluku" menyaring daftar',n.length===2&&n.every(t=>/Maluku/.test(t)),n);
  await pg.click('#pilih .plit >> text=Maluku Utara');await sleep(400);
  cek('provinsi terpilih + saran zona UTM ikut (change terpicu)',await pg.$eval('#np-prov',s=>s.value)==='Maluku Utara'&&/EPSG:3265[0-9]/.test(await pg.$eval('#np-crs',s=>s.value)),await pg.$eval('#np-crs',s=>s.value));
  await pg.tap('#np-crs');await pg.waitForSelector('#pilih.on .plit.on',{timeout:5000});await sleep(350);
  const hd=await pg.$eval('#pilih .plhd b',b=>b.textContent);cek('judul lembar = "Sistem koordinat (proyeksi)"',/Sistem koordinat/.test(hd),hd);
  const on=await pg.$eval('#pilih .plit.on',b=>b.textContent.trim());cek('pilihan aktif ditandai',/52N/.test(on),on);
  const warna=await pg.$eval('#pilih .plp',e=>getComputedStyle(e).backgroundColor);cek('warna lembar mengikuti tema',gelap?warna!=='rgb(255, 255, 255)':warna==='rgb(255, 255, 255)',warna);
  await pg.screenshot({path:`${require('./folder').TMP}/pt/pilih_proyeksi_${gelap?'gelap':'terang'}.png`});
  await pg.click('#pilih .plit >> text=Geografis WGS84');await sleep(300);cek('pilih Geografis WGS84',await pg.$eval('#np-crs',s=>s.value)==='EPSG:4326');
  await pg.tap('#np-crs');await pg.waitForSelector('#pilih.on');await pg.keyboard.press('Escape');await sleep(350);cek('Esc menutup tanpa mengubah nilai',!(await pg.$eval('#pilih',d=>d.open))&&await pg.$eval('#np-crs',s=>s.value)==='EPSG:4326');
  cek('tanpa galat JS',!pg.err.length,pg.err);await c.close()}
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
