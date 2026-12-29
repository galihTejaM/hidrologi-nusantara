// Uji kode redeem masa pakai: admin membuat kode di Panel admin, pengguna mengaktifkannya di Setelan (sekali per akun, sisa hari ditambah),
// kode salah/dimatikan, jam HP meleset, luring, 4 bahasa, HP 360 px dan laptop, terang dan gelap.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents',PT=require('./folder').TMP+'/pt/';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},HARI=864e5,AU='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const baca=async p=>{const r=await fetch(`${FS}/${p}`,{headers:OWN});return r.status===200?(await r.json()).fields:null};
const kontras=(pg,s)=>pg.evaluate(s=>{const L=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
 return Math.min(...[...document.querySelectorAll(s)].filter(e=>e.offsetHeight).map(e=>{let p=e;while(p&&/^rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(p).backgroundColor))p=p.parentElement;const a=L(getComputedStyle(e).color),b=L(getComputedStyle(p).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}))},s);
(async()=>{fs.mkdirSync(PT,{recursive:true});
 const pr=await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:fs.readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});if(!pr.ok)throw new Error(await pr.text());
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const akun=async email=>{const r=await (await fetch(AU+'accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'rahasia123',returnSecureToken:true})})).json();
  await fetch(AU+'projects/demo-hidro/accounts:update',{method:'POST',headers:OWN,body:JSON.stringify({localId:r.localId,emailVerified:true})});return r.localId};
 const sv=v=>({stringValue:v}),uA=await akun('admin@uji.id'),uB=await akun('budi@uji.id'),uC=await akun('citra@uji.id');
 await fetch(`${FS}/admin/${uA}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{peran:sv('super')}})});
 for(const [u,n,e] of [[uA,'Galih','admin@uji.id'],[uB,'Budi','budi@uji.id'],[uC,'Citra','citra@uji.id']])await fetch(`${FS}/users/${u}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{nama:sv(n),email:sv(e),wa:sv('+6281234567890'),jurusan:sv('Teknik Sipil'),univ:sv('Unpatti'),angkatan:sv('2021'),dibuat:{timestampValue:new Date().toISOString()}}})});
 const CFG=`window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_PENYUSUN={uid:"${uA}",nama:"Galih Admin"};`;
 const br=await chromium.launch();
 const buka=async(email,opsi={},bahasa='id',awal)=>{const c=await br.newContext(Object.assign({viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},opsi));await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-bio-tolak','1')},bahasa);if(awal)await c.addInitScript(awal);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.click('#gsub');await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user()&&window.HidroKode,null,{timeout:20000});await sleep(1500);return pg};
 const lebar=pg=>pg.evaluate(()=>{const s=document.querySelector('#sheet');return Math.max(document.documentElement.scrollWidth-innerWidth,...[...s.querySelectorAll('*')].map(e=>e.getBoundingClientRect().right-innerWidth))});
 const kecil=(pg,s)=>pg.$$eval(s,b=>b.filter(x=>x.offsetHeight&&x.offsetHeight<44).map(x=>x.textContent));
 const pakai=async(pg,k)=>{await pg.fill('#kdin',k);await pg.click('#kdok');await pg.waitForFunction(()=>!document.getElementById('kdok').disabled&&document.getElementById('kdmsg').textContent,null,{timeout:20000});return pg.$eval('#kdmsg',e=>e.textContent)};
 const setelan=async pg=>{await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.ui='set';document.body.appendChild(b);b.click();b.remove()});await pg.waitForSelector('#sheet [data-ui="tema"]')};
 const [A,B,C]=await Promise.all([buka('admin@uji.id'),buka('budi@uji.id'),buka('citra@uji.id')]);

 console.log('1. Admin membuat kode');
 await A.evaluate(()=>HidroAdmin.buka());await A.click('[data-kd="panel"]');await A.waitForSelector('#kddf .tsm');cek('daftar masih kosong',/Belum ada kode/.test(await A.$eval('#kddf',e=>e.innerText)));
 cek('pilihan masa pakai lengkap',(await A.$$eval('.kdpl button',b=>b.map(x=>x.textContent).join('|')))==='1 hari|3 hari|1 minggu|1 bulan|3 bulan');
 const buatKode=async h=>{const n=await A.$$eval('.kdr',x=>x.length);await A.click(`.kdpl [data-hari="${h}"]`);await A.click('[data-kd="buat"]');await A.waitForFunction(n=>document.querySelectorAll('.kdr').length===n+1,n,{timeout:15000});return A.$eval('.kdbr .kdk',e=>e.textContent)};
 const K7=await buatKode(7);cek('kode berbentuk HN-XXXX-XXXX',/^HN-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/.test(K7),K7);const K30=await buatKode(30);cek('dua kode berbeda',K7!==K30);
 const id=k=>k.slice(3).replace('-',''),d=await baca('kode/'+id(K7));const bt=new Date();bt.setDate(bt.getDate()+30);bt.setHours(23,59,59,0);cek('isi kode: 7 hari, batas akhir 30 hari lagi pukul 23.59',+d.hari.integerValue===7&&Date.parse(d.sampai.timestampValue)===bt.getTime()&&d.aktif.booleanValue===true,d);
 await A.fill('#kdtg','2020-01-01');await A.click('[data-kd="buat"]');cek('batas akhir yang sudah lewat ditolak',/dari hari ini/.test(await A.$eval('#kdmsg',e=>e.textContent)));
 cek('panel tidak melebar di 360 px',await lebar(A)<=0,await lebar(A));cek('tombol admin minimal 44 px',!(await kecil(A,'#sheet button')).length,await kecil(A,'#sheet button'));

 console.log('2. Pengguna mengaktifkan');
 await setelan(A);cek('Setelan admin tanpa isian kode',!(await A.$('#sheet [data-kd="isi"]')));
 await setelan(B);cek('Setelan pengguna menampilkan baris Kode redeem',/Kode redeem/.test(await B.$eval('#sheet [data-kd="isi"]',e=>e.innerText)));await B.$eval('#sheet [data-kd="isi"]',e=>e.scrollIntoView({block:'center'}));await sleep(500);await B.screenshot({path:PT+'kode_1_setelan.png'});
 await B.click('#sheet [data-kd="isi"]');await B.waitForSelector('#kdin');cek('status Terkunci tampil',/Terkunci/.test(await B.$eval('#kdst',e=>e.textContent)));
 cek('bentuk salah',/8 huruf/.test(await pakai(B,'HN-12')));cek('kode tidak ada',/tidak ditemukan/.test(await pakai(B,'HN-ZZZZ-ZZZZ')));
 let m=await pakai(B,K7.toLowerCase().replace(/-/g,' '));cek('kode 7 hari aktif (huruf kecil dan spasi diterima)',/bertambah 1 minggu/.test(m),m);
 const z1=await baca('izin/'+uB);cek('izin 7 hari di server',+z1.hari.integerValue===7&&Math.abs(Date.parse(z1.at.timestampValue)-Date.now())<30000,z1);
 cek('+ Pekerjaan baru terbuka',!(await B.evaluate(()=>HidroIzin.terkunci())));await sleep(500);cek('isian tidak melebar',await lebar(B)<=0);cek('tombol pengguna minimal 44 px',!(await kecil(B,'#sheet button')).length);await B.screenshot({path:PT+'kode_2_aktif.png'});
 cek('kode yang sama ditolak',/sudah pernah dipakai/.test(await pakai(B,K7)));
 m=await pakai(B,K30);const z2=await baca('izin/'+uB);cek('sisa ditambah: 37 hari, waktu mulai tetap',+z2.hari.integerValue===37&&z2.at.timestampValue===z1.at.timestampValue,[m,z2]);
 cek('status 37 hari lagi',/37 hari lagi/.test(await B.$eval('#kdst',e=>e.textContent)),await B.$eval('#kdst',e=>e.textContent));

 console.log('3. Satu kode untuk semua, lewat popup terkunci');
 await C.click('.fab[data-pj="new"]');await C.waitForSelector('#pkunci .pkkd');await sleep(400);await C.screenshot({path:PT+'kode_3_popup.png'});await C.click('#pkunci .pkkd');await C.waitForSelector('#kdin');cek('popup terkunci membuka isian kode',!(await C.$('#pkunci')));
 cek('pengguna kedua memakai kode yang sama',/bertambah 1 minggu/.test(await pakai(C,K7)));
 await tulisIzin(uC,3,Date.now()-4*HARI);await C.waitForFunction(()=>HidroIzin.terkunci());await pakai(C,K30);const z3=await baca('izin/'+uC);cek('izin habis: dihitung dari sekarang',+z3.hari.integerValue===30&&Math.abs(Date.parse(z3.at.timestampValue)-Date.now())<30000,z3);

 console.log('4. Mematikan kode, jumlah pemakai, luring');
 await A.evaluate(()=>HidroAdmin.buka());await A.click('[data-kd="panel"]');await A.waitForFunction(()=>[...document.querySelectorAll('[data-kdn]')].length===2&&[...document.querySelectorAll('[data-kdn]')].every(e=>/^2 akun/.test(e.textContent)),null,{timeout:15000});cek('jumlah pemakai 2 akun per kode',true);
 const K3=await buatKode(3);await sleep(400);await A.screenshot({path:PT+'kode_4_admin.png'});await A.click(`.kdr [data-kd="mati"][data-k="${id(K3)}"]`);await A.waitForSelector(`[data-kd="nyala"][data-k="${id(K3)}"]`);cek('kode dimatikan',(await baca('kode/'+id(K3))).aktif.booleanValue===false);
 cek('kode mati ditolak',/dimatikan/.test(await pakai(B,K3)));await A.click(`[data-kd="nyala"][data-k="${id(K3)}"]`);await A.waitForSelector(`.kdr [data-kd="mati"][data-k="${id(K3)}"]`);
 await B.context().setOffline(true);cek('luring: pesan jelas',/koneksi internet/.test(await pakai(B,K3)));await B.context().setOffline(false);
 // jam HP mundur 60 hari dan maju 60 hari: penilaian aktif/habis di HP salah, server tetap benar
 for(const [n,g] of [['mundur',-60],['maju',60]]){await tulisIzin(uB,7,Date.now()-(n==='mundur'?10:1)*HARI);await fetch(`${FS}/kode/${id(K3)}/pakai/${uB}`,{method:'DELETE',headers:OWN});
  const J=await buka('budi@uji.id',{},'id',`{const D=Date.now.bind(Date);Date.now=()=>D()+${g*HARI}}`);await J.evaluate(()=>{const b=document.createElement('button');b.dataset.kd='isi';document.body.appendChild(b);b.click();b.remove()});await J.waitForSelector('#kdin');
  const p=await pakai(J,K3),z=await baca('izin/'+uB);cek(`jam HP ${n} 60 hari: hasil tetap benar`,/bertambah 3 hari/.test(p)&&+z.hari.integerValue===(n==='mundur'?3:10),[p,z]);await J.context().close()}

 console.log('5. Bahasa, laptop, tema');
 for(const b of ['en','zh','ja']){const G=await buka('budi@uji.id',{},b);await setelan(G);await G.click('#sheet [data-kd="isi"]');await G.waitForSelector('#kdin');const s=await G.$eval('#sheet',e=>e.innerText)+await pakai(G,'HN-ZZZZ-ZZZZ');cek('isian diterjemahkan: '+b,!/Masa pakai|Masukkan|Aktifkan|Kode redeem|tidak ditemukan/.test(s),s);await G.context().close();
  const H=await buka('admin@uji.id',{},b);await H.evaluate(()=>HidroAdmin.buka());await H.click('[data-kd="panel"]');await H.waitForSelector('.kdr');await sleep(800);const h=await H.$eval('#sheet',e=>e.innerText);cek('panel diterjemahkan: '+b,!/Masa pakai|Buat|Batas|Berlaku|Matikan|Salin|akun|hari|kode/.test(h),h);cek('panel '+b+' tidak melebar',await lebar(H)<=0);await H.context().close()}
 for(const tema of ['light','dark']){const D=await buka('admin@uji.id',{viewport:{width:1366,height:768},isMobile:false,hasTouch:false,colorScheme:tema,deviceScaleFactor:1});await D.evaluate(()=>HidroAdmin.buka());await D.click('[data-kd="panel"]');await D.waitForSelector('.kdr');await sleep(800);cek('laptop '+tema+': tidak melebar',await lebar(D)<=0);
  // .pfsv dilewati: latarnya gradasi (gaya tombol utama yang sudah ada), tidak terbaca sebagai background-color
  const k=await kontras(D,'#sheet .kdk,#sheet small,#sheet .tsm,#sheet button:not(.pfsv)');cek(`kontras ${tema} ≥ 4,5`,k>=4.5,k);await D.screenshot({path:PT+`kode_5_laptop_${tema}.png`});await D.context().close()}
 cek('tanpa galat JS',!A.err.length&&!B.err.length&&!C.err.length,[A.err,B.err,C.err]);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
