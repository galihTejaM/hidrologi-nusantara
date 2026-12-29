// Uji: DEM hanya disimpan di perangkat (cloud.js, dem-cloud.js, dem-perangkat.js).
// - DEM lama yang terunggah versi sebelumnya dihapus dari cloud hanya bila isinya sama dengan berkas di perangkat;
// - DEM baru tidak diunggah; pekerjaan di perangkat lain tetap terbuka dengan angka tersimpan yang sama, dan DEM bisa dimasukkan di sana;
// - keluar akun tidak menghapus DEM; pekerjaan bersama: hanya pemilik yang memindahkan.
// Versi lama ditiru dengan mengosongkan daftar kunci DEM lewat route. Butuh emulator dan server 8790, seperti uji_berkas_perangkat.js.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;
const U='http://127.0.0.1:8790/index.html',PW='rahasia123',GBR=process.env.GAMBAR;
const CFG=`window.HIDRO_FIREBASE={apiKey:"demo",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_APPCHECK=null;`;
const ASLI=fs.readFileSync(path.join(__dirname,'..','..','www','js','dem-cloud.js'),'utf8'),LAMA=ASLI.replace("new Set(['dem','gndem','hldem'])",'new Set([])');
async function perangkat(br,n,vp){const c=await br.newContext({viewport:vp||{width:1100,height:800}});await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
 await c.route('**/js/dem-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:p.lama?LAMA:ASLI}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const p=await c.newPage();p.lama=false;p.err=[];p.on('pageerror',e=>p.err.push(n+': '+e.message));return p}
async function masuk(p,EM){await p.goto(U);await p.waitForSelector('#gem',{timeout:60000});await p.fill('#gem',EM);await p.fill('#gpw',PW);await p.click('#gsub');
 await p.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked'),null,{timeout:60000})}
const siap=async p=>{await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroProyek&&HidroProyek.current()&&!HidroProyek.memulihkan()&&!document.documentElement.classList.contains('restoring'),null,{timeout:180000});await sleep(1200)};
const tunggu=async(fn,ms=40000)=>{const t0=Date.now();let v;while(Date.now()-t0<ms){try{v=await fn();if(v)return v}catch(_){}await sleep(300)}return false};
const buka=async(p,id)=>{await Promise.all([p.waitForNavigation(),p.evaluate(id=>{HidroProyek.open(id)},id)]);await siap(p)};
const tab=(p,i)=>p.evaluate(i=>document.querySelector(`#nv button[data-i="${i}"]`).click(),i);
const dem=(p,id,k='dem')=>p.evaluate(async([id,k])=>{const r=await HidroProyek.fileGet(id+'|'+k);if(!r)return null;const h=[];for(const f of r.files)h.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.blob.arrayBuffer()))].map(x=>x.toString(16)).join(''));return{n:r.files.length,h,kurang:(r.kurang||[]).length}},[id,k]);
const awan=(p,id,tim)=>p.evaluate(async([id,tim])=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js'),D=HidroCloud.db(),b=tim?`tim/${id}/data/isi`:`users/${HidroCloud.user().uid}/projects/${id}`,c=tim?`tim/${id}/berkas`:b+'/chunks';
 const ada=async x=>{const s=await getDoc(doc(D,x));return s.exists()?s.data():null},d=await ada(b),m=await ada(c+'/dem_meta');let n=0;while(n<20&&await ada(c+'/dem_'+n))n++;return d?{sig:(d.fileSig||{}).dem,lokal:(d.lokal||{}).dem,meta:m&&m.meta,n}:null},[id,tim]);
const angka=p=>p.evaluate(()=>JSON.stringify([LAST.qS&&Math.max(...LAST.qS),LAST.mS,LAST.mN,LAST.A,LAST.L,LAST.Lc,LAST.S,qAll(LAST).map(q=>[q.T,q.S,q.N]),SB.rows.map(r=>[r.nm,r.A,r.L,r.Lc,r.S,r.CN])]));
const asc=(n,g)=>{let s=`ncols ${n}\nnrows ${n}\nxllcorner 126.2\nyllcorner -3.75\ncellsize ${0.75/n}\nNODATA_value -9999\n`;for(let r=0;r<n;r++){const a=[];for(let c=0;c<n;c++)a.push((100+g+(n-c)*3+Math.abs(r-n/2)*2).toFixed(1));s+=a.join(' ')+'\n'}return{name:'dem.asc',mimeType:'text/plain',buffer:Buffer.from(s)}};
async function akun(nama){const EM=nama+Date.now()+'@contoh.id',A0='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',H={'content-type':'application/json'};
 const su=await (await fetch(A0+'accounts:signUp?key=demo',{method:'POST',headers:H,body:JSON.stringify({email:EM,password:PW,returnSecureToken:true})})).json();
 await fetch(A0+'projects/demo-hidro/accounts:update',{method:'POST',headers:{...H,authorization:'Bearer owner'},body:JSON.stringify({localId:su.localId,emailVerified:true})});await require('./beri_izin').beriIzin(EM);return EM}
