// Uji alat grafik dan tabel (Des 2026): tombol Skala log/linier, Salin gambar, Salin data, PNG di setiap grafik,
// Salin data di setiap tabel, kotak centang pilih kurva. Angka hasil tidak boleh berubah.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_alat_grafik.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,500))}};
const TABS=[0,4,6,1,2,11,8,9,10,7,3,5];
(async()=>{const br=await chromium.launch();const err=[];
 const buka=async(opt,lang='id')=>{const c=await br.newContext({...opt,permissions:['clipboard-read','clipboard-write'],acceptDownloads:true});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/tile\.openstreetmap|arcgisonline|tile\./,r=>r.abort());
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(U);
  await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(1500);return {c,pg}};
 const bukaTab=async(pg,t)=>{await pg.evaluate(p=>tab(p),t);await sleep(700);await pg.evaluate(p=>{(document.querySelector('[data-flow="open"]')||{click(){}}).click();document.querySelectorAll(`#p${p} details`).forEach(d=>d.open=true)},t);await sleep(500)};
 const klik=async(pg,sel)=>{await pg.evaluate(s=>{const b=document.querySelector(s);b.scrollIntoView({block:'center'})},sel);await pg.click(sel);await sleep(400)};

 console.log('1. Laptop: setiap grafik dan tabel punya baris alat');
 let {c,pg}=await buka({viewport:{width:1280,height:900}});
 let tot={g:0,t:0,gk:[],tk:[]};
 for(const t of TABS){await bukaTab(pg,t);const r=await pg.evaluate(p=>{const sec=document.getElementById('p'+p);if(!sec)return null;
  const G=[...sec.querySelectorAll('svg.ch,svg[role="img"]')].filter(s=>s.viewBox&&s.viewBox.baseVal&&s.viewBox.baseVal.width>=200&&!s.closest('button,label,.lg,.fqlg,#p7')/* lembar peta tab 10 punya tombol unduh sendiri */&&s.getBoundingClientRect().width>0);
  const Tb=[...sec.querySelectorAll('.sc')].filter(s=>s.querySelector('table')&&s.querySelector('table').rows.length>=2&&s.getBoundingClientRect().width>0);
  const tbOf=e=>{const p=e.previousElementSibling;return p&&p.classList.contains('chtb')};
  return {g:G.length,t:Tb.length,gk:G.filter(s=>!tbOf(s)).map(s=>(s.getAttribute('aria-label')||'').slice(0,40)),tk:Tb.filter(s=>!tbOf(s)).length}},t);
  if(!r)continue;tot.g+=r.g;tot.t+=r.t;tot.gk.push(...r.gk);if(r.tk)tot.tk.push(t+':'+r.tk)}
 console.log('   grafik',tot.g,'tabel',tot.t);
 cek('semua grafik punya baris alat ('+tot.g+')',tot.g>20&&!tot.gk.length,tot.gk);
 cek('semua tabel punya baris alat ('+tot.t+')',tot.t>30&&!tot.tk.length,tot.tk);

 console.log('2. Kurva frekuensi: skala log ↔ linier (sumbu X), angka tetap');
 await bukaTab(pg,1);
 const fq0=await pg.evaluate(()=>{const s=document.querySelector('#fqbox svg.ch');return {sc:s.dataset.sc,log:s.dataset.log,tip:CHD[s.dataset.id].tip.join('|'),lab:pgLab(s),btn:s.previousElementSibling.querySelector('[data-cha=sc]').textContent};function pgLab(s){return [...s.querySelectorAll('text')].map(t=>t.textContent).join(' ')}}).catch(e=>({e:e.message}));
 cek('kurva frekuensi: tombol "Skala linier" saat sumbu log',fq0.sc==='x'&&fq0.log==='1'&&/Skala linier/.test(fq0.btn),fq0);
 await klik(pg,'#fqbox .chtb [data-cha=sc]');
 const fq1=await pg.evaluate(()=>{const s=document.querySelector('#fqbox svg.ch');return {log:s.dataset.log,tip:CHD[s.dataset.id].tip.join('|'),lab:[...s.querySelectorAll('text')].map(t=>t.textContent).join(' '),btn:s.previousElementSibling.querySelector('[data-cha=sc]').textContent,n:document.querySelectorAll('#fqbox .chtb:not(.chtt)').length}});
 cek('setelah ditekan: sumbu linier, tombol "Skala log", satu baris alat',fq1.log==='0'&&/Skala log/.test(fq1.btn)&&fq1.n===1,fq1);
 cek('label sumbu tanpa "skala log"',!/skala log/.test(fq1.lab)&&/Kala ulang \(tahun\)/.test(fq1.lab),fq1.lab.slice(-80));
 cek('isi tooltip (angka) sama persis',fq1.tip===fq0.tip);
 cek('kotak kursor tetap akurat (titik x naik monoton)',await pg.evaluate(()=>{const s=document.querySelector('#fqbox svg.ch'),p=CHD[s.dataset.id].px;return p.every((v,i)=>!i||v>=p[i-1])&&p.every(isFinite)}));
 // status bertahan bila kartu dihitung ulang
 await pg.evaluate(()=>fqRe());await sleep(300);
 cek('pilihan skala bertahan setelah kartu dihitung ulang',await pg.evaluate(()=>document.querySelector('#fqbox svg.ch').dataset.log==='0'));
 await klik(pg,'#fqbox .chtb [data-cha=sc]');
 cek('kembali ke skala log',await pg.evaluate(()=>document.querySelector('#fqbox svg.ch').dataset.log==='1'));

 console.log('3. Salin data / gambar / PNG');
 await pg.evaluate(()=>navigator.clipboard.writeText(''));
 await klik(pg,'#fqbox .chtb [data-cha=cd]');
 const cb=await pg.evaluate(async()=>{const t=await navigator.clipboard.readText(),s=document.querySelector('#fqbox svg.ch'),c=CHO[s.dataset.id];return {t,rows:t.split('\r\n').length,nx:c.o.x.length,ser:c.S.length,first:c.S.find(q=>!q.x)}});
 const baris=cb.t.split('\r\n').map(r=>r.split('\t'));
 cek('data kurva frekuensi tersalin sebagai TSV (judul + '+cb.nx+' baris)',baris[0].length>=2&&baris.length>cb.nx,baris[0]);
 cek('angka TSV = angka hitungan (desimal koma, tanpa pemisah ribuan)',cb.first&&baris.slice(1,cb.nx+1).every((r,i)=>Math.abs(parseFloat(r[1].replace(',','.'))-cb.first.y[i])<1e-6),baris.slice(1,3));
 await pg.evaluate(()=>navigator.clipboard.writeText(''));
 await klik(pg,'#fqbox .chtb [data-cha=ci]');await sleep(1200);
 const ty=await pg.evaluate(async()=>{try{const it=await navigator.clipboard.read();return it.flatMap(i=>i.types)}catch(e){return ['err:'+e.message]}});
 cek('Salin gambar menaruh PNG di clipboard',ty.includes('image/png'),ty);
 const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:15000}),pg.click('#fqbox .chtb [data-cha=png]')]);
 const fn=dl.suggestedFilename(),pth=await dl.path(),fs=require('fs'),buf=fs.readFileSync(pth);
 cek('PNG diunduh: '+fn,/\.png$/.test(fn)&&buf.slice(1,4).toString()==='PNG'&&buf.length>20000,buf.length);
 fs.copyFileSync(pth,(require('./folder').TMP+'/uji-kurva.png'));

 console.log('4. Hidrograf: skala log sumbu Y');
 for(const t of TABS){await bukaTab(pg,t);if(await pg.evaluate(p=>[...document.querySelectorAll('#p'+p+' svg.ch[data-sc=y]')].some(x=>/Hidrograf/.test(x.getAttribute('aria-label'))),t))break}
 const hg=await pg.evaluate(()=>{const s=[...document.querySelectorAll('main section:not(.hid) svg.ch[data-sc=y]')].find(x=>/Hidrograf/.test(x.getAttribute('aria-label')));if(!s)return null;s.scrollIntoView();return {id:s.dataset.id,tip:CHD[s.dataset.id].tip.join('|')}});
 cek('hidrograf punya tombol skala log sumbu Y',!!hg);
 if(hg){await pg.evaluate(id=>document.querySelector(`svg.ch[data-id="${id}"]`).previousElementSibling.querySelector('[data-cha=sc]').click(),hg.id);await sleep(400);
  const h1=await pg.evaluate(()=>{const s=[...document.querySelectorAll('main section:not(.hid) svg.ch[data-sc=y]')].find(x=>/Hidrograf/.test(x.getAttribute('aria-label')));const tx=[...s.querySelectorAll('text[text-anchor=end]')].map(t=>t.textContent);return {log:s.dataset.log,tip:CHD[s.dataset.id].tip.join('|'),tx,nan:/NaN|Infinity/.test(s.outerHTML)}});
  cek('sumbu Y log: label dekade (1, 10, 100 …), tanpa NaN',h1.log==='1'&&!h1.nan&&h1.tx.some(t=>/^10+$/.test(t.replace(/[.,\s]/g,''))),h1.tx);
  cek('tooltip hidrograf sama persis setelah skala log',h1.tip===hg.tip);
  await pg.evaluate(()=>{const s=[...document.querySelectorAll('main section:not(.hid) svg.ch[data-sc=y]')].find(x=>/Hidrograf/.test(x.getAttribute('aria-label')));s.previousElementSibling.querySelector('[data-cha=sc]').click()});await sleep(300)}

 console.log('5. Pilih kurva dengan kotak centang');
 let lg=null;for(const t of TABS){await bukaTab(pg,t);lg=await pg.evaluate(()=>{const l=[...document.querySelectorAll('main .lgp')].find(x=>x.getBoundingClientRect().width>0);if(!l)return null;l.scrollIntoView({block:'center'});const s=document.querySelector(`svg.ch[data-id="${l.dataset.id}"]`);return {id:l.dataset.id,n:l.querySelectorAll('input').length,p:s.querySelectorAll('path[fill=none]').length,lab:s.getAttribute('aria-label'),tip:CHD[l.dataset.id].tip[0]}});if(lg)break}
 cek('ada grafik banyak kurva dengan kotak centang',!!lg,lg);
 if(lg){await pg.click(`.lgp[data-id="${lg.id}"] .lgc`);await sleep(400);
  const l2=await pg.evaluate(lab=>{const s=[...document.querySelectorAll('main svg.ch')].find(x=>x.getAttribute('aria-label')===lab&&x.getBoundingClientRect().width>0);const l=s.parentElement.querySelector(`.lgp[data-id="${s.dataset.id}"]`);return {p:s.querySelectorAll('path[fill=none]').length,un:l.querySelectorAll('input:not(:checked)').length,d:HidroAlatGrafik.dataGrafik(s).flat().join('|'),nm:l.querySelector('.lgc.off').textContent.trim(),id:s.dataset.id}},lg.lab);
  cek('satu kurva disembunyikan, kotak tak tercentang = 1',l2.un===1&&l2.p<lg.p,{l2,lg});
  cek('Salin data hanya kurva yang dipilih (tanpa "'+l2.nm+'")',!l2.d.split('|').some(x=>x===l2.nm||x.startsWith(l2.nm+' (')),l2.d.slice(0,200));
  const n3=await pg.evaluate(id=>{document.querySelector(`.lgp[data-id="${id}"] [data-lga=none]`)?.click();return 1},l2.id);await sleep(400);
  const l3=await pg.evaluate(lab=>{const s=[...document.querySelectorAll('main svg.ch')].find(x=>x.getAttribute('aria-label')===lab&&x.getBoundingClientRect().width>0);return {nan:/NaN|Infinity/.test(s.outerHTML),un:s.parentElement.querySelectorAll('.lgp input:checked').length,lg:!!s.parentElement.querySelector('.lgp [data-lga]')}},lg.lab);
  if(l3.lg)cek('Tidak ada: grafik kosong tanpa galat',!l3.nan&&l3.un===0,l3);
  await pg.evaluate(lab=>{const s=[...document.querySelectorAll('main svg.ch')].find(x=>x.getAttribute('aria-label')===lab&&x.getBoundingClientRect().width>0);const b=s.parentElement.querySelector('.lgp [data-lga=all]');if(b)b.click();else s.parentElement.querySelectorAll('.lgp input:not(:checked)').forEach(i=>i.click())},lg.lab);await sleep(400);
  const l4=await pg.evaluate(lab=>{const s=[...document.querySelectorAll('main svg.ch')].find(x=>x.getAttribute('aria-label')===lab&&x.getBoundingClientRect().width>0);return {p:s.querySelectorAll('path[fill=none]').length,tip:CHD[s.dataset.id].tip[0]}},lg.lab);
  cek('Semua: kurva kembali lengkap, tooltip sama',l4.p===lg.p&&l4.tip===lg.tip,{l4,lg})}

 console.log('6. Tabel: Salin data');
 await bukaTab(pg,1);
 const tsel=await pg.evaluate(()=>{const sc=[...document.querySelectorAll('#p1 .sc')].find(s=>s.getBoundingClientRect().width>0&&s.querySelector('table').rows.length>3);sc.scrollIntoView({block:'center'});sc.previousElementSibling.id='ujitb';return {rows:sc.querySelector('table').rows.length,h:sc.querySelector('table').rows[0].cells[0].textContent.trim()}});
 await pg.evaluate(()=>navigator.clipboard.writeText(''));await klik(pg,'#ujitb [data-cha=td]');
 const tt=await pg.evaluate(()=>navigator.clipboard.readText());
 cek('tabel tersalin: '+tsel.rows+' baris, kolom dipisah tab',tt.split('\r\n').length===tsel.rows&&tt.split('\r\n')[0].startsWith(tsel.h)&&tt.includes('\t'),tt.slice(0,120));
 cek('tidak ada tombol unduh CSV di tabel mana pun',await pg.evaluate(()=>!document.querySelector('[data-cha=csv]')&&document.querySelectorAll('.chtt [data-cha=td]').length>5));

 console.log('7. Laporan tidak memuat teks tombol');
 const rw=await pg.evaluate(()=>{const card=document.getElementById('fqbox');return JSON.stringify(rcWalk(card,'x').filter(i=>i.t!=='img'&&i.t!=='tbl'))});
 cek('rcWalk tidak mengambil tombol alat',!/Salin|PNG|Skala log|Skala linier/.test(rw),rw.slice(0,200));
 await c.close();

 console.log('8. HP 360 px');
 ({c,pg}=await buka({viewport:{width:360,height:780},deviceScaleFactor:1,isMobile:true,hasTouch:true}));
 await bukaTab(pg,1);
 const hp=await pg.evaluate(()=>{const R=[...document.querySelectorAll('#p1 .chtb')].filter(t=>t.getBoundingClientRect().width>0).map(t=>{const r=t.getBoundingClientRect();return {h:r.height,w:t.scrollWidth,cw:t.clientWidth,b:[...t.querySelectorAll('.chb')].map(b=>b.getBoundingClientRect().height)}});return {n:R.length,maxH:Math.max(...R.map(r=>r.h)),over:R.filter(r=>r.w>r.cw+1).length,minB:Math.min(...R.flatMap(r=>r.b)),docW:document.documentElement.scrollWidth}});
 cek('baris alat satu baris (tinggi ≤ 40 px), tidak melebar',hp.n>3&&hp.maxH<=40&&!hp.over&&hp.docW<=360,hp);
 await pg.evaluate(()=>document.querySelector('#fqbox .chtb').scrollIntoView({block:'center'}));await sleep(300);
 await pg.screenshot({path:(require('./folder').TMP+'/uji-hp-fq.png'),clip:await pg.evaluate(()=>{const r=document.getElementById('fqbox').querySelector('.chtb').getBoundingClientRect();return {x:0,y:Math.max(0,r.top-40),width:360,height:420}})});
 await c.close();

 console.log('9. Bahasa Inggris');
 ({c,pg}=await buka({viewport:{width:1280,height:900}},'en'));await bukaTab(pg,1);
 const en=await pg.evaluate(()=>document.querySelector('#fqbox .chtb').textContent);
 cek('label tombol dalam bahasa Inggris',/Linear scale/.test(en)&&/Copy image/.test(en)&&/Copy data/.test(en),en);
 await c.close();
 console.log('9. Contoh Way Apu dibuka langsung dari beranda (tanpa memuat ulang)');
 {const c=await br.newContext({viewport:{width:1366,height:800}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/tile\.openstreetmap|arcgisonline|tile\./,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(U);await pg.waitForSelector('#home .hcard',{timeout:60000});await sleep(1000);
  await pg.evaluate(()=>[...document.querySelectorAll('#home .hcard')].find(e=>/Way Apu/.test(e.textContent)).click());await sleep(2500);
  const n=await pg.evaluate(()=>document.querySelectorAll('main .chtb').length);cek('tombol PNG dan Salin data langsung ada',n>100,n);await c.close()}
 cek('tidak ada galat halaman',!err.length,err.slice(0,5));
 await br.close();console.log(`\nHasil: ${ok} lolos, ${gagal} gagal`);process.exit(gagal?1:0)})();
