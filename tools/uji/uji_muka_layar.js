// Uji halaman muka (muka.js, langit.js) dan latar layar masuk di banyak ukuran layar: iPhone, tablet, HP Android, laptop, 2K, 4K.
// Mesin Chromium dan WebKit (pendekatan Safari iPhone/iPad). Ini emulasi ukuran layar, bukan perangkat asli.
// Diperiksa: tidak ada geser samping, judul dan tombol muat, tinggi tombol, tajam layar (piksel kanvas = ukuran CSS × DPR, batas 2),
// tata letak 2K/4K tidak kecil, transisi gulir dua arah, tombol Masuk/Buat akun membuka kotak masuk, latar timelapse di balik kotak,
// APK tanpa tombol Unduh APK, 4 bahasa, cerah/gelap, tanpa kata "gratis". Tangkapan layar: UJI_TMP/muka-layar/.
// Jalankan: node tools/uji/uji_muka_layar.js            (Chromium dan WebKit bila terpasang)
//           node tools/uji/uji_muka_layar.js chromium   (satu mesin)
const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const AKAR=path.join(__dirname,'..','..'),WWW=path.join(AKAR,'www'),OUT=path.join(require('./folder').TMP,'muka-layar');fs.mkdirSync(OUT,{recursive:true});
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,500))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.wasm':'application/wasm'};
const LAYAR=[
 // nama, lebar, tinggi, DPR, sentuh
 ['iphone-se',375,667,2,1],['iphone-14',390,844,3,1],['iphone-pro-max',430,932,3,1],
 ['ipad-mini',768,1024,2,1],['ipad-mini-datar',1024,768,2,1],['ipad-air',820,1180,2,1],['ipad-air-datar',1180,820,2,1],['ipad-pro',1024,1366,2,1],['ipad-pro-datar',1366,1024,2,1],
 ['android-360',360,800,3,1],['android-412',412,915,2.625,1],['android-datar',915,412,2.625,1],
 ['laptop',1440,900,1,0],['layar-2k',2560,1440,1,0],['layar-4k',3840,2160,1,0]];
