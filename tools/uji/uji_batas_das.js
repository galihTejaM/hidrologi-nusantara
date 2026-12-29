// Uji batas DAS otomatis (js/delineasi.js) + isi laporan Word/Excel untuk kartu Paket A (PR 86).
// Jalankan: npx http-server www -p 8790 -s -c-1  lalu  node tools/uji/uji_batas_das.js
// Bagian 2 mengunduh ubin DEM Terrain Tiles (AWS) lewat curl ke /tmp/ubin-dem (disimpan, dipakai ulang); bila tidak ada internet, bagian itu dilewati.
// Bagian 6 menghitung ulang Excel dengan LibreOffice (soffice) bila tersedia.
const {chromium}=require('playwright');const {execFileSync}=require('child_process');const fs=require('fs'),path=require('path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const U='http://127.0.0.1:8790/index.html',UB=(require('./folder').TMP+'/ubin-dem');
let ok=0,gagal=0,lewat=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
fs.mkdirSync(UB,{recursive:true});
const ubin=u=>{const f=path.join(UB,u.split('terrarium/')[1].replace(/\//g,'_'));if(!fs.existsSync(f)){try{execFileSync('curl',['-sf','--max-time','30','-o',f,u])}catch(_){return null}}return fs.readFileSync(f)};
// buka tab 3, kartu 3.1, dan lipatan batas otomatis (kartu tampil ringkas saat aplikasi dibuka)
const kartu31=async pg=>{await pg.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await sleep(1200);
 await pg.evaluate(()=>{const c=document.getElementById('delbox').closest('.card');if(c.classList.contains('min'))c.querySelector('h2').click()});await sleep(500);
 await pg.evaluate(()=>{const d=document.querySelector('.sddel');if(d)d.open=true});await sleep(300)};
(async()=>{const br=await chromium.launch();
 const buka=async lang=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route('**/elevation-tiles-prod/**',r=>{const b=ubin(r.request().url());if(!b)return r.fulfill({status:503,body:''});r.fulfill({status:200,contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:b})});
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroDelineasi&&window.HidroGiuh,null,{timeout:60000});await sleep(2000);
  await pg.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await sleep(1500);return pg};
 // debit DAS utuh (lumped): model sub-DAS berganti menjadi DAS utuh saat batas diganti satu poligon (wajib sub-DAS), parameter DAS tetap
 const angka=pg=>pg.evaluate(()=>({S:(LAST.lump||LAST).mS,N:(LAST.lump||LAST).mN,I:LAST.mI,K:LAST.mK,P24:LAST.P24,A:+document.getElementById('iA').value,r100:pq(document.getElementById('iM').value,R.T.indexOf(100)),aw:!!AW,meth:PG.method,bc:JSON.stringify([BC.meth,BC.mode,BC.use])}));

 console.log('1. Mesin deliniasi pada DEM sintetis (hasil pasti)');const pg=await buka('id');
 const S=await pg.evaluate(()=>{
  // lembah V dengan punggung di utara (baris 10) dan di kiri-kanan (|c − cv| = 30), sehingga DAS utuh di dalam DEM.
  // Sel mengalir diagonal ke lembah lalu ke selatan (turun 12 m per langkah diagonal, 10 ke samping, 2 ke selatan),
  // jadi DAS = sel dengan r ≥ 11, |c − cv| ≤ 29, dan r + |c − cv| ≤ r0. Sel di garis punggung (seri) tidak dinilai.
  const nx=81,ny=81,cv=40,r0=60,d=0.001,G={w:120,n:-2,s:-2-ny*d,e:120+nx*d,nx,ny,z:new Float32Array(nx*ny),name:'v-'+Date.now(),sumber:'dem'};
  const hc=k=>k<=30?10*k:300-10*(k-30),pr=r=>r>=10?2*(ny-r):2*(ny-10)-30*(10-r);
  for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)G.z[r*nx+c]=hc(Math.abs(c-cv))+pr(r);
  const R=HidroDelineasi.deliniasi(G,G.n-(r0+.5)*d,G.w+(cv+.5)*d);let n=0,beda=0,Lh=0;
  const KX=la=>111.320*Math.cos(la*Math.PI/180),ky=110.574;
  for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const k=Math.abs(c-cv);if(k===30||r===10)continue;const harap=r>=11&&k<=29&&r+k<=r0?1:0;n+=harap;if(harap!==R.IN[r*nx+c])beda++;
   if(harap){const cw=d*KX(G.n-(r+.5)*d),ch=d*ky;Lh=Math.max(Lh,k*Math.hypot(cw,ch)+(r0-r-k)*ch)}}
  const kx=KX(-2.04);let a=0;const g=R.ring;for(let i=0;i<g.length;i++){const p=g[i],q=g[(i+1)%g.length];a+=p[0]*kx*q[1]*ky-q[0]*kx*p[1]*ky}
  // DEM terpotong: lembah mengalir ke utara keluar tepi atas
  const G3=Object.assign({},G,{name:'v3-'+Date.now(),z:new Float32Array(nx*ny)});for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)G3.z[r*nx+c]=10*Math.abs(c-cv)+2*r;
  const R3=HidroDelineasi.deliniasi(G3,G3.n-(r0+.5)*d,G3.w+(cv+.5)*d);
  // outlet diisi 2 sel di samping lembah: digeser ke lembah (alur utama terdekat), bukan ke hilir
  const R4=HidroDelineasi.deliniasi(G,G.n-(r0+.5)*d,G.w+(cv+2.5)*d);
  const IN=new Uint8Array(9);IN[0]=1;IN[4]=1;IN[8]=1;const ring=HidroDelineasi.batas(IN,3,3,0,0,1,1);
  return{n,nR:R.n,beda,A:R.A,Apol:Math.abs(a)/2,geser:R.geser,tepi:R.tepi,ring:R.ring.length,R3tepi:R3.tepi,R3n:R3.n,diag:ring.length,L:R.L,Lh,g4:R4.geser,o4:R4.outlet,o:R.outlet,n4:R4.n}});
 cek('DAS lembah V tepat sama dengan segitiga sel hasil hitungan manual',S.beda===0&&Math.abs(S.n-S.nR)<=60,S);
 cek('luas poligon batas sama dengan luas sel (selisih < 1%)',Math.abs(S.Apol/S.A-1)<0.01,S);
 cek('DAS utuh tidak ditandai terpotong; outlet di lembah tidak digeser',S.tepi===0&&S.geser===0,S);
 cek('DAS yang keluar tepi DEM ditandai terpotong',S.R3tepi>0,S);
 cek('panjang aliran terpanjang sama dengan hitungan manual (±0,5%)',Math.abs(S.L/S.Lh-1)<0.005,S);
 cek('outlet 2 sel di samping lembah digeser ke lembah (±0,25 km), bukan ke hilir',S.g4>150&&S.g4<250&&Math.abs(S.o4[1]-S.o[1])<1e-9&&S.n4===S.nR,S);
 cek('sel yang bersentuhan sudut tetap satu cincin batas',S.diag>=8,S);

 console.log('2. DAS Way Apu dari DEM global (dibanding batas KMZ 451,26 km²)');
 const s0=await angka(pg);
 const online=(()=>{try{return !!ubin('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/872/520.png')}catch(_){return false}})();
 if(!online){console.log('  (tidak ada internet: bagian 2–4 dilewati)');lewat+=3}
 else{
  await kartu31(pg); // kartu 3.1 ringkas saat dibuka
  await pg.selectOption('#dlJar','10');await pg.click('[data-dl="buat"]');await pg.waitForFunction(()=>!HidroDelin.busy,null,{timeout:180000});
  const W=await pg.evaluate(()=>{const R=HidroDelin.res;return R?{A:R.A,iou:R.cmp&&R.cmp.iou,Al:R.cmp&&R.cmp.Al,tepi:R.tepi,jar:HidroDelin.jar,z:R.G.zoom,sel:R.sel,uA:R.uA,L:R.L,msg:HidroDelin.msg,mutu:HidroDelineasi.mutu(R).map(b=>b.s)}:{err:HidroDelin.msg}});
  cek('jangkauan 10 km diperbesar otomatis sampai DAS tidak terpotong',W.tepi===0&&W.jar>10&&/diperbesar otomatis/.test(W.msg),W);
  cek('luas D8 Way Apu dalam ±2% luas batas KMZ',Math.abs(W.A/451.26-1)<0.02,W);
  cek('bentuk sama dengan batas KMZ (IoU ≥ 0,95)',W.iou>=0.95,W);
  cek('resolusi diperhalus di sekitar DAS (zoom ≥ 11, sel ≤ 80 m)',W.z>=11&&W.sel<=80,W);
  const s1=await angka(pg);cek('membuat batas (pratinjau) tidak mengubah angka hasil apa pun',JSON.stringify(s0)===JSON.stringify(s1),[s0,s1]);
  await pg.$eval('#delbox',e=>e.scrollIntoView());await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/uji_batas_das_id.png')});

  console.log('3. Pakai, simpan sebagai KML, dan kembalikan');
  const npol=await pg.evaluate(()=>PG.polys.length);
  await pg.click('[data-dl="pakai"]');await pg.click('[data-dl="ganti"]');await sleep(2500);
  const P=await pg.evaluate(()=>({np:PG.polys.length,nr:PG.rivers.length,area:PG.polys[0]&&PG.polys[0].area,RA:HidroDelin.res.A,N:rivNet().A,box:!!document.getElementById('delbox'),balik:!!document.querySelector('[data-dl="balik"]'),f:PG.msg}));
  cek('batas otomatis menggantikan sub-DAS lewat isian KML (tersimpan di pekerjaan); sungai tetap',P.np===1&&P.nr===16&&/batas-otomatis/.test(P.f||''),P);
  cek('luas poligon terpakai = luas D8 (selisih < 0,5%)',Math.abs(P.area/P.RA-1)<0.005,P);
  const s2=await angka(pg);cek('isian Parameter DAS yang belum diketik pengguna ikut hasil ukur batas baru',Math.abs(s2.A-P.N)<.01&&s2.S!==s0.S,[s0,s2,P.N]);
  cek('tombol Kembalikan tersedia',P.balik&&P.box,P);
  await pg.click('[data-dl="balik"]');await sleep(2500);
  const B=await pg.evaluate(()=>({np:PG.polys.length,nr:PG.rivers.length,A:rivNet().A}));
  cek('Kembalikan memulihkan 17 sub-DAS dan luas 451,26 km²',B.np===npol&&B.nr===16&&Math.abs(B.A-451.26)<0.01,B);
  const s3=await angka(pg);cek('angka hasil sama dengan awal setelah dikembalikan',JSON.stringify(s0)===JSON.stringify(s3),[s0,s3]);
 }

 console.log('4. Laporan Word (jurnal + laporan lengkap)');
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="4"]').click());await sleep(1500);await pg.evaluate(()=>document.getElementById('genbtn').click());await sleep(4000);
 if(online){await pg.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await sleep(1200);await pg.click('[data-dl="buat"]');await pg.waitForFunction(()=>!HidroDelin.busy,null,{timeout:180000})}
 const s4=await angka(pg);
 const J=await pg.evaluate(async()=>{const I=await rpBuild0(),L=await rcIR(),cap=X=>X.filter(b=>b.t==='tbl').map(b=>b.cap),txt=X=>X.filter(b=>b.t==='p').map(b=>b.x).join('\n');
  const tb=(X,re)=>X.find(b=>b.t==='tbl'&&re.test(b.cap));const g=tb(I,/koreksi otomatis/),h=tb(I,/tinggalkan-satu-titik/),d=tb(I,/Daftar pemeriksaan/),dl=tb(L,/Daftar pemeriksaan/);
  return{gen:g&&{rows:g.rows.length,head:g.head.length,best:GEN.best.nm,sc:GEN.rows.map(c=>String(c.sc)),tsc:g.rows.map(r=>r[r.length-1])},hw:h&&h.rows.length,hwB:HidroHW.get()&&HidroHW.get().B.length,dc:d&&d.rows.length,dcL:dl&&dl.rows.length,nB:HidroDaftarCek.butir().length,
   pJ:txt(I),pL:txt(L),capL:cap(L),hwL:cap(L).some(c=>/Uji metode hujan wilayah|tinggalkan/.test(c)),genL:L.some(b=>b.t==='tbl'&&b.head&&b.head.some(h=>/Jumlah peringkat/.test(h))),delL:cap(L).some(c=>/Batas DAS otomatis/.test(c)),refs:I.filter(b=>b.t==='ref').map(b=>b.x).join('\n')}});
 cek('jurnal: tabel pemilihan koreksi otomatis (7 kandidat, 6 ukuran, jumlah peringkat sama dengan aplikasi)',J.gen&&J.gen.rows===7&&J.gen.head===8&&JSON.stringify(J.gen.sc)===JSON.stringify(J.gen.tsc),J.gen);
 cek('jurnal: paragraf metode koreksi terpilih',/Metode koreksi juga dipilih secara otomatis/.test(J.pJ)&&J.pJ.includes(J.gen.best));
 cek('jurnal: tabel uji tinggalkan-satu-titik hujan wilayah',J.hw===J.hwB&&J.hw>=2,J);
 cek('jurnal: kalimat pita selang kepercayaan pada kurva frekuensi',/Pita putus-putus pada Gambar \d+ adalah selang kepercayaan 90%/.test(J.pJ));
 cek('jurnal: daftar cek kualitas analisa lengkap',J.dc===J.nB&&J.nB>=8,J);
 if(online)cek('jurnal: batas DAS otomatis disebut dengan luas dan IoU',/Batas DAS juga dibuat otomatis dari DEM/.test(J.pJ)&&/IoU/.test(J.pJ));
 cek('jurnal: rujukan Gupta (KGE), Thiessen, Barnes, O’Callaghan masuk daftar pustaka',/Gupta/.test(J.refs)&&/Thiessen/.test(J.refs)&&(!online||(/Barnes/.test(J.refs)&&/O’Callaghan/.test(J.refs))),J.refs.slice(0,300));
 cek('laporan lengkap: tabel koreksi otomatis, uji hujan wilayah (dihitung otomatis), daftar cek',J.genL&&J.hwL&&J.dcL===J.nB,J.capL.filter(c=>/peringkat|wilayah|cek/i.test(c)));
 cek('laporan lengkap: penjelasan pita selang kepercayaan',/Pita abu-abu putus-putus adalah selang kepercayaan/.test(J.pL));
 if(online)cek('laporan lengkap: bagian batas DAS otomatis (ringkasan + tabel pemeriksaan)',J.delL,J.capL.filter(c=>/Batas/.test(c)));
 const s5=await angka(pg);cek('menyusun laporan tidak mengubah angka hasil',JSON.stringify(s4)===JSON.stringify(s5),[s4,s5]);

 console.log('5. Excel: lembar Pemeriksaan');
 const X=await pg.evaluate(async()=>{await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const D=HidroExcel.data(),wb=HidroExcel.build(ExcelJS,D),ws=wb.getWorksheet('Pemeriksaan'),buf=await wb.xlsx.writeBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
  let nf=0;ws&&ws.eachRow(r=>r.eachCell(c=>{if(c.value&&c.value.formula)nf++}));return{ada:!!ws,nf,cek:Object.keys(D.cek).filter(k=>D.cek[k]),urut:wb.worksheets.map(w=>w.name),b64:btoa(s),gen:D.cek.gen&&D.cek.gen.rows.map(r=>r.sc),hw:D.cek.hw&&D.cek.hw.B.map(r=>r.sc),pilih:D.cek.hw&&D.cek.hw.pilih,best:D.cek.gen&&D.cek.gen.best}});
 cek('lembar Pemeriksaan ada dengan rumus peringkat',X.ada&&X.nf>=60,{nf:X.nf,cek:X.cek});
 cek('isi: koreksi otomatis, uji hujan wilayah, selang kepercayaan, daftar cek'+(online?', batas DAS otomatis':''),['gen','hw','ci','dc'].concat(online?['del']:[]).every(k=>X.cek.includes(k)),X.cek);
 const f=(require('./folder').TMP+'/uji_batas_das.xlsx');fs.writeFileSync(f,Buffer.from(X.b64,'base64'));
 let soffice=false;try{execFileSync('which',['soffice']);soffice=true}catch(_){}
 if(!soffice){console.log('  (LibreOffice tidak ada: hitung ulang Excel dilewati)');lewat++}
 else{const od=(require('./folder').TMP+'/uji_batas_das_lo_')+Date.now();execFileSync('soffice',['--headless','--calc','--convert-to','xlsx','--outdir',od,f],{stdio:'ignore',timeout:180000});
  const py=`import openpyxl,json
ws=openpyxl.load_workbook('${od}/uji_batas_das.xlsx',data_only=True)['Pemeriksaan']
o={'gen':[],'hw':[],'pg':None,'ph':None}
for r in range(1,ws.max_row+1):
  a=ws.cell(r,1).value
  if a=='Metode terpilih (jumlah peringkat terkecil)':o['pg']=ws.cell(r,2).value
  if a=='Metode terpilih':o['ph']=ws.cell(r,2).value
s=None
for r in range(1,ws.max_row+1):
  a=ws.cell(r,1).value
  if a=='Kandidat':s='gen';continue
  if a=='Tinggalkan-satu-titik':s='hw';continue
  if s=='gen' and isinstance(ws.cell(r,17).value,(int,float)):o['gen'].append(ws.cell(r,17).value)
  elif s=='hw' and isinstance(ws.cell(r,8).value,(int,float)):o['hw'].append(ws.cell(r,8).value)
  elif s and a and not isinstance(ws.cell(r,17 if s=='gen' else 8).value,(int,float)):s=None
print(json.dumps(o))`;
  const E=JSON.parse(execFileSync('python3',['-c',py]).toString());
  cek('Excel menghitung jumlah peringkat koreksi otomatis sama dengan aplikasi',JSON.stringify(E.gen)===JSON.stringify(X.gen)&&E.pg===X.best,{excel:E.gen,app:X.gen,pg:E.pg,best:X.best});
  cek('Excel menghitung jumlah peringkat uji hujan wilayah dan metode terpilih sama dengan aplikasi',JSON.stringify(E.hw)===JSON.stringify(X.hw)&&E.ph===X.pilih,{excel:E.hw,app:X.hw,ph:E.ph,pilih:X.pilih})}

 console.log('6. Terjemahan EN/ZH/JA kartu batas DAS otomatis');
 for(const lang of ['en','zh','ja']){const p2=await buka(lang);
  await p2.evaluate(()=>{const d=document.querySelector('.sddel');if(d)d.open=true});await sleep(300);
  if(online){await kartu31(p2);await p2.click('[data-dl="buat"]');await p2.waitForFunction(()=>!HidroDelin.busy,null,{timeout:180000});await sleep(600)}
  const sisa=await p2.evaluate(()=>{const ID=/\b(dan|yang|dari|untuk|dengan|sel|luas|batas|Batas|Pakai|Gunakan|aliran|sungai|Buat|Pilih|Unduh|Simpan|Jangkauan|Lintang|Bujur|Sumber|pekerjaan|kualitas|terpanjang|Rincian)\b/,o=[];
   const w=document.createTreeWalker(document.getElementById('delbox'),NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){if(x.parentElement.closest('.notr'))continue;const t=x.nodeValue.trim();if(t&&ID.test(t))o.push(t)}return o});
  cek(lang.toUpperCase()+': tidak ada teks Indonesia tersisa di kartu',!sisa.length,sisa);
  if(lang==='en'&&online){await p2.$eval('#delbox',e=>e.scrollIntoView());await sleep(300);await p2.screenshot({path:(require('./folder').TMP+'/uji_batas_das_en.png')})}
  cek(lang.toUpperCase()+': tanpa galat JavaScript',!p2.err.length,p2.err)}
 cek('tanpa galat JavaScript (bahasa Indonesia)',!pg.err.length,pg.err);
 console.log(`\nLulus ${ok}, gagal ${gagal}${lewat?', dilewati '+lewat+' bagian':''}`);await br.close();process.exit(gagal?1:0)})();
