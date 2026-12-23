// Uji keamanan login di aplikasi nyata (Playwright + Firebase Emulator):
// validasi isian, pesan salah sandi, ingat saya, kunci ulang >10 dtk, kunci di atas dialog,
// pemilih berkas lalu ditinggal lama, buka kunci saat luring, keluar menghapus data lokal, XSS publikasi.
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const br=await chromium.launch();
 const konteks=async()=>{const c=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{if(!localStorage.getItem('hidro-bahasa'))localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});return c};
 const st=pg=>pg.evaluate(()=>({locked:document.documentElement.classList.contains('locked'),kunci:!!document.getElementById('glkf'),form:!!document.getElementById('gform')}));
 const pergi=(pg,ms)=>pg.evaluate(ms=>{let h=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'));const n=Date.now;Date.now=()=>n()+ms;h=false;document.dispatchEvent(new Event('visibilitychange'));Date.now=n},ms);
 const pesan=pg=>pg.$eval('#gmsg',e=>e.innerText);
 console.log('1. Validasi formulir daftar dan masuk');
 let c=await konteks(),pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));
 await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
 cek('aplikasi dibuka langsung ke halaman login (tanpa akun tidak bisa masuk)',(await st(pg)).form&&(await st(pg)).locked);
 cek('isi aplikasi tersembunyi di balik login',await pg.evaluate(()=>getComputedStyle(document.querySelector('body>main')).display==='none'));
 await pg.click('[data-g="up"]');await pg.click('#gsub');cek('daftar kosong ditolak',/wajib/i.test(await pesan(pg)),await pesan(pg));
 await pg.fill('#gnm','Uji Aman');await pg.fill('#gwa','081234567890');await pg.fill('#gem','aman@uji.id');await pg.fill('#gpw','123');await pg.fill('#gpw2','123');await pg.click('#gsub');cek('sandi < 6 huruf ditolak',/minimal 6/.test(await pesan(pg)),await pesan(pg));
 await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia124');await pg.click('#gsub');cek('ulangi sandi beda ditolak',/tidak sama/.test(await pesan(pg)),await pesan(pg));
 cek('kolom sandi bertipe password (tidak terlihat)',await pg.$eval('#gpw',e=>e.type==='password'));
 await pg.fill('#gpw2','rahasia123');if(await pg.$('#gsandi'))await pg.uncheck('#gsandi');await pg.click('#gsub');await verif(pg,'aman@uji.id');await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});
 cek('daftar berhasil masuk beranda',!(await st(pg)).locked);
 cek('kata sandi tidak tersimpan di localStorage/sessionStorage',await pg.evaluate(()=>!JSON.stringify(Object.assign({},localStorage,sessionStorage)).includes('rahasia123')));
 console.log('2. Kunci ulang');
 await pergi(pg,5000);await sleep(200);cek('ditinggal 5 dtk: tidak terkunci',!(await st(pg)).locked);
 await pergi(pg,11000);await sleep(200);cek('ditinggal 11 dtk: terkunci',(await st(pg)).kunci);
 await pg.fill('#glpw','salah999');await pg.click('#glsub');await sleep(1500);cek('sandi salah tetap terkunci',(await st(pg)).locked,await pesan(pg));
 await pg.fill('#glpw','rahasia123');await pg.click('#glsub');await sleep(1500);cek('sandi benar membuka',!(await st(pg)).locked);
 // dialog modal terbuka (Setelan / akun) saat aplikasi ditinggal
 await pg.evaluate(()=>document.querySelector('[data-cl="menu"]')?document.querySelector('[data-cl="menu"]').click():0);await sleep(400);
 const adaDlg=await pg.evaluate(()=>!!document.querySelector('dialog[open]'));
 await pergi(pg,11000);await sleep(300);
 cek('saat dialog terbuka lalu terkunci, layar kunci di paling atas (dialog tidak terlihat)',await pg.evaluate(()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!(e&&e.closest('#gate'))&&!document.querySelector('dialog[open]')}),{adaDlg});
 await pg.fill('#glpw','rahasia123');await pg.click('#glsub');await sleep(1500);
 // pemilih berkas dibuka lalu HP ditinggal 1 jam
 await pg.evaluate(()=>{const i=document.createElement('input');i.type='file';document.body.appendChild(i);i.addEventListener('click',e=>e.preventDefault());i.click()});await pergi(pg,60*60*1000);await sleep(300);
 cek('buka pemilih berkas lalu ditinggal 1 jam: terkunci',(await st(pg)).kunci);
 if((await st(pg)).kunci){await pg.fill('#glpw','rahasia123');await pg.click('#glsub');await sleep(1500)}
 await pg.evaluate(()=>{const i=document.createElement('input');i.type='file';document.body.appendChild(i);i.addEventListener('click',e=>e.preventDefault());i.click()});await pergi(pg,60*1000);await sleep(300);
 cek('buka pemilih berkas 1 menit: tidak terkunci (memilih berkas bukan ditinggal)',!(await st(pg)).locked);
 console.log('3. Buka kunci saat luring');
 await pergi(pg,11000);await sleep(300);await c.setOffline(true);
 await pg.fill('#glpw','salah999');await pg.click('#glsub');await sleep(2500);cek('luring + sandi salah: tetap terkunci',(await st(pg)).locked,await pesan(pg));
 await pg.fill('#glpw','rahasia123');await pg.click('#glsub');await sleep(2500);cek('luring + sandi benar: bisa dibuka',!(await st(pg)).locked,await pesan(pg).catch(()=>''));
 await c.setOffline(false);await sleep(500);
 console.log('4. Ingat saya dan buka ulang aplikasi');
 const pg2=await c.newPage();await pg2.goto(U);await sleep(4000);cek('aplikasi dibuka ulang (ingat saya aktif): layar kunci, bukan langsung masuk',(await st(pg2)).kunci);await pg2.close();
 await pg.evaluate(()=>{if(document.documentElement.classList.contains('locked'))return;document.querySelector('[data-cl="menu"]').click()});await sleep(300);
 await pg.evaluate(()=>document.querySelector('[data-cl="logout"]').click());await sleep(3000);
 cek('keluar: kembali ke login',(await st(pg)).form);
 cek('keluar: data lokal pekerjaan & sidik jari dibersihkan',await pg.evaluate(async()=>!localStorage.getItem('hidro-bio')&&!localStorage.getItem('hidro-proyek-aktif')));
 await pg.uncheck('#grem');if(await pg.$('#gsandi'))await pg.uncheck('#gsandi');await pg.fill('#gem','aman@uji.id');await pg.fill('#gpw','rahasia123');await pg.click('#gsub');await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});
 cek('ingat saya mati: email tidak disimpan',await pg.evaluate(()=>!localStorage.getItem('hidro-email')));
 const pg3=await c.newPage();await pg3.goto(U);await sleep(4000);cek('ingat saya mati: buka tab/aplikasi baru harus login ulang',(await st(pg3)).form,await st(pg3));await pg3.close();
 console.log('5. Publikasi berisi kode berbahaya (XSS) dari pengguna lain');
 await fetch('http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents/publik?documentId=jahat_abcd',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({fields:{uid:{stringValue:'jahat'},judul:{stringValue:'<img src=x onerror="window.__xss=1">'},pembuat:{stringValue:'<svg onload="window.__xss=2">'},instansi:{stringValue:''},lokasi:{stringValue:'"><img src=x onerror="window.__xss=3">'},prov:{stringValue:'Maluku'},catatan:{stringValue:'<script>window.__xss=4</script>'},das:{mapValue:{fields:{A:{stringValue:'<img src=x onerror="window.__xss=5">'}}}},hujan:{mapValue:{fields:{dist:{stringValue:'<img src=x onerror="window.__xss=6">'}}}},banjir:{mapValue:{fields:{}}},dibuat:{timestampValue:new Date().toISOString()},diubah:{timestampValue:new Date().toISOString()}}})});
 await fetch('http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents/publik/jahat_abcd/komentar?documentId=k1',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({fields:{uid:{stringValue:'jahat'},nama:{stringValue:'<img src=x onerror="window.__xss=7">'},teks:{stringValue:'<img src=x onerror="window.__xss=8">'},at:{timestampValue:new Date().toISOString()}}})});
 await pg.evaluate(()=>HidroPublik.buka());await sleep(2500);await pg.screenshot({path:(require('./folder').TMP+'/pt/xss_daftar.png')});await pg.evaluate(()=>{const b=document.querySelector('[data-pv="detail"]');if(b)b.click()});await sleep(2500);await pg.screenshot({path:(require('./folder').TMP+'/pt/xss_detail.png')});
 cek('publikasi tampil',await pg.evaluate(()=>(document.getElementById('pubv')||{}).innerText||'').then(t=>t.includes('onerror')));
 cek('kode HTML dari pengguna lain tidak dijalankan',await pg.evaluate(()=>!window.__xss),await pg.evaluate(()=>window.__xss));
 cek('tanpa galat JavaScript',!err.length,err);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
