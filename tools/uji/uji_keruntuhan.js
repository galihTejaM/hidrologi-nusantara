// Uji kartu Keruntuhan bendungan (tab 5): rumus terhadap contoh terbitan, penelusuran terhadap solusi analitik, simpan-pulihkan,
// isi laporan, angka banjir rencana tetap, 4 bahasa, HP 360 px dan laptop, tema terang dan gelap.
// Acuan: HEC TD-39 (2014) contoh bendungan 42,9 m; Wahl (2004) / USBR PAP-0939 studi kasus dua muka air;
//        Hayami (1951) solusi adveksi-difusi linier. Angka acuan disalin dari terbitan, bukan dari aplikasi.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_keruntuhan.js
const {chromium}=require('playwright');const {TMP}=require('./folder');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const M=require('../../www/js/keruntuhan.js');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const dekat=(n,a,b,tol)=>cek(`${n}: ${(+a).toPrecision(5)} vs acuan ${b}`,Math.abs(a/b-1)<=tol,{a,b});
(async()=>{
 console.log('1. HEC TD-39: Vw 357,98 juta m³, hw 44,26 m, hb 42,9 m, limpas, berinti');
 {const V=357.98e6,F=M.froehlich(V,42.9,true),m=M.mlm(V,44.26,true),G=M.vonThun(V,44.26,true);
  dekat('Froehlich lebar bukaan (m)',F.B,281.5,5e-4);dekat('Froehlich lebar dasar (m)',F.B-F.z*42.9,221.4,5e-4);dekat('Froehlich waktu (jam)',F.t,2.95,2e-3);
  dekat('MacDonald volume tergerus (m³)',m.Ver,1.70556e6,1e-4);dekat('MacDonald waktu (jam)',m.t,3.32,2e-3);
  dekat('Von Thun lebar (m)',G.B,165.6,1e-3);dekat('Von Thun waktu (jam)',G.t,1.14,5e-3)}
 console.log('2. Wahl (2004): muka air 436,68 m dan 443,18 m, dasar 423,67 m');
 for(const [V,el,a] of [[45.6e6,436.68,{f:2660,m:4750,B:93.6,t:1.63,v:87.5,vt:.51,Ver:146000}],[273e6,443.18,{f:7440,m:11700,B:166,t:4.19,v:104,vt:.64,Ver:787000}]]){
  const hw=el-423.67,F=M.froehlich(V,24.69,false),G=M.vonThun(V,hw,true);
  dekat('Qp Froehlich',M.qpFroehlich(V,hw),a.f,5e-3);dekat('Qp MacDonald',M.qpMLM(V,hw),a.m,5e-3);dekat('lebar Froehlich',F.B,a.B,5e-3);dekat('waktu Froehlich',F.t,a.t,5e-3);dekat('lebar Von Thun',G.B,a.v,5e-3);dekat('waktu Von Thun',G.t,a.vt,1e-2);dekat('volume tergerus MacDonald',M.mlm(V,hw,false).Ver,a.Ver,5e-3)}
 {const R=M.bobol({V:45.6e6,hw:13.01});dekat('rentang 95% bawah',R.r95[0],1410,5e-3);dekat('rentang 95% atas',R.r95[1],6110,5e-3)}
 console.log('3. Persamaan Wetmore & Fread dan segitiga (hitungan tangan)');
 // tangan, satuan asal: B 200 ft, H 50 ft, As 500 acre, tf 1 jam: γ = 58,5; √H = 7,0711; Q = 3,1·200·353,55·(58,5/65,571)³ = 155.665 cfs = 4.407,9 m³/s
 dekat('Q bukaan (m³/s)',M.qpBukaan(200*.3048,1,50*.3048,500*4046.8564224),4407.9,1e-3);
 dekat('batas seketika = 3,1·B·H^1,5',M.qpBukaan(200*.3048,0,50*.3048,500*4046.8564224),3.1*200*50**1.5*.3048**3,1e-9);
 {const R=M.bobol({V:5e6,hw:20,limpas:true});dekat('luas segitiga = Vw',R.Qp*R.tb*3600/2,5e6,1e-12);
  const K=M.bobol({V:1e6,hw:10,limpas:true});cek('waktu bukaan terlalu panjang dibatasi ½ waktu dasar',K.potong&&K.tp===K.tb/2,K)}
 cek('isian kosong tidak dihitung',M.bobol({hw:NaN,V:5e6})===null&&M.bobol({hw:10,V:0})===null);

 const br=await chromium.launch();
 const buat=async(lb,ww,tema,contoh)=>{const c=await br.newContext(Object.assign({viewport:{width:ww,height:ww<500?780:900}},ww<500?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([lb,tm,ct])=>{if(ct)sessionStorage.setItem('hidro-contoh','1');localStorage.setItem('hidro-bahasa',lb);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');addEventListener('DOMContentLoaded',()=>document.documentElement.dataset.theme=tm)},[lb,tema,!!contoh]);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));return pg};
 // siap = halaman tidak sedang dibuka atau dipulihkan selama 2 detik berturut-turut
 const siap=async pg=>{await pg.waitForFunction(()=>{const k=document.documentElement.classList,s=typeof R==='undefined'||!R.am||typeof LAST==='undefined'||!LAST||!document.getElementById('krbox')||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},null,{timeout:90000});await sleep(2000)};
 const ke5=async pg=>{await pg.evaluate(()=>document.querySelector('#nv button[data-i="9"]').click());await sleep(900);await pg.evaluate(()=>{const h=document.querySelector('#krbox.min>h2');if(h)h.click()});await sleep(200)};
 const isiSemua=async pg=>{/* hw dan Vw diisi dari kartu Geometri bangunan */await pg.evaluate(()=>{for(const[k,v]of[['krbhw','20'],['krbv','5']]){const e=document.getElementById(k);e.value=v;for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}});for(let i=0;i<2;i++)await pg.click('#krbadd');
  const T=[['Desa Hulu','4','0.004','30','2','0.04','85'],['Kota Hilir','15','0.002','50','2','0.035','']];for(let i=0;i<2;i++){const k=['nm','x','S0','B','z','n','el'];for(let j=0;j<7;j++)await pg.fill(`#krbox [name="krb_${i}_${k[j]}"]`,T[i][j])}await sleep(500)};
 const pg=await buat('id',360,'light');await pg.goto('http://127.0.0.1:8790/index.html');await siap(pg);
 await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji keruntuhan',meta:{data:'contoh'}})})]);await sleep(1500);await siap(pg);

 console.log('4. Penelusuran terhadap dua solusi analitik');
 // a) persamaan kontinu Muskingum-Cunge (difusi memakai turunan campuran): responsnya sebaran Poisson-eksponensial,
 //    H(s) = exp[−x·s/(c + D·s/c)], jumlah ruas acak Poisson(c·x/D) dengan waktu eksponensial rata-rata D/c². b) gelombang difusi Hayami (1951).
 const A=await pg.evaluate(()=>{const o=[];for(const [x,S0,B,n] of [[10,.001,40,.035],[30,.0005,60,.035],[50,.001,60,.035],[20,.004,30,.04],[4,.004,30,.04],[25,.01,30,.04]]){
   const R=HidroRuntuh.bobol({V:5e6,hw:20,limpas:true}),H=HidroRuntuh.telusur(R,[{nm:'P',x,S0,B,z:2,n,el:NaN}],0,{mcKX,muskingum}),m=mcKX(x,R.Qp/2,B,2,S0,n),D=R.Qp/2/(2*m.T*S0),X=x*1000,I=H.hulu,ni=Math.ceil(R.tb/H.dt)+1,N=Math.min(H.n,3000),dt=H.dt*3600;
   const conv=(h,a0)=>{let pk=0,ip=0;for(let i=0;i<N;i++){let s=a0*I[i];for(let j=0;j<=Math.min(i,ni);j++)s+=I[j]*h[i-j];if(s>pk){pk=s;ip=i}}return[pk,ip*H.dt]};
   const h=[0],w=[0],a=m.c*X/D,th=D/m.c**2;for(let i=1;i<N;i++){const t=i*dt;h.push(X/(2*Math.sqrt(Math.PI*D)*t**1.5)*Math.exp(-((X-m.c*t)**2)/(4*D*t))*dt);
    let lt=-a-t/th+Math.log(a/th),s=Math.exp(lt);for(let k=1;k<4*a+60;k++){lt+=Math.log(a*t/th/k/(k+1));s+=Math.exp(lt)}w.push(s*dt)}
   const y=conv(h,0),z=conv(w,Math.exp(-a)),t=H.titik[0];o.push({x,S0,Pe:a,qh:y[0],qm:z[0],tm:z[1],q:t.qp,t:t.tp,ah:t.qh,vol:t.vol/R.V})}return o});
 A.forEach(a=>{const r=(u,v)=>Math.abs(u/v-1);cek(`x ${a.x} km, S0 ${a.S0}: Qp ${a.q.toFixed(0)} vs solusi eksak ${a.qm.toFixed(0)} m³/s, puncak ${a.t.toFixed(2)} vs ${a.tm.toFixed(2)} jam (≤ 2%)`,r(a.q,a.qm)<=.02&&r(a.t,a.tm)<=.02,a);
  cek(`  pemeriksa Hayami ${a.ah.toFixed(0)} vs hitungan terpisah ${a.qh.toFixed(0)} m³/s (≤ 2%); volume ${(a.vol*100).toFixed(2)}%`,r(a.ah,a.qh)<=.02&&Math.abs(a.vol-1)<=.005,a);
  if(a.Pe>=40)cek(`  sungai curam (Pe ${a.Pe.toFixed(0)}): Muskingum-Cunge = Hayami (≤ 2%)`,r(a.q,a.qh)<=.02,a);else console.log(`    (Pe ${a.Pe.toFixed(1)}: Muskingum-Cunge ${((a.q/a.qh-1)*100).toFixed(1)}% terhadap Hayami)`)});

 console.log('5. Kartu, kosong, dan angka banjir rencana tetap');
 await ke5(pg);const kunci=()=>pg.evaluate(()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump&&LAST.lump.mS,qAll(LAST)])),K0=await kunci();
 const qk=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);cek(`Qp Way Apu 518,9 dan 636,7 m³/s (${qk.map(v=>v.toFixed(2))})`,Math.abs(qk[0]-518.9)<.05&&Math.abs(qk[1]-636.7)<.05,qk);
 const L=await pg.evaluate(()=>{const b=document.getElementById('krbox');return{h:b.querySelector('h2').textContent,t:document.getElementById('krbres').textContent,n:b.classList.contains('norc'),p:b.previousElementSibling.className,p2:!!b.closest('#p9')}});
 cek('kartu 8.4 di tab 8, kosong ditandai, tidak masuk laporan',/^8\.4/.test(L.h)&&/\[data perlu dilengkapi 8\.1 Geometri bangunan\]/.test(L.t)&&L.n&&L.p2,L);
 const lapor=()=>pg.evaluate(async()=>{const I=await rcIR();return{h:I.filter(b=>b.t==='h2c'&&/Keruntuhan/.test(b.x)).length,tb:I.filter(b=>b.t==='tbl'&&/Perbandingan rumus|Debit dan muka air di hilir|Data masukan .*Keruntuhan/.test(b.cap)).map(b=>({c:b.cap,n:b.rows.length,r:JSON.stringify(b.rows)})),im:I.filter(b=>b.t==='img'&&/keruntuhan/i.test(b.cap)).length}});
 cek('laporan tanpa data bendungan tidak memuat bab ini',(await lapor()).h===0);
 await isiSemua(pg);
 const D=await pg.evaluate(()=>{const e=document.getElementById('krbres');return{k:[...e.querySelectorAll('.k b')].map(x=>x.textContent),r:[...e.querySelectorAll('table')].map(t=>[...t.rows].map(r=>[...r.cells].map(c=>c.textContent))),svg:!!e.querySelector('svg.ch'),norc:document.getElementById('krbox').classList.contains('norc')}});
 const R=M.bobol({V:5e6,hw:20,limpas:true});cek('Qp di kartu = mesin hitung',D.k[0].split(' ')[0].replace('.','')===String(Math.round(R.Qp)),{D:D.k,q:R.Qp});
 cek('3 rumus, 2 titik hilir, grafik tampil',D.r[0].length===4&&D.r[1].length===3&&D.svg&&!D.norc,D.r);
 {const n=v=>+v.replace(/\./g,'').replace(',','.');const a=D.r[1][1],b=D.r[1][2];cek('Qp turun dan waktu tiba bertambah ke hilir; elevasi = dasar + kedalaman',n(a[1])>n(b[1])&&n(b[2])>n(a[2])&&Math.abs(n(a[5])-85-n(a[3]))<.011&&b[5]==='-',{a,b})}
 const RP=await lapor();cek('laporan memuat bab, isian, 2 tabel, dan grafik',RP.h===1&&RP.tb.length===3&&RP.im===1&&/Kota Hilir/.test(RP.tb.map(t=>t.r).join()),RP);
 await pg.click('#krbadd');await sleep(400);cek('titik belum lengkap ditandai',await pg.evaluate(()=>/Titik 3.*\[data perlu dilengkapi\]/.test(document.getElementById('krbres').textContent)));
 await pg.click('#krbox [name="krbdel"][value="2"]');await sleep(400);
 cek('angka banjir rencana identik sesudah kartu diisi',await kunci()===K0);
 await pg.fill('#krbox [name="krb_0_nm"]','<img src=x onerror=window.__x=1>');await sleep(500);cek('nama titik aman dari HTML',await pg.evaluate(()=>!window.__x&&!document.querySelector('#krbres img')));await pg.fill('#krbox [name="krb_0_nm"]','Desa Hulu');await sleep(400);

 {// sungai landai: peringatan dan Qp pembanding tampil
  await pg.fill('#krbox [name="krb_1_S0"]','0.0005');await sleep(500);cek('sungai landai diberi peringatan dan Qp pembanding',await pg.evaluate(()=>/Sungai landai\..*Kota Hilir [\d.]+ m³\/s/.test(document.getElementById('krbres').textContent)));await pg.fill('#krbox [name="krb_1_S0"]','0.002');await sleep(400)}

 console.log('6. Tampilan HP 360 px dan kinerja');
 const W=await pg.evaluate(()=>{const b=document.getElementById('krbox');return{s:document.documentElement.scrollWidth,c:document.documentElement.clientWidth,b:b.getBoundingClientRect().right,kecil:[...b.querySelectorAll('.krbp .btn,#krbadd,.krbp input')].filter(x=>x.getBoundingClientRect().height<30).length}});cek('tanpa geser samping, tombol cukup besar',W.s<=W.c+1&&W.b<=360&&!W.kecil,W);
 await pg.screenshot({path:TMP+'/uji-keruntuhan-awal.png'});await (await pg.$('#krbox')).screenshot({path:TMP+'/uji-keruntuhan-hp.png'});
 const cdp=await pg.context().newCDPSession(pg);for(const r of [4,6]){await cdp.send('Emulation.setCPUThrottlingRate',{rate:r});const ms=await pg.evaluate(()=>{const p=[...Array(8).keys()].map(i=>({nm:'P'+i,x:5+i*8,S0:.001,B:40,z:2,n:.035,el:NaN})),t=performance.now(),R=HidroRuntuh.bobol({V:5e6,hw:20,limpas:true});HidroRuntuh.telusur(R,p,0,{mcKX,muskingum});return performance.now()-t});cek(`8 titik sampai 61 km, CPU diperlambat ${r}x: ${ms.toFixed(0)} ms (< 500)`,ms<500)}await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});

 console.log('7. Simpan dan pulihkan; pekerjaan lama tanpa isian ini');
 await pg.evaluate(()=>HidroProyek.save());await sleep(900);
 const F=await pg.evaluate(async()=>{const p=HidroProyek.current();return p?(await HidroProyek.get(p.id)).fields:null});
 cek('isian tersimpan (#krbhw, #krbdata), tanpa kunci ganda',F&&F['#krbhw']==='20'&&JSON.parse(F['#krbdata']).length===2&&!Object.keys(F).some(k=>/krb_/.test(k)),F&&Object.keys(F).filter(k=>/krb/.test(k)));
 if(F){await pg.reload();await siap(pg);await sleep(2500);await ke5(pg);const Z=await pg.evaluate(()=>({k:[...document.querySelectorAll('#krbres .k b')].map(x=>x.textContent),n:[...document.querySelectorAll('#krbox [name$="_nm"]')].map(x=>x.value)}));
  cek('isian dan hasil kembali sama',JSON.stringify(Z.k)===JSON.stringify(D.k)&&Z.n.join()==='Desa Hulu,Kota Hilir',Z);cek('angka banjir rencana sama sesudah dibuka ulang',await kunci()===K0)}
 cek('tanpa galat halaman',!pg.err.length,pg.err);await pg.context().close();

 console.log('8. Bahasa, tema gelap, laptop');
 for(const [lb,w,tm] of [['id',1366,'dark'],['en',360,'dark'],['zh',360,'light'],['ja',1366,'light']]){const q=await buat(lb,w,tm,true);await q.goto('http://127.0.0.1:8790/index.html');await siap(q);await ke5(q);await isiSemua(q);await q.evaluate(()=>document.querySelectorAll('#krbox details').forEach(d=>d.open=true));await sleep(900);
  const r=await q.evaluate(()=>{const b=document.getElementById('krbox'),t=[],w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(!n.parentElement.closest('.notr')&&/\b(dan|yang|untuk|dari|jam|titik|debit|bukaan|waktu|lebar|puncak|bendungan|isian|luas|volume tampungan|sungai|tinggi)\b/i.test(n.nodeValue)&&!/Desa|Kota/.test(n.nodeValue))t.push(n.nodeValue.trim());
   // kontras teks terhadap latar pertama yang tidak tembus pandang
   const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),px=(cs)=>{cv.clearRect(0,0,1,1);cs.forEach(c=>{cv.fillStyle=c;cv.fillRect(0,0,1,1)});return[...cv.getImageData(0,0,1,1).data].slice(0,3)},lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   let mn=99,di='';b.querySelectorAll('h3,p,span,td,th,b,label,legend,summary,small,.sub,.sm').forEach(e=>{if(e.closest('.stn')||!e.offsetParent||!e.textContent.trim()||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const L=[];for(let x=e;x;x=x.parentElement){const k=getComputedStyle(x);if(k.backgroundImage!=='none'&&x!==b&&b.contains(x))return;L.unshift(k.backgroundColor)}const bg=px(['#fff',...L]),fg=px(['#fff',...L,getComputedStyle(e).color]),a=lum(bg),c=lum(fg),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);if(r<mn){mn=r;di=e.textContent.slice(0,40)}});
   return{t:[...new Set(t)],mn,di,s:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1}});
  if(lb!=='id')cek(`${lb}: tidak ada sisa teks Indonesia`,!r.t.length,r.t);cek(`${lb} ${w}px ${tm}: kontras terkecil ${r.mn.toFixed(2)} ≥ 4,5; tanpa geser samping`,r.mn>=4.5&&r.s,r.di);cek(`${lb}: tanpa galat`,!q.err.length,q.err);
  await (await q.$('#krbox')).screenshot({path:`${TMP}/uji-keruntuhan-${lb}-${w}.png`});await q.context().close()}
 console.log('9. Pekerjaan kosong');
 {const q=await buat('id',360,'light');await q.goto('http://127.0.0.1:8790/index.html');await siap(q);await Promise.all([q.waitForNavigation({waitUntil:'commit'}),q.evaluate(()=>{HidroProyek.create({name:'Uji kosong',meta:{awal:'kosong'}})})]);await sleep(1500);await q.waitForFunction(()=>window.HidroKosong&&HidroKosong.aktif()&&document.getElementById('krbox')&&!document.documentElement.classList.contains('restoring'),null,{timeout:60000});await sleep(1500);
  const r=await q.evaluate(()=>({v:document.getElementById('krbhw').value+document.getElementById('krbv').value,t:/\[data perlu dilengkapi 8\.1 Geometri bangunan\]/.test(document.getElementById('krbres').textContent),n:document.getElementById('krbox').classList.contains('norc'),k:HidroKosong.aktif()}));
  cek('pekerjaan kosong: kartu tanpa isian, ditandai, tidak masuk laporan, tanpa galat',r.k&&!r.v&&r.t&&r.n&&!q.err.length,{r,e:q.err});await q.context().close()}
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
