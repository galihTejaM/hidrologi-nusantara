// Uji peta tab 10 dan peta dasar: rumus bayangan relief terhadap acuan, 4 kartu, legenda dan nama tidak bertumpuk, huruf SVG aman di Android,
// pilihan peta dasar dan warna luar batas DAS (tab 10 dan tab 3), tanpa internet, simpan-pulihkan, pekerjaan lama tetap polos,
// pekerjaan kosong, HP 360 px, laptop, kontras tema cerah dan gelap, 4 bahasa, dan debit tetap. Ubin peta dibuat di sini, tanpa internet.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_peta_cetak.js
const {chromium}=require('playwright'),zlib=require('zlib');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
// PNG polos w x h; warna(x, y) = [r, g, b]
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0}),crc=b=>{let c=0xffffffff;for(const v of b)c=CRC[(c^v)&255]^(c>>>8);return(c^0xffffffff)>>>0};
const png=(w,h,warna)=>{const d=Buffer.alloc((w*3+1)*h);for(let y=0,p=0;y<h;y++){d[p++]=0;for(let x=0;x<w;x++)for(const v of warna(x,y))d[p++]=v}
 const bag=(t,b)=>{const n=Buffer.alloc(4),k=Buffer.alloc(4),i=Buffer.concat([Buffer.from(t),b]);n.writeUInt32BE(b.length);k.writeUInt32BE(crc(i));return Buffer.concat([n,i,k])},H=Buffer.alloc(13);H.writeUInt32BE(w);H.writeUInt32BE(h,4);H.set([8,2,0,0,0],8);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),bag('IHDR',H),bag('IDAT',zlib.deflateSync(d)),bag('IEND',Buffer.alloc(0))])};
