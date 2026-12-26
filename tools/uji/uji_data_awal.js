// Uji point 7 "Data awal" pada form Pekerjaan baru (kosong.js):
// Mulai kosong (bawaan) → tanpa data contoh, tab terkunci sampai GPM diimpor, hasil tidak disimpan/dipublikasikan;
// impor GPM → tab terbuka, parameter DAS wajib diisi; muat ulang tetap kosong + berkas pulih;
// Pakai data contoh → perilaku lama; ganti lewat Info proyek; pekerjaan lama (tanpa meta.awal) tetap data contoh.
// Tanpa Firebase (firebase-config kosong = tanpa login). Siapkan: npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{if(!localStorage.getItem('hidro-bahasa'))localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());
 const siap=async()=>{await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:60000});await sleep(1500)};
 const tab=async i=>{await pg.evaluate(i=>document.querySelector('#nv button[data-i="'+i+'"]').click(),i);await sleep(500)};
 const vis=sel=>pg.evaluate(s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).display!=='none'&&e.offsetParent!==null},sel);
 const buat=async(nama,awal)=>{await pg.evaluate(()=>HidroUI.newForm());await pg.waitForSelector('#np-nama');
  const bawaan=await pg.$eval('input[name="np-awal"]:checked',e=>e.value);await pg.fill('#np-nama',nama);if(awal)await pg.$eval(`input[name="np-awal"][value="${awal}"]`,e=>e.click());
  await Promise.all([pg.waitForNavigation({timeout:20000}),pg.click('#np-ok')]);await siap();return bawaan};
 await pg.goto(U);await sleep(4000);

 console.log('1. Form Pekerjaan baru');
 await pg.evaluate(()=>HidroUI.newForm());await pg.waitForSelector('#np-nama');
 cek('point 7 "Data awal" tampil',await pg.$$eval('.npb h4',h=>h.some(x=>/^7\s*Data awal/.test(x.innerText.trim()))));
 cek('dua pilihan: kosong dan contoh',JSON.stringify(await pg.$$eval('input[name="np-awal"]',a=>a.map(x=>x.value)))==='["kosong","contoh"]');
 await pg.screenshot({path:(require('./folder').TMP+'/uji_data_awal_form.png')});await pg.click('[data-np="x"]');await sleep(300);

 console.log('2. Pekerjaan "Mulai kosong"');
 cek('"Mulai kosong" terpilih otomatis',await buat('DAS Kosong')==='kosong');
 const s1=await pg.evaluate(()=>({m:HidroProyek.current().meta.awal,k:document.documentElement.classList.contains('kosong'),kg:document.documentElement.classList.contains('kg'),st:GSALL.length,poly:PG.polys.length,riv:PG.rivers.length,gpmb:Object.keys(GPMB).length,A:document.getElementById('iA').value,CN:document.getElementById('iCN').value,Ct:document.getElementById('iCt').value,hub:impStat('gpm').s,blok:HidroKosong.blok()}));
 cek('meta.awal = kosong',s1.m==='kosong',s1);cek('stasiun, batas DAS, sungai contoh kosong',s1.st===0&&s1.poly===0&&s1.riv===0,s1);
 cek('koordinat sel GPM bawaan dihapus',s1.gpmb===0,s1);cek('A dan CN kosong, Ct tetap nilai umum',s1.A===''&&s1.CN===''&&s1.Ct!=='',s1);
 cek('status GPM "Belum diimpor"',s1.hub==='none',s1);cek('tab terkunci (kg) dan hasil diblokir',s1.kg&&s1.blok,s1);
 cek('tab 1 Data tampil',await vis('#p0'));
 await tab(1);cek('tab 4 Hujan rencana disembunyikan',!(await vis('#p1')));cek('kartu "Belum ada data hujan GPM" tampil',await vis('#kgk .kgc'));
 await pg.screenshot({path:(require('./folder').TMP+'/uji_data_awal_kunci.png')});
 await tab(5);cek('Readme tetap terbuka tanpa kartu kunci',(await vis('#p5'))&&!(await vis('#kgk .kgc')));
 await tab(2);await pg.click('#kgk [data-flow="0"]');await sleep(600);cek('tombol "Ke 1. Data" membuka tab Data',await vis('#p0'));
 await pg.evaluate(()=>HidroProyek.save());await sleep(500);
 const h0=await pg.evaluate(async()=>{const p=await HidroProyek.get(HidroProyek.current().id);return p&&p.hasil});
 cek('hasil contoh tidak disimpan ke kartu beranda',!h0,h0);

 console.log('3. Impor GPM sendiri');
 const csv=await pg.evaluate(()=>{const g=mkSeries(RAW.gpm).slice(0,3),n=g[0].pts.length,rows=['Tanggal,'+g.map(s=>s.name).join(',')];for(let i=0;i<n;i++){rows.push(new Date(g[0].pts[i][0]).toISOString().slice(0,10)+','+g.map(s=>s.pts[i]?(s.pts[i][1]*1.2).toFixed(3):'').join(','))}return rows.join('\n')});
 await pg.setInputFiles('#fl',{name:'gpm_saya.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await sleep(4000);
 const s2=await pg.evaluate(()=>({kg:document.documentElement.classList.contains('kg'),kd:document.documentElement.classList.contains('kd'),n:GPMALL.length,src:SRC,hub:impStat('gpm').s,co:Object.keys(PG.coords).filter(k=>GPMALL.some(s=>s.name===k)).length,blok:HidroKosong.blok(),st:document.getElementById('st').innerText}));
 cek('GPM terbaca (3 titik, status ok)',s2.n===3&&s2.hub==='ok',s2);cek('kunci tab terbuka',!s2.kg&&!s2.blok,s2);
 cek('koordinat Way Apu tidak ikut terpasang ke titik bernama sama',s2.co===0&&/belum ada koordinatnya/.test(s2.st),s2);
 await tab(1);cek('tab 4 Hujan rencana tampil',(await vis('#p1'))&&!(await vis('#kgk .kgc')));
 await tab(2);cek('peringatan "Parameter DAS belum lengkap" tampil',s2.kd&&await vis('#kdn'));cek('catatan nilai awal Way Apu disembunyikan',!(await vis('#dasnote')));
 await pg.screenshot({path:(require('./folder').TMP+'/uji_data_awal_das.png')});
 await tab(6);// isian DAS di 3.3 terbuka sendiri selama belum ada sub-DAS; CN diisi di 3.2
 cek('3.2 menyebut CN belum diisi',/CN belum diisi/.test(await pg.$eval('#sdcn>h2',e=>e.textContent)));
 for(const [k,v] of [['iA','120'],['iL','20'],['iS','0.01'],['iLc','9']])await pg.fill('#'+k,v);await pg.click('#sdcn>h2');await pg.fill('#iCN','70');await sleep(1500);
 cek('peringatan hilang setelah parameter DAS diisi',!(await pg.evaluate(()=>document.documentElement.classList.contains('kd')))&&!(await vis('#kdn')));
 for(const i of [0,4,6,1,2,8,9,10,7,3,5])await tab(i);
 cek('semua tab dibuka tanpa galat',err.length===0,err);
 await pg.evaluate(()=>HidroProyek.save());await sleep(800);
 const h1=await pg.evaluate(()=>HidroProyek.current().hasil);cek('hasil kini disimpan (Qp T dan luas 120)',h1&&isFinite(h1.qr)&&h1.A===120,h1);

 console.log('4. Muat ulang pekerjaan kosong');
 await pg.reload();await siap();await sleep(2000);
 const s3=await pg.evaluate(()=>({k:document.documentElement.classList.contains('kosong'),kg:document.documentElement.classList.contains('kg'),n:GPMALL.length,src:SRC,A:document.getElementById('iA').value,st:GSALL.length,poly:PG.polys.length}));
 cek('tetap kosong, berkas GPM pulih, A pulih',s3.k&&!s3.kg&&s3.n===3&&/gpm_saya/.test(s3.src)&&s3.A==='120'&&s3.st===0&&s3.poly===0,s3);

 console.log('5. Info proyek: ganti ke data contoh');
 await pg.evaluate(()=>HidroUI.editForm(HidroProyek.current()));await pg.waitForSelector('#np-nama');
 cek('Info proyek menampilkan pilihan tersimpan (kosong)',await pg.$eval('input[name="np-awal"]:checked',e=>e.value)==='kosong');
 await pg.$eval('input[name="np-awal"][value="contoh"]',e=>e.click());await Promise.all([pg.waitForNavigation({timeout:20000}),pg.click('#np-ok')]);await siap();await sleep(1500);
 const s4=await pg.evaluate(()=>({m:HidroProyek.current().meta.awal,k:document.documentElement.classList.contains('kosong'),n:GPMALL.length,st:GSALL.length,poly:PG.polys.length}));
 cek('pindah ke contoh: stasiun + batas DAS contoh, GPM sendiri tetap',s4.m==='contoh'&&!s4.k&&s4.st>0&&s4.poly>0&&s4.n===3,s4);

 console.log('6. Pekerjaan "Pakai data contoh" dan pekerjaan lama');
 await buat('DAS Contoh','contoh');
 const s5=await pg.evaluate(()=>({m:HidroProyek.current().meta.awal,k:document.documentElement.classList.contains('kosong'),n:GPMALL.length,st:GSALL.length,poly:PG.polys.length,A:document.getElementById('iA').value,hub:impStat('gpm').s}));
 cek('data contoh terpasang seperti sebelumnya',s5.m==='contoh'&&!s5.k&&s5.n===8&&s5.st>0&&s5.poly>0&&s5.A==='451.26'&&s5.hub==='def',s5);
 await pg.evaluate(async()=>{const p=HidroProyek.current();delete p.meta.awal;await HidroProyek.updateMeta(p.id,{meta:p.meta})});await pg.reload();await siap();
 const s6=await pg.evaluate(()=>({k:document.documentElement.classList.contains('kosong'),n:GPMALL.length,poly:PG.polys.length}));
 cek('pekerjaan lama tanpa meta.awal tetap data contoh',!s6.k&&s6.n===8&&s6.poly>0,s6);

 console.log('7. Tombol "Pakai data contoh" di pekerjaan kosong');
 await buat('DAS Kosong 2');await tab(1);await pg.click('#kgk [data-kg="contoh"]');await pg.click('#apdlg [data-apd="ok"]');await pg.waitForNavigation({timeout:20000}).catch(()=>{});await siap();
 const s7=await pg.evaluate(()=>({m:HidroProyek.current().meta.awal,k:document.documentElement.classList.contains('kosong'),n:GPMALL.length}));
 cek('pekerjaan berganti ke data contoh',s7.m==='contoh'&&!s7.k&&s7.n===8,s7);

 console.log('8. Bahasa Inggris');
 await pg.evaluate(()=>localStorage.setItem('hidro-bahasa','en'));await buat('DAS Empty');await tab(1);
 cek('kartu kunci diterjemahkan',/No GPM rainfall data yet/.test(await pg.$eval('#kgk',e=>e.innerText)));
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
