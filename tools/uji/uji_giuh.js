// Uji GIUH (js/giuh.js): Ct dan Cp Snyder dari jaringan sungai untuk DAS tanpa data debit, di tab 3. DAS & hujan wilayah.
// Data bawaan Way Apu (16 ruas KMZ, 17 Sub-DAS). Memeriksa orde Strahler, rasio Horton, rumus Rodríguez-Iturbe & Valdés (1979),
// luas per orde dari panjang alur / poligon Sub-DAS / DEM (sintetis), hitung ulang saat data berubah, tombol Pakai, dan terjemahan EN. Siapkan: emulator (auth,firestore; demo-hidro) dan npx http-server www -p 8790
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
const CFG='window.HIDRO_FIREBASE={apiKey:"demo-key",authDomain:"demo-hidro.firebaseapp.com",projectId:"demo-hidro",appId:"1:1:web:1",emulator:true};';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const verif=async(pg,email)=>{await pg.waitForSelector('[data-g="vcek"]',{timeout:20000});const r=await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-hidro/oobCodes')).json();const c=r.oobCodes.filter(x=>x.email===email&&x.requestType==='VERIFY_EMAIL').pop();await fetch(c.oobLink.replace('localhost','127.0.0.1'));await pg.click('[data-g="vcek"]');await require('./beri_izin').beriIzin(email)};
(async()=>{const br=await chromium.launch();
 // Tanpa emulator Firebase: aplikasi dibuka dengan data contoh Way Apu tanpa login (hitungan GIUH tidak butuh akun).
 const emu=await fetch('http://127.0.0.1:9099/').then(()=>true).catch(()=>false);if(!emu)console.log('(emulator tidak aktif: uji memakai data contoh tanpa login)');
 const buka=async(lang)=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:emu?CFG:''}));
  if(!emu){await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
   const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroGiuh,null,{timeout:60000});await sleep(2500);return pg}
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')},lang);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto(U);await pg.waitForSelector('#gform',{timeout:20000});const em=`giuh${lang}${Date.now()}@uji.id`;
  await pg.click('[data-g="up"]');await pg.fill('#gnm','Uji GIUH');await pg.fill('#gwa','081234567890');await pg.fill('#gem',em);await pg.fill('#gpw','rahasia123');await pg.fill('#gpw2','rahasia123');await pg.click('#gsub');await verif(pg,em);
  await pg.waitForFunction(()=>!document.documentElement.classList.contains('locked')&&window.HidroCloud.user(),null,{timeout:20000});await sleep(1200);
  await Promise.all([pg.waitForNavigation().catch(()=>{}),pg.evaluate(()=>HidroProyek.create({name:'DAS GIUH',meta:{prov:'Maluku'}}))]);await pg.waitForSelector('#bnav button',{timeout:20000});await sleep(1500);return pg};
 console.log('1. Hitungan');const pg=await buka('id');
 const H=await pg.evaluate(()=>{const H=HidroGiuh.horton(rivNet(),'pjg');return {O:H.O,per:H.per,RB:H.RB,RL:H.RL,RA:H.RA,LO:H.LO,tot:H.tot,nE:H.nE,ruas:rivNet().nE,total:rivNet().total}});
 cek('semua ruas sungai masuk pohon menuju outlet',H.nE===H.ruas&&Math.abs(H.tot-H.total)<1e-6,H);
 cek('orde Strahler: orde tertinggi 3, satu sungai orde tertinggi',H.O===3&&H.per[2].n===1,H.per);
 cek('jumlah sungai menurun tiap orde (hukum Horton)',H.per.every((p,i)=>!i||p.n<H.per[i-1].n),H.per.map(p=>p.n));
 cek('rasio Horton dalam kisaran alami (RB 3–5, RL 1,5–3,5, RA 3–6)',H.RB>=3&&H.RB<=5&&H.RL>=1.5&&H.RL<=3.5&&H.RA>=3&&H.RA<=6,[H.RB,H.RL,H.RA]);
 const par={A:451.26,L:43.63,Lc:19.06,F:1,n:0.3};
 const R=await pg.evaluate(p=>{const H=HidroGiuh.horton(rivNet(),'pjg');return [1,1.5,2.5].map(v=>HidroGiuh.hitung(H,v,p))},par);
 const ex=v=>{const tp=0.44*H.LO/v*Math.pow(H.RB/H.RA,0.55)*Math.pow(H.RL,-0.38),qp=1.31*Math.pow(H.RL,0.43)*v/H.LO;return {tp,qp,Ct:tp/Math.pow(par.L*par.Lc,0.3),Cp:qp*par.A/3.6*tp/(0.278*par.A)}};
 cek('tp, qp, Ct, Cp sesuai rumus Rodríguez-Iturbe & Valdés (hitung ulang independen)',R.every(r=>{const e=ex(r.v);return ['tp','qp','Ct','Cp'].every(k=>Math.abs(r[k]-e[k])<1e-9*Math.max(1,Math.abs(e[k])))}),R);
 cek('Cp sama untuk semua v (tidak bergantung kecepatan)',R.every(r=>Math.abs(r.Cp-R[0].Cp)<1e-12),R.map(r=>r.Cp));
 cek('Cp dalam kisaran Snyder klasik 0,4–0,8',R[0].Cp>=0.4&&R[0].Cp<=0.8,R[0].Cp);
 cek('makin cepat v, makin kecil Ct dan tp',R[0].Ct>R[1].Ct&&R[1].Ct>R[2].Ct,R.map(r=>r.Ct));
 cek('volume IUH segitiga-setara masuk akal: qp·tp ≈ 0,58·(RB/RA)^0,55·RL^0,05',Math.abs(R[1].qp*R[1].tp-0.5764*Math.pow(H.RB/H.RA,0.55)*Math.pow(H.RL,0.05))<1e-9);
 console.log('2. Luas per orde dari Sub-DAS dan DEM');
 const P=await pg.evaluate(()=>{const N=rivNet(),H=HidroGiuh.horton(N,'poly'),Au=HidroGiuh.horton(N);return {A:N.A,cara:H.cara,auto:Au.cara,RA:H.RA,RB:H.RB,per:H.per}});
 cek('tanpa DEM, otomatis memakai poligon Sub-DAS',P.auto==='poly'&&P.cara==='poly',P);
 cek('luas per orde naik dari hulu ke hilir; orde tertinggi 80–100% luas DAS',P.per.every((p,i)=>!i||p.A>P.per[i-1].A)&&P.per[P.per.length-1].A<=P.A*1.0001&&P.per[P.per.length-1].A>0.8*P.A,P);
 cek('RA dari Sub-DAS dalam kisaran alami 3–6',P.RA>=3&&P.RA<=6,P.RA);
 // DEM sintetis: elevasi = 2 m/km menyusuri sungai dari outlet + 30 m/km menjauhi sungai → aliran mengikuti jaringan sungai
 const dem=async(geser)=>pg.evaluate(g=>{const N=rivNet(),V=new Map(),key=v=>v[0].toFixed(6)+','+v[1].toFixed(6),kx=111.32*Math.cos(N.out.v[1]*Math.PI/180),ky=110.57,dd=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
  PG.rivers.forEach(r=>r.pts.forEach((v,j)=>{const k=key(v);if(!V.has(k))V.set(k,{v,n:[],d:Infinity});if(j){const a=V.get(key(r.pts[j-1])),b=V.get(k);a.n.push(b);b.n.push(a)}}));
  const o=V.get(key(N.out.v));o.d=0;const todo=[o];while(todo.length){todo.sort((a,b)=>a.d-b.d);const a=todo.shift();a.n.forEach(b=>{const d=a.d+dd(a.v,b.v);if(d<b.d){b.d=d;todo.push(b)}})}
  const pts=[...V.values()];let w=1e9,s=1e9,e=-1e9,n=-1e9;PG.polys.forEach(p=>p.rings.forEach(r=>r.forEach(v=>{w=Math.min(w,v[0]);e=Math.max(e,v[0]);s=Math.min(s,v[1]);n=Math.max(n,v[1])})));
  const nx=220,ny=Math.round(nx*(n-s)*ky/((e-w)*kx)),z=new Float32Array(nx*ny);
  for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const q=[w+(c+.5)*(e-w)/nx-g,n-(r+.5)*(n-s)/ny];let b=null,bd=Infinity;for(const p of pts){const d=dd(p.v,q);if(d<bd){bd=d;b=p}}z[r*nx+c]=2*b.d+30*bd}
  PG.dem={w:w+g,s,e:e+g,n,nx,ny,z,url:null,name:'sintetis'+g,info:'DEM sintetis'};demMask();PG.dem.url=demImg();pgRender();return {nx,ny}},geser);
 await dem(0);await sleep(400);
 
 const Dm=await pg.evaluate(()=>{const N=rivNet(),H=HidroGiuh.horton(N),Q=HidroGiuh.akumulasi(PG.dem);return {A:N.A,cara:H.cara,cat:H.cat,RA:H.RA,per:H.per,sel:Q.cellA}});
 cek('dengan DEM, otomatis memakai akumulasi aliran DEM',Dm.cara==='dem',Dm);
 cek('luas yang mengalir ke sungai (DEM) sejalan dengan batas DAS (±15%)',Math.abs(Dm.cat.Ad/Dm.A-1)<0.15,Dm.cat);
 cek('luas per orde dari DEM naik dari hulu ke hilir',Dm.per.every((p,i)=>!i||p.A>Dm.per[i-1].A),Dm.per.map(p=>p.A));
 cek('RA dari DEM masuk akal (2–7)',Dm.RA>=2&&Dm.RA<=7,{RA:Dm.RA,per:Dm.per,poly:P.per});
 await pg.click('#bnav button:has-text("DAS")');// kartu dipasang ulang 60 ms sesudah tab DAS digambar ulang (menyusul impor DEM): tunggu gambar ulang selesai
 await sleep(2500);await pg.waitForSelector('#giuhbox table',{state:'attached',timeout:20000});
 const kt=await pg.$eval('#giuhbox',e=>e.textContent);
 cek('kartu GIUH ada di tab DAS, sebagai kartu pilihan terakhir (3.6)',await pg.evaluate(()=>{const g=document.getElementById('giuhbox');return !!g&&!!g.closest('#p6')&&g.querySelector('h2 .stn').textContent==='3.6'&&document.querySelector('#p6 .card:last-of-type')===g}),await pg.evaluate(()=>[...document.getElementById('p6').children].map(e=>e.id||e.className+':'+(e.querySelector('h2')||{}).textContent)));
 cek('kartu menyebut sumber DEM, jumlah ruas, dan Sub-DAS (ikut data impor)',/Luas tiap sungai dari DEM/.test(kt)&&/16 ruas sungai/.test(kt)&&/17 Sub-DAS/.test(kt),kt.slice(0,400));
 await pg.$eval('#giuhbox',e=>e.scrollIntoView());await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/giuh_dem.png')});
 await dem(0.4);await sleep(500);
 const kt2=await pg.$eval('#giuhbox',e=>e.textContent);
 cek('DEM bergeser (tidak sejalan): kembali ke Sub-DAS dengan peringatan',/Luas tiap sungai dari poligon Sub-DAS/.test(kt2)&&/DEM tidak digunakan/.test(kt2),kt2.slice(0,500));
 await pg.evaluate(()=>{PG.dem=null;pgRender()});await sleep(400);
 cek('DEM dihapus: kartu dihitung ulang otomatis (Sub-DAS)',/poligon Sub-DAS/.test(await pg.$eval('#giuhbox',e=>e.textContent))&&!/DEM tidak digunakan/.test(await pg.$eval('#giuhbox',e=>e.textContent)));
 console.log('2b. Tampilan');
 await pg.click('#bnav button:has-text("Hidrograf")');await sleep(800);
 await pg.evaluate(()=>{const b=document.getElementById('ctbox');b.open=true});
 cek('tabel koefisien Snyder: tautan ke GIUH di tab DAS',!!(await pg.$('#ctbox [data-giuhtab]'))&&!(await pg.$('#ctbox #giuhbox')));
 await pg.$eval('#ctbox [data-giuhtab]',b=>b.click());await sleep(900);
 cek('tombol Buka GIUH pindah ke tab DAS',await pg.evaluate(()=>{const g=document.getElementById('giuhbox');return !!g&&!document.getElementById('p6').classList.contains('hid')&&g.getBoundingClientRect().top<innerHeight}),await pg.evaluate(()=>({hid:document.getElementById('p6').className,top:document.getElementById('giuhbox').getBoundingClientRect().top,nv:!!document.querySelector('#nv button[data-i="6"]')})));
 cek('kartu GIUH dengan 3 baris v',await pg.$$eval('#giuhbox [data-giuh]',b=>b.length)===3);
 await pg.fill('#gV','2');await pg.dispatchEvent('#gV','change');await sleep(300);cek('isian v sendiri menambah baris',await pg.$$eval('#giuhbox [data-giuh]',b=>b.length)===4);
 await pg.$eval('#giuhbox',e=>e.scrollIntoView());await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/giuh_kartu.png')});
 const ctAw=await pg.$eval('#iCt',e=>e.value);await pg.click('#giuhbox tr:nth-child(3) [data-giuh]');await sleep(600);
 const v=await pg.evaluate(()=>[+document.getElementById('iCt').value,+document.getElementById('iCp').value]);const Rp=await pg.evaluate(p=>{const H=HidroGiuh.horton(rivNet());return [1,1.5,2.5].map(v=>HidroGiuh.hitung(H,v,p))},await pg.evaluate(()=>({A:+document.getElementById('iA').value,L:+document.getElementById('iL').value,Lc:+document.getElementById('iLc').value,F:+document.getElementById('iF').value,n:+document.getElementById('iN').value})));
 cek('tombol Pakai (sedang) mengisi Ct dan Cp',Math.abs(v[0]-+Rp[1].Ct.toFixed(2))<1e-9&&Math.abs(v[1]-+Rp[1].Cp.toFixed(2))<1e-9,{v,aw:ctAw,Rp});
 cek('hidrograf dihitung ulang dengan Ct baru (LAST.Ct)',await pg.evaluate(c=>typeof LAST!=='undefined'&&Math.abs(LAST.Ct-c)<1e-9,v[0]));
 cek('pesan konfirmasi Pakai tampil',/^Ct [\d.,]+ dan Cp [\d.,]+ digunakan di tab 5\.$/.test(await pg.$eval('#giuhmsg',e=>e.textContent)));
 await pg.evaluate(()=>{const a=document.getElementById('iA');a.value=(+a.value*1.2).toFixed(2);a.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(400);
 cek('A di Parameter DAS diubah: kartu dihitung ulang dan memberi peringatan beda',/Parameter DAS berbeda dengan hasil peta/.test(await pg.$eval('#giuhbox',e=>e.textContent)));
 cek('tanpa galat JS',!pg.err.length,pg.err);
 console.log('3. English');const en=await buka('en');await en.click('#bnav button[data-tab="'+(await pg.$eval('#bnav button:has-text("DAS")',b=>b.dataset.tab))+'"]');await sleep(800);await en.waitForSelector('#giuhbox table',{timeout:5000,state:'attached'});await sleep(800);
 const tx=await en.evaluate(()=>[...document.querySelectorAll('#giuhbox')].map(e=>e.textContent).join(' '));const nbox=await en.evaluate(()=>document.querySelectorAll('#giuhbox').length);cek('kartu GIUH diterjemahkan (tanpa sisa kata Indonesia)',/Ct and Cp without discharge data/.test(tx)&&/How to read/.test(tx)&&!/(sungai|kecepatan|Cara membaca|Catatan|lambat|sedang|cepat|Luas|dipakai|digunakan|Tombol|Pakai|Gunakan)/i.test(tx),{nbox,tx:tx.slice(0,600)});
 await en.$eval('#giuhbox',e=>e.scrollIntoView());await sleep(300);await en.screenshot({path:(require('./folder').TMP+'/pt/giuh_kartu_en.png')});
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
