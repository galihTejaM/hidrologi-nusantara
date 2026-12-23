// Uji kartu Kepekaan hidrograf (tab 5): 9 skenario CN ±10% × lag ±20%.
// 1. skenario dasar = Qp tab 5 (identik) untuk 4 HSS, sub-DAS dan DAS utuh, kala ulang dan PMF; angka kunci 518,9 dan 636,7 m³/s
// 2. tiap skenario = hasil tab 5 bila CN dan tc benar-benar diganti di isian (jalur hitung calc(), bukan mesin kepekaan)
// 3. DAS utuh: hitungan terpisah di berkas ini (SCS-CN + HSS SCS segitiga, NEH-4), tanpa memakai fungsi aplikasi
// 4. simpan-pulihkan, tidak menggambar ulang terus, kinerja CPU 4x/6x, HP 360 px dan laptop, 4 bahasa, terang/gelap, pekerjaan kosong
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_kepekaan.js
const {chromium}=require('playwright');const {TMP}=require('./folder');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const rel=(a,b)=>Math.abs(a/b-1);
(async()=>{
 const br=await chromium.launch();
 const buat=async(lb,ww,tema,contoh)=>{const c=await br.newContext(Object.assign({viewport:{width:ww,height:ww<500?780:900}},ww<500?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([lb,tm,ct])=>{if(ct)sessionStorage.setItem('hidro-contoh','1');localStorage.setItem('hidro-bahasa',lb);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-tema',tm==='dark'?'gelap':'terang')},[lb,tema,!!contoh]);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))pg.err.push(m.text())});return pg};
 // siap = halaman tidak sedang dibuka atau dipulihkan selama 2 detik berturut-turut
 const siap=async pg=>{await pg.waitForFunction(()=>{const k=document.documentElement.classList,s=typeof R==='undefined'||!R.am||typeof LAST==='undefined'||!LAST||!document.getElementById('kpbox')||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},null,{timeout:90000});await sleep(2000)};
 const ke5=async pg=>{await pg.evaluate(()=>document.querySelector('#nv button[data-i="2"]').click());await sleep(900)},buka=async pg=>{await pg.evaluate(()=>{const h=document.querySelector('#kpbox.min>h2');if(h)h.click()});await sleep(600)};
 const pg=await buat('id',360,'light');await pg.goto('http://127.0.0.1:8790/index.html');await siap(pg);
 await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji kepekaan',meta:{data:'contoh'}})})]);await sleep(1500);await siap(pg);await ke5(pg);
 // tunggu sampai pemulihan pekerjaan benar-benar selesai: LAST sub-DAS terisi dan tidak diganti lagi selama 1,5 detik (mesin CI bisa lambat)
 await pg.waitForFunction(()=>{const W=window.__kp||(window.__kp={});if(W.L!==LAST){W.L=LAST;W.t=performance.now();return false}return LAST&&LAST.sd&&sbRows().length>=2&&performance.now()-W.t>1500},null,{timeout:60000,polling:100});
 const kunci=()=>pg.evaluate(()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump&&LAST.lump.mS,qAll(LAST)])),K0=await kunci();

 console.log('1. Skenario dasar = Qp tab 5');
 const q0=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);cek(`Qp Way Apu 518,9 dan 636,7 m³/s (${q0.map(v=>v.toFixed(2))})`,Math.abs(q0[0]-518.9)<.05&&Math.abs(q0[1]-636.7)<.05,q0);
 const dasar=await pg.evaluate(()=>{const o=[],it=document.getElementById('iT'),t0=it.value,ph=document.getElementById('iQbM'),b0=[ph.value,document.getElementById('iQb').value],on=PG.polys.map(p=>p.on);
  const uji=nm=>['S','N','I','K'].forEach(k=>{const H=HidroKepekaan.hitung(LAST,k),q=LAST['q'+k],d=H.r[0].q;o.push({nm:nm+' '+k,n:H.r.length,sama:H.sama,qp:H.r[0].qp,q5:LAST['m'+k],t:H.r[0].tp===LAST['t'+k],beda:Math.max(...q.map((v,i)=>Math.abs(v-d[i])))})});
  uji('sub-DAS T2');it.value='pmf';calc();uji('sub-DAS PMF');it.value=t0;ph.value='rec';document.getElementById('iQb').value=20;calc();uji('sub-DAS resesi');ph.value=b0[0];document.getElementById('iQb').value=b0[1];
  PG.polys.forEach(p=>p.on=false);calc();o.push({nm:'utuh?',lump:!LAST.sd});uji('utuh T2');it.value='pmf';calc();uji('utuh PMF');it.value=t0;PG.polys.forEach((p,i)=>p.on=on[i]);calc();return o});
 cek('DAS utuh aktif bila sub-DAS dimatikan',dasar.find(x=>x.nm==='utuh?').lump);
 for(const x of dasar.filter(x=>x.n))cek(`${x.nm}: dasar ${x.qp.toFixed(3)} = tab 5, seluruh hidrograf sama`,x.n===9&&x.sama&&x.t&&rel(x.qp,x.q5)<=1e-12&&x.beda<=1e-9*x.q5,x);
 cek('angka tab 5 kembali sama',await kunci()===K0);

 console.log('2. Skenario = tab 5 dengan isian CN dan tc diganti (HSS SCS, sub-DAS dan PMF)');
 for(const T of ['T2','pmf']){const A=await pg.evaluate(T=>{const e=i=>document.getElementById(i),it=e('iT'),t0=it.value;if(T==='pmf'){it.value='pmf';calc()}
   const H=HidroKepekaan.hitung(LAST,'S'),cn=LAST.CN,tc=LAST.tc,s0=[e('iCN').value,e('iTc').value,e('iTcm').value],o=H.r.map(s=>{e('iCN').value=cn*s.fCN;e('iTc').value='man';e('iTcm').value=tc*s.fLag;calc();return{c:s.c,l:s.l,k:s.qp,a:LAST.mS,tk:s.tp,ta:LAST.tS,sd:!!LAST.sd}});
   [e('iCN').value,e('iTc').value,e('iTcm').value]=s0;it.value=t0;calc();return o},T);
  A.forEach(x=>cek(`${T} CN ${x.c*10}%, lag ${x.l*20}%: ${x.k.toFixed(2)} vs isian diganti ${x.a.toFixed(2)} m³/s`,x.sd&&rel(x.k,x.a)<1e-9&&x.tk===x.ta,x))}
 cek('angka tab 5 kembali sama',await kunci()===K0);

 console.log('3. DAS utuh vs hitungan terpisah (SCS-CN λ 0,2 dan HSS SCS segitiga)');
 const U=await pg.evaluate(()=>{const on=PG.polys.map(p=>p.on);PG.polys.forEach(p=>p.on=false);calc();const H=HidroKepekaan.hitung(LAST,'S'),o={P:LAST.ord,CN:LAST.CN,tc:LAST.tc,A:LAST.A,Qb:LAST.Qb,sh:LAST.shS,lam:LAST.Ia/LAST.Sx,r:H.r.map(x=>({fCN:x.fCN,fLag:x.fLag,qp:x.qp,vol:x.vol,tp:x.tp}))};PG.polys.forEach((p,i)=>p.on=on[i]);calc();return o});
 console.log('    bentuk HSS',U.sh,'λ',U.lam.toFixed(3));
 for(const s of U.r){const S=25400/(U.CN*s.fCN)-254,Ia=U.lam*S;let c=0,p0=0;const pe=U.P.map(p=>{c+=p;const e=c>Ia?(c-Ia)**2/(c-Ia+S):0,d=e-p0;p0=e;return d});
  const Tp=.5+.6*U.tc*s.fLag,Qu=.208*U.A/Tp,Tb=2.67*Tp,u=[];for(let t=0;t<Tb+1;t++)u.push(t>=Tb?0:t<=Tp?Qu*t/Tp:Qu*(Tb-t)/(Tb-Tp));const j=1000*U.A/3600/u.reduce((a,v)=>a+v,0),q=[];
  pe.forEach((e,i)=>u.forEach((v,k)=>q[i+k]=(q[i+k]||0)+e*v*j));const qp=Math.max(...q)+U.Qb,vol=p0*U.A/1000;
  cek(`CN×${s.fCN} lag×${s.fLag}: Qp ${s.qp.toFixed(2)} vs ${qp.toFixed(2)}; volume ${s.vol.toFixed(3)} vs Pe·A ${vol.toFixed(3)} juta m³`,rel(s.qp,qp)<1e-6&&rel(s.vol,vol)<1e-6,s)}

 console.log('4. Kartu di HP 360 px');
 const T0=await pg.evaluate(()=>{const b=document.getElementById('kpbox');return{h:b.querySelector('h2').textContent,min:b.classList.contains('min'),isi:document.getElementById('kpres').innerHTML,norc:b.classList.contains('norc'),seb:b.previousElementSibling.id}});
 cek('kartu 5.8 terlipat sesudah Cek kewajaran, belum dihitung sebelum dibuka',/^5\.8Kepekaan/.test(T0.h)&&T0.min&&T0.isi===''&&T0.norc&&T0.seb==='ckbox',T0);
 await buka(pg);await pg.waitForFunction(()=>document.querySelectorAll('#kpres .chtb').length>=2,null,{timeout:20000}).catch(()=>{});await sleep(500);const baca=q=>q.evaluate(()=>({b:[...document.querySelectorAll('#kpres table tr')].map(r=>[...r.cells].map(c=>c.textContent)),k:[...document.querySelectorAll('#kpres .k b')].map(x=>x.textContent),w:document.querySelectorAll('#kpres .w').length,g:document.querySelectorAll('#kpres svg.ch path[fill=none]').length,sw:[...document.querySelectorAll('#kpres svg.ch path[fill=none]')].map(p=>+p.getAttribute('stroke-width')),alat:[...document.querySelectorAll('#kpres .chtb [data-cha]')].map(x=>x.dataset.cha)}));
 const B=await baca(pg);cek('kesembilan baris terlihat tanpa dipotong',await pg.evaluate(()=>[...document.querySelectorAll('#kpres table tr')].every(r=>r.offsetHeight>0)));cek('tabel 9 skenario, Qp dasar 518,9',B.b.length===10&&B.b[1][1]==='518,9'&&B.k[0]==='518,9 m³/s'&&!B.w,B);
 cek('grafik 9 garis, garis dasar paling tebal dan paling atas',B.g===9&&B.sw[8]===Math.max(...B.sw)&&B.sw.filter(x=>x<2).length===4,B.sw);
 cek('tombol salin, PNG, CSV untuk grafik dan tabel',B.alat.filter(x=>x==='csv').length>=1&&B.alat.length>=5,B.alat);
 cek('tujuan tampil utuh (tidak terpotong), rincian fungsi terlipat',await pg.evaluate(()=>{const d=document.getElementById('kptuju');const s=document.querySelector('#kpbox .sub');return /^Tujuan: .*meleset\.$/.test(s.textContent.trim())&&s.scrollHeight<=s.clientHeight+1&&d&&!d.open&&d.querySelectorAll('li').length===4}));
 const W=await pg.evaluate(()=>({s:document.documentElement.scrollWidth,c:document.documentElement.clientWidth,b:document.getElementById('kpbox').getBoundingClientRect().right}));cek('tanpa geser samping',W.s<=W.c+1&&W.b<=360,W);
 await (await pg.$('#kpbox')).screenshot({path:TMP+'/uji-kepekaan-hp.png'});
 const mut=await pg.evaluate(async()=>{let n=0;const m=new MutationObserver(x=>n+=x.length);m.observe(document.getElementById('kpres'),{childList:true,subtree:true});await new Promise(r=>setTimeout(r,2500));m.disconnect();return n});cek('tidak menggambar ulang saat diam',mut===0,mut);
 // di HP kartu lain menutup saat kartu dibuka: buka kartu hidrograf untuk memilih, lalu kembali ke kartu kepekaan
 await pg.evaluate(()=>{const h=document.querySelector('#hssp').closest('.cc').querySelector('h2');if(h.parentNode.classList.contains('min'))h.click()});await sleep(500);
 await pg.selectOption('#hssp','N');await sleep(900);await buka(pg);await pg.waitForFunction(()=>{const r=document.querySelectorAll('#kpres table tr')[1];return r&&r.cells[1].textContent==='516,2'},null,{timeout:8000}).catch(()=>{});const N=await baca(pg);cek('HSS Snyder dipilih di Hidrograf banjir: Qp dasar 516,2',N.b[1][1]==='516,2',N.b[1]);
 cek('angka tab 5 tidak berubah',await kunci()===K0);
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value=80;calc()});const m80=await pg.evaluate(()=>f(LAST.mN,1));await pg.waitForFunction(m=>{const r=document.querySelectorAll('#kpres table tr')[1];return r&&r.cells[1].textContent===m},m80,{timeout:8000}).catch(()=>{});const C=await baca(pg);cek('ikut berubah saat CN diganti 80',C.b[1][1]===m80&&C.b[1][1]!=='516,2',[C.b[1],m80]);
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value=95;calc()});await sleep(600);cek('CN dibatasi 99 dan diberi keterangan',await pg.waitForFunction(()=>/CN dibatasi paling besar 99/.test(document.getElementById('kpres').textContent),null,{timeout:8000}).then(()=>true,()=>false));
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value=75;calc()});await sleep(600);cek('angka tab 5 kembali sama',await kunci()===K0);
 const cdp=await pg.context().newCDPSession(pg);for(const r of [4,6]){await cdp.send('Emulation.setCPUThrottlingRate',{rate:r});const ms=await pg.evaluate(()=>{const t=performance.now();HidroKepekaan.hitung(LAST,'S');return performance.now()-t});cek(`hitung 9 skenario, CPU diperlambat ${r}x: ${ms.toFixed(0)} ms (< 500)`,ms<500)}await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});

 console.log('5. Simpan dan pulihkan');
 await pg.evaluate(()=>HidroProyek.save());await sleep(900);const F=await pg.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields);
 cek('hanya #kphss yang tersimpan, mengikuti #hssp',F['#kphss']==='N'&&F['#hssp']==='N'&&Object.keys(F).filter(k=>/kp(box|hss|res)/.test(k)).length===1,Object.keys(F).filter(k=>/kp/.test(k)));
 await pg.reload();await siap(pg);await sleep(2500);await ke5(pg);await buka(pg);const Z=await baca(pg);cek('pilihan HSS dan hasil kembali sama; angka tab 5 sama',Z.b[1][1]==='516,2'&&await kunci()===K0,Z.b[1]);
 cek('tanpa galat halaman',!pg.err.length,pg.err);await pg.context().close();

 console.log('6. Bahasa, tema, laptop');
 await Promise.all([['id',1366,'light'],['id',360,'dark'],['en',360,'dark'],['zh',360,'light'],['ja',1366,'dark']].map(async([lb,w,tm])=>{const q=await buat(lb,w,tm,true);await q.goto('http://127.0.0.1:8790/index.html');await siap(q);await ke5(q);await buka(q);await q.evaluate(()=>document.querySelectorAll('#kpbox details').forEach(d=>d.open=true));await sleep(1200);
  const r=await q.evaluate(()=>{const b=document.getElementById('kpbox'),t=[],w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(!n.parentElement.closest('.notr')&&/\b(dan|yang|untuk|dari|jam|waktu|garis|dasar|skenario|selisih|terhadap|tidak|dengan|hidrograf|debit|sama|perlu|kepekaan|puncak)\b/i.test(n.nodeValue))t.push(n.nodeValue.trim());
   const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),px=cs=>{cv.clearRect(0,0,1,1);cs.forEach(c=>{cv.fillStyle=c;cv.fillRect(0,0,1,1)});return[...cv.getImageData(0,0,1,1).data].slice(0,3)},lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   let mn=99,di='';b.querySelectorAll('p,li,span,td,th,b,label,summary,.sub,.sm').forEach(e=>{if(e.closest('.stn')||!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const L=[];for(let x=e;x;x=x.parentElement){const k=getComputedStyle(x);if(k.backgroundImage!=='none'&&x!==b&&b.contains(x))return;L.unshift(k.backgroundColor)}const a=lum(px(['#fff',...L])),c=lum(px(['#fff',...L,getComputedStyle(e).color])),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);if(r<mn){mn=r;di=e.textContent.slice(0,40)}});
   return{t:[...new Set(t)],mn,di,s:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,n:b.querySelectorAll('table tr').length,sf:getComputedStyle(document.documentElement).getPropertyValue('--sf').trim(),tpl:b.textContent.includes('${'),lg:[...b.querySelectorAll('.lgc')].map(x=>x.textContent.trim())}});
  if(lb!=='id')cek(`${lb}: tidak ada sisa teks Indonesia`,!r.t.length&&(lb==='en'||!r.lg.some(x=>/lag/.test(x))),[r.t,r.lg]);cek(`${lb} ${w}px ${tm}: 9 skenario, kontras terkecil ${r.mn.toFixed(2)} ≥ 4,5, tanpa geser samping`,r.n===10&&r.mn>=4.5&&r.s&&!r.tpl&&(tm==='dark')===(r.sf!=='#fff'),r);cek(`${lb}: tanpa galat`,!q.err.length,q.err);
  await (await q.$('#kpbox')).screenshot({path:`${TMP}/uji-kepekaan-${lb}-${w}-${tm}.png`});await q.context().close()}));

 console.log('7. Pekerjaan kosong');
 {const q=await buat('id',360,'light');await q.goto('http://127.0.0.1:8790/index.html');await siap(q);await Promise.all([q.waitForNavigation({waitUntil:'commit'}),q.evaluate(()=>{HidroProyek.create({name:'Uji kosong',meta:{awal:'kosong'}})})]);await sleep(1500);await q.waitForFunction(()=>window.HidroKosong&&HidroKosong.aktif()&&document.getElementById('kpbox')&&!document.documentElement.classList.contains('restoring'),null,{timeout:60000});await sleep(1500);await ke5(q);await buka(q);
  const r=await q.evaluate(()=>({t:document.getElementById('kpres').textContent,tb:document.querySelectorAll('#kpres table').length,v:document.getElementById('kpbox').offsetHeight}));cek('pekerjaan kosong: tidak ada angka palsu, tanpa galat',!r.tb&&!q.err.length,{r,e:q.err});await q.screenshot({path:TMP+'/uji-kepekaan-kosong.png'});await q.context().close()}
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
