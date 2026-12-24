// Uji AI penjelas rumus Excel (kartu 11.3): uraian rumus dan label sel, data yang dikirim tanpa nama, angka asing ditandai,
// Terapkan AI ke Excel, lembar Penjelasan rumus, penjelasan basi tidak ikut, simpan-pulihkan, simpanan rusak, AI gagal,
// pekerjaan kosong, HP 360 px, laptop, tema gelap, 4 bahasa. Server AI ditiru, tanpa internet.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_excel_rumus.js [folder tangkapan]
const {chromium}=require('playwright'),R=require('../../www/js/excel-rumus.js'),OUT=process.argv[2]||'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ok=0,gagal=0;
const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,900))};

console.log('1. Pembaca rumus dan angka');
cek('salinan rumus yang sama dikenali, acuan tetap dan nama sel dibedakan',R.pola('A5*$B$2+tc_jam',5,3)===R.pola('A9*$B$2+tc_jam',9,3)&&R.pola('A5*$B$2',5,3)!==R.pola('A5*$B$3',5,3)&&R.pola('SUM(A1:A3)',5,3)===R.pola('SUM(A2:A4)',6,3)&&R.pola('A1',5,3)!==R.pola('A1',6,3));
{const u={nama:'Qp (m³/s) · Kala ulang (tahun) 100',nilai:[518.93,.4286,1031.2],bagian:[{t:'CN_DAS',arti:'CN',nilai:'75'}]},a=t=>R.angkaAsing(t,u).join('|');
 cek('angka yang cocok, dibulatkan, persen, tahun, SNI, dan bilangan kecil diterima',a('Hasil 518,9 dari CN 75, 42,9%, 1.031 dan 1,031.2, kala ulang 100 tahun, SNI 2415:2016, tahun 1986, 3 bagian.')==='',a('Hasil 518,9 dari CN 75, 42,9%, 1.031 dan 1,031.2, kala ulang 100 tahun, SNI 2415:2016, tahun 1986, 3 bagian.'));
 cek('banyak sel dan nomor baris acuan bukan angka asing',R.angkaAsing('Terbesar dari 92 sel, baris 94 sampai 185, bukan 93.',{nama:'Qp',nilai:[43.49],bagian:[{t:'B94:B185',arti:'SCS',nilai:'',n:92}]}).join()==='93');
 cek('angka karangan ditandai',a('Debit 777,7 lalu 519,4 dan 88.')==='777,7|519,4|88',a('Debit 777,7 lalu 519,4 dan 88.'))}

