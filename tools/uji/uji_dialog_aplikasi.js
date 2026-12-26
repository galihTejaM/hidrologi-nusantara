// Uji jendela bergaya aplikasi (js/dialog-aplikasi.js), pengganti alert/confirm/prompt bawaan peramban.
// Memeriksa: tidak ada jendela bawaan yang muncul; tanya() = Lanjut/Batal/Esc/ketuk luar/tombol kembali; isian() = teks dirapikan,
// kosong tidak bisa disimpan; antrean satu jendela; notifikasi "sudah versi terbaru" lewat #hptoast; tombol aman lebih dulu mendapat fokus;
// tombol kembali tidak ikut menutup layar lain; HP 360 px dan laptop, terang dan gelap, kontras tombol ≥ 4,5:1; 4 bahasa.
// Tanpa Firebase. Siapkan: npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',TMP=require('./folder').TMP+'/pt';require('fs').mkdirSync(TMP,{recursive:true});
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
// kontras WCAG dari warna hasil hitung peramban
const KONTRAS=`(el)=>{const rgb=s=>(s.match(/[\\d.]+/g)||[0,0,0]).slice(0,3).map(Number);const L=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
 const cs=getComputedStyle(el);let bg=cs.backgroundColor,e=el;while(/rgba\\(0, 0, 0, 0\\)|transparent/.test(bg)&&e.parentElement){e=e.parentElement;bg=getComputedStyle(e).backgroundColor}
 const a=L(rgb(cs.color)),b=L(rgb(bg));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}`;
