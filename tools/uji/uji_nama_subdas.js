// Uji nama sub-DAS mengikuti data impor: nama dari <name>, atribut QGIS (ExtendedData), dan tabel ArcGIS (description),
// nama tetap dipakai saat DAS dibagi otomatis dari DEM, peringatan sebelum sub-DAS impor diganti, dan 4 bahasa. Tidak perlu internet.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_nama_subdas.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(b='id')=>{const c=await br.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=t=>new Promise(r=>setTimeout(r,t));
   // tiga sub-DAS persegi pada DEM uji: W1000 kiri atas, W1010 kanan atas, W1020 bawah
   window.KOTAK={W1000:[0,0,40,42],W1010:[40,0,81,42],W1020:[0,42,81,81]};const d=0.001,w=120,n=-2;
   window.cincin=k=>{const [a,b2,c2,e]=KOTAK[k];return[[a,b2],[c2,b2],[c2,e],[a,e],[a,b2]].map(([x,y])=>[w+x*d,n-y*d])};
   window.kmlUji=isi=>'<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'+Object.keys(KOTAK).map(k=>`<Placemark>${isi(k)}<Polygon><outerBoundaryIs><LinearRing><coordinates>${cincin(k).map(v=>v.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`).join('')+'</Document></kml>';
   // DEM uji: dua anak sungai bertemu di baris 40, lalu satu sungai ke selatan
   window.demUji=()=>{const nx=81,ny=81,G={w,n,s:n-ny*d,e:w+nx*d,nx,ny,z:new Float32Array(nx*ny),name:'y',sumber:'dem'};
    const jr=(p,a,b)=>{const L=(b[0]-a[0])**2+(b[1]-a[1])**2,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/L));return Math.hypot(p[0]-a[0]-t*(b[0]-a[0]),p[1]-a[1]-t*(b[1]-a[1]))};
    for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const p=[c,r],k=Math.min(jr(p,[12,10],[40,40]),jr(p,[68,10],[40,40]),jr(p,[40,40],[40,80]));G.z[r*nx+c]=8*Math.min(k,24)+3*(ny-r)-(r<4||c<4||c>76?60:0)}return G}},b);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroDelineasi&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await sleep(1500);
  await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="6"]').click();await jeda(800)});return pg};
 const pg=await buka();
 const a=await pg.evaluate(()=>{const n=s=>parseKml(s).polys.map(p=>p.name).join();return{
  nama:n(kmlUji(k=>`<name>${k}</name>`)),qgis:n(kmlUji(k=>`<ExtendedData><SchemaData><SimpleData name="OBJECTID">7</SimpleData><SimpleData name="Name">${k}</SimpleData></SchemaData></ExtendedData>`)),
  arcgis:n(kmlUji(k=>`<name>Subbasin</name><description><![CDATA[<table><tr><td>GridID</td><td>5</td></tr><tr><td>Name</td><td>${k}</td></tr></table>]]></description>`)),
  tanpa:n(kmlUji(()=>'')),satu:n(kmlUji(()=>'<name>DAS</name>')),bersih:Object.keys(parseKml(kmlUji(k=>`<name>${k}</name>`)).polys[0]).join()}});
 cek('nama dari <name>, atribut QGIS, dan tabel ArcGIS: W1000, W1010, W1020',[a.nama,a.qgis,a.arcgis].every(v=>v==='W1000,W1010,W1020'),a);
 cek('tanpa nama dan atribut: tetap Sub-DAS 1–3; nama sama tanpa atribut tetap satu poligon',a.tanpa==='Sub-DAS 1,Sub-DAS 2,Sub-DAS 3'&&a.satu==='DAS'&&a.bersih==='name,rings,on',a);
 const siap=(pg,isi)=>pg.evaluate(async isi=>{PG.rivers=[];PG.dem=null;PG.polys=parseKml(kmlUji(k=>`<name>${isi==='sd'?'SD-'+(+k[3]+1):k}</name>`)).polys;pgRender();await jeda(500);const G=demUji(),R=HidroDelineasi.deliniasi(G,G.n-79.5*.001,G.w+40.5*.001);HidroDelin.res=R;HidroDelin.backup=null;HidroDelin.amb=0.1;HidroDelineasi.pasang();await jeda(200);
  const b=document.querySelector('[data-dl="bagi"]'),w=b.closest('div').previousElementSibling;return{w:w&&w.classList.contains('w')?w.textContent:'',pri:b.classList.contains('pri'),lebar:document.documentElement.scrollWidth}},isi);
 const w=await siap(pg,'w');
 cek('sebelum dibagi: ada peringatan 3 sub-DAS impor akan diganti, tombol bagi tidak ditonjolkan, HP 360 px tidak melebar',/3 sub-DAS impor akan diganti/.test(w.w)&&/Tidak perlu ditekan/.test(w.w)&&!w.pri&&w.lebar<=360,w);
 // tombol bagi dan pakai bertanya dulu; belum ada yang berubah sampai pilihan pertama ditekan
 const ty=await pg.evaluate(async()=>{const o={},k=async d=>{document.querySelector(`[data-dl="${d}"]`).click();await jeda(500)},q=()=>(document.getElementById('dltanya')||{}).innerText||'',n=()=>PG.polys.map(p=>p.name).join(),q0=LAST.mS,h=document.getElementById('delbox');if(!h.offsetHeight){h.closest('.card').querySelector('h2').click();await jeda(500)}await k('bagi');o.bagi=q();o.n1=n();o.lebar=document.documentElement.scrollWidth;o.fokus=document.activeElement.dataset.dl;await k('tetap');o.tutup=q();o.msg=document.getElementById('dlmsg').textContent;await k('pakai');o.pakai=q();await k('tetap');o.n2=n();o.q=LAST.mS===q0;return o});
 cek('tombol bagi dan pakai: ada konfirmasi, "Tetap memakai" tidak mengubah batas dan Qp',/Ganti 3 sub-DAS impor\?/.test(ty.bagi)&&/jumlah sub-DAS dan debit dapat berubah/.test(ty.bagi)&&/satu batas DAS/.test(ty.pakai)&&ty.tutup===''&&/tetap digunakan/.test(ty.msg)&&ty.n1==='W1000,W1010,W1020'&&ty.n2===ty.n1&&ty.q&&ty.lebar<=360&&ty.fokus==='tetap',ty);
 const A0=await pg.evaluate(()=>document.getElementById('iA').value);
 const b=await pg.evaluate(async()=>{document.querySelector('[data-dl="bagi"]').click();await jeda(300);document.querySelector('[data-dl="ganti"]').click();await jeda(2200);const pus=p=>{const r=p.rings[0];return[r.reduce((a,v)=>a+v[0],0)/r.length,r.reduce((a,v)=>a+v[1],0)/r.length]};
  return{p:PG.polys.map(p=>[p.name,+p.area.toFixed(2),...pus(p).map((v,i)=>Math.round((i?-2-v:v-120)*1000))]),msg:HidroDelin.msg,A:document.getElementById('iA').value,sb:[...document.querySelectorAll('#sbbox td:first-child')].map(e=>e.textContent.trim()).filter(t=>/^W/.test(t)).slice(0,9)}});
 const letak=n=>b.p.find(p=>p[0]===n);
 cek('sesudah dibagi: nama tetap W…, sesuai letaknya, tidak ada SD-n, tiap nama hanya sekali',b.p.length>=3&&b.p.every(p=>/^W10[012]0(-\d+)?$/.test(p[0]))&&new Set(b.p.map(p=>p[0])).size===b.p.length&&letak('W1000')[2]<40&&letak('W1010')[2]>40&&letak('W1020')[3]>letak('W1000')[3]&&/Namanya mengikuti sub-DAS impor/.test(b.msg),b);
 cek('tabel Parameter DAS memakai nama yang sama',b.p.every(p=>b.sb.includes(p[0])),b);
 // satu sub-DAS impor menutup beberapa bagian: bagian lain diberi akhiran
 const s=await pg.evaluate(()=>{const G=demUji(),R=HidroDelineasi.deliniasi(G,G.n-79.5*.001,G.w+40.5*.001),P=HidroDelineasi.pecah(R,.1),lama=PG.polys,asal=HidroDelin.asal;HidroDelin.asal=null;PG.polys=[{name:'W1',rings:[[[119.9,-2.2],[120.2,-2.2],[120.2,-1.9],[119.9,-1.9]]],on:true},{name:'W2',rings:[[[130,1],[130.1,1],[130.1,1.1]]],on:true}];HidroDelineasi.namai(P,G);const o=P.subs.map(x=>x.nama);
  PG.polys=[{name:'SD-1',rings:PG.polys[0].rings,on:true},{name:'SD-2',rings:PG.polys[1].rings,on:true}];const Q=HidroDelineasi.pecah(R,.1),n=HidroDelineasi.namai(Q,G);PG.polys=lama;HidroDelin.asal=asal;return{o,n,q:Q.subs.map(x=>x.nama)}});
 cek('satu sub-DAS impor untuk beberapa bagian: W1, W1-2, W1-3; hasil bagi lama (SD-n) dinomori ulang',s.o[0]==='W1'&&s.o[1]==='W1-2'&&s.o[2]==='W1-3'&&s.n===0&&s.q.every((n,i)=>n==='SD-'+(i+1)),s);
 const k=await pg.evaluate(async()=>{document.querySelector('[data-dl="balik"]').click();await jeda(1200);return[PG.polys.map(p=>p.name).join(),document.getElementById('iA').value]});
 cek('"Kembalikan batas sebelumnya" memulihkan nama W1000, W1010, W1020 dan luas di Parameter DAS',k[0]==='W1000,W1010,W1020'&&b.A!==A0&&k[1]===A0,[A0,b.A,k]);await pg.context().close();
 await Promise.all(['en','zh','ja'].map(async h=>{const q=await buka(h),x=await siap(q,'w'),ty=await q.evaluate(async()=>{let o='';for(const d of ['bagi','pakai']){document.querySelector(`[data-dl="${d}"]`).click();await jeda(900);o+=document.getElementById('dltanya').innerText;document.querySelector('[data-dl="tetap"]').click();await jeda(900)}return o+document.getElementById('dlmsg').textContent}),y=await q.evaluate(async()=>{await HidroDelineasi.bagi();await jeda(1200);return document.getElementById('dlmsg').textContent});
  cek(h.toUpperCase()+': peringatan dan pesan diterjemahkan',x.w.length>10&&!/diganti|ditekan/.test(x.w)&&y.length>10&&!/Namanya|dibagi/.test(y)&&!/Ganti|Tetap|Batas|Semua|dipakai|digunakan|Bagi|Pakai/.test(ty),[x.w,y,ty]);await q.context().close()}));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
