// Uji bagian lipat "Sumber dan lisensi" di Tentang aplikasi (sumber-lisensi.js): semua pustaka di www/lib dan layanan peta/data di kode tercantum,
// kalimat sumber yang diwajibkan ada, 4 bahasa lengkap, HP 360 px dan laptop, terang dan gelap, tampilan Original dan Timbul. Butuh server www di 8790.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const WWW=path.join(__dirname,'..','..','www'),OUT=path.join(require('./folder').TMP,'sumber-lisensi');fs.mkdirSync(OUT,{recursive:true});
const U=process.env.UJI_URL||'http://127.0.0.1:8790';let ok=0,gagal=0;
const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,700))};
const LIB={firebase:'Firebase JavaScript SDK',font:'Plus Jakarta Sans',maplibre:'MapLibre GL JS',leaflet:'Leaflet',xlsx:'SheetJS',exceljs:'ExcelJS'};
// alamat layanan di kode → nama butir; null = bukan sumber peta atau data (layanan milik sendiri, akun, tautan biasa, nama skema XML, simpanan)
const HOST={'tile.openstreetmap.org':'OpenStreetMap','tile.opentopomap.org':'OpenTopoMap','tiles.maps.eox.at':'EOX::Maps','cloudless.eox.at':'EOxCloudless 2024','server.arcgisonline.com':'Esri World Imagery, World Topographic Map',
 's3.amazonaws.com':'Terrain Tiles','registry.opendata.aws':'Terrain Tiles','sentinel-cogs.s3.us-west-2.amazonaws.com':'Sentinel-2 L2A','copernicus-dem-30m.s3.amazonaws.com':'Copernicus DEM GLO-30','esa-worldcover.s3.eu-central-1.amazonaws.com':'ESA WorldCover 2021',
 'titiler.terrascope.be':'ESA WorldCover 2021','api.giovanni.earthdata.nasa.gov':'GPM IMERG V07','api.bmkg.go.id':'BMKG','api.open-meteo.com':'Open-Meteo','doi.org':null,'wa.me':null,'www.linkedin.com':null,'linkedin.com':null,'hidrologinusantara.my.id':null,
 'aplikasi-hidrologi.web.app':null,'github.com':null,'console.firebase.google.com':null,'api.hostlinku.com':null};
