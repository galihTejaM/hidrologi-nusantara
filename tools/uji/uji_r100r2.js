// Uji teks cek R100/R2 (4.9) dan catatan di Pemilihan metode (4.8): tanda di luar patokan dijelaskan lewat Cv data,
// tidak lagi berbunyi "sebaiknya tidak dipakai", dan kolom metode dipakai ditandai. Juga peringatan ekstrapolasi 2n.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_r100r2.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:1400,height:900}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.route('**/tile.openstreetmap.org/**',r=>r.abort());
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="1"]').click());await sleep(1500);
 const baca=()=>pg.evaluate(()=>({sum:document.getElementById('r12n').textContent,th:document.getElementById('rth').textContent,row:document.querySelector('tr.r1r2').textContent,mr:document.getElementById('mrbox').textContent,w:[...document.querySelectorAll('#p1 .ingat')].map(e=>e.textContent).join('|'),n:R.am.length}));
 const pakai=async k=>{await pg.evaluate(k=>{$('#iM').value=k;$('#iM').dispatchEvent(new Event('change',{bubbles:true}));calc()},k);await sleep(900)};

 console.log('1. Data contoh (Cv lazim)');
 await pakai('gumbel');let d=await baca();
 cek('tidak ada lagi "sebaiknya tidak dipakai"',!/sebaiknya tidak digunakan/.test(d.sum),d.sum);
 cek('patokan kasar Modul 1 BTB 2022 disebut',/patokan kasar 1,7–3,2/.test(d.sum)&&/patokan 1,7–3,2/.test(d.row),d.sum);
 cek('R100/R2 metode dipakai disebut',/Metode digunakan \(Gumbel\): R100\/R2 = \d,\d\d/.test(d.sum),d.sum);
 cek('kolom Gumbel ditandai (dipakai)',/Gumbel\(digunakan\)Gumbel SNI/.test(d.th),d.th);
 cek('peringatan ekstrapolasi memakai 2n',d.w.includes(`Di atas ${2*d.n} tahun`)&&d.w.includes(`${d.n} tahun data`),d.w.slice(0,300));
 cek('4.3 tanpa catatan R100/R2 bila dalam patokan',!/patokan kasar/.test(d.mr));
 await pakai('lp3');d=await baca();cek('ganti metode: tanda (dipakai) dan kalimat ikut pindah',/Log Pearson III\(digunakan\)/.test(d.th)&&/Metode digunakan \(Log Pearson III\)/.test(d.sum),[d.th,d.sum]);

 console.log('2. Data Cv rendah (≈0,19, mirip data pengguna)');
 await pg.evaluate(()=>{const x=R.am.slice(),m=HM.mean(x),s=HM.sd(x),f=0.187*113.5/s;R.am=x.map(v=>113.5-(v-m)*f);fillQ(R);render()});await sleep(1200);
 await pakai('gumbel');d=await baca();
 const cv=await pg.evaluate(()=>r12Cv());
 cek('Cv ≈ 0,187 dan batas Gumbel ≈ 0,20–0,60',Math.abs(cv.cv-0.187)<0.002&&Math.abs(cv.lo-0.205)<0.003&&Math.abs(cv.hi-0.600)<0.003,cv);
 cek('ringkasan menjelaskan Cv rendah dan bukan metode salah',/Cv = 0,187/.test(d.sum)&&/Gumbel pun memberi rasio di bawah 1,7/.test(d.sum)&&/bukan berarti metode salah/.test(d.sum),d.sum);
 cek('sel di bawah patokan bertanda "rendah", bukan ⚠',/rendah/.test(d.row)&&!/⚠/.test(d.row),d.row);
 cek('4.3: catatan Cv rendah, bukan alasan ganti metode',/di bawah patokan kasar 1,7–3,2/.test(d.mr)&&/Cv data rendah \(0,187\)/.test(d.mr)&&/bukan alasan mengganti metode/.test(d.mr),d.mr.slice(0,900));
 const g=await pg.evaluate(()=>{const i2=R.T.indexOf(2),i100=R.T.indexOf(100);return R.gumbel[i100]/R.gumbel[i2]});
 cek('rasio Gumbel memang < 1,7 untuk Cv 0,187',g<1.7,g);

 console.log('3. Data Cv tinggi (≈0,65)');
 await pg.evaluate(()=>{const x=R.am.slice(),m=HM.mean(x),s=HM.sd(x),f=0.65*200/s;R.am=x.map(v=>200+(v-m)*f);fillQ(R);render()});await sleep(1200);d=await baca();
 cek('ringkasan menjelaskan Cv tinggi',/Gumbel pun memberi rasio di atas 3,2/.test(d.sum)&&/tinggi/.test(d.row),d.sum);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lolos, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
