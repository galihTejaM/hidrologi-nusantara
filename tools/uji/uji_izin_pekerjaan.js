// Uji izin + Pekerjaan baru: pengguna terkunci sampai admin memberi masa pakai dari Panel admin (1 hari … 3 bulan, Off),
// tombol Chat admin, masa habis, Off, sinkron yang ditolak server, dan aturan server lama.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents',PT=require('./folder').TMP+'/pt/';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},HARI=864e5;
const RULES=fs.readFileSync(__dirname+'/../../firestore.rules','utf8');
const pasangRules=async content=>{const r=await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}})});if(!r.ok)throw new Error(await r.text())};
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const ada=async p=>(await fetch(`${FS}/${p}`,{headers:OWN})).status===200;
const terkunci=pg=>pg.evaluate(()=>HidroIzin.terkunci());
const tunggu=(pg,v)=>pg.waitForFunction(v=>HidroIzin.terkunci()===v,v,{timeout:15000});
(async()=>{fs.mkdirSync(PT,{recursive:true});await pasangRules(RULES);
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const akun=async email=>{const r=await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'rahasia123',returnSecureToken:true})})).json();
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-hidro/accounts:update',{method:'POST',headers:OWN,body:JSON.stringify({localId:r.localId,emailVerified:true})});return r.localId};
 const sv=v=>({stringValue:v}),uA=await akun('admin@uji.id'),uB=await akun('budi@uji.id');
 await fetch(`${FS}/admin/${uA}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{peran:sv('super')}})});
 for(const [u,n,e] of [[uA,'Galih','admin@uji.id'],[uB,'Budi','budi@uji.id']])await fetch(`${FS}/users/${u}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{nama:sv(n),email:sv(e),wa:sv('+6281234567890'),jurusan:sv('Teknik Sipil'),univ:sv('Unpatti'),angkatan:sv('2021'),dibuat:{timestampValue:new Date().toISOString()}}})});
 const CFG=`window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_PENYUSUN={uid:"${uA}",nama:"Galih Admin"};`;
 const br=await chromium.launch();
 const buka=async(email,opsi={},bahasa='id')=>{const c=await br.newContext(Object.assign({viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},opsi));await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-bio-tolak','1')},bahasa);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('dialog',d=>d.accept('Salinan uji'));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.click('#gsub');await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user()&&window.HidroIzin,null,{timeout:20000});await sleep(1500);return pg};
 const lebar=pg=>pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 const A=await buka('admin@uji.id'),B=await buka('budi@uji.id');

 console.log('1. Pengguna tanpa izin');
 cek('pengguna terkunci, admin tidak',await terkunci(B)&&!(await terkunci(A)));
 await B.click('.fab[data-pj="new"]');await B.waitForSelector('#pkunci [data-izin="chat"]');await sleep(350);
 const t=await B.$eval('#pkunci',e=>e.innerText);cek('popup terkunci dengan tombol Chat admin',/Akses \+ Pekerjaan baru dikunci/.test(t)&&/Chat admin/.test(t),t);
 cek('formulir pekerjaan baru tidak terbuka',!(await B.$('#npf .npw')));await B.screenshot({path:PT+'izin_1_terkunci.png'});
 await B.click('#pkunci .pkb [data-pk="x"]');
 cek('Impor ikut terkunci',await (async()=>{await B.evaluate(()=>document.querySelector('#pjimp').closest('label').click());await B.waitForSelector('#pkunci [data-izin="chat"]');await B.click('#pkunci .pkb [data-pk="x"]');return true})());
 cek('Simpan sebagai dan buat langsung ikut terkunci',await B.evaluate(async()=>{const n=(await HidroProyek.list()).length;const r=await HidroProyek.create({name:'X',meta:{}});const p=!!document.getElementById('pkunci');document.getElementById('pkunci').remove();return r===false&&p&&(await HidroProyek.list()).length===n}));
 await B.click('.fab[data-pj="new"]');await B.waitForSelector('#pkunci [data-izin="chat"]');await B.click('[data-izin="chat"]');await B.waitForSelector('#dct');
 cek('Chat admin terbuka dengan pesan siap kirim',/Budi/.test(await B.$eval('#dct',e=>e.value))&&/budi@uji\.id/.test(await B.$eval('#dct',e=>e.value)));
 await sleep(900);await B.screenshot({path:PT+'izin_2_chat.png'});await B.click('#dcf .tsend');await sleep(1500);

 console.log('2. Admin memberi masa pakai');
 await A.evaluate(()=>HidroPesan.kotak());await A.waitForSelector('.dmr');await A.click('.dmr');await A.waitForSelector('.izbt');
 cek('permintaan masuk ke chat admin, ada tombol Masa pakai',/meminta izin/.test(await A.$eval('#dcl',e=>e.innerText)));await sleep(700);await A.screenshot({path:PT+'izin_3_chat_admin.png'});
 await A.evaluate(()=>HidroAdmin.buka());await A.waitForSelector(`[data-adm="izin"][data-u="${uB}"]`,{timeout:10000});await sleep(700);
 cek('daftar pengguna: Budi Terkunci',/Pekerjaan baru: Terkunci/.test(await A.$eval('#admv',e=>e.innerText)));cek('tanpa tombol untuk akun sendiri',!(await A.$(`[data-adm="izin"][data-u="${uA}"]`)));
 cek('panel tidak melebar di 360 px',await lebar(A)<=0);await A.screenshot({path:PT+'izin_4_panel.png'});
 await A.click(`[data-adm="izin"][data-u="${uB}"]`);await A.waitForSelector('.izpl');
 cek('pilihan lengkap',(await A.$$eval('.izpl button',b=>b.map(x=>x.textContent).join('|')))==='1 hari|3 hari|1 minggu|1 bulan|3 bulan|Off');
 cek('tombol pilihan minimal 44 px',await A.$$eval('.izpl button',b=>b.every(x=>x.offsetHeight>=44&&x.scrollWidth<=x.clientWidth+1)));
 for(const h of [1,3,30,90,7]){await A.click(`.izpl [data-hari="${h}"]`);await A.waitForSelector(`.izpl [data-hari="${h}"][aria-pressed="true"]`,{timeout:10000});
  const d=await (await fetch(`${FS}/izin/${uB}`,{headers:OWN})).json();cek(`pilihan ${h} hari tersimpan dengan waktu server`,+d.fields.hari.integerValue===h&&Math.abs(Date.parse(d.fields.at.timestampValue)-Date.now())<20000,d.fields)}
 await sleep(400);await A.screenshot({path:PT+'izin_5_pilihan.png'});
 await tunggu(B,false);cek('HP pengguna terbuka sendiri tanpa muat ulang',true);

 console.log('3. Pengguna dengan izin aktif');
 await B.evaluate(()=>HidroUI.closeSheet?HidroUI.closeSheet():document.querySelector('[data-ui="close"]').click());await sleep(500);
 await B.click('.fab[data-pj="new"]');await B.waitForSelector('#npf .npw');await sleep(700);cek('formulir terbuka dan menampilkan masa pakai',/Aktif sampai .+ \(7 hari lagi\)/.test(await B.$eval('.iznp',e=>e.textContent)),await B.$eval('.nph',e=>e.textContent));await B.screenshot({path:PT+'izin_6_form.png'});
 await B.fill('#np-nama','DAS Izin');await B.click('#np-ok');await B.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&HidroProyek.current().name==='DAS Izin'&&window.HidroCloud&&HidroCloud.user(),null,{timeout:30000});
 const id=await B.evaluate(()=>HidroProyek.current().id);let naik=false;for(let i=0;i<40&&!naik;i++){naik=await ada(`users/${uB}/projects/${id}`);if(!naik)await sleep(500)}cek('pekerjaan baru masuk cloud',naik);

 console.log('4. Masa habis dan Off');
 await tulisIzin(uB,1,Date.now()-HARI-1000);await tunggu(B,true);cek('setelah 1 hari lewat: terkunci sendiri',true);
 await B.evaluate(()=>HidroIzin.popup());const h=await B.$eval('#pkunci',e=>e.innerText);cek('popup menyebut tanggal habis',/Masa pakai Anda habis pada \d/.test(h),h);await B.evaluate(()=>document.getElementById('pkunci').remove());
 await tulisIzin(uB,1,Date.now()-HARI+4000);await tunggu(B,false);await tunggu(B,true);cek('masa habis saat aplikasi terbuka: terkunci tanpa muat ulang',true);
 cek('pekerjaan lama tetap tersimpan ke cloud saat terkunci',await B.evaluate(async([u,id])=>{const p=await HidroProyek.get(id);p.name='DAS Izin 2';p.updated=new Date().toISOString();await HidroProyek.put(p);HidroCloud.antre(id);await HidroCloud.flush();const F=await import('./lib/firebase/firebase-firestore.js');return (await F.getDoc(F.doc(HidroCloud.db(),`users/${u}/projects/${id}`))).data().name},[uB,id])==='DAS Izin 2');
 // pekerjaan yang dibuat dari aplikasi versi lama saat terkunci: ditolak server tanpa menghambat pekerjaan lain
 const tahan=await B.evaluate(async([id,u])=>{const t=new Date().toISOString();await HidroProyek.put({id:'aaaselundup',owner:u,name:'Selundup',created:t,updated:t,fields:{},files:{},order:[],tab:0,meta:{}});const p=await HidroProyek.get(id);p.name='DAS Izin 3';p.updated=t;await HidroProyek.put(p);
  HidroCloud.antre('aaaselundup');HidroCloud.antre(id);await HidroCloud.flush();const F=await import('./lib/firebase/firebase-firestore.js');return {lain:(await F.getDoc(F.doc(HidroCloud.db(),`users/${u}/projects/${id}`))).data().name,keluar:await HidroCloud.keluar(),lokal:!!(await HidroProyek.get('aaaselundup'))}},[id,uB]);
 cek('pekerjaan tanpa izin ditolak server',!(await ada(`users/${uB}/projects/aaaselundup`)));cek('pekerjaan lain tetap tersinkron',tahan.lain==='DAS Izin 3',tahan);cek('keluar akun ditahan agar pekerjaan itu tidak hilang',/belum masuk cloud/.test(tahan.keluar||'')&&tahan.lokal,tahan);
 await tulisIzin(uB,3,Date.now());let kirim=false;for(let i=0;i<30&&!kirim;i++){kirim=await ada(`users/${uB}/projects/aaaselundup`);if(!kirim)await sleep(500)}cek('begitu diberi izin, pekerjaan itu terkirim sendiri',kirim);
 await A.click('.izpl [data-hari="0"]');await A.waitForSelector('.izpl [data-hari="0"][aria-pressed="true"]');cek('Off menghapus izin',!(await ada(`izin/${uB}`)));await tunggu(B,true);cek('Off langsung mengunci pengguna',true);

 console.log('5. Luring, bahasa, laptop, dan aturan lama');
 await B.context().setOffline(true);await B.evaluate(()=>{const t=document.createElement('button');t.dataset.pj='new';document.body.appendChild(t);t.click();t.remove()});await B.waitForFunction(()=>/internet/.test((document.getElementById('pkunci')||{}).innerText||''),null,{timeout:12000});cek('luring: diminta menyambungkan internet',true);await B.context().setOffline(false);
 for(const [b,re] of [['en',/Chat admin/],['zh',/联系管理员/],['ja',/管理者にチャット/]]){const G=await buka('budi@uji.id',{},b);await tunggu(G,true);await G.evaluate(()=>HidroIzin.popup());const s=await G.$eval('#pkunci',e=>e.innerText);cek('popup diterjemahkan: '+b,re.test(s)&&!/Pekerjaan|Kirim chat|Nanti/.test(s),s);await G.context().close()}
 for(const tema of ['light','dark']){const D=await buka('admin@uji.id',{viewport:{width:1366,height:768},isMobile:false,hasTouch:false,colorScheme:tema,deviceScaleFactor:1});await tulisIzin(uB,30,Date.now());await D.evaluate(()=>HidroAdmin.buka());await D.waitForSelector('.adiz.on',{timeout:10000});await sleep(700);cek('laptop '+tema+': panel tidak melebar',await lebar(D)<=0);await D.screenshot({path:PT+`izin_7_laptop_${tema}.png`});
  const kon=await D.evaluate(()=>{const L=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};const e=document.querySelector('.adiz.on');let p=e;while(p&&/^rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(p).backgroundColor))p=p.parentElement;const a=L(getComputedStyle(e).color),b=L(getComputedStyle(p).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)});cek(`kontras status ${tema} ≥ 4,5`,kon>=4.5,kon);await D.context().close()}
 // sebelum aturan baru ditempel: izin/ belum dikenal server, jadi tidak ada pengguna yang terkunci
 await tulisIzin(uB,1,Date.now()-2*HARI);const lama=RULES.replace(/match \/izin\/\{uid\} \{[\s\S]*?\n    \}\n/,'');cek('aturan lama tiruan tanpa izin/',lama!==RULES&&!/match \/izin/.test(lama));await pasangRules(lama);
 const E=await buka('budi@uji.id');await tunggu(E,false);cek('aturan lama di server: tombol tidak terkunci',true);await pasangRules(RULES);
 cek('tanpa galat JS',!A.err.length&&!B.err.length&&!E.err.length,[A.err,B.err,E.err]);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(async e=>{console.error(e);await pasangRules(RULES).catch(()=>{});process.exit(1)});
