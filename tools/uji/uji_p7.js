// Uji paket P7 (SNI 2415:2016): Melchior, Der Weduwen, Haspers, Jepang (5.4.1, contoh lampiran D), MAF IOH + Growth Factor tabel 7 (5.2.2), POT (5.2.1),
// kartu di tab 6 sesudah Metode Rasional, catatan status HSS lampiran F di tab 5, terjemahan.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const near=(a,b,t)=>Math.abs(a-b)<=t;
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);

 console.log('1. Contoh lampiran D SNI 2415:2016 (S. Cipinang)');
 const D=await pg.evaluate(()=>{const H=HidroSNI;return{h:H.hasQ(54.1,36,0.002319,208.2),w:H.wedQ(54.1,0,0.002319,240,12),m:H.melQ(54.08,36,0.002319,208.2,0.49,9.5),b9:H.melB(113.6),b0:H.melB(0),j:H.jpQ(54.08,35.791,0.002319,208.2,0.9)}});
 cek('Haspers D.3: α 0,537, β 0,88, t 10,85 jam, Rt 190,63 mm, q 4,88, Q50 124,75 m³/s',near(D.h.a,0.537,5e-4)&&near(D.h.b,0.88,1e-3)&&near(D.h.t,10.85,0.01)&&near(D.h.Rt,190.63,0.01)&&near(D.h.q,4.88,0.005)&&near(D.h.Q,124.75,0.3),D.h);
 cek('Der Weduwen D.2 (t = 12 jam, R 240 mm): β 0,882, q 5,030, α 0,641, Q 153,878 m³/s',near(D.w.b,0.882,5e-4)&&near(D.w.q,5.030,5e-4)&&near(D.w.a,0.641,5e-4)&&near(D.w.Q,153.878,0.01),D.w);
 cek('Melchior D.1 (t = 9,5 jam): q 6,088, V 0,361 m/s pada β 0,9; β dari pers. 43',near(D.m.q,6.088,5e-4)&&near(1.31*Math.pow(0.9*D.m.q*54.08*0.002319**2,0.2),0.361,1e-3)&&near(D.b9,0.9,2e-3)&&near(D.b0,1,2e-3),D);
 cek('Jepang D.4: V 1,890, t = 0,0138·L·i^−0,6 (selisih < 1%), Q = C·r·A/3,6',near(D.j.V,1.890,1e-3)&&Math.abs(D.j.t-0.0138*35.791*Math.pow(0.002319,-0.6))/D.j.t<0.01&&near(D.j.Q,0.9*D.j.r*54.08/3.6,1e-9),D.j);

 console.log('2. Iterasi waktu konsentrasi');
 const I=await pg.evaluate(()=>{const H=HidroSNI,w=H.wedQ(30,12,0.005,200),m=H.melQ(30,12,0.005,200,0.52);return{w,m,wt:0.25*12*Math.pow(w.Q,-0.125)*Math.pow(0.005,-0.25),mt:12/(3.6*m.V)}});
 cek('Der Weduwen konvergen: t = 0,25·L·Q^−0,125·i^−0,25',Math.abs(I.w.t-I.wt)<1e-4,I);
 cek('Melchior konvergen: t = L/(3,6V)',Math.abs(I.m.t-I.mt)<1e-4,I);

 console.log('3. MAF IOH dan Growth Factor tabel 7');
 const M=await pg.evaluate(()=>{const H=HidroSNI;return{g1:H.gfIOH(100,600).gf,g2:H.gfIOH(10,900).gf,g3:H.gfIOH(1000,100).gf,g4:H.gfIOH(1000,3000).gf,g5:H.gfIOH(100,750).gf,g2r:H.gfIOH(2,500),g5r:H.gfReg(5),a:[H.arfIOH(5),H.arfIOH(20),H.arfIOH(1000)],m:H.mafIOH(100,120,5,0),pot:H.potMAF([150,220,310,130,180,260,140,120,400,175,190,115,135,90,80],100,5)}});
 cek('GF sel tabel: T100/600 km² 2,57; T10/900 km² 1,44; T1000 <180 km² 4,68; >1500 km² 3,85',near(M.g1,2.57,1e-9)&&near(M.g2,1.44,1e-9)&&near(M.g3,4.68,1e-9)&&near(M.g4,3.85,1e-9),M);
 cek('GF interpolasi luas 750 km² = rata-rata kolom 600 dan 900',near(M.g5,(2.57+2.47)/2,1e-9),M.g5);
 cek('lengkung regional pers. 30 (T5 ≈ tabel 600 km² 1,24; T2 0,932)',near(M.g5r,1.24,0.01)&&near(M.g2r.gf,0.932,1e-3)&&M.g2r.reg===1,M);
 cek('ARF tabel 5: 0,99; 0,97; 1,152 − 0,1233 log A',near(M.a[0],0.99,1e-9)&&near(M.a[1],0.97,1e-9)&&near(M.a[2],1.152-0.1233*3,1e-9),M.a);
 const v=1.02-0.0275*2,P=120*(1.152-0.1233*2),maf=8e-6*Math.pow(100,v)*Math.pow(P,2.445)*Math.pow(5,0.117);
 cek('MAF = 8·10⁻⁶·A^v·P^2,445·S^0,117·(1 + danau)^−0,85',near(M.m.Q,maf,1e-9)&&near(M.m.v,0.965,1e-3),[M.m,maf]);
 const x=[150,220,310,130,180,260,140,120,400,175,190,115,135].map(q=>q-100),b=x.reduce((s,q)=>s+q)/x.length,lam=13/5;
 cek('POT: λ = M/N, MAF = q0 + β(0,5772 + ln λ), SD = 1,1β/√N (puncak ≤ q0 diabaikan)',M.pot.M===13&&near(M.pot.lam,lam,1e-12)&&near(M.pot.Q,100+b*(0.5772+Math.log(lam)),1e-9)&&near(M.pot.sd,1.1*b/Math.sqrt(5),1e-9),M.pot);

 console.log('4. Kartu di tab 6 dan catatan tab 5');
 await pg.evaluate(()=>tab(11));await sleep(1500);
 const K=await pg.evaluate(()=>{const b=document.getElementById('snibox');const t=[...b.querySelectorAll('table')];return{induk:(b.closest('#rsgbox')||{}).id,h:b.querySelector('h2').textContent,n:t.length,r1:t[0].rows.length,w:/lebih luas dari batas 50 km²/.test(document.getElementById('rsbox').textContent),r100:[...t[0].rows].find(r=>/^100 /.test(r.cells[0].textContent)).textContent,
  st:[...document.querySelectorAll('#out td')].some(td=>/lampiran F/.test(td.textContent)),A:LAST.A,R100:pq(LAST.met,R.T.indexOf(100)),L:LAST.L,S:LAST.S}});
 cek('rumus lama SNI 2415 ada di lipatan kartu Metode Rasional, 2 tabel + rincian',K.induk==='rsgbox'&&/^Rumus lama SNI 2415/.test(K.h)&&K.n>=3,K);
 cek('peringatan DAS > 50 km² tampil (Way Apu '+Math.round(K.A)+' km²)',K.w,K);
 const h100=await pg.evaluate(k=>HidroSNI.hasQ(k.A,k.L,k.S,k.R100).Q,K);
 cek('baris T100 memakai R100 tanpa ARF (Haspers '+h100.toFixed(1)+' m³/s)',K.r100.includes(h100.toFixed(1).replace('.',',')),K.r100);
 cek('tab 5: status SNI 2415 lampiran F untuk ITB dan Nakayasu',K.st);
 await pg.evaluate(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};s('snq0','100');s('snn','5');s('snpot','150 220 310 130 180 260 140 120 400 175 190 115 135')});await sleep(800);
 const Pt=await pg.evaluate(()=>{const b=document.getElementById('snibox');return{th:[...b.querySelectorAll('th')].some(t=>t.textContent==='Q POT (m³/s)'),t:b.textContent.includes('λ = M/N = 2,60')}});
 cek('isian POT menambah kolom Q POT dan rincian λ',Pt.th&&Pt.t,Pt);

 console.log('5. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);await pg.evaluate(()=>tab(11));await sleep(1500);
 const en=await pg.evaluate(()=>{const b=document.getElementById('snibox');return{h:b.querySelector('h2').textContent,t:b.textContent}});
 cek('judul dan teks utama diterjemahkan',/Older formulas in SNI 2415:2016/.test(en.h)&&/Lake index/.test(en.t)&&!/Hanya berlaku/.test(en.t),en.h);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