async function pekerjaan(p,EM,d,lama){p.lama=lama;await masuk(p,EM);await Promise.all([p.waitForNavigation(),p.evaluate(()=>{HidroProyek.create({name:'dem'})})]);await siap(p);const id=await p.evaluate(()=>HidroProyek.current().id);
 await tab(p,0);await p.setInputFiles('#dem',d);await p.waitForFunction(()=>PG.dem,null,{timeout:60000});return id}
// A menjadikan pekerjaannya pekerjaan bersama, B bergabung dengan kodenya dan disetujui
async function bersamakan(A,B,EB,id){await A.click('[data-ui="menu"]');await A.click('[data-tbm="ajak"]');await A.click('[data-ta="jadikan"]');await A.waitForSelector('.tkode',{timeout:30000});const kode=(await A.textContent('.tkode')).trim();
 await A.waitForFunction(()=>{const e=document.getElementById('tkirim');return !e||e.hidden},null,{timeout:60000});await A.evaluate(()=>HidroUI.closeSheet());
 await masuk(B,EB);await B.click('[data-ui="gabung"]');await B.fill('#tkd',kode.replace('-',''));await B.click('[data-tg="kirim"]');await A.waitForFunction(()=>document.querySelector('#timbar .tbd'),null,{timeout:20000});
 await A.click('[data-tb="anggota"]');await A.click('[data-ta="terima"]');await sleep(1500);await A.evaluate(()=>HidroUI.closeSheet());await B.evaluate(()=>HidroUI.closeSheet());await tunggu(()=>B.evaluate(id=>HidroProyek.get(id),id));return kode}
async function rangkaian(nama,isi){const log=['Rangkaian '+nama],bab=t=>log.push(t),L=[],cek=(n,v,info)=>{if(v){ok++;log.push('  ✓ '+n)}else{gagal++;log.push('  ✗ '+n+' '+(info===undefined?'':JSON.stringify(info).slice(0,900)))}};
 try{await isi({cek,bab,L,EM:await akun('dem'+nama)});const err=L.flatMap(p=>p.err);cek('tanpa galat halaman',!err.length,err)}catch(e){gagal++;log.push('  ✗ berhenti: '+(e.stack||e))}
 console.log(log.join('\n'))}

