// Uji pembersihan sisa potongan berkas di cloud (sisa-cloud.js): berkas mengecil, kunci dikeluarkan, sisa dari versi lama,
// berkas yang hanya tidak ada di perangkat ini, kiriman perangkat lain yang sedang berjalan, dan izin hapus di pekerjaan bersama.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + python3 -m http.server 8790 -d www
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},AU='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const sv=v=>({stringValue:v}),iv=v=>({integerValue:String(v)}),tv=t=>({timestampValue:new Date(t).toISOString()});
const tulis=(p,f)=>fetch(`${FS}/${p}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:f})});
const nama=async p=>{const j=await (await fetch(`${FS}/${p}?pageSize=300&mask.fieldPaths=k`,{headers:OWN})).json();return (j.documents||[]).map(d=>d.name.split('/').pop()).sort()};
const sampai=async(f,ms=20000)=>{const t=Date.now();let v;do{v=await f();if(v)return v;await sleep(300)}while(Date.now()-t<ms);return v};
const sama=(a,b)=>a.slice().sort().join()===b.slice().sort().join();
const potong=(k,a,b)=>Array.from({length:b-a},(_,i)=>k+'_'+(a+i));
(async()=>{
 const pr=await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:fs.readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});if(!pr.ok)throw new Error(await pr.text());
 const cap=Date.now(),akun=async n=>{const email=n+cap+'@uji.id',r=await (await fetch(AU+'accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'rahasia123',returnSecureToken:true})})).json();
  await fetch(AU+'projects/demo-hidro/accounts:update',{method:'POST',headers:OWN,body:JSON.stringify({localId:r.localId,emailVerified:true})});
  await tulis('users/'+r.localId,{nama:sv(n),email:sv(email),wa:sv('+6281234567890'),jurusan:sv('Teknik Sipil'),univ:sv('Unpatti'),angkatan:sv('2021'),dibuat:tv(cap)});await tulisIzin(r.localId,90,Date.now());return {uid:r.localId,email}};
 const b=await akun('budi'),c=await akun('citra');
 const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
 const br=await chromium.launch();
 const buka=async a=>{const x=await br.newContext({viewport:{width:1100,height:800}});await x.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await x.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-bio-tolak','1')});
  const pg=await x.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.fill('#gem',a.email);await pg.fill('#gpw','rahasia123');await pg.click('#gsub');await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked')&&HidroCloud.keadaanSinkron().tahap==='selesai',null,{timeout:40000});return pg};
 const B=await buka(b),akar='users/'+b.uid+'/projects/';
 // berkas: {kunci: [ukuran byte, huruf]}; order dan files mengikuti kuncinya
 const simpan=(pg,id,berkas,kirim=true)=>pg.evaluate(async([id,berkas,kirim])=>{const P=HidroProyek,order=Object.keys(berkas),files={},l=await P.get(id);
  for(const k of order){files[k]=[k+'.csv'];if(berkas[k])await P.filePut({k:id+'|'+k,files:[{name:k+'.csv',type:'text/csv',last:1733600000000,blob:new Blob([berkas[k][1].repeat(berkas[k][0])])}]})}
  const t=new Date().toISOString();await P.put(Object.assign({created:t,fields:{'#iCN':'70'},dasar:undefined},l,{id,owner:HidroCloud.user().uid,name:'DAS '+id,desc:'',meta:{},updated:t,tab:0,order,files}));if(kirim){HidroCloud.antre(id);await HidroCloud.flush()}},[id,berkas,kirim]);
 const X=525000; // 525.000 byte = tepat 1 potongan base64

 console.log('1. Berkas diganti dengan yang lebih kecil');
 const p1='sisa1x'+cap,c1=akar+p1+'/chunks';await simpan(B,p1,{fg:[X*2,'a'],lcf:[X*5,'b']});
 cek('awal: 2 + 5 potongan',sama(await nama(c1),[...potong('fg',0,2),...potong('lcf',0,5),'fg_meta','lcf_meta']),await nama(c1));
 await simpan(B,p1,{fg:[X*2,'a'],lcf:[X*2-9,'c']});let mau=[...potong('fg',0,2),...potong('lcf',0,2),'fg_meta','lcf_meta'];
 cek('5 → 2 potongan: tiga sisa terhapus, yang lain utuh',await sampai(async()=>sama(await nama(c1),mau)),await nama(c1));
 await simpan(B,p1,{fg:[X*2,'a'],lcf:[X*4,'d']});await sleep(1500);cek('2 → 4 potongan: tidak ada yang hilang',sama(await nama(c1),[...potong('fg',0,2),...potong('lcf',0,4),'fg_meta','lcf_meta']),await nama(c1));
 const isi=pg=>pg.evaluate(async id=>{const o={};for(const k of ['fg','lcf']){const r=await HidroProyek.fileGet(id+'|'+k),t=r&&r.files[0]?await r.files[0].blob.text():'';o[k]=[t.length,[...new Set(t)].join('')]}return o},p1);
 const B2=await buka(b),i2=await isi(B2);cek('perangkat lain mengunduh isi yang benar',i2.fg.join()===X*2+',a'&&i2.lcf.join()===X*4+',d',i2);

 console.log('2. Berkas dikeluarkan, dan berkas yang hanya tidak ada di sini');
 await B2.evaluate(async id=>{const P=HidroProyek,r=await P.fileGet(id+'|lcf');await P.filePut({k:id+'|lcf',files:[],kurang:[{name:'lcf.csv',type:'text/csv',last:1,n:0}],asal:'lcf.csv:'+r.files[0].blob.size+':1733600000000'})},p1);
 await simpan(B2,p1,{fg:[X-9,'e'],lcf:null});mau=['fg_0',...potong('lcf',0,4),'fg_meta','lcf_meta'];
 cek('berkas tidak ada di perangkat ini: potongannya di cloud tetap',await sampai(async()=>sama(await nama(c1),mau)),await nama(c1));
 await simpan(B2,p1,{fg:[X-9,'e']});cek('kunci dikeluarkan dari pekerjaan: potongannya terhapus, keterangan tetap',await sampai(async()=>sama(await nama(c1),['fg_0','fg_meta','lcf_meta'])),await nama(c1));
 await B2.context().close();

 console.log('3. Pengaman');
 const hapus=(pg,...a)=>pg.evaluate(async a=>{const {doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');const at=(await getDoc(doc(HidroCloud.db(),a[0]))).data().at;return HidroCloud.hapusPotongan(...a,at)},a),sig=(X-9)+':1733600000000';
 for(const i of [1,2])await tulis(`${c1}/fg_${i}`,{k:sv('fg'),i:iv(i),d:sv('AAAA'),...(i===2?{at:tv(Date.now()+60000)}:{})});
 cek('potongan baru dari perangkat lain yang sedang mengirim: tidak ada yang dihapus',await hapus(B,akar+p1,c1,'fg',1,'fg.csv:'+sig)===0&&(await nama(c1)).includes('fg_1')&&(await nama(c1)).includes('fg_2'));
 await fetch(`${FS}/${c1}/fg_2`,{method:'DELETE',headers:OWN});cek('tanda berkas berbeda: tidak ada yang dihapus',await hapus(B,akar+p1,c1,'fg',1,'fg.csv:1:1')===0&&(await nama(c1)).includes('fg_1'));
 cek('tanda sama: sisa terhapus',await hapus(B,akar+p1,c1,'fg',1,'fg.csv:'+sig)===1&&!(await nama(c1)).includes('fg_1'));

 console.log('4. Sisa dari versi lama');
 for(let i=1;i<4;i++)await tulis(`${c1}/fg_${i}`,{k:sv('fg'),i:iv(i),d:sv('AAAA')});
 const p2='sisa2x'+cap,c2=akar+p2+'/chunks';await tulis(akar+p2,{name:sv('Kosong'),updated:sv(new Date().toISOString()),created:sv('2026'),order:{arrayValue:{values:[sv('dem')]}},files:{mapValue:{fields:{dem:{arrayValue:{values:[sv('dem.tif')]}}}}},fields:sv('{}'),fileSig:{mapValue:{fields:{dem:sv('')}}},at:tv(Date.now())});
 await tulis(c2+'/dem_meta',{k:sv('dem'),meta:{arrayValue:{values:[]}},parts:iv(0)});await tulis(c2+'/dem_0',{k:sv('dem'),i:iv(0),d:sv('AAAA')});
 const B3=await buka(b);cek('sisa lama terhapus saat masuk',await sampai(async()=>sama(await nama(c1),['fg_0','fg_meta','lcf_meta'])),await nama(c1));
 cek('tanda kosong peninggalan versi lama: potongannya tidak disentuh',sama(await nama(c2),['dem_0','dem_meta']),await nama(c2));
 const tanda=await sampai(()=>B3.evaluate(n=>{const a=JSON.parse(localStorage.getItem('hidro-sisa-bersih')||'[]');return a.length>=n&&a},2));cek('dicatat selesai, tidak diperiksa lagi di perangkat ini',tanda&&tanda.includes(akar+p1)&&tanda.includes(akar+p2),tanda);

 console.log('5. Pekerjaan bersama');
 const tim='sisatim'+cap,ct=`tim/${tim}/berkas`,dok=`tim/${tim}/data/isi`,kunci=u=>({kunci:{mapValue:{fields:{uid:sv(u),nama:sv('x'),at:tv(Date.now())}}}});
 const setTim=u=>tulis('tim/'+tim,{pemilik:sv(b.uid),anggota:{arrayValue:{values:[sv(b.uid),sv(c.uid)]}},nama:{mapValue:{fields:{}}},minta:{mapValue:{fields:{}}},judul:sv('Tim'),...kunci(u)});
 await setTim(b.uid);const C=await buka(c);await B3.evaluate(()=>HidroCloud.syncAll&&HidroBersama.sync());
 const kirim=async(pg,n,h)=>{await simpan(pg,tim,{fg:[X*n,h]},false);return pg.evaluate(async([id,dok,ct])=>{try{await HidroCloud.pushKe(await HidroProyek.get(id),dok,ct,{});return 'terkirim'}catch(e){return e.code||e.message}},[tim,dok,ct])};
 cek('pemilik mengirim 4 potongan',await kirim(B3,4,'a')==='terkirim'&&(await nama(ct)).length===5,await nama(ct));
 await setTim(c.uid);const h1=await kirim(C,2,'b');await sleep(1500);cek('anggota mengirim 2 potongan: kiriman berhasil, sisa menunggu pemilik',h1==='terkirim'&&(await nama(ct)).length===5,[h1,await nama(ct)]);
 const tolak=await C.evaluate(async a=>{try{return await HidroCloud.hapusPotongan(...a)}catch(e){return e.code}},[dok,ct,'fg',2,'fg.csv:'+X*2+':1733600000000',null]);cek('server menolak anggota yang mencoba menghapus',tolak==='permission-denied'||tolak===0,tolak);
 await setTim(b.uid);const h2=await kirim(B3,1,'c');cek('pemilik mengirim 1 potongan: semua sisa terhapus',h2==='terkirim'&&await sampai(async()=>sama(await nama(ct),['fg_0','fg_meta'])),[h2,await nama(ct)]);

 console.log('6. Perkiraan pemakaian');
 cek('berkas yang ditandai hanya di perangkat tidak dihitung',await B.evaluate(()=>{const f={fg:'a:1000:1',dem:'d:9000000:1'};return HidroPakai.ukuran({fields:'{}',fileSig:f,lokal:{dem:1}})===HidroPakai.ukuran({fields:'{}',fileSig:{fg:f.fg}})}));
 const err=[B,B3,C].flatMap(p=>p.err);cek('tanpa galat halaman',!err.length,err);
 await br.close();console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
