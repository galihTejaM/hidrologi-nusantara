// Uji fitur "Uji batas ekor" quantile mapping (Des 2026): pilihan P100…P95, uji silang tinggalkan-satu-tahun,
// rekomendasi, tombol Pakai, simpan-pulihkan, nilai lama, terjemahan.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_batas_ekor.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
(async()=>{const br=await chromium.launch();
 const buat=async(lang)=>{const c=await br.newContext({viewport:{width:390,height:844}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route('**/tile.openstreetmap.org/**',r=>r.abort());
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
  const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2500);
  const buka=async p=>{await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await sleep(1200)};
  return{pg,err,buka,c}};
 const {pg,err,buka}=await buat('id');
 await pg.evaluate(()=>{BC.use=true;BC.meth='qm';BC.qmEkor='p100';bcCompute();refreshAll()});await buka(4);

 console.log('1. Pilihan batas ekor');
 const o=await pg.evaluate(()=>[...document.querySelectorAll('#bcqmekor option')].map(x=>[x.value,x.textContent]));
 cek('9 pilihan P100, P99,9, P99,8, P99,5, P99 … P95',o.map(x=>x[0]).join()==='p100,p999,p998,p995,p99,p98,p97,p96,p95'&&/Persentil 99,9: rasio tetap/.test(o[1][1]),o);

 console.log('2. Tombol Uji batas ekor');
 await pg.evaluate(()=>{document.getElementById('qmbox').open=true;document.querySelector('[data-qmuji]').click()});await sleep(2500);
 const t=await pg.evaluate(()=>{const d=document.getElementById('qmbox'),tb=d&&d.querySelector('[data-qmuji]').closest('div').nextElementSibling.querySelector('table');
  return{open:d.open,rows:tb?[...tb.querySelectorAll('tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent.trim())):[],QMU:QMU.rows&&{best:QMU.rows.best,ny:QMU.rows.ny,st:QMU.rows.st,r:QMU.rows.rows.map(r=>[r.k,r.r100,+r.rmse.toFixed(1)])}}});
 const r=t.QMU&&Object.fromEntries(t.QMU.r.map(x=>[x[0],x]));
 cek('tabel 9 baris + baris stasiun, kotak tetap terbuka',t.open&&t.rows.length===10&&/Stasiun langsung/.test(t.rows[9][0]),t.rows.map(x=>x[0]));
 cek('angka Way Apu: R100 P100 185,6; P99,8 218,4; P95 258,9; stasiun 193,3',r&&r.p100[1]===185.6&&r.p998[1]===218.4&&r.p95[1]===258.9&&t.QMU.st.r100===193.3,t.QMU);
 cek('uji silang 14 tahun: RMSE P100 30,4 dan P95 48,3',r&&t.QMU.ny===14&&r.p100[2]===30.4&&r.p95[2]===48.3,t.QMU);
 cek('disarankan P100 (RMSE terkecil, R100 tidak >10% di bawah stasiun)',t.QMU&&t.QMU.best==='p100'&&/\(disarankan\)/.test(t.rows[0][0]),t.rows[0]);

 console.log('3. Pakai P99,8');
 await pg.evaluate(()=>document.querySelector('[data-qmek="p998"]').click());await sleep(1800);
 const p=await pg.evaluate(()=>({ek:BC.qmEkor,sel:document.getElementById('bcqmekor').value,g:R.gumbel[R.T.indexOf(100)],open:document.getElementById('qmbox').open,tbl:!!document.querySelector('#qmbox [data-qmek="p100"]'),snap:HidroProyek.snapshot()['#bcqmekor']}));
 cek('BC.qmEkor = p998, pilihan ikut berubah, R100 hujan rencana = angka tabel (218,4)',p.ek==='p998'&&p.sel==='p998'&&p.g===218.4,p);
 cek('tabel uji tetap tampil (tanpa hitung ulang) dan pilihan masuk isian simpanan',p.open&&p.tbl&&p.snap==='p998',p);

 console.log('4. Nilai lama dan nilai tidak dikenal');
 const lama=await pg.evaluate(()=>{const o={};for(const v of ['p95','p100','xyz']){const s=document.getElementById('bcqmekor');s.value=v;if(s.value!==v){const op=document.createElement('option');op.value=v;s.add(op);s.value=v}s.dispatchEvent(new Event('change',{bubbles:true}));o[v]=[BC.qmEkor,+CF.qm.rt.toFixed(3)]}return o});
 cek('p95 lama tetap rasio 1,262; p100 0,888; nilai asing kembali ke p100',lama.p95[0]==='p95'&&lama.p95[1]===1.262&&lama.p100[1]===0.888&&lama.xyz[0]==='p100',lama);

 console.log('5. Data berubah (stasiun dimatikan) → tabel lama disembunyikan');
 const k=await pg.evaluate(()=>{const n=GSALL[0].name;BC.off[n]=true;bcCompute();refreshAll();const hid=!document.querySelector('#qmbox [data-qmek]');BC.off[n]=false;bcCompute();refreshAll();return hid});
 cek('hasil uji tidak dipakai untuk data yang berbeda',k);
 cek('tanpa galat halaman',!err.length,err);

 console.log('6. Terjemahan English');
 const E=await buat('en');await E.pg.evaluate(()=>{BC.use=true;BC.meth='qm';bcCompute();refreshAll()});await E.buka(4);
 await E.pg.evaluate(()=>{document.getElementById('qmbox').open=true;document.querySelector('[data-qmuji]').click()});await sleep(3000);
 const en=await E.pg.evaluate(()=>{const d=document.getElementById('qmbox');return{b:d.querySelector('[data-qmuji]').textContent,o:document.querySelector('#bcqmekor option[value="p999"]').textContent,th:[...d.querySelectorAll('th')].map(x=>x.textContent).join('|'),sm:d.textContent}});
 cek('tombol, pilihan, judul kolom dan catatan diterjemahkan',/Re-test tail limit/.test(en.b)&&/^Percentile 99[.,]9: fixed ratio above it$/.test(en.o)&&/Annual maximum error/.test(en.th)&&/Cross-validation: each year/.test(en.sm)&&!/disisihkan|Persentil|Batas ekor/.test(en.sm),en);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
