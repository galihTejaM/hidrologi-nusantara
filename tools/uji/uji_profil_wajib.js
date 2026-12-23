// Uji: akun baru wajib isi jurusan, universitas asal, angkatan sebelum "+ Pekerjaan baru"; popup kunci.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
const OWN={Authorization:'Bearer owner'};
let ok=0,gagal=0;const cek=(n,b,x)=>{if(b){ok++;console.log('  ✓ '+n)}else{gagal++;console.log('  ✗ '+n,x!==undefined?JSON.stringify(x):'')}};
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
(async()=>{await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:require('fs').readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
 await pg.click('[data-g="up"]');await pg.fill('#gnm','Rina');await pg.fill('#gwa','081234567890');await pg.fill('#gem','rina@uji.id');await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,'rina@uji.id');
 await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(2500);
 console.log('1. Akun baru belum lengkap');
 cek('akun baru: profil wajib, belum lengkap',await pg.evaluate(()=>HidroCloud.profilWajib()&&!HidroCloud.profilLengkap()));
 cek('akun lama (dibuat sebelum aturan) tidak wajib',await pg.evaluate(()=>!HidroCloud.profilWajib({metadata:{creationTime:'Mon, 01 Dec 2026 00:00:00 GMT'}})));
 await pg.click('.fab[data-pj="new"]');await pg.waitForSelector('#pkunci.on');await sleep(400);
 const t=await pg.$eval('#pkunci',e=>e.innerText);
 cek('popup: "Akses + Pekerjaan baru dikunci, silakan isi profil dahulu"',/Akses \+ Pekerjaan baru dikunci/.test(t)&&/isi profil dahulu/.test(t),t);
 cek('form pekerjaan baru TIDAK terbuka',!(await pg.$('#npf .npw')));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/profil_1_kunci.png')});
 await pg.click('#pkunci [data-pk="isi"]');await pg.waitForSelector('#pfjr',{timeout:5000});await sleep(900);
 cek('tombol Isi profil membuka profil dengan isian jurusan, universitas, angkatan (bertanda wajib)',!!(await pg.$('#pfun'))&&!!(await pg.$('#pfag'))&&(await pg.$$('.pfwj')).length===3);
 await pg.$eval('.pfak',e=>e.scrollIntoView({block:'center'}));await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/profil_2_isian.png')});
 await pg.click('[data-ui="pfsave"]');await sleep(300);cek('simpan tanpa jurusan ditolak',/Jurusan wajib/.test(await pg.$eval('#pfmsg',e=>e.textContent)));
 await pg.fill('#pfjr','Teknik Sipil');await pg.fill('#pfun','Universitas Pattimura');await pg.fill('#pfag','20');await pg.click('[data-ui="pfsave"]');await sleep(300);
 cek('angkatan bukan tahun ditolak',/Angkatan kuliah diisi tahun/.test(await pg.$eval('#pfmsg',e=>e.textContent)));
 await pg.fill('#pfag','2021');await pg.fill('#pfnl','Rina Kartika Sari');await pg.click('[data-ui="pfsave"]');await pg.waitForFunction(()=>/tersimpan/.test(document.getElementById('pfmsg').textContent),null,{timeout:8000});await sleep(1200);
 console.log('2. Setelah profil lengkap');
 cek('profil lengkap',await pg.evaluate(()=>HidroCloud.profilLengkap()));
 const uid=await pg.evaluate(()=>HidroCloud.user().uid);const d=await (await fetch(`${FS}/users/${uid}`,{headers:OWN})).json();
 cek('users/{uid} menyimpan jurusan, univ, angkatan',d.fields&&d.fields.jurusan.stringValue==='Teknik Sipil'&&d.fields.univ.stringValue==='Universitas Pattimura'&&d.fields.angkatan.stringValue==='2021',d.fields);
 cek('users/{uid}.namaLengkap tersimpan',d.fields.namaLengkap&&d.fields.namaLengkap.stringValue==='Rina Kartika Sari');
 cek('isian Pembuat pekerjaan baru terisi nama lengkap',await (async()=>{await pg.click('.fab[data-pj="new"]');await sleep(900);return pg.$eval('#np-pemb',e=>e.value)})()==='Rina Kartika Sari');
 await pg.fill('#np-nama','DAS Uji Nama').catch(()=>{});const sb=await pg.$('#np-ok');if(sb){await sb.click();await sleep(2500)}
 await pg.evaluate(()=>{document.documentElement.classList.add('home');const b=document.querySelector('[data-ui="home"]');if(b)b.click()});await sleep(1500);
 const kt=await pg.evaluate(()=>[...document.querySelectorAll('.hcard:not(.hdemo) .hct>small')].map(e=>e.textContent).join('|'));
 cek('kartu pekerjaan menampilkan nama lengkap',!sb||/Rina Kartika Sari/.test(kt),kt);
 await pg.reload();await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user(),null,{timeout:20000});await sleep(2500);

 cek('+ Pekerjaan baru terbuka tanpa popup kunci',!(await pg.$('#pkunci'))&&!!(await (async()=>{await pg.click('.fab[data-pj="new"]');await sleep(900);return pg.$('#npf .npw')})()));
 await pg.reload();await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user(),null,{timeout:20000});await sleep(2500);
 cek('setelah muat ulang tetap lengkap (dari cache/cloud)',await pg.evaluate(()=>HidroCloud.profilLengkap()));
 cek('tanpa galat JavaScript',!err.length,err);
 console.log(`\nLulus ${ok}, gagal ${gagal}`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
