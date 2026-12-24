// Uji nomor versi di website dan APK: layar pemuatan, halaman masuk, Setelan, Tentang, pita "Versi baru tersedia" + Muat ulang,
// isian pekerjaan tersimpan tidak berubah, 4 bahasa, HP 360 px dan laptop, terang dan gelap, dan cap versi saat build.
// Berdiri sendiri (menyalakan server sendiri, tanpa akun dan internet): node tools/uji/uji_versi_website.js
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{execFileSync,spawnSync}=require('child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),TMP=require('./folder').TMP,AKAR=path.join(__dirname,'..','..');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png'};
(async()=>{
 // --- tiruan hasil build: www disalin, version.json ditulis, lalu dicap seperti di workflow ---
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'versi-'));fs.cpSync(path.join(AKAR,'www'),dir,{recursive:true});
 const CAP=path.join(AKAR,'tools','bangun','cap_versi.js');
 const rilis=(build,version)=>{fs.writeFileSync(path.join(dir,'version.json'),JSON.stringify({build,version,url:'https://example.com/a.apk'}))};
 const cap=()=>execFileSync('node',[CAP,dir]),sama=()=>spawnSync('node',[CAP,'--periksa',dir]).status===0;
 console.log('1. Cap versi saat build');
 rilis(446,'0.5.46');cek('sebelum dicap: pemeriksaan menolak',!sama());cap();cek('setelah dicap: halaman = version.json',sama());
 cap();cek('dicap dua kali tetap satu meta',(fs.readFileSync(path.join(dir,'index.html'),'utf8').match(/name="versi-aplikasi" content/g)||[]).length===1);
 const minta=[];
 const s=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]),f=path.join(dir,p==='/'?'index.html':p);minta.push(p);
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':/^\/(lib|data)\//.test(p)?'public, max-age=86400':'no-cache'});r.end(b)})});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${s.address().port}/index.html`;
 const br=await chromium.launch(),err=[];
 const buka=async o=>{const c=await br.newContext({viewport:o.vp||{width:360,height:780},isMobile:!o.vp,hasTouch:!o.vp,deviceScaleFactor:2,colorScheme:o.gelap?'dark':'light'});
  if(o.kerja)await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  if(o.jauh)await c.route('https://aplikasi-hidrologi.web.app/**',r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(o.jauh)}));
  await c.addInitScript(([l,k,apk])=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(k)sessionStorage.setItem('hidro-contoh','1');
   if(apk)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{Browser:{open:async()=>{}}}}},[o.lang||'id',!!o.kerja,!!o.apk]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(U,{waitUntil:'domcontentloaded'});
  const awal=await pg.evaluate(()=>(document.getElementById('bver')||{}).textContent);
  if(o.foto)await pg.screenshot({path:TMP+'/'+o.foto+'.png'});
  await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:60000});await sleep(1500);return {c,pg,awal}};
 const gver=pg=>pg.evaluate(()=>(document.querySelector('#gver .gvn')||{}).textContent);
 const baruDicek=pg=>pg.evaluate(()=>window.HidroUpdate.check(true));
 const kontras=(pg,sel)=>pg.evaluate(sel=>{const e=document.querySelector(sel),n=c=>c.match(/[\d.]+/g).map(Number),L=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
  let p=e,bg=null;while(p&&!bg){const b=n(getComputedStyle(p).backgroundColor);if(b[3]!==0&&(b.length===3||b[3]===1))bg=b;p=p.parentElement}const a=L(n(getComputedStyle(e).color)),b=L(bg||[255,255,255]);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)},sel);
 console.log('2. Halaman masuk dan layar pemuatan');
 const KAL={id:['Versi 0.5.46','Versi dipakai 0.5.46, terbaru 0.5.46 (terkini)'],en:['Version 0.5.46','Version in use 0.5.46, latest 0.5.46 (up to date)'],zh:['版本 0.5.46','当前版本 0.5.46，最新版本 0.5.46（已是最新）'],ja:['バージョン 0.5.46','使用中 0.5.46、最新 0.5.46（最新です）']};
 for(const l of Object.keys(KAL)){const {c,pg,awal}=await buka({lang:l,gelap:l==='en',foto:l==='id'?'versi-hp-pemuatan':null});cek(l+': versi di layar pemuatan',awal===KAL[l][0],awal);const g=await gver(pg);cek(l+': kalimat versi di halaman masuk',g===KAL[l][1],g);
  const k=await kontras(pg,'#gver .gvn');cek(`${l}: kontras teks versi ${k.toFixed(1)} ≥ 4,5`,k>=4.5);if(l==='id'){await pg.evaluate(()=>document.getElementById('gver').scrollIntoView({block:'end'}));await sleep(300);await pg.screenshot({path:TMP+'/versi-hp-masuk.png'})}await c.close()}
 console.log('3. Halaman masuk yang sudah lama');
 {const {c,pg}=await buka({lang:'id'});rilis(447,'0.5.47');await pg.evaluate(()=>HidroUpdate.gateVer());await sleep(500);
  const g=await gver(pg);cek('kalimat menyebut versi lama dan baru',g==='Versi dipakai 0.5.46, terbaru 0.5.47 (perlu dimuat ulang)',g);await pg.evaluate(()=>document.getElementById('gver').scrollIntoView({block:'end'}));await sleep(300);await pg.screenshot({path:TMP+'/versi-hp-masuk-lama.png'});
  cap();await Promise.all([pg.waitForEvent('load'),pg.click('#gver [data-upd="go"]')]);await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1200);const g2=await gver(pg);cek('setelah Muat ulang menjadi terkini',g2==='Versi dipakai 0.5.47, terbaru 0.5.47 (terkini)',g2);await c.close()}
 console.log('4. Pita di dalam aplikasi, Setelan, Tentang');let b=447;
 for(const [nm,o] of [['HP 360 px terang',{}],['HP 360 px gelap',{gelap:true}],['laptop terang',{vp:{width:1366,height:768}}],['laptop gelap',{vp:{width:1366,height:768},gelap:true}]]){
  const {c,pg}=await buka(Object.assign({kerja:true},o));await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});
  const r0=await baruDicek(pg);cek(nm+': belum ada pita bila sudah terkini',r0&&r0.none&&!(await pg.$('#upd')),r0);
  // buat pekerjaan, ubah satu isian, lalu muat ulang SEBELUM simpan otomatis (0,8 detik) berjalan
  await pg.evaluate(()=>{HidroProyek.create({name:'Uji versi',meta:{data:'contoh'}})});await sleep(1500);
  await pg.waitForFunction(()=>!document.getElementById('boot')&&typeof LAST!=='undefined'&&LAST&&window.HidroProyek&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring')&&!document.getElementById('skel'),null,{timeout:120000});await sleep(1500);const id=await pg.evaluate(()=>HidroProyek.current().id);
  const lama='0.5.'+(b-400);b++;rilis(b,'0.5.'+(b-400));const baru='0.5.'+(b-400);await baruDicek(pg);await sleep(300);
  const p=await pg.evaluate(()=>{const u=document.querySelector('.updc'),t=u.querySelector('.updb').getBoundingClientRect(),r=u.getBoundingClientRect();return {t:u.innerText,h:t.height,kiri:r.left,kanan:r.right,w:innerWidth,potong:u.querySelector('span').getBoundingClientRect().bottom>r.bottom-6}});
  cek(nm+': pita menyebut versi baru dan yang dipakai',p.t.includes(`Versi baru ${baru} tersedia`)&&p.t.includes('Versi dipakai '+lama)&&p.t.includes('Muat ulang'),p.t);
  cek(nm+': pita muat di layar, tombol cukup besar',p.kiri>=0&&p.kanan<=p.w&&p.h>=40&&!p.potong,p);
  if(/terang/.test(nm))await pg.screenshot({path:TMP+`/versi-pita-${o.vp?'laptop':'hp'}.png`});
  await pg.evaluate(()=>{const x=document.createElement('button');x.dataset.ui='set';document.body.append(x);x.click();x.remove()});await sleep(700);
  const v=await pg.evaluate(()=>({v:(document.getElementById('vlok')||{}).textContent,apk:!!document.querySelector('[data-ui="apk"]')}));cek(nm+': kalimat versi di Setelan, unduh APK tetap ada',v.v===`Versi dipakai ${lama}, terbaru ${baru} (perlu dimuat ulang)`&&v.apk,v);
  if(/terang/.test(nm)){await pg.evaluate(()=>document.getElementById('vlok').scrollIntoView({block:'center'}));await pg.screenshot({path:TMP+`/versi-setelan-${o.vp?'laptop':'hp'}.png`})}
  await pg.evaluate(()=>document.querySelector('[data-ui="about"]').click());await sleep(700);const ab=await pg.evaluate(()=>(document.getElementById('abv')||{}).textContent);cek(nm+': kalimat versi di Tentang',ab===v.v,ab);
  cap();const sebelum=await pg.evaluate(()=>{const e=document.querySelector('#hyCN')||[...document.querySelectorAll('main :is(input[type=number],input.angka)[id]')].find(x=>x.value!=='');const nilai=String(+e.value+1);e.value=nilai;e.dispatchEvent(new Event('input',{bubbles:true}));return {id:e.id,nilai}});
  minta.length=0;await Promise.all([pg.waitForEvent('load',{timeout:60000}),pg.evaluate(()=>document.querySelector('.updb').click())]);
  cek(nm+': data yang disimpan browser diambil ulang dari server',minta.includes('/data/wayapu.js'),minta.slice(0,5));
  const h=await pg.evaluate(()=>document.querySelector('meta[name="versi-aplikasi"]').content);cek(nm+': halaman memakai versi baru setelah dimuat ulang',h===baru,h);
  const isi=await pg.evaluate(async([id,k])=>{const q=id?await HidroProyek.get(id):(await HidroProyek.list())[0];return q&&q.fields&&q.fields['#'+k]},[id,sebelum.id]);cek(nm+': isian terakhir tetap tersimpan',isi===sebelum.nilai,{isi,sebelum});
  await c.close()}
 console.log('5. APK');
 {const {c,pg}=await buka({apk:true,jauh:{build:b+1,version:'0.5.99',url:'https://example.com/a.apk'}});const g=await gver(pg);cek('kalimat APK lama',g===`Versi dipakai 0.5.${b-400}, terbaru 0.5.99 (perlu diperbarui)`,g);
  cek('APK tetap memakai tombol Unduh, bukan Muat ulang',await pg.evaluate(()=>!!document.querySelector('#gver [data-gupd]')&&!document.querySelector('#gver [data-upd]')));await c.close()}
 cek('tidak ada kesalahan JavaScript',!err.length,err.slice(0,3));
 await br.close();s.close();fs.rmSync(dir,{recursive:true,force:true});console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
