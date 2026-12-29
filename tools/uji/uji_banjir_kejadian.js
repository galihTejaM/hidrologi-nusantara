// Uji kartu Banjir kejadian nyata (tab 5): hujan jam-jaman satu kejadian → hidrograf.
// 1. hujan rencana tab 5 dimasukkan sebagai kejadian = Qp dan seluruh hidrograf tab 5 (4 HSS, sub-DAS dan DAS utuh, aliran dasar konstan dan resesi)
// 2. DAS utuh dengan dua kelompok hujan: hitungan terpisah di berkas ini (SCS-CN + HSS SCS segitiga, NEH-4) untuk AMC I, II, III
// 3. waktu setempat dan UTC, 30 menit → per jam, bobot titik, data hilang, koreksi bias, batas rentang
// 4. alur di HP 360 px: berkas jam-jaman, pengambilan otomatis (server tiruan), galat, simpan-pulihkan, hapus
// 5. 4 bahasa, terang/gelap, laptop, pekerjaan kosong; angka kunci 518,9 dan 636,7 m³/s tetap
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_banjir_kejadian.js
const {chromium}=require('playwright');const {TMP}=require('./folder');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const rel=(a,b)=>Math.abs(a/b-1),URL_='http://127.0.0.1:8790/index.html';
// dua badai buatan: 27 Jul 2012 (berpuncak dua) dan 10 Agu 2012 (lebih sedikit, lebih lebat); jam setempat
const DUA=(()=>{const P=new Array(72).fill(0);[8,16,28,18,6].forEach((v,i)=>P[10+i]=v);[6,12,22,30,16,7].forEach((v,i)=>P[26+i]=v);return P})();
const LEBAT=(()=>{const P=new Array(48).fill(0);[10,48,38,9].forEach((v,i)=>P[14+i]=v);return P})();
const csv=()=>{const a=Date.UTC(2012,6,20),L=['waktu,hujan'];for(let i=0;i<30*24;i++){const j=i-7*24,k=i-21*24,v=j>=0&&j<72?DUA[j]:k>=0&&k<48?LEBAT[k]:0;L.push(new Date(a+i*36e5).toISOString().slice(0,16).replace('T',' ')+','+v)}return L.join('\n')};
(async()=>{const br=await chromium.launch(),berkas=TMP+'/uji-hujan-jam.csv';fs.writeFileSync(berkas,csv());
 const buat=async(lb,ww,tema,contoh)=>{const c=await br.newContext(Object.assign({viewport:{width:ww,height:ww<500?780:900}},ww<500?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(([lb,tm,ct])=>{if(ct)sessionStorage.setItem('hidro-contoh','1');localStorage.setItem('hidro-bahasa',lb);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-tema',tm==='dark'?'gelap':'terang')},[lb,tema,!!contoh]);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))pg.err.push(m.text())});pg.on('dialog',d=>d.accept());return pg};
 const siap=async(pg,kosong)=>{await pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&!LAST)||!document.getElementById('bkbox')||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},!!kosong,{timeout:120000})};
 const ke6=async pg=>{await pg.evaluate(()=>{document.querySelector('#nv button[data-i="11"]').click()});await sleep(700);await pg.evaluate(()=>{const h=document.querySelector('#bkbox.min>h2');if(h)h.click()});await sleep(700)};
 const baru=async(pg,meta)=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji kejadian',meta:m})},meta)]);await sleep(1500);await siap(pg,meta.awal==='kosong')};
 const impor=async pg=>{await pg.setInputFiles('#hrf',berkas);await pg.waitForFunction(()=>HR.ser&&HR.nraw===720,null,{timeout:20000});await sleep(500)};
 const isi=async(pg,m,s)=>{await pg.selectOption('#bksrc','berkas');await pg.fill('#bkm',m);await pg.fill('#bks',s);await pg.evaluate(()=>document.getElementById('bks').dispatchEvent(new Event('change',{bubbles:true})));await sleep(200);await pg.click('#bkadd');await sleep(700)};
 const pg=await buat('id',360,'light');await pg.goto(URL_);await siap(pg);await baru(pg,{data:'contoh',tz:'WIT'});await ke6(pg);
 const kunci=()=>pg.evaluate(()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump&&LAST.lump.mS,qAll(LAST)])),K0=await kunci();
 {const q=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);cek('Qp Way Apu 518,9 dan 636,7 m³/s',Math.abs(q[0]-518.9)<.05&&Math.abs(q[1]-636.7)<.05,q)}

 console.log('1. Hujan rencana sebagai kejadian = tab 5');
 const A=await pg.evaluate(()=>{const o=[],e=i=>document.getElementById(i),b0=[e('iQbM').value,e('iQb').value],on=PG.polys.map(p=>p.on);
  const uji=nm=>['S','N','I','K'].forEach(k=>{const P=hyCalc(LAST.P24,LAST.Td,LAST.hy,LAST.CN,LAST.Tk).H.map(h=>h.P),h=HidroKejadian.hitung(LAST,k,P,'normal'),q=LAST['q'+k];o.push({nm:nm+' '+k,a:h.qp,b:LAST['m'+k],t:h.tp===LAST['t'+k],d:Math.max(...q.map((v,i)=>Math.abs(v-(h.q[i]??v))))})});
  uji('sub-DAS');e('iQbM').value='rec';e('iQb').value=20;calc();uji('sub-DAS resesi');PG.polys.forEach(p=>p.on=false);calc();uji('DAS utuh resesi');[e('iQbM').value,e('iQb').value]=b0;calc();uji('DAS utuh');PG.polys.forEach((p,i)=>p.on=on[i]);calc();return o});
 A.forEach(x=>cek(`${x.nm}: ${x.a.toFixed(3)} = tab 5 ${x.b.toFixed(3)} m³/s`,rel(x.a,x.b)<1e-12&&x.t&&x.d<1e-6,x));cek('angka tab 5 kembali sama',await kunci()===K0);

 console.log('2. Dua kelompok hujan, DAS utuh vs hitungan terpisah');
 const B=await pg.evaluate(P=>{const on=PG.polys.map(p=>p.on);PG.polys.forEach(p=>p.on=false);calc();const o={A:LAST.A,CN:LAST.CN,tc:LAST.tc,Qb:LAST.Qb,lam:LAST.Ia/LAST.Sx,h:['kering','normal','basah'].map(t=>{const h=HidroKejadian.hitung(LAST,'S',P,t);return{t,qp:h.qp,tp:h.tp,Pe:h.Pe,vol:h.vol,pk:h.pk}})};PG.polys.forEach((p,i)=>p.on=on[i]);calc();return o},DUA);
 for(const x of B.h){const c=B.CN,CN=x.t==='kering'?4.2*c/(10-.058*c):x.t==='basah'?23*c/(10+.13*c):c,S=25400/CN-254,Ia=B.lam*S;let s=0,p0=0;const pe=DUA.map(p=>{s+=p;const e=s>Ia?(s-Ia)**2/(s-Ia+S):0,d=e-p0;p0=e;return d});
  const Tp=.5+.6*B.tc,Qu=.208*B.A/Tp,Tb=2.67*Tp,u=[];for(let t=0;t<Tb+1;t++)u.push(t>=Tb?0:t<=Tp?Qu*t/Tp:Qu*(Tb-t)/(Tb-Tp));const j=1000*B.A/3600/u.reduce((a,v)=>a+v,0),q=[];pe.forEach((e,i)=>u.forEach((v,k)=>q[i+k]=(q[i+k]||0)+e*v*j));const qp=Math.max(...q)+B.Qb;
  cek(`tanah ${x.t}: Qp ${x.qp.toFixed(2)} vs ${qp.toFixed(2)} m³/s, Pe ${x.Pe.toFixed(2)} vs ${p0.toFixed(2)} mm, volume = Pe·A`,rel(x.qp,qp)<1e-6&&rel(x.Pe,p0)<1e-9&&rel(x.vol,p0*B.A/1000)<1e-6&&x.tp===q.indexOf(Math.max(...q)),x)}
 cek('berpuncak dua, puncak kedua lebih besar',B.h[1].pk.length===2&&B.h[1].pk[1].q>B.h[1].pk[0].q,B.h[1].pk);

 console.log('3. Waktu, bobot, data hilang, koreksi bias');
 const C=await pg.evaluate(()=>{const K=HidroKejadian,e={m:'2012-07-27',s:'2012-07-28',z:9},n=K.banyakJam(e),v=Array.from({length:2*n},(_,i)=>i);v[5]=null;const j=K.perJam(v,n);
  const w=K.wilayah({...e,p:{a:new Array(n).fill(2),b:new Array(n).fill(6).map((x,i)=>i===3?null:x),c:new Array(n).fill(99)}},x=>({a:1,b:3,c:0})[x]),h=K.wilayah({...e,p:{a:new Array(n).fill(1).map((x,i)=>i<4?null:x)}},()=>1);
  const hari=[];const k=K.koreksi(e,new Array(n).fill(1),(d,s)=>{hari.push([K.iso(d),s]);return d===Date.UTC(2012,6,27)?2:1});
  return{n,u:new Date(K.utc(e,0)).toISOString(),j:j.slice(0,4),w:w.P.slice(2,5),wh:w.hilang,h:[h.P[0],h.P[5],h.hilang],k:[k[8],k[9],k[32],k[33]],hari,
   s:[K.periksa('','2012-01-01'),K.periksa('2012-02-30','2012-03-01'),K.periksa('2012-01-05','2012-01-01'),K.periksa('2012-01-01','2012-01-11'),K.periksa('2012-01-01','2012-01-10')],b:K.berlawanan([{hujan:210,qp:236},{hujan:165,qp:302}])}});
 cek('0.00 WIT 27 Juli = 15.00 UTC 26 Juli; 2 hari = 48 jam',C.u==='2012-07-26T15:00:00.000Z'&&C.n===48,C);
 cek('30 menit (mm/jam) → mm per jam; satu data hilang = jam itu hilang',JSON.stringify(C.j)==='[0.5,2.5,null,6.5]',C.j);
 cek('bobot titik: (2+3·6)/4 = 5; titik hilang dikeluarkan; bobot 0 tidak ikut',C.w[0]===5&&C.w[1]===2&&C.w[2]===5&&C.wh===0,C.w);
 cek('jam tanpa data dihitung dan dianggap 0',C.h[0]===0&&C.h[1]===1&&C.h[2]===4,C.h);
 cek('koefisien bias mengikuti hari UTC (berganti jam 9.00 WIT)',JSON.stringify(C.k)==='[1,2,2,1]'&&C.hari.map(x=>x[1]).join()==='9,24,15',C);
 cek('rentang salah ditolak, 10 hari diterima',C.s.slice(0,4).every(Boolean)&&C.s[4]==='',C.s);
 const LK=await pg.evaluate(()=>{const K=HidroKejadian,d=s=>K.tgl(s),A=[...getA()],a=d('2010-01-01'),b=d('2015-12-31');
  // pembanding: berulang ambil hari terbesar, lalu buang hari yang berjarak ≤ 3 hari
  let S=A.filter(x=>x[0]>=a&&x[0]<=b);const h=[];while(h.length<6){const m=S.reduce((p,x)=>x[1]>p[1]?x:p);h.push(m);S=S.filter(x=>Math.abs(x[0]-m[0])>3*864e5)}
  const T=[100,2,5],q=[200,80,120];return{x:K.langka(A,a,b,6),h,t:[79.9,80,119,120,199,200].map(v=>K.kalaUlang(v,q,T)),n:K.kalaUlang(5,[NaN],[2]),k:K.langka(A,d('1990-01-01'),d('1990-12-31'),6).length}});
 cek('hujan langka pada rentang = pencarian terpisah',LK.x.length===6&&JSON.stringify(LK.x)===JSON.stringify(LK.h)&&LK.k===0,LK);
 cek('kala ulang = letak di antara hujan rencana',LK.t.join('|')==='< 2|2–5|2–5|5–100|5–100|> 100'&&LK.n==='',LK.t);
 cek('contoh gambar: hujan 165 vs 210 mm (−21%), puncak 302 vs 236 (+28%)',Math.round(C.b.dP)===21&&Math.round(C.b.dQ)===28,C.b);

 console.log('4. Alur di HP 360 px');
 const T0=await pg.evaluate(()=>({r:document.getElementById('bkres').textContent,s:document.querySelectorAll('[data-bktgl]').length,d:document.getElementById('bkadd').disabled,k:document.getElementById('bksk').textContent,no:document.querySelector('#bkbox .stn').textContent,norc:document.getElementById('bkbox').classList.contains('norc')}));
 cek('kartu 6.3, kosong, 6 saran hujan langka, tidak masuk laporan',T0.no==='6.3'&&/Belum ada kejadian/.test(T0.r)&&T0.s===6&&T0.norc,T0);
 cek('tanpa alamat server: tombol mati dan diberi keterangan',T0.d&&/belum aktif/.test(T0.k)||await pg.evaluate(()=>HidroImerg.aktif()),T0);
 const cari=async(a,b)=>{await pg.fill('#bkm',a);await pg.fill('#bks',b);await pg.evaluate(()=>document.getElementById('bks').dispatchEvent(new Event('change',{bubbles:true})));await sleep(400);return pg.evaluate(()=>({b:[...document.querySelectorAll('[data-bktgl]')].map(x=>[x.dataset.bktgl,x.textContent]),t:document.getElementById('bksr').textContent,k:document.getElementById('bkadd').textContent}))};
 const c1=await cari('2010-01-01','2015-12-31');cek('rentang 2010–2015: enam hujan langka di dalamnya, lengkap dengan mm dan kala ulang',c1.b.length===6&&c1.b.every(x=>x[0]>='2010-01-01'&&x[0]<='2015-12-31'&&/ mm · T (< |> )?\d/.test(x[1])),c1);
 cek('rentang panjang: tombol mengambil yang paling langka',c1.k==='Ambil yang paling langka',c1.k);
 const c2=await cari('1990-01-01','1990-12-31'),c3=await cari('2012-07-27','2012-07-29');cek('rentang tanpa data: pesan jelas; rentang ≤ 10 hari diambil langsung',!c2.b.length&&/Tidak ada data/.test(c2.t)&&/1998/.test(c2.t)&&!c3.b.length&&!c3.t&&c3.k==='Ambil hujan dan hitung',[c2,c3]);
 const c4=await cari('','');cek('rentang kosong = seluruh data',c4.b.length===6&&/4 Jul 2024/.test(c4.b[0][1]),c4);console.log('   ',c4.b.map(x=>x[1]).join(' | '));
 await impor(pg);await ke6(pg);await isi(pg,'2012-07-27','2012-07-29');await isi(pg,'2012-08-10','2012-08-11');
 const baca=()=>pg.evaluate(()=>({k:[...document.querySelectorAll('#bkres .k b')].map(x=>x.textContent),t:[...document.querySelectorAll('#bkres .bktb tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent)),i:document.querySelector('#bkres .bkinti')?.textContent,g:document.querySelectorAll('#bkres svg.ch').length,e:document.getElementById('bkst').textContent}));
 const R1=await baca(),harap=await pg.evaluate(([a,b])=>[a,b].map(P=>HidroKejadian.hitung(LAST,'S',P,'normal').qp),[DUA,LEBAT]);
 cek('dua kejadian dari berkas: jumlah hujan dan Qp cocok',R1.t.length===2&&R1.t[0][2]==='169,0'&&R1.t[1][2]==='105,0'&&(await pg.evaluate(h=>h.map(v=>f(v,1)),harap)).every((v,i)=>v===R1.t[i][5]),[R1,harap]);
 cek('grafik hujan, debit, dan dua grafik batang',R1.g===4,R1.g);
 await pg.click('[data-bkpil="0"]');await sleep(400);const R2=await baca();cek('kejadian A dipilih: waktu puncak setempat',/2012,? \d\d\.\d\d WIT$/.test(R2.k[1]),R2.k);
 cek('kalimat hasil tampil',/puncak/i.test(R2.i||''),R2.i);
 const W=await pg.evaluate(()=>({s:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,t:[...document.querySelectorAll('#bkbox button')].filter(b=>b.offsetParent&&!b.closest('h2,.chtb')&&b.getBoundingClientRect().height<40).map(b=>b.textContent)}));cek('tanpa geser samping, tombol ≥ 40 px',W.s&&!W.t.length,W);
 await (await pg.$('#bkbox')).screenshot({path:TMP+'/uji-kejadian-hp.png'});
 await pg.selectOption('#bkah','basah');await sleep(500);const R3=await baca();cek('tanah basah menaikkan debit',R3.t[0][5]!==R2.t[0][5],[R2.t[0],R3.t[0]]);await pg.selectOption('#bkah','normal');await sleep(400);
 const hss=async k=>{await pg.evaluate(()=>document.querySelector('#nv button[data-i="2"]').click());await sleep(700);await pg.selectOption('#hssp',k);await sleep(1200);await ke6(pg)};await hss('N');const R4=await baca();cek('ikut HSS yang dipilih di tab 5',R4.t[0][5]===await pg.evaluate(P=>f(HidroKejadian.hitung(LAST,'N',P,'normal').qp,1),DUA),R4.t[0]);cek('nama HSS tampil di kartu',/HSS Snyder/.test(await pg.evaluate(()=>document.getElementById('bkres').textContent)));await hss('S');
 await isi(pg,'2010-01-01','2010-01-02');cek('tanggal di luar berkas: pesan jelas, tidak ditambahkan',/tidak memuat hujan/.test((await baca()).e)&&(await baca()).t.length===2);
 // server tiruan: laju 30 menit tetap 2 mm/jam di semua titik
 const minta=[];let mode='ok',laju=2;await pg.context().route('https://hujan.uji/hujan',async r=>{if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}});const d=r.request().postDataJSON();minta.push(d);const n=(Date.parse(d.selesai)-Date.parse(d.mulai))/18e5;
  await r.fulfill({status:mode==='ok'?200:mode==='habis'?429:502,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(mode==='ok'?{versi:'late',titik:d.titik.map(()=>new Array(n).fill(laju))}:{galat:'x'})})});
 await pg.evaluate(()=>{window.HIDRO_HUJAN={server:'https://hujan.uji'};window.__u=HidroCloud&&HidroCloud.user;window.HidroCloud=Object.assign({},window.HidroCloud,{user:()=>({getIdToken:async()=>'tiruan'})});const e=document.getElementById('bksrc');e.value='gpm';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(400);
 await cari('2020-01-01','2024-12-31');const tg=await pg.evaluate(()=>document.querySelector('[data-bktgl]').dataset.bktgl);
 mode='habis';await pg.click('#bkadd');await sleep(700);cek('batas harian: pesan jelas',/besok/.test((await baca()).e));mode='rusak';await pg.click('#bkadd');await sleep(700);cek('server gagal: pesan jelas, tidak ada angka palsu',/belum dapat diambil/.test((await baca()).e)&&(await baca()).t.length===2);
 mode='ok';minta.length=0;await pg.click('#bkadd');await sleep(1200);const R5=await baca();cek('otomatis: 72 jam × 2 mm = 144 mm, ditandai Late',R5.t.length===3&&R5.t[2][2]==='144,0'&&/Late/.test(R5.t[2][7]),R5.t[2]);
 // jawaban mengalir: persen mengikuti titik yang sudah terbaca
 const G=await pg.evaluate(async()=>{const asli=window.fetch,te=new TextEncoder(),j=t=>new Promise(r=>setTimeout(r,t)),lihat=()=>{const e=document.getElementById('bkst'),q=s=>e.querySelector(s);return q('.bkmj')?[q('.bkth').textContent,q('.bkpc').textContent,q('.bkbar').classList.contains('jalan'),q('.bkbar').getAttribute('aria-valuenow'),!!q('.bkptr')]:null},o=[];
  window.fetch=async(u,q)=>{if(!String(u).includes('hujan.uji'))return asli(u,q);const d=JSON.parse(q.body),n=(Date.parse(d.selesai)-Date.parse(d.mulai))/18e5;return new Response(new ReadableStream({async start(c){const w=x=>c.enqueue(te.encode(x));await j(1200);o.push(lihat());w('{"selesai":2,"jum');await j(50);w('lah":8}\n');await j(300);o.push(lihat());w('{"selesai":8,"jumlah":8}\n');await j(300);o.push(lihat());w('{"galat":"x"}\n');c.close()}}),{status:200})};
  const I=['bkm','bks'].map(i=>document.getElementById(i)),lm=I.map(e=>e.value);I[0].value='2020-03-01';I[1].value='2020-03-03';
  document.getElementById('bkadd').click();await j(2600);window.fetch=asli;o.push(lihat(),document.getElementById('bkst').textContent);I.forEach((e,i)=>e.value=lm[i]);I[1].dispatchEvent(new Event('change',{bubbles:true}));await j(300);return o});
 cek('ikon berputar dan waktu tunggu sebelum titik pertama terbaca',G[0]&&G[0][4]&&G[0][2]&&/^0:0[12]$/.test(G[0][1]),G);
 cek('persen dari titik yang terbaca: 2 dari 8 = 25%, 8 dari 8 = 100%',G[1]&&G[1][1]==='25%'&&/2 dari 8/.test(G[1][0])&&!G[1][2]&&G[1][3]==='25'&&G[2]&&G[2][1]==='100%',G);
 cek('aliran berakhir galat: pesan jelas, ikon berhenti',G[3]===null&&/belum dapat diambil/.test(G[4]),G);
 {const n=minta.length;await pg.click(`[data-bktgl="${tg}"]`);await sleep(500);const v=await baca(),w=await pg.evaluate(()=>[document.getElementById('bkm').value,document.getElementById('bks').value,document.querySelector('[data-bktgl][aria-pressed="true"]')?.dataset.bktgl]);cek('rentang pencarian tidak berubah, hujan yang sudah diambil ditandai dan tidak diambil dua kali',w.join()==='2020-01-01,2024-12-31,'+tg&&v.t.length===3&&minta.length===n&&/sudah ada/.test(v.e),[w,v.e])}
 cek('yang dikirim hanya koordinat dan waktu',minta.length>=1&&minta.every(d=>Object.keys(d).sort().join()==='alir,mulai,selesai,titik'&&/T15:00/.test(d.mulai)),minta[0]);
 // ambil ulang: hujan kejadian terpilih diganti, simpanan server dilewati; bila gagal hujan lama tetap
 laju=3;minta.length=0;await pg.click('[data-bkulang]');await sleep(1200);const U1=await baca();cek('ambil ulang: hujan kejadian C diganti (144 → 216 mm), yang lain tetap',U1.t.length===3&&U1.t[2][2]==='216,0'&&JSON.stringify(U1.t.slice(0,2))===JSON.stringify(R5.t.slice(0,2))&&/diambil ulang/.test(U1.e)&&minta.every(d=>d.segar===true),[U1.t,U1.e]);
 mode='rusak';await pg.click('[data-bkulang]');await sleep(900);const U2=await baca();cek('ambil ulang gagal: hujan lama tetap dipakai',JSON.stringify(U2.t)===JSON.stringify(U1.t)&&/tetap digunakan/.test(U2.e),U2.e);
 mode='ok';laju=2;await pg.click('[data-bkulang]');await sleep(1200);cek('ambil ulang mengembalikan angka semula',JSON.stringify((await baca()).t)===JSON.stringify(R5.t));
 await pg.click('[data-bkpil="0"]');await sleep(400);cek('kejadian dari berkas tidak punya tombol ambil ulang',await pg.evaluate(()=>!document.querySelector('[data-bkulang]')&&!!document.querySelector('[data-bkreset]')));await pg.click('[data-bkpil="2"]');await sleep(400);
 await pg.evaluate(()=>HidroProyek.save());await sleep(900);const F=await pg.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields);cek(`tersimpan di #bkdata (${(F['#bkdata']||'').length} huruf)`,JSON.parse(F['#bkdata']).e.length===3&&!Object.keys(F).some(k=>/bkpil|bkdel|bktgl/.test(k)),Object.keys(F).filter(k=>/bk/.test(k)));
 await pg.reload();await siap(pg);await sleep(1500);await ke6(pg);const R6=await baca();cek('dibuka lagi: kejadian dan angka sama tanpa internet',JSON.stringify(R6.t)===JSON.stringify(R5.t),[R6.t,R5.t]);cek('angka tab 5 tidak berubah',await kunci()===K0);
 await pg.click('[data-bkdel="2"]');await pg.click('#apdlg [data-apd="ok"]');await sleep(500);cek('kejadian dihapus',(await baca()).t.length===2);
 const cdp=await pg.context().newCDPSession(pg);for(const r of [4,6]){await cdp.send('Emulation.setCPUThrottlingRate',{rate:r});const ms=await pg.evaluate(P=>{const t=performance.now();for(let i=0;i<4;i++)HidroKejadian.hitung(LAST,'S',P,'normal');return performance.now()-t},DUA.concat(new Array(168).fill(.5)));cek(`hitung 4 kejadian 10 hari, CPU ${r}x: ${ms.toFixed(0)} ms (< 1000)`,ms<1000)}await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 const mut=await pg.evaluate(async()=>{await new Promise(r=>setTimeout(r,1500));const n=[];const m=new MutationObserver(x=>x.forEach(y=>n.push(y.target.id||y.target.className||y.target.tagName)));m.observe(document.getElementById('bkbox'),{childList:true,subtree:true});await new Promise(r=>setTimeout(r,2500));m.disconnect();return n});cek('tidak menggambar ulang saat diam',!mut.length,mut);
 await pg.click('[data-bkreset]');await pg.click('#apdlg [data-apd="ok"]');await sleep(600);cek('hapus semua: kartu kosong lagi',/Belum ada kejadian/.test(await pg.evaluate(()=>document.getElementById('bkres').textContent))&&!(await baca()).t.length);
 await pg.evaluate(()=>HidroProyek.save());await sleep(900);cek('hapus semua ikut tersimpan, Qp tab 5 tetap',await pg.evaluate(async()=>!JSON.parse((await HidroProyek.get(HidroProyek.current().id)).fields['#bkdata']).e.length)&&await kunci()===K0);
 cek('tanpa galat halaman',!pg.err.length,pg.err);await pg.context().close();

 console.log('5. Bahasa, tema, laptop, pekerjaan kosong');
 await Promise.all([['id',1366,'light'],['id',360,'dark'],['en',360,'dark'],['zh',360,'light'],['ja',1366,'dark']].map(async([lb,w,tm])=>{const q=await buat(lb,w,tm,true);await q.goto(URL_);await siap(q);await impor(q);await ke6(q);await isi(q,'2012-07-27','2012-07-29');await isi(q,'2012-08-10','2012-08-11');await isi(q,'2010-01-01','2010-01-02');await q.evaluate(()=>document.querySelectorAll('#bkbox details').forEach(d=>d.open=true));await sleep(800);
  const r=await q.evaluate(()=>{const b=document.getElementById('bkbox'),t=[],w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(!n.parentElement.closest('.notr')&&/\b(dan|yang|untuk|dari|jam|waktu|hujan|debit|kejadian|puncak|tidak|dengan|belum|tanah|berkas|hapus|tanggal|rata)\b/i.test(n.nodeValue))t.push(n.nodeValue.trim());
   const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),px=cs=>{cv.clearRect(0,0,1,1);cs.forEach(c=>{cv.fillStyle=c;cv.fillRect(0,0,1,1)});return[...cv.getImageData(0,0,1,1).data].slice(0,3)},lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   let mn=99,di='';b.querySelectorAll('p,li,span,td,th,b,label,summary,small,button,h3,.sub,.sm,.er').forEach(e=>{if(e.closest('.stn,:disabled')||!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const L=[];for(let x=e;x;x=x.parentElement){const k=getComputedStyle(x);if(k.backgroundImage!=='none'&&x!==b&&b.contains(x))return;L.unshift(k.backgroundColor)}const a=lum(px(['#fff',...L])),c=lum(px(['#fff',...L,getComputedStyle(e).color])),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);if(r<mn){mn=r;di=e.textContent.slice(0,40)}});
   return{t:[...new Set(t)],mn,di,s:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,n:b.querySelectorAll('.bktb tr').length,tpl:b.textContent.includes('${')}});
  if(lb!=='id')cek(`${lb}: tidak ada sisa teks Indonesia`,!r.t.length,r.t);cek(`${lb} ${w}px ${tm}: 2 kejadian, kontras terkecil ${r.mn.toFixed(2)} ≥ 4,5, tanpa geser samping`,r.n===3&&r.mn>=4.5&&r.s&&!r.tpl,r);cek(`${lb}: tanpa galat`,!q.err.length,q.err);
  const mj=await q.evaluate(async()=>{window.HIDRO_HUJAN={server:'https://hujan.uji'};window.HidroCloud=Object.assign({},window.HidroCloud,{user:()=>({getIdToken:async()=>'tiruan'})});const e=document.getElementById('bksrc');e.value='gpm';e.dispatchEvent(new Event('change',{bubbles:true}));const j=t=>new Promise(r=>setTimeout(r,t));window.fetch=async()=>{const te=new TextEncoder();return new Response(new ReadableStream({async start(c){await j(900);c.enqueue(te.encode('{"selesai":5,"jumlah":8}'+String.fromCharCode(10)))}}))};
   const t=()=>document.getElementById('bkst').textContent;document.getElementById('bkadd').click();await j(500);const a=t();await j(1200);return[a,t(),document.documentElement.scrollWidth<=document.documentElement.clientWidth+1]});
  cek(`${lb}: tulisan kemajuan`,mj[2]&&/63%/.test(mj[1])&&/5/.test(mj[1])&&(lb==='id'?/titik 5 dari 8/.test(mj[1]):!/Menghubungi|Mengambil|Biarkan/.test(mj.join())),mj);
  await (await q.$('#bkbox')).screenshot({path:`${TMP}/uji-kejadian-${lb}-${w}-${tm}.png`});await q.context().close()}));
 {const q=await buat('id',360,'light');await q.goto(URL_);await siap(q);await baru(q,{awal:'kosong'});await ke6(q);const r=await q.evaluate(()=>({s:document.querySelectorAll('[data-bktgl]').length,t:document.querySelectorAll('#bkres table').length,d:document.getElementById('bkdata').value}));cek('pekerjaan kosong: tanpa saran tanggal Way Apu dan tanpa angka',!r.s&&!r.t&&!r.d&&!q.err.length,[r,q.err]);await q.context().close()}
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