(async()=>{const br=await chromium.launch();
 const buka=async(o)=>{const c=await br.newContext(Object.assign({viewport:{width:360,height:780}},o.ctx));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')},o.bhs||'id');
  const pg=await c.newPage();pg.err=[];pg.bawaan=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('dialog',d=>{pg.bawaan.push(d.type()+': '+d.message());d.dismiss().catch(()=>{})});
  await pg.goto(U);await pg.waitForFunction(()=>window.HidroDialog&&window.HidroProyek,null,{timeout:60000});await sleep(1500);return {c,pg}};
 const terbuka=pg=>pg.evaluate(()=>{const d=document.getElementById('apdlg');return !!d&&d.open});

 console.log('1. Konfirmasi: Lanjut, Batal, Esc, ketuk di luar, tombol kembali');
 {const {c,pg}=await buka({});
  const tanya=async(aksi,o)=>{await pg.evaluate(o=>{window.__h='menunggu';HidroDialog.tanya('Hapus kejadian ini?',o).then(v=>{window.__h=v})},o||{});await pg.waitForSelector('#apdlg[open]');await sleep(150);await aksi();await pg.waitForFunction(()=>window.__h!=='menunggu',null,{timeout:5000}).catch(()=>{});return pg.evaluate(()=>window.__h)};
  cek('Lanjut = true',await tanya(()=>pg.click('#apdlg [data-apd="ok"]'))===true);
  cek('jendela tertutup setelah dijawab',!(await terbuka(pg)));
  cek('Batal = false',await tanya(()=>pg.click('#apdlg [data-apd="batal"]'))===false);
  cek('Esc = false',await tanya(()=>pg.keyboard.press('Escape'))===false);
  cek('ketuk di luar jendela = false',await tanya(()=>pg.mouse.click(5,5))===false);
  const h0=await pg.evaluate(()=>history.length);
  cek('tombol kembali = false',await tanya(()=>pg.evaluate(()=>history.back()))===false);
  await sleep(300);cek('tombol kembali tidak meninggalkan halaman',await pg.evaluate(()=>!!window.HidroDialog)&&!(await terbuka(pg)));
  // fokus: menghapus → Batal lebih dulu; bukan menghapus → tombol lanjut
  await pg.evaluate(()=>{HidroDialog.tanya('Hapus?',{ok:'Hapus',bahaya:true})});await pg.waitForSelector('#apdlg[open]');await sleep(200);
  const f1=await pg.evaluate(()=>({a:document.activeElement.dataset.apd,role:document.getElementById('apdlg').getAttribute('role'),lbl:!!document.getElementById(document.getElementById('apdlg').getAttribute('aria-labelledby')),merah:getComputedStyle(document.querySelector('#apdlg [data-apd="ok"]')).backgroundColor}));
  cek('menghapus: fokus awal di Batal, peran alertdialog berlabel, tombol merah',f1.a==='batal'&&f1.role==='alertdialog'&&f1.lbl&&/220, 38, 38/.test(f1.merah),f1);
  await pg.keyboard.press('Escape');await sleep(200);
  await pg.evaluate(()=>{HidroDialog.tanya('Pakai data contoh?',{ok:'Pakai data contoh'})});await pg.waitForSelector('#apdlg[open]');await sleep(200);
  cek('bukan menghapus: fokus awal di tombol lanjut',await pg.evaluate(()=>document.activeElement.dataset.apd)==='ok');
  await pg.keyboard.press('Enter');await sleep(200);cek('Enter menjawab tombol yang berfokus',!(await terbuka(pg)));

  console.log('2. Isian nama');
  const isi=async(awal,aksi)=>{await pg.evaluate(a=>{window.__h='menunggu';HidroDialog.isian('Nama baru:',a).then(v=>{window.__h=v})},awal);await pg.waitForSelector('#apdi');await sleep(150);await aksi();await pg.waitForFunction(()=>window.__h!=='menunggu',null,{timeout:5000}).catch(()=>{});return pg.evaluate(()=>window.__h)};
  cek('teks diketik lalu Enter, spasi tepi dibuang',await isi('Lama',async()=>{await pg.fill('#apdi','  DAS Baru  ');await pg.keyboard.press('Enter')})==='DAS Baru');
  cek('nilai awal terisi dan langsung terpilih',await isi('Way Apu (salinan)',async()=>{const s=await pg.evaluate(()=>{const i=document.getElementById('apdi');return document.activeElement===i&&i.value==='Way Apu (salinan)'&&i.selectionEnd-i.selectionStart===i.value.length});if(!s)await pg.evaluate(()=>{window.__h='GAGAL'});else await pg.click('#apdlg [data-apd="ok"]')})==='Way Apu (salinan)');
  cek('kosong: tombol Simpan mati, Enter tidak menutup',await isi('',async()=>{const m=await pg.$eval('#apdlg [data-apd="ok"]',b=>b.disabled);await pg.keyboard.press('Enter');await sleep(200);const t=await terbuka(pg);await pg.fill('#apdi','   ');await pg.keyboard.press('Enter');await sleep(200);if(!m||!t||!(await terbuka(pg)))await pg.evaluate(()=>{window.__h='GAGAL'});await pg.click('#apdlg [data-apd="batal"]')})===null);
  cek('Batal pada isian = null',await isi('A',()=>pg.click('#apdlg [data-apd="batal"]'))===null);
  cek('teks dengan tanda kutip dan <b> tampil apa adanya (tidak jadi HTML)',await isi('a"b<b>c</b>',async()=>{const v=await pg.$eval('#apdi',i=>i.value);if(v!=='a"b<b>c</b>')await pg.evaluate(()=>{window.__h='GAGAL'});await pg.click('#apdlg [data-apd="ok"]')})==='a"b<b>c</b>');

  console.log('3. Antrean, notifikasi, dan jalur aplikasi');
  const q=await pg.evaluate(async()=>{const h=[];const a=HidroDialog.tanya('Pertama?').then(v=>h.push('1:'+v)),b=HidroDialog.tanya('Kedua?').then(v=>h.push('2:'+v));
   await new Promise(r=>setTimeout(r,150));const t1=document.getElementById('apdt').textContent;document.querySelector('#apdlg [data-apd="ok"]').click();
   await new Promise(r=>setTimeout(r,150));const t2=document.getElementById('apdt').textContent;document.querySelector('#apdlg [data-apd="batal"]').click();await Promise.all([a,b]);return {t1,t2,h}});
  cek('dua permintaan sekaligus tampil bergiliran',q.t1==='Pertama?'&&q.t2==='Kedua?'&&q.h.join()==='1:true,2:false',q);
  await pg.evaluate(()=>{window.HidroUpdate=Object.assign(window.HidroUpdate||{},{check:()=>Promise.resolve({none:true,local:{version:'0.7.9'}})});HidroUI.sheet('<button type="button" data-ui="upd" id="ujiupd">x</button>')});
  await sleep(300);await pg.click('#ujiupd');await pg.waitForSelector('#hptoast.on',{timeout:5000}).catch(()=>{});
  const t=await pg.evaluate(()=>{const e=document.getElementById('hptoast');return e&&{t:e.textContent,on:e.classList.contains('on'),r:e.getAttribute('role')}});
  cek('"Aplikasi sudah versi terbaru" tampil sebagai notifikasi aplikasi',t&&t.on&&t.t==='Aplikasi sudah versi terbaru (0.7.9).'&&t.r==='status',t);
  await pg.waitForFunction(()=>!document.getElementById('hptoast').classList.contains('on'),null,{timeout:7000}).catch(()=>{});
  cek('notifikasi hilang sendiri',await pg.evaluate(()=>!document.getElementById('hptoast').classList.contains('on')));
  // Simpan sebagai: dulu prompt bawaan
  await pg.evaluate(()=>{window.__p=HidroProyek.saveAs()});await pg.waitForSelector('#apdi',{timeout:5000}).catch(()=>{});
  cek('Simpan sebagai memakai isian bergaya aplikasi',await pg.evaluate(()=>!!document.getElementById('apdi')));
  await pg.click('#apdlg [data-apd="batal"]').catch(()=>{});await sleep(300);
  // tombol kembali saat layar lain (layar penuh) memakai riwayat: hanya jendela ini yang tertutup
  const lp=await pg.evaluate(async()=>{let tutupLain=0;history.pushState({lpn:1},'');const f=()=>{tutupLain++};addEventListener('popstate',f);
   const p=HidroDialog.tanya('Hapus?');await new Promise(r=>setTimeout(r,150));document.querySelector('#apdlg [data-apd="batal"]').click();await p;await new Promise(r=>setTimeout(r,500));
   const s1=history.state&&history.state.lpn,t1=tutupLain;const p2=HidroDialog.tanya('Hapus?');await new Promise(r=>setTimeout(r,150));history.back();await p2;await new Promise(r=>setTimeout(r,500));
   removeEventListener('popstate',f);return {s1,t1,s2:history.state&&history.state.lpn,t2:tutupLain}});
  cek('Batal tidak memicu penutupan layar lain, riwayat layar lain utuh',lp.s1===1&&lp.t1===0,lp);
  cek('tombol kembali hanya menutup jendela ini',lp.s2===1&&lp.t2===0,lp);
  cek('tidak ada jendela bawaan peramban',!pg.bawaan.length,pg.bawaan);cek('tidak ada galat halaman',!pg.err.length,pg.err);
  await c.close()}

 console.log('4. HP 360 px dan laptop, terang dan gelap');
 for(const [w,h,nm] of [[360,780,'hp'],[1280,800,'laptop']])for(const gelap of [false,true]){
  const {c,pg}=await buka({ctx:{viewport:{width:w,height:h},colorScheme:gelap?'dark':'light',deviceScaleFactor:2}});
  for(const bahaya of [true,false]){await pg.evaluate(b=>{HidroDialog.tanya(b?'Hapus publikasi ini? Suka dan komentarnya ikut terhapus, dan pengguna lain tidak akan melihatnya lagi.':'Pakai data contoh Way Apu untuk pekerjaan ini?',{ok:b?'Hapus':'Pakai data contoh',bahaya:b})},bahaya);
   await pg.waitForSelector('#apdlg[open]');await sleep(350);
   const m=await pg.evaluate(`(()=>{const K=${KONTRAS};const d=document.getElementById('apdlg'),r=d.getBoundingClientRect(),b=[...d.querySelectorAll('button')];
    return {kiri:r.left,kanan:innerWidth-r.right,atas:r.top,bawah:innerHeight-r.bottom,tinggiTombol:Math.min(...b.map(x=>x.getBoundingClientRect().height)),k:b.map(K).concat(K(document.getElementById('apdt'))).map(x=>+x.toFixed(2)),rad:getComputedStyle(d).borderRadius,bg:getComputedStyle(d).backgroundColor}})()`);
   const tag=`${nm} ${gelap?'gelap':'terang'} ${bahaya?'hapus':'biasa'}`;
   cek(tag+': di dalam layar, tombol ≥ 44 px, sudut bulat',m.kiri>=8&&m.kanan>=8&&m.atas>=0&&m.bawah>=0&&m.tinggiTombol>=44&&m.rad==='24px',m);
   cek(tag+': kontras tombol dan teks ≥ 4,5:1',m.k.every(x=>x>=4.5),m.k);
   await pg.screenshot({path:`${TMP}/dialog_${nm}_${gelap?'gelap':'terang'}_${bahaya?'hapus':'biasa'}.png`});
   await pg.keyboard.press('Escape');await sleep(250)}
  const nmb=`${TMP}/dialog_${nm}_${gelap?'gelap':'terang'}`;
  await pg.evaluate(()=>{HidroDialog.isian(T('Nama baru:'),'DAS Way Apu')});await pg.waitForSelector('#apdi');await sleep(350);await pg.screenshot({path:nmb+'_isian.png'});
  cek(`${nm} ${gelap?'gelap':'terang'}: kontras kotak isian ≥ 4,5:1`,await pg.evaluate(`(${KONTRAS})(document.getElementById('apdi'))`)>=4.5);
  await pg.keyboard.press('Escape');await sleep(250);
  await pg.evaluate(()=>HidroDialog.kabar(T('Aplikasi sudah versi terbaru ({v}).',{v:'0.7.9'})));await sleep(500);await pg.screenshot({path:nmb+'_notifikasi.png'});
  cek(`${nm} ${gelap?'gelap':'terang'}: notifikasi di dalam layar`,await pg.evaluate(()=>{const r=document.getElementById('hptoast').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.height>0}));
  cek(`${nm} ${gelap?'gelap':'terang'}: tidak ada galat`,!pg.err.length&&!pg.bawaan.length,pg.err.concat(pg.bawaan));await c.close()}

 console.log('5. Empat bahasa');
 for(const [b,batal,lanjut,simpan] of [['id','Batal','Lanjut','Simpan'],['en',null,null,null],['zh',null,null,null],['ja',null,null,null]]){
  const {c,pg}=await buka({bhs:b});
  const r=await pg.evaluate(async()=>{const a=[];HidroDialog.tanya('?');await new Promise(r=>setTimeout(r,120));a.push([...document.querySelectorAll('#apdlg button')].map(x=>x.textContent));document.querySelector('#apdlg [data-apd="batal"]').click();
   HidroDialog.isian('?','x');await new Promise(r=>setTimeout(r,120));a.push(document.querySelector('#apdlg [data-apd="ok"]').textContent);document.querySelector('#apdlg [data-apd="batal"]').click();
   return {a,t:[T('Batal'),T('Lanjut'),T('Simpan')]}});
  const harap=batal?[batal,lanjut,simpan]:r.t;
  cek(`${b}: tombol ${r.a[0].join(' / ')} / ${r.a[1]}`,r.a[0][0]===harap[0]&&r.a[0][1]===harap[1]&&r.a[1]===harap[2]&&(b==='id'||harap[0]!=='Batal'),r);
  await c.close()}
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
