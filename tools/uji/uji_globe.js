// Uji menu Globe 3D (js/globe.js): pustaka dimuat malas, lapisan pekerjaan, sakelar, zoom ke lapisan,
// zoom ke seluruh DAS, tema gelap, bahasa Inggris, tombol kembali.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_globe.js [folder-tangkapan]
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const U='http://127.0.0.1:8790/index.html',OUT=process.argv[2]||'';
(async()=>{const br=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});const err=[];
 const ctx=async(o)=>{const c=await br.newContext({viewport:o.vp||{width:400,height:820},deviceScaleFactor:o.dsf||1});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(o=>{localStorage.setItem('hidro-bahasa',o.lang||'id');localStorage.setItem('hidro-tema',o.tema||'cerah');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},o);
  const pg=await c.newPage();const req=[];pg.on('request',r=>req.push(r.url()));pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());await pg.goto(U);
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(1500);return{pg,req}};
 const tunggu=pg=>pg.waitForFunction(()=>{const m=HidroGlobe._map();return m&&m.loaded()&&!document.querySelector('#globe .glload')},null,{timeout:60000});
 const bounds=pg=>pg.evaluate(()=>{const b=HidroGlobe._map().getBounds();return[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].map(v=>+v.toFixed(3))});
 const diam=pg=>pg.waitForFunction(()=>!HidroGlobe._map().isMoving(),null,{timeout:20000}).then(()=>sleep(400));

 console.log('1. Pemuatan malas dan pembukaan (HP 400 px, bahasa Indonesia, tema cerah)');
 let {pg,req}=await ctx({dsf:2});
 cek('maplibre belum dimuat sebelum globe dibuka',!req.some(u=>/maplibre/.test(u))&&!(await pg.evaluate(()=>!!window.maplibregl)));
 await pg.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(600);
 cek('menu pekerjaan memuat item Peta DAS 2D/3D',await pg.evaluate(()=>!!document.querySelector('#sheet [data-ui="globe"]')));
 await pg.evaluate(()=>document.querySelector('#sheet [data-ui="globe"]').click());await tunggu(pg);
 cek('maplibre dimuat saat globe dibuka',req.some(u=>/lib\/maplibre\/maplibre-gl\.js/.test(u)));
 cek('peta dasar bawaan Sentinel-2',await pg.evaluate(()=>/eox/.test(HidroGlobe._map().getStyle().sources.base.tiles[0])));
 cek('proyeksi globe aktif',await pg.evaluate(()=>{const p=HidroGlobe._map().getProjection();return p&&p.type==='globe'}));
 const ls=await pg.evaluate(()=>[...document.querySelectorAll('#globe [data-gl]')].map(e=>e.dataset.gl));
 cek('daftar lapisan: das, sub, riv, utama, gpm, sel',['das','sub','riv','utama','gpm','sel'].every(k=>ls.includes(k)),ls);
 cek('setiap lapisan data punya tombol Zoom ke lapisan',await pg.evaluate(()=>[...document.querySelectorAll('#globe [data-gl]')].filter(i=>i.dataset.gl!=='shade').every(i=>i.closest('.gll').querySelector('[data-glz]'))));
 const D=await pg.evaluate(()=>{const d=HidroGlobe._data();return{das:d.das.length,sub:d.sub.length,riv:d.riv.length,gpm:d.gpm.length}});
 cek('batas luar DAS terbentuk (garis tepi yang tidak dipakai bersama)',D.das>=1&&D.sub>=1,D);
 await diam(pg);const b0=await bounds(pg);
 cek('otomatis terbang ke DAS saat dibuka (lebar pandang < 3°)',b0[2]-b0[0]<3,b0);
 if(OUT)await pg.screenshot({path:OUT+'/globe-hp-das.png'});
 // zoom ke tiap lapisan
 await pg.evaluate(()=>HidroGlobe._map().jumpTo({center:[110,0],zoom:2,pitch:0}));await sleep(500);
 for(const k of ['gpm','riv','sub']){await pg.evaluate(()=>document.querySelector('#globe .glp').classList.remove('tutup'));await pg.click(`#globe [data-glz="${k}"]`);await diam(pg);const b=await bounds(pg);
  cek(`Zoom ke lapisan "${k}" memusatkan peta ke Way Apu (bujur 126–127,5)`,b[0]>125&&b[2]<128.5,b);await pg.evaluate(()=>HidroGlobe._map().jumpTo({center:[110,0],zoom:2,pitch:0}));await sleep(300)}
 await pg.click('#globe [data-gldas]');await diam(pg);const bd=await bounds(pg);cek('tombol Zoom ke seluruh DAS',bd[0]>125&&bd[2]<128.5,bd);
 cek('kamera miring 3D setelah zoom DAS',await pg.evaluate(()=>HidroGlobe._map().getPitch()>30));
 // sakelar lapisan
 await pg.evaluate(()=>document.querySelector('#globe .glp').classList.remove('tutup'));
 await pg.click('#globe [data-gl="sub"]');cek('centang Sub-DAS dimatikan → lapisan tersembunyi',await pg.evaluate(()=>HidroGlobe._map().getLayoutProperty('sub','visibility')==='none'));
 await pg.click('#globe [data-gl="sub"]');cek('dinyalakan lagi → tampil',await pg.evaluate(()=>HidroGlobe._map().getLayoutProperty('sub','visibility')==='visible'));
 await pg.click('#globe [data-gl="gpm"]');cek('label titik GPM ikut tersembunyi',await pg.evaluate(()=>[...document.querySelectorAll('.gllb')].filter(e=>e.style.display==='none').length>0));
 await pg.click('#globe [data-gl="gpm"]');
 await pg.click('#globe [data-glr]');cek('relief 3D dapat dimatikan',await pg.evaluate(()=>!HidroGlobe._map().getTerrain()));await pg.click('#globe [data-glr]');
 cek('relief 3D menyala lagi',await pg.evaluate(()=>!!HidroGlobe._map().getTerrain()));
 await pg.click('#globe [data-glb="etopo"]');cek('ganti peta dasar ke Topografi Esri',await pg.evaluate(()=>/World_Topo_Map/.test(HidroGlobe._map().getStyle().sources.base.tiles[0])));
 await pg.click('#globe [data-glb="osm"]');cek('ganti peta dasar ke OSM',await pg.evaluate(()=>/openstreetmap/.test(HidroGlobe._map().getStyle().sources.base.tiles[0])));
 await pg.click('#globe [data-glb="s2"]');cek('ganti ke Sentinel-2 (EOX 2024)',await pg.evaluate(()=>/s2cloudless-2024_3857/.test(HidroGlobe._map().getStyle().sources.base.tiles[0])));
 await diam(pg);if(OUT)await pg.screenshot({path:OUT+'/globe-hp-lapisan.png'});
 // tutup dengan tombol kembali (riwayat peramban/HP)
 await pg.goBack();await sleep(500);cek('tombol kembali menutup globe dan peta dibersihkan',await pg.evaluate(()=>!document.getElementById('globe')&&!HidroGlobe._map()));
 cek('masih di halaman aplikasi setelah kembali',await pg.evaluate(()=>!!document.getElementById('nv')));
 // tombol di tab 3
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await sleep(1500);
 cek('tombol "Buka peta layar penuh" ada di tab 3',await pg.evaluate(()=>!!document.querySelector('#p6 [data-ui="globe"]')));
 await pg.context().close();

 console.log('2. Desktop 1440 px, tema gelap, bahasa Inggris');
 ({pg}=await ctx({vp:{width:1440,height:900},tema:'gelap',lang:'en',dsf:1}));
 await pg.evaluate(()=>HidroGlobe.buka());await tunggu(pg);await diam(pg);
 const t=await pg.evaluate(()=>({h:document.querySelector('#globe .glzd .gll1').textContent,z:document.querySelector('#globe .glzl').getAttribute('aria-label'),bg:getComputedStyle(document.querySelector('#globe .glp')).backgroundColor}));
 cek('teks tombol dalam bahasa Inggris',t.h==='Zoom to whole catchment'&&/^Zoom to layer: /.test(t.z),t);
 cek('panel mengikuti tema gelap',/rgb\((\d+)/.test(t.bg)&&+t.bg.match(/rgb\((\d+)/)[1]<60,t.bg);
 cek('panel lapisan di kanan (desktop)',await pg.evaluate(()=>{const r=document.querySelector('#globe .glp').getBoundingClientRect();return r.right>1400&&r.width<400}));
 if(OUT)await pg.screenshot({path:OUT+'/globe-desktop-gelap.png'});
 await pg.keyboard.press('Escape');await sleep(300);cek('Esc menutup globe',await pg.evaluate(()=>!document.getElementById('globe')));
 await pg.context().close();

 const e2=err.filter(e=>!/firebase|tile|Failed to fetch|AJAXError/i.test(e));cek('tidak ada galat JavaScript',!e2.length,e2.slice(0,5));
 console.log(`\nHasil: ${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
