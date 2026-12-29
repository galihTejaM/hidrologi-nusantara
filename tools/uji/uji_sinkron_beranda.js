// Uji daftar pekerjaan di beranda (Playwright + Firebase Emulator): muncul satu per satu dengan persen, satu unduhan gagal tidak
// menghentikan yang lain, coba lagi otomatis, server tidak terjangkau tidak menghapus pekerjaan bersama, tombol Muat ulang dengan
// jeda 2 menit, angka jeda merah terang ke redup 2 detik, HP 360 px dan laptop, terang/gelap, 4 bahasa, akun tanpa pekerjaan.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s ; tangkapan di UJI_TMP/pt/sinkron_*.png
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',P0='http://127.0.0.1:8080',DB=P0+'/v1/projects/demo-hidro/databases/(default)/documents/',PT=require('./folder').TMP+'/pt/',PW='rahasia123';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_APPCHECK=null;';
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},LP={viewport:{width:1366,height:768}};
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const s=v=>({stringValue:v}),n=v=>({integerValue:String(v)}),arr=a=>({arrayValue:{values:a}}),map=f=>({mapValue:{fields:f}});
const tulis=async(p,fields)=>{const r=await fetch(DB+p,{method:'PATCH',headers:OWN,body:JSON.stringify({fields})});if(!r.ok)throw new Error(await r.text())};
const isi=(nm,t)=>({name:s(nm),desc:s(''),updated:s(t),created:s(t),meta:map({}),files:map({kml:arr([s('a.kml')])}),order:arr([s('kml')]),fields:s('{}'),tab:n(0)});
const berkas=async p=>{await tulis(p+'/kml_meta',{k:s('kml'),parts:n(1),meta:arr([map({name:s('a.kml'),type:s('text/plain'),last:n(1),n:n(1)})])});await tulis(p+'/kml_0',{k:s('kml'),i:n(0),d:s('QUJD')})};
async function akun(tag,jumlah,tim){const email=tag+Date.now()+'@uji.id',u=await(await fetch(A+'accounts:signUp?key=demo',{method:'POST',headers:OWN,body:JSON.stringify({email,password:PW,returnSecureToken:true})})).json(),uid=u.localId;
 await fetch(A+'projects/demo-hidro/accounts:update',{method:'POST',headers:OWN,body:JSON.stringify({localId:uid,emailVerified:true})});await tulisIzin(uid,90,Date.now());
 await tulis('users/'+uid,{nama:s('Budi'),email:s(email),wa:s('+6281234567890'),jurusan:s('Teknik Sipil'),univ:s('Contoh'),angkatan:s('2021'),dibuat:{timestampValue:new Date().toISOString()}});
 for(let i=1;i<=jumlah;i++){const p=`users/${uid}/projects/${tag}p${i}`;await tulis(p,isi('DAS '+i,`2026-12-2${i}T00:00:00Z`));await berkas(p+'/chunks')}
 if(tim){const t='tim/'+tag+uid.slice(0,6);await tulis(t,{pemilik:s(uid),anggota:arr([s(uid)]),nama:map({[uid]:s('Budi')})});await tulis(t+'/data/isi',isi('DAS Tim','2026-12-20T00:00:00Z'));await berkas(t+'/berkas')}
 return email}
