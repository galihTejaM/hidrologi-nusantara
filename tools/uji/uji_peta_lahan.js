// Uji gambar tutupan lahan WorldCover di Plotting peta (js/peta-lahan.js): raster tanpa garis putih, kelas 10 m, relief, cadangan, unduhan.
// Layanan luar ditiru dengan PNG buatan sendiri, jadi uji tidak perlu internet. Ubin dasar dari cn-data/ di akar repo.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_peta_lahan.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),zlib=require('zlib');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html',DIR=path.join(__dirname,'..','..','cn-data');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
// PNG RGB sederhana dari fungsi warna f(x,y)
function png(w,h,f){const raw=Buffer.alloc(h*(1+w*3));for(let y=0;y<h;y++)for(let x=0;x<w;x++)raw.set(f(x,y),y*(1+w*3)+1+x*3);const c=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(8+b.length);o.writeUInt32BE(d.length);b.copy(o,4);o.writeUInt32BE(zlib.crc32(b),4+b.length);return o};
 const I=Buffer.alloc(13);I.writeUInt32BE(w);I.writeUInt32BE(h,4);I.set([8,2,0,0,0],8);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),c('IHDR',I),c('IDAT',zlib.deflateSync(raw,{level:1})),c('IEND',Buffer.alloc(0))])}
