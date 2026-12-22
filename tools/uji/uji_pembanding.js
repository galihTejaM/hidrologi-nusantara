// Uji kartu "Pembanding software lain" (tab 5, sesudah Isian HEC-HMS): cara HEC-HMS, tempel/unggah hasil software lain,
// tanda Layak/Perlu dicek/Tidak layak, simpan di pekerjaan, lebar HP 360 px, angka aplikasi tidak berubah.
// Mesin cara HEC-HMS sendiri diuji terhadap HEC-HMS 4.14 asli oleh tools/hec-hms/uji_mesin.js.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_pembanding.js
const {chromium}=require('playwright');const fs=require('fs'),{execFileSync}=require('child_process');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,700))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:360,height:780}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));
 // siap = halaman tidak sedang dibuka atau dipulihkan selama 2 detik berturut-turut
 const siap=async()=>{await pg.waitForFunction(()=>{const k=document.documentElement.classList,s=typeof LAST==='undefined'||!LAST||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},null,{timeout:180000});await sleep(3500)};
 const ke5=async()=>{await pg.evaluate(()=>document.querySelector('#nv button[data-i="2"]').click());await sleep(1500);await pg.evaluate(()=>{const b=document.getElementById('pbbox'),cc=b&&b.closest('.cc');if(cc&&cc.classList.contains('min'))b.querySelector('h2').click();else if(b&&b.classList.contains('min'))b.querySelector('h2').click()});await sleep(400)};
 await pg.goto('http://127.0.0.1:8790/index.html');await sleep(3000);
 await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'DAS Way Apu uji pembanding',meta:{data:'contoh'}})})]);await sleep(1500);await siap();await ke5();

 console.log('1. Letak kartu');
 const L0=await pg.evaluate(()=>{const b=document.getElementById('pbbox');return{ada:!!b,prev:b&&b.previousElementSibling&&b.previousElementSibling.id,
  no:b&&(b.querySelector('h2 .stn')||{}).textContent,grp:[...document.querySelectorAll('#p2>.grp.fx')].map(x=>x.textContent),p2:!!b.closest('#p2'),
  app:JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.qS.length])}});
 cek('kartu di tab 5, tepat sesudah Isian HEC-HMS',L0.ada&&L0.p2&&L0.prev==='hmsbox',L0);
 cek('bernomor 5.x dan grup C berjudul baru',/^5\.\d+$/.test(L0.no||'')&&L0.grp.includes('C. HEC-HMS dan pembanding software lain'),L0);

 console.log('2. Cara HEC-HMS');
 await pg.click('#pbrun');await sleep(1500);
 const A=await pg.evaluate(()=>{const H=HidroPembanding.hmsAll(),t=document.querySelector('#pbbox table');return{n:H.rows.length,nT:R.T.length,dtm:H.dtm,
  d:H.rows.map(r=>(r.qh-r.qa)/r.qa*100),rows:t?t.rows.length-1:0,chart:!!document.querySelector('#pbbox svg.ch'),st:[...document.querySelectorAll('#pbbox .pbs')].length,ns:H.rows[0].ns,
  vol:H.rows.map(r=>{let v=0;r.r.q.forEach(q=>v+=q*r.r.dt*3600);return v/1e6})}});
 cek('satu baris per kala ulang + PMF',A.n===A.nT+1&&A.rows===A.n,A);
 cek('Δt otomatis ≤ 0,29 × lag (10 menit untuk sub-DAS Way Apu)',A.dtm===10,A.dtm);
 cek('selisih Qp cara HEC-HMS vs aplikasi (HSS SCS) kecil, |d| < 5%',A.d.every(d=>Math.abs(d)<5),A.d);
 cek('grafik tumpang dan tanda hasil tampil',A.chart&&A.st>=A.n,A);
 await pg.selectOption('#pbtr','N');await sleep(1200);
 const N=await pg.evaluate(()=>{const H=HidroPembanding.hmsAll();return{k:H.k,d:H.rows.map(r=>(r.qh-r.qa)/r.qa*100)}});
 cek('Transform Snyder dibanding HSS Snyder aplikasi',N.k==='N'&&N.d.every(d=>isFinite(d)),N);
 await pg.selectOption('#pbdt','60');await sleep(1200);
 const D60=await pg.evaluate(()=>HidroPembanding.hmsAll().dtm);cek('Δt dapat dipilih (60 menit)',D60===60,D60);
 await pg.selectOption('#pbtr','S');await pg.selectOption('#pbdt','auto');await sleep(1200);

 console.log('3. Hasil software lain: contoh Excel HEC-HMS Way Apu');
 await pg.evaluate(()=>{document.querySelector('#pbbox details.pbadd').open=true});await pg.selectOption('#pbj','Q');await pg.click('#pbcontoh');await pg.click('#pbadd');await sleep(900);
 await pg.evaluate(()=>{document.querySelector('#pbbox details.pbadd').open=true});await pg.selectOption('#pbj','R');await pg.click('#pbcontoh');await pg.click('#pbadd');await sleep(900);
 const B=await pg.evaluate(()=>[...document.querySelectorAll('#pbbox .pbe')].map(e=>[...e.querySelectorAll('table tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent.trim()))));
 cek('Qp 710/2032/2451 terbaca 3 baris',B[0]&&B[0].length===3&&B[0][0][2]==='710,0'&&B[0][2][2]==='2.451,0',B[0]);
 cek('R 96,3/193,0/221,9: selisih ≤ 1,3%, semua Layak',B[1]&&B[1].length===3&&B[1].every(r=>/Layak/.test(r[4])&&Math.abs(parseFloat(r[3].replace(',','.')))<=1.3),B[1]);

 console.log('4. Hidrograf HEC-HMS ditempel (Date, Time, kolom Total Flow)');
 const tx=await pg.evaluate(()=>{const r=HidroPembanding.hmsAll().rows.find(x=>x.T===100).r,p=n=>String(n).padStart(2,'0');
  return 'Date\tTime\tPrecip (MM)\tTotal Flow (M3/S)\tBaseflow (M3/S)\n'+r.t.map((t,i)=>{const d=new Date(Date.UTC(2000,0,1)+t*3600e3);return p(d.getUTCDate())+'Jan2000\t'+(d.getUTCHours()===0&&d.getUTCMinutes()===0&&t>0?'24:00':p(d.getUTCHours())+':'+p(d.getUTCMinutes()))+'\t0\t'+r.q[i].toFixed(2)+'\t0'}).join('\n')});
 const tx2=tx.split('\n').map((l,i)=>i?l.replace(/(\d{2}Jan2000)\t24:00/,(m,a)=>String(+a.slice(0,2)-1).padStart(2,'0')+'Jan2000\t24:00'):l).join('\n');
 await pg.evaluate(()=>{document.querySelector('#pbbox details.pbadd').open=true});await pg.selectOption('#pbj','H');await pg.selectOption('#pbT','100');await pg.fill('#pbnm','HEC-HMS 4.14');await pg.fill('#pbtx',tx2);await pg.click('#pbadd');await sleep(1200);
 const H=await pg.evaluate(()=>{const e=[...document.querySelectorAll('#pbbox .pbe')].pop();return{svg:!!e.querySelector('svg.ch'),t:[...e.querySelectorAll('table tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent.trim()))}});
 cek('hidrograf terbaca: grafik + NSE ≥ 0,99, volume selisih ≤ 1%',H.svg&&H.t.length===4&&parseFloat(H.t[3][1].replace(',','.'))>=0.99&&Math.abs(parseFloat(H.t[2][3].replace(',','.')))<=1,H.t);

 console.log('5. Pembaca angka dan format');
 const P=await pg.evaluate(()=>{const U=HidroPembanding.urai,n=HidroPembanding.num;return{
  n:[n('96,3'),n('1.234,5'),n('710'),n('2451.0'),n('abc')],
  sc:U({j:'Q',tx:'Kala ulang;Qp\n2;710,5\n100;2032'}).rows,
  sp:U({j:'R',tx:'2 96,3\n100 193,0'}).rows,
  cs:U({j:'H',tx:'01Jan2000, 00:00, 0\n01Jan2000, 01:00, 10.5\n01Jan2000, 02:00, 30'}),
  jm:U({j:'H',tx:'0\t0\n0.5\t5\n1\t12',o:2})}});
 cek('desimal koma, ribuan titik, angka biasa',JSON.stringify(P.n)==='[96.3,1234.5,710,2451,null]',P.n);
 cek('titik koma + judul dilewati',P.sc.length===2&&P.sc[0].v===710.5,P.sc);
 cek('spasi + desimal koma',P.sp.length===2&&P.sp[1].v===193,P.sp);
 cek('CSV HEC-HMS "01Jan2000, 01:00"',JSON.stringify(P.cs.x)==='[0,1,2]'&&P.cs.y[1]===10.5,P.cs);
 cek('jam angka + jam awal 2',JSON.stringify(P.jm.x)==='[2,2.5,3]',P.jm);

 console.log('6. Toleransi dapat diubah');
 await pg.evaluate(()=>{const d=[...document.querySelectorAll('#pbbox details')].find(x=>/Batas toleransi/.test(x.textContent));d.open=true});
 await pg.fill('#pbt1','0.5');await sleep(500);await pg.fill('#pbt2','1');await pg.dispatchEvent('#pbt2','change');await sleep(900);
 const T=await pg.evaluate(()=>{const e=document.querySelectorAll('#pbbox .pbe')[1];return [...e.querySelectorAll('.pbs')].map(s=>s.textContent)});
 cek('selisih 1,1–1,3% jadi Tidak layak saat batas 0,5/1%',T.filter(x=>x==='Tidak layak').length>=2,T);
 await pg.fill('#pbt1','5');await pg.fill('#pbt2','10');await pg.dispatchEvent('#pbt2','change');await sleep(600);

 console.log('6b. Excel analisa: lembar Pemeriksaan bagian G (rumus selisih dan hasil)');
 const X=await pg.evaluate(async()=>{await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const D=HidroExcel.data(),wb=HidroExcel.build(ExcelJS,D),ws=wb.getWorksheet('Pemeriksaan'),buf=await wb.xlsx.writeBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
  return{ada:!!ws,nT:R.T.length,pb:D.cek.pb&&{n:D.cek.pb.rows.length,h:D.cek.pb.hid.length},b64:btoa(s)}});
 cek('data pembanding masuk Excel (kala ulang + PMF cara HEC-HMS, 6 baris contoh, 1 hidrograf)',X.ada&&X.pb&&X.pb.n===X.nT+1+6&&X.pb.h===1,X);
 {const f=(require('./folder').TMP+'/uji_pembanding.xlsx'),od=(require('./folder').TMP+'/uji_pembanding_lo_')+Date.now();fs.writeFileSync(f,Buffer.from(X.b64,'base64'));let so=false;try{execFileSync('which',['soffice']);so=true}catch(_){}
  if(so){execFileSync('soffice',['--headless','--calc','--convert-to','xlsx','--outdir',od,f],{stdio:'ignore',timeout:180000});
   const py=`import openpyxl,json\nws=openpyxl.load_workbook('${od}/uji_pembanding.xlsx',data_only=True)['Pemeriksaan']\no=[]\nfor r in range(1,ws.max_row+1):\n  a=ws.cell(r,1).value\n  if isinstance(a,str) and ('Excel HEC-HMS Way Apu' in a or 'Cara HEC-HMS' in a): o.append([a,ws.cell(r,2).value,ws.cell(r,3).value,ws.cell(r,4).value,ws.cell(r,5).value,ws.cell(r,6).value])\nprint(json.dumps(o))`;
   const o=JSON.parse(execFileSync('python3',['-c',py]).toString());const r96=o.find(x=>/hujan/.test(x[0])&&x[1]===2);
   cek('LibreOffice menghitung ulang: selisih R2 = 96,3/96,4 − 1 dan Hasil "Layak"',r96&&Math.abs(r96[4]-(r96[3]/r96[2]-1))<1e-9&&r96[5]==='Layak',r96);
   cek('semua baris punya Hasil Layak/Perlu dicek/Tidak layak',o.length===X.nT+1+6&&o.every(x=>/^(Layak|Perlu dicek|Tidak layak)$/.test(x[5])),o.map(x=>x[5]))}
  else console.log('  (LibreOffice tidak ada: hitung ulang Excel dilewati)')}

 console.log('7. Tersimpan di pekerjaan dan kembali setelah dibuka ulang');
 await pg.evaluate(()=>HidroProyek.save());await sleep(800);
 const f=await pg.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields['#pbdata']);
 const js=JSON.parse(f||'{}');cek('#pbdata tersimpan ringkas (3 data, hidrograf < 12 KB)',js.e&&js.e.length===3&&js.hms===1&&js.e[2].tx.length<12000,{n:js.e&&js.e.length,len:f&&f.length});
 await pg.reload();await sleep(1500);await siap();await ke5();
 const R2=await pg.evaluate(()=>({n:document.querySelectorAll('#pbbox .pbe').length,hms:!!document.querySelector('#pbbox svg.ch'),nm:[...document.querySelectorAll('#pbbox .pbeh h3')].map(b=>b.textContent.split(':')[0]),
  app:JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.qS.length])}));
 cek('3 data pembanding dan cara HEC-HMS kembali',R2.n===3&&R2.hms&&R2.nm[2]==='HEC-HMS 4.14',R2);
 cek('angka hasil aplikasi tidak berubah',R2.app===L0.app,{a:L0.app,b:R2.app});
 await pg.evaluate(()=>document.querySelector('#pbbox [data-pbdel="0"]').click());await sleep(800);
 cek('hapus satu data',await pg.evaluate(()=>document.querySelectorAll('#pbbox .pbe').length)===2);

 console.log('8. Tampilan HP 360 px');
 const W=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bw:document.getElementById('pbbox').getBoundingClientRect().width}));
 cek('tidak ada geser samping halaman',W.sw<=W.cw+1&&W.bw<=360,W);
 await pg.evaluate(()=>document.querySelector('#pbbox h3').scrollIntoView());await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/uji-pembanding-hp.png')});
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
