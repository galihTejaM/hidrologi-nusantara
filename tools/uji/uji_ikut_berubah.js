// Uji hasil ikut berubah: setiap isian yang memengaruhi Qp harus langsung memberi angka yang sama dengan hitungan dari keadaan bersih
// (tembolok HSS dikosongkan, baris sub-DAS dibuat ulang), dan kartu lain memakai aturan yang sama dengan tab 5.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_ikut_berubah.js
// UJI_CPU=5 memperlambat CPU pada bagian simpan dan buka lagi (meniru mesin lambat)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,500))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',w=1300)=>{const c=await br.newContext({viewport:{width:w,height:900}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},bhs);
  await c.addInitScript(()=>{window.ubah=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
   window.qp=()=>[LAST.mS,LAST.mN,LAST.mI,LAST.mK];window.bersih=()=>{SDU.clear();SB.rows=null;calc();return qp()};window.tungguQ=()=>new Promise(r=>setTimeout(r,700));
   window.qpKartu=()=>{const t=document.createElement('div');t.innerHTML=sbCard();const r=[...t.querySelectorAll('table tr')].pop();return +r.cells[r.cells.length-2].textContent.replace(/\./g,'').replace(',','.')}});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd,null,{timeout:90000});await sleep(2500);
  return pg};
 const sama=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=1e-9*Math.abs(b[i]));
 // ubah isian, bandingkan hasil langsung dengan hasil bersih, lalu kembalikan
 const ikut=(pg,id,v)=>pg.evaluate(async([id,v])=>{const old=document.getElementById(id).value,a0=qp();ubah(id,v);await tungguQ();const a=qp(),b=bersih();ubah(id,old);await tungguQ();return{a0,a,b,balik:qp()}},[id,v]);

 // berjalan bersamaan dengan bagian lain, di halaman sendiri
 const simpan=(async()=>{const pg=await buka();const kend=+process.env.UJI_CPU||1;if(kend>1)await (await pg.context().newCDPSession(pg)).send('Emulation.setCPUThrottlingRate',{rate:kend});
  // siap = pekerjaan terbuka dan pemulihan isian selesai (tidak ada penanda memuat selama 2,5 dtk); isian yang diubah sebelum itu tertimpa pemulihan
  const siap=()=>pg.waitForFunction(()=>{const k=document.documentElement.classList,sibuk=typeof LAST==='undefined'||!LAST||!LAST.sd||!window.HidroProyek||!HidroProyek.current()||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');
   if(sibuk){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2500},null,{timeout:90000,polling:100});
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji ikut berubah',meta:{data:'contoh'}})})]);await sleep(1500);await siap();
  // S DAS diubah, lalu L sub-DAS pertama diketik lewat tabel
  const a=await pg.evaluate(async()=>{const e=document.querySelector('#sbbox [data-sb="0"][data-k="Lr"]');e.value='33';e.dispatchEvent(new Event('change',{bubbles:true}));ubah('iS','0.015');await tungguQ();await HidroProyek.save();return{q:qp(),S:SB.rows.map(r=>r.sS+r.S),Lr:SB.rows[0].Lr}}).catch(e=>({galat:e.message}));
  await pg.reload();await sleep(1500);await siap();
  const b=await pg.evaluate(async()=>{const o={q:qp(),S:SB.rows.map(r=>r.sS+r.S),Lr:SB.rows[0].Lr};const e=document.getElementById('iS');e.value='0.02';e.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,800));o.S2=SB.rows.filter(r=>r.sS==='DAS').map(r=>r.S);return o});
  cek('simpan: hasil dan isian kembali sama setelah dibuka lagi',!a.galat&&Math.abs(a.q[0]-518.94)>1&&sama(a.q,b.q)&&a.S.join()===b.S.join()&&a.Lr===33&&b.Lr===33,{a,b});
  cek('simpan: sesudah dibuka lagi, baris turunan tetap ikut S DAS',b.S2.length>0&&b.S2.every(v=>v===0.02),b.S2)})();
 const bahasa=(async()=>{for(const b of ['en','zh','ja']){const p=await buka(b,360);const t=await p.evaluate(async()=>{PG.rivers=[];RIV=null;bersih();await tungguQ();await tungguQ();const e=document.querySelector('#out .sdlr');return e&&e.textContent});cek('peringatan diterjemahkan: '+b,t&&!/Jarak alur|Banjir dijumlahkan|Lengkapi jaringan|Sungai dan/.test(t),t)}})();
 const pg=await buka();const awal=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);
 console.log('1. Isian tambahan rumus tc (Kerby, NRCS kecepatan)');
 for(const [tc,L] of [['vel',[['iChN','0.08'],['iChR','2'],['iShL','60'],['iShN','0.2'],['iScL','600']]],['kerby',[['iKbL','200'],['iKbN','0.8']]]]){
  await pg.evaluate(async t=>{ubah('iTc',t);await tungguQ()},tc);
  for(const [id,v] of L){const r=await ikut(pg,id,v);cek(`${tc}: ${id} = ${v} langsung mengubah Qp sub-DAS`,sama(r.a,r.b)&&Math.abs(r.a[0]-r.a0[0])>0.1&&sama(r.balik,r.a0),r)}}
 await pg.evaluate(async()=>{ubah('iTc','kir');await tungguQ()});

 console.log('2. Baris sub-DAS turunan nilai DAS ikut L, Lc, S DAS');
 {const r=await ikut(pg,'iS','0.01942');cek('S DAS ×2: baris "S DAS" ikut, Qp SCS berubah',sama(r.a,r.b)&&Math.abs(r.a[0]-r.a0[0])>1,r)}
 const sk=await pg.evaluate(async()=>{const riv=PG.rivers;PG.rivers=[];RIV=null;bersih();const out={skala:SB.rows.every(r=>r.sL==='skala')};
  ubah('iL','65.4');ubah('iLc','28.6');await tungguQ();out.a=qp();out.b=bersih();
  SB.rows[0].L=20;SB.rows[0].ed={L:true};ubah('iL','50');await tungguQ();out.ketik=SB.rows[0].L;out.lain=SB.rows[1].L;out.harus=+(50*SB.rows[1].rA).toFixed(2);
  out.warn=sbAlurHtml(SB.rows)!==''&&!!document.querySelector('#out .sdlr')&&!!document.querySelector('#sbbox .sdlr');ubah('iL','43.63');ubah('iLc','19.06');PG.rivers=riv;RIV=null;await tungguQ();bersih();out.pulih=!document.querySelector('#out .sdlr');return out});
 cek('tanpa sungai: L dan Lc baris skala √A ikut nilai DAS',sk.skala&&sama(sk.a,sk.b),sk);
 cek('nilai L yang diketik pengguna tidak tertimpa',sk.ketik===20&&sk.lain===sk.harus,sk);
 console.log('3. Peringatan jarak alur');
 cek('muncul di tab 5 dan kartu Model sub-DAS bila semua Lr = 0, hilang bila ada sungai',sk.warn&&sk.pulih,sk);

 console.log('4. CN untuk PMF dan cara Muskingum sama di semua kartu');
 for(const pa of ['2','3']){const r=await pg.evaluate(async pa=>{ubah('iT','pmf');ubah('iPa',pa);await tungguQ();const D=HidroHms.data();return{q:LAST.mS,k:qpKartu(),cn:D.sub.map(s=>s.cn),sd:LAST.sd.sub.map(s=>s.cn)}},pa);
  cek(`#iPa = ${pa}: kartu Model sub-DAS dan HEC-HMS sama dengan tab 5`,Math.abs(r.q-r.k)<0.06&&r.cn.every((v,i)=>Math.abs(v-r.sd[i])<1e-9),r)}
 const mc=await pg.evaluate(async()=>{ubah('iT','1');SB.m='mc';calc();await tungguQ();const D=HidroHms.data(),d=LAST.sd.q.S.det,r={K:D.sub.map(s=>s.K),X:D.sub.map(s=>s.X),dK:d.map(x=>x.K),dX:d.map(x=>x.X),v:SB.rows.map(r=>r.Lr/(3.6*SB.v))};SB.m='v';calc();await tungguQ();return r});
 cek('Muskingum-Cunge: K dan X HEC-HMS = model sub-DAS',mc.K.every((v,i)=>Math.abs(v-mc.dK[i])<1e-9&&Math.abs(mc.X[i]-mc.dX[i])<1e-9)&&mc.K.some((v,i)=>Math.abs(v-mc.v[i])>0.1),mc);

 console.log('5. Reduksi hujan durasi < 24 jam dan kappa');
 await pg.evaluate(async()=>{ubah('iTd','12');await tungguQ()});{const r=await ikut(pg,'iRd','wmo');cek('reduksi WMO langsung mengubah Qp',sama(r.a,r.b)&&r.a[0]<r.a0[0]*0.98,r)}
 await pg.evaluate(async()=>{ubah('iTd','6');await tungguQ()});
 const kp=await pg.evaluate(async()=>{const t=()=>['arfbox','fqbox','ptbox','cibox','idfbox'].map(i=>{const k=document.getElementById(i).cloneNode(true);k.querySelectorAll('svg,input,select,button').forEach(x=>x.remove());return k.textContent.replace(/\s+/g,' ')});ubah('iM','gevK');await tungguQ();const a0=t();ubah('kap','0.3');await tungguQ();await tungguQ();const a=t();refreshAll();await tungguQ();const b=t();ubah('kap','0.15');ubah('iM','gev');await tungguQ();return{beda:a.map((x,i)=>x!==a0[i]),sama:a.map((x,i)=>x===b[i])}});
 cek('kappa: kartu ARF, kurva frekuensi, titik GPM, selang kepercayaan, dan IDF ikut berubah',kp.beda.every(Boolean)&&kp.sama.every(Boolean),kp);

 const akhir=await pg.evaluate(()=>{ubah('iT','1');bersih();return[LAST.mS,LAST.lump.mS]});
 cek('Qp Way Apu T2 tetap 518,9 dan 636,7 m³/s',sama(akhir,awal)&&Math.abs(awal[0]-518.94)<0.05&&Math.abs(awal[1]-636.74)<0.05,{awal,akhir});
 await Promise.all([simpan,bahasa]);
 cek('tidak ada galat JavaScript',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
