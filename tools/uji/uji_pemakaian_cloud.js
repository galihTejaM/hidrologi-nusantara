// Uji perkiraan pemakaian penyimpanan cloud (pemakaian-cloud.js): ukuran per pekerjaan lawan rumus ukuran Firestore yang dihitung
// terpisah dari dokumen yang benar-benar tersimpan, catatan users/{uid}.cloud (unggah, hapus, pekerjaan bersama), dan bar di Panel admin.
// Jalankan: emulator demo-hidro (auth 9099, firestore 8080) + npx http-server www -p 8790 -s
const {chromium}=require('playwright'),fs=require('fs');const {tulisIzin}=require('./beri_izin');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents',PT=require('./folder').TMP+'/pt/';
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},AU='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',GB=1073741824;
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const baca=async p=>{const r=await fetch(`${FS}/${p}`,{headers:OWN});return r.status===200?r.json():null};
// ukuran dokumen Firestore dari bentuk REST: nama + isi + 32, ditambah indeks satu isian naik dan turun (firebase.google.com/docs/firestore/storage-size)
const by=s=>Buffer.byteLength(s);
const sz=v=>'stringValue' in v?by(v.stringValue)+1:'nullValue' in v?1:'booleanValue' in v?1:'arrayValue' in v?(v.arrayValue.values||[]).reduce((a,x)=>a+sz(x),0):'mapValue' in v?isi(v.mapValue.fields):8;
const isi=f=>Object.entries(f||{}).reduce((a,[k,v])=>a+by(k)+1+sz(v),0);
const idx=(nm,f,awal='')=>Object.entries(f||{}).reduce((t,[k,v])=>{const p=nm+by(awal+k)+1;if('mapValue' in v)return t+idx(nm,v.mapValue.fields,awal+k+'.');
 if('arrayValue' in v)return t+2*(p+32)+(v.arrayValue.values||[]).reduce((a,x)=>a+p+32+Math.min(sz(x),1500),0);return t+2*(p+32+Math.min(sz(v),1500))},0);
const ukurDok=d=>{const nm=16+d.name.split('/documents/')[1].split('/').reduce((a,s)=>a+by(s)+1,0);return nm+isi(d.fields)+32+idx(nm,d.fields)};
const daftar=async p=>{let out=[],t='';do{const j=await (await fetch(`${FS}/${p}?pageSize=300${t?'&pageToken='+t:''}`,{headers:OWN})).json();out=out.concat(j.documents||[]);t=j.nextPageToken}while(t);return out};
const nyata=async(dok,anak)=>[await baca(dok),...await daftar(anak)].filter(Boolean).reduce((a,d)=>a+ukurDok(d),0);
const kontras=(pg,s)=>pg.evaluate(s=>{const L=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
 return Math.min(...[...document.querySelectorAll(s)].filter(e=>e.offsetHeight).map(e=>{let p=e;while(p.parentElement&&/^rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(p).backgroundColor))p=p.parentElement;const a=L(getComputedStyle(e).color),b=L(getComputedStyle(p).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}))},s);
