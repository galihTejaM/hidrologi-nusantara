// Uji undangan Kerjakan bersama di aplikasi nyata (Playwright + Firebase Emulator):
// kode tampil tanpa menunggu isi terkirim, batas waktu saat koneksi putus + Coba lagi, Salin kode,
// Kirim ke… (cari nama, centang beberapa orang, grup), undangan masuk di beranda (Terima/Tolak), HP 360 px dan laptop.
// Siapkan: emulator (firestore,auth, projectId demo-hidro) dan  npx http-server www -p 8790
// Jalankan:  node tools/uji/uji_undangan.js   (tangkapan layar di UJI_TMP/pt/undangan_*.png)
const {chromium}=require('playwright');const fs=require('fs');const TMP=require('./folder').TMP;fs.mkdirSync(TMP+'/pt',{recursive:true});
const U='http://127.0.0.1:8790/index.html',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:fs.readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});
 await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});
 const br=await chromium.launch();
 async function orang(nama,email,vp){const ctx=await br.newContext({viewport:vp||{width:360,height:780},isMobile:!vp,hasTouch:!vp});
  await ctx.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await ctx.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await ctx.newPage();pg.ctx=ctx;pg.on('pageerror',e=>{gagal++;console.log('  ✗ [galat halaman '+nama+']',e.message)});pg.on('dialog',d=>d.accept());
  await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});await pg.click('[data-g="up"]');
  await pg.fill('#gnm',nama);await pg.fill('#gem',email);await pg.fill('#gwa','081234567890');await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');
  await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});{let c=null;for(let i=0;i<20&&!c;i++){const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();c=(r.oobCodes||[]).filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();if(!c)await sleep(300)}await fetch(c.oobLink.replace('localhost','127.0.0.1'))}
  await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked'),null,{timeout:20000});await sleep(1500);
  // profil publik (nama yang bisa dicari) ditulis saat profil dimuat
  await pg.evaluate(()=>HidroCloud.ppSync&&HidroCloud.ppSync());await sleep(500);return pg}
 const shot=(pg,n)=>pg.screenshot({path:`${TMP}/pt/undangan_${n}.png`});
 const keBeranda=async pg=>{await pg.goto(U);await pg.waitForFunction(()=>window.HidroProyek&&window.HidroBersama&&!document.documentElement.classList.contains('locked'),null,{timeout:30000});await sleep(1500)};
 const baru=async(pg,nama)=>{await pg.waitForFunction(()=>window.HidroProyek,null,{timeout:30000});await Promise.all([pg.waitForNavigation(),pg.evaluate(n=>HidroProyek.create({name:n,meta:{crs:'EPSG:32751',prov:'Maluku',lokasi:'Kab. Buru'}}),nama)]);
  await pg.waitForFunction(()=>HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:30000});await sleep(1200)};
 const ajak=async pg=>{await pg.click('[data-ui="menu"]');await sleep(400);await pg.click('[data-tbm="ajak"]');await sleep(700)};

 const B=await orang('Budi Santoso','budi@uji.id'),Cc=await orang('Citra Dewi','citra@uji.id'),A=await orang('Ani Hidro','ani@uji.id');
 // Budi punya foto profil (JPEG kecil), Ani dan Citra tidak: foto tampil, inisial jadi cadangan
 const JPG='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
 const uidB=await B.evaluate(()=>HidroCloud.user().uid);
 await fetch(`http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents/profilPublik/${uidB}?updateMask.fieldPaths=foto`,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:{foto:{stringValue:JPG}}})});

 console.log('1. Koneksi putus: tombol tidak diam di "Menyiapkan…"');
 await baru(A,'DAS Putus');await ajak(A);await A.ctx.setOffline(true);await A.click('[data-ta="jadikan"]');
 cek('tombol menampilkan Menyiapkan…',(await A.textContent('[data-ta="jadikan"]')).includes('Menyiapkan'));
 await A.waitForFunction(()=>{const m=document.getElementById('tajm');return m&&m.classList.contains('er')&&m.textContent},null,{timeout:40000}).catch(()=>{});
 cek('pesan galat jelas muncul (batas waktu)',(await A.textContent('#tajm')||'').includes('Koneksi'),await A.textContent('#tajm'));
 cek('tombol aktif lagi dengan teks Coba lagi',await A.evaluate(()=>{const b=document.querySelector('[data-ta="jadikan"]');return b&&!b.disabled&&b.textContent.includes('Coba lagi')}));
 await shot(A,'1_putus_hp');
 await A.ctx.setOffline(false);await sleep(2500);await A.click('[data-ta="jadikan"]');
 await A.waitForSelector('.tkode',{timeout:30000}).catch(()=>{});cek('Coba lagi berhasil: kode tampil',!!await A.$('.tkode'));
 await A.waitForFunction(()=>!HidroBersama._uji.state().kirim[HidroProyek.current().id],null,{timeout:30000}).catch(()=>{});
 cek('isi pekerjaan selesai terkirim ke tim',await A.evaluate(()=>!HidroBersama._uji.state().kirim[HidroProyek.current().id]));
 await A.evaluate(()=>HidroUI.closeSheet());await sleep(400);

 console.log('2. Kode tampil dulu, isi dikirim di latar');
 await keBeranda(A);
 await baru(A,'DAS Uji Undangan');await ajak(A);await shot(A,'2_ajak_hp');const t0=Date.now();await A.click('[data-ta="jadikan"]');
 await A.waitForSelector('.tkode',{timeout:20000});const kode=(await A.textContent('.tkode')).trim();
 cek('kode undangan 8 huruf',/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(kode),kode);cek('kode tampil cepat (< 15 dtk)',Date.now()-t0<15000,Date.now()-t0);
 await A.waitForFunction(()=>!HidroBersama._uji.state().kirim[HidroProyek.current().id],null,{timeout:30000}).catch(()=>{});
 cek('bilah kemajuan hilang setelah terkirim',await A.evaluate(()=>{const e=document.getElementById('tkirim');return !e||e.hidden}));
 cek('isi pekerjaan ada di tim',await A.evaluate(async()=>!!(await HidroBersama._uji.state()).tims[HidroProyek.current().id]));

 console.log('3. Salin kode');
 await A.ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://127.0.0.1:8790'});
 cek('tombol Salin kode ada',!!await A.$('[data-ta="salin"]'));await A.click('[data-ta="salin"]');await sleep(400);
 const salin=await A.evaluate(async()=>{try{return await navigator.clipboard.readText()}catch(e){return 'x:'+e.message}});
 cek('kode tersalin ke papan klip',salin===kode,salin);await shot(A,'3_kode_hp');

 console.log('4. Kirim ke…: cari nama, centang dua orang');
 await A.click('[data-ta="kirimke"]');await sleep(600);
 cek('lembar Kirim undangan tampil',(await A.textContent('#sheet .mhd')).includes('Kirim undangan'));
 cek('tanpa grup: keterangan belum ada grup',(await A.textContent('#sheet')).includes('Belum ada grup'));
 await A.fill('#tcari','bud');await A.waitForSelector('#tcarih input[data-pu]',{timeout:10000}).catch(()=>{});
 const hasilB=await A.textContent('#tcarih');cek('Budi ditemukan dari "bud" (huruf kecil)',hasilB.includes('Budi Santoso'),hasilB);
 cek('hasil tanpa email/WA',!/@|0812/.test(hasilB),hasilB);
 await A.check('#tcarih input[data-pn="Budi Santoso"]');
 await A.fill('#tcari','Cit');await A.waitForFunction(()=>document.getElementById('tcarih').textContent.includes('Citra'),null,{timeout:10000}).catch(()=>{});
 await A.check('#tcarih input[data-pn="Citra Dewi"]');
 cek('dua nama di pilihan',await A.evaluate(()=>document.querySelectorAll('#tpilc .tchip').length===2));
 cek('tombol Kirim undangan (2)',(await A.textContent('[data-tk="kirim"]')).includes('(2)'));
 await A.fill('#tcari','ani');await sleep(1200);cek('diri sendiri tidak muncul',!(await A.textContent('#tcarih')).includes('Ani Hidro'));
 await A.fill('#tcari','zzq');await sleep(1200);cek('nama tak ada: keterangan jelas',(await A.textContent('#tcarih')).includes('Tidak ada nama profil'));
 await A.fill('#tcari','bud');await A.waitForSelector('#tcarih input[data-pu]',{timeout:10000}).catch(()=>{});await shot(A,'4_kirimke_hp');
 await A.click('[data-tk="kirim"]');await A.waitForFunction(()=>document.getElementById('tkrm').classList.contains('ok')||document.getElementById('tkrm').classList.contains('er'),null,{timeout:15000}).catch(()=>{});
 cek('undangan terkirim ke 2 orang',(await A.textContent('#tkrm')).includes('2 orang'),await A.textContent('#tkrm'));
 await A.waitForFunction(()=>document.getElementById('tkmn').textContent.includes('Menunggu jawaban'),null,{timeout:10000}).catch(()=>{});
 cek('daftar Menunggu jawaban berisi 2 orang',await A.evaluate(()=>document.querySelectorAll('#tkmn .trow').length===2));
 await A.waitForFunction(()=>document.getElementById('tcarih').textContent.includes('Sudah diundang'),null,{timeout:10000}).catch(()=>{});
 cek('foto Budi tampil di hasil cari',await A.evaluate(()=>!!document.querySelector('#tcarih img.tav')));
 await A.waitForFunction(()=>document.querySelector('#tkmn img.tav'),null,{timeout:10000}).catch(()=>{});
 cek('Menunggu jawaban: foto Budi, inisial Citra',await A.evaluate(()=>document.querySelectorAll('#tkmn img.tav').length===1&&document.querySelectorAll('#tkmn span.tav').length===1));
 cek('Budi ditandai Sudah diundang',(await A.textContent('#tcarih')).includes('Sudah diundang'));await shot(A,'5_terkirim_hp');

 console.log('5. Penerima: undangan di beranda, Terima dan Tolak');
 await B.waitForFunction(()=>{const b=document.querySelector('[data-ui="gabung"] .tbd');return b&&b.textContent==='1'},null,{timeout:15000}).catch(()=>{});
 cek('Budi melihat tanda 1 di Gabung pekerjaan',await B.evaluate(()=>{const b=document.querySelector('[data-ui="gabung"] .tbd');return b&&b.textContent==='1'}));await shot(B,'6_beranda_budi');
 await B.click('[data-ui="gabung"]');await sleep(600);
 cek('undangan dari Ani tampil',(await B.textContent('#tmasuk')).includes('DAS Uji Undangan')&&(await B.textContent('#tmasuk')).includes('Ani Hidro'));await shot(B,'7_undangan_budi');
 await B.click('[data-tj="terima"]');await B.waitForFunction(()=>{const m=document.getElementById('tjm');return m&&m.textContent},null,{timeout:15000}).catch(()=>{});
 cek('Terima mengirim permintaan bergabung',(await B.textContent('#tjm')).includes('Permintaan terkirim'),await B.textContent('#tjm'));
 await Cc.click('[data-ui="gabung"]');await Cc.waitForSelector('[data-tj="tolak"]',{timeout:15000}).catch(()=>{});await Cc.click('[data-tj="tolak"]');
 await Cc.waitForFunction(()=>!document.querySelector('#tmasuk .trow'),null,{timeout:10000}).catch(()=>{});cek('Tolak menghapus undangan Citra',!await Cc.$('#tmasuk .trow'));
 await A.click('[data-tk="kembali"]');await sleep(800);
 await A.waitForSelector('[data-ta="terima"]',{timeout:15000}).catch(()=>{});cek('Ani melihat permintaan Budi (tetap disetujui satu per satu)',(await A.textContent('#sheet')).includes('Budi Santoso')&&!!await A.$('[data-ta="terima"]'));
 await A.click('[data-ta="terima"]');await sleep(1500);
 await A.waitForFunction(()=>document.querySelector('#sheet .tsec img.tav'),null,{timeout:10000}).catch(()=>{});
 cek('daftar anggota: foto Budi tampil',await A.evaluate(()=>!!document.querySelector('#sheet .tsec img.tav')));
 cek('Budi jadi anggota',await A.evaluate(()=>document.querySelectorAll('#sheet .tsec')[0].querySelectorAll('.trow').length===2));

 console.log('6. Grup dari pekerjaan bersama lain, tampilan laptop');
 await A.evaluate(()=>HidroUI.closeSheet());
 await A.setViewportSize({width:1280,height:860});await sleep(500);
 await keBeranda(A);await baru(A,'DAS Kedua');await ajak(A);await A.click('[data-ta="jadikan"]');await A.waitForSelector('.tkode',{timeout:20000});
 await A.click('[data-ta="kirimke"]');await sleep(800);
 cek('grup "DAS Uji Undangan" berisi Budi tampil',(await A.textContent('#sheet')).includes('DAS Uji Undangan'));
 await A.check('#sheet input[data-grup]');cek('centang grup memilih Budi',await A.evaluate(()=>[...document.querySelectorAll('#tpilc .tchip')].some(c=>c.textContent.includes('Budi'))));
 await shot(A,'8_kirimke_laptop');
 await A.setViewportSize({width:360,height:780});await sleep(500);await shot(A,'9_kirimke_hp_grup');
 await A.evaluate(()=>{document.documentElement.dataset.theme='dark'});await sleep(300);await shot(A,'10_kirimke_hp_gelap');

 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.log('  ✗',e.message);process.exit(1)});
