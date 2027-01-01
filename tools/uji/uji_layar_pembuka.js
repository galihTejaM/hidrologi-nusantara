// Uji layar pembuka (boot.js): website dan APK memindai checksum sekali tiap build, dengan kotak nama berkas dan persen; berkas rusak tetap diperingatkan
// setiap kali dibuka; skrip yang gagal dimuat diperingatkan di website dan APK; hasil hitungan sama; HP 360 px dan laptop; 4 bahasa.
// Berdiri sendiri (server sendiri, tanpa akun dan internet): node tools/uji/uji_layar_pembuka.js
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),{execFileSync}=require('child_process');
const AKAR=path.join(__dirname,'..','..'),TMP=require('./folder').TMP;
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,600))};
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png'};
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pembuka-'));fs.cpSync(path.join(AKAR,'www'),dir,{recursive:true});fs.writeFileSync(path.join(dir,'js/firebase-config.js'),'window.HIDRO_FIREBASE=null;');
 const manifest=()=>execFileSync('node',[path.join(AKAR,'tools/bangun/buat_manifest.js'),dir]);manifest();
 const minta=[],hilang=new Set(),basi={mode:'',isi:''},s=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/index.html');minta.push(p);
  // cache di tengah jalan yang masih menyimpan daftar aset lama: 'sekali' = hanya alamat tanpa t=, 'selalu' = semua alamat
  if(p==='/asset-manifest.json'&&(basi.mode==='selalu'||basi.mode==='sekali'&&!/[?&]t=/.test(q.url))){r.writeHead(200,{'Content-Type':'application/json'});return r.end(basi.isi)}
  fs.readFile(path.join(dir,p),(e,b)=>{if(e||hilang.has(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache'});r.end(b)})});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${s.address().port}/index.html`,br=await chromium.launch(),err=[];
 const layar=async(o={})=>{const c=await br.newContext({viewport:o.laptop?{width:1300,height:900}:{width:360,height:780}});await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(([l,apk])=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   // rekam isi kotak nama berkas dan persen selama pemindaian
   const K={n:0,maks:0,baris:[],p:[],bawah:true,muat:true};window.KOTAK=K;const lihat=()=>{const k=document.getElementById('bfile');if(!k){if(!window.HidroBoot)requestAnimationFrame(lihat);return}
    if(!k.hidden){const r=[...k.children];K.n++;K.maks=Math.max(K.maks,r.length);if(K.baris.length<400)K.baris.push(...r.map(x=>x.querySelector('span').textContent+' '+x.querySelector('b').textContent));K.bawah=K.bawah&&k.getBoundingClientRect().top>=document.querySelector('.btrack').getBoundingClientRect().bottom;K.muat=K.muat&&k.scrollHeight<=k.clientHeight+1&&k.getBoundingClientRect().right<=innerWidth;
     const v=parseInt(document.getElementById('bpersen').textContent);if(K.p[K.p.length-1]!==v)K.p.push(v)}requestAnimationFrame(lihat)};requestAnimationFrame(lihat);
   if(apk)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},[o.lang||'id',!!o.apk]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.buka=async()=>{minta.length=0;await pg.goto(U,{waitUntil:'commit'});await pg.waitForFunction(()=>window.HidroBoot,null,{timeout:60000});
   return pg.evaluate(()=>({a:HidroBoot.assets,l:HidroBoot.libs,s:HidroBoot.summary,warn:!!document.querySelector('#boot.warn'),teks:(document.getElementById('bres')||{}).innerText||'',tombol:[...document.querySelectorAll('#bres [data-boot]')].map(b=>b.dataset.boot),lebar:document.documentElement.scrollWidth<=innerWidth}))};
  pg.tutup=()=>c.close();return pg};
 // version.json (173 byte) memang ditanyakan berkala oleh updater.js
 const BESAR=['/data/desa.txt','/data/wilayah-nama.txt','/data/zom-pmh.json','/data/pasut.bin','/data/i18n-analisa.js','/lib/exceljs.min.js'];
 const dua=()=>minta.filter((x,i)=>minta.indexOf(x)!==i&&x!=='/version.json');
 const kotak=pg=>pg.evaluate(()=>window.KOTAK||{});
 for(const [i,nm,o] of [[1,'Website, HP 360 px',{}],[2,'Website, laptop',{laptop:true}],[3,'APK',{apk:true}]]){console.log(i+'. '+nm);
  const pg=await layar(o),a=await pg.buka(),awal=[...minta],k=await kotak(pg),b=await pg.buka(),k2=await kotak(pg);
  cek('pertama dibuka: semua aset dipindai dan utuh',a.a.n>100&&!a.a.bad.length&&!a.warn,a.a);
  cek('kotak di bawah garis: nama berkas dan persennya, paling banyak 5 baris, tidak keluar layar',k.n>3&&k.maks<=5&&k.baris.every(x=>/^\S+\.\w+ \d+%$/.test(x))&&k.baris.some(x=>/ 100%$/.test(x))&&k.bawah&&k.muat,k);
  cek('persen keseluruhan naik terus sampai 100%',k.p.every((x,i)=>!i||x>=k.p[i-1])&&k.p.at(-1)===100,k.p);
  cek('dibuka lagi: tidak dipindai, kotak tidak tampil, tidak ada berkas diunduh dua kali',b.a.skip&&b.a.why==='utuh'&&!k2.n&&!dua().length&&!b.warn&&!/versi pengembangan/.test(b.s),[b.a,k2,dua()]);
  if(i===2){await pg.waitForFunction(()=>!document.getElementById('boot')&&typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek,null,{timeout:60000});const q=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);cek('Qp Way Apu tetap 518,9 dan 636,7 m³/s',Math.abs(q[0]-518.94)<.05&&Math.abs(q[1]-636.74)<.05,q);
   minta.length=0;await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji',meta:{awal:'kosong'}})})]);await pg.waitForFunction(()=>window.HidroBoot,null,{timeout:60000});
   cek('membuka Pekerjaan tidak memindai lagi',await pg.evaluate(()=>HidroBoot.assets.why==='utuh')&&!dua().length,dua())}
  cek(o.apk?'APK memindai juga berkas besar yang jarang dipakai':'berkas besar yang jarang dipakai tidak ikut diunduh saat pertama dibuka',BESAR.every(x=>awal.includes(x)===!!o.apk),BESAR.filter(x=>awal.includes(x)!==!!o.apk));
  const rusak=o.apk?'data/desa.txt':'css/app.css';
  if(i!==2){await new Promise(r=>setTimeout(r,5));manifest();const c=await pg.buka();cek('versi baru: dipindai sekali lagi',c.a.n===a.a.n&&!c.a.bad.length,c.a);
   await new Promise(r=>setTimeout(r,5));manifest();fs.appendFileSync(path.join(dir,rusak),' ');const d=await pg.buka(),e=await pg.buka();
   cek('berkas rusak: diperingatkan, juga saat dibuka lagi; tindakannya sesuai',[d,e].every(x=>x.warn&&x.teks.includes(rusak)&&x.tombol.includes(o.apk?'rel':'ulang')),[d.a.bad,e.a,e.tombol]);
   fs.copyFileSync(path.join(AKAR,'www',rusak),path.join(dir,rusak));const f=await pg.buka();cek('berkas sudah benar: peringatan hilang',!f.warn&&!f.a.bad.length,f.a)}
  await pg.tutup()}
 console.log('4. Skrip gagal dimuat di website');
 fs.rmSync(path.join(dir,'asset-manifest.json'));hilang.add('/js/giuh.js');const KATA={id:/Muat ulang halaman ini/,en:/Reload this page/,zh:/请重新加载/,ja:/再読み込みしてください/};
 for(const lang of Object.keys(KATA)){const pg=await layar({lang}),o=await pg.buka();cek(lang+': disebut dan diminta muat ulang, bukan pasang ulang APK',o.warn&&/js\/giuh\.js/.test(o.teks)&&KATA[lang].test(o.teks)&&o.tombol.includes('ulang')&&!o.tombol.includes('rel')&&o.lebar,o);
  if(lang==='id'){await pg.screenshot({path:TMP+'/pembuka-gagal-hp.png'});hilang.clear();await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.click('[data-boot="ulang"]')]);await pg.waitForFunction(()=>window.HidroBoot,null,{timeout:60000});cek('tombol Muat ulang memulihkan halaman',await pg.evaluate(()=>!document.querySelector('#boot.warn')&&!HidroBoot.libs.length));hilang.add('/js/giuh.js')}
  await pg.tutup()}
 console.log('5. Daftar aset lama dari cache (kejadian 1 Jan 2027)');
 {hilang.clear();fs.writeFileSync(path.join(dir,'version.json'),JSON.stringify({build:7,version:'0.0.7'}));execFileSync('node',[path.join(AKAR,'tools/bangun/cap_versi.js'),dir]);manifest();
  const m=JSON.parse(fs.readFileSync(path.join(dir,'asset-manifest.json'),'utf8'));cek('daftar aset mencatat build yang sama dengan halaman',m.build===7&&fs.readFileSync(path.join(dir,'index.html'),'utf8').includes('data-build="7"'),m.build);
  const lama=JSON.parse(JSON.stringify(m));delete lama.build;lama.dibuat='2026-12-29T19:14:50Z';lama.berkas.slice(0,38).forEach(a=>a.n+=1000);basi.isi=JSON.stringify(lama);
  basi.mode='sekali';{const pg=await layar(),o=await pg.buka();cek('daftar lama di cache: diminta ulang dengan alamat unik, berkas dipindai utuh tanpa peringatan',o.a.n>100&&!o.a.bad.length&&!o.warn,o.a);await pg.tutup()}
  basi.mode='selalu';{const pg=await layar(),o=await pg.buka();cek('daftar tetap dari build lain: pemindaian dilewati, bukan 38 berkas dinyatakan rusak',o.a.skip&&o.a.why==='daftar-beda'&&!o.warn,o.a);await pg.tutup()}
  basi.mode='';{const pg=await layar({apk:true}),o=await pg.buka();cek('APK dengan daftar build yang sama tetap memindai semua berkas',o.a.n>100&&!o.a.bad.length&&!o.warn,o.a);await pg.tutup()}}
 // skrip yang sengaja dihilangkan boleh menimbulkan galat di skrip lain; galat lain tidak boleh ada
 const lain=err.filter(x=>!/giuh/i.test(x));cek('tidak ada galat halaman',!lain.length,lain);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();s.close();fs.rmSync(dir,{recursive:true,force:true});process.exit(gagal?1:0)})();
