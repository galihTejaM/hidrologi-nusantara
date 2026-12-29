// Uji pengumuman di aplikasi nyata (Playwright + Firebase Emulator): isian Panel admin, tampil di halaman muka dan beranda tanpa muat
// ulang, ubah, hapus, kedaluwarsa saat layar terbuka dan saat tertutup, terhapus dari server, luring, teks HTML, dan aturan server lama.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s ; tangkapan di UJI_TMP/pt/pengumuman_*.png
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',P0='http://127.0.0.1:8080',DB='/v1/projects/demo-hidro/databases/(default)/documents',PT=require('./folder').TMP+'/pt/';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},RULES=fs.readFileSync(__dirname+'/../../firestore.rules','utf8');
const LAMA=RULES.replace(/\s*match \/status\/\{d\} \{[\s\S]*?\n    \}/,'');
const pasangRules=async content=>{const r=await fetch(P0+'/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}})});if(!r.ok)throw new Error(await r.text())};
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const setel=(judul,isi,ms)=>fetch(P0+DB+'/status/pengumuman',{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{judul:{stringValue:judul},isi:{stringValue:isi},habis:{timestampValue:new Date(Date.now()+ms).toISOString()},at:{timestampValue:new Date().toISOString()}}})});
const adaDok=async()=>(await fetch(P0+DB+'/status/pengumuman',{headers:OWN})).status===200;
const HARI=864e5;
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
 const kotak=(pg,l)=>pg.evaluate(l=>{const r=l==='muka'?(document.getElementById('muka')||{}).shadowRoot:document,e=r&&r.querySelectorAll('.pgm[data-letak="'+l+'"]');if(!e||!e.length||!e[0].offsetWidth)return null;const b=e[0].getBoundingClientRect();
  return {n:e.length,j:e[0].querySelector('b').textContent,i:e[0].querySelector('p').textContent,x:b.x,k:b.right,y:b.y,b:b.bottom,html:e[0].querySelectorAll('img,script,a').length}},l);
 const tunggu=async(f,uji,ms=15000)=>{const t=Date.now();let v;do{v=await f();if(uji(v))return v;await sleep(200)}while(Date.now()-t<ms);return v};
 const lebih=pg=>pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=(pg,n)=>pg.screenshot({path:PT+'pengumuman_'+n+'.png'});
 const kontras=(pg,l)=>pg.evaluate(l=>{const L=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},K=(a,b)=>{a=L(a);b=L(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  const p=(l==='muka'?document.getElementById('muka').shadowRoot:document).querySelector('.pgm[data-letak="'+l+'"]'),bg=getComputedStyle(p).backgroundColor;return ['b','p'].map(q=>+K(getComputedStyle(p.querySelector(q)).color,bg).toFixed(2))},l);
 const ISI='Aplikasi diperbarui Sabtu malam pukul 20.00 WIT.\nSimpan pekerjaan Anda sebelum itu.';
 const panel=async pg=>{await pg.waitForFunction(()=>HidroAdmin.aktif());await pg.evaluate(()=>HidroAdmin.buka());await pg.waitForSelector('#adpg button:not([disabled])',{timeout:15000})};
 const pesan=pg=>pg.$eval('#pgsg',e=>e.textContent);

 console.log('1. Isian di Panel admin');
 const [A,B,X]=await Promise.all([buka({opsi:LP}).then(p=>masuk(p,'admin@uji.id')),buka({tema:'dark'}).then(p=>masuk(p,'budi@uji.id')),buka({muka:true})]);
 cek('awalnya tanpa pengumuman',!(await kotak(B,'beranda'))&&!(await kotak(X,'muka')));
 await panel(A);cek('baris Pengumuman kosong',/Belum ada\. Ketuk untuk menulis/.test(await A.$eval('#adpg',e=>e.innerText))&&await A.$eval('#adpg button',b=>b.offsetHeight>=44));
 await A.click('#adpg button');await A.waitForSelector('#pgjd');cek('tanpa tombol Hapus saat belum ada',!(await A.$('[data-pgm="hapus"]')));
 await A.click('[data-pgm="simpan"]');cek('judul kosong ditolak',/minimal 3 huruf/.test(await pesan(A)));
 await A.fill('#pgjd','Pembaruan aplikasi');await A.click('[data-pgm="simpan"]');cek('isi kosong ditolak',/belum ditulis/.test(await pesan(A)));
 await A.fill('#pgis',ISI);cek('penghitung huruf',await A.$eval('#pgn',e=>e.textContent)===ISI.length+'/300');
 await A.fill('#pgtg','2020-01-01');await A.click('[data-pgm="simpan"]');cek('tanggal lewat ditolak',/hari ini atau sesudahnya/.test(await pesan(A))&&!(await adaDok()));
 const besok=await A.evaluate(()=>{const d=new Date(Date.now()+3*864e5),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())});
 await A.fill('#pgtg',besok);await shot(A,'isian_laptop');await A.click('[data-pgm="simpan"]');
 let v=await tunggu(()=>kotak(B,'beranda'),v=>!!v);cek('beranda pengguna lain tanpa muat ulang',v&&v.j==='Pembaruan aplikasi'&&v.i===ISI,v);
 cek('di dalam layar 360 px',v&&v.x>=0&&v.k<=360&&await lebih(B)<=0,v);
 v=await tunggu(()=>kotak(X,'muka'),v=>!!v);cek('halaman muka sebelum masuk',v&&v.i===ISI&&v.x>=0&&v.k<=360,v);
 cek('judul halaman muka tidak tertimpa',await X.evaluate(()=>{const r=document.getElementById('muka').shadowRoot;return r.querySelector('.pgm').getBoundingClientRect().bottom<=r.querySelector('.htext').getBoundingClientRect().top}));
 const hb=await (await fetch(P0+DB+'/status/pengumuman',{headers:OWN})).json(),harap=await A.evaluate(t=>{const [y,m,d]=t.split('-');return new Date(y,m-1,d,23,59,59).getTime()},besok);
 cek('habis = akhir hari yang dipilih',new Date(hb.fields.habis.timestampValue).getTime()===harap,hb.fields.habis);
 await A.waitForFunction(()=>/Tampil sampai .*Pembaruan aplikasi/.test((document.getElementById('adpg')||{}).innerText||''),null,{timeout:10000}).then(()=>cek('Panel admin menulis batasnya',true)).catch(()=>cek('Panel admin menulis batasnya',false));
 await shot(A,'panel_laptop');await sleep(1500);await shot(B,'beranda_hp_gelap');await shot(X,'muka_hp');
 cek('kontras ≥ 4,5 beranda gelap',(await kontras(B,'beranda')).every(x=>x>=4.5),await kontras(B,'beranda'));cek('kontras ≥ 4,5 halaman muka',(await kontras(X,'muka')).every(x=>x>=4.5),await kontras(X,'muka'));
 const X2=await buka({opsi:LP,muka:true});v=await tunggu(()=>kotak(X2,'muka'),v=>!!v);cek('halaman muka laptop',v&&v.k<=1366&&await lebih(X2)<=0,v);await sleep(1500);await shot(X2,'muka_laptop');await X2.context().close();
 cek('pengguna biasa tidak punya isian',await B.evaluate(()=>!HidroAdmin.aktif()));
 await B.evaluate(()=>document.dispatchEvent(new Event('hidro-profil')));await sleep(600);v=await kotak(B,'beranda');cek('beranda digambar ulang: tetap satu',v&&v.n===1,v);

 console.log('2. Ubah, teks HTML, dan hapus');
 await A.click('#adpg button');await A.waitForSelector('#pgjd');cek('isian memuat pengumuman sekarang',await A.$eval('#pgis',e=>e.value)===ISI&&await A.$eval('#pgtg',e=>e.value)===besok);
 await A.fill('#pgis','<img src=x onerror="document.title=1"> aman');await A.click('[data-pgm="simpan"]');
 v=await tunggu(()=>kotak(B,'beranda'),v=>v&&/aman/.test(v.i));cek('HTML tampil sebagai teks',v&&/^<img/.test(v.i)&&v.html===0,v);
 await A.waitForSelector('#adpg button');await A.click('#adpg button');await A.waitForSelector('[data-pgm="hapus"]');await A.click('[data-pgm="hapus"]');await A.waitForSelector('#apdlg[open]');await A.click('#apdlg [data-apd="batal"]');await sleep(400);cek('Batal: tidak terhapus',await adaDok());
 await A.context().setOffline(true);await A.fill('#pgis','luring');await A.click('[data-pgm="simpan"]');await A.waitForFunction(()=>/Belum tersimpan/.test(document.getElementById('pgsg').textContent),null,{timeout:30000}).catch(()=>{});cek('admin luring: gagal dengan pesan',/Belum tersimpan/.test(await pesan(A)));
 await A.context().setOffline(false);await sleep(4000);cek('tidak ada kiriman yang menyusul',!/luring/.test(((await kotak(B,'beranda'))||{}).i));
 await A.click('[data-pgm="hapus"]');await A.waitForSelector('#apdlg[open]');await A.click('#apdlg [data-apd="ok"]');
 v=await tunggu(()=>kotak(B,'beranda'),v=>!v,30000);cek('dihapus: hilang di beranda',!v,v);v=await tunggu(()=>kotak(X,'muka'),v=>!v);cek('dan di halaman muka',!v,v);cek('hilang dari server',!(await adaDok()));

 console.log('3. Kedaluwarsa');
 await setel('Singkat','Habis sebentar lagi',7000);v=await tunggu(()=>kotak(X,'muka'),v=>!!v,6000);cek('tampil sebelum habis',!!v);
 v=await tunggu(()=>kotak(X,'muka'),v=>!v,12000);cek('hilang sendiri saat layar terbuka',!v,v);cek('terhapus dari server',!(await tunggu(adaDok,x=>!x,10000)));
 await Promise.all([A,B,X].map(p=>p.context().close()));
 await setel('Lama','Sudah lewat',-60000);const Y=await buka({muka:true});await sleep(1500);cek('yang sudah lewat tidak pernah tampil',!(await kotak(Y,'muka')));
 cek('dibuka tanpa masuk: terhapus dari server',!(await tunggu(adaDok,x=>!x,15000)));
 await setel('Baru','Pengumuman berikutnya',HARI);v=await tunggu(()=>kotak(Y,'muka'),v=>v&&v.j==='Baru');cek('pengumuman berikutnya tetap masuk tanpa muat ulang',v&&v.j==='Baru',v);await Y.context().close();

 console.log('4. Bahasa dan server lama');
 for(const b of ['en','zh','ja']){const p=await buka({bahasa:b,opsi:b==='ja'?LP:HP});await masuk(p,'admin@uji.id');await panel(p);await p.click('#adpg button');await p.waitForSelector('#pgjd');
  const t=await p.$eval('#sheet',e=>e.innerText);cek('isian '+b+' diterjemahkan',!/Pengumuman|Judul|Tampil|Hapus|Simpan/.test(t)&&await lebih(p)<=0,t);if(b==='en')await shot(p,'isian_hp_en');await p.context().close()}
 await pasangRules(LAMA);const D=await buka({muka:true});await sleep(3000);cek('aturan lama: tanpa kotak dan tanpa galat',!(await kotak(D,'muka'))&&await adaDok());await D.context().close();
 const E=await masuk(await buka(),'admin@uji.id');await E.waitForFunction(()=>HidroAdmin.aktif());await E.evaluate(()=>HidroAdmin.buka());await sleep(2500);cek('aturan lama: baris terkunci dengan petunjuk',/Tempel aturan Firestore terbaru/.test(await E.$eval('#adpg button',b=>b.disabled?b.innerText:'')),await E.$eval('#adpg',b=>b.innerText));
 await pasangRules(RULES);await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