(async()=>{
 const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(WWW,path.normalize(p));
  if(!f.startsWith(WWW)){r.writeHead(403);return r.end()}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${s.address().port}/index.html`;
 // tanpa kata "gratis" di teks yang tampil (kode sumber halaman muka dan kamus terjemahannya)
 for(const f of ['js/muka.js','js/i18n-muka.js','css/muka-isi.css'])cek(`${f}: tanpa kata "gratis"`,!/gratis/i.test(fs.readFileSync(path.join(WWW,f),'utf8')));
 // kalimat formal: setiap teks t('…') dan daftar LANGKAH/FITUR/NYAMAN punya terjemahan lengkap 3 bahasa; judul bagian memakai istilah teknis
 {const sumber=fs.readFileSync(path.join(WWW,'js/muka.js'),'utf8'),kamus={};require('vm').runInNewContext(fs.readFileSync(path.join(WWW,'js/i18n-muka.js'),'utf8'),{window:{HidroI18n:1},HidroI18n:{add:o=>Object.assign(kamus,o)}});
  const teks=[...sumber.matchAll(/\bt\('((?:\\.|[^'\\])+)'\)/g)].map(m=>m[1]);for(const n of ['LANGKAH','FITUR','NYAMAN']){const m=sumber.match(new RegExp('const '+n+'=(\\[[\\s\\S]*?\\]);\\n'));for(const x of require('vm').runInNewContext(m[1]))teks.push(...x.slice(1).flat())}
  const kurang=[...new Set(teks)].filter(x=>!(kamus[x]&&kamus[x].length===3&&kamus[x].every(Boolean))&&!/^(Hidrologi Nusantara)$/.test(x));
  cek(`kamus halaman muka lengkap 3 bahasa (${new Set(teks).size} teks)`,teks.length>90&&!kurang.length,kurang);
  cek('judul bagian formal: Cakupan analisis, Tahapan analisis hidrologi, Redaman banjir oleh waduk',['Cakupan analisis','Tahapan analisis hidrologi','Redaman banjir oleh waduk'].every(x=>teks.includes(x))&&!teks.includes('Yang bisa dikerjakan'))}
 const css=fs.readFileSync(path.join(WWW,'css/muka-isi.css'),'utf8');
 cek('zona aman poni/notch iPhone (env safe-area) dan 100svh dipakai',/safe-area-inset-top/.test(css)&&/safe-area-inset-bottom/.test(css)&&/100svh/.test(css)&&/viewport-fit=cover/.test(fs.readFileSync(path.join(WWW,'index.html'),'utf8')));
 const mesin=(process.argv[2]?[process.argv[2]]:['chromium','webkit']);const ringkas=[];
 for(const nm of mesin){let br;try{br=await pw[nm].launch()}catch(e){console.log(`· ${nm} tidak terpasang, dilewati: ${String(e.message).split('\n')[0]}`);continue}
  console.log(`== ${nm}`);
  const buka=async(o)=>{const c=await br.newContext({viewport:{width:o.w,height:o.h},deviceScaleFactor:o.dpr,hasTouch:!!o.sentuh,isMobile:nm==='chromium'&&!!o.sentuh&&o.w<1100,colorScheme:o.gelap?'dark':'light',reducedMotion:o.diam?'reduce':'no-preference'});
   await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
   // version.json tiruan agar tombol Unduh APK punya alamat berkas (seperti uji_ikon_login)
   const ver=JSON.stringify({build:7,version:'0.2.7',url:'https://github.com/x/rilis/releases/download/v/hidrologi-nusantara-ver0.2.7.apk'});
   await c.route('**/version.json*',r=>r.fulfill({contentType:'application/json',body:ver}));
   await c.route('https://aplikasi-hidrologi.web.app/**',r=>r.fulfill({contentType:'application/json',body:ver}));
   await c.addInitScript(([l,apk,baru])=>{// bahasa awal hanya sekali per tab: muat ulang karena ganti bahasa tidak boleh menimpa pilihan pengguna
    if(!sessionStorage.getItem('uji-bahasa-awal')){localStorage.setItem('hidro-bahasa',l);sessionStorage.setItem('uji-bahasa-awal','1')}if(!baru){localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')}localStorage.setItem('hidro-muka-uji','1');
    if(apk)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},[o.lang||'id',!!o.apk,!!o.baru]);
   const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));
   await pg.goto(U);await pg.waitForFunction(()=>{const m=document.getElementById('muka');return m&&!m.hidden&&m.dataset.siap&&!document.documentElement.classList.contains('booting')},null,{timeout:45000}).catch(()=>{});
   await sleep(o.diam?400:2200);return{c,pg,err}};
  const ukur=pg=>pg.evaluate(()=>{const m=document.getElementById('muka');if(!m||m.hidden)return null;const r=m.shadowRoot,q=s=>r.querySelector(s);
   const vw=m.clientWidth,kv=q('canvas'),h1=q('#judul'),wrap=q('.hin')||q('.wrap'),bt=[...r.querySelectorAll('.btn')].filter(b=>b.offsetParent&&!b.hidden);
   const luar=[...r.querySelectorAll('h1,h2,h3,p,.btn,.chip,.f,.e,.w,.steps li')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()).filter(b=>b.width&&(b.left<-1||b.right>vw+1)).length;
   const kb=kv&&kv.getBoundingClientRect(),fs=parseFloat(getComputedStyle(r.querySelector('.hero .lead')||h1).fontSize)*(parseFloat(getComputedStyle(wrap).zoom)||1);
   return{vw,geser:m.scrollWidth-m.clientWidth,luar,h1:h1&&h1.getBoundingClientRect().right<=vw+1,kanvas:kv?{w:kv.width,h:kv.height,cw:Math.round(kb.width),ch:Math.round(kb.height),mutu:window.HNLangit&&HNLangit.mutu?HNLangit.mutu():1}:null,
    dpr:devicePixelRatio,btnMin:bt.length?Math.min(...bt.map(b=>b.getBoundingClientRect().height*(parseFloat(getComputedStyle(b.closest('.hin,.wrap,.nav')||b).zoom)||1))):0,
    lebarIsi:wrap?Math.round(wrap.getBoundingClientRect().width):0,huruf:fs,apk:!!(q('#mkApk')&&!q('#mkApk').hidden),gratis:/gratis/i.test(r.textContent)}});
  for(const [n,w,h,dpr,sentuh] of LAYAR){const {c,pg,err}=await buka({w,h,dpr,sentuh});const u=await ukur(pg);
   if(!u){cek(`${nm} ${n} ${w}×${h}: halaman muka tampil`,false,err);await c.close();continue}
   const batas=Math.min(dpr,2),kw=u.kanvas&&u.kanvas.w/u.kanvas.cw;
   cek(`${nm} ${n} ${w}×${h} @${dpr}x: tanpa geser samping, semua blok di dalam layar, judul muat`,u.geser<=1&&!u.luar&&u.h1,u);
   cek(`${nm} ${n}: tombol ≥ 44 px, teks utama ≥ 16 px`,u.btnMin>=44&&u.huruf>=16,{btn:u.btnMin,huruf:u.huruf});
   // mutu turun sendiri hanya bila perangkat tidak sanggup (mesin CI tanpa GPU sering begitu); di HP yang lancar mutu tetap 1
   cek(`${nm} ${n}: kanvas tajam (piksel = CSS × ${batas} × mutu ${u.kanvas?u.kanvas.mutu.toFixed(2):'-'}${w*h*batas*batas>8.3e6?', dibatasi 8,3 MP':''})`,!!u.kanvas&&u.kanvas.mutu>=.5&&kw>=Math.min(batas,Math.sqrt(8.3e6/(u.kanvas.cw*u.kanvas.ch)))*u.kanvas.mutu*.98&&kw<=batas*1.02,u.kanvas);
   if(w>=2560)cek(`${nm} ${n}: tata letak ikut membesar (isi ≥ ${w>=3840?2000:1500} px, teks ≥ ${w>=3840?26:20} px)`,u.lebarIsi>=(w>=3840?2000:1500)&&u.huruf>=(w>=3840?26:20),{isi:u.lebarIsi,huruf:u.huruf});
   cek(`${nm} ${n}: website memberi tombol Unduh APK, tanpa kata gratis`,u.apk&&!u.gratis,u);
   // HP: tulisan pembuka naik mendekati kop (± setengah jarak lama), tinggi latar tetap seperti tanpa kenaikan
   if(w<=760){const j=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot,b=s=>r.querySelector(s).getBoundingClientRect(),t=r.querySelector('.htext'),u=()=>[b('.kick').top-b('header').bottom,b('.hero').height,b('.stats').top],a=u();t.style.margin='0';const l=u();t.style.margin='';return{a,l}});
    cek(`${nm} ${n}: tulisan pembuka ${j.a[0].toFixed(0)} px di bawah kop (semula ${j.l[0].toFixed(0)}), latar dan angka tidak bergeser`,j.a[0]>=20&&j.a[0]<=36&&Math.abs(j.a[1]-j.l[1])<.5&&Math.abs(j.a[2]-j.l[2])<.5,j)}
   await pg.screenshot({path:path.join(OUT,`${nm}-${n}-1-atas.png`)});
   // gulir turun ke fitur dan akhir, lalu naik lagi: elemen muncul dua arah
   const g=await pg.evaluate(async()=>{const m=document.getElementById('muka'),r=m.shadowRoot,t=ms=>new Promise(x=>setTimeout(x,ms));const f=r.querySelector('#fitur')||r.querySelector('.fgrid');
    m.scrollTop=f.offsetTop;await t(900);const turun=r.querySelectorAll('.rv.in').length;m.scrollTop=m.scrollHeight;await t(1100);const malam=+getComputedStyle(r.getElementById('akhir')).getPropertyValue('--malam')||0,naik=r.getElementById('naik').classList.contains('ada');
    const lj=r.querySelector('.lajug');m.scrollTop=lj.getBoundingClientRect().top+m.scrollTop-80;await t(1200);const laju=lj.classList.contains('in');m.scrollTop=f.offsetTop;await t(900);const balik=r.querySelectorAll('.rv.in').length;m.scrollTop=0;await t(700);return{turun,malam,naik,balik,laju,atas:m.scrollTop}});
   if(n==='laptop'||n==='iphone-14'||n==='ipad-air'||n==='layar-4k'){
    await pg.evaluate(()=>{const m=document.getElementById('muka'),lj=m.shadowRoot.querySelector('.lajug');m.scrollTop=lj.getBoundingClientRect().top+m.scrollTop-60});await sleep(3200);await pg.screenshot({path:path.join(OUT,`${nm}-${n}-2b-laju.png`)});
    await pg.evaluate(()=>{const m=document.getElementById('muka');m.scrollTop=(m.shadowRoot.querySelector('#fitur')||m.shadowRoot.querySelector('.fgrid')).offsetTop});await sleep(1000);await pg.screenshot({path:path.join(OUT,`${nm}-${n}-2-fitur.png`)});
    await pg.evaluate(()=>{const m=document.getElementById('muka');m.scrollTop=m.scrollHeight});await sleep(1200);await pg.screenshot({path:path.join(OUT,`${nm}-${n}-3-akhir.png`)});
    await pg.evaluate(()=>{document.getElementById('muka').scrollTop=0});await sleep(700)}
   cek(`${nm} ${n}: transisi gulir dua arah (turun muncul, naik muncul lagi), animasi laju banjir berjalan, akhir senja ke malam, tombol ke atas`,g.turun>0&&g.balik>0&&g.laju&&g.malam>.5&&g.naik,g);
   // fps kasar (hanya dicatat; mesin CI tanpa GPU lebih lambat dari HP)
   const fps=await pg.evaluate(()=>new Promise(ok=>{let n=0;const t0=performance.now();const f=t=>{n++;if(t-t0<2000)requestAnimationFrame(f);else ok(Math.round(n*1000/(t-t0)))};requestAnimationFrame(f)}));
   // Masuk: halaman muka tertutup, kotak masuk di atas langit yang sama
   // dari akhir halaman (sesudah parallax hero berjalan) ke Buat akun: langit di layar masuk harus menutup layar penuh, tanpa geser
   await pg.evaluate(()=>{const m=document.getElementById('muka');m.scrollTop=m.scrollHeight});await sleep(600);
   await pg.evaluate(()=>{const b=[...document.getElementById('muka').shadowRoot.querySelectorAll('[data-mk="up"]')];b[b.length-1].click()});await sleep(900);
   const lt=async()=>pg.evaluate(()=>{const kv=document.querySelector('#gate canvas');if(!kv)return null;const r=kv.getBoundingClientRect(),t=getComputedStyle(kv).transform;return{atas:Math.round(r.top),tinggi:Math.round(r.height),lebar:Math.round(r.width),vh:innerHeight,vw:innerWidth,t}});
   const l1=await lt();await pg.evaluate(()=>{const g=document.getElementById('gate');g.scrollTop=g.scrollHeight});await sleep(400);const l2=await lt();
   const penuh=x=>x&&Math.abs(x.atas)<=1&&x.tinggi>=x.vh-1&&x.lebar>=x.vw-1&&(x.t==='none'||x.t==='matrix(1, 0, 0, 1, 0, 0)');
   cek(`${nm} ${n}: Buat akun dari akhir halaman: langit menutup layar penuh dan diam saat kotak digulir`,penuh(l1)&&penuh(l2),{l1,l2});
   await pg.evaluate(()=>{const g=document.getElementById('gate');g.scrollTop=0});
   await pg.evaluate(()=>document.querySelector('#gkembali').click());await sleep(500);
   await pg.evaluate(()=>document.getElementById('muka').shadowRoot.querySelector('[data-mk="in"]').click());await sleep(900);
   const m2=await pg.evaluate(()=>{const g=document.getElementById('gate'),kv=g.querySelector('canvas'),card=g.querySelector('.gcard').getBoundingClientRect(),kb=document.getElementById('gkembali');
    return{muka:!document.getElementById('muka').hidden,latar:g.classList.contains('hn-latar'),kanvas:!!kv&&kv.getBoundingClientRect().width>=innerWidth-1,form:!!document.getElementById('gform'),
     kartu:card.left>=-1&&card.right<=innerWidth+1&&card.width>200,kembali:!!kb&&!kb.hidden&&kb.getBoundingClientRect().width>0,tumpang:!!kb&&kb.getBoundingClientRect().bottom>card.top+1,lebih:g.scrollHeight-g.clientHeight,geser:document.documentElement.scrollWidth-innerWidth}});
   cek(`${nm} ${n}: Masuk membuka kotak masuk, latar timelapse di baliknya, tombol Halaman muka di atas kotak (tidak menutupi)`,!m2.muka&&m2.latar&&m2.kanvas&&m2.form&&m2.kartu&&m2.kembali&&!m2.tumpang&&m2.geser<=1,m2);
   await pg.screenshot({path:path.join(OUT,`${nm}-${n}-4-masuk.png`)});
   if(w<600&&sentuh)cek(`${nm} ${n}: kotak masuk muat satu layar tanpa digulir (lebih ${m2.lebih} px)`,h<900||m2.lebih<=1,{lebih:m2.lebih,h});
   ringkas.push(`${nm} ${n} ${w}×${h}@${dpr}x: kanvas ${u.kanvas.w}×${u.kanvas.h} (${(kw).toFixed(2)}×), ${fps} fps`);
   cek(`${nm} ${n}: tanpa galat skrip`,!err.length,err);await c.close()}
  // gelap, APK, gerak dikurangi, 4 bahasa
  {const {c,pg,err}=await buka({w:390,h:844,dpr:3,sentuh:1,gelap:1});const t=await pg.evaluate(()=>{const m=document.getElementById('muka');return getComputedStyle(m.shadowRoot.querySelector('.mk')||m.shadowRoot.firstElementChild).color});
   await pg.evaluate(()=>{const m=document.getElementById('muka');m.scrollTop=(m.shadowRoot.querySelector('#fitur')||m.shadowRoot.querySelector('.fgrid')).offsetTop});await sleep(1000);await pg.screenshot({path:path.join(OUT,`${nm}-gelap-fitur.png`)});
   cek(`${nm} tema gelap: teks terang`,/rgb\((2[0-4]\d|25[0-5]|1[6-9]\d)/.test(t),t);cek(`${nm} tema gelap: tanpa galat`,!err.length,err);await c.close()}
  {const {c,pg,err}=await buka({w:412,h:915,dpr:2.625,sentuh:1,apk:1});const u=await ukur(pg);
   const a=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot;return{unduh:!!r.querySelector('#mkApk'),teks:/Anda sedang menggunakan aplikasi Android/.test(r.textContent),web:!!r.querySelector('[data-gweb]')}});
   cek(`${nm} APK 412×915: tanpa tombol Unduh APK, ada keterangan aplikasi Android dan tombol versi website`,u&&!u.apk&&!a.unduh&&a.teks&&a.web&&u.geser<=1,{u,a});
   await pg.screenshot({path:path.join(OUT,`${nm}-apk-atas.png`)});cek(`${nm} APK: tanpa galat`,!err.length,err);await c.close()}
  // layar kunci (akun tersimpan) di HP: tombol Halaman muka ada, halaman muka terbuka lewat tombol itu, Masuk kembali ke layar kunci
  {const {c,pg,err}=await buka({w:390,h:844,dpr:3,sentuh:1});await sleep(800);
   const k=await pg.evaluate(async()=>{const t=ms=>new Promise(x=>setTimeout(x,ms)),m=()=>{const h=document.getElementById('muka');return !!h&&!h.hidden},kb=()=>{const b=document.getElementById('gkembali');return !!b&&!b.hidden&&b.getBoundingClientRect().width>0};
    document.getElementById('gbody').innerHTML='<div class="glock"><b>Uji</b><button type="button" class="gbtn" data-g="buka">Buka</button></div>';await t(500);
    const awal={muka:m(),tombol:kb()};document.getElementById('gkembali').click();await t(700);const kembali=m();
    document.getElementById('muka').shadowRoot.querySelector('[data-mk="in"]').click();await t(700);return{awal,kembali,masuk:{muka:m(),kunci:!!document.querySelector('#gbody .glock'),tombol:kb()}}});
   cek(`${nm} layar kunci HP 390×844: tombol Halaman muka tampil, membuka halaman muka, Masuk kembali ke layar kunci`,!k.awal.muka&&k.awal.tombol&&k.kembali&&!k.masuk.muka&&k.masuk.kunci&&k.masuk.tombol,k);
   await pg.screenshot({path:path.join(OUT,`${nm}-kunci-hp.png`)});cek(`${nm} layar kunci HP: tanpa galat`,!err.length,err);await c.close()}
  // kehalusan di HP Android (hanya dicatat): CPU diperlambat 4x, jarak antarbingkai saat digulir, saat diam di peta laju banjir, dan di hero
  if(nm==='chromium'){const {c,pg,err}=await buka({w:412,h:915,dpr:2.625,sentuh:1});await sleep(3000);
   const bk=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot,k=r.querySelector('#judul .kata');return k?getComputedStyle(k).overflow:'-'});
   cek(`${nm} judul hero: kotak kata tidak memotong bayangan sesudah tampil`,bk==='visible',bk);const cdp=await c.newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   const halus=async md=>pg.evaluate(async md=>{const m=document.getElementById('muka'),r=m.shadowRoot,t=ms=>new Promise(x=>setTimeout(x,ms));
    if(md==='laju'){const lj=r.querySelector('.lajug');m.scrollTop=lj.getBoundingClientRect().top+m.scrollTop-60;await t(1500)}else{m.scrollTop=0;await t(1200)}
    let lt=0;const po=new PerformanceObserver(l=>l.getEntries().forEach(e=>lt+=e.duration));try{po.observe({type:'longtask'})}catch(_){}
    const d=[],dur=md==='gulir'?6000:4000,H=m.scrollHeight-m.clientHeight;let last=performance.now();const t0=last;
    await new Promise(ok=>{const f=now=>{d.push(now-last);last=now;if(md==='gulir')m.scrollTop=H*Math.min(1,(now-t0)/dur);if(now-t0<dur)requestAnimationFrame(f);else ok()};requestAnimationFrame(f)});
    po.disconnect();d.shift();const s=[...d].sort((a,b)=>a-b),q=k=>s[Math.min(s.length-1,Math.floor(s.length*k))];
    return `${md}: ${(d.length*1000/dur).toFixed(1)} bingkai/dtk, median ${q(.5).toFixed(0)} ms, p95 ${q(.95).toFixed(0)} ms, ${d.filter(x=>x>50).length} bingkai >50 ms, tugas panjang ${Math.round(lt)} ms`},md);
   const lp=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot,a=r.querySelector('.adegan.dasar').getBoundingClientRect(),b=r.querySelector('.adegan.lapis').getBoundingClientRect();return{dx:Math.abs(a.left-b.left)+Math.abs(a.top-b.top),dw:Math.abs(a.width-b.width)+Math.abs(a.height-b.height),w:a.width}});
   cek(`${nm} peta laju banjir: lapis atas tepat menutup lapis dasar`,lp.w>200&&lp.dx<1&&lp.dw<1,lp);
   const hasil=[];for(const md of ['hero','gulir','laju'])hasil.push(await halus(md));
   const pk=await pg.evaluate(()=>{const m=document.getElementById('muka'),r=m.shadowRoot,cv=r.querySelector('.adg .lajukv');let isi=0;
    if(cv){const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;for(let i=3;i<d.length;i+=16)if(d[i]>8)isi++}
    return{kanvas:!!cv,isi,svgSembunyi:!!r.querySelector('.adg.kv'),sd:m.classList.contains('sd')}});
   cek(`${nm} peta laju banjir: partikel digambar di kanvas sendiri, gulir judul lewat garis waktu peramban`,pk.kanvas&&pk.isi>20&&pk.svgSembunyi&&pk.sd,pk);ringkas.push('kehalusan android-412 (CPU 4x): '+hasil.join(' | '));console.log('  kehalusan android-412 (CPU 4x):\n   '+hasil.join('\n   '));
   cek(`${nm} kehalusan HP: tanpa galat`,!err.length,err);await c.close()}
  // pengunjung baru (belum pernah membuka, tanpa sesi): yang pertama tampil adalah halaman muka, bukan slide pengenalan
  {const {c,pg,err}=await buka({w:390,h:844,dpr:3,sentuh:1,baru:1});await sleep(1500);
   const p=await pg.evaluate(()=>{const m=document.getElementById('muka'),b=document.getElementById('boot');return{muka:!!m&&!m.hidden&&getComputedStyle(m).visibility==='visible',kenal:!!document.getElementById('kenal'),boot:!!b&&!b.classList.contains('off')}});
   cek(`${nm} pengunjung baru: halaman muka tampil pertama, tanpa slide pengenalan di atasnya`,p.muka&&!p.kenal,p);
   cek(`${nm} pengunjung baru: tanpa galat`,!err.length,err);await c.close()}
  {const {c,pg,err}=await buka({w:360,h:800,dpr:3,sentuh:1});
   const k=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot,b=r.querySelector('[data-bhs]'),m=r.querySelector('.bhsmenu'),nav=r.querySelector('.nav');b.click();
    const bb=b.getBoundingClientRect(),mb=m.getBoundingClientRect();return{ada:!!b,buka:!m.hidden,pilihan:m.querySelectorAll('[data-lang]').length,muat:nav.scrollWidth<=nav.clientWidth+1&&bb.right<=innerWidth,menu:mb.left>=0&&mb.right<=innerWidth+1}});
   cek(`${nm} pilihan bahasa di kepala halaman muka (360 px): ada, terbuka, 4 bahasa, muat di layar`,k.ada&&k.buka&&k.pilihan===4&&k.muat&&k.menu,k);
   await Promise.all([pg.waitForEvent('load'),pg.evaluate(()=>document.getElementById('muka').shadowRoot.querySelector('.bhsmenu [data-lang="ja"]').click())]).catch(()=>{});
   await pg.waitForFunction(()=>{const m=document.getElementById('muka');return m&&!m.hidden&&m.dataset.siap},null,{timeout:45000}).catch(()=>{});await sleep(1500);
   const j=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot;return{judul:r.querySelector('#judul').textContent.replace(/\s+/g,' ').includes('衛星雨量の解析から'),kode:r.querySelector('[data-bhs] span').textContent,lang:HidroI18n.lang}});
   await pg.evaluate(()=>document.getElementById('muka').shadowRoot.querySelector('[data-mk="up"]').click());await sleep(800);
   const chip=await pg.evaluate(()=>{const b=document.querySelector('#glang [data-lang="ja"]');return!!b&&b.classList.contains('on')});
   await Promise.all([pg.waitForEvent('load'),pg.evaluate(()=>document.querySelector('#glang [data-lang="en"]').click())]).catch(()=>{});
   await pg.waitForFunction(()=>document.getElementById('gform')&&!document.documentElement.classList.contains('booting'),null,{timeout:45000}).catch(()=>{});await sleep(1500);
   const sesudah=await pg.evaluate(()=>{const m=document.getElementById('muka');return{muka:!!m&&!m.hidden,daftar:!!document.getElementById('gnm'),lang:HidroI18n.lang}});
   cek(`${nm} ganti bahasa di halaman muka ke 日本語: halaman muka dan kotak masuk ikut 日本語`,j.judul&&j.kode==='日本語'&&j.lang==='ja'&&chip,{j,chip});
   cek(`${nm} ganti bahasa di kotak masuk (Daftar): tetap di kotak Daftar sesudah dimuat ulang, bahasa EN`,!sesudah.muka&&sesudah.daftar&&sesudah.lang==='en',sesudah);
   cek(`${nm} pilihan bahasa: tanpa galat`,!err.length,err);await c.close()}
  {const {c,pg,err}=await buka({w:390,h:844,dpr:3,sentuh:1,diam:1});const d=await pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot;return{kata:r.querySelectorAll('.kata').length,tersembunyi:[...r.querySelectorAll('p,h2,.f')].filter(e=>e.offsetParent&&+getComputedStyle(e).opacity<.9).length}});
   cek(`${nm} gerak dikurangi: tanpa animasi huruf, semua teks langsung terlihat`,d.kata===0&&d.tersembunyi===0,d);cek(`${nm} gerak dikurangi: tanpa galat`,!err.length,err);await c.close()}
  for(const [lang,kata] of [['en','From satellite rainfall analysis to'],['zh','从卫星降雨分析到'],['ja','衛星雨量の解析から']]){const {c,pg,err}=await buka({w:360,h:800,dpr:3,sentuh:1,lang});const u=await ukur(pg);
   const t=await pg.evaluate(k=>{const r=document.getElementById('muka').shadowRoot;return{judul:r.querySelector('#judul').textContent.replace(/\s+/g,' ').includes(k),sisa:/hujan satelit|Cakupan analisis|Tahapan analisis|Redaman banjir|Alur kerja|Buat akun|Saya sudah punya akun/.test(r.textContent)}},kata);
   cek(`${nm} ${lang} 360 px: diterjemahkan, tanpa sisa teks Indonesia, tanpa geser samping`,u&&t.judul&&!t.sisa&&u.geser<=1&&!u.luar,{u,t});
   if(lang==='ja')await pg.screenshot({path:path.join(OUT,`${nm}-ja-atas.png`)});cek(`${nm} ${lang}: tanpa galat`,!err.length,err);await c.close()}
  await br.close()}
 s.close();console.log('Ringkasan ukuran yang diuji:\n  '+ringkas.join('\n  '));console.log(`Tangkapan layar: ${OUT}`);
 console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
