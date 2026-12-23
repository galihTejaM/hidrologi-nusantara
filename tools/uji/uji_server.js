// Uji respons server (Firebase Emulator): waktu daftar/masuk, waktu simpan sampai tiba di Firestore,
// perilaku luring (antre lalu terkirim saat online), edit luring lalu aplikasi ditutup, dan perangkat kedua.
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790 ;  node tools/uji/uji_server.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,i===undefined?'':i)};
const fsGet=async p=>{const r=await fetch(FS+'/'+p,{headers:{Authorization:'Bearer owner'}});return r.ok?r.json():null};
const cnCloud=async(uid,id)=>{const d=await fsGet(`users/${uid}/projects/${id}`);if(!d)return null;try{return JSON.parse(d.fields.fields.stringValue)['#iCN']}catch(_){return '?'}};
async function tunggu(f,maks){const t0=Date.now();while(Date.now()-t0<maks){if(await f())return Date.now()-t0;await sleep(100)}return null}
(async()=>{await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch(FS,{method:'DELETE'}).catch(()=>{});
 await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const br=await chromium.launch();
 const konteks=async()=>{const c=await br.newContext({viewport:{width:390,height:844},isMobile:true});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-kenal-baru','9999')});return c};
 const isi=(pg,id,v)=>pg.evaluate(([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);
 console.log('1. Daftar dan masuk');
 let c=await konteks(),pg=await c.newPage();await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
 await pg.click('[data-g="up"]');await pg.fill('#gnm','Uji Server');await pg.fill('#gwa','081234567890');await pg.fill('#gem','server@uji.id');await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');
 let t0=Date.now();await pg.click('#gsub');await verif(pg,'server@uji.id');await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});const tDaftar=Date.now()-t0;
 cek('daftar akun sampai beranda (ms)',tDaftar<5000,tDaftar);
 const uid=await pg.evaluate(()=>HidroCloud.user().uid);
 console.log('2. Simpan otomatis ke cloud');
 await Promise.all([pg.waitForNavigation(),pg.evaluate(()=>HidroProyek.create({name:'DAS Uji Server'}))]);await pg.waitForFunction(()=>!document.getElementById('boot')&&!/\b(booting|restoring)\b/.test(document.documentElement.className)&&!!LAST,null,{timeout:60000});await sleep(1500);
 const pid=await pg.evaluate(()=>HidroProyek.current().id);
 await pg.evaluate(()=>document.querySelectorAll('#nv button')[4].click());await sleep(600);
 t0=Date.now();await isi(pg,'iCN','81');const tSim=await tunggu(async()=>(await cnCloud(uid,pid))==='81',15000);
 cek('ubah CN → tiba di Firestore (ms; termasuk tunda 0,8 + 2,5 dtk agar hemat kuota)',tSim!=null&&tSim<6000,tSim);
 console.log('3. Luring');
 await c.setOffline(true);await isi(pg,'iCN','66');await sleep(5000);
 cek('luring: aplikasi tetap bisa dipakai, belum terkirim',(await cnCloud(uid,pid))==='81');
 cek('luring: status memberi tahu belum terkirim ke cloud',/internet|dicoba/i.test(await pg.$eval('#pjst',e=>e.textContent)),await pg.$eval('#pjst',e=>e.textContent));
 t0=Date.now();await c.setOffline(false);await pg.evaluate(()=>window.dispatchEvent(new Event('online')));
 const tOn=await tunggu(async()=>(await cnCloud(uid,pid))==='66',15000);cek('kembali online → antrean terkirim (ms)',tOn!=null,tOn);
 console.log('4. Edit luring lalu aplikasi ditutup');
 await c.setOffline(true);await isi(pg,'iCN','70');await sleep(1500);await pg.close();await sleep(1500);const sblm=await cnCloud(uid,pid);cek('setelah ditutup saat luring: cloud masih nilai lama',sblm==='66',sblm);await c.setOffline(false);
 pg=await c.newPage();await pg.goto(U);await sleep(2500);
 if(await pg.$('#glpw')){await pg.fill('#glpw','rahasia123');await pg.click('#glsub')}
 const tBuka=await tunggu(async()=>(await cnCloud(uid,pid))==='70',20000);cek('dibuka lagi (online) → perubahan luring ikut terunggah (ms)',tBuka!=null,tBuka);
 console.log('5. Perangkat kedua');
 const c2=await konteks(),pg2=await c2.newPage();await pg2.goto(U);await pg2.waitForSelector('#gform',{timeout:20000});await pg2.fill('#gem','server@uji.id');await pg2.fill('#gpw','rahasia123');
 t0=Date.now();await pg2.click('#gsub');const tLst=await tunggu(async()=>await pg2.evaluate(async()=>(await HidroProyek.list()).some(p=>p.name==='DAS Uji Server')),20000);
 cek('HP kedua: masuk sampai pekerjaan muncul (ms)',tLst!=null&&tLst<8000,tLst);
 const cn2=await pg2.evaluate(async id=>{const p=await HidroProyek.get(id);return p&&p.fields&&p.fields['#iCN']},pid);cek('HP kedua: isian sama (CN = 70)',cn2==='70',cn2);
 console.log('6. Konflik: dua HP mengubah pekerjaan yang sama');
 await Promise.all([pg2.waitForNavigation(),pg2.evaluate(id=>HidroProyek.open(id),pid)]);await pg2.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);
 await pg2.evaluate(()=>document.querySelectorAll('#nv button')[4].click());await sleep(500);
 await isi(pg,'iCN','71');await sleep(300);await isi(pg2,'iCN','72');await sleep(7000);
 const akhir=await cnCloud(uid,pid);console.log('    nilai akhir di cloud:',akhir,'(yang terakhir disimpan menang; tidak ada penggabungan per isian)');
 await br.close();console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
