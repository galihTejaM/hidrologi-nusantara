// Uji paket P6 (Modul 1 BTB 2022 bab 3–5): korelasi serial r1 Box-Jenkins, buang HHMT < 50 mm sebelum uji,
// distribusi Pearson III dan Log Normal 3 parameter (dibandingkan dengan tabel 5.5 dan 5.2 Modul), r bulanan stasiun vs GPM.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b));
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);

 console.log('1. Korelasi serial r1 (subbab 3.4)');
 const u=await pg.evaluate(()=>{const x=R.am,U=udTests(x,R.years),r=U.rows.find(r=>/r1/.test(r.u));return{x,r,sp:U.rows.find(r=>/serial Spearman/.test(r.u))}});
 const x=u.x,n=x.length,m=x.reduce((a,b)=>a+b)/n;let num=0;for(let i=0;i<n-1;i++)num+=(x[i]-m)*(x[i+1]-m);const r1=num/x.reduce((a,v)=>a+(v-m)**2,0),lo=(-1-1.96*Math.sqrt(n-2))/(n-1),hi=(-1+1.96*Math.sqrt(n-2))/(n-1);
 cek('r1 = Σ(xi − x̄)(xi+1 − x̄)/Σ(xi − x̄)²',rel(u.r.v,r1)<1e-12,[u.r.v,r1]);
 cek('batas (−1 ± 1,96√(n − 2))/(n − 1) dan kesimpulan',u.r.cs.includes(lo.toFixed(3).replace('.',','))&&rel(u.r.c,hi)<1e-12&&u.r.ok===(r1>lo&&r1<hi),u.r);
 cek('r1 jadi uji pedoman; korelasi serial Spearman jadi uji tambahan',u.r.pd===1&&!u.sp.pd);

 console.log('2. Buang HHMT < 50 mm sebelum uji (bab 3)');
 await pg.evaluate(()=>{R.am[4]=42.1;R.am[10]=48;render()});await sleep(600);
 const b0=await pg.evaluate(()=>document.querySelector('#ud50')&&document.querySelector('#ud50').closest('.card').textContent);
 cek('kartu memberi tahu ada 2 tahun < 50 mm',/Ada 2 tahun dengan HHMT < 50 mm/.test(b0),b0&&b0.slice(0,300));
 await pg.evaluate(()=>{const e=document.getElementById('ud50');e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(800);
 const b1=await pg.evaluate(()=>({t:document.querySelector('#ud50').closest('.card').textContent,n:R.am.length}));
 cek('uji memakai n − 2 tahun, tahun dibuang disebut, analisis frekuensi tetap n',/n = 25 tahun/.test(b1.t)&&/Dibuang dari uji: 2002 \(42,1 mm\), 2008 \(48,0 mm\)/.test(b1.t)&&b1.n===27,b1.t.slice(0,400));
 await pg.evaluate(()=>{const e=document.getElementById('ud50');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));R.am[4]=50.54;R.am[10]=92.95;render()});await sleep(600);

 console.log('3. Pearson III (tabel 5.5) dan Log Normal 3 parameter (tabel 5.2)');
 const T=[2,5,10,20,50,100,200,1000],P55={0.6:[-0.099,0.798,1.327,1.796,2.360,2.759,3.139,3.974],'-0.4':[0.066,0.854,1.231,1.524,1.835,2.032,2.204,2.539],1.4:[-0.220,0.699,1.326,1.928,2.704,3.282,3.857,5.185]};
 const k=await pg.evaluate(T=>{const o={};for(const g of [0.6,-0.4,1.4])o[g]=T.map(t=>p3K(g,1-1/t));o.ln=[0.6,1.4,2.0].map(g=>{const P=ln3Par(0,1,g);return[2,5,10,20,50,100].map(t=>{const z=invN(1-1/t);return(Math.exp(P.sy*z-P.sy*P.sy/2)-1)/P.ph})});return o},T);
 // Acuan eksak: Bulletin 17B (IACWD, 1982) lampiran 3, Cs 0,6 dan 1,4; tabel 5.5 Modul memakai pendekatan Kite sehingga selisih kecil di ekor
 const B17={0.6:[-0.09945,0.79950,1.32850,null,2.35931,2.75514,3.13232,null],1.4:[-0.22535,0.70512,1.33665,null,2.70556,3.27134,3.82798,null]};
 cek('K Pearson III = Bulletin 17B (gamma eksak, ±0,0001)',Object.entries(B17).every(([g,v])=>v.every((t,i)=>t===null||Math.abs(k[g][i]-t)<=1e-4)),k);
 cek('K Pearson III dekat tabel 5.5 Modul (pendekatan Kite, selisih ≤ 0,1)',Object.entries(P55).every(([g,v])=>v.every((t,i)=>Math.abs(k[g][i]-t)<=0.1)));
 const T52={0.6:[-0.0959,0.793,1.3194,1.7894,2.3600,2.7665],1.4:[-0.192,0.692,1.2943,1.8827,2.6615,3.2601],2.0:[-0.2366,0.6144,1.2437,1.8916,2.7943,3.5196]};
 cek('K Log Normal 3 parameter = tabel 5.2 (kolom indeks tabel adalah Cs; T10 Cs 0,6 di Modul salah cetak 0,3194)',[0.6,1.4,2.0].every((g,j)=>T52[g].every((t,i)=>Math.abs(k.ln[j][i]-t)<=0.002)),k.ln);
 const d=await pg.evaluate(()=>({p3:R.p3,ln3:R.ln3,T:R.T,am:R.am,ml:Object.keys(ML),gof:gof(R.am).out.filter(r=>r.nm==='Pearson III'||r.nm==='Log Normal 3 parameter').map(r=>[r.nm,r.dm,r.sk,r.ok2]),mr:mrData().rows.filter(r=>r.k==='p3'||r.k==='ln3').map(r=>[r.k,r.sy.t]),
  sel:[...document.querySelectorAll('#iM option,#mrM option')].map(o=>o.value).filter(v=>v==='p3'||v==='ln3').length}));
 const am=d.am,mm=am.reduce((a,b)=>a+b)/am.length,sd=Math.sqrt(am.reduce((a,v)=>a+(v-mm)**2,0)/(am.length-1));
 const i100=d.T.indexOf(100);
 cek('R100 Pearson III = x̄ + K·S',Math.abs(d.p3[i100]-(mm+sd*(await pg.evaluate(()=>p3K(HM.skew(R.am),0.99)))))<0.06,d.p3[i100]);
 cek('metode baru ada di daftar metode, uji kecocokan, dan pemilihan metode',d.ml.includes('p3')&&d.ml.includes('ln3')&&d.gof.length===2&&d.mr.length===2&&d.sel>=2,d);
 cek('syarat: Pearson III tanpa syarat, LN3 butuh Cs > 0',/Tanpa syarat/.test(d.mr.find(r=>r[0]==='p3')[1])&&/Cs > 0/.test(d.mr.find(r=>r[0]==='ln3')[1]),d.mr);
 await pg.evaluate(()=>{const e=document.getElementById('iM');e.value='ln3';e.dispatchEvent(new Event('change',{bubbles:true}));calc()});await sleep(600);
 const h=await pg.evaluate(()=>({P24:LAST.P24,met:LAST.met,r:R.ln3[R.T.indexOf(LAST.Tk)]}));
 cek('hidrograf memakai LN3 bila dipilih',h.met==='ln3'&&isFinite(h.P24)&&h.P24>0,h);
 await pg.evaluate(()=>{const e=document.getElementById('iM');e.value='gev';e.dispatchEvent(new Event('change',{bubbles:true}));calc()});

 console.log('4. r bulanan stasiun vs GPM (subbab 4.1)');
 const rb=await pg.evaluate(()=>{const s=GSALL[0];if(!s)return null;const p=pairs([s]),o=rBul(p);return{o,p:{t:p.t,o:p.o,g:p.g}}});
 if(rb){const M=new Map();rb.p.t.forEach((t,i)=>{const d=new Date(t),k=d.getUTCFullYear()*12+d.getUTCMonth();const e=M.get(k)||[0,0,0,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()];e[0]+=rb.p.o[i];e[1]+=rb.p.g[i];e[2]++;M.set(k,e)});
  const L=[...M.values()].filter(e=>e[2]>=0.9*e[3]),a=L.map(e=>e[0]),b=L.map(e=>e[1]),ma=a.reduce((p,q)=>p+q)/a.length,mb=b.reduce((p,q)=>p+q)/b.length;let cv=0,va=0,vb=0;a.forEach((v,i)=>{cv+=(v-ma)*(b[i]-mb);va+=(v-ma)**2;vb+=(b[i]-mb)**2});const r=cv/Math.sqrt(va*vb);
  cek('r bulanan = korelasi Pearson jumlah bulanan (bulan ≥ 90% hari berpasangan)',rel(rb.o.r,r)<1e-9&&rb.o.n===L.length,[rb.o,r,L.length]);
  await pg.evaluate(()=>{tab(4)});await sleep(2000);const th=await pg.evaluate(()=>document.getElementById('p4').textContent);
  cek('tabel stasiun menampilkan kolom r bulanan dan catatan Modul 1',/r bulanan \(Modul 1: > 0,6\)/.test(th)&&/subbab 4\.1/.test(th));}
 else cek('data contoh punya stasiun',false);

 console.log('5. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>{const c=document.querySelector('#ud50').closest('.card');return{l:c.querySelector('label.ck').textContent,t:[...c.querySelectorAll('td')].map(t=>t.textContent).find(t=>/r1/.test(t))}});
 cek('opsi < 50 mm dan baris r1 diterjemahkan',!/Buang/.test(en.l)&&/50 mm/.test(en.l)&&!/Korelasi/.test(en.t),en);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