(async()=>{fs.mkdirSync(PT,{recursive:true});const br=await chromium.launch();
 // sela: kode yang menyelipkan jeda atau galat ke penyimpanan berkas, meniru unduhan lambat atau gagal
 const buka=async(email,{opsi=HP,bahasa='id',tema='light',sela=null,putus=false}={})=>{const c=await br.newContext(Object.assign({colorScheme:tema},opsi));await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-kunci','0')},bahasa);
  if(sela)await c.addInitScript(sela);const pg=await c.newPage();pg.on('pageerror',e=>{gagal++;console.log('  ✗ galat halaman',e.message)});
  if(putus)await pg.route(P0+'/**',r=>r.abort());
  await pg.goto(U);await pg.waitForSelector('#gform',{state:'attached',timeout:40000});await pg.waitForFunction(()=>!document.documentElement.classList.contains('booting'),null,{timeout:40000});
  await pg.fill('#gem',email);await pg.fill('#gpw',PW);await pg.click('#gsub');await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked'),null,{timeout:40000});return pg};
 const baca=pg=>pg.evaluate(async()=>{const q=x=>document.querySelector(x),t=x=>(q(x)||{}).textContent||'';return{st:t('.hst'),pc:t('.hspc'),jeda:t('.hswk'),mati:(q('.hsmu')||{}).disabled,label:(q('.hsmu')||document.body).getAttribute('aria-label'),kosong:t('#hkos b'),kartu:[...document.querySelectorAll('#home .hcard:not(.hdemo) .hct>b')].map(b=>b.textContent),lokal:(await HidroProyek.list()).map(p=>p.name).sort(),lebih:document.documentElement.scrollWidth-innerWidth}});
 // Baris status berganti lebih dulu, lalu kartu dibaca ulang dari IndexedDB: tunggu keduanya, jangan membaca kartu di selanya.
 const tunggu=async(pg,uji,ms=20000)=>{const t=Date.now();let v;do{v=await baca(pg);if(uji(v))return v;await sleep(120)}while(Date.now()-t<ms);return v};
 const LAMBAT=()=>addEventListener('load',()=>{const f=HidroProyek.filePut;HidroProyek.filePut=async o=>{await new Promise(r=>setTimeout(r,2500));return f(o)}});
 const GAGAL1=()=>addEventListener('load',()=>{const f=HidroProyek.filePut;let k=0;HidroProyek.filePut=async o=>{if(++k===2)throw Object.assign(new Error('uji'),{code:'unavailable'});return f(o)}});
 const shot=(pg,x)=>pg.screenshot({path:PT+'sinkron_'+x+'.png'}),selesai=v=>/^Daftar pekerjaan terbaru · /.test(v.st);
 let D={};const BAG={
 async bertahap(){const pg=await buka(await akun('a',3),{sela:LAMBAT});
  let v=await tunggu(pg,v=>/Mengunduh pekerjaan 1 dari 3/.test(v.st));cek('unduhan pertama: tahap dan persen',/^\d+%$/.test(v.pc)&&parseInt(v.pc)<=34,v);cek('beranda tidak menulis "Belum ada pekerjaan"',v.kosong==='Pekerjaan sedang diambil dari cloud',v);await shot(pg,'unduh_hp');
  v=await tunggu(pg,v=>v.kartu.length===1);cek('yang terakhir diubah tampil lebih dulu selagi sisanya diunduh',v.kartu[0]==='DAS 3'&&/dari 3/.test(v.st),v);
  v=await tunggu(pg,v=>selesai(v)&&v.kartu.length===3);cek('selesai: 3 pekerjaan dan jam pembaruan',v.kartu.join()==='DAS 3,DAS 2,DAS 1'&&!v.mati&&v.lebih<=0,v)},
 async gagalSatu(){const pg=await buka(await akun('b',3),{sela:GAGAL1});
  let v=await tunggu(pg,v=>/belum tersinkron/.test(v.st)&&v.kartu.length===2,12000);cek('satu gagal: dua lainnya tetap tampil, disebut 1 belum tersinkron',v.kartu.length===2&&v.st==='1 pekerjaan belum tersinkron. Dicoba lagi otomatis.',v);await shot(pg,'gagal_hp');
  v=await tunggu(pg,v=>selesai(v)&&v.kartu.length===3,25000);cek('coba lagi otomatis melengkapi daftar',v.kartu.length===3,v)},
 async putus(){const pg=await buka(await akun('c',2),{putus:true});
  let v=await tunggu(pg,v=>/Cloud belum terbaca/.test(v.st),30000);cek('server tidak terjangkau: disebut belum terbaca, bukan "sudah tersinkron"',v.kosong==='Daftar pekerjaan belum lengkap'&&/Cloud belum terbaca/.test(v.st),v);await shot(pg,'putus_hp');
  await pg.unroute(P0+'/**');v=await tunggu(pg,v=>selesai(v)&&v.kartu.length===2,45000);cek('server kembali: daftar terisi tanpa membuka ulang',v.kartu.length===2,v)},
 async tim(){const pg=await buka(await akun('d',1,true));let v=await tunggu(pg,v=>selesai(v)&&v.kartu.length===2);cek('pekerjaan pribadi dan bersama tampil',v.kartu.length===2,v);
  await pg.route(P0+'/**',r=>r.abort());await pg.reload();await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user());v=await tunggu(pg,v=>/Cloud belum terbaca/.test(v.st),30000);
  cek('dibuka tanpa server: salinan pekerjaan bersama tetap ada',v.lokal.includes('DAS Tim')&&v.kartu.length===2,v)},
 async tombol(){const pg=await buka(await akun('e',2));let v=await tunggu(pg,selesai);
  await tulis(`users/${await pg.evaluate(()=>HidroCloud.user().uid)}/projects/ebaru`,Object.assign(isi('DAS Baru','2026-12-27T00:00:00Z'),{order:arr([]),files:map({})}));
  cek('tombol dapat disentuh (≥ 44 px)',await pg.$eval('.hsmu',b=>b.offsetHeight>=44));await pg.click('.hsmu');v=await tunggu(pg,v=>selesai(v)&&v.kartu.length===3);
  cek('Muat ulang mengambil pekerjaan baru dari perangkat lain',v.kartu[0]==='DAS Baru',v);cek('jeda berjalan dari 2 menit dan tombol terkunci',v.mati&&/^(2:00|1:5\d)$/.test(v.jeda)&&/bisa dipakai lagi dalam/.test(v.label),v);
  const j=v.jeda;await sleep(2200);v=await baca(pg);cek('hitungan mundur turun tiap detik',v.jeda<j,[j,v.jeda]);await shot(pg,'jeda_hp');
  const g=await pg.evaluate(()=>{const c=getComputedStyle(document.querySelector('.hswk'),'::after');return [c.animationName,c.animationDuration,c.content]});cek('merah terang ke redup 2 detik',g[0]==='hsredup'&&g[1]==='2s'&&/\d:\d\d/.test(g[2]),g);
  await pg.reload();await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user());v=await tunggu(pg,selesai);cek('dibuka ulang: jeda tetap berlaku',v.mati&&/^1:/.test(v.jeda),v);
  await pg.evaluate(()=>localStorage.setItem('hidro-muat-ulang',String(Date.now()+1500)));v=await tunggu(pg,v=>!v.mati&&!v.jeda,6000);cek('jeda habis: tombol aktif lagi',!v.mati&&!v.jeda,v);
  await pg.evaluate(()=>{localStorage.setItem('hidro-muat-ulang',String(Date.now()+864e5));HidroSinkron.gambar()});v=await baca(pg);cek('jam HP mundur tidak mengunci tombol',!v.mati,v)},
 async kosong(){const pg=await buka(await akun('f',0));const v=await tunggu(pg,v=>selesai(v)&&v.kosong==='Belum ada pekerjaan');cek('akun tanpa pekerjaan: tetap "Belum ada pekerjaan"',v.kosong==='Belum ada pekerjaan',v)},
 async tampilan(){const em=await akun('g',1),B={id:/^Daftar pekerjaan terbaru/,en:/^Project list up to date/,zh:/^项目列表已是最新/,ja:/^プロジェクト一覧は最新です/};
  for(const [i,b] of Object.keys(B).entries()){const pg=await buka(em,{bahasa:b,tema:i%2?'dark':'light',opsi:i<2?HP:LP});await tunggu(pg,v=>B[b].test(v.st));await pg.click('.hsmu');const v=await tunggu(pg,v=>B[b].test(v.st)&&!!v.jeda);
   const k=await pg.evaluate(()=>{const L=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},R=(a,b)=>{a=L(a);b=L(b);return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)};
    const m=document.querySelector('.hsmu'),w=document.querySelector('.hswk'),h=document.querySelector('.hsk'),bg=getComputedStyle(m).backgroundColor,c=(e,p)=>getComputedStyle(e,p).color,o={teks:R(c(document.querySelector('.hst')),getComputedStyle(h).backgroundColor),tombol:R(c(m),bg),redup:R(c(w),bg),terang:R(c(w,'::after'),bg)};h.classList.add('ggl');o.gagal=R(c(document.querySelector('.hst')),getComputedStyle(h).backgroundColor);h.classList.remove('ggl');return o});
   cek(`${b}: teks, lebar, kontras ≥ 4,5`,B[b].test(v.st)&&v.lebih<=0&&Object.values(k).every(x=>x>=4.5),[v.st,v.lebih,k]);await shot(pg,'jeda_'+b);await pg.context().close()}}};
 const mau=process.argv.slice(2);await Promise.all(Object.entries(BAG).filter(([k])=>!mau.length||mau.includes(k)).map(([k,f])=>f().catch(e=>{gagal++;console.log('  ✗',k,e.message.slice(0,300))})));
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
