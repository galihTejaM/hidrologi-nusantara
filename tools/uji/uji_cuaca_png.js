// Uji unduh PNG lembar cuaca (js/cuaca-gambar.js): ukuran potret/lanskap, warna latar = tema (Original/Timbul, terang/gelap),
// semua angka dan sumber di gambar sama dengan lembar cuaca, teks tidak keluar gambar atau bertumpuk, 4 bahasa, cadangan per 3 jam,
// Open-Meteo saja, simpan gagal, dan tombol di HP 360 px serta laptop. API cuaca ditiru. Siapkan: npx http-server www -p 8790 -s
const {chromium}=require('playwright'),fs=require('fs');const U='http://127.0.0.1:8790/index.html',TMP=require('./folder').TMP+'/cuaca-png';fs.mkdirSync(TMP,{recursive:true});
let ok=0,gagal=0;const cekDari=nama=>(n,v,info)=>{if(v){ok++;console.log('  ✓',nama,n)}else{gagal++;console.log('  ✗',nama,n,info===undefined?'':JSON.stringify(info))}};
const H=3600e3,J={'access-control-allow-origin':'*'},kirim=(r,b)=>r.fulfill({status:200,contentType:'application/json',headers:J,body:JSON.stringify(b)});
(async()=>{const br=await chromium.launch();
const antre=Object.entries({'hp-timbul-terang':{gaya:'timbul'},'hp-original-gelap':{gelap:1},'laptop-timbul-gelap':{gaya:'timbul',gelap:1,w:1366},'laptop-original-terang':{w:1366},'inggris':{bhs:'en'},'mandarin':{bhs:'zh'},'jepang':{bhs:'ja',gaya:'timbul'},'per-3-jam':{om:0},'open-meteo-saja':{bmkg:0}});
// tiga keadaan sekaligus supaya cepat
const jalan=async()=>{for(let q;q=antre.shift();){const [nama,o]=q,cek=cekDari(nama);const c=await br.newContext({viewport:{width:o.w||360,height:780},deviceScaleFactor:2,permissions:['geolocation'],geolocation:{latitude:-3.2468,longitude:127.0941},colorScheme:o.gelap?'dark':'light',timezoneId:'Asia/Jayapura'}),pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 const now=Date.now(),b0=Math.floor(now/(3*H))*3*H,mk=(i,w,t)=>({utc_datetime:new Date(b0+i*3*H).toISOString().replace('T',' ').slice(0,19),t,weather:w,hu:78,ws:9.5,tp:w>=60?1.2:0});
 await c.route('https://api.bmkg.go.id/**',r=>o.bmkg===0?r.fulfill({status:500,headers:J,body:'x'}):kirim(r,{data:[{lokasi:{desa:'Waflan',kecamatan:'Waelata',kotkab:'Buru',provinsi:'Maluku'},cuaca:[Array.from({length:20},(_,i)=>mk(i,[1,3,61,95,0,60][i%6],24+i%7))]}]}));
 await c.route('https://api.open-meteo.com/**',r=>{if(o.om===0)return r.fulfill({status:500,headers:J,body:'x'});const h0=Math.floor(now/H)*H,a=[...Array(25).keys()];
  kirim(r,{current:{time:new Date(now).toISOString().slice(0,16),temperature_2m:29.6,relative_humidity_2m:71,weather_code:63,wind_speed_10m:4.2,precipitation:1.4},hourly:{time:a.map(i=>new Date(h0+i*H).toISOString().slice(0,16)),temperature_2m:a.map(i=>25+5*Math.sin(i/4)),relative_humidity_2m:a.map(()=>70),wind_speed_10m:a.map(()=>5),weather_code:a.map(i=>[0,1,2,3,61,63,80,95][i%8]),precipitation:a.map(i=>i%8>=4?+(i*.37).toFixed(1):0),precipitation_probability:a.map(i=>i*7%101)}})});
 await c.addInitScript(o=>{localStorage.setItem('hidro-bahasa',o.bhs||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','on');localStorage.setItem('hidro-gaya',o.gaya||'original');
  // catat semua tulisan yang digambar beserta kotaknya
  window.__t=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,x,y){const m=this.measureText(s),z=parseFloat(this.font.match(/([\d.]+)px/)[1]);window.__t.push({s,x0:x-m.actualBoundingBoxLeft,x1:x+m.actualBoundingBoxRight,y0:y-m.actualBoundingBoxAscent,y1:y+m.actualBoundingBoxDescent,z});return f.apply(this,arguments)}},o);
 await pg.goto(U);await pg.waitForFunction(()=>window.HidroDialog&&/\d°C/.test((document.querySelector('.wxc')||{}).textContent||''),null,{timeout:60000});
 await pg.evaluate(()=>{document.documentElement.classList.remove('locked');document.querySelector('[data-wx="detail"]').click()});await pg.waitForSelector('.wxpng');await pg.waitForTimeout(700);
 const lembar=await pg.evaluate(()=>{const q=s=>[...document.querySelectorAll('#wxs '+s)].map(e=>e.textContent.trim());return {angka:[...q('.wxt'),...q('.wxnow span:not(.wxi)'),...q('.wxg b'),...q('.wxg small'),...q('.wxdy'),...q('.wx8 small,.wx8 b,.wx8 i,.wx8 em'),...q('.wxleg'),...q('.wxloc')],sel:document.querySelectorAll('.wx8>div').length,src:q('.wxsrc').join(''),bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),
  tb:[...document.querySelectorAll('.wxpng')].map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent,l:b.getAttribute('aria-label'),h:r.height,w:r.width,luber:b.scrollWidth>b.clientWidth+1}})}});
 cek('dua tombol ≥ 44 px, tidak meluber, berlabel',lembar.tb.length===2&&lembar.tb.every(b=>b.h>=44&&b.w>=44&&!b.luber&&b.l),lembar.tb);
 cek('isi prakiraan '+(o.om===0?'per 3 jam (16)':'24 jam'),lembar.sel===(o.om===0?16:24),lembar.sel);
 if(o.bhs)cek('tombol diterjemahkan',!/potret|lanskap/i.test(JSON.stringify(lembar.tb)),lembar.tb);
 await pg.locator('.wxpng').first().scrollIntoViewIfNeeded();await pg.screenshot({path:`${TMP}/lembar-${nama}.png`});
 for(const b of ['potret','lanskap']){await pg.evaluate(()=>{window.__t=[]});const [d]=await Promise.all([pg.waitForEvent('download'),pg.evaluate(b=>document.querySelector(`[data-wx="${b}"]`).click(),b)]);const p=`${TMP}/${nama}-${b}.png`;await d.saveAs(p);const u=fs.readFileSync(p),w=u.readUInt32BE(16),h=u.readUInt32BE(20);
  cek(`${b}: ukuran`,b==='potret'?w===1080&&h===(o.om===0?1232:1500):w===1920&&h===1080,[w,h]);
  cek(`${b}: nama berkas`,new RegExp(`^prakiraan-cuaca_${o.bmkg===0?'':'Waflan_'}\\d{4}-\\d\\d-\\d\\d_\\d{4}_${b}\\.png$`).test(d.suggestedFilename()),d.suggestedFilename());
  const r=await pg.evaluate(async ({b64})=>{const i=new Image();i.src='data:image/png;base64,'+b64;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const p=[...g.getImageData(3,3,1,1).data];g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--bg');g.fillRect(0,0,1,1);return {p,q:[...g.getImageData(0,0,1,1).data],t:window.__t}},{b64:u.toString('base64')});
  cek(`${b}: latar = tema`,String(r.p)===String(r.q),[r.p,r.q]);
  const S=r.t.map(x=>x.s),hit=a=>a.reduce((m,s)=>(m[s]=(m[s]||0)+1,m),{}),A=hit(S),kurang=Object.entries(hit(lembar.angka.filter(Boolean))).filter(([s,n])=>(A[s]||0)<n);
  cek(`${b}: semua angka dan teks lembar ada di gambar`,!kurang.length,kurang);
  const semua=S.join('').replace(/\s/g,'');cek(`${b}: sumber tertulis`,o.bmkg===0?/Open-Meteo\.com/.test(semua)&&!/BMKG/.test(semua):o.om===0?/BMKG/.test(semua)&&!/Open-Meteo/.test(semua):/BMKG/.test(semua)&&/Open-Meteo\.com/.test(semua),S.slice(-4));
  const luar=r.t.filter(x=>x.x0<8||x.x1>w-8||x.y0<8||x.y1>h-8),tumpuk=[];r.t.forEach((a,i)=>r.t.slice(i+1).forEach(b=>{if(Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>1&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>1)tumpuk.push([a.s,b.s])}));
  cek(`${b}: teks di dalam gambar dan tidak bertumpuk`,!luar.length&&!tumpuk.length,{luar,tumpuk});
  cek(`${b}: huruf ≥ 18 px`,r.t.every(x=>x.z>=18),r.t.filter(x=>x.z<18))}
 if(nama==='hp-timbul-terang'){await pg.evaluate(()=>{HidroSimpan.save=async()=>{throw new Error('penuh')};document.querySelector('[data-wx="potret"]').click()});await pg.waitForFunction(()=>/belum tersimpan/.test((document.getElementById('hptoast')||{}).textContent||''),null,{timeout:5000}).catch(()=>{});
  cek('gagal simpan: ada pemberitahuan, tombol aktif lagi',await pg.evaluate(()=>/belum tersimpan/.test(document.getElementById('hptoast').textContent)&&!document.querySelector('[data-wx="potret"]').disabled))}
 cek('tanpa galat JS',!err.length,err);await c.close()}};
await Promise.all([jalan(),jalan(),jalan()]);await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
