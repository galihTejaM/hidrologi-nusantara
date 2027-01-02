// Uji kartu 5.5 Skenario HSS 1, 2, 3 harian hujan ekstrem.
// 1. skenario 1 hari = Qp tab 5 (518,9 m³/s; DAS utuh 636,7 m³/s); hujan harian = seri maksimum tahunan tab 4, dengan dan tanpa koreksi bias
// 2. hujan rencana 2 dan 3 hari vs hitungan terpisah di berkas ini (jumlah berjalan + Gumbel momen Chow)
// 3. DAS utuh vs hitungan terpisah (SCS-CN menerus, laju resapan minimum, HSS SCS segitiga); per sub-DAS: neraca volume
// 4. laju resapan minimum dari HSG, deret terputus, PMF, data kurang dari 10 tahun, pola PSA 48 jam, faktor jam tetap
// 5. simpan-pulihkan, tidak menggambar ulang terus, kinerja CPU 4x/6x, HP 360 px dan laptop, 4 bahasa, terang/gelap, pekerjaan kosong
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_skenario_harian.js
const {chromium}=require('playwright');const {TMP}=require('./folder');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const rel=(a,b)=>Math.abs(a/b-1),jml=a=>a.reduce((x,v)=>x+v,0);
(async()=>{
 const br=await chromium.launch();
 const buat=async(lb,ww,tema)=>{const c=await br.newContext(Object.assign({viewport:{width:ww,height:ww<500?780:900}},ww<500?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(([lb,tm])=>{sessionStorage.setItem('hidro-contoh','1');localStorage.setItem('hidro-bahasa',lb);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-tema',tm)},[lb,tema]);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))pg.err.push(m.text())});return pg};
 const siap=(pg,kosong)=>pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&!(LAST&&LAST.sd))||!window.HidroProyek||!document.getElementById('hdbox')||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},!!kosong,{timeout:120000});
 const ke5=async pg=>{await pg.evaluate(()=>document.querySelector('#nv button[data-i="2"]').click());await sleep(700);await pg.evaluate(()=>{const h=document.querySelector('#hdbox.min>h2');if(h)h.click()});await sleep(700)};
 const buka=async(lb,w,tm)=>{const pg=await buat(lb,w,tm);await pg.goto('http://127.0.0.1:8790/index.html');await siap(pg);return pg};
 const proyek=async(pg,meta)=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji skenario',meta:m})},meta)]);await sleep(1500);await siap(pg,meta.awal==='kosong')};
 const baca=q=>q.evaluate(()=>[...document.querySelectorAll('#hdres .hdtb tr')].map(r=>[...r.cells].map(c=>c.textContent.trim())));

 const angka=(async()=>{const pg=await buka('id',1300,'terang');
  const a=await pg.evaluate(()=>{const S=(id,v)=>{document.getElementById(id).value=v},hd=(k,fc)=>{const H=HidroBerurutan.hitung(LAST,k||'S',fc||0);return H.kurang?H:{r:H.r.map(x=>({n:x.n,R:x.R,P:x.P,Pe:x.Pe,qp:x.qp,tp:x.tp,vol:x.vol,thn:x.thn,data:x.data,hari:x.hari,semua:x.semua})),tahun:H.tahun}},o={};
   const K=()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump&&LAST.lump.mS,qAll(LAST)]),k0=K(),met=document.getElementById('iM').value;
   o.A=HidroBerurutan.harian();o.am=R.am;o.T=LAST.Tk;o.semua=['S','N','I','K'].map(k=>[hd(k).r[0].qp,LAST['m'+k],hd(k).r[0].tp,LAST['t'+k]]);o.bawaan=hd();o.A2=LAST.A;o.fc=hd('S',.65);o.fc2=hd('S',1.3);
   if([...document.getElementById('iM').options].some(x=>x.value==='gumbel')){S('iM','gumbel');S('iT',String(R.T.indexOf(100)));calc();o.gum=hd();S('iM',met)}
o.pmf=[true,false].map(sub=>{const on=PG.polys.map(p=>p.on);if(!sub)PG.polys.forEach(p=>p.on=false);S('iT','pmf');calc();const q=qAll(LAST).find(x=>x.T==='PMF'),h=['S','N','I','K'].map(k=>{const H=HidroBerurutan.hitung(LAST,k,.65);return{T:H.T,k,q:q[k],P:q.P,r:H.r.map(x=>({n:x.n,R:x.R,qp:x.qp,tp:x.tp,vol:x.vol,Pe:x.Pe,data:x.data}))}});
    const P=LAST.ord.slice(),B=HidroBerurutan.bahan(LAST,'S',0);S('iT',String(R.T.indexOf(2)));calc();const lain=HidroBerurutan.pmf(HidroBerurutan.bahan(LAST,'S',.65)).r.map(x=>x.qp);PG.polys.forEach((p,i)=>p.on=on[i]);
    const m0=ARF.m,p0=ARF.pmp;ARF.m='arr';ARF.pmp=true;const arf=[1,2,3].map(n=>[B.arf(n,'PMF'),arfARR(LAST.A,'pmp',ARF.reg,1440*n)]);const tab4=()=>[1,2,3].map(n=>B.arf(n,'PMF')),v0=ARF.vp,t0=ARF.vt;ARF.m='mant';ARF.vt={2:.9,100:.8};ARF.vp=.6;const man=[tab4()];ARF.vp=null;man.push(tab4());ARF.vp=.6;ARF.pmp=false;man.push(tab4());ARF.vp=v0;ARF.vt=t0;ARF.m=m0;ARF.pmp=p0;return{h,P,lain,arf,man}});calc();
   S('iHy','psa48');calc();o.psa=hd();o.psa24=(()=>{S('iHy','psa');S('iTd',24);calc();return hd()})();S('iHy','td');S('iTd',6);calc();
   ARF.f113=true;calc();o.jt=hd().r.map(x=>x.R);ARF.f113=false;calc();
   const on=PG.polys.map(p=>p.on);PG.polys.forEach(p=>p.on=false);calc();o.utuh=hd('S',.65);o.L={CN:LAST.CN,tc:LAST.tc,A:LAST.A,Qb:LAST.Qb,sh:LAST.shS,lam:LAST.Ia/LAST.Sx,m:LAST.mS,P:LAST.ord,sd:!!LAST.sd};PG.polys.forEach((p,i)=>p.on=on[i]);calc();
   const yr=YR.slice();YR=[yr[1]-6,yr[1]];o.kurang=hd();YR=yr;o.tetap=K()===k0;
   const kj=HidroBerurutan.kejadian([[1,5,2000],[2,9,2000],[4,50,2000],[5,1,2000],[6,2,2000]],2);o.putus=kj[0];
   o.hsg=[[{hsg:'D',area:3},{hsg:'B/D',area:1}],[{hsg:'A',area:1},{hsg:'C',area:1}],[],null].map(c=>{const t=HidroBerurutan.fcTanah(c);return t&&t.fc});
   const Sx=document.getElementById('iImp'),i0=Sx.value;Sx.value=10;o.imp=HidroBerurutan.hujanEfektif([200,50],75,3);Sx.value=i0;return o});
  console.log('1. Skenario 1 hari = tab 5');
  cek('keempat HSS: Qp dan jam puncak 1 hari sama persis dengan tab 5; Qp Way Apu 518,9',a.semua.every(x=>x[0]===x[1]&&x[2]===x[3])&&Math.abs(a.semua[0][0]-518.94)<.01,a.semua);
  cek('DAS utuh: Qp 1 hari 636,7 m³/s',!a.L.sd&&Math.abs(a.utuh.r[0].qp-636.74)<.01&&a.utuh.r[0].qp===a.L.m,a.utuh.r[0].qp);
  // maksimum tahunan n hari: jumlah langsung, tanpa fungsi aplikasi
  const maks=n=>{const o={};a.A.forEach((x,i)=>{if(i<n-1||x[0]-a.A[i-n+1][0]!==n-1)return;const s=jml(a.A.slice(i-n+1,i+1).map(v=>v[1]));o[x[2]]=Math.max(o[x[2]]||0,s)});return Object.keys(o).sort().map(y=>Math.round(o[y]*100)/100)};
  cek('hujan harian yang dipakai = seri maksimum tahunan tab 4 (27 tahun)',maks(1).length===27&&maks(1).every((v,i)=>Math.abs(v-a.am[i])<.011),[maks(1),a.am]);
  console.log('2. Hujan rencana 2 dan 3 hari');
  // Gumbel momen (Chow dkk., 1988): X = x̄ − s·√6/π·(0,5772 + ln(−ln(1 − 1/T)))
  const gum=(x,T)=>{const m=jml(x)/x.length,s=Math.sqrt(jml(x.map(v=>(v-m)**2))/(x.length-1));return m-s*Math.sqrt(6)/Math.PI*(.5772+Math.log(-Math.log(1-1/T)))};
  if(a.gum)for(const n of[2,3])cek(`Gumbel T100 ${n} hari: ${a.gum.r[n-1].R.toFixed(1)} vs ${gum(maks(n),100).toFixed(1)} mm`,rel(a.gum.r[n-1].R,gum(maks(n),100))<2e-3,[a.gum.r[n-1].R,gum(maks(n),100)]);else cek('pilihan Gumbel ada',false);
  cek('hujan naik terhadap lama hujan; pecahan harian = kejadian nyata tahun itu',a.bawaan.r[0].R<a.bawaan.r[1].R&&a.bawaan.r[1].R<a.bawaan.r[2].R&&a.bawaan.r.slice(1).every(x=>x.hari.every((d,i)=>Math.abs(d.P/x.P-x.data[i]/jml(x.data))<1e-9)&&Math.abs(x.P-x.R)<1e-9),a.bawaan);
  cek('dipakai kejadian dengan Qp tengah dari 27 kejadian',a.bawaan.r.slice(1).every(x=>x.semua.length===27&&x.semua[13].qp===x.qp&&x.semua.every((u,i)=>!i||u.qp>=x.semua[i-1].qp)));
  cek('faktor jam tetap 1,13 / 1,05 / 1,04 hanya bila dipilih',a.jt.every((v,i)=>Math.abs(v/a.bawaan.r[i].R-[1.13,1.05,1.04][i])<1e-9),a.jt);
  console.log('3. Hidrograf vs hitungan terpisah');
  {const L=a.L,S=25400/L.CN-254,Ia=L.lam*S,f1=L.P.map(p=>p/jml(L.P)),Tp=.5+.6*L.tc,Qu=.208*L.A/Tp,Tb=2.67*Tp,u=[];for(let t=0;t<Tb+1;t++)u.push(t>=Tb?0:t<=Tp?Qu*t/Tp:Qu*(Tb-t)/(Tb-Tp));const j=1000*L.A/3600/jml(u);
   for(const x of a.utuh.r.slice(1)){const P=[];x.data.forEach(d=>{for(let h=0;h<24;h++)P.push((f1[h]||0)*x.R*d/jml(x.data))});let c=0,e0=0;const pe=P.map(p=>{c+=p;const e=c>Ia?(c-Ia)**2/(c-Ia+S):0,d=e-e0;e0=e;return Math.min(d,Math.max(0,p-.65))}),q=[];
    pe.forEach((e,i)=>u.forEach((v,k)=>q[i+k]=(q[i+k]||0)+e*v*j));const qp=Math.max(...q)+L.Qb;cek(`DAS utuh ${x.n} hari, resapan minimum 0,65 mm/jam: Qp ${x.qp.toFixed(2)} vs ${qp.toFixed(2)} m³/s, volume ${x.vol.toFixed(3)} vs ${(jml(pe)*L.A/1000).toFixed(3)} juta m³`,L.sh==='tri'&&rel(x.qp,qp)<1e-6&&rel(x.vol,jml(pe)*L.A/1000)<1e-6,[x.qp,qp,L.sh])}}
  cek('per sub-DAS: volume = hujan efektif rata-rata × luas',a.bawaan.r.every(x=>rel(x.vol,x.Pe*a.A2/1000)<2e-3),a.bawaan.r.map(x=>[x.vol,x.Pe*a.A2/1000]));
  cek('resapan hari ke-2 lebih kecil dari hari ke-1 bila hujannya tidak lebih kecil; resapan minimum hanya menambah resapan, 1 hari tetap',a.bawaan.r[1].hari[1].P-a.bawaan.r[1].hari[1].Pe<a.bawaan.r[1].hari[0].P-a.bawaan.r[1].hari[0].Pe&&a.fc.r[0].qp===a.bawaan.r[0].qp&&[1,2].every(i=>a.fc2.r[i].Pe<=a.fc.r[i].Pe+1e-9&&a.fc.r[i].Pe<=a.bawaan.r[i].Pe+1e-9)&&a.fc2.r[1].Pe<a.bawaan.r[1].Pe,[a.fc.r[1].Pe,a.fc2.r[1].Pe,a.bawaan.r[1].Pe]);
  {const S=25400/75-254,Ia=.2*S,e=c=>(c-Ia)**2/(c-Ia+S),x=[20+.9*Math.min(e(200),197),5+.9*Math.min(e(250)-e(200),47)];cek('kedap air 10% tidak ikut meresap',a.imp.every((v,i)=>Math.abs(v-x[i])<1e-9),[a.imp,x])}
  console.log('4. Batas pemakaian');
  cek('HSG: D dan ganda B/D = 0,65; A + C sama luas = 6,025; tanpa jenis tanah = kosong',Math.abs(a.hsg[0]-.65)<1e-12&&Math.abs(a.hsg[1]-6.025)<1e-12&&a.hsg[2]===null&&a.hsg[3]===null,a.hsg);
  cek('deret terputus tidak dijumlahkan',a.putus.tot===51&&a.putus.mm.join()==='50,1',a.putus);
  console.log('4b. PMF 24, 48, dan 72 jam vs hitungan terpisah');
  // PMP Hershfield (1961) ditulis ulang di sini; tetapan garis regresi untuk N 25 sampai 34 tahun; faktor jam tetap 1,13 / 1,05 / 1,04
  const pmp=(x,j)=>{const N=x.length,rt=v=>jml(v)/v.length,sd=v=>{const m=rt(v);return Math.sqrt(jml(v.map(u=>(u-m)**2))/(v.length-1))},y=x.filter(v=>v<Math.max(...x)),Xn=rt(x)*(1.0179*rt(y)/rt(x)+.0121)*10**((.38887-.00762*N)**(1/.3)),Sn=sd(x)*(1.1077*sd(y)/sd(x)+.0123)*10**((.454877-.00886*N)**2.5);return j*(Xn+10**((1.108443-.00038*Xn)**2.5)*Sn)};
  [1,2,3].forEach((n,i)=>{const R=a.pmf[0].h[0].r[i].R,x=pmp(maks(n),[1.13,1.05,1.04][i]);cek(`PMP ${n*24} jam: ${R.toFixed(1)} vs ${x.toFixed(1)} mm`,rel(R,x)<1e-4,[R,x])});
  cek('PMF 24 jam keempat HSS = PMF tab 5, per sub-DAS dan DAS utuh; angkanya sama walaupun kala ulang lain dipilih',a.pmf.every(m=>m.h.every(h=>h.T==='PMF'&&rel(h.r[0].qp,h.q)<1e-9&&rel(h.r[0].R,h.P)<1e-9)&&m.lain.every((q,i)=>rel(q,m.h[0].r[i].qp)<1e-9)),a.pmf);
  {const L=a.L,m=a.pmf[1],CN=23*L.CN/(10+.13*L.CN),S=25400/CN-254,Ia=L.lam*S,f1=m.P.map(p=>p/jml(m.P)),Tp=.5+.6*L.tc,Qu=.208*L.A/Tp,Tb=2.67*Tp,u=[];for(let t=0;t<Tb+1;t++)u.push(t>=Tb?0:t<=Tp?Qu*t/Tp:Qu*(Tb-t)/(Tb-Tp));const j=1000*L.A/3600/jml(u);
   for(const x of m.h[0].r.slice(1)){const P=[];x.data.forEach(d=>{for(let h=0;h<24;h++)P.push((f1[h]||0)*x.R*d/jml(x.data))});let c=0,e0=0;const q=[];P.map(p=>{c+=p;const e=c>Ia?(c-Ia)**2/(c-Ia+S):0,d=e-e0;e0=e;return Math.min(d,Math.max(0,p-.65))}).forEach((e,i)=>u.forEach((v,k)=>q[i+k]=(q[i+k]||0)+e*v*j));const qp=Math.max(...q)+L.Qb;cek(`DAS utuh PMF ${x.n*24} jam, CN AMC III: Qp ${x.qp.toFixed(1)} vs ${qp.toFixed(1)} m³/s`,rel(x.qp,qp)<1e-6,[x.qp,qp])}}
  cek('ARF untuk PMP memakai lama hujan masing-masing (ARR 2019)',a.pmf[0].arf.every(([x,y])=>Math.abs(x-y)<1e-12)&&a.pmf[0].arf[0][0]<a.pmf[0].arf[2][0],a.pmf[0].arf);
  cek('ARF PMP isian manual berlaku sama untuk 24, 48, 72 jam; dikosongkan = ARF kala ulang terbesar; tidak dicentang = 1',a.pmf[0].man.map(x=>x.join()).join(' ')==='0.6,0.6,0.6 0.8,0.8,0.8 1,1,1',a.pmf[0].man);
  cek('data 7 tahun: tidak ada angka karangan',a.kurang.kurang==='tahun',a.kurang);
  cek('pola PSA 48 jam: tiap hari memakai PSA 24 jam, hujan tidak dihitung dua kali',a.psa.r.every((x,i)=>rel(x.qp,a.psa24.r[i].qp)<1e-9&&Math.abs(x.P-x.R)<1e-6),[a.psa.r.map(x=>x.qp),a.psa24.r.map(x=>x.qp)]);
  cek('angka tab 5 kembali sama persis',a.tetap);
  const bc=await pg.evaluate(()=>{const u=BC.use;BC.use=!u;const o={beda:0};try{bcCompute();const r=computeR();if(r.err||!okCF()===!u)o.lewat=1;const m=HidroBerurutan.kejadian(HidroBerurutan.harian(),1);o.beda=Math.max(...m.map((e,i)=>Math.abs(e.tot-r.am[i])));o.n=m.length}finally{BC.use=u;bcCompute()}return o});
  cek('koreksi bias dibalik: hujan harian tetap sama dengan seri tab 4',bc.beda<.011&&bc.n===27,bc);
  cek('tanpa galat halaman',!pg.err.length,pg.err);await pg.context().close()})();

 const kartu=(async()=>{const pg=await buat('id',360,'terang');await pg.goto('http://127.0.0.1:8790/index.html');await siap(pg);await proyek(pg,{data:'contoh'});
  const kunci=()=>pg.evaluate(()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump&&LAST.lump.mS])),K0=await kunci();
  const t0=await pg.evaluate(()=>({isi:document.getElementById('hdres').innerHTML,sb:[...document.querySelectorAll('#p2 .cc>h2')].map(h=>h.querySelector('.stn').textContent+' '+h.dataset.k)}));
  cek('kartu 5.5 tepat sesudah 5.4, belum dihitung sebelum dibuka',t0.isi===''&&t0.sb.indexOf('5.5 Skenario HSS 1, 2, 3 harian hujan ekstrem')===t0.sb.findIndex(x=>x.startsWith('5.4 '))+1&&t0.sb.includes('5.6 Pemeriksaan kewajaran'),t0);
  await ke5(pg);const B=await baca(pg);cek('tabel 1, 2, 3 hari; Qp 518,9 / 747,0 / 778,9',B.length===7&&B[4].slice(1).join()==='518,9,747,0,778,9',B);
  cek('kalimat ringkasan tampil utuh; grafik pertama tiga garis',await pg.evaluate(()=>{const s=document.querySelector('#hdbox .kk');return /^Digunakan untuk .*> 5000 ha, .*24, 48, 72 jam berturut-turut\.$/.test(s.textContent)&&s.scrollHeight<=s.clientHeight+1&&document.querySelector('#hdres svg.ch').querySelectorAll('path[fill=none]').length===3}));
  const S=await pg.evaluate(()=>{const A=HidroBerurutan.semuaKala(HidroBerurutan.bahan(LAST,'S',0)),q=qAll(LAST),sv=[...document.querySelectorAll('#hdres svg.ch')],tb=id=>[...document.querySelectorAll('#'+id+' tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent));
   return{n:A.length,nT:R.T.length,beda:Math.max(...A.map(a=>Math.abs(a.r[0].qp-q.find(x=>x.T===a.T).S))),naik:[0,1,2].every(j=>A.every((a,i)=>!i||a.r[j].qp>A[i-1].r[j].qp)),q100:A.find(a=>a.T===100).r.map(x=>x.qp),lbl:sv.map(s=>s.getAttribute('aria-label')),g:[24,48,72].map(n=>{const s=sv.find(s=>(s.getAttribute('aria-label')||'').startsWith('Hidrograf hujan '+n+' jam'));return s?s.querySelectorAll('path[fill=none]').length:0}),
    ring:[...document.querySelectorAll('#hdres .hdqt tr')].length,t:[1,2,3].map(j=>tb('hdkala'+j)),r:A.map(a=>a.r.map(x=>f(x.qp,1))),kj:tb('hdrentang').length,pk:tb('hdpeka').length}});
  cek('semua kala ulang: Qp 1 hari sama dengan tabel 5.4, Qp naik menurut kala ulang; T100 1.567,0 / 1.925,9 / 1.947,6',S.n===S.nT&&S.beda<1e-6&&S.naik&&[1567.031,1925.944,1947.579].every((v,i)=>Math.abs(S.q100[i]-v)<.01),S);
  cek('tiga grafik 24, 48, 72 jam memuat satu garis tiap kala ulang; tabel ringkas dan rinci sama dengan mesin, ditambah baris PMF',S.g.every(n=>n===S.n)&&S.ring===S.n+2&&S.t.every((t,j)=>t.length===S.n+1&&t[S.n][0]==='PMF'&&t.slice(0,S.n).every((r,i)=>r[4]===S.r[i][j])),[S.g,S.ring,S.t]);
  const wr=await pg.evaluate(()=>{const h=document.documentElement,t0=h.getAttribute('data-theme'),o={};for(const t of['light','dark']){h.setAttribute('data-theme',t);o[t]=[24,48,72].map(n=>{const s=document.querySelector(`#hdres svg[aria-label="Hidrograf hujan ${n} jam, semua kala ulang"]`);return[...s.querySelectorAll('path[fill=none]')].map(p=>getComputedStyle(p).stroke)})}if(t0===null)h.removeAttribute('data-theme');else h.setAttribute('data-theme',t0);return o});
  cek('warna garis tiap kala ulang berbeda dan sama di grafik 24, 48, 72 jam, tema terang dan gelap',Object.values(wr).every(G=>G.every(w=>w.length===S.n&&new Set(w).size===S.n&&w.join()===G[0].join())),wr);
  cek('grafik hujan dan hidrograf, resapan, semua kejadian, urutan hari, dan parameter ada beserta tabelnya',[/^Hujan tiap jam/,/^Hujan yang meresap/,/27 kejadian tercatat, hujan 2/,/27 kejadian tercatat, hujan 3/,/urutan hari, hujan 2/,/urutan hari, hujan 3/,/^Parameter yang/].every(r=>S.lbl.some(l=>r.test(l||'')))&&S.kj>=29&&S.pk>=9,S.lbl);
  const mut=await pg.evaluate(async()=>{let n=0;const m=new MutationObserver(x=>n+=x.length);m.observe(document.getElementById('hdres'),{childList:true,subtree:true});await new Promise(r=>setTimeout(r,2000));m.disconnect();return n});cek('tidak menggambar ulang saat diam',mut===0,mut);
  await pg.evaluate(()=>{document.getElementById('hdfclip').open=true;document.getElementById('hdhari').open=true});await pg.fill('#hdfc','1.3');await sleep(900);const C=await baca(pg);
  cek('laju resapan diisi 1,3: Qp 2 atau 3 hari tidak naik, 1 hari tetap, lipatan tetap terbuka, tab 5 tetap',C[4][1]==='518,9'&&C[2][2]!==B[2][2]&&await kunci()===K0&&await pg.evaluate(()=>document.getElementById('hdhari').open),[B,C]);
  await pg.selectOption('#hssp','N');await sleep(1200);const N=await baca(pg);cek('HSS di bilah atas diganti: kartu ikut (Snyder 516,2)',N[4][1]==='516,2'&&/Snyder/.test(N[0][0]),N);
  const cdp=await pg.context().newCDPSession(pg);for(const r of [4,6]){await cdp.send('Emulation.setCPUThrottlingRate',{rate:r});const ms=await pg.evaluate(()=>{const t=performance.now();HidroBerurutan.hitung(LAST,'S',.65);return performance.now()-t});cek(`hitung 54 kejadian, CPU diperlambat ${r}x: ${ms.toFixed(0)} ms (< 1500)`,ms<1500);
   const m2=await pg.evaluate(()=>{const t=performance.now(),B=HidroBerurutan.bahan(LAST,'S',.65),A=HidroBerurutan.semuaKala(B),H=A.find(a=>a.T===LAST.Tk);HidroBerurutan.kepekaan(B,H.r[1],H.r[0],LAST.Tk,1000);HidroBerurutan.pmf(B);return performance.now()-t});cek(`semua kala ulang dan kepekaan, CPU diperlambat ${r}x: ${m2.toFixed(0)} ms (< 3000)`,m2<3000)}await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  await pg.evaluate(()=>HidroProyek.save());await sleep(900);const F=await pg.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields);
  cek('hanya #hdfc yang tersimpan dari kartu ini',F['#hdfc']==='1.3'&&Object.keys(F).filter(k=>/hd(box|fc|res)/.test(k)).length===1,Object.keys(F).filter(k=>/hd/.test(k)));
  await pg.reload();await sleep(1000);await siap(pg);await ke5(pg);const Z=await baca(pg);cek('sesudah dibuka lagi hasil sama',JSON.stringify(Z)===JSON.stringify(N)&&(await pg.inputValue('#hdfc')).replace(',','.')==='1.3',[Z,N]);
  await pg.evaluate(()=>{const e=document.getElementById('iT');e.value='pmf';calc()});await sleep(900);cek('PMF dipilih: semua grafik dan tabel tampil, rincian PMF, PMP 48 dan 72 jam ditandai taksiran',await pg.evaluate(()=>{const b=document.getElementById('hdres'),g=t=>b.querySelector(`svg[aria-label^="${t}"]`);return/taksiran.*data perlu dilengkapi/.test(b.textContent)&&/^PMF,/.test(b.querySelector('.hdtb').textContent.trim())&&/Rincian PMF/.test(b.textContent)&&[24,48,72].every(n=>g(`Hidrograf hujan ${n} jam, semua kala ulang`))&&g('Hidrograf PMF hujan 24, 48, dan 72 jam').querySelectorAll('path[fill=none]').length===3&&document.querySelectorAll('#hdpmp tr').length===9&&!/NaN|undefined|PMF tahun/.test(b.textContent)}));
  const kf=async(m,vp)=>{await pg.evaluate(([m,vp])=>{ARF.m=m;ARF.pmp=true;ARF.vp=vp;arfRe();calc()},[m,vp]);await sleep(900);return pg.evaluate(()=>[document.getElementById('hdarf').textContent.trim(),HidroBerurutan.pmf(HidroBerurutan.bahan(LAST,'S',0)).r.map(x=>x.R)])},f0=await kf('none',null),f1=await kf('mant',.6),f2=await kf('arr',null);await kf('none',null);
  cek('perlakuan ARF PMP tertulis di kartu; ARF 0,6 mengalikan ketiga PMP',/tidak dikalikan ARF/.test(f0[0])&&/digunakan sama.*0,600$/.test(f1[0])&&f1[1].every((x,i)=>Math.abs(x/f0[1][i]-.6)<1e-9)&&/mengikuti lama hujan.*(0,\d{3}(; )?){3}$/.test(f2[0]),[f0,f1,f2]);
  cek('kartu: tanpa galat halaman',!pg.err.length,pg.err);await pg.context().close()})();

 const kosong=(async()=>{const q=await buat('id',360,'terang');await q.goto('http://127.0.0.1:8790/index.html');await siap(q);await proyek(q,{awal:'kosong'});await ke5(q);
  const r=await q.evaluate(()=>({t:document.getElementById('hdres').textContent,tb:document.querySelectorAll('#hdres table').length}));cek('pekerjaan kosong: tidak ada angka palsu, tanpa galat',!r.tb&&!/518|747/.test(r.t)&&!q.err.length,{r,e:q.err});await q.context().close()})();

 const layar=[['id',1366,'terang'],['id',360,'gelap'],['id',360,'terang'],['en',360,'gelap'],['zh',360,'terang'],['ja',1366,'gelap']].map(async([lb,w,tm])=>{const q=await buka(lb,w,tm);await ke5(q);await q.evaluate(()=>document.querySelectorAll('#hdbox details').forEach(d=>d.open=true));await sleep(1200);
  const r=await q.evaluate(async()=>{const b=document.getElementById('hdbox'),t=[],sisa=()=>{const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(!n.parentElement.closest('.notr')&&/\b(dan|yang|untuk|dari|jam|hari|hujan|tahun|debit|banjir|tidak|dengan|perlu|puncak|meresap|laju|kartu|pilih|kejadian)\b/i.test(n.nodeValue))t.push(n.nodeValue.trim())};sisa();
   const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),px=cs=>{cv.clearRect(0,0,1,1);cs.forEach(c=>{cv.fillStyle=c;cv.fillRect(0,0,1,1)});return[...cv.getImageData(0,0,1,1).data].slice(0,3)},lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   let mn=99,di='';b.querySelectorAll('p,li,span,td,th,b,label,summary,small,.sub,.sm').forEach(e=>{if(e.closest('.stn')||!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return;const L=[];for(let x=e;x;x=x.parentElement){const k=getComputedStyle(x);if(k.backgroundImage!=='none'&&x!==b&&b.contains(x))return;L.unshift(k.backgroundColor)}const a=lum(px(['#fff',...L])),c=lum(px(['#fff',...L,getComputedStyle(e).color])),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);if(r<mn){mn=r;di=e.textContent.slice(0,40)}});
   const o={mn,di,s:document.documentElement.scrollWidth<=innerWidth,n:b.querySelectorAll('.hdtb tr').length,rin:b.querySelectorAll('.rin li').length,kecil:[...b.querySelectorAll('summary')].filter(e=>innerWidth<500&&e.getBoundingClientRect().height<40).length};
   for(const v of['pmf',String(R.T.indexOf(100))]){document.getElementById('iT').value=v;calc();await new Promise(r=>setTimeout(r,1200));sisa()}o.t=[...new Set(t)];return o});
  if(lb!=='id')cek(`${lb}: tidak ada sisa teks Indonesia`,!r.t.length,r.t);cek(`${lb} ${w}px ${tm}: kontras terkecil ${r.mn.toFixed(2)} ≥ 4,5, tanpa geser samping, Rincian ≤ 3, lipatan mudah disentuh`,r.n===7&&r.mn>=4.5&&r.s&&r.rin<=3&&!r.kecil,r);cek(`${lb} ${w}px ${tm}: tanpa galat`,!q.err.length,q.err);
  await (await q.$('#hdbox')).screenshot({path:`${TMP}/uji-skenario-harian-${lb}-${w}-${tm}.png`});await q.context().close()});
 await Promise.all([angka,kartu,kosong,...layar].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.stack))));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
