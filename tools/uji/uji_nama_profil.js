// Uji nama profil sampai 25 karakter: daftar, ganti nama, aturan server, nama singkat di Ruang chat, nama lengkap di profil,
// pesan pribadi, publikasi, dan komentar; HP 360 px dan laptop, terang/gelap, Original/Timbul. Juga aplikasi baru dengan aturan lama (12).
// Siapkan: emulator (auth,firestore; demo-hidro) dan  npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const TMP=require('./folder').TMP;
const U='http://127.0.0.1:8790/index.html',FS='http://127.0.0.1:8080/v1/projects/demo-hidro/databases/(default)/documents',OWN={Authorization:'Bearer owner','Content-Type':'application/json'};
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const RULES=require('fs').readFileSync(__dirname+'/../../firestore.rules','utf8');
const aturan=isi=>fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro:securityRules',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:isi}]}})});
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
const val=v=>typeof v==='number'?{doubleValue:v}:typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,val(x)]))}}:{stringValue:String(v)};
const tulis=(p,f)=>fetch(`${FS}/${p}`,{method:'PATCH',headers:OWN,body:JSON.stringify({fields:f})}),baca=async p=>(await (await fetch(`${FS}/${p}`,{headers:OWN})).json()).fields||{};
const N25='Muhammad Galih Teja Mukti',LEBAR='W'.repeat(25),SINGKAT='M. Galih';
const LAYAR=[[360,'light','original'],[360,'dark','timbul'],[1280,'light','timbul'],[1280,'dark','original']];
const gantiRules=(pg,nama)=>pg.evaluate(async n=>{const F=await import('./lib/firebase/firebase-firestore.js');try{await F.setDoc(F.doc(HidroCloud.db(),'profilPublik',HidroCloud.user().uid),{nama:n,foto:'',diubah:F.serverTimestamp(),namaAt:F.serverTimestamp()},{merge:true});return 'lolos'}catch(e){return e.code}},nama);
const lembarProfil=async pg=>{await pg.evaluate(()=>{const b=document.createElement('button');b.dataset.ui='profil';document.body.appendChild(b);b.click();b.remove()});await pg.waitForSelector('#pfnm')};
const isi=async pg=>pg.evaluate(()=>{for(const [i,v] of [['pfjr','Teknik Sipil'],['pfun','Universitas Uji'],['pfag','2021']]){const e=document.getElementById(i);if(e&&!e.value)e.value=v}});
const mepet=(pg,sel)=>pg.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth).filter(e=>{const k=e.getBoundingClientRect();return k.right>innerWidth+1||k.left<-1}).map(e=>e.className||e.tagName),sel);
(async()=>{if(N25.length!==25)throw new Error('panjang nama uji');await aturan(RULES);
 await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/accounts',{method:'DELETE'});await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-hidro/databases/(default)/documents',{method:'DELETE'});
 const br=await chromium.launch();
 const buka=async(nama,email)=>{const c=await br.newContext({viewport:{width:360,height:780},deviceScaleFactor:2});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:CFG}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});await pg.click('[data-g="up"]');
  await pg.fill('#gnm',nama);await pg.fill('#gwa','081234567890');await pg.fill('#gem',email);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,email);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(1500);pg.uid=await pg.evaluate(()=>HidroCloud.user().uid);return pg};
 const A=await buka(N25,'panjang@uji.id'),B=await buka('Budi','budi@uji.id'),C=await buka(LEBAR,'lebar@uji.id');

 console.log('1. Daftar dan potongan nama');
 cek('daftar dengan nama 25 karakter tersimpan utuh di profil dan profil publik',(await baca('users/'+A.uid)).nama.stringValue===N25&&(await baca('profilPublik/'+A.uid)).nama.stringValue===N25);
 const pt=await A.evaluate(()=>{const f=HidroCloud.potongNama;return [f('Budi Santoso',12),f('Galih Teja Mukti',11),f('Aaaaaaaaa👨‍👩‍👧‍👦bbb',11),f('Nurul😀😀😀😀😀',12),f('',12)]});
 cek('potongan nama tidak membelah emoji',pt.join('|')==='Budi Santoso|Galih Teja |Aaaaaaaaa|Nurul😀😀😀|',pt);

 const PS={'Muhammad Galih Teja Mukti':'M. Galih','Mochammad Rizky Pratama':'M. Rizky','MUHAMAD iqbal maulana':'M. iqbal','Mohamed Salah Hidayat':'M. Salah','Ahmad Fauzi':'Ahmad Fauzi','Achmad Fauzi Ridwan':'A. Fauzi','Abdul Rahman Wahid':'Abd. Rahman',
  'Siti Nurhaliza Putri':'St. Nurhali…','Yohanes Bayu Saputra':'Yoh. Bayu','Fransiskus Xaverius':'Frans. Xave…','Maria Goreti Lestari':'Ma. Goreti','Ida Bagus Mantra':'I.B. Mantra','Anak Agung Gede Raka':'A.A. Gede','I Gusti Ngurah Rai':'I Gst. Ngur…',
  'I Wayan Sudiarta':'I Wyn. Sudi…','Ni Nyoman Ayu Sari':'Ni Nym. Ayu','Raden Saleh Bustaman':'R. Saleh','Budi Santoso Raya':'Budi Santoso','Galih Teja Mukti':'Galih Teja','Abdurrahmansyah':'Abdurrahman…','Mariana Simanjuntak':'Mariana','Muhammadiyahputra':'Muhammadiya…','Sitiawan Kusnadi':'Sitiawan','Muhammad':'Muhammad',Wayan:'Wayan'};
 const ps=await A.evaluate(k=>k.map(HidroRuang._pendek),Object.keys(PS)),bd=Object.values(PS).map((v,i)=>[v,ps[i]]).filter(([a,b])=>a!==b);
 cek(`singkatan nama depan di Ruang chat: ${ps.length} contoh, semua paling banyak 12 karakter`,!bd.length&&ps.every(x=>x.length<=12),bd);

 console.log('2. Ganti nama dan aturan server');
 await aturan(RULES.replace('teks(baru().nama, 25)','teks(baru().nama, 12)'));await sleep(500);
 await lembarProfil(B);cek('isian nama menerima 25 karakter dengan keterangannya',await B.$eval('#pfnm',e=>e.maxLength===25&&/Maksimal 25 karakter/.test(e.parentElement.textContent)));
 await B.fill('#pfnm','Budi Santoso Raya');await isi(B);await B.click('[data-ui="pfsave"]');await B.waitForFunction(()=>/Gagal/.test(document.getElementById('pfmsg').textContent),null,{timeout:10000});
 cek('aturan lama masih terpasang: pesannya jelas dan nama lama tetap',/lebih dari 12 karakter belum diterima server/.test(await B.$eval('#pfmsg',e=>e.textContent))&&await B.evaluate(()=>HidroCloud.profil().nama)==='Budi'&&(await baca('users/'+B.uid)).nama.stringValue==='Budi',await B.$eval('#pfmsg',e=>e.textContent));
 await aturan(RULES);await sleep(500);
 cek('aturan baru: 26 karakter ditolak',await gantiRules(B,'B'.repeat(26))==='permission-denied');
 await B.fill('#pfnm','Budi Santoso Raya Ambon 01');cek('isian berhenti di 25 karakter',await B.$eval('#pfnm',e=>e.value.length)===25);
 await B.fill('#pfnm','Budi Santoso Raya Ambon 1');await B.click('[data-ui="pfsave"]');await B.waitForFunction(()=>/tersimpan/.test(document.getElementById('pfmsg').textContent),null,{timeout:10000});
 cek('aturan baru: ganti ke nama 25 karakter berhasil',(await baca('profilPublik/'+B.uid)).nama.stringValue==='Budi Santoso Raya Ambon 1');
 cek('jeda 30 hari tetap: ganti kedua ditolak',await gantiRules(B,'Budi')==='permission-denied');
 const lama='Nama Lama Yang Lebih Panjang Dari Dua Puluh Lima';await tulis(`users/${C.uid}?updateMask.fieldPaths=nama`,{nama:val(lama)});await tulis(`profilPublik/${C.uid}?updateMask.fieldPaths=nama`,{nama:val(lama)});
 await C.reload();await C.waitForFunction(n=>window.HidroCloud&&HidroCloud.user()&&(HidroCloud.profil()||{}).nama===n,lama,{timeout:20000});
 await C.evaluate(()=>HidroCloud.simpanProfil({jurusan:'Sipil',univ:'Uji',angkatan:'2021'}));
 cek('nama lama yang lebih dari 25 karakter tetap utuh dan profilnya bisa disimpan',(await baca('users/'+C.uid)).nama.stringValue===lama&&(await baca('users/'+C.uid)).jurusan.stringValue==='Sipil');
 await tulis(`users/${C.uid}?updateMask.fieldPaths=nama`,{nama:val(LEBAR)});await tulis(`profilPublik/${C.uid}?updateMask.fieldPaths=nama`,{nama:val(LEBAR)});

 console.log('3. Ruang chat, profil, pesan pribadi, publikasi');
 const now={timestampValue:new Date().toISOString()};
 for(const [p,t] of [[A,'Selamat pagi, ada yang punya data hujan Way Apu?'],[C,'Saya punya, 20 tahun.']]){await p.evaluate(()=>{const s=document.getElementById('sheet');if(s)s.classList.remove('on');HidroRuang.buka()});await p.waitForSelector('#rgf');await p.fill('#rgt',t);await p.press('#rgt','Enter');await sleep(1200)}
 const ars=(await (await fetch(`${FS}/arsip`,{headers:OWN})).json()).documents||[];cek('arsip chat menyimpan nama lengkap',ars.some(d=>d.fields.nama.stringValue===N25),ars.map(d=>d.fields.nama));
 for(const [o,n] of [[A,N25],[C,LEBAR]]){const id=o.uid+'_pj';
  await tulis('publik/'+id,{uid:val(o.uid),judul:val('DAS '+n.slice(0,5)),pembuat:val(n),instansi:val(''),lokasi:val('Buru'),prov:val('Maluku'),catatan:val(''),das:val({A:100,CN:75}),hujan:val({rerata:90}),banjir:val({scs:300,Tk:'2'}),profil:val({nama:n,email:'nama@uji.id'}),dibuat:now,diubah:now});
  await tulis(`publik/${id}/komentar/k1`,{uid:val(o.uid),nama:val(n),teks:val('Data dari pos hujan setempat'),at:now})}
 for(const [w,tema,gaya] of LAYAR){const nm=`${w} px ${tema==='dark'?'gelap':'terang'} ${gaya}`,ft=s=>B.screenshot({path:`${TMP}/pt/nama_${s}_${w}_${tema}.png`});
  await B.evaluate(([t,g])=>{localStorage.setItem('hidro-tema',t==='dark'?'gelap':'terang');localStorage.setItem('hidro-gaya',g)},[tema,gaya]);await B.setViewportSize({width:w,height:780});await B.reload();
  await B.waitForFunction(()=>window.HidroCloud&&HidroCloud.user()&&!document.documentElement.classList.contains('locked')&&window.HidroRuang,null,{timeout:20000});await sleep(800);
  await B.evaluate(()=>HidroRuang.buka());await B.waitForFunction(s=>[...document.querySelectorAll('.rnt')].some(e=>e.textContent===s),SINGKAT,{timeout:10000}).catch(()=>{});await sleep(500);
  const rn=await B.$$eval('.rnt',e=>e.map(x=>({t:x.textContent,utuh:x.scrollWidth<=x.clientWidth+1})));
  cek(`${nm}: nama di Ruang chat disingkat paling banyak 12 karakter dan tidak terpotong lagi`,rn.length===2&&rn.every(x=>x.t.length<=12&&x.utuh)&&rn[0].t===SINGKAT&&rn[1].t==='W'.repeat(11)+'…',rn);await ft('chat');
  await B.evaluate(u=>{const b=document.querySelector(`[data-rnu="${u}"]`),k=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:k.left+5,clientY:k.top+5}))},A.uid);await B.waitForSelector('#rpop.on',{timeout:5000});await B.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));
  await B.click('#rpop [data-rp="profil"]');await B.waitForSelector('#rprof .rpst',{timeout:10000});await sleep(400);
  cek(`${nm}: profil pengirim menampilkan nama lengkap`,await B.$eval('#rprof .rpnm',e=>e.textContent)===N25&&!(await mepet(B,'#rprof .rpc *')).length,await mepet(B,'#rprof .rpc *'));await ft('profil');
  await B.click('#rprof [data-rp="pdm"]');await B.waitForSelector('#dcf',{timeout:10000});await sleep(300);
  cek(`${nm}: pesan pribadi dibuka dengan nama lengkap`,await B.$eval('.dmh>b',e=>e.textContent)===N25&&!(await mepet(B,'.dmh *')).length);await ft('dm');
  await B.evaluate(([u,n])=>HidroPesan.buka(u,n),[C.uid,LEBAR]);await sleep(1200);cek(`${nm}: nama 25 huruf lebar muat di kepala pesan pribadi`,await B.$eval('.dmh>b',e=>e.textContent)===LEBAR&&!(await mepet(B,'.dmh *')).length,await mepet(B,'.dmh *'));
  await B.evaluate(()=>{const s=document.getElementById('sheet');if(s)s.classList.remove('on');HidroPublik.buka()});await B.waitForSelector('.pbc',{timeout:10000});await sleep(500);
  cek(`${nm}: daftar publikasi muat`,!(await mepet(B,'.pbc *')).length,await mepet(B,'.pbc *'));await ft('publikasi');
  for(const n of [LEBAR,N25]){await B.evaluate(j=>[...document.querySelectorAll('.pbc')].find(e=>e.textContent.includes(j)).querySelector('.pbt').click(),'DAS '+n.slice(0,5));await B.waitForSelector('.pbkm b',{timeout:10000});await sleep(500);
   const t=await B.evaluate(()=>[document.querySelector('.pbpn b').textContent,document.querySelector('.pbkm b').textContent]),l=await mepet(B,'.pbpf *,.pbkm *');cek(`${nm}: publikasi dan komentar memakai nama lengkap dan muat (${n.slice(0,5)})`,t.every(x=>x===n)&&!l.length,{t,l});
   if(n===N25){await ft('detail');await B.$eval('.pbkm',e=>e.scrollIntoView({block:'center'}));await sleep(300);await ft('komentar')}await B.click('[data-pv="kembali"]');await B.waitForSelector('.pbc')}}
 cek('tanpa galat JS',![A,B,C].some(p=>p.err.length),[A.err,B.err,C.err]);
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
