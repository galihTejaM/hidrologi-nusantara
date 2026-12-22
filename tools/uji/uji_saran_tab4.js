// Uji perapian saran tab 4.1–4.8 dan batas ekor quantile mapping (Des 2026).
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_saran_tab4.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.route('**/tile.openstreetmap.org/**',r=>r.abort());
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const buka=async p=>{await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await sleep(1500)};
 for(const p of [4,6,1])await buka(p);
 const kartu=(no)=>pg.evaluate(no=>{const h=[...document.querySelectorAll('#p1 h2')].find(h=>{const s=h.querySelector('.stn');return s&&s.textContent===no});const c=h&&h.closest('.card');return c?{t:c.textContent,k:[...c.querySelectorAll(':scope > .k span')].map(s=>s.textContent),w:c.querySelectorAll('.w,.er').length,ok:c.querySelectorAll('.ok').length,min:c.classList.contains('min')}:null},no);

 console.log('1. Kotak saran ganda dihapus');
 const k41=await kartu('4.1');cek('4.1: kalimat tren tanpa Mann-Kendall dan tanpa kotak kuning',k41&&!/Mann-Kendall/.test(k41.t)&&k41.w===0&&/Hasil uji trend ada di kartu Uji konsistensi/.test(k41.t),k41&&k41.t.slice(0,300));
 const k45=await kartu('4.4');cek('4.4 Uji kecocokan: tanpa kotak "terbaik"',k45&&!k45.k.some(s=>/terbaik/.test(s)),k45&&k45.k);
 const k46=await kartu('4.13');cek('4.13 K-S: tanpa kotak "DMax terkecil" dan tanpa "hampir semua distribusi lolos"',k46&&!/DMax terkecil/.test(k46.t)&&!/hampir semua distribusi lolos/.test(k46.t));
 const k47=await kartu('4.14');cek('4.14 (MLE): kalimat "κ sulit ditaksir" tidak diulang',k47&&/MLE/.test(k47.t)&&!/κ sulit ditaksir/.test(k47.t));

 console.log('2. Status 4.3 hanya dari uji pedoman');
 const u=await pg.evaluate(()=>{const U=udTests(R.am,R.years),P=U.rows.filter(r=>r.pd);return{np:P.length,nm:P.map(r=>r.u.split(':')[0]),ok:U.ok,ok2:P.every(r=>r.ok)}});
 cek('4 uji pedoman: Spearman, F, t, korelasi serial',u.np===4&&u.nm.join('|')==='Spearman|Uji F varian (13 + 14 data)|Uji t rata-rata|Korelasi serial r1 (Box-Jenkins)',u);
 cek('status = semua uji pedoman lolos',u.ok===u.ok2,u);
 const sy=await pg.evaluate(()=>{const x=Array.from({length:30},(_,i)=>50+i*3+((i*7)%5));const U=udTests(x,x.map((_,i)=>2000+i));return{mk:U.rows.find(r=>/Mann/.test(r.u)).ok,ok:U.ok,okAll:U.okAll}});
 cek('deret bertrend: tidak lolos (Spearman pedoman ikut gagal)',sy.mk===false&&sy.ok===false,sy);
 const t3=await pg.evaluate(()=>{const d=document.getElementById('udtam');const c=d&&d.closest('.card');return{ada:!!d,cp:!!(d&&d.querySelector('#sjcp')),raps:!!(d&&/RAPS: Q/.test(d.textContent)),main:c?[...c.querySelectorAll(':scope > .sc tr')].length-1:0,open:d&&d.open}});
 cek('RAPS, Mann-Kendall, Pettitt, SNHT di "Uji tambahan" yang tertutup; tabel utama 4 baris',t3.ada&&t3.cp&&t3.raps&&t3.main===4&&!t3.open,t3);

 console.log('3. Pencilan sesuai Modul 1');
 const gb=await pg.evaluate(()=>{const a=R.am.slice(),y=R.years;R.am=a.map((v,i)=>i===3?900:i===5?8:v);const h=gbCard();R.am=a;return h});
 cek('pesan pencilan atas dan bawah mengikuti Modul 1 BTB 3.1',/Pencilan atas: periksa kebenarannya/.test(gb)&&/Pencilan bawah boleh dibuang/.test(gb)&&!/Kurva hujan rencana: GPM dan stasiun/.test(gb));

 console.log('4. Pemilihan metode 4.5');
 await pg.evaluate(()=>{$('#iM').value='gev';calc();mrRe()});await sleep(800);
 let k49=await kartu('4.5');cek('GEV-Max lolos uji: kotak hijau, tanpa kotak kuning',k49&&k49.ok>=1&&k49.w===0&&/GEV-Max lolos uji/.test(k49.t)&&/Modul 1 BTB 2022/.test(k49.t),k49&&k49.t.slice(0,600));
 cek('catatan "batas aman" diganti tanda (terbesar) di kolom R100',k49&&!/batas aman/.test(k49.t)&&/\(terbesar\)/.test(k49.t));
 const lnFail=await pg.evaluate(()=>{const D=mrData();const r=D.rows.find(r=>r.k==='logn');return r&&!r.all});
 if(lnFail){await pg.evaluate(()=>{$('#iM').value='logn';calc();mrRe()});await sleep(800);k49=await kartu('4.5');
  cek('Log Normal (syarat Cs/Ck jauh): kotak kuning dengan alasan',k49&&k49.w===1&&/tidak memenuhi syarat Cs dan Ck/.test(k49.t),k49&&k49.t.slice(0,500))}
 await pg.evaluate(()=>{$('#iM').value='gev';calc();mrRe()});await sleep(500);

 console.log('5. Batas ekor quantile mapping (tab 2)');
 const q=await pg.evaluate(async()=>{const T=R.T,i=T.indexOf(100),o={};BC.use=true;BC.meth='qm';BC.qmEkor='p100';bcCompute();refreshAll();o.p100={rt:CF.qm.rt,g:R.gumbel[i]};return o});
 await buka(4);
 const w1=await pg.evaluate(()=>({w:/Hujan rencana 100 tahun turun/.test(document.getElementById('p4').textContent),sel:!!document.getElementById('bcqmekor')}));
 cek('P100: rasio ekor = maks stasiun ÷ maks GPM (0,888) dan R100 Gumbel 185,6 mm',Math.abs(q.p100.rt-0.888)<0.001&&Math.abs(q.p100.g-185.6)<0.1,q);
 cek('2.4 memberi peringatan R100 turun; pilihan batas ekor tampil',w1.w&&w1.sel,w1);
 await pg.evaluate(()=>{const e=document.getElementById('bcqmekor');e.value='p95';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);
 const q2=await pg.evaluate(()=>{const i=R.T.indexOf(100);return{rt:CF.qm.rt,g:R.gumbel[i],ek:BC.qmEkor,w:/Hujan rencana 100 tahun turun/.test(document.getElementById('p4').textContent),top:CF.qm.nodes[CF.qm.nodes.length-1][0]}});
 cek('P95: rasio ekor 1,262, simpul berhenti di 0,95, R100 Gumbel 258,9 mm, peringatan hilang',q2.ek==='p95'&&Math.abs(q2.rt-1.2625)<0.001&&q2.top===0.95&&Math.abs(q2.g-258.9)<0.1&&!q2.w,q2);
 const f=await pg.evaluate(()=>{const o={};document.querySelectorAll('main select').forEach(s=>{if(s.id==='bcqmekor')o.v=s.value});return o});cek('isian batas ekor ikut tersimpan di pekerjaan (select #bcqmekor di main)',f.v==='p95',f);
 cek('tidak ada galat JS',!err.length,err);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