(async()=>{fs.mkdirSync(PT,{recursive:true});
 const pr=await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:fs.readFileSync(__dirname+'/../../firestore.rules','utf8')}]}})});if(!pr.ok)throw new Error(await pr.text());
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const akun=async email=>{const r=await (await fetch(AU+'accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'rahasia123',returnSecureToken:true})})).json();
  await fetch(AU+'projects/demo-hidro/accounts:update',{method:'POST',headers:OWN,body:JSON.stringify({localId:r.localId,emailVerified:true})});return r.localId};
 const sv=v=>({stringValue:v}),iv=v=>({integerValue:String(v)}),uA=await akun('admin@uji.id'),uB=await akun('budi@uji.id');
 await fetch(`${FS}/admin/${uA}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{peran:sv('super')}})});
 const tulisUser=(u,n,tambah={})=>fetch(`${FS}/users/${u}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{nama:sv(n),email:sv(n.toLowerCase()+'@uji.id'),wa:sv('+6281234567890'),jurusan:sv('Teknik Sipil'),univ:sv('Unpatti'),angkatan:sv('2021'),dibuat:{timestampValue:new Date().toISOString()},...tambah}})});
 const cl=(b,n)=>({cloud:{mapValue:{fields:{b:iv(Math.round(b)),n:iv(n)}}}});
 await tulisUser(uA,'Galih');await tulisUser(uB,'Budi');await tulisIzin(uB,90,Date.now());
 const CFG=`window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_PENYUSUN={uid:"${uA}",nama:"Galih Admin"};`;
 const br=await chromium.launch();
 const jam=new Date(Date.now()-3600e3).toISOString(),lalu=n=>new Date(Date.now()-n*864e5).toISOString();
 const DAFTAR=[{t:'2027-01-02',u:3250585,n:812},{t:'2027-01-01',u:3200000,n:805},{t:'2026-12-31',u:3100000,n:790}];
 let STATUS={ok:true,dibuat:jam,terakhirBerhasil:jam,ukuran:3250585,dokumen:812,salinan:3,galat:null,daftar:DAFTAR};
 const buka=async(email,opsi={},bahasa='id')=>{const c=await br.newContext(Object.assign({viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},opsi));await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  // status Worker cadangan malam (server/cadangan-worker) ditiru; null = tidak terjangkau
  await c.route(/cadangan-hidrologi[^/]*\/status/,r=>STATUS===null?r.abort():r.fulfill({contentType:'application/json',body:JSON.stringify(STATUS)}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-bio-tolak','1')},bahasa);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});
  await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.click('#gsub');await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user()&&window.HidroKode,null,{timeout:20000});await sleep(1500);return pg};
 const cloud=async u=>{const d=await baca('users/'+u),c=d&&d.fields.cloud&&d.fields.cloud.mapValue.fields;return c?{b:+c.b.integerValue,n:+c.n.integerValue}:null};
 const tunggu=async(u,f)=>{for(let i=0;i<60;i++){const c=await cloud(u);if(c&&f(c))return c;await sleep(500)}return cloud(u)};

 console.log('1. Pencatatan ukuran');
 const B=await buka('budi@uji.id');const c0=await tunggu(uB,c=>c.n===0);cek('akun tanpa pekerjaan: 0 byte',c0&&c0.b===0&&c0.n===0,c0);
 const buat=(id,berkas)=>B.evaluate(async([id,berkas])=>{const P=HidroProyek,u=HidroCloud.user().uid,order=Object.keys(berkas),files={};
  for(const k of order){files[k]=berkas[k].map(x=>x[0]);await P.filePut({k:id+'|'+k,files:berkas[k].map(([name,n])=>({name,type:'text/csv',last:1733600000000,blob:new Blob(['7,'.repeat(n/2)])}))})}
  const t=new Date().toISOString();await P.put({id,owner:u,name:'DAS '+id,desc:'',meta:{lokasi:'Pulau Buru'},created:t,updated:t,tab:0,order,files,fields:Object.fromEntries(Array.from({length:396},(_,i)=>['#isian'+i,'nilai '+i]))});HidroCloud.antre(id);await HidroCloud.flush()},[id,berkas]);
 const akar='users/'+uB+'/projects/';
 await buat('ujikecil01',{});let c=await tunggu(uB,c=>c.n===1),n=await nyata(akar+'ujikecil01',akar+'ujikecil01/chunks');cek('isian saja: selisih < 15% dari dokumen tersimpan',c.n===1&&Math.abs(c.b/n-1)<.15,[c,n]);
 await buat('ujiwayapu1',{fg:[['gpm 8 titik.csv',600486]],kml:[['das.kml',31540],['sungai.kml',12000]]});c=await tunggu(uB,c=>c.n===2);n+=await nyata(akar+'ujiwayapu1',akar+'ujiwayapu1/chunks');cek('seukuran Way Apu: selisih < 2%',c.n===2&&Math.abs(c.b/n-1)<.02,[c,n,c.b/n-1]);
 await buat('ujibesar01',{lcf:[['lahan.zip',6000000]],dem:[['dem.tif',3000000]],lebih:[['raksasa.tif',26*1024*1024]]});c=await tunggu(uB,c=>c.n===3);n+=await nyata(akar+'ujibesar01',akar+'ujibesar01/chunks');cek('tutupan lahan 6 MB dihitung, DEM dan berkas > 25 MB tidak: selisih < 2%',c.n===3&&Math.abs(c.b/n-1)<.02,[c,n,c.b/n-1]);
 const sebelum=c,wkt=(await baca('users/'+uB)).fields.cloud.mapValue.fields.at.timestampValue;
 const B2=await buka('budi@uji.id');await B2.waitForFunction(()=>HidroCloud.keadaanSinkron().tahap==='selesai',null,{timeout:60000});await sleep(9500);cek('masuk di perangkat lain: angka sama, tidak ditulis ulang',(await baca('users/'+uB)).fields.cloud.mapValue.fields.at.timestampValue===wkt);
 cek('profil lain di users/{uid} tetap',(await baca('users/'+uB)).fields.nama.stringValue==='Budi');await B2.context().close();
 await B.evaluate(()=>HidroCloud.remove('ujibesar01'));c=await tunggu(uB,c=>c.n===2);cek('pekerjaan dihapus: angka turun ±8 MB',c.n===2&&sebelum.b-c.b>7.9e6&&sebelum.b-c.b<8.2e6,[sebelum,c]);

 console.log('2. Pekerjaan bersama');
 const idTim='ujitim0001',ts=new Date().toISOString();
 const isiTim=(pemilik,anggota)=>fetch(`${FS}/tim/${idTim}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{pemilik:sv(pemilik),anggota:{arrayValue:{values:anggota.map(sv)}},nama:{mapValue:{fields:{}}},minta:{mapValue:{fields:{}}},judul:sv('Tim')}})});
 await isiTim(uB,[uB,uA]);await fetch(`${FS}/tim/${idTim}/data/isi`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:{name:sv('Tim'),updated:sv(ts),created:sv(ts),order:{arrayValue:{values:[]}},fields:sv('{}'),fileSig:{mapValue:{fields:{fg:sv('gpm.csv:3000000:1')}}}}})});
 const B3=await buka('budi@uji.id');c=await tunggu(uB,c=>c.n===3);cek('pemilik: pekerjaan bersama 3 MB ikut dihitung (±4 MB di cloud)',c.n===3&&c.b>4.8e6&&c.b<5.3e6,c);await B3.context().close();
 const A=await buka('admin@uji.id');await sleep(10000);const ca=await cloud(uA);cek('anggota yang bukan pemilik: tidak dihitung dua kali',ca&&ca.n===0&&ca.b===0,ca);

 console.log('3. Bar di Panel admin');
 const panel=async pg=>{await pg.evaluate(()=>HidroAdmin.buka());await pg.waitForFunction(()=>/%/.test((document.querySelector('.fbkp')||{}).textContent||'')&&document.querySelector('#admv .adr'),null,{timeout:20000});await sleep(500)};
 const lebar=pg=>pg.evaluate(()=>Math.max(document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('#sheet *')].map(e=>e.getBoundingClientRect().right-innerWidth)));
 // jumlah tepat 10,5% dari 1 GiB bersama data Budi yang sudah tercatat
 for(const [i,nm,f] of [[1,'Citra',.05],[2,'Dewi',.03],[3,'Eko',.01],[4,'Fajar',.005],[5,'Gita',.002]])await tulisUser('uji'+i,nm,cl(f*GB,i));
 await tulisUser('uji6','Hana',cl(.105*GB-c.b-.097*GB,1));await tulisUser('uji7','Indra');await tulisUser('uji8','Joko',{cloud:{mapValue:{fields:{b:iv(9e15),n:iv(1)}}}});await tulisUser('uji9','Kiki',Object.assign(cl(.5*GB,9),{dihapus:{timestampValue:ts}}));
 const A2=await buka('admin@uji.id');await panel(A2);const t=()=>A2.$eval('#adpk',e=>e.innerText);
 cek('persen satu desimal: 10,5%',(await A2.$eval('.fbkp',e=>e.textContent))==='10,5%',await t());cek('ukuran terpakai 107,5 MB dari 1 GB',/107,5 MB dari 1 GB/.test(await t()),await t());
 cek('terhitung 8 dari 10 akun (angka tidak wajar dan akun dihapus tidak ikut)',/Terhitung 8 dari 10 akun/.test(await t()),await t());
 const bar=await A2.evaluate(()=>{const b=document.querySelector('.fbkb'),i=b.querySelector('i'),s=getComputedStyle(i);return {isi:i.getBoundingClientRect().width/b.getBoundingClientRect().width*100,latar:s.backgroundImage,now:b.getAttribute('aria-valuenow'),teks:b.getAttribute('aria-valuetext')}});
 cek('bar terisi 10,5% dan bergradasi hijau, oranye, merah',Math.abs(bar.isi-10.5)<.1&&/16, 185, 129.*251, 146, 60.*225, 29, 72/.test(bar.latar)&&bar.now==='10.5'&&bar.teks==='10,5%',bar);
 await A2.click('.fbkd summary');const urut=await A2.$$eval('.fbkd li',l=>l.map(x=>x.innerText.split('\n')[0]).join());cek('lima akun terbesar berurutan',urut==='Citra,Dewi,Eko,Fajar,Budi',urut);
 // halaman ini memuat kuota baca, tulis, dan Hosting, bukan penyimpanan database, jadi tombol tidak boleh menjanjikan angka resmi
 cek('tombol kuota membuka halaman pemakaian Firebase',(await A2.$eval('.fbkl',e=>e.textContent+'|'+e.href))==='Lihat kuota Firebase|https://console.firebase.google.com/project/demo-hidro/usage');
 cek('HP 360 px tidak melebar',await lebar(A2)<=0,await lebar(A2));cek('tombol minimal 44 px',(await A2.$$eval('.fbkl,.fbkd summary',e=>Math.min(...e.map(x=>x.offsetHeight))))>=44);
 await sleep(3500);await A2.screenshot({path:PT+'pemakaian_hp.png'});
 for(const [p,kls,teks] of [[75,'fbkw','Mulai penuh'],[95.2,'fbkm','Hampir penuh'],[130,'fbkm','Hampir penuh'],[.02,'','<0,1%']]){await A2.evaluate(p=>{const b=p/100*HidroPakai.BATAS;document.getElementById('adpk').innerHTML=HidroPakai.kartu([{nama:'A',cloud:{b:b/2,n:1}},{nama:'B',cloud:{b:b/2,n:1}}])},p);
  const s=await A2.evaluate(()=>({k:document.querySelector('.fbkk').className,t:document.getElementById('adpk').innerText}));cek(`${p}%: tanda sesuai`,(kls?s.k.includes(kls):!/fbk[wm]/.test(s.k))&&s.t.includes(teks),s);if(p===75||p===95.2){await sleep(3500);await A2.screenshot({path:PT+`pemakaian_hp_${Math.round(p)}.png`})}}
 const aman=await A2.evaluate(()=>{const d=document.createElement('div');d.innerHTML=HidroPakai.kartu([{nama:'<img src=x onerror=1>',cloud:{b:5e6,n:'<b>1'}}]);return !d.querySelector('img,li small b')});cek('nama dan angka dari akun lain tidak menjadi HTML',aman);
 cek('gagal dimuat: pesan jelas, tombol tetap ada',await A2.evaluate(()=>{const s=HidroPakai.kartu(false);return /belum bisa dimuat/.test(s)&&/fbkl/.test(s)}));

 console.log('4. Bahasa, laptop, tema');
 for(const b of ['en','zh','ja']){const G=await buka('admin@uji.id',{},b);await panel(G);await G.click('.fbkd summary');const s=await G.$eval('#adpk',e=>e.innerText);cek('diterjemahkan: '+b,!/Penyimpanan|Perkiraan|Terhitung|akun|Lihat|pekerjaan|dari/i.test(s)&&/10\.5%/.test(s),s);cek(b+' tidak melebar',await lebar(G)<=0);await G.context().close()}
 for(const tema of ['light','dark'])for(const gaya of ['','timbul']){const D=await buka('admin@uji.id',{viewport:{width:1366,height:768},isMobile:false,hasTouch:false,colorScheme:tema,deviceScaleFactor:1});if(gaya)await D.evaluate(()=>document.documentElement.classList.add('timbul'));await panel(D);await D.click('.fbkd summary');
  cek(`laptop ${tema} ${gaya}: tidak melebar`,await lebar(D)<=0);let k=await kontras(D,'.fbkk b,.fbkk p,.fbkk small,.fbkk summary,.fbkk a');await D.screenshot({path:PT+`pemakaian_laptop_${tema}${gaya}.png`});
  for(const p of [75,95]){await D.evaluate(p=>{document.getElementById('adpk').innerHTML=HidroPakai.kartu([{nama:'A',cloud:{b:p/100*HidroPakai.BATAS,n:1}}])},p);k=Math.min(k,await kontras(D,'.fbkk b,.fbkk p'))}
  cek(`kontras ${tema} ${gaya} ≥ 4,5`,k>=4.5,k);await D.context().close()}
 cek('tanpa galat JS',!A2.err.length&&!B.err.length,[A2.err,B.err]);
 console.log('5. Cadangan data di Panel admin');
 {const C=await buka('admin@uji.id');await panel(C);await C.waitForFunction(()=>/Terakhir/.test((document.getElementById('adcds')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
  const t1=await C.$eval('#adcd',e=>e.innerText);cek('cadangan berhasil: tanggal, ukuran, jumlah dokumen, jumlah salinan, tanpa peringatan',/Terakhir:/.test(t1)&&/3,1 MB/.test(t1)&&/812 dokumen/.test(t1)&&/3 salinan/.test(t1)&&!/hari lalu/.test(t1),t1);
  // daftar salinan dan tombol salin (papan klip ditiru supaya isinya bisa diperiksa)
  await C.evaluate(()=>{const c={writeText:t=>{window.__salin=t;return Promise.resolve()}};try{Object.defineProperty(navigator,'clipboard',{value:c,configurable:true})}catch(_){navigator.clipboard.writeText=c.writeText}});
  await C.click('#adcdl summary');const rows=await C.$$eval('#adcdl .adcdr',l=>l.map(x=>x.innerText.replace(/\s+/g,' ')));
  cek('daftar salinan: 3 salinan, terbaru di atas, dengan ukuran dan jumlah dokumen',rows.length===3&&/2\s*Jan/.test(rows[0])&&/812 dokumen/.test(rows[0])&&/31\s*Des/.test(rows[2]),rows);
  await C.click('#adcdl .adcdr:nth-child(2) [data-cdk="tgl"]');await sleep(200);
  cek('Salin tanggal: tanggal salinan tersalin persis seperti diminta halaman pemulihan',await C.evaluate(()=>window.__salin)==='2027-01-01'&&/Tersalin/.test(await C.$eval('#adcdl .adcdr:nth-child(2) [data-cdk="tgl"]',e=>e.textContent)));
  await C.click('#adcdp summary');const tautan=await C.$$eval('#adcdp a',l=>l.map(a=>[a.getAttribute('href'),a.dataset.luar]));
  cek('tautan hanya ke halaman pemulihan dan jalannya cadangan di repo cadangan GitHub, dibuka di luar aplikasi',tautan.length===2&&tautan[0][0]==='https://github.com/galihTejaM/hidrologi-cadangan/actions/workflows/pulihkan.yml'&&tautan[1][0].endsWith('/cadangan-malam.yml')&&tautan.every(x=>x[1]==='1'),tautan);
  const uid=await C.$eval('#admv .adr [data-adm="uid"]',b=>b.dataset.u);await C.click('#admv .adr [data-adm="uid"]');await sleep(200);
  cek('Salin uid di daftar pengguna: uid akun tersalin',uid&&await C.evaluate(()=>window.__salin)===uid,uid);
  const minta=[];C.on('request',r=>minta.push(r.url()+' '+(r.postData()||'')));
  await C.click('#adcdkd summary');await C.click('[data-cdk="buat"]');const k=await C.$eval('#adcdt',e=>e.value);
  const byte=Buffer.from(k,'base64');cek('kunci cadangan dibuat di perangkat: 32 byte acak, tidak dikirim ke mana pun',byte.length===32&&!minta.some(x=>x.includes(k)),[k.length,minta.filter(x=>x.includes(k))]);
  await C.click('[data-cdk="buat"]');cek('kunci baru berbeda setiap kali dibuat',await C.$eval('#adcdt',e=>e.value)!==k);
  cek('kartu cadangan tidak melebar di HP 360 px',await lebar(C)<=0);await C.$eval('#adcd',e=>e.scrollIntoView());await sleep(300);await C.screenshot({path:PT+'cadangan_hp.png'});await C.context().close();
  STATUS={ok:true,dibuat:lalu(5),terakhirBerhasil:lalu(5),ukuran:3250585,dokumen:812,salinan:14};
  const S=await buka('admin@uji.id');await panel(S);await S.waitForFunction(()=>/Terakhir/.test((document.getElementById('adcds')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
  const t0=await S.$eval('#adcds',e=>e.innerText);cek('jadwal malam berhenti (cadangan terakhir 5 hari lalu): ada peringatan untuk memeriksa repo cadangan',/5 hari lalu/.test(t0)&&/repo cadangan/.test(t0),t0);await S.context().close();
  STATUS={ok:false,dibuat:jam,terakhirBerhasil:lalu(1),galat:'terlalu-banyak'};
  const D=await buka('admin@uji.id');await panel(D);await D.waitForFunction(()=>/gagal/.test((document.getElementById('adcds')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
  const t2=await D.$eval('#adcds',e=>e.innerText);cek('cadangan gagal: alasannya dan cadangan terakhir yang berhasil',/gagal/.test(t2)&&/batas bacaan/.test(t2)&&/terakhir yang berhasil/.test(t2),t2);await D.context().close();
  STATUS=null;const E=await buka('admin@uji.id');await panel(E);await E.waitForFunction(()=>/tidak bisa dimuat/.test((document.getElementById('adcds')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
  cek('Worker tidak terjangkau: pesan jelas, Panel admin tetap jalan',/tidak bisa dimuat/.test(await E.$eval('#adcds',e=>e.innerText))&&!!(await E.$('#admv .adr')));await E.context().close();
  STATUS={ok:true,dibuat:jam,ukuran:3250585,dokumen:812,salinan:3,daftar:DAFTAR};
  const G=await buka('admin@uji.id',{},'en');await panel(G);await G.waitForFunction(()=>/Last/.test((document.getElementById('adcds')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
  const t3=await G.$eval('#adcd',e=>e.innerText);await G.click('#adcdl summary');await G.click('#adcdp summary');const t4=await G.$eval('#adcd',e=>e.innerText);cek('diterjemahkan (en)',/Data backup/.test(t3)&&/Last:/.test(t3)&&/Saved copies \(3\)/.test(t4)&&/Copy date/.test(t4)&&/Open restore on GitHub/.test(t4)&&!/Cadangan|Terakhir|dokumen|Salin|Pulihkan/.test(t4),t4);await G.context().close()}
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
