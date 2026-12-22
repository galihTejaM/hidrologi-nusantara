// Uji paket P2 (Modul 2 BTB 2022): dua pasangan metode, SCS-CN + HSS SCS lawan Green-Ampt + HSS Snyder (lag 0,6·tc).
// Acuan independen: Green-Ampt hujan tetap dengan waktu genangan dan persamaan implisit F (Chow dkk. 1988 §4.4),
// puncak HSS Snyder Qp = 0,278·Cp·A/tpR, keseimbangan volume, pasangan 1 = tabel debit semua kala ulang (qAll).
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b));
// Green-Ampt analitik, hujan tetap i (mm/jam) selama D jam: kumulatif infiltrasi F(D) (mm)
function gaRef(i,D,K,psi,dth){const pd=psi*dth;if(i<=K)return i*D;const tp=K*pd/(i*(i-K)),Fp=i*tp;if(tp>=D)return i*D;
 // F − pd·ln(1+F/pd) = Fp − pd·ln(1+Fp/pd) + K(t−tp)
 const rhs=Fp-pd*Math.log(1+Fp/pd)+K*(D-tp);let F=Math.max(Fp,K*D);for(let k=0;k<200;k++){const g=F-pd*Math.log(1+F/pd)-rhs,dg=1-pd/(pd+F);F-=g/dg}return F}
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&document.getElementById('pmbox'),null,{timeout:60000});await sleep(2000);

 console.log('1. Green-Ampt lawan penyelesaian analitik (hujan tetap)');
 const g=await pg.evaluate(()=>{const K=HidroKehilangan,s=K.TANAH.find(t=>t[0]==='lempung');HidroPasangan.ST.imp=0;HidroPasangan.ST.soil='lempung';HidroPasangan.ST.auto=false;
  const run=(i,D,se)=>{const P=Array(D).fill(i);const pe=HidroPasangan.gaPe(P,se);return P.reduce((a,b)=>a+b,0)-pe.reduce((a,b)=>a+b,0)};
  return{s,a:run(20,6,.3),b:run(10,12,0),c:run(50,3,.6),d:run(2,5,.3)}});
 const s=g.s,K=s[4]*10,psi=s[3]*10;
 cek('lempung, i 20 mm/jam 6 jam, Se 0,3: F sama dengan analitik (±1,5%)',rel(g.a,gaRef(20,6,K,psi,(1-.3)*s[2]))<.015,[g.a,gaRef(20,6,K,psi,.7*s[2])]);
 cek('i 10 mm/jam 12 jam, Se 0 (kering) (±1,5%)',rel(g.b,gaRef(10,12,K,psi,s[2]))<.015,[g.b,gaRef(10,12,K,psi,s[2])]);
 cek('i 50 mm/jam 3 jam, Se 0,6 (±1,5%)',rel(g.c,gaRef(50,3,K,psi,.4*s[2]))<.015,[g.c,gaRef(50,3,K,psi,.4*s[2])]);
 cek('i 2 mm/jam < K 3,4 mm/jam: semua meresap, tanpa limpasan',Math.abs(g.d-10)<1e-6,g.d);
 const imp=await pg.evaluate(()=>{HidroPasangan.ST.imp=100;const P=[5,30,10],r=HidroPasangan.gaPe(P,.3);HidroPasangan.ST.imp=40;const q=HidroPasangan.gaPe(P,.3);HidroPasangan.ST.imp=0;const z=HidroPasangan.gaPe(P,.3);return{r,q,z}});
 cek('kedap air 100%: hujan efektif = hujan',imp.r.every((v,i)=>Math.abs(v-[5,30,10][i])<1e-9));
 cek('kedap air 40%: Pe = 0,4·P + 0,6·Pe(tanah)',imp.q.every((v,i)=>Math.abs(v-(.4*[5,30,10][i]+.6*imp.z[i]))<1e-9));

 console.log('2. HSS Snyder pasangan 2');
 const h=await pg.evaluate(()=>{const H=HidroPasangan.hitung(),u=H.U.u;return{tp:H.tp,tc:LAST.tc,cp:H.cp,A:LAST.A,tpR:H.tpR,uMax:Math.max(...u),vol:u.reduce((a,b)=>a+b,0)*3.6/LAST.A,ok:H.U.ok}});
 cek('lag tp = 0,6·tc (Modul 2)',Math.abs(h.tp-.6*h.tc)<1e-9,h);
 cek('Cp bawaan 0,6',h.cp===.6);
 const QpRef=.278*h.cp*h.A/(h.tp+.25*(1-h.tp/5.5));
 cek('puncak HSS setara HEC-HMS ≈ 0,278·Cp·A/tpR (±2%)',rel(h.uMax,QpRef)<.02,[h.uMax,QpRef]);
 cek('volume HSS = 1 mm (±1%)',Math.abs(h.vol-1)<.01,h.vol);

 console.log('3. Tabel semua kala ulang');
 const t=await pg.evaluate(()=>{const H=HidroPasangan.hitung(),Q=qAll(LAST);return{rows:H.rows.map(r=>({T:r.T,Q1:r.Q1,Q2:r.Q2,P:r.P,Pe2:r.Pe2,se:r.se,v2:(r.q2.reduce((a,b)=>a+b,0)-r.q2.length*(LAST.Qb||0))*3.6/LAST.A})),q:Q.map(q=>({T:q.T,S:q.S})),amc3:H.amc3}});
 cek('jumlah baris = kala ulang + PMF',t.rows.length===t.q.length,[t.rows.length,t.q.length]);
 cek('Qp pasangan 1 = Qp SCS di tabel semua kala ulang (5.5)',t.rows.every((r,i)=>rel(r.Q1,t.q[i].S)<1e-9));
 cek('keseimbangan volume pasangan 2: volume hidrograf = Pe Green-Ampt (±1%)',t.rows.every(r=>r.Pe2<1e-6||rel(r.v2,r.Pe2)<.01),t.rows.map(r=>[r.v2,r.Pe2]));
 cek('Qp naik bersama kala ulang',t.rows.filter(r=>r.T!=='PMF').every((r,i,a)=>!i||r.Q2>=a[i-1].Q2));
 const pmf=t.rows.find(r=>r.T==='PMF');cek('PMF memakai Se basah (1) bila CN PMF = AMC III',!t.amc3||pmf.se===1,pmf&&pmf.se);

 console.log('4. Kartu di tab 5');
 const ui=await pg.evaluate(()=>{const ids=[...document.querySelectorAll('#p2 .card[id]')].map(e=>e.id);return{ids,h:document.querySelector('#pmbox h2').textContent,before:document.getElementById('pmbox').previousElementSibling.id}});
 cek('kartu tepat setelah hasil hidrograf dan sebelum isian HEC-HMS',ui.before==='out'&&ui.ids.indexOf('pmbox')<ui.ids.indexOf('hmsbox'),ui);
 cek('judul bernomor 5.x',/^5\.\d+Dua pasangan metode/.test(ui.h),ui.h);
 const q0=await pg.evaluate(()=>HidroPasangan.hitung().rows[1].Q2);
 await pg.evaluate(()=>{const e=document.getElementById('pmse');e.value='0.9';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(500);
 const q1=await pg.evaluate(()=>({q:HidroPasangan.hitung().rows[1].Q2,v:document.getElementById('pmse').value,mS:LAST.mS}));
 cek('Se 0,9 (lebih basah) menaikkan Qp pasangan 2 dan isian tetap',q1.q>q0&&q1.v==='0.9',[q0,q1]);
 await pg.evaluate(()=>{const e=document.getElementById('pmlag');e.value='ct';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(500);
 const lg=await pg.evaluate(()=>({tp:HidroPasangan.hitung().tp,L:LAST.tp,cp:HidroPasangan.hitung().cp,C:LAST.Cp,has:!!document.getElementById('pmcp')}));
 cek('pilihan lag Ct·(L·Lc)^n memakai tp dan Cp isian 5.1',Math.abs(lg.tp-lg.L)<1e-9&&lg.cp===lg.C&&!lg.has,lg);
 const hms=await pg.evaluate(()=>[...document.querySelectorAll('#pmbox details tr td:first-child')].map(e=>e.textContent));
 cek('isian HEC-HMS: 7 baris Green and Ampt + Snyder',['Initial Content','Saturated Content','Suction','Conductivity','Impervious','Standard Lag','Peaking Coefficient'].every(k=>hms.includes(k)),hms);

 console.log('5. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&document.getElementById('pmbox'),null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>{const b=document.getElementById('pmbox');return{h:b.querySelector('h2').textContent,sub:b.querySelector('.sub').textContent,th:[...b.querySelectorAll('th')].map(e=>e.textContent).join('|')}});
 cek('judul dan keterangan diterjemahkan',/Two method pairs/i.test(en.h)&&!/menghitung/.test(en.sub),en);
 cek('kepala tabel diterjemahkan',!/Kala ulang|Selisih/.test(en.th),en.th);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
