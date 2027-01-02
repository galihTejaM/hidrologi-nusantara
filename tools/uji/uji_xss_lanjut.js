// Uji celah XSS pada fitur yang ditambahkan setelah uji kelayakan (Des 2026): nama pengguna, Ruang chat, profil,
// pesan pribadi, kotak pesan, dan nama Pekerjaan. Muatan HTML/JS dikirim lewat aplikasi; tidak boleh ada yang tereksekusi.
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const X=k=>`<img src=x onerror="window.__xss=(window.__xss||[]).concat('${k}')"><svg onload="window.__xss=(window.__xss||[]).concat('${k}s')">`;
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
const tahan=async(pg,sel,ms)=>{const b=await pg.$(sel);await b.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(250);const k=await b.boundingBox();const x=k.x+k.width/2,y=k.y+k.height/2;await pg.mouse.move(x,y);await pg.mouse.down();await sleep(ms);await pg.mouse.up()};
(async()=>{await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:require('fs').readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const br=await chromium.launch();
 const buka=async(nama,email)=>{const c=await br.newContext({viewport:{width:390,height:844}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');window.jht=()=>{window.__xss=(window.__xss||[]).concat('nama')}});
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('dialog',d=>{pg.dialog=1;d.accept()});await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.click('[data-g="up"]');await pg.fill('#gnm',nama);await pg.fill('#gwa','081234567890');await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,email);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(1500);pg.uid=await pg.evaluate(()=>HidroCloud.user().uid);return pg};
 const A=await buka('<img src=x onerror=jht()>','jahat@uji.id'),B=await buka('Budi Korban','budi@uji.id');
 const xs=async pg=>pg.evaluate(()=>window.__xss||[]);
 console.log('1. Nama berisi HTML tampil sebagai teks');
 cek('nama "<img src=x onerror=jht()>" (25 karakter) tersimpan apa adanya',await A.evaluate(()=>((HidroCloud.profil&&HidroCloud.profil())||{}).nama)==='<img src=x onerror=jht()>');
 console.log('2. Ruang chat');
 await A.click('[data-ui="ruang"]');await A.waitForSelector('#rgf');await A.fill('#rgt','Halo '+X('chat'));await A.press('#rgt','Enter');await sleep(1200);
 await B.click('[data-ui="ruang"]');await B.waitForSelector('#rgf');await B.waitForFunction(()=>/Halo/.test(document.getElementById('rgl').textContent),null,{timeout:10000});await sleep(800);
 cek('B melihat pesan dan nama berisi HTML sebagai teks biasa',await B.$eval('#rgl',e=>/onerror/.test(e.textContent)&&/<img src=x …/.test(e.textContent)));
 cek('tidak ada elemen <img>/<svg onload> sisipan di daftar pesan',await B.$eval('#rgl',e=>!e.querySelector('img[src="x"],svg[onload]')));
 await tahan(B,'.rm:not(.me)',2200);await B.waitForSelector('#rpop.on');cek('popup nama: tanpa sisipan',await B.$eval('#rpop',e=>!e.querySelector('img[src="x"],svg[onload]')));
 await B.click('[data-rp="profil"]');await B.waitForFunction(()=>document.querySelector('#rprof .rpst'),null,{timeout:10000});await sleep(400);
 cek('profil pengguna: tanpa sisipan',await B.$eval('#rprof',e=>!e.querySelector('img[src="x"],svg[onload]')));
 console.log('3. Pesan pribadi dan kotak pesan');
 await B.click('#rprof [data-rp="pdm"]');await B.waitForSelector('#dcf',{timeout:10000});cek('judul chat privat: tanpa sisipan',await B.$eval('.dmh',e=>!e.querySelector('img[src="x"],svg[onload]')));
 await B.fill('#dct','Balas '+X('dmB'));await B.press('#dct','Enter');await sleep(1500);
 await A.evaluate(()=>HidroPesan.kotak());await sleep(1500);cek('kotak pesan A: tanpa sisipan',await A.evaluate(()=>!document.querySelector('img[src="x"],svg[onload]')));
 const it=await A.$('[data-dm],[data-pk],.dmi');if(it){await it.click().catch(()=>{});await sleep(1500)}
 cek('isi chat privat di A: tanpa sisipan',await A.evaluate(()=>!document.querySelector('img[src="x"],svg[onload]')));
 console.log('4. Nama Pekerjaan berisi HTML');
 await A.keyboard.press('Escape');await A.evaluate(()=>{const s=document.getElementById('sheet');if(s)s.classList.remove('on');window.HidroUI&&HidroUI.home&&HidroUI.home()});await sleep(800);
 {await A.evaluate(()=>HidroUI.newForm());await sleep(600);if(await A.$('#np-nama')){await A.fill('#np-nama','DAS '+X('proyek'));const p=await A.$('#np-prov');if(p)await A.selectOption('#np-prov','Maluku').catch(()=>{});await A.fill('#np-lok','Lok '+X('lok')).catch(()=>{});await A.click('#np-ok');await sleep(2000);
  await A.evaluate(()=>window.HidroUI&&HidroUI.home&&HidroUI.home());await sleep(1200);cek('Pekerjaan bernama HTML tersimpan dan tampil sebagai teks',await A.evaluate(()=>/DAS <img/.test(document.body.textContent)));cek('kartu Pekerjaan di beranda: tanpa sisipan',await A.evaluate(()=>!document.querySelector('img[src="x"],svg[onload]')))}else cek('formulir Pekerjaan baru terbuka',false)}
 await sleep(800);
 const ja=await xs(A),jb=await xs(B);cek('TIDAK ADA skrip sisipan yang tereksekusi di A maupun B',!ja.length&&!jb.length,{A:ja,B:jb});
 cek('tidak ada galat JS',!A.err.length&&!B.err.length,{A:A.err,B:B.err});
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
