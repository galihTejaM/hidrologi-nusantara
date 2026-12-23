// Uji pratinjau jurnal (11.1) dan laporan lengkap (11.2), serta isi baru jurnal (Pettitt/SNHT, pasangan 2, Creager, sub-DAS, GIUH).
// Siapkan: python3 -m http.server 8790 -d www   ·   Jalankan: node tools/uji/uji_pratinjau.js [folder-tangkapan]
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const OUT=process.argv[2]||'';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
async function buka(br,w,h,bhs){const c=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:OUT?2:1});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},bhs);
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);return{c,pg,err}}
async function keTab3(pg){await pg.evaluate(()=>{tab(3);const c=document.getElementById('rpcard');if(c){c.classList.remove('cc','tutup');const d=c.closest('details');if(d)d.open=true}});await sleep(400);
 await pg.evaluate(()=>{const c=document.getElementById('rpcard');c.querySelectorAll('.ccb').forEach(b=>{if(c.classList.contains('cc'))b.click()});c.scrollIntoView()})}
(async()=>{const br=await chromium.launch();
 console.log('1. Isi jurnal (tab 2 belum dibuka)');
 {const {c,pg,err}=await buka(br,1440,900,'id');
  const J=await pg.evaluate(async()=>{const pend0=HidroLancar.pending();const IR=await rpBuild();const cap=IR.filter(b=>b.t==='tbl'||b.t==='img').map(b=>b.cap),txt=IR.filter(b=>b.t==='p'||b.t==='eq').map(b=>b.x).join('\n'),refs=IR.filter(b=>b.t==='ref').map(b=>b.x);
   const lf=IR.find(b=>b.t==='tbl'&&/Lilliefors/.test(b.cap));return{pend0,pend1:HidroLancar.pending(),p4:document.getElementById('p4').childElementCount,cap,txt,refs,lfRow:lf&&lf.rows[0],
    hds:IR.filter(b=>/^h[123]$/.test(b.t)).map(b=>b.n+' '+b.x),bad:IR.filter(b=>b.t==='p'||b.t==='tbl').some(b=>/undefined|NaN/.test(b.x||'')||(b.rows||[]).some(r=>r.some(c=>/undefined|NaN/.test(c))))}});
  cek('tab 2 tertunda dibangun sebelum menyusun',J.pend0.includes('renderBC')&&!J.pend1.includes('renderBC')&&J.p4>0,[J.pend0,J.pend1,J.p4]);
  cek('tabel Pettitt dan SNHT',J.cap.some(x=>/Pettitt dan SNHT/.test(x)));
  cek('tabel dan rumus Lilliefors/AIC tidak ada lagi (subtab dihapus)',!J.lfRow&&!/AIC = 2k/.test(J.txt),J.lfRow);
  cek('pasangan 2 Green-Ampt: rumus + tabel',/f = K·\(1 \+ ψ·Δθ \/ F\)/.test(J.txt)&&J.cap.some(x=>/pasangan 2 \(Green-Ampt/.test(x)));
  cek('alasan beda antar-HSS sesuai angkanya (Way Apu: Nakayasu tercepat, bukan tertinggi)',/Waktu puncak HSS dari yang terpendek adalah Nakayasu/.test(J.txt)&&/lebih pendek tidak selalu menghasilkan/.test(J.txt)&&!/terutama disebabkan oleh waktu puncak/.test(J.txt));
  const EN=await pg.evaluate(async()=>{const I=await rpBuild();return{t:I.find(b=>b.t==='meta').titleEn,a:I.find(b=>b.t==='abs').en,it:'ITB-'+LAST.itV}});
  cek('judul dan abstract Inggris: tanpa "DAS … Watershed" ganda, nama ITB lengkap',/of the Way Apu Watershed/.test(EN.t)&&/in the Way Apu watershed/.test(EN.a)&&EN.a.includes('Snyder, '+EN.it+', and Nakayasu'),JSON.stringify(EN));
  const PM=await pg.evaluate(async()=>{const e=document.getElementById('iT'),a=e.value,b=async v=>{e.value=v;calc();const I=await rpBuild();return{t:I.filter(x=>x.t==='tbl'&&/sensitivitas|tiap sub-DAS \(T/.test(x.cap)).map(x=>x.cap.replace(/^Tabel \d+: /,'')+JSON.stringify(x.rows)),v:e.value,p:LAST.isPMF}};const i=String(R.T.indexOf(100)),x=await b(i),y=await b('pmf');e.value=a;calc();return[x,y]});
  cek('PMF sedang ditampilkan: tabel sensitivitas dan sub-DAS tetap kala ulang 100 tahun, pilihan pengguna kembali',PM[0].t.length===2&&PM[0].t.every(x=>/T = 100 tahun/.test(x))&&JSON.stringify(PM[0].t)===JSON.stringify(PM[1].t)&&PM[1].v==='pmf'&&PM[1].p,PM.map(x=>x.t.map(y=>y.slice(0,200))));
  const SB=await pg.evaluate(async()=>{const m=DA.mod,r=DA.rep;DA.rep=true;DA.mod='nreca';const I=await rpBuild();DA.mod='mock';const K=await rpBuild();DA.mod=m;DA.rep=r;const t=x=>x.filter(b=>b.t==='p').map(b=>b.x).join(' ');
   return{n:t(I).match(/Debit bulanan dihitung dengan metode[^.]*/)[0],k:t(K).match(/Debit bulanan dihitung dengan metode[^.]*\.J\. \w+/)[0],eq:I.some(b=>b.t==='eq'&&/GWF/.test(b.x)),ref:I.some(b=>b.t==='ref'&&/Thurin/.test(b.x))&&!K.some(b=>b.t==='ref'&&/Thurin/.test(b.x)),s:rpBedaSub(LAST),w:rpBedaSub({Tk:100,mS:1314.3,sd:{},lump:{mS:1173.6}})}});
  cek('metode debit bulanan di landasan teori mengikuti pilihan (NRECA atau F.J. Mock), rumus dan rujukannya ikut',/NRECA/.test(SB.n)&&/F\.J\. Mock/.test(SB.k)&&SB.eq&&SB.ref,SB);
  cek('gabungan sub-DAS lawan DAS utuh ditulis menurut angkanya',/^Untuk kala ulang 2 tahun, debit puncak HSS SCS gabungan sub-DAS 518,9 m³\/dt, lebih rendah \d+% dari DAS utuh 636,7/.test(SB.s)&&/lebih tinggi 12% dari/.test(SB.w),[SB.s,SB.w]);
  cek('Creager: rumus + tabel + gambar',/Q = 1,303·C/.test(J.txt)&&J.cap.some(x=>/Koefisien Creager/.test(x))&&J.cap.some(x=>/kurva Creager/.test(x)));
  cek('tabel parameter tiap sub-DAS (L, Lc, S terukur)',J.cap.some(x=>/tiap sub-DAS/.test(x)));
  cek('tabel Ct/Cp GIUH',J.cap.some(x=>/GIUH/.test(x)));
  cek('kesimpulan menyebut Creager dan pasangan kedua',/Pemeriksaan kurva Creager/.test(J.txt)&&/Pasangan metode kedua/.test(J.txt));
  cek('rujukan baru masuk daftar pustaka',['Pettitt','Alexandersson','Green, W. H.','Creager'].every(k=>J.refs.some(r=>r.includes(k))));
  cek('tidak ada undefined/NaN di teks dan tabel',!J.bad);
  cek('tanpa galat halaman',!err.length,err);
  // laporan lengkap: nomor bab kesimpulan tidak bentrok
  const L=await pg.evaluate(async()=>{const IR=await rcIR();return IR.filter(b=>b.t==='sec').map(b=>b.n+' '+b.x)});
  const nums=L.filter(x=>/^\d+\./.test(x)).map(x=>x.split(' ')[0]);
  cek('laporan lengkap: nomor bab unik (Kesimpulan bab 13)',new Set(nums).size===nums.length&&L.some(x=>/^13\. Kesimpulan/.test(x)),L);
  await c.close()}
 for(const [w,h,bhs] of [[360,780,'id'],[1440,900,'id'],[360,780,'en'],[360,780,'zh'],[1440,900,'ja']]){
  console.log(`2. Pratinjau jurnal ${w} px, bahasa ${bhs}`);
  const {c,pg,err}=await buka(br,w,h,bhs);await keTab3(pg);
  await pg.click('#rpcard [data-rp="prev"]');await pg.waitForSelector('#hpv .pvpage img',{timeout:120000});await sleep(1500);
  const P=await pg.evaluate(()=>{const g=document.getElementById('hpv'),r=g.getBoundingClientRect(),pg=g.querySelector('.pvpage').getBoundingClientRect(),bt=[...g.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect()),im=g.querySelector('.pvpage img');
   return{n:g.querySelectorAll('.pvpage').length,full:r.width===innerWidth&&r.height===innerHeight,pgw:pg.width,vw:innerWidth,lab:g.querySelector('.pvpg').textContent,dl:[...g.querySelectorAll('[data-pvd]')].map(b=>b.textContent.trim()),tutup:g.querySelector('[data-pvx]').getAttribute('aria-label'),
    min:Math.min(...bt.map(b=>Math.min(b.width,b.height))),over:bt.some(b=>b.right>innerWidth+0.5||b.left<-0.5),img:im.complete&&im.naturalWidth>0,scrollX:document.documentElement.scrollWidth>innerWidth}});
  cek('layar penuh, '+P.n+' halaman',P.full&&P.n>=8,P);
  cek('halaman muat dan tidak melebihi lebar layar',P.img&&P.pgw<=P.vw&&P.pgw>=Math.min(P.vw-20,600),[P.pgw,P.vw]);
  cek('tombol ≥ 40 px dan tidak keluar layar',P.min>=40&&!P.over,P);
  const E={id:['Unduh Word','Unduh PDF','Tutup','Halaman 1 dari'],en:['Download Word','Download PDF','Close','Page 1 of'],zh:['下载 Word','下载 PDF','关闭','第 1 页'],ja:['Word をダウンロード','PDF をダウンロード','閉じる','ページ中 1 ページ']}[bhs];
  cek('teks tombol sesuai bahasa',P.dl[0]===E[0]&&P.dl[1]===E[1]&&P.tutup===E[2]&&P.lab.includes(E[3]),[P.dl,P.tutup,P.lab]);
  if(OUT)await pg.screenshot({path:`${OUT}/jurnal-${w}-${bhs}.png`});
  await pg.click('#hpv [data-pv="1"]');await sleep(900);const k=await pg.evaluate(()=>document.querySelector('#hpv .pvpg').textContent);
  cek('tombol Berikutnya pindah ke halaman 2',/\b2\b/.test(k),k);
  if(OUT&&bhs==='id')await pg.screenshot({path:`${OUT}/jurnal-${w}-hal2.png`});
  // unduh dari pratinjau memakai naskah yang sama
  const D=await pg.evaluate(async()=>{const got=[];const o=window.claude.use;window.claude.use=async()=>({save:async x=>{got.push([x.filename,x.data.size])}});document.querySelector('#hpv [data-pvd="0"]').click();
   for(let i=0;i<60&&!got.length;i++)await new Promise(r=>setTimeout(r,250));return got});
  cek('Unduh Word dari pratinjau',D.length&&/\.docx$/.test(D[0][0])&&D[0][1]>20000,D);
  await pg.keyboard.press('Escape');await sleep(300);cek('Esc menutup pratinjau',await pg.evaluate(()=>!document.getElementById('hpv')&&!document.documentElement.classList.contains('pv-on')));
  await pg.click('#rpcard [data-rp="prev"]');await pg.waitForSelector('#hpv',{timeout:120000});await pg.goBack();await sleep(400);
  cek('tombol Kembali (riwayat) menutup pratinjau',await pg.evaluate(()=>!document.getElementById('hpv')));
  cek('tanpa galat halaman',!err.length,err);await c.close()}
 console.log('3. Laporan lengkap: tombol Layar penuh');
 {const {c,pg,err}=await buka(br,360,780,'id');await keTab3(pg);
  await pg.evaluate(()=>{const c=document.getElementById('rccard');if(c.classList.contains('cc'))c.querySelector('.ccb').click();c.querySelector('[data-rc="prev"]').click()});
  await pg.waitForSelector('#rccard [data-rc="full"]',{timeout:240000});await pg.click('#rccard [data-rc="full"]');await pg.waitForSelector('#hpv .pvpage img');await sleep(800);
  const n=await pg.evaluate(()=>[document.querySelectorAll('#hpv .pvpage').length,RC.urls.length,[...document.querySelectorAll('#hpv [data-pvd]')].map(b=>b.textContent.trim())]);
  cek('semua halaman laporan tampil, tombol Unduh PDF',n[0]===n[1]&&n[0]>20&&n[2].join()==='Unduh PDF',n);
  if(OUT)await pg.screenshot({path:`${OUT}/laporan-360.png`});
  await pg.click('#hpv [data-pvx]');await sleep(300);cek('Tutup tidak menghapus pratinjau di kartu',await pg.evaluate(()=>!document.getElementById('hpv')&&RC.urls.length>0&&!!document.querySelector('#rcpv .rcpg img')));
  cek('tanpa galat halaman',!err.length,err);await c.close()}
 await br.close();console.log(`\n${ok} lolos, ${gagal} gagal`);process.exit(gagal?1:0)})();
