// Uji Peta DAS 2D/3D (js/globe.js) bagian baru: kelompok lapisan, pengaturan lapisan (transparansi, label, unduh),
// info objek saat diklik, legenda hanya lapisan tampil, bilah koordinat, cari nama, tombol 3D, peta dasar Tanpa/Hibrida,
// simpan gambar, HP 360 px tanpa luapan, 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_peta_das.js [folder-tangkapan]
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const U='http://127.0.0.1:8790/index.html',OUT=process.argv[2]||'';
(async()=>{const br=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});const err=[];
 const ctx=async(o)=>{const c=await br.newContext({viewport:o.vp||{width:400,height:820},deviceScaleFactor:o.dsf||1});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(o=>{localStorage.setItem('hidro-bahasa',o.lang||'id');localStorage.setItem('hidro-tema',o.tema||'cerah');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   if(o.base)localStorage.setItem('hidro-globe-base',o.base);
   // tangkap unduhan (platform.js memakai window.claude bila sudah ada)
   window.__unduh=[];window.claude={use:async k=>k==='downloads'?{save:async({filename,data})=>{window.__unduh.push({filename,size:data.size||String(data).length,type:data.type||'',teks:data.text?await data.text().catch(()=>''):''})}}:null}},o);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());await pg.goto(U);
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(1200);return pg};
 const buka=async pg=>{await pg.evaluate(()=>HidroGlobe.buka());await pg.waitForFunction(()=>{const m=HidroGlobe._map();return m&&m.loaded()&&!document.querySelector('#globe .glload')},null,{timeout:60000});
  await pg.waitForFunction(()=>!HidroGlobe._map().isMoving(),null,{timeout:20000});await sleep(2600);await pg.waitForFunction(()=>!HidroGlobe._map().isMoving(),null,{timeout:20000});await sleep(400)};
 const titik=(pg,k,i)=>pg.evaluate(([k,i])=>{const m=HidroGlobe._map(),d=HidroGlobe._data()[k][i],c=d.geometry.type==='Point'?d.geometry.coordinates:null;
  let ll=c;if(!ll){const r=d.geometry.coordinates[0];ll=[r.reduce((a,v)=>a+v[0],0)/r.length,r.reduce((a,v)=>a+v[1],0)/r.length]}const p=m.project(ll),b=m.getCanvas().getBoundingClientRect();return{x:b.left+p.x,y:b.top+p.y}},[k,i]);

 console.log('1. HP 400 px, bahasa Indonesia, peta dasar Tanpa');
 let pg=await ctx({dsf:2,base:'none'});await buka(pg);
 cek('peta dasar Tanpa: tidak ada sumber ubin base',await pg.evaluate(()=>!HidroGlobe._map().getSource('base')));
 const grp=await pg.evaluate(()=>[...document.querySelectorAll('#globe .glsec')].map(e=>e.textContent.trim()));
 cek('lapisan dikelompokkan (DAS dan sungai, Hujan GPM, Medan, Peta dasar)',['DAS dan sungai','Hujan GPM','Medan','Peta dasar'].every(t=>grp.includes(t)),grp);
 cek('7 tombol peta dasar bergambar ikon',await pg.evaluate(()=>document.querySelectorAll('#globe .glbs button svg').length===7));
 cek('tombol 3D di bawah kompas',await pg.evaluate(()=>{const n=document.querySelector('#globe .maplibregl-ctrl-top-left');return !!n&&!!n.querySelector('.gl3d [data-glr]')&&n.lastElementChild.classList.contains('gl3d')}));
 cek('bilah koordinat menampilkan lintang dan bujur pusat peta',await pg.evaluate(()=>/Lintang −?\d.*Bujur \d/.test(document.querySelector('#globe .glst').textContent)));
 cek('tidak ada luapan mendatar di 400 px',await pg.evaluate(()=>document.getElementById('globe').scrollWidth<=window.innerWidth));
 if(OUT)await pg.screenshot({path:OUT+'/peta-hp-awal.png'});
 // info objek: klik titik GPM
 await pg.evaluate(()=>{HidroGlobe._map().jumpTo({pitch:0,bearing:0})});await sleep(800);
 let p=await titik(pg,'gpm',0);await pg.mouse.click(p.x,p.y);await sleep(500);
 let inf=await pg.evaluate(()=>{const c=document.querySelector('#globe .glinfo');return{on:!c.hidden,t:c.textContent}});
 cek('klik titik GPM membuka kartu info dengan lintang/bujur',inf.on&&/GPM/.test(inf.t)&&/Lintang/.test(inf.t)&&/Ukuran sel/.test(inf.t),inf);
 cek('objek terpilih disorot',await pg.evaluate(()=>HidroGlobe._map().querySourceFeatures('pilih').length>0));
 cek('panel lapisan diringkas saat info tampil (HP)',await pg.evaluate(()=>document.querySelector('#globe .glp').classList.contains('tutup')));
 if(OUT)await pg.screenshot({path:OUT+'/peta-hp-info.png'});
 await pg.keyboard.press('Escape');await sleep(300);
 cek('Esc pertama hanya menghapus pilihan (peta tetap terbuka)',await pg.evaluate(()=>!!document.getElementById('globe')&&document.querySelector('#globe .glinfo').hidden));
 // klik sub-DAS: luas
 const ns=await pg.evaluate(()=>HidroGlobe._data().sub.length);let subOk=false;
 for(let i=0;i<ns&&!subOk;i++){p=await titik(pg,'sub',i);await pg.mouse.click(p.x,p.y);await sleep(300);const t=await pg.evaluate(()=>{const c=document.querySelector('#globe .glinfo');return c.hidden?'':c.textContent});if(/Sub-DAS/.test(t)&&/km²/.test(t)&&/Ikut hitung/.test(t))subOk=true}
 cek('klik sub-DAS menampilkan luas km² dan status ikut hitung',subOk);
 await pg.evaluate(()=>document.querySelector('#globe [data-glic]').click());
 // cari
 await pg.click('#globe [data-glcari]');await pg.fill('#globe [data-glq]','GPM 3');await sleep(300);
 cek('cari "GPM 3" menampilkan hasil',await pg.evaluate(()=>[...document.querySelectorAll('#globe .glsr [data-glgo]')].some(b=>/GPM 3/.test(b.textContent))));
 await pg.click('#globe .glsr [data-glgo]');await pg.waitForFunction(()=>!HidroGlobe._map().isMoving(),null,{timeout:20000});await sleep(400);
 cek('memilih hasil cari membuka info objek itu',await pg.evaluate(()=>/GPM 3/.test(document.querySelector('#globe .glinfo').textContent)));
 await pg.click('#globe [data-glcari]');await pg.fill('#globe [data-glq]','zzzz');await sleep(200);cek('kata tak ada → "Tidak ditemukan"',await pg.evaluate(()=>/Tidak ditemukan/.test(document.querySelector('#globe .glsr').textContent)));
 await pg.keyboard.press('Escape');
 // pengaturan lapisan
 await pg.evaluate(()=>document.querySelector('#globe .glp').classList.remove('tutup'));
 await pg.click('#globe [data-glmo="sub"]');
 cek('tombol ⋯ membuka pengaturan (transparansi, label, unduh)',await pg.evaluate(()=>{const s=document.getElementById('glset-sub');return !!s&&!!s.querySelector('[data-glop]')&&!!s.querySelector('[data-gllb]')&&s.querySelectorAll('[data-glex]').length===2}));
 await pg.evaluate(()=>{const r=document.querySelector('[data-glop="sub"]');r.value=50;r.dispatchEvent(new Event('input',{bubbles:true}))});
 cek('transparansi 50% mengubah fill-opacity sub-DAS',await pg.evaluate(()=>JSON.stringify(HidroGlobe._map().getPaintProperty('sub','fill-opacity')).includes('0.11')));
 await pg.evaluate(()=>{const c=document.querySelector('[data-gllb="sub"]');c.click()});await pg.evaluate(()=>HidroGlobe._map().jumpTo({zoom:13}));await sleep(300);
 cek('label sub-DAS dapat dimatikan',await pg.evaluate(()=>[...document.querySelectorAll('.gllb.sbl')].every(e=>e.style.display==='none')));
 await pg.click('[data-glex="sub|geojson"]');await sleep(400);await pg.click('[data-glex="riv|kml"]').catch(()=>{});
 await pg.click('#globe [data-glmo="riv"]');await pg.click('[data-glex="riv|kml"]');await sleep(400);
 const u=await pg.evaluate(()=>window.__unduh);
 const gj=u.find(x=>/_sub\.geojson$/.test(x.filename)),km=u.find(x=>/_riv\.kml$/.test(x.filename));
 let gjOk=false;try{const j=JSON.parse(gj.teks);gjOk=j.type==='FeatureCollection'&&j.features.length>=17&&j.features[0].properties.nama&&isFinite(j.features[0].properties.luas)&&!('warna' in j.features[0].properties)}catch(_){}
 cek('unduh sub-DAS GeoJSON (17+ fitur, ada nama dan luas)',gjOk,gj&&gj.filename);
 cek('unduh sungai KML',!!km&&/<kml/.test(km.teks)&&/<LineString>/.test(km.teks),km&&km.filename);
 // legenda
 await pg.click('#globe .glfab [data-glleg]');
 const lg=await pg.evaluate(()=>document.querySelector('#globe .glleg .glb2').textContent);
 cek('legenda memuat lapisan tampil',/Sub-DAS/.test(lg)&&/Sungai/.test(lg)&&/Outlet/.test(lg),lg.slice(0,120));
 await pg.click('#globe [data-gl="riv"]');
 cek('lapisan dimatikan hilang dari legenda',await pg.evaluate(()=>!/^Sungai$|Sungai(?! utama)/.test([...document.querySelectorAll('#globe .glleg li span')].map(e=>e.textContent).join('|').replace(/Sungai utama/g,''))));
 await pg.click('#globe [data-gl="riv"]');
 if(OUT){await pg.evaluate(()=>document.querySelector('#globe .glp').classList.add('tutup'));await sleep(300);await pg.screenshot({path:OUT+'/peta-hp-legenda.png'})}
 await pg.click('#globe .glfab [data-glleg]');
 // 3D
 await pg.click('#globe [data-glr]');await sleep(1300);
 cek('tombol 3D mati → medan dilepas dan kamera datar',await pg.evaluate(()=>!HidroGlobe._map().getTerrain()&&HidroGlobe._map().getPitch()<1));
 cek('penggeser pembesaran tinggi tersembunyi saat 2D',await pg.evaluate(()=>document.querySelector('#globe .glexr').hidden));
 await pg.click('#globe [data-glr]');await sleep(1300);
 cek('tombol 3D nyala → medan + kamera miring',await pg.evaluate(()=>!!HidroGlobe._map().getTerrain()&&HidroGlobe._map().getPitch()>30));
 await pg.evaluate(()=>{const r=document.querySelector('[data-glex2]');r.value=2.5;r.dispatchEvent(new Event('input',{bubbles:true}))});
 cek('pembesaran tinggi 2,5× diterapkan',await pg.evaluate(()=>HidroGlobe._map().getTerrain().exaggeration===2.5));
 // peta dasar hibrida
 await pg.evaluate(()=>document.querySelector('#globe .glp').classList.remove('tutup'));await pg.click('#globe [data-glb="hyb"]');
 cek('Hibrida = citra Esri + lapisan label',await pg.evaluate(()=>{const m=HidroGlobe._map();return /World_Imagery/.test(m.getStyle().sources.base.tiles[0])&&!!m.getSource('ref')}));
 await pg.click('#globe [data-glb="none"]');
 cek('kembali ke Tanpa: ubin base dan label dilepas',await pg.evaluate(()=>{const m=HidroGlobe._map();return !m.getSource('base')&&!m.getSource('ref')}));
 cek('urutan lapisan: data di atas peta dasar',await pg.evaluate(()=>{const ids=HidroGlobe._map().getStyle().layers.map(l=>l.id);return ids.indexOf('sub')>ids.indexOf('bayang')&&ids.indexOf('gpm')>ids.indexOf('das')}));
 // simpan gambar
 await pg.click('#globe .glfab [data-glcam]');await pg.waitForFunction(()=>window.__unduh.some(x=>/_peta\.png$/.test(x.filename)),null,{timeout:15000}).catch(()=>{});
 const im=await pg.evaluate(()=>window.__unduh.find(x=>/_peta\.png$/.test(x.filename)));
 cek('simpan gambar menghasilkan PNG',!!im&&im.type==='image/png'&&im.size>5000,im);
 await pg.context().close();

 console.log('2. HP 360 px, bahasa Jepang dan Mandarin, tema gelap');
 for(const lang of ['ja','zh']){pg=await ctx({vp:{width:360,height:740},lang,tema:'gelap',base:'none'});await buka(pg);
  const t=await pg.evaluate(()=>({h:document.querySelector('#globe .glt b').textContent,s:[...document.querySelectorAll('#globe .glsec')].map(e=>e.textContent).join('|'),w:document.getElementById('globe').scrollWidth}));
  cek(`judul dan kelompok diterjemahkan (${lang})`,t.h!=='Peta DAS'&&!/DAS dan sungai|Peta dasar/.test(t.s),t);
  cek(`360 px tanpa luapan (${lang})`,t.w<=360,t.w);
  const hb=await pg.evaluate(()=>{const r=[...document.querySelectorAll('#globe .glh > *')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);return Math.max(...r.map(r=>r.right))});
  cek(`tombol kepala muat di 360 px (${lang})`,hb<=360,hb);
  if(OUT&&lang==='ja')await pg.screenshot({path:OUT+'/peta-hp-ja-gelap.png'});
  await pg.context().close()}

 console.log('3. Desktop 1440 px, bahasa Inggris');
 pg=await ctx({vp:{width:1440,height:900},lang:'en',base:'none'});await buka(pg);
 const L=await pg.evaluate(()=>{const r=s=>{const e=document.querySelector(s);return e&&!e.hidden?e.getBoundingClientRect():null};return{p:r('#globe .glp'),l:r('#globe .glleg'),q:r('#globe .glq'),fab:getComputedStyle(document.querySelector('#globe .glfab')).display}});
 cek('desktop: kotak cari di kepala, legenda kiri bawah, panel kanan',L.q&&L.q.width>200&&L.l&&L.l.left<40&&L.p&&L.p.right>1400&&L.fab==='none',L);
 await pg.keyboard.press('Control+f');cek('Ctrl+F memfokuskan kotak cari',await pg.evaluate(()=>document.activeElement&&'glq' in document.activeElement.dataset));
 await pg.keyboard.press('Escape');
 await pg.evaluate(()=>HidroGlobe._map().jumpTo({pitch:0,bearing:0}));await sleep(600);
 p=await titik(pg,'gpm',1);await pg.mouse.move(p.x+40,p.y+40);await sleep(300);
 cek('desktop: bilah bawah mengikuti kursor (Latitude/Longitude)',await pg.evaluate(()=>/Latitude .*Longitude/.test(document.querySelector('#globe .glst').textContent)));
 await pg.mouse.click(p.x,p.y);await sleep(400);
 cek('desktop: kartu info di kiri atas, berbahasa Inggris',await pg.evaluate(()=>{const c=document.querySelector('#globe .glinfo');const r=c.getBoundingClientRect();return !c.hidden&&r.left<120&&r.top<200&&/Latitude/.test(c.textContent)}));
 if(OUT)await pg.screenshot({path:OUT+'/peta-desktop-en.png'});
 await pg.context().close();

 const e2=err.filter(e=>!/firebase|tile|Failed to fetch|AJAXError/i.test(e));cek('tidak ada galat JavaScript',!e2.length,e2.slice(0,5));
 console.log(`\nHasil: ${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