(async()=>{if(LAMA===ASLI)throw new Error('daftar kunci DEM tidak ditemukan');const br=await chromium.launch(),d1=asc(400,0);
 await Promise.all([rangkaian('pindah',async({cek,bab,L,EM})=>{const A=await perangkat(br,'A'),B=await perangkat(br,'B',{width:360,height:780});L.push(A,B);
  bab('1. DEM terunggah oleh versi lama, lalu dipindahkan');
  const id=await pekerjaan(A,EM,d1,true),w0=await tunggu(async()=>{const w=await awan(A,id);return w&&w.n>1&&w.sig&&w});cek('versi lama mengunggah DEM beberapa potongan',w0&&!w0.lokal,w0);
  await tunggu(()=>A.evaluate(()=>document.getElementById('pjst').textContent.includes('Tersinkron')));await sleep(3000);
  const h0=(await dem(A,id)).h[0],a0=await angka(A);A.lama=false;await buka(A,id);
  const w1=await tunggu(async()=>{const w=await awan(A,id);return w.lokal&&w});
  cek('potongan DEM di cloud terhapus, keterangannya tinggal',w1&&w1.n===0&&w1.meta.length===1&&w1.meta[0].lokal===1&&w1.meta[0].size===d1.buffer.length,w1||await awan(A,id));
  cek('tanda berkas tidak berubah',w1.sig===w0.sig,[w0.sig,w1.sig]);
  let a=await dem(A,id);cek('DEM di perangkat utuh',a&&a.h[0]===h0,a);cek('angka tidak berubah',await angka(A)===a0);
  bab('2. Perangkat lain (HP) tanpa DEM');
  await masuk(B,EM);await tunggu(()=>dem(B,id));await buka(B,id);cek('angka sama tanpa DEM',await angka(B)===a0,[a0,await angka(B)]);
  await tab(B,0);await sleep(500);const h=B.locator('[data-hub=dem]');cek('kartu 1.1 menyebut DEM ada di perangkat lain, langsung terlihat',await h.isVisible()&&/DEM ada di perangkat lain/.test(await h.innerText()),await h.innerText());
  cek('halaman tidak melebar di 360 px',await B.evaluate(()=>document.documentElement.scrollWidth<=360));
  if(GBR){await h.scrollIntoViewIfNeeded();await B.screenshot({path:GBR+'/1.1.png'})}
  const lab=await B.evaluate(()=>{const e=document.getElementById('sbbox');return e?e.textContent:''});cek('kartu sub-DAS: sumber "tersimpan" dan catatan',/tersimpan/.test(lab)&&/Angka sub-DAS yang tersimpan tetap digunakan/.test(lab),lab.slice(0,300));
  const gi=await B.evaluate(()=>(document.getElementById('giuhbox')||{}).textContent||'');cek('kartu 3.6 menyebut saran tanpa DEM',/dihitung tanpa DEM/.test(gi),gi.slice(0,300));
  await B.evaluate(()=>document.getElementById('sbreset').click());await B.waitForSelector('#apdlg[open]');cek('Kembalikan nilai awal meminta persetujuan',/Tanpa DEM/.test(await B.locator('#apdlg').innerText()));
  await B.click('#apdlg [data-apd=batal]');await sleep(600);cek('batal: angka tetap',await angka(B)===a0);
  await B.setInputFiles('#dem',asc(120,40));await B.waitForSelector('#apdlg[open]');cek('berkas DEM lain ditanyakan dulu',/bukan DEM yang digunakan/.test(await B.locator('#apdlg').innerText()));await B.click('#apdlg [data-apd=batal]');await sleep(500);
  a=await dem(B,id);cek('batal: catatan DEM tetap',a.kurang===1&&!a.n&&await angka(B)===a0,a);
  await Promise.all([B.waitForNavigation({timeout:60000}),B.setInputFiles('#dem',d1)]);await siap(B);a=await dem(B,id);
  cek('DEM yang sama terpasang di HP',a.h[0]===h0&&await B.evaluate(()=>!!PG.dem&&!HidroDemPerangkat.kurang('dem')),a);cek('angka tetap sama sesudah DEM dipasang',await angka(B)===a0,[a0,await angka(B)]);
  await sleep(6000);const w2=await awan(A,id);cek('tetap tidak ada DEM di cloud',w2.n===0&&w2.lokal===1&&w2.sig===w0.sig,w2);
  bab('3. Keluar akun lalu masuk lagi');
  await A.evaluate(()=>{HidroCloud.keluar()});await A.waitForSelector('#gem',{timeout:60000});await sleep(1500);cek('daftar pekerjaan di perangkat kosong',!(await A.evaluate(async()=>(await HidroProyek.list()).length)));
  await masuk(A,EM);await tunggu(async()=>(await A.evaluate(id=>HidroProyek.get(id),id)));a=await dem(A,id);cek('DEM masih ada di perangkat',a&&a.h[0]===h0&&!a.kurang,a);
  await A.evaluate(id=>HidroProyek.del(id).then(()=>HidroCloud.remove(id)),id);cek('pekerjaan dihapus permanen: DEM ikut terhapus',!(await dem(A,id)))}),
 rangkaian('beda',async({cek,bab,L,EM})=>{const A=await perangkat(br,'A');L.push(A);
  bab('4. Isi DEM di perangkat tidak sama dengan salinan di cloud');
  const id=await pekerjaan(A,EM,d1,true),w0=await tunggu(async()=>{const w=await awan(A,id);return w&&w.n>1&&w.sig&&w});await sleep(3500);
  await A.evaluate(async id=>{const r=await HidroProyek.fileGet(id+'|dem'),u=new Uint8Array(await r.files[0].blob.arrayBuffer());u[u.length-3]^=1;r.files[0].blob=new Blob([u]);await HidroProyek.filePut(r)},id);
  A.lama=false;await buka(A,id);const t=await tunggu(()=>A.evaluate(()=>(localStorage.getItem('hidro-dem-beda')||'').includes('dem')));await sleep(2000);let w=await awan(A,id);
  cek('salinan di cloud tidak dihapus',t&&w.n===w0.n&&!w.lokal&&!w.meta[0].lokal,w);
  bab('5. DEM baru diimpor di versi ini');
  const d2=asc(150,20);await tab(A,0);await A.setInputFiles('#dem',d2);w=await tunggu(async()=>{const x=await awan(A,id);return x.sig&&x.sig.startsWith('dem.asc:'+d2.buffer.length)&&x.lokal&&x});
  cek('tidak diunggah, dan DEM lama yang digantikan dibersihkan',w&&w.n===0&&w.meta[0].lokal===1,w||await awan(A,id));
  await A.setInputFiles('#gndem',{name:'g.tif',mimeType:'image/tiff',buffer:Buffer.alloc(3000,7)});
  cek('DEM kartu 10.4 juga tidak diunggah',await tunggu(()=>A.evaluate(async id=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js'),b=`users/${HidroCloud.user().uid}/projects/${id}`,D=HidroCloud.db(),m=await getDoc(doc(D,b+'/chunks/gndem_meta'));return m.exists()&&m.data().meta[0].lokal===1&&!(await getDoc(doc(D,b+'/chunks/gndem_0'))).exists()&&(await getDoc(doc(D,b))).data().lokal.gndem===1},id)));
  const k=await A.evaluate(()=>HidroCloud.belumMasuk());cek('pita pemeliharaan menghitung DEM sebagai berkas di perangkat',k&&k.besar===2,k);
  bab('6. DEM kartu 10.4 dan 10.5 ada di perangkat lain');
  await A.evaluate(async id=>{const p=await HidroProyek.get(id);for(const k of ['gndem','hldem']){await HidroProyek.filePut({k:id+'|'+k,files:[],kurang:[{name:'g.tif',size:3000,last:5,n:0,lokal:1}],asal:'g.tif:3000:5'});if(!p.order.includes(k)){p.order.push(k);p.files[k]=['g.tif']}}await HidroProyek.put(p)},id);await buka(A,id);
  for(const [k,kartu,tbl] of [['gndem','gnbox','[data-gn=hitung]'],['hldem','hlbox','[data-hl=hitung]']]){
   const ket=await A.evaluate(k=>{const e=document.querySelector('#'+k).closest('.fld').querySelector('.demkt');return e&&!e.hidden&&e.closest('details').open?e.textContent:''},k);cek(kartu+': pesan DEM ada di perangkat lain terbuka',/DEM ada di perangkat lain.*g\.tif/.test(ket),ket);
   await A.evaluate(([b,t])=>document.querySelector('#'+b+' '+t).click(),[kartu,tbl]);await A.waitForSelector('#apdlg[open]',{timeout:8000});cek(kartu+': menghitung tanpa DEM ditanyakan dulu',/elevasi dari internet/.test(await A.locator('#apdlg').innerText()));
   await A.click('#apdlg [data-apd=batal]');await sleep(600);cek(kartu+': batal, tetap menunggu DEM',await A.evaluate(k=>!!HidroDemPerangkat.harap(k),k))}}),
 rangkaian('bersama',async({cek,bab,L,EM})=>{const A=await perangkat(br,'A'),B=await perangkat(br,'B');L.push(A,B);const EB=await akun('anggota');
  bab('7. Pekerjaan bersama: hanya pemilik yang memindahkan DEM');
  const id=await pekerjaan(A,EM,d1,true);await tunggu(async()=>{const w=await awan(A,id);return w&&w.n>1&&w.sig});await sleep(3000);
  const kode=await bersamakan(A,B,EB,id);const w0=await tunggu(async()=>{const w=await awan(A,id,true);return w&&w.n>1&&w.sig&&w});cek('DEM ada di berkas tim (versi lama)',w0&&!w0.lokal,[kode,w0]);
  await tunggu(async()=>{const x=await dem(B,id);return x&&x.n});const h0=(await dem(A,id)).h[0];cek('anggota mengunduh DEM lama',(await dem(B,id)||{h:[]}).h[0]===h0);
  await buka(B,id);await sleep(8000);let w=await awan(A,id,true);cek('dibuka anggota: DEM di cloud tetap',w.n===w0.n&&!w.lokal,w);
  await B.evaluate(()=>localStorage.removeItem('hidro-proyek-aktif'));await B.reload();await sleep(1500);
  A.lama=false;await buka(A,id);w=await tunggu(async()=>{const x=await awan(A,id,true);return x.lokal&&x});cek('dibuka pemilik: DEM dipindahkan',w&&w.n===0&&w.meta[0].lokal===1,w||await awan(A,id,true));
  cek('DEM tetap ada di pemilik dan anggota',(await dem(A,id)).h[0]===h0&&(await dem(B,id)).h[0]===h0)})]);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
