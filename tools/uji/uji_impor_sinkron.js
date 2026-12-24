// Uji sinkron antar-perangkat untuk impor terpisah (impor-batas.js): sub-DAS, batas DAS, dan sungai yang diimpor di HP ikut ke laptop lewat
// cloud, impor dan hapus dari perangkat lain tidak menghilangkan berkas isian lain, hasil sama di kedua perangkat.
// Siapkan: firebase emulators:start --only auth,firestore --project demo-hidro  dan  python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const U='http://127.0.0.1:8790/index.html',EM='impor'+Date.now()+'@contoh.id',PW='rahasia123';
const CFG=`window.HIDRO_FIREBASE={apiKey:"demo",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};window.HIDRO_APPCHECK=null;`;
async function perangkat(br,lebar,build){const c=await br.newContext({viewport:{width:lebar,height:lebar<600?844:900}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
 await c.route('**/version.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({build,version:'0.2.'+build})}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|net::/.test(m.text()))pg.err.push(m.text())});
 pg.on('dialog',d=>d.accept());return pg}
async function masuk(pg){await pg.goto(U);await pg.waitForSelector('#gem',{timeout:60000});await pg.fill('#gem',EM);await pg.fill('#gpw',PW);await pg.click('#gsub');
 await pg.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked'),null,{timeout:60000});await sleep(2500)}
const siap=async pg=>{await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&typeof LAST!=='undefined'&&LAST&&!document.documentElement.classList.contains('restoring'),null,{timeout:180000});await sleep(3000)};
async function tunggu(fn,ms=20000){const t0=Date.now();while(Date.now()-t0<ms){if(await fn())return true;await sleep(500)}return false}

(async()=>{
 // akun uji di emulator Auth
 const A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',H={'content-type':'application/json'};
 const su=await (await fetch(A+'accounts:signUp?key=demo',{method:'POST',headers:H,body:JSON.stringify({email:EM,password:PW,returnSecureToken:true})})).json();
 await fetch(A+'projects/demo-hidro/accounts:update',{method:'POST',headers:{...H,authorization:'Bearer owner'},body:JSON.stringify({localId:su.localId,emailVerified:true})});
 await require('./beri_izin').beriIzin(EM);
 const br=await chromium.launch();
 const hp=await perangkat(br,390,10),lap=await perangkat(br,1440,5);
 const st=pg=>pg.evaluate(()=>({n:PG.polys.length,on:PG.polys.filter(p=>p.on).length,riv:PG.rivers.length,das:PG.das?PG.das.name:'',q:[LAST.mS,LAST.lump.mS,LAST.mN].join(),isi:['iA','iL','iLc','iS'].map(k=>document.getElementById(k).value).join(),s:['kml','kmldas','kmlriv'].map(k=>impStat(k).s+'|'+impStat(k).t).join(';')}));
 const naik=async(pg,id,isi)=>{await pg.setInputFiles('#'+id,{name:id+'.kml',mimeType:'text/xml',buffer:Buffer.from(isi)});await sleep(2000)};
 const awan=pg=>pg.evaluate(async()=>{const {getFirestore,doc,getDoc}=await import('./lib/firebase/firebase-firestore.js');const p=HidroProyek.current(),d=await getDoc(doc(HidroCloud.db(),`users/${HidroCloud.user().uid}/projects/${p.id}`));return d.exists()?{o:d.data().order,s:d.data().fileSig}:null});
 const kirim=async pg=>{await pg.evaluate(async()=>{await HidroProyek.save();await HidroCloud.flush()});await sleep(1000)};
 // perangkat lain memuat ulang pekerjaan bila berkas berubah: tunggu sampai keadaannya sama
 const sama=async(pg,a)=>{let b=null;const r=await tunggu(async()=>{try{if(await pg.evaluate(()=>document.documentElement.classList.contains('restoring')||!window.HidroProyek||HidroProyek.memulihkan()))return false;b=await st(pg);return JSON.stringify(b)===JSON.stringify(a)}catch(_){return false}},45000);return[r,b]};
 console.log('1. HP: pekerjaan baru, impor sub-DAS, sungai, lalu batas DAS');
 await Promise.all([masuk(hp),masuk(lap)]);await hp.evaluate(()=>HidroProyek.create({name:'Uji impor dua perangkat',meta:{data:'contoh'}}));await sleep(1500);await siap(hp);
 const F=await hp.evaluate(()=>{const pl=(n,R)=>`<Placemark><name>${n}</name><MultiGeometry>${R.map(q=>`<Polygon><outerBoundaryIs><LinearRing><coordinates>${q.map(v=>v.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`).join('')}</MultiGeometry></Placemark>`,w=s=>'<kml><Document>'+s+'</Document></kml>',luar=dasLuar().slice().sort((a,b)=>b.length-a.length)[0];
  return{sub:w(DEFGIS.polys.map(q=>pl(q.name,q.rings)).join('')),das:w(pl('DAS uji',[luar])),riv:w(DEFGIS.rivers.map(r=>`<Placemark><name>${r.name}</name><LineString><coordinates>${r.pts.map(v=>v[0]+','+v[1]+','+r.z).join(' ')}</coordinates></LineString></Placemark>`).join(''))}});
 await naik(hp,'kml',F.sub);await naik(hp,'kmlriv',F.riv);await naik(hp,'kmldas',F.das);await kirim(hp);const a=await st(hp),w=await awan(hp);
 cek('cloud menyimpan ketiga berkas menurut urutan impor',w&&w.o.join()==='kml,kmlriv,kmldas'&&['kml','kmlriv','kmldas'].every(k=>w.s[k]),w);
 console.log('2. Laptop membuka pekerjaan yang sama');
 const id=await hp.evaluate(()=>HidroProyek.current().id);await lap.reload();await tunggu(()=>lap.evaluate(id=>window.HidroProyek?HidroProyek.get(id).then(p=>!!p):false,id).catch(()=>false),30000);
 await lap.evaluate(id=>HidroProyek.open(id),id);await sleep(1500);let r=await sama(lap,a);
 cek('laptop: 17 sub-DAS, batas DAS, 16 ruas sungai, Parameter DAS, dan Qp sama persis dengan HP',r[0]&&a.n===17&&a.riv===16&&a.das==='DAS uji',[a,r[1]]);
 console.log('3. Laptop menghapus batas DAS; HP sedang membuka pekerjaan');
 await sleep(1500);await lap.evaluate(()=>document.querySelector('[data-hbhapus="kmldas"]').click());await sleep(2500);await kirim(lap);const b=await st(lap);r=await sama(hp,b);
 cek('HP ikut: batas DAS terhapus, sub-DAS dan sungai tetap, Qp sama',r[0]&&b.das===''&&b.n===17&&b.riv===16&&b.q===a.q,[b,r[1]]);
 console.log('4. HP mengganti sungai; laptop ikut tanpa kehilangan sub-DAS');
 await sleep(1500);await naik(hp,'kmlriv',F.riv.replace(/<Placemark>(?:(?!<\/Placemark>).)*<\/Placemark>/,''));await kirim(hp);const c=await st(hp);r=await sama(lap,c);
 cek('laptop: 15 ruas sungai baru, 17 sub-DAS tetap',r[0]&&c.riv===15&&c.n===17,[c,r[1]]);
 await Promise.all([hp.reload(),lap.reload()]);await Promise.all([siap(hp),siap(lap)]);const d=[await st(hp),await st(lap)];
 cek('sesudah keduanya dibuka ulang: tetap sama',JSON.stringify(d[0])===JSON.stringify(c)&&JSON.stringify(d[1])===JSON.stringify(c),[c,...d]);
 cek('tanpa galat JavaScript',!hp.err.length&&!lap.err.length,hp.err.concat(lap.err).slice(0,5));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
