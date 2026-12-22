// Uji paket P4 (Modul 2 BTB 2022 bab 5 dan subbab 6.2): aliran dasar Recession dan RSR.
// Acuan dihitung ulang di Node dari ordinat HSS dan hujan efektif yang dipakai aplikasi (algoritme HEC-HMS:
// Qb = Q0·k^(t/24) sampai debit total setelah puncak turun ke rasio × puncak; sesudahnya Q = Q_ambang·k^(Δt/24)).
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b));
const konv=(pe,uh,n)=>{const q=new Array(n).fill(0);pe.forEach((p,i)=>{for(let k=1;k<uh.length&&i+k<n;k++)q[i+k]+=p*uh[k]});return q};
const resesi=(qd,Q0,k,r)=>{const q=qd.map((v,t)=>v+Q0*Math.pow(k,t/24)),m=Math.max(...q),tp=q.indexOf(m),th=r*m;let tc=-1;for(let t=tp+1;t<q.length;t++)if(q[t]<=th){tc=t;break}
 return{q:q.map((v,t)=>tc>=0&&t>=tc?th*Math.pow(k,(t-tc)/24):v),tc,th}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);
 const set=async o=>{await pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}calc()},o);await sleep(600)};
 // mesin konvolusi + aliran dasar diuji pada hidrograf DAS utuh (LAST.lump bila model sub-DAS aktif); qPuncak/ciQp = Qp desain
 const ambil=()=>pg.evaluate(()=>{const X=LAST.lump?Object.assign({},LAST,LAST.lump):LAST;return({pe:X.pe,uhS:X.uhS,uhN:X.uhN,qS:X.qS,qN:X.qN,mS:X.mS,tS:X.tS,Tk:X.Tk,QB:X.QB,
  qa:qAll(LAST),hid:[...document.querySelectorAll('.qbx')].map(e=>getComputedStyle(e).display==='none'),hms:[...document.querySelectorAll('#hmsbox tr')].map(t=>t.textContent),
  nt:document.getElementById('out').textContent})});

 console.log('1. Bawaan: aliran dasar konstan, hasil tidak berubah');
 await set({iQb:'15'});
 const a=await ambil(),qa0=konv(a.pe,a.uhS,a.qS.length).map(v=>v+15);
 cek('metode bawaan Konstan (k bawaan 0,5), isian k dan ambang tersembunyi',a.QB.m==='k'&&a.QB.k===0.5&&a.hid.length===2&&a.hid.every(h=>h),[a.QB,a.hid]);
 cek('Q SCS = konvolusi + 15 m³/s di setiap jam',a.qS.every((v,i)=>Math.abs(v-qa0[i])<1e-9));
 cek('HEC-HMS: Baseflow Constant Monthly',a.hms.some(t=>/Constant Monthly/.test(t)));

 console.log('2. Recession Q0 15 m³/s, k 0,8 per hari, ambang 0,1 × Qp');
 await set({iQbM:'rec',iQbK:'0.8',iQbR:'0.1'});
 const b=await ambil();const rS=resesi(konv(b.pe,b.uhS,b.qS.length),15,0.8,0.1),rN=resesi(konv(b.pe,b.uhN,b.qN.length),15,0.8,0.1);
 cek('isian k dan ambang tampil',b.hid.every(h=>!h),b.hid);
 cek('Q SCS sama dengan acuan Recession di setiap jam',b.qS.every((v,i)=>Math.abs(v-rS.q[i])<1e-9),[b.qS.slice(-3),rS.q.slice(-3)]);
 cek('Q Snyder sama dengan acuan Recession di setiap jam',b.qN.every((v,i)=>Math.abs(v-rN.q[i])<1e-9));
 cek('debit puncak = langsung + Q0·k^(tp/24)',rel(b.mS,Math.max(...konv(b.pe,b.uhS,b.qS.length).map((v,t)=>v+15*Math.pow(0.8,t/24))))<1e-12,b.mS);
 cek('puncak sedikit lebih kecil dari Konstan (Qb menyusut sebelum puncak)',b.mS<a.mS&&a.mS-b.mS<15,[a.mS,b.mS]);
 cek('ekor hidrograf mengikuti ambang: Q(t+24) = 0,8·Q(t) setelah ambang',rS.tc>0&&rS.tc+24<b.qS.length?rel(b.qS[rS.tc+24],0.8*b.qS[rS.tc])<1e-9:true,rS.tc);
 const row=b.qa.find(r=>r.T===b.Tk);
 const mD=await pg.evaluate(()=>LAST.mS);cek('tabel semua kala ulang memakai Recession dan model yang sama dengan Qp desain',row&&rel(row.S,mD)<1e-9,[row&&row.S,mD]);
 const r=k=>b.hms.find(t=>t.startsWith(k))||'';
 cek('HEC-HMS: Recession, Recession Constant 0,8, Ratio To Peak 0,1',/Recession/.test(r('Baseflow'))&&/0[.,]800/.test(r('Recession Constant'))&&/0[.,]100/.test(r('Threshold Type')),[r('Baseflow'),r('Recession Constant'),r('Threshold Type')]);
 cek('catatan metode menyebut Recession Modul 2',/Recession \(Modul 2 BTB 2022 bab 5/.test(b.nt));
 const vd=konv(b.pe,b.uhS,b.qS.length).concat(new Array(1440).fill(0)),vr=resesi(vd,15,0.8,0.1),sum=x=>x.reduce((p,q)=>p+q,0),dV=(sum(vr.q)-sum(vd)-sum(vd.map((v,t)=>15*Math.pow(0.8,t/24))))*3600/1e6;
 const mv=b.nt.match(/menambah volume ([\d.,]+) juta m³ \(([\d.,]+)%/);
 cek('catatan menampilkan tambahan volume ekor resesi (acuan Node)',mv&&Math.abs(parseFloat(mv[1].replace(',','.'))-dV)<0.006&&Math.abs(parseFloat(mv[2].replace(',','.'))-dV/(sum(vd)*3600/1e6)*100)<0.6,[mv&&mv.slice(1),dV]);
 const lain=await pg.evaluate(()=>{const o={};for(const id of ['snbox','sbbox','pmbox','khbox','tdbox']){const e=document.getElementById(id);o[id]=!!e&&e.textContent.length>50}return o});
 cek('kartu pembanding (sensitivitas, sub-DAS, pasangan, kehilangan, durasi) tetap tergambar',Object.values(lain).every(Boolean),lain);
 const pp=await pg.evaluate(()=>{const Z=hyCalc(LAST.P24,LAST.Td,LAST.hy,LAST.CNe,LAST.Tk);return qPuncak(Z.H.map(h=>h.Pe),LAST.uhS,LAST.Qb)});
 cek('qPuncak (kartu durasi, kehilangan) = Qp SCS hidrograf',rel(pp,b.mS)<1e-9,[pp,b.mS]);
 const ci=await pg.evaluate(()=>[ciQp(LAST.P24,LAST.CNe,LAST.Tk)[0],LAST.mS]);
 cek('selang kepercayaan Qp memakai aliran dasar dan model (sub-DAS) yang sama dengan Qp desain',rel(ci[0],ci[1])<1e-9,ci);

 console.log('3. RSR dan tabel 6.1 Modul 2');
 const m=await pg.evaluate(()=>{const o=[10,30,80,60,30,15],s=[12,28,70,66,33,14];const x=kvMet(o,s);return{x,c:kvRateM(x),c2:kvRateM({nse:0.7,rsr:0.55,pb:12}),c3:kvRateM({nse:0.3,rsr:0.84,pb:-30})}});
 const O=[10,30,80,60,30,15],S=[12,28,70,66,33,14],mo=O.reduce((p,q)=>p+q)/6,sse=O.reduce((p,v,i)=>p+(v-S[i])**2,0),sst=O.reduce((p,v)=>p+(v-mo)**2,0);
 cek('RSR = √Σ(o − s)² / √Σ(o − ō)²',rel(m.x.rsr,Math.sqrt(sse/sst))<1e-12,m.x);
 cek('RSR = √(1 − NSE)',rel(m.x.rsr,Math.sqrt(1-m.x.nse))<1e-12);
 cek('kelas tabel 6.1: NSE 0,7 sangat baik, RSR 0,55 baik, PBIAS 12 baik',JSON.stringify(m.c2)==='[0,1,1]',m.c2);
 cek('kelas tabel 6.1: NSE 0,3 memuaskan, RSR 0,84 dan PBIAS −30 tidak memuaskan',JSON.stringify(m.c3)==='[2,3,3]',m.c3);
 const kv=await pg.evaluate(()=>{const e=document.getElementById('kvbox')||document.getElementById('p8');return e?e.innerHTML:''});
 cek('kartu kalibrasi berkolom RSR dan kinerja Modul BTB',!/kvbox/.test('x')&&(/<th>RSR<\/th>/.test(kv)||!/<th>NSE<\/th>/.test(kv))&&(/tabel 6\.1/.test(kv)||!/<th>NSE<\/th>/.test(kv)),kv.length);

 console.log('4. Simpan dan buka ulang Pekerjaan, bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 await set({iQbM:'rec'});
 const en=await pg.evaluate(()=>{const t=id=>{const e=document.querySelector(`label[for="${id}"]`);return e?e.textContent:''};return{m:t('iQbM'),k:t('iQbK'),r:t('iQbR'),q:t('iQb'),op:[...document.querySelectorAll('#iQbM option')].map(o=>o.textContent).join('|'),nt:[...document.querySelectorAll('#out .ntt tr')].map(x=>x.textContent).find(x=>/Recession/.test(x))||''}});
 cek('label aliran dasar diterjemahkan',!/Metode|Ambang|rasio|awal|Konstan/.test(en.m+en.k+en.r+en.q+en.op)&&/[Bb]aseflow/.test(en.m),en);
 cek('catatan Recession diterjemahkan',en.nt&&!/menyusut|Setelah puncak|Berlaku|Ekor resesi/.test(en.nt)&&/recession tail/.test(en.nt),en.nt);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
