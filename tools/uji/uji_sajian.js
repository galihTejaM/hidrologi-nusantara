// Uji Paket A sajian: kertas probabilitas, grafik data (Sen, Mann-Kendall, histogram), kepekaan tahun, asal PMP,
// cek volume HSS + penanda Qp, durasi kritis. Acuan independen dihitung ulang di Node.
// Tanpa Firebase. Siapkan: python3 -m http.server 8790 -d www   (atau npx http-server www -p 8790 -s)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const dekat=(a,b,tol)=>Math.abs(a-b)<=tol*Math.max(1,Math.abs(b));
const med=a=>{const s=[...a].sort((p,q)=>p-q),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();
 // subbab non-inti diringkas bawaan (Des 2026): buka subbab di tab aktif agar isian bisa dipilih
 const bukaSemua=async()=>{const n=await pg.evaluate(()=>{const h=[...document.querySelectorAll('section[id^="p"]:not(.hid) .cc.min>h2')];if(h.length)(document.querySelector('[data-flow="open"]')||{click(){}}).click();return h.length});if(n)await sleep(400)};const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&window.HidroSajian,null,{timeout:60000});await sleep(2500);
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="1"]').click());await sleep(1200);

 console.log('1. Grafik data: tren Sen, Mann-Kendall, histogram');
 const d=await pg.evaluate(()=>({y:R.years,x:R.am,T:HidroSajian.senMK(R.years,R.am),H:HidroSajian.histo(R.am),mk:(()=>{const U=udTests(R.am,R.years);const r=U.rows.find(r=>/Mann-Kendall/.test(r.u));return r?r.v:null})()}));
 const sl=[];for(let i=0;i<d.y.length;i++)for(let j=i+1;j<d.y.length;j++)sl.push((d.x[j]-d.x[i])/(d.y[j]-d.y[i]));
 cek('kemiringan Sen sama dengan median semua pasangan (acuan Node)',dekat(d.T.b,med(sl),1e-12),[d.T.b,med(sl)]);
 cek('|Z| Mann-Kendall sama dengan kartu uji konsistensi',d.mk!=null&&dekat(Math.abs(d.T.Z),d.mk,1e-6),[d.T.Z,d.mk]);
 cek('histogram: jumlah semua kelas = n',d.H.c.reduce((a,b)=>a+b,0)===d.x.length,d.H.c);
 const kartu=await pg.evaluate(()=>[...document.querySelectorAll('#p1 > .card h2')].map(h=>h.textContent));
 cek('kartu data 4.1 dan Pilihan distribusi 4.3',/^4\.1Hujan maksimum tahunan/.test(kartu[0])&&kartu.some(t=>/^4\.3Pilihan distribusi/.test(t)),kartu.slice(0,9));

 console.log('2. Kertas probabilitas');await bukaSemua();await pg.evaluate(()=>{document.getElementById('hrfq').open=true});
 for(const v of ['gum','nor']){await bukaSemua();await pg.selectOption('#fqx',v);await sleep(400);
  const t=await pg.evaluate(()=>[...document.querySelectorAll('#fqbox svg.ch text')].map(e=>e.textContent));
  cek(`sumbu ${v}: label kala ulang 1,01 sampai 1.000 tampil`,t.includes('1,01')&&t.includes('1.000'),t.slice(0,14))}
 // Gumbel pada kertas Gumbel harus lurus: x layar sebanding dengan y = −ln(−ln(1−1/T))
 const lurus=await pg.evaluate(()=>{const tf=T=>-Math.log(-Math.log(1-1/T)),y=R.T.map(tf),q=R.gumbel;let m=(q[q.length-1]-q[1])/(y[y.length-1]-y[1]),e=0;R.T.forEach((_,i)=>{if(i)e=Math.max(e,Math.abs(q[1]+m*(y[i]-y[1])-q[i]))});return e});
 cek('Gumbel lurus terhadap variat tereduksi (selisih ≤ 0,2 mm karena pembulatan)',lurus<=0.2,lurus);
 await bukaSemua();await pg.selectOption('#fqx','log');

 console.log('3. Pengaruh tahun tertentu (tab 6)');await pg.evaluate(()=>document.querySelector('#nv button[data-i="11"]').click());await sleep(1200);await bukaSemua();
 cek('tanpa pilihan: petunjuk tampil',await pg.evaluate(()=>/Ketuk satu/.test(document.getElementById('sjthnout').textContent)));
 const y0=await pg.evaluate(()=>String(R.years[R.am.indexOf(Math.max(...R.am))]));await pg.click(`#sjthn [data-thn="${y0}"]`);await sleep(400);
 const k=await pg.evaluate(y=>{const m=document.getElementById('iM').value,keep=R.am.filter((_,i)=>R.years[i]!==+y),q0=qFor(R.am,m),q1=qFor(keep,m),i=R.T.indexOf(100);
  const rows=[...document.querySelectorAll('#sjthnout tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent));return{rows,a:q0[i],b:q1[i]}},y0);
 const num=s=>+String(s).replace(/\./g,'').replace(',','.').replace('%','');
 const r100=k.rows.find(r=>r[0]==='100');
 cek('tabel 7 kala ulang dan R100 tanpa tahun terbesar = hitung ulang qFor',k.rows.length===7&&r100&&dekat(num(r100[2]),k.b,0.001)&&dekat(num(r100[1]),k.a,0.001),{r100,k:[k.a,k.b]});
 cek('selisih % benar',r100&&dekat(num(r100[3]),(k.b-k.a)/k.a*100,0.01),r100);
 await pg.click('#sjthn [data-thn="reset"]');await sleep(300);
 cek('kembalikan semua tahun',await pg.evaluate(()=>HidroSajian.EX.size===0&&/Ketuk satu/.test(document.getElementById('sjthnout').textContent)));

 console.log('4. Asal angka PMP');
 const p=await pg.evaluate(()=>{const P=pmpFull(R.am);let t=PMPTB[0];PMPTB.forEach(r=>{if(P.N>=r[0])t=r});const fN1=Math.pow(10,Math.pow(Math.max(0,-.00762*P.N+.38887),1/.3));
  return{P,k1:t[1]*P.r1+t[2],fN1,dots:document.querySelectorAll('#sjpmp circle').length,sub:document.querySelector('#sjpmp .k').textContent}});
 cek('k1 × fN rata-rata pada titik bacaan = Xn terkoreksi / Xn',dekat(p.k1*p.fN1,p.P.Xc/p.P.Xn,1e-9),[p.k1*p.fN1,p.P.Xc/p.P.Xn]);
 cek('5 titik bacaan pada 4 grafik',p.dots===5,p.dots);
 cek('PMP di kartu sama dengan pmpFull',p.sub.includes(p.P.pmp.toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1})),p.sub);

 console.log('5. Cek volume HSS dan penanda Qp');
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="2"]').click());await sleep(1200);
 const v=await pg.evaluate(()=>{const tr=[...document.querySelectorAll('#out tr')].find(r=>/Pemeriksaan volume HSS/.test(r.textContent));const A=LAST.A,vo=u=>u.reduce((a,q)=>a+q,0)*3.6/A;
  return{sel:tr?[...tr.cells].slice(1).map(c=>c.textContent):null,ref:[LAST.uhS,LAST.uhN,LAST.uhI,LAST.uhK].map(vo),kmx:document.querySelectorAll('#out .k .kmx').length,qmx:document.querySelectorAll('#out td.qmx').length,nq:[...document.querySelectorAll('#out table')].find(t=>/Qp Nakayasu \(m³\/s\)/.test(t.textContent)).rows.length-1,mx:Math.max(LAST.mS,LAST.mN,LAST.mI,LAST.mK),kb:(document.querySelector('#out .k .kmx b')||{}).textContent}});
 cek('baris cek volume: 4 HSS ≈ 1,000 mm ✓',v.sel&&v.sel.length===4&&v.ref.every(x=>Math.abs(x-1)<=0.02)&&v.sel.every(s=>/✓/.test(s)),v);
 cek('satu kotak Qp ditandai, yaitu HSS yang dipakai (SCS)',v.kmx===1&&dekat(num(v.kb.split(' ')[0]),518.94,0.001),v);
 cek('tiap baris kala ulang punya satu sel Qp tertinggi',v.qmx>=v.nq,v);

 console.log('6. Durasi kritis');
 const dk=await pg.evaluate(()=>{const L=LAST,H=HidroSajian.dkHitung(L,L.hy);return{td:L.Td,hy:L.hy,qS:H.out[L.Td-1].S,mS:L.mS,qK:H.out[L.Td-1].K,mK:L.mK,n:H.out.length}});
 cek('durasi kritis pada durasi yang dipakai = Qp hidrograf utama (SCS dan Nakayasu)',dekat(dk.qS,dk.mS,1e-9)&&dekat(dk.qK,dk.mK,1e-9),dk);
 // acuan Node: konvolusi independen hujan efektif × HSS untuk D = 12 jam Mononobe
 const z=await pg.evaluate(()=>{const L=LAST,Z=hyCalc(L.P24,12,'m24',L.CNe);return{pe:Z.H.map(h=>h.Pe),u:L.uhS,Qb:L.Qb||0,app:HidroSajian.dkHitung(Object.assign({},L,{sd:null}),'m24').out[11].S}});// mesin konvolusi DAS utuh (model sub-DAS diuji di uji_subtab_subdas)
 let qm=0;for(let t=0;t<z.pe.length+z.u.length;t++){let q=z.Qb;for(let i=0;i<z.pe.length;i++){const j=t-i;if(j>=1&&j<z.u.length)q+=z.pe[i]*z.u[j]}qm=Math.max(qm,q)}
 cek('Qp SCS D = 12 jam sama dengan konvolusi acuan Node',dekat(z.app,qm,1e-9),[z.app,qm]);
 // kartu Saran durasi dan Durasi kritis kini satu (#tdbox); saran = durasi ≥ tc dengan Qp selubung terbesar
 const td=await pg.evaluate(()=>{const D=tdData(),H=D.H,Dm=Math.max(1,Math.ceil(D.tc-1e-9));let b=null;H.out.forEach(r=>{if(r.D>=Dm&&(!b||r.env>b.env+1e-9))b=r});return{rec:D.rec,acuan:b?b.D:24,sjdk:!!document.getElementById('sjdk'),kartu:document.querySelectorAll('#tdbox h2').length}});
 cek('satu kartu durasi (kartu Durasi kritis terpisah sudah tidak ada) dan saran = durasi ≥ tc dengan Qp terbesar',!td.sjdk&&td.kartu===1&&td.rec===td.acuan,td);
 const b=await pg.$('#tdinfo [data-tduse]');cek('tombol Pakai durasi tampil',!!b);
 if(b){const dd=await b.getAttribute("data-tduse");await bukaSemua();await b.click();await sleep(1500);
  const s=await pg.evaluate(()=>({td:document.getElementById('iTd').value,L:LAST.Td,t:document.getElementById('tdinfo').textContent}));
  cek('setelah Pakai: durasi terpasang, hidrograf dihitung ulang, pesan "sudah durasi kritis"',s.td===dd&&s.L===+dd&&/sudah durasi kritis/.test(s.t),s)}
 cek('pola R24 penuh: Qp tidak naik bila durasi diperpanjang (makin singkat makin deras)',await pg.evaluate(()=>HidroSajian.dkHitung(LAST,'td').out.every((r,i,a)=>!i||r.S<=a[0].S+1e-9)));

 console.log('8. Paket B: pola hujan SCS I/IA/III dan Huff');
 const pb=await pg.evaluate(()=>{const s1=tpPat('scs1',6),s3=tpPat('scs3',6),h1=tpPat('huff1',10),A=+document.getElementById('iA').value;
  return{s1:s1.f.reduce((a,b)=>a+b,0),s1h10:s1.f[9],s1d:s1.dur,s3h12:s3.f[11],h1:h1.f.slice(0,5).reduce((a,b)=>a+b,0),h1n:h1.f.length,A,nm:h1.nm}});
 cek('SCS tipe I: jumlah 1, jam ke-10 = 0,515 − 0,254, durasi 24 jam',dekat(pb.s1,1,1e-9)&&dekat(pb.s1h10,0.261,1e-9)&&pb.s1d===24,pb);
 cek('SCS tipe III: jam ke-12 = 0,500 − 0,250',dekat(pb.s3h12,0.25,1e-9),pb);
 const tb=pb.A<=25.9?82:pb.A<=129.5?84:86;// 50% durasi: titik 82, 10–50 mi² 84, 50–400 mi² 86 (ISWS C-173)
 cek('Huff kuartil 1: 50% durasi = tabel ISWS C-173 sesuai luas DAS',dekat(pb.h1*100,tb,1e-9)&&pb.h1n===10,pb);
 for(const hy of ['scs1','scs1a','scs3','huff2','huff4']){await bukaSemua();await pg.selectOption('#iHy',hy);await sleep(700);
  const z=await pg.evaluate(()=>({hy:LAST&&LAST.hy,mS:LAST&&LAST.mS,v:LAST&&LAST.uhS.reduce((a,q)=>a+q,0)*3.6/LAST.A,sumP:LAST&&LAST.ord.reduce((a,b)=>a+b,0),P:LAST&&LAST.P24}));
  cek(`pola ${hy}: hidrograf terhitung, total hujan = R24`,z.hy===hy&&z.mS>0&&dekat(z.sumP,z.P,1e-6),z)}
 await bukaSemua();await pg.selectOption('#iHy','td');await sleep(700);
 console.log('9. Pettitt dan SNHT');
 const cp=await pg.evaluate(()=>({x:R.am,P:HidroSajian.pettitt(R.am),S:HidroSajian.snhtT(R.am),kr:HidroSajian.snhtKrit(R.am.length)}));
 {const x=cp.x,n=x.length;let K=0,k=0;for(let t=1;t<n;t++){let U=0;for(let i=0;i<t;i++)for(let j=t;j<n;j++)U+=Math.sign(x[i]-x[j]);if(Math.abs(U)>K){K=Math.abs(U);k=t}}
  cek('Pettitt K dan posisi sama dengan acuan Node',cp.P.K===K&&cp.P.k===k,[cp.P,K,k]);
  const m=x.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(x.reduce((a,b)=>a+(b-m)**2,0)/(n-1));let T=0;for(let kk=1;kk<n;kk++){const z1=x.slice(0,kk).reduce((a,b)=>a+(b-m)/sd,0)/kk,z2=x.slice(kk).reduce((a,b)=>a+(b-m)/sd,0)/(n-kk);T=Math.max(T,kk*z1*z1+(n-kk)*z2*z2)}
  cek('SNHT T0 sama dengan rumus Alexandersson (acuan Node)',dekat(cp.S.T,T,1e-9),[cp.S.T,T]);
  cek('SNHT T0 kritis 95% n = 27 di kisaran tabel literatur (7,0–8,2)',cp.kr>7&&cp.kr<8.2,cp.kr)}
 console.log('10. Plotting position');
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="1"]').click());await sleep(800);await bukaSemua();await pg.selectOption('#fqpp','gri');await sleep(500);
 const pp=await pg.evaluate(()=>({n:R.am.length,t:[...document.querySelectorAll('#fqbox details table tr')][1].cells[4].textContent,lab:document.querySelector('#fqbox').textContent.includes('Data pengamatan (Gringorten)')}));
 cek('Gringorten: T peringkat 1 = (n + 0,12)/0,56',pp.lab&&dekat(num(pp.t),(pp.n+0.12)/0.56,0.01),pp);
 await bukaSemua();await pg.selectOption('#fqpp','wei');
 console.log('11. Hujan efektif pembanding');
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="11"]').click());await sleep(1000);
 const kh=await pg.evaluate(()=>{const K=HidroKehilangan,L=LAST,P=L.ord,sS=L.pe.reduce((a,b)=>a+b,0),ph=K.phiSetara(P,sS),pe=K.peMetode(P,{m:'phi',phi:ph}),
  hz=K.peMetode([100],{m:'horton',f0:50,fc:10,k:2}),ga=K.peMetode([5,5],{m:'ga',soil:'pasir',se:0}),gl=K.peMetode([30,30,30],{m:'ga',soil:'liat',se:0.5});
  return{ok:!!document.getElementById('khbox'),eq:[pe.reduce((a,b)=>a+b,0),sS],hz:hz[0],ga,gl,P}});
 cek('kartu pembanding hujan efektif tampil',kh.ok);
 cek('φ setara memberi total hujan efektif = SCS-CN',dekat(kh.eq[0],kh.eq[1],1e-6),kh.eq);
 cek('Horton jam ke-1: kehilangan = fc + (f0 − fc)(1 − e^(−k))/k',dekat(kh.hz,100-(10+40*(1-Math.exp(-2))/2),1e-9),kh.hz);
 cek('Green-Ampt: pasir (K 117,8 mm/jam) menyerap hujan 5 mm/jam seluruhnya',kh.ga.every(v=>v===0),kh.ga);
 cek('Green-Ampt: liat, hujan 30 mm/jam, hujan efektif naik tiap jam dan < hujan',kh.gl[0]<kh.gl[1]&&kh.gl[1]<kh.gl[2]&&kh.gl[2]<30,kh.gl);
 await bukaSemua();await pg.selectOption('#khm','ga');await sleep(500);cek('pilih Green-Ampt: isian jenis tanah tampil',await pg.evaluate(()=>!!document.getElementById('khsoil')));
 console.log('12. Pintu waduk dan Muskingum-Cunge');
 const gt=await pg.evaluate(()=>{const o=Object.assign({},RV);Object.assign(RV,{gz:100,gb:2,ga:1.5,gn:2,gc:0.6});const a=rvGate(101.5-1e-9),b=rvGate(101.5),c=rvGate(103);Object.assign(RV,o);return{a,b,c}});
 cek('pintu: debit menyambung di tepi atas bukaan',dekat(gt.a,gt.b,1e-6),gt);
 cek('pintu: Q = n·Cd·b·a·√(2g(h − a/2)) pada h = 3 m',dekat(gt.c,2*0.6*2*1.5*Math.sqrt(2*9.81*2.25),1e-9),gt);
 const mc=await pg.evaluate(()=>mcKX(10,200,500,0,0.001,0.035));
 cek('Muskingum-Cunge: saluran sangat lebar c ≈ 5/3·V',mc&&dekat(mc.c,5/3*mc.V,0.01),mc);
 cek('Muskingum-Cunge: X = ½[1 − Q/(T·S0·c·Δx)] dan K = Δx/c',mc&&dekat(mc.X,Math.max(0,0.5*(1-200/(mc.T*0.001*mc.c*10000/mc.ns))),1e-9)&&dekat(mc.K,10000/mc.ns/mc.c/3600,1e-9),mc);

 console.log('7. Bahasa Inggris');
 await pg.evaluate(()=>localStorage.setItem('hidro-bahasa','en'));await c.addInitScript(()=>localStorage.setItem('hidro-bahasa','en'));await pg.reload();
 await pg.waitForFunction(()=>window.HidroSajian&&document.getElementById('sjdata'),null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>[document.querySelector('#sjdata h2').textContent,document.querySelector('#sjthn h2').textContent,document.querySelector('#sjpmp h2').textContent,(document.querySelector('#tdbox h2')||{}).textContent]);
 cek('judul kartu baru diterjemahkan',/Annual maximum rainfall/.test(en[0])&&/Effect of a particular year/.test(en[1])&&/PMP/.test(en[2])&&/critical/i.test(en[3]),en);
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
