// Uji: isian pekerjaan yang sama di dua perangkat (HP dan laptop) tetap sama.
// - perubahan di perangkat A langsung tampil di perangkat B yang sedang membuka pekerjaan itu (tanpa muat ulang);
// - perangkat yang lama di latar (tidak memantau) tidak menimpa isian perangkat lain: digabung per isian;
// - peringatan bila pekerjaan terakhir disimpan dengan versi aplikasi yang lebih baru.
// Siapkan: firebase emulators:start --only auth,firestore --project demo-hidro  dan  python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const U='http://127.0.0.1:8790/index.html',EM='uji'+Date.now()+'@contoh.id',PW='rahasia123';
const CFG=`window.HIDRO_FIREBASE={apiKey:"demo",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_APPCHECK=null;`;
async function perangkat(br,lebar,build){const c=await br.newContext({viewport:{width:lebar,height:lebar<600?844:900}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
 await c.route('**/version.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({build,version:'0.2.'+build})}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|net::/.test(m.text()))pg.err.push(m.text())});
 pg.on('dialog',d=>d.accept());return pg}
async function masuk(pg){await pg.goto(U);await pg.waitForSelector('#gem',{timeout:60000});await pg.fill('#gem',EM);await pg.fill('#gpw',PW);await pg.click('#gsub');
 await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked'),null,{timeout:60000});await sleep(2500)}
const siap=async pg=>{await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:180000});await sleep(3000)};
const nilai=(pg,id)=>pg.evaluate(id=>{const e=document.getElementById(id);return e?(e.type==='checkbox'?e.checked:e.value):null},id);
const ubah=(pg,id,v)=>pg.evaluate(([id,v])=>{const e=document.getElementById(id);e.focus();e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()},[id,v]);
const awan=(pg)=>pg.evaluate(async()=>{const {getFirestore,doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');const p=HidroProyek.current();const d=await getDoc(doc(HidroCloud.db(),`users/${HidroCloud.user().uid}/projects/${p.id}`));return d.exists()?{f:JSON.parse(d.data().fields),ver:d.data().ver}:null});
const sembunyi=(pg,h)=>pg.evaluate(h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>h?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))},h);
async function tunggu(fn,ms=20000){const t0=Date.now();while(Date.now()-t0<ms){if(await fn())return true;await sleep(500)}return false}

(async()=>{
 // akun uji di emulator Auth
 const A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',H={'content-type':'application/json'};
 const su=await (await fetch(A+'accounts:signUp?key=demo',{method:'POST',headers:H,body:JSON.stringify({email:EM,password:PW,returnSecureToken:true})})).json();
 await fetch(A+'projects/demo-hidro/accounts:update',{method:'POST',headers:{...H,authorization:'Bearer owner'},body:JSON.stringify({localId:su.localId,emailVerified:true})});
 await require('./beri_izin').beriIzin(EM);
 const br=await chromium.launch();
 const hp=await perangkat(br,390,10),lap=await perangkat(br,1440,5);
 console.log('1. HP membuat pekerjaan dan mengubah CN');
 await masuk(hp);await hp.evaluate(()=>HidroProyek.create({name:'Uji dua perangkat',meta:{data:'contoh'}}));await sleep(1500);await siap(hp);
 await ubah(hp,'iCN','81');
 cek('isian HP terkirim ke cloud',await tunggu(async()=>{const a=await awan(hp);return a&&String(a.f['#iCN'])==='81'}));
 console.log('2. Laptop masuk dan membuka pekerjaan yang sama');
 await masuk(lap);const id=await hp.evaluate(()=>HidroProyek.current().id);
 await lap.evaluate(id=>HidroProyek.open(id),id);await sleep(1500);await siap(lap);
 cek('laptop menampilkan CN 81',await nilai(lap,'iCN')==='81',await nilai(lap,'iCN'));
 console.log('3. HP mengubah CN saat laptop masih membuka pekerjaan');
 await ubah(hp,'iCN','77');
 const muncul=await tunggu(async()=>await nilai(lap,'iCN')==='77');
 cek('laptop ikut menampilkan CN 77 tanpa muat ulang',muncul,await nilai(lap,'iCN'));
 cek('laptop menampilkan kabar "diperbarui dari perangkat lain"',await lap.evaluate(()=>{const t=document.getElementById('hptoast');return !!t&&/perangkat lain/.test(t.textContent)}));
 cek('hitungan laptop memakai CN 77',await lap.evaluate(()=>+LAST.CN===77),await lap.evaluate(()=>LAST.CN));
 cek('peringatan versi lebih baru tampil di laptop (build 5 < 10)',await tunggu(async()=>lap.evaluate(()=>/versi 0\.2\.10/.test((document.getElementById('hptoast')||{}).textContent||'')+/versi 0\.2\.10/.test((document.getElementById('pjst')||{}).textContent||'')),12000));

 console.log('4. Laptop di latar (tidak memantau), HP ubah CN; laptop lalu ubah isian lain tanpa tahu');
 await sembunyi(lap,true);await sleep(800);
 const pilih=await lap.evaluate(()=>{for(const s of document.querySelectorAll('main select[id]')){if(s.disabled||s.options.length<2||s.id==='iCN')continue;const o=[...s.options].find(o=>!o.disabled&&o.value!==s.value);if(o)return [s.id,o.value]}return null});
 await ubah(hp,'iCN','72');
 cek('cloud CN 72 dari HP',await tunggu(async()=>{const a=await awan(hp);return a&&String(a.f['#iCN'])==='72'}));
 cek('laptop (di latar) masih CN 77',await nilai(lap,'iCN')==='77');
 // laptop mengubah isian lain (tanpa sempat menerima perubahan HP) lalu menyimpan
 await lap.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},pilih);
 await lap.evaluate(()=>HidroProyek.save());await lap.evaluate(()=>HidroCloud.flush());await sleep(1500);
 const a4=await awan(hp);
 cek('cloud tetap CN 72 (tidak ditimpa CN 77 laptop)',String(a4.f['#iCN'])==='72',a4.f['#iCN']);
 cek('cloud berisi pilihan baru dari laptop ('+pilih[0]+')',String(a4.f['#'+pilih[0]])===pilih[1],a4.f['#'+pilih[0]]);
 cek('laptop kini menampilkan CN 72',await tunggu(async()=>await nilai(lap,'iCN')==='72',8000),await nilai(lap,'iCN'));
 cek('HP menerima pilihan dari laptop',await tunggu(async()=>await nilai(hp,pilih[0])===pilih[1]),await nilai(hp,pilih[0]));
 cek('HP tetap CN 72',await nilai(hp,'iCN')==='72');
 console.log('5. Laptop kembali tampil, lalu kedua perangkat dibuka ulang');
 await sembunyi(lap,false);await sleep(3000);
 await hp.reload();await siap(hp);await lap.reload();await siap(lap);
 cek('setelah buka ulang HP & laptop sama (CN, pilihan)',await nilai(hp,'iCN')==='72'&&await nilai(lap,'iCN')==='72'&&await nilai(hp,pilih[0])===pilih[1]&&await nilai(lap,pilih[0])===pilih[1],[await nilai(hp,'iCN'),await nilai(lap,'iCN'),await nilai(hp,pilih[0]),await nilai(lap,pilih[0])]);
 const fh=await hp.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields),fl=await lap.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields);
 const beda=Object.keys(fh).filter(k=>String(fh[k])!==String(fl[k]));
 cek('seluruh isian tersimpan HP = laptop ('+Object.keys(fh).length+' isian)',beda.length===0,beda.slice(0,10).map(k=>[k,fh[k],fl[k]]));
 console.log('6. Isian yang sama diubah di dua perangkat: diberi tahu, tidak diam-diam');
 await sembunyi(lap,true);await sleep(800);
 await ubah(hp,'iCN','70');cek('cloud CN 70 dari HP',await tunggu(async()=>{const a=await awan(hp);return a&&String(a.f['#iCN'])==='70'}));
 await lap.evaluate(()=>{const t=document.getElementById('hptoast');if(t)t.textContent=''});
 await lap.evaluate(()=>{const e=document.getElementById('iCN');e.value='74';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
 await lap.evaluate(()=>HidroProyek.save());await lap.evaluate(()=>HidroCloud.flush());await sleep(1500);
 const t6=await lap.evaluate(()=>(document.getElementById('hptoast')||{}).textContent||'');
 cek('laptop diberi tahu bahwa CN juga diubah di perangkat lain',/juga diubah di perangkat lain/.test(t6)&&/CN/.test(t6),t6);
 cek('nilai di perangkat yang mengirim terakhir tetap dipakai (CN 74, seperti sebelumnya)',await tunggu(async()=>{const a=await awan(hp);return a&&String(a.f['#iCN'])==='74'}),(await awan(hp)||{f:{}}).f['#iCN']);
 await sembunyi(lap,false);await sleep(1500);
 cek('tanpa galat JavaScript',!hp.err.length&&!lap.err.length,hp.err.concat(lap.err).slice(0,5));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
