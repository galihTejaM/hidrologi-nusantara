// Uji alur kerja bersama + publikasi di aplikasi nyata (Playwright) dengan Firebase Emulator.
// Siapkan: emulator (firestore,auth, projectId demo-hidro) dan  npx http-server www -p 8790
// Jalankan:  node tools/uji/uji_bersama.js   (tangkapan layar di /tmp/pt/bersama_*.png)
const {chromium}=require('playwright');const fs=require('fs');fs.mkdirSync((require('./folder').TMP+'/pt'),{recursive:true});
const U='http://127.0.0.1:8790/index.html',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const aturan=(ubah=x=>x)=>fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:ubah(require('fs').readFileSync(__dirname+'/../../firestore.rules','utf8'))}]}})});
(async()=>{await aturan();await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});
 const br=await chromium.launch();
 async function orang(nama,email,skala){const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:skala||1,isMobile:true,hasTouch:true});
  await ctx.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await ctx.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('  [ERR '+nama+']',e.message));
  await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});await pg.click('[data-g="up"]');
  await pg.fill('#gnm',nama);await pg.fill('#gem',email);await pg.fill('#gwa','081234567890');await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');
  await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});{let c=null;for(let i=0;i<20&&!c;i++){const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();c=(r.oobCodes||[]).filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();if(!c)await sleep(300)}await fetch(c.oobLink.replace('localhost','127.0.0.1'))}await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});await sleep(1500);return pg}
 const shot=(pg,n)=>pg.screenshot({path:`${require('./folder').TMP}/pt/bersama_${n}.png`});
 const nilai=(pg,id)=>pg.evaluate(i=>document.getElementById(i).value,id);
 const isi=async(pg,id,v)=>{await pg.evaluate(([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v])};
 const keTab=async(pg,i)=>{await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await sleep(600)};

 console.log('1. Ani membuat pekerjaan dan menjadikannya pekerjaan bersama');
 const A=await orang('Ani Hidro','ani@uji.id',2);
 cek('beranda punya tombol Ruang publikasi dan Gabung',await A.$('[data-ui="publik"]')&&await A.$('[data-ui="gabung"]'));await shot(A,'1_beranda');
 await Promise.all([A.waitForNavigation(),A.evaluate(()=>HidroProyek.create({name:'DAS Uji Bersama',meta:{crs:'EPSG:32751',prov:'Maluku',lokasi:'Kab. Buru, Sungai Way Apu'}}))]);
 await A.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});await sleep(1500);
 await A.click('[data-ui="menu"]');await sleep(400);cek('menu punya grup Kerja bersama',await A.$('[data-tbm="ajak"]')&&await A.$('[data-pbm]'));await shot(A,'2_menu');
 await A.click('[data-tbm="ajak"]');await sleep(700);await shot(A,'3_ajak');await A.click('[data-ta="jadikan"]');
 await A.waitForSelector('.tkode',{timeout:20000});const kode=(await A.textContent('.tkode')).trim();cek('kode undangan 8 huruf',/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(kode),kode);await shot(A,'4_kode');
 await A.evaluate(()=>HidroUI.closeSheet());await sleep(500);
 cek('bilah tim tampil, Ani mengedit',await A.evaluate(()=>{const b=document.getElementById('timbar');return b&&b.textContent.includes('Anda sedang mengedit')}));

 console.log('2. Budi bergabung memakai kode, Ani menyetujui');
 const B=await orang('Budi Santoso','budi@uji.id');
 await B.click('[data-ui="gabung"]');await sleep(500);await B.fill('#tkd','SALAH123');await B.click('[data-tg="kirim"]');await sleep(1200);
 cek('kode salah ditolak',(await B.textContent('#tgm')).includes('tidak ditemukan'),await B.textContent('#tgm'));
 await B.fill('#tkd','');await B.type('#tkd',kode.replace('-','').toLowerCase());await B.click('[data-tg="kirim"]');await sleep(1500);
 cek('permintaan terkirim',(await B.textContent('#tgm')).includes('Permintaan terkirim'),await B.textContent('#tgm'));await shot(B,'5_gabung');
 await B.evaluate(()=>HidroUI.closeSheet());await sleep(300);
 await A.waitForFunction(()=>document.querySelector('#timbar .tbd'),null,{timeout:10000}).catch(()=>{});
 cek('Ani melihat tanda 1 permintaan',await A.evaluate(()=>{const b=document.querySelector('#timbar .tbd');return b&&b.textContent==='1'}));
 await A.click('[data-tb="anggota"]');await sleep(600);await shot(A,'6_permintaan');await A.click('[data-ta="terima"]');await sleep(1500);
 cek('Budi jadi anggota',await A.evaluate(()=>document.querySelectorAll('#sheet .trow').length===2));await A.evaluate(()=>HidroUI.closeSheet());await sleep(300);

 console.log('3. Budi melihat pekerjaan, mode lihat karena Ani sedang mengedit');
 await B.waitForSelector('.hcard .htim',{timeout:15000}).catch(()=>{});
 cek('pekerjaan bersama muncul di beranda Budi',await B.evaluate(()=>[...document.querySelectorAll('.hcard')].some(c=>c.textContent.includes('DAS Uji Bersama')&&c.textContent.includes('Bersama'))));await shot(B,'7_beranda_budi');
 const pid=await A.evaluate(()=>HidroProyek.current().id);
 await Promise.all([B.waitForNavigation(),B.click(`[data-ho="${pid}"]`)]);await B.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});
 await B.waitForSelector('#timbar',{timeout:10000});await sleep(800);
 cek('Budi mode lihat, tahu Ani mengedit',await B.evaluate(()=>document.documentElement.classList.contains('tim-baca')&&document.getElementById('timbar').textContent.includes('Sedang diedit oleh Ani')),await B.evaluate(()=>document.getElementById('timbar').textContent));
 cek('tombol Mulai edit nonaktif',await B.evaluate(()=>document.querySelector('[data-tb="ambil"]').disabled));
 await keTab(B,4);const cnB0=await nilai(B,'iCN');await B.click('#iCN').catch(()=>{});await B.keyboard.type('9');await sleep(300);
 cek('Budi tidak bisa mengetik di isian',await nilai(B,'iCN')===cnB0,[cnB0,await nilai(B,'iCN')]);await shot(B,'8_mode_lihat');

 console.log('4. Ani mengubah CN, Budi menerima versi baru');
 await keTab(A,4);await isi(A,'iCN','77');await sleep(5500);
 await B.waitForFunction(()=>document.querySelector('[data-tb="muat"]'),null,{timeout:15000}).catch(()=>{});
 cek('Budi diberi tahu ada versi baru',!!await B.$('[data-tb="muat"]'));await shot(B,'9_versi_baru');
 await Promise.all([B.waitForNavigation(),B.click('[data-tb="muat"]')]);await B.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});await sleep(1500);
 await keTab(B,4);cek('CN di HP Budi = 77',await nilai(B,'iCN')==='77',await nilai(B,'iCN'));

 console.log('5. Ani selesai, Budi mengambil giliran dan mengedit');
 await A.click('[data-tb="lepas"]');await sleep(1500);cek('Ani kembali mode lihat',await A.evaluate(()=>document.documentElement.classList.contains('tim-baca')));
 await B.waitForFunction(()=>{const b=document.querySelector('[data-tb="ambil"]');return b&&!b.disabled},null,{timeout:10000}).catch(()=>{});
 await B.click('[data-tb="ambil"]');await sleep(2000);cek('Budi memegang giliran edit',await B.evaluate(()=>document.documentElement.classList.contains('tim-edit')));
 await A.waitForFunction(()=>document.getElementById('timbar').textContent.includes('Budi'),null,{timeout:10000}).catch(()=>{});
 cek('Ani melihat Budi sedang mengedit',await A.evaluate(()=>document.getElementById('timbar').textContent.includes('Sedang diedit oleh Budi')));
 const bisa=await A.evaluate(async()=>{try{await HidroBersama._uji.ambil();return document.documentElement.classList.contains('tim-edit')}catch(e){return 'err'}});
 cek('Ani tidak bisa merebut giliran Budi',bisa===false,bisa);
 await keTab(B,4);await isi(B,'iCN','80');await sleep(5500);
 await A.waitForSelector('[data-tb="muat"]',{timeout:15000}).catch(()=>{});cek('Ani menerima versi baru dari Budi',!!await A.$('[data-tb="muat"]'));await shot(A,'10_ani_lihat');

 console.log('6. Diskusi');
 await B.click('[data-tb="chat"]');await sleep(800);await B.fill('#tct','Bu Ani, CN saya ubah ke 80 sesuai peta tutupan lahan 2023.');await B.keyboard.press('Enter');await sleep(1500);
 cek('pesan tampil di HP Budi',(await B.textContent('#tcl')).includes('CN saya ubah'));
 await A.waitForSelector('#timbar .tdot',{timeout:10000}).catch(()=>{});cek('Ani melihat tanda pesan baru',!!await A.$('#timbar .tdot'));
 await A.click('[data-tb="chat"]');await sleep(1200);cek('Ani membaca pesan Budi',(await A.textContent('#tcl')).includes('CN saya ubah'));
 await A.fill('#tct','Oke, terima kasih. Saya cek hasil hidrografnya.');await A.keyboard.press('Enter');await sleep(1200);await shot(A,'11_diskusi');await A.evaluate(()=>HidroUI.closeSheet());

 console.log('7. Publikasi dan perbandingan antar-DAS');
 await B.evaluate(()=>HidroUI.closeSheet());await sleep(300);await B.click('[data-tb="lepas"]');await sleep(1000);
 await Promise.all([A.waitForNavigation(),A.click('[data-tb="muat"]')]);await A.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});await sleep(2500);
 await keTab(A,4);await sleep(1000);
 await A.click('[data-ui="menu"]');await sleep(400);await A.click('[data-pbm]');await sleep(1200);await shot(A,'12_terbit');
 await A.click('[data-pb="kirim"]');await sleep(500);cek('terbit tanpa pilih jenis data ditolak',/Pilih jenis data/.test(await A.textContent('#pbm')),await A.textContent('#pbm'));
 await A.check('input[name="pbjn"][value="valid"]');await sleep(200);cek('Data valid: label deskripsi wajib muncul',/wajib, minimal 50/.test(await A.textContent('#pbct')));
 await A.fill('#pbc','Data GPM IMERG 1998–2024.');await A.click('[data-pb="kirim"]');await sleep(500);cek('deskripsi < 50 karakter ditolak',/minimal 50 karakter/.test(await A.textContent('#pbm')),await A.textContent('#pbm'));
 await A.fill('#pbc','Data GPM IMERG harian 1998–2024 tanpa koreksi bias, dibandingkan dengan pos hujan BMKG terdekat.');await sleep(200);cek('penghitung karakter hijau saat 50 atau lebih',await A.$eval('#pbhit',e=>e.classList.contains('cuk')));await shot(A,'12b_terbit_valid');
 cek('publikasi baru: kotak tampilkan email tidak dicentang, keterangan siapa yang melihat tampil',!(await A.isChecked('#pbem'))&&/semua pengguna yang sudah masuk/.test(await A.textContent('.pbmket')));
 await A.check('#pbem');await A.click('[data-pb="kirim"]');await sleep(1500);
 const pubA=await A.evaluate(()=>HidroPublik.ringkasan(HidroProyek.current()));const pidA=await A.evaluate(()=>HidroProyek.current().id);cek('ringkasan publikasi berisi CN 80',pubA.das.CN===80,pubA.das);
 cek('ringkasan memuat data baru: R100/R2, uji data, hujan wilayah, ARF, PMP, Qp PMF',pubA.hujan.r12>1&&pubA.hujan.r12<4&&pubA.hujan.uji&&pubA.hujan.uji.pc===0&&pubA.hujan.uji.ud===true&&pubA.hujan.wil&&pubA.hujan.arf===1&&pubA.banjir.pmp>0&&pubA.banjir.qpmf>pubA.banjir.scs&&Object.keys(pubA.hujan).length<=14&&Object.keys(pubA.banjir).length<=10,{h:pubA.hujan,b:pubA.banjir});
 {const q=await A.evaluate(()=>{BC.use=true;BC.meth='qm';BC.qmEkor='p95';bcCompute();const r=HidroPublik.ringkasan(HidroProyek.current());BC.use=false;BC.qmEkor='p100';bcCompute();return r.data.bias});cek('koreksi bias tersimpan sebagai metode, ekor, koefisien, status',q&&q.m==='qm'&&q.ek==='p95'&&q.k>1&&/VALID/.test(q.st),q)}
 await A.evaluate(()=>HidroUI.closeSheet&&HidroUI.closeSheet());await sleep(300);await A.click('[data-ui="menu"]');await sleep(400);await A.click('[data-pbm]');await sleep(1200);
 cek('perbarui publikasi lama: pilihan email yang tersimpan tetap dicentang',await A.isChecked('#pbem'));await A.evaluate(()=>HidroUI.closeSheet());await sleep(300);
 // Budi membuat pekerjaan pribadi lain (CN 65, kala ulang lain) dan mempublikasikannya
 await Promise.all([B.waitForNavigation(),B.evaluate(()=>HidroProyek.create({name:'DAS Pembanding Budi',meta:{prov:'Jawa Timur',lokasi:'Kab. Malang, Sungai Brantas hulu'}}))]);
 await B.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});await sleep(1500);
 await keTab(B,4);await isi(B,'iCN','65');await isi(B,'iA',String(+(await nilai(B,'iA'))*0.6));await sleep(2500);
 await B.click('[data-ui="menu"]');await sleep(400);await B.click('[data-pbm]');await sleep(1200);await B.check('input[name="pbjn"][value="dummy"]');
 // aturan server lama (belum mengenal nilai): detail tetap terkirim, hanya tanpa kesimpulan
 cek('Budi tidak mencentang email: kotak kosong saat terbit',!(await B.isChecked('#pbem')));
 await aturan(x=>x.replace(",'nilai']","]"));await B.click('[data-pb="kirim"]');await sleep(2500);
 {const e=await B.evaluate(async()=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js'),x=await getDoc(doc(HidroCloud.db(),'publik',HidroCloud.user().uid+'_'+HidroProyek.current().id));return x.exists()?x.data().profil.email:null});cek('publikasi tanpa centang tidak menyimpan email',e==='',e)}
 {const d=await B.evaluate(async()=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js'),x=await getDoc(doc(HidroCloud.db(),'publik',HidroCloud.user().uid+'_'+HidroProyek.current().id,'detail','isi'));return x.exists()?{qT:x.data().qT.length,nilai:'nilai' in x.data()}:null});
  cek('aturan server lama: detail publikasi tetap terkirim tanpa kesimpulan',d&&d.qT>=6&&!d.nilai,d)}await aturan();
 const asing=await B.evaluate(async()=>{try{const {doc,setDoc}=await import('./lib/firebase/firebase-firestore.js');await setDoc(doc(HidroCloud.db(),'publik',HidroCloud.user().uid+'_x1234'),{uid:'orang-lain',judul:'x'});return 'lolos'}catch(e){return e.code}});
 cek('publikasi palsu ditolak aturan',asing==='permission-denied',asing);
 await B.click('[data-ui="home"]');await sleep(1200);await B.click('[data-ui="publik"]');await B.waitForSelector('.pbc',{timeout:10000});await sleep(500);
 cek('Ruang publikasi berisi 2 pekerjaan',(await B.$$('.pbc')).length===2,(await B.$$('.pbc')).length);
 cek('label Data valid dan Dummy tampil di kartu',await B.evaluate(()=>document.querySelectorAll('.pbc .pbjb.ok').length===1&&document.querySelectorAll('.pbc .pbjb.dm').length===1));
 const C2=await orang('Citra Dewi','citra@uji.id',2);await C2.click('[data-ui="publik"]');await C2.waitForSelector('.pbc',{timeout:10000});await sleep(600);
 cek('pengguna lain (Citra) melihat publikasi',(await C2.$$('.pbc')).length===2);
 await C2.locator('.pbc .pbt').nth(1).click();await sleep(600);await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_16_detail.png')});
 await C2.waitForSelector('#pbdet .pbt2',{timeout:10000}).catch(()=>{});
 const dt=await C2.evaluate(()=>{const e=document.getElementById('pbdet');if(!e)return {};const t=e.querySelector('.pbt2:not(.pbkv)');return {nilai:/Kesimpulan hasil/.test(e.innerText)&&/HSS yang digunakan/.test(e.innerText)&&/Kewajaran PMF/.test(e.innerText)&&/Mutu analisis/.test(e.innerText),baris:t?t.querySelectorAll('tr').length-1:0,chip:e.querySelectorAll('[data-pdt]').length,garis:e.querySelectorAll('svg polyline').length,uji:/Smirnov/.test(e.innerText),cs:/Cv · Cs · Ck/.test(e.innerText),on:(e.querySelector('[data-pdt].on')||{}).dataset?.pdt}});
 cek('detail: kesimpulan hasil (HSS, cara hitung, distribusi, Creager, mutu)',dt.nilai,dt);
 cek('detail: tabel debit 6 kala ulang (+PMF bila ada) × 4 HSS',dt.baris>=6,dt);cek('detail: grafik hidrograf 4 garis, tombol per kala ulang',dt.garis===4&&dt.chip>=6,dt);cek('detail: statistik Cs/Ck dan uji kecocokan',dt.cs&&dt.uji,dt);
 {const g=await C2.evaluate(()=>[...document.querySelectorAll('#pbdet .pbt2:not(.pbkv)')].map(t=>{const k=t.parentElement,b=k.getBoundingClientRect();k.scrollLeft=9999;const s=[...t.rows].map(r=>r.cells[0].getBoundingClientRect()),o={gulir:k.scrollLeft,tetap:s.every(r=>Math.abs(r.left-b.left)<1.5),lebar:Math.max(...s.map(r=>r.width))/b.width,padat:[...t.rows].every(r=>{const w=(getComputedStyle(r.cells[0]).backgroundColor.match(/[\d.]+/g)||[]).map(Number);return w.length===3||w[3]===1})};k.scrollLeft=0;return o}));
  cek('detail: kolom pertama tabel tetap terlihat saat digeser, latarnya padat, lebarnya kurang dari separuh',g.length===3&&g.some(x=>x.gulir>20)&&g.every(x=>x.tetap&&x.padat&&x.lebar<.5),g)}
 await C2.click('#pbdet [data-pdt="2"]');await sleep(300);cek('ganti kala ulang 2 th',await C2.evaluate(()=>document.querySelector('#pbdet [data-pdt].on').dataset.pdt==='2'));
 await C2.evaluate(()=>document.getElementById('pbdet').scrollIntoView());await sleep(300);await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_17_detail_hasil.png')});
 cek('grafik hidrograf detail: titik puncak + angka Qp di setiap garis',await C2.evaluate(()=>{const f=[...document.querySelectorAll('#pbdet figure.pbfig')].find(x=>x.querySelector('polyline')&&!x.classList.contains('pbhuj'));if(!f)return false;const n=f.querySelectorAll('polyline').length;return n>0&&f.querySelectorAll('circle').length===n&&f.querySelectorAll('text[font-weight="700"]').length===n}));
 await C2.evaluate(()=>{const f=[...document.querySelectorAll('#pbdet figure.pbfig')].find(x=>x.querySelector('polyline')&&!x.classList.contains('pbhuj'));f&&f.scrollIntoView({block:'center'})});await sleep(300);await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_17b_hidrograf_puncak.png')});
 const palsu=await C2.evaluate(async id=>{try{const {doc,setDoc}=await import('./lib/firebase/firebase-firestore.js');await setDoc(doc(HidroCloud.db(),'publik',id,'detail','isi'),{v:1,dt:1,itV:'1',dist:'x',qT:[],hg:{},stat:{},uji:[],efektif:{},tc:{}});return 'lolos'}catch(e){return e.code}},await C2.evaluate(()=>document.getElementById('pbdet').dataset.id));
 cek('orang lain tidak bisa mengubah detail publikasi',palsu==='permission-denied',palsu);
 cek('detail satu publikasi tampil tanpa perbandingan',(await C2.textContent('.pbtab')).includes('Luas DAS')&&(await C2.$$('.pbtab thead th')).length===2);
 {const tb=await C2.textContent('.pbtab'),dt=await C2.textContent('#pbdet');cek('detail memuat bagian baru: Koreksi bias, Hujan rencana, R100/R2, PMP, Qp PMF, uji data',['Koreksi bias GPM','Metode koreksi','Hujan wilayah','Uji pencilan','Hujan rencana','R100/R2','PMP','Qp PMF SCS'].every(k=>tb.includes(k))&&/Uji data hujan/.test(dt)&&/Aliran dasar/.test(dt),tb.slice(0,300))}
 {const sh=async(t,n)=>{await C2.evaluate(t=>{const h=[...document.querySelectorAll('.pbtab th,.pbtab td')].find(x=>x.textContent.trim().toUpperCase()===t.toUpperCase());h&&h.scrollIntoView({block:'start'});document.getElementById('pubv')&&document.getElementById('pubv').scrollBy(0,-150)},t);await sleep(300);await C2.screenshot({path:`${require('./folder').TMP}/pt/bersama_${n}.png`})};await sh('Curah hujan','16b_curah_hujan');await sh('Hujan rencana','16c_hujan_rencana');await sh('Banjir rancangan','16d_banjir')}
 cek('detail memuat catatan pembuat',(await C2.textContent('#pubv')).includes('tanpa koreksi bias'));
 cek('detail menampilkan tanggal publikasi',(await C2.textContent('.pbdh')).includes('Dipublikasikan'));
 {const tb=await C2.textContent('.pbtab');cek('detail: baris Sistem koordinat (proyeksi) berisi UTM 51S',tb.includes('Sistem koordinat (proyeksi)')&&tb.includes('EPSG:32751'),tb.slice(0,400));
  cek('judul bagian detail tidak memakai gaya header halaman (tidak lengket, tanpa latar biru)',await C2.$$eval('#pbdet h3',hs=>hs.length>=3&&hs.every(h=>getComputedStyle(h).position==='static'&&getComputedStyle(h).backgroundImage==='none')));
  cek('kala ulang 200, 500, 1000 tahun ada di detail',await C2.$$eval('.pbch button',b=>['200','500','1000'].every(k=>b.some(x=>x.dataset.pdt===k))));
  {const r=await C2.evaluate(()=>{const num=t=>+String(t).replace(/\./g,'').replace(',','.');const out={};
   for(const tr of document.querySelectorAll('.pbtab tr')){const th=tr.querySelector('th');const m=th&&th.firstChild&&String(th.firstChild.textContent).trim().match(/^R(\d+)$/);if(m)out['a'+m[1]]=num(tr.querySelector('td').textContent)}
   for(const tr of document.querySelectorAll('#pbdet .pbt2:not(.pbkv)')[0].querySelectorAll('tr')){const td=tr.querySelectorAll('td');if(td.length&&/^\d+ th$/.test(td[0].textContent.trim()))out['d'+parseInt(td[0].textContent)]=num(td[1].textContent)}return out});
   const ks=[2,5,10,25,50,100,200,500,1000];cek('grafik/tabel R_T sama dengan R24 tabel debit (ARF 1) untuk 2–1000 th',ks.every(k=>Math.abs(r['a'+k]-r['d'+k])<=0.6)&&ks.every((k,i)=>!i||r['a'+k]>r['a'+ks[i-1]]),r)}
  {const g=await C2.$eval('.pbhuj',e=>({li:e.querySelectorAll('.pblgd li').length,k:(e.querySelector('.pbket')||{}).textContent||''}));cek('grafik hujan rencana punya legenda + keterangan rumus',g.li>0&&g.k.includes('1/T'),g)}
  cek('tabel pembanding punya R200, R500, R1000',/R200[\s\S]*R500[\s\S]*R1000/.test(await C2.textContent('.pbtab')));
  cek('chip kala ulang tersusun rapi (5 per baris, tanpa geser, teks utuh)',await C2.$eval('.pbch',e=>{const b=[...e.children],tops=[...new Set(b.map(x=>x.offsetTop))];return e.scrollWidth<=e.clientWidth&&tops.length===Math.ceil(b.length/5)&&b.every(x=>x.scrollWidth<=x.clientWidth)}));
  cek('detail: kepanjangan Lc/CN/Ct/Cp di tabel',/titik berat DAS/.test(tb)&&/Curve Number/.test(tb)&&/waktu tunda/.test(tb)&&/Koefisien puncak/.test(tb));
  await C2.click('.pbgl summary');await sleep(300);const gl=await C2.textContent('.pbgl');
  cek('detail: daftar kepanjangan singkatan (Cs, AMC, PMF, EPSG)',/Cs/.test(gl)&&/Antecedent Moisture/.test(gl)&&/Probable Maximum Flood/.test(gl)&&/EPSG/.test(gl));
  await C2.$eval('.pbhuj',e=>e.scrollIntoView({block:'center'}));await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_20_grafik_hujan.png')});await C2.$eval('.pbgl',e=>e.scrollIntoView());await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_18_istilah.png')});
  await C2.$eval('.pbtab',e=>e.scrollIntoView());await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_19_tabel_istilah.png')})}
 await C2.waitForSelector('.pblike',{timeout:10000});await C2.click('.pblike');await sleep(1500);
 cek('suka tercatat',await C2.evaluate(()=>document.querySelector('.pblike').classList.contains('on')&&document.querySelector('.pbcnt').textContent.includes('👍 1')));
 await C2.click('[data-so="emo"]');await sleep(300);await C2.click('[data-so="e"][data-e="❤️"]');await sleep(1500);
 cek('ganti ke emoji ❤️',await C2.evaluate(()=>document.querySelector('.pbcnt').textContent.includes('❤️ 1')&&!document.querySelector('.pblike').classList.contains('on')));
 for(const t of ['Debit puncaknya masuk akal untuk DAS seluas ini.','Data hujannya dari GPM saja?','Boleh dibagikan peta CN-nya?']){await C2.fill('#pbki',t);await C2.press('#pbki','Enter');await C2.waitForFunction(x=>document.getElementById('pbsos').textContent.includes(x),t,{timeout:10000})}
 cek('3 komentar, tampil ciut 2 + tautan lihat semua',await C2.evaluate(()=>document.querySelectorAll('.pbkm').length===2&&!!document.querySelector('[data-so="semua"]')));
 await C2.evaluate(()=>document.getElementById('pbsos').scrollIntoView({block:'start'}));await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_17_komentar.png')});
 await C2.click('[data-so="semua"]');await sleep(200);cek('lihat semua komentar',(await C2.$$('.pbkm')).length===3);
 await C2.click('[data-so="tutup"]');await sleep(200);cek('komentar disembunyikan',(await C2.$$('.pbkm')).length===0);
 await C2.click('[data-so="buka"]');await sleep(200);
 const dtl=await C2.textContent('#pubv');
 cek('publikasi Budi tanpa centang: email tidak tampil di Ruang publikasi',!(await C2.textContent('#pubv')).includes('budi@uji.id')&&!(await C2.evaluate(()=>document.body.innerText.includes('budi@uji.id'))));
 cek('detail: nama profil + email + data stasiun/GPM/zona waktu',dtl.includes('Ani Hidro')&&dtl.includes('ani@uji.id')&&dtl.includes('Titik GPM dipakai')&&dtl.includes('Nama stasiun hujan')&&dtl.includes('Zona waktu'),dtl.slice(0,200));
 await C2.evaluate(()=>document.querySelector('.pbtab').scrollIntoView());await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_21_data.png')});
 await C2.evaluate(()=>document.getElementById('pubv').scrollTo(0,0));
 // chat privat ke pembuat
 await C2.click('[data-pv="dm"]');await sleep(2500);await C2.waitForSelector('#dct',{timeout:10000});await C2.fill('#dct','Bu Ani, stasiun hujan yang dipakai dari BMKG atau BWS?');await C2.press('#dct','Enter');
 await C2.waitForFunction(()=>document.getElementById('dcl').textContent.includes('BMKG'),null,{timeout:10000}).catch(()=>{});cek('Citra mengirim chat privat ke pembuat',(await C2.textContent('#dcl')).includes('BMKG'));
 await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_22_chat_privat.png')});await C2.evaluate(()=>HidroUI.closeSheet());
 await A.evaluate(()=>HidroUI.closeSheet());await A.click('[data-ui="home"]');await sleep(1500);
 await A.waitForSelector('[data-ui="pesan"] .tbd',{timeout:10000}).catch(()=>{});cek('Ani melihat tanda pesan baru di beranda',!!await A.$('[data-ui="pesan"] .tbd'));
 {const hn=await A.evaluate(()=>{const c=[...document.querySelectorAll('.hcard')].find(x=>x.querySelector('.hnum'));if(!c)return null;c.scrollIntoView({block:'center'});return {t:c.querySelector('.hnum').innerText,s:c.querySelector('.hct>small:last-child').innerText}});await sleep(300);await shot(A,'24_kartu_hasil');
  cek('kartu beranda: Qp kala ulang, Qp PMF (berangka), hujan, luas DAS; nama profil bukan potongan email',hn&&/Qp T\d/.test(hn.t)&&/Qp PMF\s*\n?\s*[\d.,]+/.test(hn.t)&&/Hujan/.test(hn.t)&&/mm · T\d/.test(hn.t)&&/Luas/.test(hn.t)&&!/@|ani\b/.test(hn.s),hn)}
 await A.click('[data-ui="pesan"]');await sleep(600);await A.screenshot({path:(require('./folder').TMP+'/pt/bersama_23_kotak_pesan.png')});
 await A.click('.dmr');await A.waitForFunction(()=>document.getElementById('dcl')&&document.getElementById('dcl').textContent.includes('BMKG'),null,{timeout:10000}).catch(()=>{});
 cek('Ani membaca chat Citra',(await A.textContent('#dcl')).includes('BMKG'));await A.fill('#dct','Dari BMKG, 2 stasiun: Namlea dan Waeapo.');await A.press('#dct','Enter');await sleep(1500);
 await A.evaluate(()=>HidroUI.closeSheet());await sleep(1200);cek('tanda pesan baru hilang setelah dibaca',!await A.$('[data-ui="pesan"] .tbd'));
 const intip=await B.evaluate(async()=>{const {collection,getDocs,query,where}=await import('./lib/firebase/firebase-firestore.js');try{await getDocs(collection(HidroCloud.db(),'dm','x_y','pesan'));return 'terbaca'}catch(e){return e.code}});
 cek('orang ketiga tidak bisa membaca chat privat',intip==='permission-denied',intip);
 await Promise.all([A.waitForNavigation(),A.evaluate(id=>HidroProyek.open(id),pidA)]);await A.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});await sleep(1500);
 await C2.click('[data-pv="kembali"]');await sleep(400);
 for(let i=0;i<2;i++){await C2.locator('.pbc .pbk').nth(i).click();await sleep(200)}await sleep(300);await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_13_ruang.png')});
 await C2.click('[data-pv="banding"]');await sleep(800);await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_14_banding.png'),fullPage:false});
 await C2.evaluate(()=>document.getElementById('pubv').scrollTo(0,520));await sleep(300);await C2.screenshot({path:(require('./folder').TMP+'/pt/bersama_15_banding_tabel.png')});
 cek('tabel pembanding punya debit spesifik',(await C2.textContent('.pbtab')).includes('Debit spesifik'));
 // pembuat menghapus publikasinya sendiri dari Ruang publikasi
 await B.click('[data-pv="tutup"]').catch(()=>{});await B.evaluate(()=>HidroPublik.buka());await B.waitForSelector('.pbc',{timeout:10000});
 const milik=await B.evaluate(()=>[...document.querySelectorAll('.pbc')].findIndex(c=>c.textContent.includes('milik Anda')));
 await B.locator('.pbc .pbt').nth(milik).click();await sleep(800);await B.screenshot({path:(require('./folder').TMP+'/pt/bersama_18_detail_milik.png')});
 cek('pembuat melihat tombol Hapus publikasi',!!await B.$('[data-pv="hapus"]'));
 await B.click('[data-pv="hapus"]');await B.click('#apdlg [data-apd="ok"]');await sleep(2000);cek('publikasi terhapus',(await B.$$('.pbc')).length===1,(await B.$$('.pbc')).length);
 const sisa=await C2.evaluate(async()=>{const {collection,getDocs}=await import('./lib/firebase/firebase-firestore.js');return (await getDocs(collection(HidroCloud.db(),'publik'))).size});
 cek('Citra kini hanya melihat 1 publikasi',sisa===1,sisa);
 const bacaTim=await C2.evaluate(async id=>{try{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');await getDoc(doc(HidroCloud.db(),'tim',id,'data','isi'));return 'terbaca'}catch(e){return e.code}},pid);
 cek('Citra (bukan anggota) tidak bisa membaca isi pekerjaan bersama',bacaTim==='permission-denied',bacaTim);
 console.log('8. Pemilik menutup sesi grup secara manual');
 await A.evaluate(()=>HidroUI.closeSheet());await A.click('[data-ui="menu"]');await sleep(400);
 cek('menu pemilik punya Tutup sesi grup',!!await A.$('[data-tbm="tutupsesi"]'));await A.click('[data-tbm="tutupsesi"]');await sleep(700);await shot(A,'19_tutup_sesi');
 await A.click('[data-ta="tutup-simpan"]');await A.waitForFunction(()=>!document.getElementById('timbar')&&!HidroProyek.current().tim,null,{timeout:20000}).catch(()=>{});await sleep(1500);
 const st=await A.evaluate(async()=>{const c=HidroProyek.current(),{doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');const u=await getDoc(doc(HidroCloud.db(),'users',HidroCloud.user().uid,'projects',c.id));return {tim:!!c.tim,arsip:(c.diskusi||[]).length,cloud:u.exists(),cloudArsip:u.exists()?(u.data().diskusi||[]).length:0,baca:document.documentElement.classList.contains('tim-baca')}});
 cek('pekerjaan kembali pribadi, arsip diskusi 2 pesan tersimpan (HP + cloud)',!st.tim&&st.arsip===2&&st.cloud&&st.cloudArsip===2&&!st.baca,st);
 await A.click('[data-ui="menu"]');await sleep(400);cek('menu menampilkan Arsip diskusi dan Kerjakan bersama lagi',!!await A.$('[data-tbm="arsip"]')&&!!await A.$('[data-tbm="ajak"]'));
 await A.click('[data-tbm="arsip"]');await sleep(600);cek('arsip bisa dibaca',(await A.textContent('#sheet')).includes('CN saya ubah'));await shot(A,'20_arsip');
 await B.evaluate(()=>{const v=document.getElementById('pubv');if(v)v.remove()});await B.evaluate(()=>HidroCloud.syncAll());await sleep(2500);
 const bl=await B.evaluate(async()=>(await HidroProyek.list()).map(p=>p.name));cek('pekerjaan grup hilang dari HP Budi',!bl.includes('DAS Uji Bersama'),bl);
 const sisaTim=await B.evaluate(async id=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');try{const d=await getDoc(doc(HidroCloud.db(),'undangan','X'));return 'ok'}catch(e){return e.code}},pid);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(2)});