(async()=>{
 const js=[...fs.readdirSync(path.join(WWW,'js')).filter(f=>f.endsWith('.js')&&!/^(i18n|sumber-lisensi)/.test(f)).map(f=>path.join(WWW,'js',f)),...fs.readdirSync(path.join(WWW,'..','server/hujan-worker/src')).map(f=>path.join(WWW,'..','server/hujan-worker/src',f))];
 const host=new Set(js.flatMap(f=>[...fs.readFileSync(f,'utf8').matchAll(/https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/g)].map(m=>m[1])).filter(h=>!/workers\.dev$|googleapis\.com$|securetoken|\.simpanan$|\.asisten$/.test(h)));
 const br=await chromium.launch(),buka=async(w,h,tema,bhs,timbul)=>{const c=await br.newContext({viewport:{width:w,height:h},hasTouch:w<500,colorScheme:tema,deviceScaleFactor:2}),pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await c.addInitScript(([b,t])=>{for(const [a,v] of [['hidro-bahasa',b],['hidro-kenal','1'],['hidro-kenal-baru','9999'],['hidro-gaya',t?'timbul':'original']])localStorage.setItem(a,v)},[bhs,timbul]);
  await pg.goto(U+'/index.html');await pg.waitForFunction(()=>window.HidroUI&&HidroUI.sheet&&!document.getElementById('boot')?.offsetParent,null,{timeout:60000});
  await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.ui='about';document.body.append(b);b.click();b.remove()});await pg.waitForSelector('#sheet .sbl');await pg.waitForTimeout(700);return{c,pg,err}};
 {const {c,pg}=await buka(360,800,'light','id');const K=await pg.evaluate(()=>HidroSumber.KELOMPOK),nama=K.flatMap(k=>k[1].map(b=>b[0])),teks=K.flatMap(k=>k[1].map(b=>b[2])).join('\n');
  const lib=[...new Set(fs.readdirSync(path.join(WWW,'lib')).map(f=>f.split('.')[0]))],kurang=lib.filter(f=>!nama.includes(LIB[f]));cek(`${lib.length} pustaka di www/lib tercantum`,!kurang.length,kurang);
  const dep=Object.keys(require('../../package.json').dependencies).filter(d=>!d.startsWith('@capacitor/')&&!nama.includes(d.split('/')[1]));cek('plugin Android di package.json tercantum',!dep.length,dep);
  const asing=[...host].filter(h=>!(h in HOST)||HOST[h]&&!nama.includes(HOST[h]));cek(`${host.size} alamat luar di kode dikenal dan sumbernya tercantum`,!asing.length,asing);
  for(const s of ['EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)','provided under COPERNICUS by the European Union and ESA; all rights reserved','do not incur any liability','© ESA WorldCover project 2021','© OpenStreetMap contributors','opentopomap.org'])cek('kalimat wajib: '+s.slice(0,50),teks.includes(s));
  cek('semua tautan https',K.every(k=>k[1].every(b=>!b[4]||/^https:\/\//.test(b[4]))));
  cek('terlipat saat dibuka, satu kalimat inti tampil',await pg.evaluate(()=>{const d=document.querySelector('#sheet .sbl');return!d.open&&d.querySelector('summary b').getClientRects().length>0&&!d.querySelector('li').checkVisibility({contentVisibilityAuto:true})}));
  await pg.waitForTimeout(1500);await pg.locator('#sheet .sbl').scrollIntoViewIfNeeded();await pg.screenshot({path:path.join(OUT,'terlipat-hp.png')});
  await pg.click('#sheet .sbl summary');cek('terbuka saat diketuk',await pg.evaluate(()=>document.querySelector('#sheet .sbl').open));
  const [baru]=await Promise.all([c.waitForEvent('page'),pg.click('#sheet .sbl li a')]);cek('tautan lisensi membuka halaman sendiri, lembar Tentang tetap ada',!!baru&&await pg.isVisible('#sheet .sbl'));await c.close()}
 for(const bhs of ['en','zh','ja']){const {c,pg,err}=await buka(360,800,'light',bhs);const sisa=await pg.evaluate(()=>{const T=HidroI18n.t,K=HidroSumber.KELOMPOK,t=['Sumber dan lisensi','Pustaka, peta, dan data yang dipakai aplikasi ini',...K.flatMap(k=>[k[0],...k[1].map(b=>b[1])]),...K.flatMap(k=>k[1].map(b=>b[3])).filter(x=>/^(Ketentuan|Data|Domain)/.test(x))];return[...new Set(t)].filter(x=>x!=='Data'&&T(x)===x)});
  cek(`${bhs}: semua keterangan diterjemahkan`,!sisa.length&&!err.length,{sisa,err});await c.close()}
 for(const [n,w,h] of [['hp',360,800],['laptop',1366,768]])for(const tema of ['light','dark'])for(const timbul of [false,true]){const {c,pg,err}=await buka(w,h,tema,'id',timbul);
  await pg.evaluate(()=>{document.querySelector('#sheet .sbl').open=true});await pg.waitForTimeout(300);
  const u=await pg.evaluate(()=>{const rgb=s=>{const m=(s.match(/[\d.]+/g)||[]).map(Number);return s.startsWith('color(srgb')?m.map((v,i)=>i<3?v*255:v):m},lum=c=>{const a=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
   const latar=e=>{const L=[];for(;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor),al=b.length>3?b[3]:1;if(al>0)L.push([b,al]);if(al===1)break}let d=[255,255,255];for(const [b,al] of L.reverse())d=d.map((v,i)=>v*(1-al)+b[i]*al);return d};
   const d=document.querySelector('#sheet .sbl');let min=99,di='';d.querySelectorAll('*').forEach(e=>{if(![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())||!e.getClientRects().length)return;const a=lum(rgb(getComputedStyle(e).color).slice(0,3)),b=lum(latar(e)),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<min){min=r;di=e.textContent.slice(0,40)}});
   const sh=document.getElementById('sheet'),R=d.getBoundingClientRect();return{geser:Math.max(sh.scrollWidth-sh.clientWidth,document.documentElement.scrollWidth-innerWidth,d.scrollWidth-d.clientWidth),min,di,kecil:[...d.querySelectorAll('a,summary')].filter(e=>e.getBoundingClientRect().height<43.9).length,keluar:[...d.querySelectorAll('li *')].filter(e=>e.getBoundingClientRect().right>R.right+1).length}});
  cek(`${n} ${tema}${timbul?' Timbul':''}: tanpa geser samping, kontras ≥ 4,5 (${u.min.toFixed(1)}), sasaran sentuh ≥ 44 px`,u.geser<=0&&u.min>=4.5&&!u.kecil&&!u.keluar&&!err.length,{...u,err});
  await pg.evaluate(()=>document.querySelector('#sheet .sbl').scrollIntoView({block:'start'}));await pg.waitForTimeout(200);await pg.screenshot({path:path.join(OUT,`${n}-${tema}${timbul?'-timbul':''}.png`)});await c.close()}
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal. Tangkapan: ${OUT}`);process.exit(gagal?1:0)})();