const TINGGI=png(256,256,x=>{const z=32768+300+x*2;return[z>>8,z&255,0]}),HIJAU=png(8,8,()=>[40,120,60]);
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={},{meta,putus,tema}={})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route(/^https?:\/\/(?!127)/,r=>{const u=r.request().url(),b=/terrarium/.test(u)?TINGGI:/tiles\.maps\.eox\.at/.test(u)?HIJAU:null;return b&&!putus?r.fulfill({body:b,headers:{'content-type':'image/png','access-control-allow-origin':'*'}}):r.abort()});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=1000)=>new Promise(r=>setTimeout(r,t));window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(900)};
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.dasar=async()=>{for(let i=0;i<120;i++){const s=document.getElementById('plbst').textContent;if(PG.plBase||/tidak dapat/.test(s))return;await jeda(250)}};
   // warna piksel peta dasar di luar DAS (sudut) dan di titik berat DAS
   window.piksel=async()=>{const e=document.getElementById('pldasar'),i=new Image();i.src=e.getAttribute('href');await i.decode();const k=document.createElement('canvas');k.width=i.width;k.height=i.height;const g=k.getContext('2d');g.drawImage(i,0,0);
    const bb=PG.plBB,q=PG.polys.slice().sort((a,b)=>b.area-a.area)[0].rings[0],m=q.reduce((s,v)=>[s[0]+v[0]/q.length,s[1]+v[1]/q.length],[0,0]),px=(x,y)=>[...g.getImageData(x,y,1,1).data].slice(0,3);
    return{luar:px(12,12),dalam:px((m[0]-bb[0])/(bb[2]-bb[0])*i.width,(bb[3]-m[1])/(bb[3]-bb[1])*i.height)}};
   // tulisan yang bertumpuk atau keluar lembar, dalam satuan mm lembar
   window.tumpuk=(id='plsvg',dalam='#plstat text')=>{const s=document.getElementById(id),R=s.getBoundingClientRect(),k=R.width/s.viewBox.baseVal.width,T=[...s.querySelectorAll(dalam)].filter(t=>t.textContent.trim()).map(t=>{const r=t.getBoundingClientRect(),h=r.height*.24;return{t:t.textContent,a:(r.left-R.left)/k,b:(r.top+h-R.top)/k,c:(r.right-R.left)/k,d:(r.bottom-h-R.top)/k}}),W=s.viewBox.baseVal.width,H=s.viewBox.baseVal.height,o=[];
    T.forEach((p,i)=>{if(p.a<5||p.c>W-5||p.b<3||p.d>H-1)o.push(['keluar',p.t,p.a,p.c,p.d]);T.slice(i+1).forEach(q=>{if(p.a<q.c-.2&&q.a<p.c-.2&&p.b<q.d-.1&&q.b<p.d-.1)o.push([p.t,q.t])})});return o};
   window.kecil=()=>[...document.querySelectorAll('#plsvg [font-size],#plsvg2 [font-size]')].filter(e=>+e.getAttribute('font-size')<8).length},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=k=>pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&!LAST)||!window.HidroProyek||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},!!k,{timeout:120000});
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>window.HidroProyek&&typeof HidroProyek.create==='function'&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await pg.siap();
  if(tema)await pg.evaluate(t=>HidroTema.set(t),tema);
  if(meta){await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji peta',meta:m})},meta)]);await sleep(1500);await pg.siap(true)}
  return pg};

 const rumus=(async()=>{const pg=await buka();
  // acuan 1: contoh hitungan di dokumentasi "How Hillshade works" (Horn 1981; kisi 3x3, sel 5, azimut 315, tinggi 45): 153,82 dari 255 karena
  // contoh itu memakai pi = 22/7 (45 derajat = 0,7857142857 rad). Dihitung ulang di sini dengan rumus contoh: 22/7 = 153,82; pi sebenarnya = 154,03.
  const contoh=P=>{const z=45*P/180,A=(360-315+90)*P/180,x=3.125,y=-.525,l=Math.atan(Math.hypot(x,y)),t=Math.atan2(y,-x)+2*P;return 255*(Math.cos(z)*Math.cos(l)+Math.sin(z)*Math.sin(l)*Math.cos(A-t))};
  const a=await pg.evaluate(()=>{const H=HidroPetaDasar,Z=Float32Array.from([2450,2461,2483,2452,2461,2483,2447,2455,2477]),o={t:[H.tinggi(128,0,0),H.tinggi(131,244,128),H.tinggi(127,255,0)],e:H.bayangan(Z,3,3,5,5)[4]*255,b:[]};
   // acuan 2: bidang miring, cos sudut antara garis tegak lurus bidang dan arah cahaya (hitungan vektor)
   for(const [p,s,az,al,zf] of [[0,0,315,45,1],[.2,0,315,45,1],[0,.3,90,30,1],[-.15,.4,200,60,2],[1,-.5,315,45,2]]){const n=7,z=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)z[j*n+i]=100+p*i*30+s*(n-1-j)*20;
    const r=Math.PI/180,c=[Math.sin(az*r)*Math.cos(al*r),Math.cos(az*r)*Math.cos(al*r),Math.sin(al*r)],v=[-p*zf,-s*zf,1],q=Math.max(0,(v[0]*c[0]+v[1]*c[1]+v[2]*c[2])/Math.hypot(...v));o.b.push(Math.max(...H.bayangan(z,n,n,30,20,zf,az,al).map(x=>Math.abs(x-q))))}return o});
  cek('tinggi ubin Terrarium: 0; 1.012,5; dan −1 m',JSON.stringify(a.t)==='[0,1012.5,-1]',a.t);cek('bayangan relief = contoh terbitan (153,82 dengan pi 22/7; 154,03 dengan pi sebenarnya)',Math.abs(contoh(22/7)-153.82)<.005&&Math.abs(a.e-contoh(Math.PI))<.001,[a.e,contoh(22/7),contoh(Math.PI)]);cek('bayangan bidang miring = hitungan vektor (5 keadaan, termasuk tepi)',a.b.every(v=>v<2e-5),a.b);

  const s=await pg.evaluate(async()=>{const o={qp:LAST.mS};await ke(7);await dasar();const K=[...document.querySelectorAll('#p7 .card')];o.k=K.map(k=>k.querySelector('h2').dataset.k||k.querySelector('h2').textContent);o.kk=K.map(k=>[...k.querySelectorAll('.kk')].map(e=>e.textContent));o.b=PG.plBase&&PG.plBase.jenis;o.luar=PG.luar;o.p=await piksel();o.sum=document.getElementById('plsvg').textContent;o.sub=document.querySelectorAll('#plvek path[stroke="#be123c"]').length;return o});
  cek('tab 10 berisi 5 kartu, masing-masing satu kalimat',JSON.stringify(s.k)===JSON.stringify(['Pratinjau dan unduh','Lapisan dan peta dasar','Kertas dan judul','2D genangan banjir','2D banjir di hulu bendungan'])&&s.kk.every(k=>k.length===1&&/^[^.]+\.$/.test(k[0])),[s.k,s.kk]);
  cek('contoh memakai Satelit + relief, luar DAS abu-abu, dalam DAS berwarna',s.b==='satelit'&&s.luar==='abu'&&Math.max(...s.p.luar)-Math.min(...s.p.luar)<6&&s.p.dalam[1]-s.p.dalam[0]>25,s);
  cek('sumber peta dasar tertulis di lembar',/Sentinel-2 cloudless/.test(s.sum)&&/Terrain Tiles/.test(s.sum)&&/OpenStreetMap/.test(s.sum));cek('17 batas sub-DAS tergambar',s.sub===17,s.sub);
  const L=await pg.evaluate(async()=>{const o=[];for(const [pap,ori] of [['A4','L'],['A4','P'],['A3','L'],['A3','P']]){await ubah('plpap',pap);await ubah('plori',ori);for(const m of ['grid','thiessen','isohyet']){PG.method=m;pgRender();await jeda(400);o.push([pap+ori+m,tumpuk(),tumpuk('plsvg','#plvek text'),kecil()])}}PG.method='grid';await ubah('plpap','A4');await ubah('plori','L');return o});
  cek('A4/A3, lanskap/potret, 3 cara hujan wilayah: legenda dan tabel tidak bertumpuk, tidak keluar lembar',L.every(q=>!q[1].length),L.filter(q=>q[1].length));cek('nama di peta tidak bertumpuk',L.every(q=>!q[2].length),L.filter(q=>q[2].length));cek('tidak ada font-size di bawah 8 (batas WebView Android)',L.every(q=>q[3]===0),L.map(q=>q[3]));
  // keadaan padat: legenda tutupan lahan, tanah, dan CN penuh serta 30 titik GPM
  const B=await pg.evaluate(async()=>{const C=PG.plC,o=[],asli=window.cnLegend,nilai=isoVals,P=Array.from({length:30},(_,i)=>({...C.P[i%C.P.length],name:'Stasiun '+(i+1)}));PG.plBase={jenis:'relief',zmn:3,zmx:1720,a:'Relief Terrain Tiles (Mapzen, NASA SRTM, dan lainnya)'};
   isoVals=c=>c.P.map((_,i)=>180+i*7.3);cnLegend=()=>[{k:'hd',t:'Tutupan lahan'},{k:'c',L:['Hutan lahan kering sekunder','Semak dan belukar','Pertanian lahan kering campuran','Sawah','Permukiman','Lahan terbuka','Tubuh air','Padang rumput'].map((n,i)=>({n,c:CDP[i]}))},{k:'hd',t:'Kelompok tanah'},{k:'c',L:['A','B','C','D'].map((n,i)=>({n,c:CDP[i]}))}];
   for(const ori of ['L','P']){PG.pl.ori=ori;const G=plGeom(),s=document.getElementById('plsvg');s.setAttribute('viewBox',`0 0 ${G.W} ${G.H}`);for(const p of [C.P,P]){document.getElementById('plstat').innerHTML=hurufAman(plStatic({...C,P:p},G));o.push([ori,p.length,tumpuk()])}}
   cnLegend=asli;isoVals=nilai;PG.pl.ori='L';pgRender();await dasar();return o});
  cek('legenda penuh dan 30 titik hujan tetap tidak bertumpuk',B.every(q=>!q[2].length),B);
  const w=await pg.evaluate(async()=>{const o={};for(const j of ['relief','jalan','polos','satelit']){await ubah('plbase',j);if(j!=='polos')await dasar();o[j]=[PG.plBase&&PG.plBase.jenis,document.getElementById('pldasar').getAttribute('display'),document.getElementById('plset').dataset.nilai,/Elevasi 3\d\d sampai/.test(document.getElementById('plstat').textContent)]}
   for(const l of ['putih','warna','abu']){await ubah('plluar',l);await jeda(1500);o[l]=[await piksel(),PG.luar]}
   const a=PG.pl.lv.slice();document.querySelector('[data-zt="in"]').click();await jeda(300);o.z=PG.pl.lv[2]<a[2];document.querySelector('[data-zt="full"]').click();await jeda(300);await dasar();
   o.f=[];const b=async(d,t)=>{const r=await plRaster(d,t);o.f.push([r.w,r.h,r.blob.size])};await b(150,'image/png');const p=await plPdf(150);o.pdf=[p.size,(await p.text()).match(/\/Count (\d)/)[1]];o.svg=(plSvgText().match(/<image[^>]*href="data:image/)||[]).length;return o});
  cek('empat pilihan peta dasar jalan, legenda elevasi hanya pada Relief',w.relief[0]==='relief'&&w.relief[3]&&w.jalan[0]==='jalan'&&!w.jalan[3]&&w.polos[0]===null&&w.polos[1]==='none'&&w.satelit[0]==='satelit',[w.relief,w.jalan,w.polos,w.satelit]);
  cek('luar DAS: putih, tetap berwarna, dan abu-abu',Math.min(...w.putih[0].luar)>=235&&w.warna[0].luar[1]-w.warna[0].luar[0]>25&&Math.max(...w.abu[0].luar)-Math.min(...w.abu[0].luar)<6&&Math.max(...w.abu[0].luar)<235,[w.putih,w.warna,w.abu]);
  cek('tombol perbesar dan tampilan penuh jalan',w.z);cek('PNG 150 dpi A4, PDF 2 halaman, dan SVG memuat peta dasar',w.f[0][0]===1754&&w.f[0][1]===1240&&w.f[0][2]>50000&&w.pdf[1]==='2'&&w.svg===1,[w.f,w.pdf,w.svg]);
  const t=await pg.evaluate(async()=>{await ubah('plluar','putih');await ke(6);await jeda(1500);const k=document.getElementById('lfmap').closest('.cc'),o={lipat:k.classList.contains('min')};k.querySelector('h2').click();await jeda(2500);const tirai=()=>document.querySelector('#lfmap [class*="hntirai"] path')?.getAttribute('fill');Object.assign(o,{v:document.getElementById('lfluar').value,no:[...document.querySelectorAll('#lfmap .lfno')].map(e=>e.textContent.trim()),t:tirai()});
   for(const b of ['relief','satelit']){await ubah('lfbase',b);await jeda(1500);o[b]=document.querySelectorAll('#lfmap canvas.leaflet-tile').length}pgRender();await jeda(60);pgRender();await jeda(500);/* digambar ulang sebelum yang lama siap: tidak boleh ada galat */await ubah('lfluar','warna');o.w=[PG.luar,!!tirai()];o.qp=LAST.mS;return o});
  cek('peta tab 3 langsung tampil saat kartunya dibuka; pilihan luar DAS sama dengan tab 10, relief tampil, titik GPM bernomor',t.v==='putih'&&t.lipat&&t.t==='#fff'&&t.relief>0&&t.satelit>0&&t.w[0]==='warna'&&!t.w[1]&&t.no.join()==='1,2,3,4,5,6,7,8',t);
  cek('debit T2 tetap 518,9 m³/s',Math.abs(t.qp-518.9)<.05&&s.qp===t.qp,[s.qp,t.qp]);await pg.context().close()})();
 const simpan=(async()=>{const pg=await buka('id',{},{meta:{awal:'contoh'}}),baca=()=>pg.evaluate(async()=>{await ke(7);await jeda(1500);return[document.getElementById('plbase').value,document.getElementById('plluar').value,document.getElementById('lfluar').value,PG.pl.base,PG.luar]});
  await pg.evaluate(async()=>{await ke(7);await ubah('plbase','relief');await ubah('plluar','putih');await HidroProyek.save()});await pg.reload();await sleep(1000);await pg.siap(true);const a=await baca();
  cek('peta dasar dan warna luar DAS tersimpan lalu pulih',a.join()==='relief,putih,putih,relief,putih',a);
  await pg.evaluate(async()=>{const p=await HidroProyek.get(HidroProyek.current().id);['#plbase','#plluar','#lfluar'].forEach(k=>delete p.fields[k]);await HidroProyek.put(p)});await pg.reload();await sleep(800);await pg.siap(true);const b=await baca();
  cek('pekerjaan lama tanpa pilihan ini tetap polos dan berwarna seperti semula',b.join()==='polos,warna,warna,polos,warna',b);await pg.context().close()})();

 const kosong=(async()=>{const pg=await buka('id',HP,{meta:{awal:'kosong'}});const a=await pg.evaluate(async()=>{tab(7);await jeda(1500);const e=document.getElementById('p7');return{k:e.querySelectorAll('.card').length,t:e.textContent,w:document.documentElement.scrollWidth}});
  cek('pekerjaan kosong: tab 10 berisi pesan data belum ada dan dua kartu 2D kosong, tanpa Way Apu, tidak melebar',a.k===3&&/belum dapat dibuat/.test(a.t)&&!/Way Apu/.test(a.t)&&a.w<=360,a);await pg.context().close();
  const pt=await buka('id',{},{putus:true}),b=await pt.evaluate(async()=>{await ke(7);await dasar();const r=await plRaster(96,'image/png');return{s:document.getElementById('plbst').textContent,g:document.getElementById('pldasar').getAttribute('display'),n:document.querySelectorAll('#plvek path').length,r:r.blob.size,sum:/Sentinel/.test(document.getElementById('plstat').textContent)}});
  cek('tanpa internet: pesan jelas, peta tanpa peta dasar tetap bisa diunduh',/tidak dapat dimuat/.test(b.s)&&b.g==='none'&&b.n>20&&b.r>20000&&!b.sum,b);await pt.context().close()})();

 const layar=(async()=>{const ukur=(pg,hp)=>pg.evaluate(async hp=>{const r={lebar:[],k:[],kecil:[],buka:[]};
   const rgb=s=>s.match(/[\d.]+/g).map((v,i)=>/^color\(/.test(s)&&i<3?v*255:+v),lum=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},
    bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,q=rgb(c);if(q.length===3||q[3]>=.99)return q}return document.documentElement.classList.contains('gelap')?[0,0,0]:[255,255,255]};
   for(const t of ['cerah','gelap']){HidroTema.set(t);await ke(7);for(const c of document.querySelectorAll('#p7 .cc')){if(c.classList.contains('min'))c.querySelector('h2').click();await jeda(500);c.querySelectorAll('details').forEach(d=>{d.open=true});await jeda(300);r.buka.push(!c.classList.contains('min'));r.lebar.push(document.documentElement.scrollWidth-innerWidth);
     c.querySelectorAll('.kk,.sm,.rin li,summary,label,.btn,.lyrls *').forEach(e=>{if(!e.getClientRects().length||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))return;const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg(e)),v=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(v<4.5)r.k.push([t,e.className||e.tagName,+v.toFixed(2),e.textContent.slice(0,30)])});
     if(hp)c.querySelectorAll('summary,.btn,select,input:not([type=checkbox]):not([type=range])').forEach(e=>{const b=e.getBoundingClientRect();if(b.height&&b.height<40)r.kecil.push([e.textContent.slice(0,20)||e.id,Math.round(b.height)])})}}
   if(hp){const b=document.querySelector('[data-pllebar]'),k=b.closest('.cc');if(k.classList.contains('min'))k.querySelector('h2').click();await jeda(500);const s=document.getElementById('plsvg'),l0=s.getBoundingClientRect().width;b.click();await jeda(300);r.besar=[l0,s.getBoundingClientRect().width,document.documentElement.scrollWidth]}
   return r},hp);
  const hp=await buka('id',HP),a=await ukur(hp,true);cek('HP 360 px: tidak melebar, tiap kartu bisa dibuka',a.lebar.length===10&&a.lebar.every(v=>v<=0)&&a.buka.every(Boolean),[a.lebar,a.buka]);cek('HP: tombol dan isian mudah disentuh (≥ 40 px)',!a.kecil.length,a.kecil);
  cek('HP: kontras ≥ 4,5:1 tema cerah dan gelap',!a.k.length,a.k.slice(0,10));cek('HP: Perbesar pratinjau memperbesar lembar tanpa melebarkan halaman',a.besar[1]>a.besar[0]*1.8&&a.besar[2]<=360,a.besar);await hp.context().close();
  const lp=await buka('id'),b=await ukur(lp,false);cek('laptop: tidak melebar, kontras ≥ 4,5:1 tema cerah dan gelap',b.lebar.every(v=>v<=0)&&!b.k.length,[b.lebar,b.k.slice(0,10)]);await lp.context().close()})();

 const bahasa=(async()=>{for(const b of ['en','zh','ja']){const pg=await buka(b);const s=await pg.evaluate(async()=>{await ke(7);await ubah('plbase','relief');await dasar();await jeda(1200);const o=[];document.querySelectorAll('#p7 .kk,#p7 .rin,#p7 .cc>h2,#p7 label,#p7 option,#p7 .btn,#p7 .lip>summary,#plsvg text,#plsvg2 text').forEach(e=>{const k=e.cloneNode(true);k.querySelectorAll('.notr').forEach(x=>x.remove());o.push(k.textContent.replace(/\s+/g,' ').replace(PG.pl.title,'').trim())});return{o,t:tumpuk(),n:document.getElementById('plset').dataset.nilai}});
  const m=[...s.o,s.n].filter(t=>/(^|[^\p{L}])(yang|dan|dengan|untuk|dari|tidak|belum|atau|dipakai|digunakan|hujan|luas|batas|sungai|titik|peta|lembar|hulu|hilir|jarak|kertas|judul|unduh|perbesar|skala|elevasi|abu|putih|warna|dibuat|halaman|oleh|jalan|legenda|lanskap|potret)(?!\p{L})/iu.test(t));
  cek(b.toUpperCase()+': kartu dan lembar peta diterjemahkan',s.o.length>80&&!m.length,[...new Set(m)].map(t=>t.slice(0,120)));cek(b.toUpperCase()+': legenda tidak bertumpuk',!s.t.length,s.t);await pg.context().close()}})();
 const bagian={rumus,simpan,kosong,layar,bahasa};await Promise.all(Object.values(bagian).map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
