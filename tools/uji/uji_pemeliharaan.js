// Uji pita pemeliharaan di aplikasi nyata (Playwright + Firebase Emulator): sakelar Panel admin, pita muncul dan hilang di
// perangkat lain tanpa muat ulang, letak di HP 360 px dan laptop, terang/gelap, 4 bahasa, sebelum masuk, kalimat cloud
// (semua masuk, belum masuk, belum diketahui), luring, dan aturan server lama.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s ; tangkapan di UJI_TMP/pt/pemeliharaan_*.png
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',P0='http://127.0.0.1:8080',DB='/v1/projects/demo-hidro/databases/(default)/documents',PT=require('./folder').TMP+'/pt/';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},RULES=fs.readFileSync(__dirname+'/../../firestore.rules','utf8');
const LAMA=RULES.replace(/\s*match \/status\/\{d\} \{[\s\S]*?\n    \}/,'');
const pasangRules=async content=>{const r=await fetch(P0+'/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}})});if(!r.ok)throw new Error(await r.text())};
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const setel=v=>fetch(P0+DB+'/status/aplikasi',{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{pemeliharaan:{booleanValue:v},at:{timestampValue:new Date().toISOString()}}})});
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},LP={viewport:{width:1366,height:768}};
(async()=>{fs.mkdirSync(PT,{recursive:true});await pasangRules(RULES);
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch(P0+'/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const sv=v=>({stringValue:v});
 const akun=async(email,nama)=>{const r=await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'rahasia123',returnSecureToken:true})})).json();
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-hidro/accounts:update',{method:'POST',headers:OWN,body:JSON.stringify({localId:r.localId,emailVerified:true})});
  await fetch(P0+DB+'/users/'+r.localId,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{nama:sv(nama),email:sv(email),wa:sv('+6281234567890'),jurusan:sv('Teknik Sipil'),univ:sv('Contoh'),angkatan:sv('2021'),dibuat:{timestampValue:new Date().toISOString()}}})});return r.localId};
 const uA=await akun('admin@uji.id','Admin'),uB=await akun('budi@uji.id','Budi');
 await fetch(P0+DB+'/admin/'+uA,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{peran:sv('super')}})});await tulisIzin(uB,90,Date.now());
 const br=await chromium.launch();
 const buka=async({opsi=HP,bahasa='id',tema='light',muka=false}={})=>{const c=await br.newContext(Object.assign({colorScheme:tema},opsi));await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(([b,m])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-bio-tolak','1');localStorage.setItem('hidro-kunci','0');if(m)localStorage.setItem('hidro-muka-uji','1')},[bahasa,muka]);
  const pg=await c.newPage();pg.on('pageerror',e=>{gagal++;console.log('  ✗ galat halaman',e.message)});await pg.goto(U);await pg.waitForSelector('#gform',{state:'attached',timeout:30000});return pg};
 const masuk=async(pg,email)=>{await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.click('#gsub');await siap(pg);return pg};
 const siap=async pg=>{await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&window.HidroPemeliharaan&&window.HidroProyek&&!document.documentElement.classList.contains('locked')&&!document.documentElement.classList.contains('restoring')&&!document.documentElement.classList.contains('booting'),null,{timeout:40000});await sleep(1200)};
 const pita=(pg,l)=>pg.evaluate(l=>{const r=l==='muka'?(document.getElementById('muka')||{}).shadowRoot:document,e=r&&r.querySelector('.ppita[data-letak="'+l+'"]');if(!e||!e.offsetWidth)return null;const b=e.getBoundingClientRect();return {t:[...e.children].map(x=>{const c=x.cloneNode(true);c.querySelectorAll('[aria-hidden]').forEach(y=>y.remove());return c.textContent.trim()}).join(' '),svg:e.querySelectorAll('svg').length,x:b.x,k:b.right,y:b.y,h:b.height,role:e.getAttribute('role')}},l);
 const tunggu=async(pg,l,uji,ms=15000)=>{const t=Date.now();let v;do{v=await pita(pg,l);if(uji(v))return v;await sleep(200)}while(Date.now()-t<ms);return v};
 const lebih=pg=>pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=(pg,n)=>pg.screenshot({path:PT+'pemeliharaan_'+n+'.png'});
 const AMAN='Sedang pemeliharaan. Semua pekerjaan aman dalam cloud.',UMUM='Sedang pemeliharaan. Pekerjaan yang sudah tersinkron aman dalam cloud.';

 console.log('1. Sakelar di Panel admin');
 const [A,B,X]=await Promise.all([buka({opsi:LP}).then(p=>masuk(p,'admin@uji.id')),buka().then(p=>masuk(p,'budi@uji.id')),buka({muka:true})]);
 cek('awalnya tanpa pita',!(await pita(B,'beranda'))&&!(await pita(A,'beranda')));
 cek('pengguna biasa tidak punya Panel admin',await B.evaluate(()=>!HidroAdmin.aktif()));
 await A.waitForFunction(()=>HidroAdmin.aktif());await A.evaluate(()=>HidroAdmin.buka());await A.waitForSelector('#adpm .adpm:not([disabled])');
 cek('sakelar mati',await A.$eval('.adpm',b=>b.getAttribute('aria-checked')==='false'&&b.getAttribute('role')==='switch'&&b.offsetHeight>=44));
 await A.click('.adpm');await A.waitForSelector('#apdlg[open]');await A.click('#apdlg [data-apd="batal"]');await sleep(400);cek('Batal: tetap mati',!(await pita(B,'beranda')));
 await A.click('.adpm');await A.waitForSelector('#apdlg[open]');await A.click('#apdlg [data-apd="ok"]');
 await A.waitForSelector('.adpm[aria-checked="true"]',{timeout:15000});cek('sakelar menyala dengan waktunya',/Menyala di APK dan website sejak \d/.test(await A.$eval('.adpm',b=>b.innerText)),await A.$eval('.adpm',b=>b.innerText));await sleep(500);await shot(A,'admin_laptop');
 let v=await tunggu(B,'beranda',v=>v&&v.t===AMAN);cek('muncul di HP pengguna lain tanpa muat ulang, kalimat aman',v&&v.t===AMAN&&v.svg===2&&v.role==='status',v);
 cek('pita di dalam layar 360 px',v&&v.x>=0&&v.k<=360&&await lebih(B)<=0,v);await shot(B,'beranda_hp');
 v=await tunggu(X,'muka',v=>!!v);cek('halaman muka: kalimat umum',v&&v.t===UMUM&&v.k<=360,v);await sleep(1500);await shot(X,'muka_hp');
 cek('tidak menutup tombol: pita beranda tidak menimpa kepala',await B.evaluate(()=>{const p=document.querySelector('.ppita').getBoundingClientRect();return [...document.querySelectorAll('.hhead button,.hchip')].every(b=>{const r=b.getBoundingClientRect();return r.bottom<=p.top||r.top>=p.bottom})}));

 console.log('2. Beranda digambar ulang, halaman analisa, dan kalimat cloud');
 await B.evaluate(()=>document.dispatchEvent(new Event('hidro-proyek-daftar')));await sleep(700);cek('tetap satu pita sesudah beranda digambar ulang',await B.evaluate(()=>document.querySelectorAll('.ppita[data-letak="beranda"]').length)===1);
 await Promise.all([B.waitForNavigation(),B.evaluate(()=>HidroProyek.create({name:'DAS Uji',meta:{crs:'EPSG:32751'}}))]);await siap(B);
 v=await tunggu(B,'analisa',v=>v&&v.t===AMAN,30000);cek('halaman analisa: aman sesudah pekerjaan terkirim',v&&v.t===AMAN,v);await shot(B,'analisa_hp');
 await B.context().setOffline(true);await B.evaluate(async()=>{await HidroProyek.save()});
 v=await tunggu(B,'analisa',v=>v&&/^Sedang pemeliharaan\. 1 pekerjaan belum masuk cloud/.test(v.t),20000);cek('luring dengan ubahan: 1 pekerjaan belum masuk cloud',v&&/ 1 pekerjaan belum masuk cloud, tersimpan di perangkat ini\.$/.test(v.t),v);await shot(B,'belum_hp');
 await B.context().setOffline(false);v=await tunggu(B,'analisa',v=>v&&v.t===AMAN,45000);cek('daring lagi: kembali aman',v&&v.t===AMAN,v);
 // izin habis: pekerjaan baru ditolak server dan hanya ada di HP
 await fetch(P0+DB+'/izin/'+uB,{method:'DELETE',headers:OWN});await B.evaluate(async()=>{const p={id:'tanpaizin1',owner:HidroCloud.user().uid,name:'Tanpa izin',created:'2026',updated:new Date().toISOString(),fields:{},files:{},order:[],tab:0};await HidroProyek.put(p);HidroCloud.antre(p.id)});
 v=await tunggu(B,'analisa',v=>v&&/ 1 pekerjaan belum/.test(v.t),30000);cek('ditolak karena izin habis: disebut belum masuk cloud',v&&/ 1 pekerjaan belum/.test(v.t),v);
 await B.evaluate(async()=>{await HidroProyek.del('tanpaizin1');document.dispatchEvent(new Event('hidro-proyek-daftar'))});v=await tunggu(B,'analisa',v=>v&&v.t===AMAN,20000);cek('sesudah dihapus: aman',v&&v.t===AMAN,v);
 // berkas > 25 MB memang tidak diunggah
 await B.evaluate(async()=>{const c=HidroProyek.current();await HidroProyek.filePut({k:c.id+'|besar',files:[{name:'dem.tif',type:'',last:0,blob:new Blob([new Uint8Array(26*1024*1024)])}]});const p=await HidroProyek.get(c.id);p.order=['besar'];await HidroProyek.put(p);document.dispatchEvent(new Event('hidro-proyek-daftar'))});
 v=await tunggu(B,'analisa',v=>v&&/kecuali 1 berkas DEM atau berkas besar/.test(v.t),15000);cek('berkas besar disebut',v&&/kecuali 1 berkas DEM atau berkas besar/.test(v.t),v);

 console.log('3. Laptop, tema gelap, bahasa, layar masuk');
 await A.evaluate(()=>{HidroUI.closeSheet();document.querySelector('[data-ho="__contoh"]').click()});await sleep(2000);
 v=await tunggu(A,'analisa',v=>!!v);cek('laptop: pita di kanan daftar langkah, satu baris',v&&v.h<45&&await A.evaluate(()=>{const p=document.querySelector('.ppita[data-letak="analisa"]').getBoundingClientRect(),n=document.querySelector('#nv').getBoundingClientRect();return n.right<=p.left&&n.top<p.bottom+80}),v);await shot(A,'analisa_laptop');
 const kontras=pg=>pg.evaluate(()=>{const L=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},K=(a,b)=>{a=L(a);b=L(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  const p=[...document.querySelectorAll('.ppita')].find(e=>e.offsetWidth),bg=getComputedStyle(p).backgroundColor,c=e=>getComputedStyle(e).color;return [p,p.querySelector('b'),p.querySelector('b i')].map(e=>+K(c(e),bg).toFixed(2))});
 const BHS={id:UMUM,en:'Under maintenance. Synced projects are safe in the cloud.',zh:'正在维护。 已同步的项目安全保存在云端。',ja:'メンテナンス中です。 同期済みのプロジェクトはクラウドに安全に保存されています。'};
 const hasil=await Promise.all(Object.keys(BHS).map(async(b,i)=>{const pg=await buka({bahasa:b,tema:i%2?'dark':'light'}),w=await tunggu(pg,'masuk',w=>!!w),o={b,w,k:await kontras(pg),l:await lebih(pg)};await shot(pg,'masuk_'+b);await pg.context().close();return o}));
 for(const o of hasil){cek('layar masuk '+o.b,o.w&&o.w.t===BHS[o.b]&&o.l<=0,o.w);cek('kontras ≥ 4,5 '+o.b,o.k.every(x=>x>=4.5),o.k)}
 cek('gerak dikurangi: merah tidak berkedip',await (async()=>{const pg=await buka({opsi:Object.assign({reducedMotion:'reduce'},HP)});await tunggu(pg,'masuk',w=>!!w);const r=await pg.$eval('.ppita b i',e=>getComputedStyle(e).animationName);await pg.context().close();return r==='none'})());

 console.log('4. Mematikan, luring, dan server lama');
 await A.evaluate(()=>HidroAdmin.buka());await A.waitForSelector('.adpm[aria-checked="true"]:not([disabled])');
 await A.context().setOffline(true);await A.click('.adpm');await A.waitForFunction(()=>/Belum tersimpan/.test((document.getElementById('hptoast')||{}).textContent||''),null,{timeout:30000}).catch(()=>{});
 cek('admin luring: gagal dengan pesan, pita tetap menyala',/Belum tersimpan/.test(await A.$eval('#hptoast',e=>e.textContent))&&!!(await pita(B,'analisa')));
 await A.context().setOffline(false);await sleep(4000);cek('tidak ada perubahan yang menyusul sendiri',!!(await pita(B,'analisa')));
 await A.waitForSelector('.adpm[aria-checked="true"]:not([disabled])',{timeout:20000});await A.click('.adpm');
 v=await tunggu(B,'analisa',v=>!v,30000);cek('dimatikan: hilang di HP pengguna lain',!v,v);v=await tunggu(X,'muka',v=>!v);cek('dan di halaman muka',!v,v);
 await pasangRules(LAMA);await setel(true);const D=await buka();await sleep(3000);cek('aturan lama: tanpa pita dan tanpa galat',!(await pita(D,'masuk')));
 await masuk(D,'admin@uji.id');await D.waitForFunction(()=>HidroAdmin.aktif());await D.evaluate(()=>HidroAdmin.buka());await sleep(1500);cek('aturan lama: sakelar terkunci dengan petunjuk',/Tempel aturan Firestore terbaru/.test(await D.$eval('.adpm',b=>b.disabled?b.innerText:'')),await D.$eval('.adpm',b=>b.innerText));
 await pasangRules(RULES);await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
