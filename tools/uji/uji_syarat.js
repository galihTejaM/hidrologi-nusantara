// Uji halaman Syarat dan Ketentuan (www/syarat/, dibangun tools/i18n/bangun_syarat.js) dan tautannya di halaman muka, formulir Daftar,
// serta Tentang aplikasi. Butuh server www di 8790 (npm test menyalakannya sendiri).
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const S=require('../i18n/bangun_syarat'),WWW=path.join(__dirname,'..','..','www'),OUT=path.join(require('./folder').TMP,'syarat');fs.mkdirSync(OUT,{recursive:true});
const U=process.env.UJI_URL||'http://127.0.0.1:8790';let ok=0,gagal=0;
const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,600))};
const semua=Object.entries(S.N),bentuk=n=>JSON.stringify([n.tabel[2].length,n.bagian.map(b=>[b[1].map(x=>Array.isArray(x)?x[1].length:0),!!b[2]])]);
(async()=>{
 const peta=fs.readFileSync(path.join(WWW,'sitemap.xml'),'utf8');
 for(const [k,n] of semua){const h=fs.readFileSync(path.join(WWW,'syarat',n.berkas),'utf8'),url=(h.match(/rel="canonical" href="([^"]+)"/)||[])[1];
  cek(`${k}: berkas sama dengan naskah di bangun_syarat.js`,h===S.halaman(n));
  cek(`${k}: 17 bagian, susunan butir sama dengan versi Indonesia`,n.bagian.length===17&&bentuk(n)===bentuk(S.N.id));
  cek(`${k}: rujukan bagian 4 dan 17, email, canonical ada di sitemap`,h.includes('href="#b4"')&&h.includes('href="#b17"')&&h.includes('mailto:'+S.EMAIL)&&peta.includes(`<loc>${url}</loc>`),url);
  cek(`${k}: tanpa kata "gratis" dan tanpa data yang belum diisi`,!/gratis|free of charge|for free|免费|無料|perlu dilengkapi/i.test(h))}
 // huruf besar-kecil: setiap judul dan butir versi Indonesia dan Inggris diawali huruf besar; judul butir memakai huruf besar tiap kata
 const KECIL=/^(dan|atau|yang|pada|dari|di|ke|untuk|and|or|of|the|to|for|on|in)$/;
 for(const k of ['id','en']){const n=S.N[k],rata=n.bagian.flatMap(b=>b[1].flat(2)),jd=[...n.bagian.map(b=>b[0]),...rata.flatMap(x=>(x.match(/\*\*(.+?)\*\*/)||[]).slice(1))];
  const salah=[...rata.filter(x=>!/^(\*\*)?[A-Z]/.test(x)||/[;,]$|; \w+$/.test(x)),...jd.filter(x=>x.split(/[ -]/).some((w,i)=>!/^[A-Z]/.test(w)&&!(i&&KECIL.test(w))))];
  cek(`${k}: huruf besar di awal ${rata.length} butir dan tiap kata ${jd.length} judul`,!salah.length,salah)}
 const br=await chromium.launch();
 for(const [n,w,hh] of [['hp',360,800],['laptop',1366,768]])for(const tema of ['light','dark'])for(const [k,s] of semua){
  const c=await br.newContext({viewport:{width:w,height:hh},hasTouch:w<500,colorScheme:tema}),pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));pg.on('requestfailed',r=>err.push(r.url()));
  await pg.goto(`${U}/syarat/${s.berkas}`);await pg.evaluate(()=>{document.querySelector('details').open=true;return document.fonts.ready});
  const u=await pg.evaluate(()=>{const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),lum=c=>{const a=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
   const latar=e=>{for(;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b.length===3||b[3]===1)return b}return[255,255,255]};let min=99,di='';
   document.querySelectorAll('body *').forEach(e=>{if(![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())||!e.getClientRects().length)return;const a=lum(rgb(getComputedStyle(e).color).slice(0,3)),b=lum(latar(e).slice(0,3)),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<min){min=r;di=e.textContent.slice(0,40)}});
   return{geser:document.documentElement.scrollWidth-innerWidth,min,di,rata:getComputedStyle(document.querySelector('main ol:not(.isi) li')).textAlign,kecil:[...document.querySelectorAll('.bhs a,.isi a,summary,header a')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent)}});
  cek(`${k} ${n} ${tema}: tanpa geser samping, kontras ≥ 4,5 (${u.min.toFixed(1)}), rata kiri-kanan, sasaran sentuh ≥ 44 px`,u.geser<=0&&u.min>=4.5&&u.rata==='justify'&&!u.kecil.length&&!err.length,{...u,err});
  await pg.evaluate(()=>{document.querySelector('details').open=false});await pg.screenshot({path:path.join(OUT,`${k}-${n}-${tema}.png`),fullPage:true});await c.close()}
 // tautan di aplikasi, 4 bahasa: website memakai alamat sendiri, APK memakai alamat resmi
 for(const [k,s] of semua)for(const apk of [false,true]){
  const c=await br.newContext({viewport:{width:360,height:800},hasTouch:true}),pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
  await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await c.addInitScript(([k,apk])=>{for(const [a,b] of [['hidro-bahasa',k],['hidro-kenal','1'],['hidro-kenal-baru','9999'],['hidro-muka-uji','1']])localStorage.setItem(a,b);
   if(apk)window.__apk=1},[k,apk]);
  await pg.goto(U+'/index.html');await pg.waitForFunction(()=>{const m=document.getElementById('muka');return m&&!m.hidden&&m.shadowRoot},null,{timeout:30000});
  const alamat=(apk?'https://hidrologinusantara.my.id/':'')+'syarat/'+(k==='id'?'':s.berkas);
  const muka=await pg.evaluate(()=>{const a=document.getElementById('muka').shadowRoot.querySelector('footer .syr');return[a.getAttribute('href'),a.textContent,a.getBoundingClientRect().height]});
  if(apk){const h=await pg.evaluate(()=>{const lama=window.Capacitor;window.Capacitor={isNativePlatform:()=>true};const h=HidroI18n.syarat();window.Capacitor=lama;return h});cek(`${k} APK: tautan memakai alamat resmi`,h===alamat,h);await c.close();continue}
  cek(`${k}: tautan di kaki halaman muka`,muka[0]===alamat&&muka[1]===s.judul&&muka[2]>=44,muka);
  await pg.evaluate(()=>document.getElementById('muka').shadowRoot.querySelector('[data-mk="up"]').click());await pg.waitForSelector('#gform .gsyr a',{timeout:15000});
  await pg.fill('#gem','uji@contoh.id');
  const [baru]=await Promise.all([c.waitForEvent('page'),pg.click('#gform .gsyr a')]);await baru.waitForLoadState();
  cek(`${k}: tautan di formulir Daftar membuka halaman bahasa itu, isian tetap ada`,new URL(baru.url()).pathname==='/'+alamat&&await baru.textContent('h1')===s.judul&&await pg.inputValue('#gem')==='uji@contoh.id',baru.url());await baru.close();
  const d=await pg.evaluate(()=>{const g=document.querySelector('.gsyr'),b=document.getElementById('gsub');g.scrollIntoView({block:'center'});return[g.getBoundingClientRect().bottom<=b.getBoundingClientRect().top,document.documentElement.scrollWidth-innerWidth]});
  await pg.screenshot({path:path.join(OUT,`daftar-${k}.png`)});
  await pg.click('#gate [data-g="in"]');cek(`${k}: kalimat persetujuan di atas tombol Buat akun, tidak ada di tab Masuk`,d[0]&&d[1]<=0&&!await pg.$('.gsyr')&&!err.length,{d,err});
  await c.close()}
 {const c=await br.newContext({viewport:{width:360,height:800},hasTouch:true}),pg=await c.newPage();await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await c.addInitScript(()=>{for(const [a,b] of [['hidro-bahasa','id'],['hidro-kenal','1'],['hidro-kenal-baru','9999']])localStorage.setItem(a,b)});
  await pg.goto(U+'/index.html');await pg.waitForFunction(()=>window.HidroUI&&HidroUI.sheet&&!document.getElementById('boot')?.offsetParent,null,{timeout:60000});
  await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.ui='about';document.body.append(b);b.click();b.remove()});await pg.waitForSelector('#sheet a[href="syarat/"]',{timeout:15000});await pg.waitForTimeout(2500);
  cek('Tentang aplikasi: tautan Syarat dan Ketentuan',(await pg.textContent('#sheet a[href="syarat/"]')).startsWith('Syarat dan Ketentuan'));await pg.screenshot({path:path.join(OUT,'tentang.png')});await c.close()}
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal. Tangkapan: ${OUT}`);process.exit(gagal?1:0)})();
