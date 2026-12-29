// Uji: berkas besar yang hanya tersimpan di perangkat pengimpornya (tidak ikut ke cloud) tidak terhapus oleh perangkat lain.
// - perangkat B tanpa berkas itu mengubah isian: berkas di A dan catatannya di cloud tetap, isian tetap sampai;
// - versi lama aplikasi mengosongkan catatan di cloud: berkas di A tetap dan catatannya dipulihkan;
// - layar pembuka di B, catatan kosong peninggalan versi lama, dan berkas yang benar-benar diganti.
// Batas ukuran diperkecil lewat route supaya berkas uji ±60 KB diperlakukan seperti berkas > 25 MB; kode lain tidak diubah.
// Siapkan: firebase emulators:start --only auth,firestore --project demo-hidro  dan  python3 -m http.server 8790 -d www
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;
const U='http://127.0.0.1:8790/index.html',PW='rahasia123';
const CFG=`window.HIDRO_FIREBASE={apiKey:"demo",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_APPCHECK=null;`;
const ASLI=fs.readFileSync(path.join(__dirname,'..','..','www','js','cloud.js'),'utf8'),CLOUD=ASLI.replace('LOKAL_MAKS=25*1024*1024','LOKAL_MAKS=20*1024');
async function perangkat(br,n){const c=await br.newContext({viewport:{width:1100,height:800}});await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
 await c.route('**/js/cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:CLOUD}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const p=await c.newPage();p.err=[];p.muat=0;p.on('pageerror',e=>p.err.push(n+': '+e.message));p.on('framenavigated',f=>{if(f===p.mainFrame())p.muat++});return p}
async function masuk(p,EM){await p.goto(U);await p.waitForSelector('#gem',{timeout:60000});await p.fill('#gem',EM);await p.fill('#gpw',PW);await p.click('#gsub');
 await p.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked'),null,{timeout:60000})}
const siap=async p=>{await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroProyek&&HidroProyek.current()&&!HidroProyek.memulihkan()&&!document.documentElement.classList.contains('restoring'),null,{timeout:180000});await sleep(800)};
const tunggu=async(fn,ms=20000)=>{const t0=Date.now();let v;while(Date.now()-t0<ms){try{v=await fn();if(v)return v}catch(_){}await sleep(300)}return false};
const dem=(p,id)=>p.evaluate(async id=>{const r=await HidroProyek.fileGet(id+'|dem');return r?{n:r.files.map(f=>f.name+':'+f.blob.size),kurang:(r.kurang||[]).length,asal:r.asal||''}:null},id);
const cn=(p,id)=>p.evaluate(async id=>((await HidroProyek.get(id)).fields||{})['#iCN'],id);
const awan=(p,id)=>p.evaluate(async id=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');const b=`users/${HidroCloud.user().uid}/projects/${id}`;
 const d=await getDoc(doc(HidroCloud.db(),b)),m=await getDoc(doc(HidroCloud.db(),b+'/chunks/dem_meta'));return{sig:d.exists()?(d.data().fileSig||{}).dem:null,cn:d.exists()?JSON.parse(d.data().fields)['#iCN']:null,meta:m.exists()?m.data().meta:null}},id);
const ubah=(p,v)=>p.evaluate(v=>{const e=document.getElementById('iCN');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return HidroProyek.save()},v);
// kotak contoh Way Apu; geser = berkas berbeda
const asc=(n,g)=>{let s=`ncols ${n}\nnrows ${n}\nxllcorner 126.2\nyllcorner -3.75\ncellsize ${0.75/n}\nNODATA_value -9999\n`;for(let r=0;r<n;r++){const a=[];for(let c=0;c<n;c++)a.push((100+g+(n-c)*3+Math.abs(r-n/2)*2).toFixed(1));s+=a.join(' ')+'\n'}return{name:'dem.asc',mimeType:'text/plain',buffer:Buffer.from(s)}};

// Dua rangkaian dengan akun masing-masing berjalan bersamaan (tiap rangkaian = dua perangkat) supaya uji selesai lebih cepat.
async function rangkaian(br,nama,lanjut){const log=['Rangkaian '+nama],EM='berkas'+nama+Date.now()+'@contoh.id',bab=t=>log.push(t);
 const cek=(n,v,info)=>{if(v){ok++;log.push('  ✓ '+n)}else{gagal++;log.push('  ✗ '+n+' '+(info===undefined?'':JSON.stringify(info).slice(0,600)))}};
 try{const A0='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',H={'content-type':'application/json'};
 const su=await (await fetch(A0+'accounts:signUp?key=demo',{method:'POST',headers:H,body:JSON.stringify({email:EM,password:PW,returnSecureToken:true})})).json();
 await fetch(A0+'projects/demo-hidro/accounts:update',{method:'POST',headers:{...H,authorization:'Bearer owner'},body:JSON.stringify({localId:su.localId,emailVerified:true})});
 await require('./beri_izin').beriIzin(EM);
 const A=await perangkat(br,'A'),B=await perangkat(br,'B');

 bab('1. Berkas besar di A, pekerjaan dibuka di B');
 await masuk(A,EM);await Promise.all([A.waitForNavigation(),A.evaluate(()=>{HidroProyek.create({name:'berkas'})})]);await siap(A);
 const id=await A.evaluate(()=>HidroProyek.current().id);
 await A.evaluate(()=>document.querySelectorAll('#nv button')[0].click());const d1=asc(100,0),n1='dem.asc:'+d1.buffer.length;await A.setInputFiles('#dem',d1);
 const w1=await tunggu(async()=>{const w=await awan(A,id);return w.sig&&w.meta&&w});
 cek('berkas tidak diunggah, hanya keterangannya',w1&&w1.meta.length===1&&w1.meta[0].lokal===1&&w1.meta[0].n===0,w1);
 await masuk(B,EM);await tunggu(()=>dem(B,id));const b1=await dem(B,id);
 cek('B mencatat berkas tidak ada di perangkat ini',b1&&!b1.n.length&&b1.kurang===1&&b1.asal===w1.sig,b1);
 await Promise.all([B.waitForNavigation(),B.evaluate(id=>{HidroProyek.open(id)},id)]);await siap(B);
 const layar=await B.evaluate(()=>window.HidroBoot&&HidroBoot.projects.bad);cek('layar pembuka B tidak menyebut pekerjaan bermasalah',layar&&!layar.length,layar);
 await lanjut({A,B,id,d1,n1,w1,cek,bab});
 const err=A.err.concat(B.err);cek('tanpa galat halaman',!err.length,err)}
 catch(e){gagal++;log.push('  ✗ berhenti: '+(e.stack||e))}
 console.log(log.join('\n'))}

async function ubahDanVersiLama({A,B,id,n1,w1,cek,bab}){
 bab('2. B mengubah isian');
 const muatA=A.muat;await ubah(B,'80');cek('isian B sampai di cloud',await tunggu(async()=>(await awan(B,id)).cn==='80'));
 cek('isian B sampai di A',await tunggu(async()=>await cn(A,id)==='80'));await sleep(3000);
 let a=await dem(A,id);const w=await awan(A,id);
 cek('berkas di A tetap ada',a&&a.n[0]===n1,a);cek('keterangan di cloud tetap',w.sig===w1.sig&&w.meta.length===1,w);cek('A tidak dimuat ulang',A.muat===muatA,A.muat-muatA);

 bab('3. Versi lama aplikasi mengosongkan keterangan di cloud');
 // ditulis dari B dengan pekerjaan tertutup, persis seperti kiriman versi lama
 await B.evaluate(()=>localStorage.removeItem('hidro-proyek-aktif'));await B.reload();await B.waitForFunction(()=>window.HidroCloud&&HidroCloud.user());await sleep(1500);
 const rusak=()=>B.evaluate(async id=>{const {doc,getDoc,setDoc}=await import('./lib/firebase/firebase-firestore.js');const db=HidroCloud.db(),b=`users/${HidroCloud.user().uid}/projects/${id}`,d=(await getDoc(doc(db,b))).data(),f=JSON.parse(d.fields);
  f['#iCN']='82';await setDoc(doc(db,b+'/chunks/dem_meta'),{k:'dem',meta:[],parts:0});await setDoc(doc(db,b),{...d,fields:JSON.stringify(f),fileSig:{...d.fileSig,dem:''},updated:new Date().toISOString()})},id);
 await rusak();cek('isian versi lama sampai di A',await tunggu(async()=>await cn(A,id)==='82'));await sleep(3500);
 a=await dem(A,id);cek('berkas di A tetap ada',a&&a.n[0]===n1,a);
 cek('tidak saling kirim terus-menerus saat diam',(await awan(A,id)).sig==='',await awan(A,id));
 await ubah(A,'83');cek('keterangan dipulihkan saat A mengirim lagi',await tunggu(async()=>{const w=await awan(A,id);return w.sig===w1.sig&&w.meta.length===1&&w.cn==='83'}),await awan(A,id));
 // A sedang tertutup saat catatan dikosongkan, lalu menyinkronkan semua pekerjaan
 await A.evaluate(()=>localStorage.removeItem('hidro-proyek-aktif'));await A.reload();await A.waitForFunction(()=>window.HidroCloud&&HidroCloud.user());await sleep(2500);
 await rusak();await A.evaluate(()=>HidroCloud.syncAll());await tunggu(async()=>await cn(A,id)==='82');
 a=await dem(A,id);cek('sinkron penuh: isian terbaru masuk, berkas di A tetap ada',await cn(A,id)==='82'&&a&&a.n[0]===n1,a);}

async function catatanKosongDanGanti({A,B,id,n1,w1,cek,bab}){
 bab('2. Catatan kosong peninggalan versi lama di B');
 await B.evaluate(id=>HidroProyek.filePut({k:id+'|dem',files:[]}),id);await ubah(B,'85');
 cek('isian sampai, keterangan di cloud tetap',await tunggu(async()=>{const w=await awan(B,id);return w.cn==='85'&&w.sig===w1.sig&&w.meta.length===1}),await awan(B,id));
 cek('isian sampai di A',await tunggu(async()=>await cn(A,id)==='85'));await siap(A);
 let a=await dem(A,id);cek('berkas di A tetap ada',a&&a.n[0]===n1,a);

 bab('3. Berkas yang benar-benar diganti');
 await A.evaluate(()=>document.querySelectorAll('#nv button')[0].click());const d2=asc(110,40),n2='dem.asc:'+d2.buffer.length;await A.setInputFiles('#dem',d2);
 const w5=await tunggu(async()=>{const w=await awan(A,id);return w.sig&&w.sig.startsWith(n2)&&w});cek('keterangan baru di cloud',w5&&w5.meta[0].size===d2.buffer.length,w5);
 cek('B mencatat berkas yang baru',await tunggu(async()=>{const x=await dem(B,id);return x&&!x.n.length&&x.asal===w5.sig}),await dem(B,id).catch(e=>e.message));
 await siap(B);await B.evaluate(()=>document.querySelectorAll('#nv button')[0].click());await B.setInputFiles('#dem',{...d2});
 await tunggu(async()=>{const x=await awan(B,id);return x.sig!==w5.sig});await siap(A);await sleep(3000);await siap(A);
 a=await dem(A,id);const b5=await dem(B,id);cek('berkas yang sama diimpor di B: ada di kedua perangkat',a&&a.n[0]===n2&&b5.n[0]===n2&&!b5.kurang,{a,b5});
 const w6=await awan(A,id);await sleep(4000);cek('tanda di cloud tidak berubah-ubah saat diam',(await awan(A,id)).sig===w6.sig);}

(async()=>{if(CLOUD===ASLI)throw new Error('batas LOKAL_MAKS tidak ditemukan di cloud.js');const br=await chromium.launch();
 await Promise.all([rangkaian(br,'satu',ubahDanVersiLama),rangkaian(br,'dua',catatanKosongDanGanti)]);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
