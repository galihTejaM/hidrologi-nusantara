// Uji CN otomatis dari data global (js/cn-otomatis.js).
// Jalankan: npx http-server www -p 8790 -s -c-1  lalu  node tools/uji/uji_cn_otomatis.js [folder-cn-data]
// Folder bawaan: cn-data/ di akar repo (ubin WorldCover + HYSOGs). Permintaan */cn-data/* dialihkan ke folder itu.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),zlib=require('zlib');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const U='http://127.0.0.1:8790/index.html';
const DIR=process.argv[2]||path.join(__dirname,'..','..','cn-data');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,700))}};
(async()=>{const br=await chromium.launch();let ambil=0;
 const buka=async lang=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/\/cn-data\//,r=>{const p=path.join(DIR,decodeURIComponent(new URL(r.request().url()).pathname.split('/cn-data/')[1]));ambil++;
   if(!fs.existsSync(p))return r.fulfill({status:404,body:''});r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(p)})});
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroCNA&&PG.polys.length,null,{timeout:60000});await sleep(1500);
  await pg.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await sleep(1200);return pg};

 console.log('1. Fungsi raster (data sintetis)');const pg=await buka('id');
 const u=await pg.evaluate(()=>{const H=HidroCNA,nx=37,ny=23,a=new Uint8Array(nx*ny);for(let i=0;i<a.length;i++)a[i]=((i*7919)%13)%4;
  const R={a,nx,ny,w:100,n:-2,d:0.01};const L=H.keLapisan(R,['','x','y','z'],{file:'t.json',src:'wc',info:{}});let A=0;L.lyrs[0].feats.forEach(q=>{A+=(q.bb[2]-q.bb[0])*(q.bb[3]-q.bb[1])});
  const nz=a.filter(v=>v).length;const r=H.rle(a);let s=0;for(let i=1;i<r.length;i+=2)s+=r[i];
  const M=H.modus({a:new Uint8Array([1,1,2,2, 1,3,2,2, 0,0,3,3, 0,0,3,1]),nx:4,ny:4,w:0,n:0,d:1},2);
  return{A,nz:nz*1e-4,s,n:a.length,feats:L.lyrs[0].feats.length,M:[...M.a],nm:[...new Set(L.lyrs[0].feats.map(q=>q.a.kelas))].sort()}});
 cek('luas persegi gabungan = jumlah sel berdata',Math.abs(u.A-u.nz)<1e-9,u);
 cek('RLE mencakup semua sel',u.s===u.n,u);
 cek('modus 2×2 (seri → kode terkecil, sel kosong diabaikan)',JSON.stringify(u.M)===JSON.stringify([1,2,0,3]),u.M);
 cek('nama kelas terbawa',JSON.stringify(u.nm)==='["x","y","z"]',u.nm);

 console.log('2. Way Apu (data contoh): pratinjau tidak mengubah angka lain');
 const cn0=await pg.evaluate(()=>document.getElementById('iCN').value);
 const ada=await pg.evaluate(()=>!!document.getElementById('cnaget'));cek('tombol Hitung CN otomatis ada di kartu CN',ada);
 await pg.evaluate(()=>document.getElementById('cnaget').click());
 await pg.waitForFunction(()=>CNA.st==='siap'||CNA.st==='gagal',null,{timeout:60000});await sleep(500);
 const P=await pg.evaluate(()=>{const R=HidroCNA.hitung();return{st:CNA.st,msg:CNA.msg,cn:R&&R.tot.cn,cov:R&&R.tot.cov,area:R&&R.tot.area,ring:(document.getElementById('cnaring')||{}).textContent,
  warn:[...document.querySelectorAll('#cnawarn li')].map(l=>l.textContent),k:(document.getElementById('cnak')||{}).textContent,lc:R&&R.aL.map(o=>[o.c,+o.a.toFixed(3)]),hs:R&&R.aS.map(o=>[o.c,+o.a.toFixed(3)]),
  iCN:document.getElementById('iCN').value,PGlc:!!PG.lc,bb:dasBB(),polys:PG.polys.filter(p=>p.on).map(p=>p.rings)}});
 cek('pratinjau siap',P.st==='siap',P.msg);
 cek('CN tertimbang wajar (30–100)',P.cn>30&&P.cn<=100,P.cn);
 cek('cakupan ≥ 99%',P.cov>=99,P.cov);
 cek('iCN tidak berubah sebelum Pakai',P.iCN===cn0,[P.iCN,cn0]);
 cek('lapisan PG.lc belum terpasang',!P.PGlc);
 cek('peringatan resolusi + tahun 2021 tampil',P.warn.some(w=>/Resolusi/.test(w))&&P.warn.some(w=>/2021/.test(w)),P.warn);
 cek('nilai AMC I < II < III tampil',/AMC I/.test(P.k||'')&&/AMC III/.test(P.k||''),P.k);
 console.log('    CN II =',P.cn.toFixed(2),'luas',P.area.toFixed(2),'km²');P.warn.forEach(w=>console.log('    !',w));

 // pembanding independen: sel tutupan lahan 1/1200° yang pusatnya di dalam DAS, HSG dari sel 1/480° yang memuat pusat itu
 const rd=(j,n,lon,lat)=>{const f=path.join(DIR,j,(lat<0?'S'+String(-lat).padStart(2,'0'):'N'+String(lat).padStart(2,'0'))+'E'+String(lon).padStart(3,'0')+'.bin');return fs.existsSync(f)?zlib.inflateSync(fs.readFileSync(f)):null};
 const D=await pg.evaluate(()=>{const o={};HidroCNA.LCN.forEach((l,i)=>{if(i)o[i]=CNA.pv.lc.map[l]});const h={};Object.keys(HidroCNA.HSN).forEach(k=>h[k]=CNA.soil0=CNA.pv.soil.map[HidroCNA.HSN[k]]);
  const rows=[...CNT,...CNX];return{o,h,rows}});
 const inPoly=(x,y,rings)=>{let c=false;rings.forEach(r=>{for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[j],b=r[i];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}});return c};
 let sw=0,sc=0;const bb=P.bb,T=new Map();const tile=(j,n,lo,la)=>{const k=j+lo+la;if(!T.has(k))T.set(k,rd(j,n,lo,la));return T.get(k)};
 for(let r=Math.floor(-bb[3]*1200);r<Math.ceil(-bb[1]*1200);r++)for(let c=Math.floor(bb[0]*1200);c<Math.ceil(bb[2]*1200);c++){const x=(c+.5)/1200,y=-(r+.5)/1200;if(!P.polys.some(R=>inPoly(x,y,R)))continue;
  const lo=Math.floor(x),la=Math.floor(y),tl=tile('lc',1200,lo,la),th=tile('hsg',480,lo,la);if(!tl||!th)continue;const v=tl[(Math.floor((la+1-y)*1200))*1200+Math.floor((x-lo)*1200)],hv=th[Math.floor((la+1-y)*480)*480+Math.floor((x-lo)*480)];
  const m=D.o[v],h=D.h[hv];if(m===undefined||m===null||m<0||!h)continue;const cn=D.rows[m][1+'ABCD'.indexOf(h)];sw++;sc+=cn}
 const cnRef=sc/sw;console.log('    pembanding independen (pusat sel 93 m):',cnRef.toFixed(2),'dari',sw,'sel');
 cek('CN aplikasi ≈ pembanding independen (|Δ| < 0,5)',Math.abs(cnRef-P.cn)<0.5,[P.cn,cnRef]);

 console.log('3. Ubah padanan → CN berubah, angka lain tetap');
 const ch=await pg.evaluate(async()=>{const s=document.querySelector('select[data-cnam="lc"]');const c=s.dataset.c;const before=HidroCNA.hitung().tot.cn;
  s.value=String(cnIdx('Indonesia: Rawa'));s.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,300));return{c,before,after:HidroCNA.hitung().tot.cn,iCN:document.getElementById('iCN').value}});
 cek('CN dihitung ulang setelah padanan diubah',Math.abs(ch.after-ch.before)>0.01,ch);cek('iCN tetap',ch.iCN===cn0);
 const ref=await pg.evaluate(async()=>{const s=document.getElementById('cnref');s.value=s.value==='id'?'tr55':'id';s.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,400));return{st:CNA.st,cn:HidroCNA.hitung().tot.cn}});
 cek('ganti acuan TR-55/Indonesia tetap pratinjau',ref.st==='siap'&&isFinite(ref.cn),ref);
 const amc=await pg.evaluate(async()=>{const s=document.getElementById('cnaamc');s.value='3';s.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,300));return document.getElementById('cnause').textContent});
 cek('tombol Pakai memakai CN AMC III',/Pakai CN/.test(amc),amc);

 console.log('4. Pakai → lapisan terpasang + iCN terisi; Kembalikan → semula');
 const pk=await pg.evaluate(async()=>{const R=HidroCNA.hitung(),c2=R.slope?R.tot.cns:R.tot.cn,v=Math.min(100,23*c2/(10+0.13*c2));document.getElementById('cnause').click();
  for(let i=0;i<100&&CNA.st!=='idle';i++)await new Promise(r=>setTimeout(r,150));await new Promise(r=>setTimeout(r,600));
  return{harap:+v.toFixed(1),iCN:+document.getElementById('iCN').value,lc:PG.lc&&PG.lc.src,soil:PG.soil&&PG.soil.src,lcf:[CNA.berkas.lc].map(f=>f.name+':'+f.size),cnc:CNC&&CNC.tot.cn,pvcn:c2,msg:CNA.msg,both:CNC&&CNC.both,
   x:typeof T!=='undefined'}});
 cek('iCN = CN AMC III pratinjau',Math.abs(pk.iCN-pk.harap)<0.051,pk);cek('lapisan WorldCover + HYSOGs terpasang',pk.lc==='wc'&&pk.soil==='hysogs',pk);
 cek('CN kartu utama = CN pratinjau (AMC II)',Math.abs(pk.cnc-pk.pvcn)<1e-9||(!isFinite(pk.cnc)&&!isFinite(pk.pvcn)),[pk.cnc,pk.pvcn]);
 cek('berkas JSON ringkas di input #lcf (< 400 KB)',pk.lcf.length===1&&+pk.lcf[0].split(':')[1]<4e5,pk.lcf);
 const rt=await pg.evaluate(async()=>{const f=CNA.berkas.lc;const L=await cnaLoadFile(f);let n=0;L.ras.a.forEach(v=>{if(v)n++});let m=0;CNA.state;PG.lc.ras.a.forEach(v=>{if(v)m++});
  return{n,m,map:JSON.stringify(L.map)===JSON.stringify(PG.lc.map)}});
 cek('berkas dibaca ulang identik (sel + padanan)',rt.n===rt.m&&rt.map,rt);
 const kb=await pg.evaluate(async()=>{document.getElementById('cnaundo').click();for(let i=0;i<100&&CNA.bak;i++)await new Promise(r=>setTimeout(r,150));await new Promise(r=>setTimeout(r,400));
  return{iCN:document.getElementById('iCN').value,lc:!!PG.lc,soil:!!PG.soil}});
 cek('Kembalikan: iCN semula, lapisan dilepas',kb.iCN===cn0&&!kb.lc&&!kb.soil,[kb,cn0]);
 // _leaflet_pos: galat bawaan Leaflet saat peta digambar ulang ketika animasi berjalan (juga muncul saat unggah KML biasa)
 cek('tanpa galat halaman',!pg.err.filter(e=>!/_leaflet_pos/.test(e)).length,pg.err);

 console.log('5. Laporan dan Excel memuat CN otomatis');
 await pg.evaluate(async()=>{document.getElementById('cnaget').click()});await pg.waitForFunction(()=>CNA.st==='siap',null,{timeout:60000});
 await pg.evaluate(async()=>{document.getElementById('cnause').click();for(let i=0;i<100&&CNA.st!=='idle';i++)await new Promise(r=>setTimeout(r,150))});await sleep(800);
 const lap=await pg.evaluate(()=>{const t=typeof cnaLaporan==='function'?cnaLaporan():null;const x=typeof cnaExcel==='function'?cnaExcel():null;return{t,x}});
 cek('kalimat laporan menyebut WorldCover, HYSOGs, dan CN',lap.t&&/WorldCover/.test(lap.t.p)&&/HYSOGs/.test(lap.t.p),lap.t);
 cek('tabel Excel CN_Otomatis berisi sumber dan padanan',lap.x&&lap.x.length>8&&lap.x.some(r=>/CC BY/.test(r.join(' '))),lap.x&&lap.x.slice(0,4));
 const xa=await pg.evaluate(async()=>{await new Promise((ok,no)=>{if(window.ExcelJS)return ok();const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const D=HidroExcel.data(),wb=HidroExcel.build(ExcelJS,D),ws=wb.getWorksheet('Pemeriksaan');if(!ws)return{ada:false};let judul=null,rumus=null,apl=null;
  ws.eachRow((row,i)=>{const a=row.getCell(1).value;if(typeof a==='string'&&a.startsWith('E. CN otomatis'))judul=i;if(typeof a==='string'&&a.startsWith('CN AMC II tertimbang luas')){const b=row.getCell(2).value;rumus=b&&b.formula;apl=row.getCell(7).value}});
  // hitung rumus SUMPRODUCT secara manual dari sel isian
  let sa=0,sw=0;if(judul)for(let i=judul+3;;i++){const e=ws.getRow(i).getCell(5).value,fv=ws.getRow(i).getCell(6).value;if(typeof e!=='number')break;sa+=e;sw+=e*fv}
  const buf=await wb.xlsx.writeBuffer();return{ada:true,judul,rumus,apl,manual:sw/sa,n:buf.byteLength}});
 cek('Excel analisa: lembar Pemeriksaan bagian E. CN otomatis dengan rumus SUMPRODUCT',xa.ada&&xa.judul&&/SUMPRODUCT/.test(xa.rumus||''),xa);
 cek('Excel analisa: Σ(CN·A)/ΣA dari sel = CN aplikasi',Math.abs(xa.manual-xa.apl)<1e-6,xa);
 const wd=await pg.evaluate(async()=>{try{return JSON.stringify(await rpBuild0())}catch(e){return 'ERR '+e.message}});
 cek('laporan Word (jurnal) memuat kalimat CN otomatis + rujukan',/WorldCover 10 m tahun 2021/.test(wd)&&/HYSOGs250m/.test(wd)&&/Zanaga/.test(wd)&&/Ross, C. W./.test(wd)&&!/\{cw\}|\{ch\}/.test(wd),wd.slice(0,300));
 console.log('5b. Peta CN (Peta DAS/Plotting dan Peta DAS 2D/3D)');
 const pm=await pg.evaluate(()=>{const Q=cnRaster(900),G=CNC.grid;let s=0,n=0;for(const v of G.v)if(v){s+=v/10;n++}
  // sel acak: nilai at() = nilai grid
  let cocok=0,uji=0;for(let t=0;t<200;t++){const i=Math.floor(Math.random()*G.v.length);if(!G.v[i])continue;const r=Math.floor(i/G.nx),c=i%G.nx,ll=G.inv([G.x0+(c+.5)*G.d,G.y0+(r+.5)*G.d]);uji++;if(Math.abs(Q.at(ll[0],ll[1])-G.v[i]/10)<1e-9)cocok++}
  const img=[...document.querySelectorAll('#plmap image,#pgsvg image')].some(e=>/CN AMC II/.test(e.textContent)),cb=document.querySelector('input[data-ly="cn"]');
  return{hide:PG.hide.cn,img,cb:cb&&cb.checked,mean:s/n,cnc:CNC.slope?CNC.tot.cns:CNC.tot.cn,mn:Q.mn,mx:Q.mx,cocok,uji,leg:plLegend(pgCompute()).some(q=>q.y==='cn'&&/^CN AMC II/.test(q.t))}});
 cek('setelah Pakai lapisan CN tampil di peta tab 3 (gambar + centang + legenda)',pm.hide===false&&pm.img&&pm.cb&&pm.leg,pm);
 cek('rata-rata sel peta CN = CN tertimbang (|Δ| < 0,05)',Math.abs(pm.mean-pm.cnc)<0.05,pm);
 cek('nilai CN di titik = nilai sel grid',pm.uji>0&&pm.cocok===pm.uji,pm);
 const gl=await pg.evaluate(()=>{const d=HidroGlobe._data();return{cn:!!d.cn,url:d.cn&&d.cn.url.slice(0,22),b:d.cn&&[d.cn.w,d.cn.s,d.cn.e,d.cn.n]}});
 cek('Peta DAS 2D/3D: data lapisan CN (gambar + batas)',gl.cn&&/^data:image\/png/.test(gl.url)&&gl.b.every(isFinite),gl);
 await pg.close();

 console.log('6. Bahasa Inggris: tidak ada sisa teks Indonesia di kartu CN otomatis');
 const pe=await buka('en');await pe.evaluate(()=>document.getElementById('cnaget').click());await pe.waitForFunction(()=>CNA.st==='siap',null,{timeout:60000});await sleep(1500);
 const sisa=await pe.evaluate(()=>{const el=document.querySelector('.cna');const t=[];const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.textContent.trim();if(s&&/\b(dan|yang|tidak|dari|belum|luas|tanah|lahan|Pakai|Hitung|Kembalikan|Peringatan|Tutup|kelas)\b/i.test(s))t.push(s)}return t});
 cek('kartu CN otomatis terjemah EN',!sisa.length,sisa);await pe.close();
 for(const lg of ['zh','ja']){const p2=await buka(lg);await p2.evaluate(()=>document.getElementById('cnaget').click());await p2.waitForFunction(()=>CNA.st==='siap',null,{timeout:60000});await sleep(1500);
  const s2=await p2.evaluate(()=>{const el=document.querySelector('.cna'),t=[],w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.textContent.trim();if(s&&!n.parentElement.closest('.notr')&&/\b(dan|yang|tidak|dari|belum|luas|tanah|lahan|Pakai|Hitung|Kembalikan|Peringatan|Tutup|kelas)\b/i.test(s))t.push(s)}return t});
  cek('kartu CN otomatis terjemah '+lg.toUpperCase(),!s2.length,s2);await p2.close()}

 console.log(`\nHasil: ${ok} lulus, ${gagal} gagal (${ambil} permintaan cn-data)`);await br.close();process.exit(gagal?1:0)})();