// layanan tiruan: 40% kiri hutan (10), 40% tengah padang rumput (30), 20% kanan mangrove (95) yang tidak ada di DAS ini
const HUTAN=[0,100,0],RUMPUT=[255,255,76],BAKAU=[0,207,117];
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async({wms=true,relief=true,hp=false,bhs='id'}={})=>{const c=await br.newContext(hp?{viewport:{width:360,height:780},isMobile:true,hasTouch:true}:{viewport:{width:1300,height:900}}),minta=[];
  await c.route(/^https?:\/\/(?!127)/,r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','content-type':'image/png'};
   if(/titiler\.terrascope/.test(u)){minta.push(u);if(!wms)return r.abort();const q=new URL(u).searchParams,w=+q.get('width'),h=+q.get('height');return r.fulfill({headers:H,body:png(w,h,x=>x<w*.4?HUTAN:x<w*.8?RUMPUT:BAKAU)})}
   if(/terrarium/.test(u)&&relief)return r.fulfill({headers:H,body:png(256,256,()=>[129,44,0])});return r.abort()});// 129·256+44−32768 = 300 m, datar
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/\/cn-data\//,r=>{const p=path.join(DIR,decodeURIComponent(new URL(r.request().url()).pathname.split('/cn-data/')[1]));return fs.existsSync(p)?r.fulfill({headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(p)}):r.fulfill({status:404,body:''})});
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t));
   window.gbr=()=>document.querySelector('#plsvg image[data-op="lc"]');window.angka=()=>JSON.stringify([LAST.mS,document.getElementById('iCN').value,CNC&&CNC.aL.map(q=>[q.c,q.a])]);
   // warna piksel gambar pada pecahan lebar dan tinggi; k = kelas raster dasar di titik itu
   window.piksel=async L=>{const e=gbr(),i=new Image();i.src=e.getAttribute('href');await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const R=PG.lc.ras;return{w:i.width,h:i.height,p:L.map(([x,y])=>{const v=R.a[Math.floor(y*R.ny)*R.nx+Math.floor(x*R.nx)];return[x,y,v,...g.getImageData(Math.floor(x*i.width),Math.floor(y*i.height),1,1).data]})}}},bhs);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.minta=minta;await p.goto(URL_);await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroCNA&&PG.polys.length&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await p.waitForTimeout(1500);
  await p.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await p.waitForTimeout(700);await p.evaluate(()=>document.getElementById('cnaget').click());await p.waitForFunction(()=>CNA.st==='siap'||CNA.st==='gagal',null,{timeout:60000});
  await p.evaluate(()=>document.getElementById('cnause').click());await p.waitForFunction(()=>PG.lc&&PG.soil&&CNC,null,{timeout:60000});await p.waitForTimeout(2500);p.a0=await p.evaluate(()=>angka());p.n0=minta.length;
  await p.evaluate(()=>{PG.pl.base='polos';document.querySelector('#nv button[data-i="7"]').click()});await p.waitForTimeout(900);await p.evaluate(()=>document.querySelector('[data-pltema="lc"]').click());return p};
 const selesai=p=>p.waitForFunction(()=>HidroPetaLahan.ambil(PG.lc,cnWarna('lc')),null,{timeout:40000}).then(()=>p.waitForTimeout(500));
 // titik uji: pusat petak 5 × 5 sel sekelas (jauh dari tepi kelas, tempat kompresi JPEG mencampur warna), tersebar di tiga bagian lebar
 const titik=p=>p.evaluate(()=>{const R=PG.lc.ras,o=[];for(const [a,b] of [[.05,.38],[.42,.78],[.82,.97]]){let n=0;for(let j=3;j<R.ny&&n<12;j+=11)for(let i=Math.ceil(a*R.nx);i<b*R.nx&&n<12;i+=17){const v=R.a[j*R.nx+i];let s=!!v;for(let y=-2;s&&y<3;y++)for(let x=-2;x<3;x++)if(R.a[(j+y)*R.nx+i+x]!==v)s=false;if(s){o.push([(i+.5)/R.nx,(j+.5)/R.ny]);n++}}}return o});
 const PAL={1:[94,160,92],2:[185,184,90],3:[230,229,150],4:[236,170,96],5:[214,84,72],6:[203,170,130],8:[74,146,214],9:[120,200,180]},dekat=(p,c,k)=>c.every((v,i)=>Math.abs(p[3+i]-Math.min(255,v*k))<=9);

 const utama=(async()=>{const p=await buka();await selesai(p);const T=await titik(p),g=await p.evaluate(T=>piksel(T),T),datar=.42+.85*Math.SQRT1_2;
  cek('layanan tidak diminta sebelum tema dibuka, lalu diminta satu kali',p.n0===0&&p.minta.length===1,[p.n0,p.minta.length]);
  const s=await p.evaluate(()=>{const R=PG.lc.ras,e=gbr();return{bb:[R.n-R.ny*R.d,R.w,R.n,R.w+R.nx*R.d],garis:document.querySelectorAll('#plsvg path[stroke="#fff"][stroke-opacity=".35"]').length,rect:['x','y','width','height'].map(k=>e.getAttribute(k)),op:e.getAttribute('opacity'),h:HidroPetaLahan.ambil(PG.lc,cnWarna('lc')),W:[...cnWarna('lc')],teks:[...document.querySelectorAll('#plstat text')].map(t=>t.textContent),a:angka(),isi:[...document.querySelectorAll('#plstat rect')].map(r=>r.getAttribute('fill'))}});
  const b=new URL(p.minta[0]).searchParams.get('bbox').split(',').map(Number);cek('kotak yang diminta = tepi raster dasar',b.every((v,i)=>Math.abs(v-s.bb[i])<2e-6),[b,s.bb]);
  cek('tidak ada garis putih antarbaris sel',s.garis===0,s.garis);cek('gambar rinci dengan relief terpasang, opacity tetap 90%',s.h.rinci&&s.h.relief&&s.op==='0.9',[s.h.rinci,s.h.relief,s.op]);
  const L=g.p.filter(q=>q[0]<.4),M=g.p.filter(q=>q[0]>.41&&q[0]<.79),K=g.p.filter(q=>q[0]>.81);
  cek('kelas mengikuti data 10 m (kiri hutan, tengah padang rumput) dengan warna legenda × relief datar',L.length>4&&M.length>4&&L.every(q=>dekat(q,PAL[1],datar))&&M.every(q=>dekat(q,PAL[3],datar)),[L.slice(0,3),M.slice(0,3)]);
  cek('kelas yang tidak ada di legenda memakai kelas raster dasar',K.length>4&&K.every(q=>PAL[q[2]]&&dekat(q,PAL[q[2]],datar)),K.slice(0,4));
  cek('kotak legenda memakai warna yang sama dengan peta',s.W.every(([n,c])=>/^#/.test(c))&&s.isi.includes('#5ea05c')&&s.isi.includes('#e6e596'),[s.W,s.isi]);
  cek('sumber relief tercantum di lembar',s.teks.some(t=>/Bayangan relief: Terrain Tiles/.test(t)),s.teks.slice(-5));
  cek('CN, luas kelas, dan debit tidak berubah',s.a===p.a0,[p.a0,s.a]);
  const u=await p.evaluate(async()=>{const h0=gbr().getAttribute('href');pgRender();await jeda(300);const h1=gbr().getAttribute('href');const o={sama:h0===h1};document.querySelector('[data-pltema="soil"]').click();await jeda(600);o.tanah=[!!document.querySelector('#plsvg image[data-op="soil"]'),document.querySelectorAll('#plsvg path[stroke-opacity=".35"]').length];return o});
  cek('gambar ulang memakai hasil yang sama tanpa meminta lagi',u.sama&&p.minta.length===1,[u.sama,p.minta.length]);cek('peta jenis tanah raster juga tanpa garis putih',u.tanah[0]&&u.tanah[1]===0,u.tanah);await p.context().close()})();
 const cadangan=(async()=>{const p=await buka({wms:false});await selesai(p);const T=await titik(p),g=await p.evaluate(T=>piksel(T),T),h=await p.evaluate(()=>HidroPetaLahan.ambil(PG.lc,cnWarna('lc')));
  cek('layanan 10 m gagal: raster dasar dengan relief',!h.rinci&&h.relief&&g.p.length>20&&g.p.every(q=>PAL[q[2]]&&dekat(q,PAL[q[2]],.42+.85*Math.SQRT1_2)),[g.w,g.h,g.p.length,g.p.filter(q=>!PAL[q[2]]||!dekat(q,PAL[q[2]],.42+.85*Math.SQRT1_2))]);await p.context().close();
  const m=await buka({wms:false,relief:false});await m.waitForTimeout(2500);const x=await m.evaluate(async T=>({p:await piksel(T),h:HidroPetaLahan.ambil(PG.lc,cnWarna('lc')),r:[PG.lc.ras.nx,PG.lc.ras.ny],a:angka(),t:[...document.querySelectorAll('#plstat text')].some(t=>/Bayangan relief/.test(t.textContent))}),T);
  cek('tanpa internet: raster dasar tetap tampil, relief tidak disebut',!x.h&&x.p.w===x.r[0]&&x.p.h===x.r[1]&&x.p.p.every(q=>PAL[q[2]]&&dekat(q,PAL[q[2]],1))&&!x.t&&x.a===m.a0,[x.r,x.p.p.slice(0,3),x.t]);await m.context().close()})();
 const layar=(async()=>{const p=await buka({hp:true,relief:false,bhs:'en'});const u=await p.evaluate(async()=>{const r=await plRaster(96,'image/png');const t=plSvgText();return{b:r.blob.size,isi:/data-lahan="[^"]*"/.test(t)&&!/blob:/.test(t),siap:!!HidroPetaLahan.ambil(PG.lc,cnWarna('lc')),lebar:document.documentElement.scrollWidth}});cek('HP 360 px: unduhan menunggu gambar rinci, layar tidak melebar',u.siap&&u.isi&&u.b>20000&&u.lebar<=360,u);
  const v=await p.evaluate(async()=>{const L=PG.lc,j=[L.src,L.uid];PG.lc=Object.assign({},L,{src:'',ras:null});pgRender();await jeda(300);const n=document.querySelectorAll('#plsvg [data-op="lc"] path').length;PG.lc=L;return[j,n]});cek('peta lahan impor pengguna (vektor) tetap digambar sebagai poligon',v[1]>0,v);await p.context().close()})();
 await Promise.all([utama,cadangan,layar].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
