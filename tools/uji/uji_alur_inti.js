// Uji alur inti pengguna dengan alur login terbaru (pengganti skrip puppeteer lama yang memakai tombol .fab / form lama):
// daftar akun → Pekerjaan baru → ubah parameter → tersimpan di cloud → perangkat kedua melihatnya → hapus Pekerjaan
// (ketik HAPUS) → hilang di cloud dan di perangkat kedua; ganti bahasa EN/ZH/JA tanpa galat.
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents',CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const get=async p=>(await fetch(FS+p,{headers:{Authorization:'Bearer owner'}})).json();
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
(async()=>{await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:require('fs').readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});
 const br=await chromium.launch(),EM='inti'+Date.now()+'@uji.id';
 const ctx=async()=>{const c=await br.newContext({viewport:{width:390,height:844}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));await c.addInitScript(()=>{if(!localStorage.getItem('hidro-bahasa'))localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('dialog',d=>d.accept());return pg};
 console.log('1. Daftar akun dan Pekerjaan baru');
 const A=await ctx();await A.goto(U);await A.waitForSelector('#gform',{timeout:20000});await A.click('[data-g="up"]');await A.fill('#gnm','Uji Inti');await A.fill('#gwa','081234567890');await A.fill('#gem',EM);await A.fill('#gpw','rahasia123');await A.fill('#gpw2','rahasia123');await A.click('#gsub');await verif(A,EM);
 await A.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(1500);cek('akun terdaftar dan masuk',true);
 await A.evaluate(()=>HidroUI.newForm());await A.waitForSelector('#np-nama');await A.fill('#np-nama','DAS Uji Inti');await A.selectOption('#np-prov','Maluku').catch(()=>{});await A.fill('#np-lok','Buru').catch(()=>{});
 await Promise.all([A.waitForNavigation({timeout:20000}).catch(()=>{}),A.click('#np-ok')]);await A.waitForFunction(()=>!document.getElementById('boot')&&window.HidroProyek&&HidroProyek.current(),null,{timeout:60000});await sleep(2000);
 const pid=await A.evaluate(()=>HidroProyek.current().id),uid=await A.evaluate(()=>HidroCloud.user().uid);cek('Pekerjaan baru terbuka',!!pid);
 await A.evaluate(()=>{const e=document.getElementById('iCN');e.value='77';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(5000);
 await A.evaluate(()=>HidroCloud.syncAll&&HidroCloud.syncAll()).catch(()=>{});await sleep(3000);
 const docs=(await get(`/users/${uid}/projects`)).documents||[];cek('Pekerjaan tersimpan di cloud',docs.some(d=>d.name.endsWith('/'+pid)),docs.map(d=>d.name.split('/').pop()));
 console.log('2. Perangkat kedua');
 const B=await ctx();await B.goto(U);await B.waitForSelector('#gform',{timeout:20000});await B.fill('#gem',EM);await B.fill('#gpw','rahasia123');await B.click('#gsub');await B.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked'),null,{timeout:20000});await sleep(4000);
 await B.evaluate(()=>HidroCloud.syncAll&&HidroCloud.syncAll()).catch(()=>{});await sleep(3000);
 cek('perangkat kedua melihat Pekerjaan',(await B.evaluate(async()=>(await HidroProyek.list()).map(x=>x.name))).includes('DAS Uji Inti'));
 console.log('3. Hapus Pekerjaan');
 await A.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(600);await A.evaluate(()=>document.querySelector('[data-pj="del"]').click());await A.waitForSelector('#hpin');
 const d0=await A.$eval('[data-hp="ok"]',e=>e.disabled);await A.fill('#hpin','hapus');const d1=await A.$eval('[data-hp="ok"]',e=>e.disabled);await A.fill('#hpin','HAPUS');const d2=await A.$eval('[data-hp="ok"]',e=>e.disabled);
 cek('tombol hapus aktif hanya setelah mengetik HAPUS',d0&&d1&&!d2,[d0,d1,d2]);
 await Promise.all([A.waitForNavigation({timeout:20000}).catch(()=>{}),A.click('[data-hp="ok"]')]);await sleep(4000);
 cek('Pekerjaan hilang dari daftar perangkat 1',!(await A.evaluate(async()=>(await HidroProyek.list()).map(x=>x.name))).includes('DAS Uji Inti'));
 cek('Pekerjaan hilang dari cloud',!((await get(`/users/${uid}/projects`)).documents||[]).some(d=>d.name.endsWith('/'+pid)));
 await B.evaluate(()=>HidroCloud.syncAll&&HidroCloud.syncAll()).catch(()=>{});await sleep(4000);
 cek('Pekerjaan hilang di perangkat kedua setelah sinkron',!(await B.evaluate(async()=>(await HidroProyek.list()).map(x=>x.name))).includes('DAS Uji Inti'));
 console.log('4. Bahasa');
 for(const l of['en','zh','ja','id']){await A.evaluate(l=>localStorage.setItem('hidro-bahasa',l),l);await A.reload();await A.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:60000}).catch(()=>{});await sleep(2500);cek('bahasa '+l+': halaman terbuka tanpa galat',!A.err.length,A.err)}
 cek('tanpa galat JS di perangkat kedua',!B.err.length,B.err);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
