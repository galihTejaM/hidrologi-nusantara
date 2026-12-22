// Uji blokir akun oleh superadmin: blokir/{uid} dibuat dari Panel admin dengan alasan,
// akun terblokir ditolak di semua koleksi dan melihat layar "Akun Anda diblokir", lalu buka blokir.
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'};
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]')};
const coba=(pg,fn,arg)=>pg.evaluate(async([src,arg])=>{const F=await import('./lib/firebase/firebase-firestore.js');try{await (eval(src))(F,HidroCloud.db(),arg);return 'lolos'}catch(e){return e.code||e.message}},[fn.toString(),arg]);
(async()=>{await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:require('fs').readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const br=await chromium.launch();
 const buka=async(nama,email)=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.click('[data-g="up"]');await pg.fill('#gnm',nama);await pg.fill('#gwa','081234567890');await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,email);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(1500);pg.uid=await pg.evaluate(()=>HidroCloud.user().uid);return pg};
 const A=await buka('Galih Admin','admin@uji.id'),B=await buka('Budi Nakal','budi@uji.id');
 await fetch(`${FS}/admin/${A.uid}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{peran:{stringValue:'super'}}})});
 const pid=B.uid+'_pjblok',now={timestampValue:new Date().toISOString()},sv=v=>({stringValue:v});
 await fetch(`${FS}/publik/${pid}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{uid:sv(B.uid),judul:sv('DAS Uji'),dibuat:now,diubah:now}})});

 console.log('1. Admin memblokir dari Panel admin');
 await A.evaluate(async()=>{await HidroAdmin.cek(true);await HidroAdmin.buka()});await A.waitForSelector(`[data-adm="blok"][data-u="${B.uid}"]`,{timeout:10000});
 cek('tidak ada tombol Blokir untuk akun sendiri',!(await A.$(`[data-adm="blok"][data-u="${A.uid}"]`)));
 await A.click(`[data-adm="blok"][data-u="${B.uid}"]`);await A.waitForSelector('#adal');
 cek('tombol Blokir akun mati sebelum alasan diisi',await A.$eval('[data-adm="blokok"]',b=>b.disabled));
 await A.fill('#adal','Spam komentar berulang');cek('tombol aktif setelah alasan diisi',!(await A.$eval('[data-adm="blokok"]',b=>b.disabled)));
 await A.screenshot({path:(require('./folder').TMP+'/pt/blokir_1_alasan.png')});
 await A.click('[data-adm="blokok"]');await A.waitForSelector(`[data-adm="unblok"][data-u="${B.uid}"]`,{timeout:10000});
 const lbl=await A.evaluate(()=>document.getElementById('admv').innerText);
 cek('panel: label Diblokir + alasan tampil',/Diblokir/.test(lbl)&&/Spam komentar berulang/.test(lbl),lbl.slice(0,300));
 const bd=await (await fetch(`${FS}/blokir/${B.uid}`,{headers:OWN})).json();
 cek('blokir/{uid} tersimpan (alasan, oleh admin, email)',bd.fields&&bd.fields.alasan.stringValue==='Spam komentar berulang'&&bd.fields.oleh.stringValue===A.uid&&bd.fields.email.stringValue==='budi@uji.id',bd.fields);
 await A.screenshot({path:(require('./folder').TMP+'/pt/blokir_2_panel.png')});

 console.log('2. Aturan');
 cek('akun terblokir tidak bisa membaca data akunnya',await coba(B,(F,db,u)=>F.getDoc(F.doc(db,'users',u)),B.uid)==='permission-denied');
 cek('akun terblokir tidak bisa membaca publikasi',await coba(B,(F,db)=>F.getDocs(F.collection(db,'publik')))==='permission-denied');
 cek('akun terblokir tidak bisa berkomentar',await coba(B,(F,db,p)=>F.addDoc(F.collection(db,'publik',p,'komentar'),{uid:HidroCloud.user().uid,nama:'x',teks:'hai',at:F.serverTimestamp()}),pid)==='permission-denied');
 cek('akun terblokir boleh membaca alasan blokirnya',await coba(B,(F,db,u)=>F.getDoc(F.doc(db,'blokir',u)),B.uid)==='lolos');
 cek('akun terblokir tidak bisa menghapus blokirnya',await coba(B,(F,db,u)=>F.deleteDoc(F.doc(db,'blokir',u)),B.uid)==='permission-denied');
 cek('pengguna biasa tidak bisa memblokir orang lain',await coba(B,(F,db,u)=>F.setDoc(F.doc(db,'blokir',u),{alasan:'balas dendam',oleh:HidroCloud.user().uid,at:F.serverTimestamp(),nama:'',email:''}),A.uid)==='permission-denied');
 cek('admin tidak bisa memblokir dirinya sendiri',await coba(A,(F,db,u)=>F.setDoc(F.doc(db,'blokir',u),{alasan:'coba saja',oleh:u,at:F.serverTimestamp(),nama:'',email:''}),A.uid)==='permission-denied');
 cek('akun lain (admin) tetap bisa membaca publikasi',await coba(A,(F,db)=>F.getDocs(F.collection(db,'publik')))==='lolos');

 console.log('3. Layar akun terblokir');
 await B.reload();await B.waitForSelector('[data-g="buka"],#gblok',{timeout:20000});if(await B.$('[data-g="buka"]'))await B.click('[data-g="buka"]');
 await B.waitForSelector('#gblok',{timeout:15000});const tx=await B.$eval('#gblok',e=>e.innerText);
 cek('layar "Akun Anda diblokir" + alasan + email',/Akun Anda diblokir/.test(tx)&&/Spam komentar berulang/.test(tx)&&/budi@uji\.id/.test(tx),tx);
 cek('aplikasi tetap terkunci (beranda tidak bisa dibuka)',await B.evaluate(()=>document.documentElement.classList.contains('locked')));
 await sleep(3500);await B.screenshot({path:(require('./folder').TMP+'/pt/blokir_3_layar.png')});
 await B.click('#gblok [data-g="other"]');await B.waitForSelector('#gform',{timeout:15000});cek('tombol Keluar akun kembali ke layar masuk',true);

 console.log('4. Buka blokir');
 await A.click(`[data-adm="unblok"][data-u="${B.uid}"]`);await A.waitForSelector('[data-adm="unblokok"]');await A.click('[data-adm="unblokok"]');
 await A.waitForSelector(`[data-adm="blok"][data-u="${B.uid}"]`,{timeout:10000});
 const bd2=await fetch(`${FS}/blokir/${B.uid}`,{headers:OWN});cek('blokir/{uid} terhapus',bd2.status===404,bd2.status);
 await B.fill('#gem','budi@uji.id');await B.fill('#gpw','rahasia123');await B.click('#gsub');
 await B.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});
 cek('setelah dibuka, akun bisa masuk lagi',!(await B.$('#gblok')));
 cek('setelah dibuka, publikasi bisa dibaca lagi',await coba(B,(F,db)=>F.getDocs(F.collection(db,'publik')))==='lolos');
 cek('tanpa galat JS',!A.err.length&&!B.err.length,[A.err,B.err]);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
