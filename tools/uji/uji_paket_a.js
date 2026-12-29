// Uji Paket A dari kajian perangkat lunak pembanding (Des 2026): generator koreksi otomatis berperingkat,
// Uji metode hujan wilayah, pita selang kepercayaan di Kurva frekuensi, kartu Daftar cek analisa, terjemahan EN.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_paket_a.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
(async()=>{const br=await chromium.launch();
 const buat=async(lang)=>{const c=await br.newContext({viewport:{width:390,height:844}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route('**/tile.openstreetmap.org/**',r=>r.abort());
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
  const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2500);
  const buka=async p=>{await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await sleep(1300)};
  return{pg,err,buka,c}};
 const {pg,err,buka}=await buat('id');

 console.log('1. Generator koreksi otomatis (7 kandidat, 6 ukuran, jumlah peringkat)');
 await buka(4);await pg.evaluate(()=>document.querySelector('[data-gen]').click());await sleep(1800);
 const g=await pg.evaluate(()=>({meth:BC.meth,mode:BC.mode,best:GEN.best.id,rows:GEN.rows.map(c=>({id:c.id,sc:c.sc,rk:c.rk})),uk:GENUK.length,
  th:[...document.querySelectorAll('.bcp table tr:first-child th')].map(t=>t.textContent.trim()),pil:[...document.querySelectorAll('.bcp table tr')].filter(r=>/dipilih/.test(r.textContent)).map(r=>r.cells[0].textContent.trim())}));
 cek('7 kandidat termasuk rasio bulanan, MAE maks tahunan, dan QM',g.rows.map(r=>r.id).join()==='none,rasio,rasioM,mae,maeA,bin,qm',g.rows.map(r=>r.id));
 cek('jumlah peringkat = Σ 6 peringkat, tiap peringkat 1–7',g.uk===6&&g.rows.every(r=>Object.keys(r.rk).length===6&&r.sc===Object.values(r.rk).reduce((a,b)=>a+b,0)&&Object.values(r.rk).every(v=>v>=1&&v<=7)),g.rows);
 const mn=Math.min(...g.rows.map(r=>r.sc));
 cek('terpilih = jumlah peringkat terkecil, diterapkan ke BC',g.rows.find(r=>r.id===g.best).sc===mn&&(g.best!=='rasioM'||(g.meth==='rasio'&&g.mode==='monthly')),g);
 cek('Way Apu contoh: rasio bulanan terpilih dengan jumlah 14',g.best==='rasioM'&&mn===14,g.rows);
 cek('tabel: kolom 6 ukuran + jumlah peringkat, satu baris "dipilih"',g.th.length===9&&/Jumlah peringkat/.test(g.th[7])&&g.pil.length===1,g);

 console.log('2. Uji metode hujan wilayah');
 await buka(6);
 const h0=await pg.evaluate(()=>{const b=document.getElementById('hwbox'),h=[...document.querySelectorAll('#p6 h2')].map(x=>(x.querySelector('.stn')||{}).textContent+' '+(x.dataset.k||''));return{ada:!!b,h}});
 cek('uji metode hujan wilayah ada di lipatan kartu Hujan wilayah (3.4)',h0.ada&&await pg.evaluate(()=>document.getElementById('hwbox').closest('.card').querySelector('h2 .stn').textContent==='3.4'),h0.h);
 await pg.evaluate(()=>{const s=document.getElementById('pgm');s.value='aritmetik';s.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);
 await pg.evaluate(()=>document.querySelector('[data-hwuji]').click());await sleep(3500);
 const h1=await pg.evaluate(()=>{const U=HidroHW.get();return{U:U&&{pilih:U.pilih,cov:U.covMin,A:U.A.map(r=>r.m),B:U.B.map(r=>[r.m,r.sc]),ref:U.A[0]},btn:(document.querySelector('[data-hwpakai]')||{}).dataset,meth:PG.method}});
 cek('acuan sel grid, cakupan ≥ 95% → sel grid terpilih',h1.U&&h1.U.pilih==='grid'&&h1.U.cov>=0.95&&h1.U.A[0]==='grid',h1);
 cek('Thiessen tidak diuji karena grid teratur (sama dengan sel grid)',h1.U&&!h1.U.A.includes('thiessen'),h1.U&&h1.U.A);
 cek('uji tinggalkan-satu-titik: isohyet IDW lebih baik dari aritmetik',h1.U&&h1.U.B[0][0]==='isohyet'&&h1.U.B[0][1]<h1.U.B[1][1],h1.U&&h1.U.B);
 cek('R100 acuan sel grid 191,0 mm (Way Apu, GEV, tanpa koreksi)',h1.U&&Math.abs(h1.U.ref.r100-191)<0.15,h1.U&&h1.U.ref);
 cek('metode dipakai aritmetik → tombol Pakai sel grid muncul',h1.meth==='aritmetik'&&h1.btn&&h1.btn.hwpakai==='grid',h1);
 await pg.evaluate(()=>document.querySelector('[data-hwpakai]').click());await sleep(2000);
 const h2=await pg.evaluate(()=>({meth:PG.method,sel:document.getElementById('pgm').value,btn:!!document.querySelector('[data-hwpakai]'),tbl:!!document.querySelector('#hwbox table')}));
 cek('Pakai → PG.method grid, isian #pgm ikut, hasil uji tetap tampil',h2.meth==='grid'&&h2.sel==='grid'&&!h2.btn&&h2.tbl,h2);

 console.log('3. Pita selang kepercayaan di Kurva frekuensi');
 await buka(1);
 const q=await pg.evaluate(()=>{const b=document.getElementById('fqbox');return{ci:!!document.getElementById('fqci'),n:b.querySelectorAll('path[style*="#64748b"][stroke-dasharray="2 3"]').length,lbl:document.getElementById('fqci')&&document.getElementById('fqci').parentElement.textContent}});
 cek('centang selang kepercayaan + 2 garis putus batas bawah/atas',q.ci&&q.n===2&&/Selang kepercayaan 90%/.test(q.lbl),q);
 const ci=await pg.evaluate(()=>{const S=ciBoot(document.getElementById('iM').value),i=R.T.indexOf(100);return[ciPct(S[i],.05),pq(document.getElementById('iM').value,i),ciPct(S[i],.95)]});
 cek('R100 taksiran berada di dalam selang',ci[0]<ci[1]&&ci[1]<ci[2],ci);
 await pg.evaluate(()=>{const e=document.getElementById('fqci');e.click()});await sleep(500);
 cek('hapus centang → garis selang hilang',await pg.evaluate(()=>document.getElementById('fqbox').querySelectorAll('path[style*="#64748b"]').length===0&&!document.getElementById('fqci').checked));
 await pg.evaluate(()=>document.getElementById('fqci').click());await sleep(400);

 console.log('4. Daftar cek analisa');
 await buka(3);await sleep(600);
 const d=await pg.evaluate(()=>{const b=document.getElementById('dcbox'),rows=b?[...b.querySelectorAll('.dcr')].map(r=>[r.querySelector('.dcs').textContent.trim(),r.querySelector('.dci>div').textContent.trim()]):[];
  return{first:document.getElementById('p3').firstElementChild===b,rows,num:[...document.querySelectorAll('#p3 h2 .stn')].map(s=>s.textContent).slice(0,2)}});
 cek('kartu di awal tab Export & laporan, nomor subbab 11.1 tetap kartu Export',d.first&&d.num[0]==='11.1',d.num);
 cek('≥ 9 butir dengan status OK/PERIKSA/SALAH/INFO',d.rows.length>=9&&d.rows.every(r=>/^(OK|PERIKSA|SALAH|INFO)$/.test(r[0])),d.rows);
 const st=n=>(d.rows.find(r=>r[1]===n)||[])[0];
 cek('koreksi bias belum dipakai → PERIKSA; tc Kirpich DAS besar → PERIKSA; panjang data 27 th → OK',st('Koreksi bias GPM')==='PERIKSA'&&st('Waktu konsentrasi')==='PERIKSA'&&st('Panjang data hujan maksimum tahunan')==='OK',d.rows);
 await pg.evaluate(()=>{BC.use=true;bcCompute();refreshAll();PG.apply=true;pgApply()});await sleep(2500);await buka(6);await pg.evaluate(()=>document.querySelector('[data-hwuji]').click());await sleep(3500);await buka(3);await sleep(600);
 const d2=await pg.evaluate(()=>[...document.querySelectorAll('#dcbox .dcr')].map(r=>[r.querySelector('.dcs').textContent.trim(),r.querySelector('.dci>div').textContent.trim(),r.querySelector('.dci>div+div').textContent.trim()]));
 const r2=n=>d2.find(r=>r[1]===n)||[];
 cek('koreksi dipakai → status mengikuti validitas; bobot dipakai sesuai uji → Hujan wilayah OK',/VALID/.test(r2('Koreksi bias GPM')[2])&&r2('Koreksi bias GPM')[0]!=='PERIKSA'||/BERSYARAT/.test(r2('Koreksi bias GPM')[2]),d2);
 cek('Hujan wilayah OK (sel grid, sesuai Uji metode)',r2('Hujan wilayah')[0]==='OK'&&/sesuai Uji metode/.test(r2('Hujan wilayah')[2]),r2('Hujan wilayah'));
 await pg.evaluate(()=>document.querySelector('#dcbox [data-dck="jam"]').click());await sleep(1200);
 cek('tombol Lihat membuka tab terkait (tab 5)',await pg.evaluate(()=>!document.getElementById('p2').hidden&&getComputedStyle(document.getElementById('p2')).display!=='none'));
 cek('tanpa galat halaman',err.length===0,err);

 console.log('5. Terjemahan EN');
 const E=await buat('en');await E.buka(3);await sleep(700);
 const en=await E.pg.evaluate(()=>{const b=document.getElementById('dcbox'),d=document.getElementById('dcok');if(d)d.open=true;return b?b.innerText:''});
 cek('Daftar cek dalam bahasa Inggris',/Analysis checklist/.test(en)&&/Length of the annual maximum rainfall record/.test(en)&&!/Panjang data|belum digunakan|Lihat/.test(en),en.slice(0,300));
 await E.buka(6);await E.pg.evaluate(()=>{const b=document.getElementById('hwbox');const k=b.closest('.card');if(k.classList.contains('min'))k.querySelector('h2').click();b.open=true;document.querySelector('[data-hwuji]').click()});await sleep(3500);
 const hen=await E.pg.evaluate(()=>document.getElementById('hwbox').innerText);
 cek('Uji metode hujan wilayah dalam bahasa Inggris',/Areal rainfall method test/.test(hen)&&/Leave-one-out test/.test(hen)&&!/tinggalkan|Alasan|cakupan/.test(hen),hen.slice(0,300));
 cek('tanpa galat halaman (EN)',E.err.length===0,E.err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