const JAWAB=['### Kegunaan rumus\nRumus ini mengambil **debit puncak** <img src=x onerror="window.JEBOL=1">.','\n### Arti tiap bagian\n- `MAX` = nilai terbesar\n','### Cara angka diperoleh\nNilai terbesar dipakai, bukan 777,7.'];
const sse=a=>a.map(t=>'data: '+JSON.stringify({t})+'\n\n').join(''),SELESAI='data: {"selesai":true,"model":"Model Uji"}\n\n';
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(o={},bhs='id',meta)=>{const c=await br.newContext({viewport:{width:1366,height:800},...o}),S={req:[],mode:'ok'};
  await c.route(/^https?:\/\/(?!127)/,async r=>{if(!/tiruan\.example/.test(r.request().url()))return r.abort();const q=r.request(),H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});if(!/\/tanya$/.test(q.url()))return r.fulfill({status:404,headers:H,body:'{}'});
   S.req.push({h:q.headers(),b:JSON.parse(q.postData())});if(S.mode==='kuota')return r.fulfill({status:429,headers:H,body:'{}'});if(S.mode==='mati')return r.abort();await sleep(S.tunda||0);
   r.fulfill({contentType:'text/event-stream',headers:H,body:S.mode==='galat'?'data: {"galat":"x"}\n\n':S.mode==='potong'?sse(JAWAB):sse(JAWAB)+SELESAI})});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route('**/js/asisten-config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.HIDRO_ASISTEN={server:'https://tiruan.example',uji:true};"}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t))},bhs);
  const pg=await c.newPage();pg.S=S;pg.on('pageerror',e=>err.push(e.message));
  pg.siap=async()=>{await pg.waitForFunction(k=>typeof LAST!=='undefined'&&(k||LAST)&&window.HidroExcelRumus&&window.HidroProyek&&!/booting|restoring/.test(document.documentElement.className)&&!document.getElementById('skel'),!!meta,{timeout:120000});await sleep(2500)};
  pg.masuk=()=>pg.evaluate(()=>{window.HidroCloud=Object.assign(window.HidroCloud||{},{user:()=>({getIdToken:async()=>'tok'})})});
  pg.kartu=()=>pg.evaluate(async()=>{tab(3);await jeda(500);const b=document.getElementById('xrbox');if(!b.checkVisibility())b.closest('.card').querySelector(':scope>h2').click();await jeda(600)});
  pg.pilih=async()=>{await pg.click('[data-xr="buka"]');await pg.waitForSelector('#xrbox .xrs',{timeout:90000})};
  pg.ai=async()=>{await pg.click('[data-xr="ai"]');await pg.waitForFunction(()=>!document.querySelector('[data-xr="ai"]').disabled,null,{timeout:30000});await sleep(200)};
  pg.sel=async(l,s)=>{await pg.selectOption('.xrl',l);await pg.fill('.xra',s);await pg.dispatchEvent('.xra','change')};
  pg.teks=()=>pg.evaluate(()=>document.getElementById('xrbox').innerText);
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.siap();
  if(meta){await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Pekerjaan Kosong X',meta:m})},meta)]);await sleep(1500);await pg.siap()}
  await pg.masuk();return pg};
 const lembar=pg=>pg.evaluate(async()=>{const wb=(await HidroExcel.siapkan()).wb,w=wb.getWorksheet('Penjelasan rumus');return{lewat:wb.penjelasanLewat,nama:wb.worksheets.map(x=>x.name),isi:w?w.getSheetValues().slice(6).map(r=>r.slice(1).map(x=>x&&x.formula?{f:x.formula,h:x.result}:x)):null}});
 const kontras=pg=>pg.evaluate(()=>{const ang=s=>{const a=(s.match(/[\d.]+/g)||[0,0,0,0]).map(Number);return/^color\(/.test(s)?a.map((v,i)=>i<3?v*255:v):a},L=a=>{const f=a.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]};
  const bg=e=>{const T=[];for(;e;e=e.parentElement){const s=getComputedStyle(e),c=ang(s.backgroundColor);if(s.backgroundImage!=='none')return null;const a=c.length>3?c[3]:1;if(a>0)T.push([c,a]);if(a===1)break}let d=[255,255,255];T.reverse().forEach(([c,a])=>d=d.map((v,i)=>v*(1-a)+c[i]*a));return d};
  return[...document.querySelectorAll('#xrbox *')].filter(e=>e.checkVisibility()&&!e.disabled&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())).map(e=>{const b=bg(e);if(!b)return null;const x=L(ang(getComputedStyle(e).color)),y=L(b);return[+((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2),e.className||e.tagName,e.textContent.trim().slice(0,30)]}).filter(x=>x&&x[0]<4.5)});

 console.log('2. Data contoh Way Apu, laptop');
 let simpanan='';
 {const pg=await buka();const q0=await pg.evaluate(()=>LAST.mS);await pg.kartu();
  cek('sebelum dipilih hanya ada tombol Pilih rumus',await pg.evaluate(()=>[...document.querySelectorAll('#xrbox [data-xr]')].map(b=>b.dataset.xr).join())==='buka');
  await pg.pilih();const k=await pg.evaluate(()=>({l:[...document.querySelectorAll('.xrl option')].map(x=>x.textContent),s:[...document.querySelectorAll('.xrs option')].map(x=>x.textContent),t:document.querySelector('.xrk').innerText}));
  cek('daftar lembar dan sel terisi, mulai dari debit banjir',k.l.length>25&&k.l.includes('HSS')&&!k.l.includes('Kode VB')&&k.s.length>5&&/Qp SCS/.test(k.t),k);
  const W=await pg.evaluate(async()=>{const wb=(await HidroExcel.siapkan()).wb,K=HidroExcelRumus.katalog(wb),B=[];let n=0;for(const l of K)for(const x of l.isi){n++;const u=HidroExcelRumus.uraikan(wb,l.lembar,x.sel);if(!u||!u.rumus||!u.nama||u.rumus!==wb.getWorksheet(l.lembar).getCell(x.sel).formula||u.bagian.some(b=>!b.arti))B.push(l.lembar+'!'+x.sel)}
   const g=(l,s)=>HidroExcelRumus.uraikan(wb,l,s);return{n,B,hss:g('HSS','B5'),kol:g('HSS','G5'),sub:g('Sub-DAS','I11'),cr:g('Creager','B7'),kosong:g('HSS','A1'),aneh:g('Tidak ada','A1')}});
  cek(`semua sel pilihan (${W.n}) terurai: rumus asli, nama, dan arti tiap acuan ada`,W.n>300&&!W.B.length,W.B);
  cek('nama sel dijelaskan dengan label dan nilainya',W.hss.nama==='Tp = D/2 + 0,6·tc (jam)'&&W.hss.bagian[0].t==='tc_jam'&&/tc/.test(W.hss.bagian[0].arti)&&W.hss.bagian[0].nilai==='7,235',W.hss);
  cek('sel tabel dinamai dari judul kolom dan baris tabelnya sendiri',W.kol.nama==='SCS (m³/s/mm) · k (jam) 0'&&W.cr.nama==='Qp PMF (m³/s) · SCS'&&/^CN untuk PMF · /.test(W.sub.nama),[W.kol.nama,W.cr.nama,W.sub.nama]);
  cek('sel tanpa rumus dan lembar tak dikenal tidak diuraikan',W.kosong===null&&W.aneh===null);
  await pg.sel('HSS','a1');cek('alamat tanpa rumus diberi pesan',/Sel ini tidak berisi rumus/.test(await pg.teks()));
  await pg.sel('Sub-DAS','i11');cek('alamat huruf kecil diterima',/Sub-DAS I11/.test(await pg.teks()));
  pg.S.tunda=700;const jalan=pg.ai();await sleep(350);const m=await pg.evaluate(()=>document.querySelector('#xrbox .xrm').innerText);cek('kemajuan tampil dengan nama tahap dan persen',/AI sedang membaca rumus/.test(m)&&/\d+\s*%/.test(m),m);await jalan;
  const r=pg.S.req[0],nm=await pg.evaluate(()=>[...SB.rows.map(r=>r.nm),...GSALL.map(s=>s.name),...GPMALL.map(s=>s.name),PG.pl&&PG.pl.das].filter(x=>x&&String(x).length>1&&!/^\d{1,3}$/.test(x))),t=JSON.stringify(r.b);
  cek('yang dikirim hanya rumus dan angkanya; nama sub-DAS, DAS, stasiun, GPM tidak ada',nm.length>10&&!nm.some(x=>t.includes(String(x)))&&!/Way Apu/i.test(t)&&r.b.konteks.rumus_excel.rumus.startsWith('=IF(')&&Object.keys(r.b).sort().join()==='alir,bahasa,konteks,pesan'&&t.length<4500,t);
  cek('penjelasan tampil, HTML dari AI tidak dijalankan',/debit puncak/.test(await pg.teks())&&await pg.evaluate(()=>!window.JEBOL&&!document.querySelector('.xrt img')));
  cek('angka karangan ditandai',/tidak ada di rumus atau nilainya:\s*777,7/.test(await pg.teks()),await pg.teks());
  cek('belum diterapkan: belum ikut ke Excel',(await lembar(pg)).isi===null);
  await pg.click('[data-xr="terap"]');await pg.sel('HSS','B5');cek('pindah sel: penjelasan sel lain tidak ikut tampil',!await pg.evaluate(()=>!!document.querySelector('.xrt')));await pg.ai();await pg.click('[data-xr="terap"]');
  cek('dua penjelasan diterapkan dan terdaftar',/Ikut ke Excel: 2 penjelasan/.test(await pg.teks())&&/Sudah diterapkan ke Excel/.test(await pg.teks()));
  if(OUT)await pg.screenshot({path:OUT+'/xr_laptop.png'});
  const h=await lembar(pg),a=h.isi&&h.isi[0];cek('lembar Penjelasan rumus: tautan ke sel, rumus, hasil hidup, dan kalimat AI',h.isi&&h.isi.length===2&&/^HYPERLINK\("#'Sub-DAS'!I11"/.test(a[0].f)&&/FORMULATEXT\('Sub-DAS'!I11\)/.test(a[2].f)&&typeof a[3].h==='number'&&/debit puncak/.test(a[4])&&!/###|\*\*/.test(a[4])&&/Ditulis oleh Model Uji/.test(a[4])&&h.lewat===0,a);
  cek('lembar baru disebut di Lampiran dan tidak mengubah lembar lain',h.nama.filter(x=>x==='Penjelasan rumus').length===1);
  simpanan=await pg.evaluate(()=>document.getElementById('xrdata').value);
  // rumus yang disimpan tidak sama lagi dengan rumus sekarang
  await pg.evaluate(s=>{const o=JSON.parse(s);o[1].r='1+1';const e=document.getElementById('xrdata');e.value=JSON.stringify(o);e.dispatchEvent(new Event('change',{bubbles:true}))},simpanan);
  const b=await lembar(pg);cek('penjelasan yang rumusnya sudah berubah tidak ikut dan dihitung',b.isi.length===1&&b.lewat===1,b);
  const [d]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.evaluate(()=>document.querySelector('[data-x="xlsf"]').click())]);await d.path();await sleep(800);
  cek('sesudah diunduh pengguna diberi tahu penjelasan yang tidak ikut',/1 penjelasan rumus tidak ikut/.test(await pg.evaluate(()=>document.querySelector('[data-x="xlsf"]').closest('.card').innerText)));
  await pg.evaluate(()=>document.querySelector('#xrbox [data-xr="hapus"]').click());cek('penjelasan dapat dihapus satu per satu',/Ikut ke Excel: 1 penjelasan/.test(await pg.evaluate(()=>document.getElementById('xrbox').textContent)));
  const rusak=await pg.evaluate(()=>{const e=document.getElementById('xrdata'),c=v=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));return HidroExcelRumus.daftar().length},k={l:'HSS',s:'B5',n:'x',r:'1',t:'<img src=x onerror="window.JEBOL=1">'};return[c('{'),c('null'),c('[1,null,{}]'),c(JSON.stringify([{...k,s:'B5")'}])),c(JSON.stringify([{...k,l:'a"&b'}])),c(JSON.stringify(Array(80).fill(k)))]});await sleep(200);
  cek('simpanan rusak atau berbahaya ditolak, paling banyak 30',rusak.join()==='0,0,0,0,0,30'&&await pg.evaluate(()=>!window.JEBOL),rusak);
  cek('debit desain tidak berubah',await pg.evaluate(()=>LAST.mS)===q0&&Math.abs(q0-518.93)<.05,q0);
  await pg.context().close()}

 console.log('3. AI gagal dan belum masuk');
 {const pg=await buka();await pg.kartu();await pg.pilih();
  for(const[m,t]of[['kuota',/Kuota harian/],['mati',/tidak bisa dihubungi/],['galat',/tidak bisa dihubungi/],['potong',/berhenti sebelum selesai/]]){pg.S.mode=m;await pg.ai();const x=await pg.teks();cek(`AI ${m}: pesan jelas, tidak ada tombol terap`,t.test(x)&&!await pg.evaluate(()=>!!document.querySelector('[data-xr="terap"]')),x)}
  pg.S.mode='ok';const n=pg.S.req.length;await pg.evaluate(()=>{HidroCloud.user=()=>null});await pg.ai();cek('belum masuk: diminta masuk, tidak ada data terkirim',/Masuk ke akun dulu/.test(await pg.teks())&&pg.S.req.length===n);
  await pg.evaluate(async()=>{tab(0);await jeda(500);tab(3);await jeda(500)});cek('pindah tab melepas buku kerja, tombol Pilih rumus kembali',await pg.evaluate(()=>!!document.querySelector('[data-xr="buka"]')));
  await pg.context().close()}

 console.log('4. Pekerjaan kosong dan simpan-pulihkan');
 {const pg=await buka({},'id',{awal:'kosong'});await pg.kartu();cek('pekerjaan kosong: tombol nonaktif, tidak ada galat',await pg.evaluate(()=>{const b=document.querySelector('[data-xr="buka"]');return!LAST&&!!b&&b.disabled}));
  await pg.evaluate(s=>{const e=document.getElementById('xrdata');e.value=s;e.dispatchEvent(new Event('change',{bubbles:true}));e.dispatchEvent(new Event('input',{bubbles:true}))},simpanan);await sleep(3000);
  await pg.reload();await pg.siap();await pg.kartu();const p=await pg.evaluate(()=>HidroExcelRumus.daftar());cek('penjelasan yang diterapkan kembali sesudah pekerjaan dibuka lagi',p.length===2&&p[0].s==='I11'&&JSON.stringify(p)===simpanan,p);
  await pg.context().close()}

 console.log('5. HP 360 px, tema gelap, 4 bahasa');
 for(const bhs of['id','en','zh','ja']){const pg=await buka({viewport:{width:360,height:780},deviceScaleFactor:OUT?2:1,isMobile:true,hasTouch:true,colorScheme:bhs==='en'?'dark':'light'},bhs);if(bhs==='en')await pg.evaluate(()=>{document.documentElement.dataset.theme='dark'});
  await pg.kartu();await pg.pilih();await pg.ai();await pg.click('[data-xr="terap"]');await sleep(900);
  const u=await pg.evaluate(()=>({lebar:document.documentElement.scrollWidth,luar:[...document.querySelectorAll('#xrbox *')].filter(e=>e.checkVisibility()&&!e.closest('.sc')&&e.getBoundingClientRect().right>360.5).length,kecil:[...document.querySelectorAll('#xrbox button[data-xr],#xrbox select,#xrbox .xra')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().height<43.5).length,
   sisa:(()=>{const c=document.getElementById('xrbox').cloneNode(true);c.querySelectorAll('.notr,input').forEach(x=>x.remove());return c.textContent})(),aria:document.querySelector('.xrs').getAttribute('aria-label')}));
  cek(bhs+': tidak meluber, tombol cukup besar',u.lebar<=360&&!u.luar&&!u.kecil,u);
  const k=await kontras(pg);cek(bhs+': kontras teks minimal 4,5:1',!k.length,k);
  if(bhs!=='id')cek(bhs+': tidak ada teks Indonesia tersisa',!/\b(Pilih|rumus|Lembar|Sel|Atau|Arti|Bagian|Nilai|Hasil|Tulis|Terapkan|Sudah|Periksa|Ikut|Hapus|Ditulis|Penjelasan)\b/.test(u.sisa.replace(/Penjelasan rumus[”"」]/g,'')),u.sisa);
  cek(bhs+': bahasa jawaban AI mengikuti bahasa aplikasi',pg.S.req[0].b.bahasa===bhs);
  if(OUT){await pg.evaluate(()=>document.querySelector('.xrk').scrollIntoView());await sleep(300);await pg.screenshot({path:`${OUT}/xr_${bhs}.png`});await pg.evaluate(()=>{document.querySelector('.xrt').scrollIntoView();window.scrollBy(0,-90)});await sleep(300);await pg.screenshot({path:`${OUT}/xr_${bhs}2.png`})}
  await pg.context().close()}
 cek('tidak ada galat halaman',!err.length,err);await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
