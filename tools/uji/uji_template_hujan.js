// Uji template Excel data GPM dan stasiun hujan (template-hujan.js): sel GPM mengikuti batas DAS, isi → impor memberi angka yang sama dengan
// impor biasa, tanggal hh/bb/tttt dan desimal koma, pemeriksaan isi, salah kolom impor, berkas lama tetap, simpan-pulihkan, HP 360 px, 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_template_hujan.js [folder tangkapan]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const sleep=ms=>new Promise(r=>setTimeout(r,ms)),FOTO=process.argv[2];
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(b='id',lebar=360,tema='light')=>{const c=await br.newContext({viewport:{width:lebar,height:780},deviceScaleFactor:FOTO?2:1,colorScheme:tema,isMobile:lebar<700,hasTouch:lebar<700,acceptDownloads:true});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.st=()=>({g:GPMALL.length,o:GSALL.length,am:R&&R.am?R.am.join():'',q:typeof LAST!=='undefined'&&LAST&&LAST.lump?[LAST.mS,LAST.lump.mS].join():'',xy:GPMALL.map(s=>{const c=PG.coords[s.name];return c?[c.w,c.s,c.e,c.n].join('/'):'-'}).join(),s:['gpm','st'].map(k=>impStat(k).s+'|'+impStat(k).t),w:HidroTemplate.pesan().replace(/<[^>]+>/g,'')})},b);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const k=document.documentElement.classList,s=!window.HidroProyek||!HidroProyek.current()||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>1500},null,{timeout:60000,polling:100}).then(()=>pg.evaluate(()=>HidroXlsx()));/* pustaka Excel dimuat saat dipakai; uji ini memakainya untuk membuat berkas */
  pg.st=()=>pg.evaluate(()=>st());pg.naik=async(id,b64,nama)=>{await pg.setInputFiles('#'+id,{name:nama||'isi.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from(b64,'base64')});await pg.waitForFunction(()=>!document.querySelector('#hub .hubr.busy'),null,{timeout:30000});await sleep(1500)};
  pg.baru=async meta=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji template',meta:m})},meta||{})]);await sleep(800);await pg.siap()};
  pg.lagi=async()=>{await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(800);await pg.siap();return pg.st()};
  // unduh lewat jendela seperti pengguna; hasil base64
  pg.unduh=async(k,isi)=>{await pg.evaluate(k=>document.querySelector(`[data-tpl=${k}]`).click(),k);for(const[i,v]of Object.entries(isi||{}))await pg.fill('#'+i,String(v));
   const[d]=await Promise.all([pg.waitForEvent('download',{timeout:60000}),pg.click('#tpok')]);return{nama:d.suggestedFilename(),b64:fs.readFileSync(await d.path()).toString('base64')}};
  // mengisi template memakai SheetJS: f(baris sheet data, nama kolom)
  pg.isi=(b64,sheet,kode)=>pg.evaluate(([b,sheet,kode])=>{const wb=XLSX.read(b,{type:'base64'}),A=XLSX.utils.sheet_to_json(wb.Sheets[sheet],{header:1,raw:true,defval:null});new Function('A','wb',kode)(A,wb);wb.Sheets[sheet]=XLSX.utils.aoa_to_sheet(A);return XLSX.write(wb,{type:'base64',compression:true})},[b64,sheet,kode]);
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await pg.evaluate(()=>HidroXlsx());await sleep(1200);return pg};
 const pg=await buka(),awal=await pg.st();cek('Qp SCS T2 Way Apu 518,9 (sub-DAS) dan 636,7 (DAS utuh)',Math.abs(+awal.q.split(',')[0]-518.9)<.06&&Math.abs(+awal.q.split(',')[1]-636.7)<.06,awal.q);

 // ---- sel GPM vs hitungan terpisah: titik contoh rapat 0,005° di dalam poligon ----
 const S=await pg.evaluate(()=>{const C=HidroTemplate.sel(PG.polys),K=new Set();const L=PG.polys.flatMap(p=>p.rings.flat()),x=L.map(v=>v[0]),y=L.map(v=>v[1]),mn=a=>a.reduce((s,v)=>Math.min(s,v)),mx=a=>a.reduce((s,v)=>Math.max(s,v));
  const di=(X,Y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>Y)!==(r[j][1]>Y)&&X<(r[j][0]-r[i][0])*(Y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
  for(let X=Math.floor(mn(x)*10)/10+.0025;X<mx(x);X+=.005)for(let Y=Math.floor(mn(y)*10)/10+.0025;Y<mx(y);Y+=.005)if(PG.polys.some(p=>p.rings.some(r=>di(X,Y,r))))K.add(Math.floor(X*10)+','+Math.floor(Y*10));
  const kotak=(a,b,c,d)=>[{name:'K',rings:[[[a,b],[c,b],[c,d],[a,d],[a,b]]]}],n=P=>HidroTemplate.sel(P).map(c=>[c.w,c.s,c.e,c.n].join('/'));
  return{t:C.map(c=>c.i+','+c.j),K:[...K],bawaan:Object.values(GPMB).map(v=>v.map(q=>+q.toFixed(4)).join('/')),sel:C.map(c=>[c.w,c.s,c.e,c.n].join('/')),pas:n(kotak(120.1,-2.3,120.3,-2.1)),ekuator:n(kotak(99.95,-.05,100.05,.05)),pg:PG.cell}});
 cek('semua sel dari hitungan titik rapat ada di template; selebihnya hanya sentuhan kurang dari 0,005°',S.K.every(k=>S.t.includes(k))&&S.t.length-S.K.length<=3,[S.t.length,S.K.length,S.K.filter(k=>!S.t.includes(k))]);
 cek('kotak 0,2° × 0,2° tepat di tepi sel = 4 sel, tanpa sel tetangga',S.pas.length===4&&S.pas[0]==='120.1/-2.2/120.2/-2.1',S.pas);
 cek('DAS yang melintasi khatulistiwa: 4 sel, lintang utara dan selatan benar',S.ekuator.join()==='99.9/0/100/0.1,100/0/100.1/0.1,99.9/-0.1/100/0,100/-0.1/100.1/0',S.ekuator);
 console.log('    sel template',S.sel.length,'; titik data contoh',S.bawaan.length,'; sama',S.bawaan.filter(b=>S.sel.includes(b)).length);

 // ---- template GPM: jendela, isi berkas ----
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="0"]').click());await sleep(700);await pg.evaluate(()=>document.querySelector('[data-tpl=gpm]').click());await sleep(300);
 const J=await pg.evaluate(()=>{const d=document.getElementById('tpdlg'),r=d.getBoundingClientRect();return{n:document.getElementById('tpn').value,t:d.innerText,l:r.left,r:r.right,b:[...d.querySelectorAll('.btn,input')].map(e=>Math.round(e.getBoundingClientRect().height)),sw:document.documentElement.scrollWidth}});
 cek('jendela di HP 360 px: muat di layar, tombol dan isian ≥ 44 px, batas contoh Way Apu tidak dipakai',J.l>=0&&J.r<=360&&J.sw<=360&&J.b.every(h=>h>=44)&&/belum diimpor/.test(J.t)&&J.n==='4',J);
 await pg.fill('#tpy0','2010');await pg.fill('#tpy1','2005');await pg.click('#tpok');await sleep(300);cek('tahun terbalik ditolak dengan keterangan',/Tahun akhir harus/.test(await pg.evaluate(()=>document.getElementById('tper').innerText)));await pg.click('[data-tptutup]');

 const kerja=await buka();await kerja.baru();const dasar=await kerja.st();
 await kerja.evaluate(()=>{PG.polyAsal='kml'});// batas contoh diperlakukan sebagai batas impor
 const pusat=c=>{const[w,s,e,n]=c.split('/').map(Number);return((w+e)/2).toFixed(2)+'/'+((s+n)/2).toFixed(2)},xy=b=>kerja.evaluate(b=>XLSX.utils.sheet_to_json(XLSX.read(b,{type:'base64'}).Sheets.Koordinat,{header:1}).slice(1).map(r=>r[1].toFixed(2)+'/'+r[2].toFixed(2)),b);
 const luas=await kerja.evaluate(()=>HidroTemplate.sel(PG.polys).sort((a,b)=>b.luas-a.luas).slice(0,5).map(c=>((c.w+c.e)/2).toFixed(2)+'/'+((c.s+c.n)/2).toFixed(2)).sort().join()),x5=await xy((await kerja.unduh('gpm',{tpn:5,tpy0:2001,tpy1:2001})).b64),x14=await xy((await kerja.unduh('gpm',{tpn:14,tpy0:2001,tpy1:2001})).b64);
 cek('jumlah titik 5 = irisan DAS terluas; 14 = 9 sel DAS + 5 tetangga, tanpa kembar',x5.slice().sort().join()===luas&&x14.length===14&&new Set(x14).size===14&&S.sel.map(pusat).every(x=>x14.includes(x)),[x5,x14,luas]);
 const U=await kerja.unduh('gpm',{'tpls [data-tpi="1"]':'Waeapo',tpy0:2001,tpy1:2024}),B=await kerja.evaluate(b=>{const wb=XLSX.read(b,{type:'base64'}),a=n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null}),G=a('GPM');return{n:wb.SheetNames,h:G[0],baris:G.length-1,d0:G[1][0],d1:G[G.length-1][0],grid:a('Koordinat').slice(0,3),rumus:wb.Sheets.Koordinat.A3.f,pt:a('Petunjuk').flat().filter(Boolean).join('|')}},U.b64);
 cek('berkas GPM: 3 sheet, satu kolom per sel, 8.766 hari 2001–2024, koordinat dan sub-DAS terisi',B.n.join()==='Petunjuk,GPM,Koordinat'&&B.h.length===S.sel.length+1&&B.baris===8766&&B.d0===36892&&B.d1===45657&&B.h[1]==='GPM 1'&&B.h[2]==='GPM 2 Waeapo'&&B.grid[2][0]==='GPM 2 Waeapo'&&/GPM'?!C1/.test(B.rumus)&&B.grid[1][1].toFixed(2)+'/'+B.grid[1][2].toFixed(2)===pusat(S.sel[0])&&!!B.grid[1][3]&&/^template_GPM_Uji template_2001-2024\.xlsx$/.test(U.nama),[U.nama,B]);
 await kerja.naik('fl',U.b64);const e0=await kerja.st();cek('template kosong ditolak dengan keterangan, data lama tetap dipakai',/^bad\|Template belum berisi/.test(e0.s[0])&&e0.g===dasar.g&&e0.q===dasar.q,e0);

 // ---- data contoh Way Apu lewat template = lewat berkas biasa ----
 const dua=await kerja.evaluate(()=>{const S=mkSeries(RAW.gpm),T=[...new Set(S.flatMap(s=>s.pts.map(p=>p[0])))].sort((a,b)=>a-b),M=S.map(s=>new Map(s.pts)),seri=t=>t/864e5+25569,tg=t=>new Date(t).toISOString().slice(0,10).split('-').reverse().join('/');
  const grid=[['Nama','Bujur barat','Lintang selatan','Bujur timur','Lintang utara'],...S.map(s=>[s.name,...GPMB[s.name]])],isi=(ft,fv)=>[['Tanggal',...S.map(s=>s.name)],...T.map(t=>[ft(t),...M.map(m=>{const v=m.get(t);return v===undefined||isNaN(v)?null:fv(v)})])];
  const tulis=(A,pt)=>{const wb=XLSX.utils.book_new(),ad=(n,a)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),n);if(pt)ad('Petunjuk',[['Template'],['HN-TEMPLATE GPM 1']]);ad('GPM',A);ad('Grid',grid);return XLSX.write(wb,{type:'base64',compression:true})};
  return{biasa:tulis(isi(seri,v=>v)),angka:tulis(isi(seri,v=>v),1),teks:tulis(isi(tg,v=>String(v).replace('.',',')),1),teksBiasa:tulis(isi(tg,v=>String(v).replace('.',',')))}});
 const kunci=s=>[s.g,s.am,s.q,s.xy].join('#');
 await kerja.naik('fl',dua.biasa);const a=await kerja.st();await kerja.naik('fl',dua.angka);const b=await kerja.st();await kerja.naik('fl',dua.teks);const c=await kerja.st();
 cek('data yang sama lewat template: hujan maksimum tahunan, Qp, dan koordinat sama persis dengan impor biasa',a.s[0].startsWith('ok')&&kunci(a)===kunci(b)&&b.w==='',[a,b]);
 cek('tanggal hh/bb/tttt dan desimal koma (teks) memberi hasil sama persis',kunci(a)===kunci(c)&&c.w==='',c);
 const kr=await kerja.isi(U.b64,'GPM',"for(let i=1;i<A.length;i++)for(let c=1;c<A[0].length;c++)A[i][c]=(i*c%50)/10;wb.Sheets.Koordinat.B4={t:'s',v:'126,75'};wb.Sheets.Koordinat.C5={t:'s',v:'abc'}");await kerja.naik('fl',kr);const kx=await kerja.st();
 cek('template terisi dibaca: nama titik, koordinat dari sheet Koordinat (koma desimal), koordinat salah dilaporkan',kx.g===9&&kx.xy.split(',')[0]===S.sel[0]&&kx.xy.split(',')[1]===S.sel[1]&&kx.xy.split(',')[2]===S.sel[2]&&kx.xy.split(',')[3]==='-'&&/Koordinat yang belum benar tidak dibaca: GPM 4/.test(kx.w)&&(await kerja.evaluate(()=>GPMALL[1].name))==='GPM 2 Waeapo',[kx.xy,kx.w,S.sel]);await kerja.naik('fl',dua.teks);
 const c2=await kerja.lagi();cek('pekerjaan dibuka lagi: hasil template tetap sama',kunci(c2)===kunci(c),[c,c2]);
 await kerja.naik('fl',dua.teksBiasa);const t=await kerja.st();cek('berkas biasa tanpa penanda tetap dibaca dengan cara lama (tanggal hh/bb/tttt ditolak)',/^bad\|/.test(t.s[0]),t.s);
 await kerja.context().close();

 // ---- pemeriksaan isi, stasiun ----
 const ks=await buka();await ks.baru({awal:'kosong'});
 await ks.evaluate(()=>document.querySelector('[data-tpl=gpm]').click());const kj=await ks.evaluate(()=>document.getElementById('tpdlg').innerText);cek('pekerjaan kosong tanpa batas DAS: diminta jumlah titik, tanpa sisa data contoh',/Jumlah titik GPM/.test(kj)&&!/data contoh/.test(kj),kj);await ks.fill('#tpn','24');const g24=await ks.evaluate(()=>{const e=document.getElementById('tpls'),d=document.getElementById('tpdlg');return[e.scrollHeight>e.clientHeight,d.scrollHeight<=d.clientHeight+1]});cek('24 titik GPM: hanya daftar nama yang bergulir, jendelanya tidak',g24[0]&&g24[1],g24);await ks.click('[data-tptutup]');
 const g=await ks.unduh('gpm',{tpn:42,tpy0:2005,tpy1:2024});
 const gi=await ks.isi(g.b64,'GPM',"for(let i=1;i<A.length;i++)for(let c=1;c<=42;c++)A[i][c]=c===7?null:((i*c*7)%50)/10;for(let i=1;i<A.length;i++)A[i][8]=i<=10?5:null;A[5][1]='tidak ada';A[6][2]=9999;A[7][2]=-5;A[20][0]=A[19][0];A[30][0]='31/02/2005'");
 await ks.naik('fl',gi);const kg=await ks.st();cek('42 titik: 40 terbaca; kolom kosong, terlalu pendek, bukan angka, 9999, tanggal ganda dan salah dilaporkan',kg.g===40&&/1 kolom kosong tidak dibaca: GPM 7/.test(kg.w)&&/kurang dari 30 hari dan tidak dibaca: GPM 8/.test(kg.w)&&/GPM 1 \(1, 05\/01\/2005\)/.test(kg.w)&&/GPM 2 \(2\)/.test(kg.w)&&/1 tanggal ganda.*19\/01\/2005/.test(kg.w)&&/baris 31/.test(kg.w),kg);
 cek('titik tanpa koordinat tidak memakai koordinat contoh Way Apu',kg.xy.split(',').every(x=>x==='-'),kg.xy);
 const kv=await ks.evaluate(()=>{const s=GPMALL[1],d=(y,m,t)=>s.pts.find(p=>p[0]===Date.UTC(y,m-1,t));return[d(2005,1,6),d(2005,1,7),d(2005,1,8)].map(p=>p&&p[1])});cek('9999 dan angka negatif menjadi tidak ada data, bukan hujan',kv[0]===null&&kv[1]===null&&kv[2]===(8*2*7%50)/10||Number.isNaN(kv[0])&&Number.isNaN(kv[1])&&kv[2]===(8*2*7%50)/10,kv);
 await ks.evaluate(()=>document.querySelector('[data-tpl=st]').click());const kt3=await ks.locator('#tpls input').count(),uk=async n=>{await ks.fill('#tpn',String(n));return ks.evaluate(()=>{const e=document.getElementById('tpls');return[Math.round(document.getElementById('tpdlg').getBoundingClientRect().height),e.scrollHeight>e.clientHeight+1,getComputedStyle(e).overflowY]})},u3=await uk(3),u4=await uk(4),u5=await uk(5),u30=await uk(30);
 cek('popup stasiun seukuran 4 nama: 3 dan 4 tanpa gulir, 5 dan 30 bergulir, ukuran jendela sama',!u3[1]&&!u4[1]&&u4[2]!=='scroll'&&u5[1]&&u30[1]&&u30[2]==='scroll'&&new Set([u3,u4,u5,u30].map(u=>u[0])).size===1,[u3,u4,u5,u30]);await ks.fill('#tpn','12');const kt12=await ks.locator('#tpls input').count();cek('kotak nama stasiun mengikuti jumlah: 3 lalu 12',kt3===3&&kt12===12,[kt3,kt12]);
 const gl=await ks.evaluate(async()=>{const e=document.getElementById('tpls'),t=e.getBoundingClientRect(),d=document.getElementById('tpdlg').getBoundingClientRect();const a=[...e.querySelectorAll('input')];a[0].focus();for(let i=0;i<11;i++)document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,300));const z=a[11].getBoundingClientRect(),h=e.getBoundingClientRect();
  return{isi:e.scrollHeight,tinggi:t.height,geser:e.scrollTop,fokus:document.activeElement===a[11],tampak:z.top>=h.top&&z.bottom<=h.bottom,dlg:d.height,ket:document.getElementById('tpket').innerText}});
 cek('12 stasiun: daftar bergulir di dalam jendela, Enter pindah ke kotak berikutnya dan kotaknya terlihat',gl.isi>gl.tinggi&&gl.tinggi<=219&&gl.geser>0&&gl.fokus&&gl.tampak&&gl.dlg<=780*.88+1&&/12 nama/.test(gl.ket),gl);
 if(FOTO){await ks.evaluate(()=>{document.getElementById('tpls').scrollTop=60;document.activeElement.blur()});await ks.fill('#tpn','10');fs.mkdirSync(FOTO,{recursive:true});await ks.screenshot({path:path.join(FOTO,'hp-10-stasiun.png')});await ks.fill('#tpn','12')}
 await ks.fill('[data-tpi="0"]','Pos Mako');await ks.fill('[data-tpi="1"]','pos mako');await ks.click('#tpok');await sleep(200);cek('nama stasiun kembar ditolak',/Nama stasiun 1 dan 2 sama/.test(await ks.evaluate(()=>document.getElementById('tper').innerText)));
 const tp=await ks.evaluate(()=>{const d=new DataTransfer();d.setData('text','Pos A\nPos B\nPos C');document.querySelector('[data-tpi="10"]').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));return[document.getElementById('tpn').value,...[...document.querySelectorAll('#tpls input')].slice(9).map(i=>i.value)].join()});cek('daftar nama yang ditempel dibagi ke kotak berikutnya',tp==='13,,Pos A,Pos B,Pos C',tp);await ks.click('[data-tptutup]');
 const s=await ks.unduh('st',{tpn:3,'tpls [data-tpi="0"]':'Pos Mako','tpls [data-tpi="1"]':'Pos Debowae','tpls [data-tpi="2"]':' 96001 ',tpy0:2015,tpy1:2016}),si=await ks.isi(s.b64,'Stasiun',"wb._h=A[0].slice();for(let i=1;i<A.length;i++)for(let c=1;c<A[0].length;c++)A[i][c]=i%3?0:'12,5'");
 const h=await ks.evaluate(b=>XLSX.utils.sheet_to_json(XLSX.read(b,{type:'base64'}).Sheets.Stasiun,{header:1})[0],s.b64);cek('template stasiun: nama kolom mengikuti kotak isian',h.join()==='Tanggal,Pos Mako,Pos Debowae,96001',h);
 await ks.naik('fl',si);const sl=await ks.st();cek('template stasiun di baris GPM ditolak dengan petunjuk',/^bad\|Ini template stasiun hujan/.test(sl.s[0])&&sl.g===40,sl.s);
 await ks.naik('fg',gi);const sg=await ks.st();cek('template GPM di baris stasiun ditolak dengan petunjuk',/^bad\|Ini template GPM/.test(sg.s[1]),sg.s);
 await ks.naik('fl',gi);await ks.naik('fg',si,'stasiun.xlsx');const so=await ks.st(),v=await ks.evaluate(()=>GSALL[0].pts.slice(0,3).map(p=>p[1]));cek('3 stasiun terbaca, "12,5" = 12,5 mm dan 0 = tidak hujan',so.o===3&&/^ok\|stasiun\.xlsx · 3 stasiun/.test(so.s[1])&&v.join()==='0,0,12.5',[so,v]);
 const so2=await ks.lagi();cek('dibuka lagi: GPM, stasiun, dan catatan pemeriksaan sama',so2.g===40&&so2.o===3&&so2.am===so.am&&so2.w===so.w,[so,so2]);
 const kt=await ks.evaluate(()=>{document.querySelector('#nv button[data-i="0"]').click();return new Promise(r=>setTimeout(()=>r(document.documentElement.scrollWidth),600))});cek('catatan pemeriksaan tidak melebarkan layar HP 360 px',kt<=360,kt);
 if(FOTO){fs.mkdirSync(FOTO,{recursive:true});await ks.evaluate(()=>document.querySelector('.tpcek').scrollIntoView({block:'center'}));await sleep(400);await ks.screenshot({path:path.join(FOTO,'hp-periksa.png')})}
 await ks.context().close();await pg.context().close();

 // ---- 4 bahasa, tema, laptop ----
 const INDO=/\b(titik|batas|tahun|jumlah|unduh|stasiun|sudah|dipakai|digunakan|kosong|tutup|isi|satu)\b/i;
 for(const[b,l,tm]of[['id',360,'dark'],['id',1280,'light'],['en',360,'light'],['zh',360,'light'],['ja',1280,'dark']]){const p=await buka(b,l,tm);await p.baru();await p.evaluate(()=>document.querySelector('#nv button[data-i="0"]').click());await sleep(900);const r={};
  if(FOTO&&b==='id'){await p.evaluate(()=>document.querySelector('[data-hub=gpm]').scrollIntoView({block:'start'}));await sleep(300);await p.screenshot({path:path.join(FOTO,`kartu-${l}-${tm}.png`)})}
  for(const k of['gpm','st']){await p.evaluate(k=>document.querySelector(`[data-tpl=${k}]`).click(),k);await sleep(500);if(FOTO)await p.screenshot({path:path.join(FOTO,`jendela-${k}-${b}-${l}-${tm}.png`)});
   r[k]=await p.evaluate(()=>{const d=document.getElementById('tpdlg'),L=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,q=c.match(/[\d.]+/g);if(q.length<4||+q[3]===1)return c}return'rgb(255,255,255)'};
    const k=[...d.querySelectorAll('h2,p,span,label,.btn')].map(e=>{const x=L(getComputedStyle(e).color),y=L(bg(e));return[(Math.max(x,y)+.05)/(Math.min(x,y)+.05),e.textContent.slice(0,30)]}).sort((a,b)=>a[0]-b[0])[0],x=d.getBoundingClientRect();return{t:d.innerText,k,muat:x.left>=0&&x.right<=innerWidth&&x.bottom<=innerHeight}});
   await p.click('[data-tptutup]')}
  const tb=await p.evaluate(()=>[...document.querySelectorAll('[data-tpl]')].map(e=>e.innerText).join());
  cek(`${b} ${l} px ${tm}: jendela muat, kontras ≥ 4,5:1${b==='id'?'':', tanpa sisa teks Indonesia'}`,['gpm','st'].every(k=>r[k].muat&&r[k].k[0]>=4.5&&(b==='id'||!INDO.test(r[k].t)))&&(b==='id'||!INDO.test(tb)),[r,tb]);await p.context().close()}
 cek('tanpa galat halaman',!err.length,err);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
