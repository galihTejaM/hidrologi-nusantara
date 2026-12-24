// Uji ARF per kala ulang (Des 2026): pilihan Pusair, IOH (SNI 2415 tabel 5), ARR 2019 (berubah dengan AEP), isian manual per kala ulang,
// peringatan kewajaran (hujan wilayah naik terhadap T, 0,5 PMP ≥ R100), dipakai hidrograf tab 5, simpan-pulihkan, terjemahan.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const near=(a,b,t)=>Math.abs(a-b)<=t;
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
  // tanda pekerjaan selesai dipulihkan pada halaman INI: kelas restoring pernah dipasang lalu dilepas
  let mulai=false;new MutationObserver(()=>{const h=document.documentElement;if(!h)return;const r=h.classList.contains('restoring');if(r)mulai=true;else if(mulai)window.__pulih=true}).observe(document,{attributes:true,subtree:true,attributeFilter:['class']})});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);
 const pilih=async(id,v)=>{await pg.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await sleep(400)};

 console.log('1. Rumus');
 const F=await pg.evaluate(()=>({a:+$('#iA').value,p:arfPusair(451.67),i:arfIOH(451.67),i10:arfIOH(8),i30:arfIOH(25),p1:arfPusair(1),
  r2:arfARR(451.67,2,'nc'),r100:arfARR(451.67,100,'nc'),r1000:arfARR(451.67,1000,'nc'),r5000:arfARR(451.67,5000,'nc'),rp:arfARR(451.67,'pmp','nc'),r101:arfARR(451.67,1.01,'nc'),
  e100:arfARR(451.67,100,'ecn'),s:arfARR(0.5,100,'nc'),a10:arfARR(10,100,'nc'),a5:arfARR(5,100,'nc'),aep:arfAEP(100)}));
 cek('Pusair 1,620·A^−0,128 (A 451,67 km² → 0,741) dan dibatasi ≤ 1',near(F.p,1.62*451.67**-0.128,1e-12)&&near(F.p,0.741,5e-4)&&F.p1===1,F);
 cek('IOH tabel 5: 0,99 (≤10), 0,97 (≤30), 1,152 − 0,1233·log A (451,67 → 0,825)',F.i10===0.99&&F.i30===0.97&&near(F.i,0.8247,5e-4),F);
 const arr=(A,aep,c)=>{const[a,b,cc,d,e,f,g,h,i]=c,D=1440,z=0.3+Math.log10(aep);return Math.min(1,1-a*(A**b-cc*Math.log10(D))*D**-d+e*A**f*D**g*z+h*10**(i*A*D/1440)*z)};
 const NC=[0.326,0.223,0.442,0.323,0.0013,0.58,-0.374,0.013,-0.0015],ECN=[0.327,0.241,0.448,0.36,0.00096,0.48,-0.21,0.012,-0.0013];
 cek('ARR 2019 pers. 2.4.2 Northern Coastal, AEP = 1 − e^(−1/T)',near(F.r100,arr(451.67,1-Math.exp(-0.01),NC),1e-12)&&near(F.aep,1-Math.exp(-0.01),1e-15),F);
 cek('ARR East Coast North',near(F.e100,arr(451.67,1-Math.exp(-0.01),ECN),1e-12),F);
 cek('ARR turun sedikit terhadap T (T2 0,921 → T1000 0,906)',F.r2>F.r100&&F.r100>F.r1000&&near(F.r2,0.9212,5e-4)&&near(F.r1000,0.9064,5e-4),F);
 cek('ARR dibatasi AEP 50%–0,05%: T 1,01 = AEP 50%, T 5000 dan PMP = AEP 0,05%',near(F.r101,arr(451.67,0.5,NC),1e-12)&&F.r5000===F.rp&&near(F.rp,arr(451.67,0.0005,NC),1e-12),F);
 cek('ARR luas: ≤ 1 km² → 1; 1–10 km² diskalakan dari 10 km²',F.s===1&&near(F.a5,1-0.6614*(1-F.a10)*(5**0.4-1),1e-12),F);

 console.log('2. Kartu ARF dan hidrograf');
 const tp=await pg.evaluate(()=>{const b=document.getElementById('arfbox');return b?b.closest('[id^=p]').id:null});
 await pg.evaluate(()=>{const b=document.getElementById('arfbox');const p=b.closest('[id^=p]');tab(+p.id.slice(1))});await sleep(800);
 const opt=await pg.evaluate(()=>[...document.querySelectorAll('#arfm option')].map(o=>o.value));
 cek('pilihan: none, tp29, pusair, ioh, man, arr, emp, mant; bawaan tetap "Tidak dipakai"',JSON.stringify(opt)==='["none","tp29","pusair","ioh","man","arr","emp","mant"]'&&(await pg.evaluate(()=>$('#arfm').value))==='none',opt);
 await pilih('iT',String(await pg.evaluate(()=>R.T.indexOf(100))));await sleep(800);
 const q0=await pg.evaluate(()=>({P:LAST.P24,qa:qAll(LAST)}));
 await pilih('arfm','arr');await sleep(1200);
 const A1=await pg.evaluate(()=>{const b=document.getElementById('arfbox'),rows=[...b.querySelectorAll('tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent));const i=R.T.indexOf(100);
  return{rows,P:LAST.P24,exp:pq($('#iM').value,i)*arfARR(+$('#iA').value,100,'nc'),qa:qAll(LAST).map(o=>[o.T,o.P]),R:R.T.map((t,j)=>pq($('#iM').value,j)*arfARR(+$('#iA').value,t,'nc')),pm:pmpArea()*arfARR(+$('#iA').value,'pmp','nc'),reg:!$('#arfr').disabled,k:b.querySelector('.k').textContent,w:!!b.querySelector('.w')}});
 cek('kolom ARF tabel berbeda per kala ulang',new Set(A1.rows.map(r=>r[2])).size>=5,A1.rows.map(r=>r[2]));
 cek('hidrograf T100 memakai ARF ARR 100 tahun',near(A1.P,A1.exp,1e-9),[A1.P,A1.exp]);
 cek('PMF di tabel debit memakai ARF ARR pada AEP 0,05%',near(A1.qa.find(x=>x[0]==='PMF')[1],A1.pm,1e-9),A1.qa);
 const Aq=await pg.evaluate(()=>{const m=$('#iM').value,A=+$('#iA').value;return qAll(LAST).filter(o=>o.T!=='PMF').every(o=>Math.abs(o.P-pq(m,R.T.indexOf(o.T))*arfARR(A,o.T,'nc'))<1e-9)});
 cek('tiap baris qAll = R_T × ARF(T)',Aq);
 cek('isian wilayah ARR aktif; ringkasan menampilkan T2 → T1000 dan persen turun',A1.reg&&/→/.test(A1.k)&&/turun/.test(A1.k),A1.k);
 cek('tanpa peringatan untuk ARR (penurunan kecil)',!A1.w);
 await pilih('arfr','ecn');await sleep(800);
 cek('ganti wilayah ARR mengubah hujan hidrograf',await pg.evaluate(()=>Math.abs(LAST.P24-pq($('#iM').value,R.T.indexOf(100))*arfARR(+$('#iA').value,100,'ecn'))<1e-9));
 await pilih('arfm','pusair');await sleep(800);
 cek('Pusair: nilai sama untuk semua kala ulang dan dipakai hidrograf',await pg.evaluate(()=>{const rows=[...document.querySelectorAll('#arfbox tr')].slice(1).map(r=>r.cells[2].textContent);return new Set(rows).size===1&&Math.abs(LAST.P24-pq($('#iM').value,R.T.indexOf(100))*arfPusair(+$('#iA').value))<1e-9}));
 await pilih('arfm','ioh');await sleep(800);
 cek('IOH dipakai hidrograf',await pg.evaluate(()=>Math.abs(LAST.P24-pq($('#iM').value,R.T.indexOf(100))*arfIOH(+$('#iA').value))<1e-9));

 console.log('2b. ARF empiris (Bell 1976)');
 await pilih('arfm','emp');await sleep(1000);
 const E=await pg.evaluate(()=>{const m=$('#iM').value,[y0,y1]=YR,X=ptCalc().map(p=>p.x).filter(x=>x.length>=8),E=arfEmp(),i100=R.T.indexOf(100);
  const q=X.map(x=>arfQ(m,x)[i100]),exp=Math.min(1,pq(m,i100)/(q.reduce((a,b)=>a+b,0)/q.length));
  const g={}; ['gumbel','lp3'].forEach(mm=>{const o={am:X[0],T:R.T.slice()};fillQ(o);g[mm]=JSON.stringify(arfQ(mm,X[0]))===JSON.stringify(o[mm])});
  return{n:E.n,k:E.k,exp,a100:arfF(100),P:LAST.P24,PP:pq(m,R.T.indexOf(+R.T[+$('#iT').value]))*arfF(R.T[+$('#iT').value]),pm:arfK(1),kN:E.k[E.k.length-1],g,src:!$('#arfs').disabled,t:document.getElementById('arfbox').textContent}});
 cek('ARF(T) = R_T wilayah ÷ rata-rata R_T tiap sel GPM (T100)',near(E.a100,E.exp,1e-12)&&E.n>=2,E);
 cek('ARF empiris turun terhadap T pada Way Apu dan ≤ 1',E.k.every(v=>v<=1)&&E.k[1]>E.k[E.k.length-1],E.k);
 cek('distribusi titik sama dengan distribusi wilayah (Gumbel, LP3 lewat fillQ)',E.g.gumbel&&E.g.lp3,E.g);
 cek('hidrograf memakai ARF empiris; PMP = ARF kala ulang terbesar',near(E.P,E.PP,1e-9)&&E.pm===E.kN,E);
 cek('pilihan titik aktif dan catatan ukuran sel GPM tampil',E.src&&/±120 km²/.test(E.t)&&/kurang stabil/.test(E.t));
 await pilih('arfs','st');await sleep(1000);
 const St=await pg.evaluate(()=>({n:arfEmp().n,ns:GSALL.length,k:arfEmp().k}));
 cek('sumber stasiun memakai seri stasiun tab 2',St.n>=1&&St.n<=St.ns,St);
 await pilih('arfs','gpm');

 console.log('3. Isian manual per kala ulang dan peringatan');
 await pilih('arfm','mant');await sleep(800);
 const ids=await pg.evaluate(()=>[...document.querySelectorAll('#arfbox input[id^=arft]')].map(e=>[e.id,+e.dataset.t]));
 cek('satu isian per kala ulang',ids.length===await pg.evaluate(()=>R.T.length),ids);
 const id=t=>ids.find(x=>x[1]===t)[0];
 await pilih(id(2),'0.9');await pilih(id(1000),'0.8');await sleep(600);
 const M=await pg.evaluate(()=>({a2:arfF(2),a1000:arfF(1000),a100:arfF(100),pm:arfK(1),P:LAST.P24,exp:pq($('#iM').value,R.T.indexOf(100))}));
 const i100=0.9+(0.8-0.9)*Math.log(100/2)/Math.log(1000/2);
 cek('isian dipakai; kala ulang kosong = interpolasi log-T; PMP = ARF kala ulang terbesar',M.a2===0.9&&M.a1000===0.8&&near(M.a100,i100,1e-12)&&M.pm===0.8&&near(M.P,M.exp*i100,1e-9),M);
 // kotak ARF PMP: hanya PMP dan PMF yang berubah; dikosongkan = kembali seperti semula
 const pmp=()=>pg.evaluate(()=>{const q=qAll(LAST),x=q.find(o=>o.T==='PMF'),e=document.getElementById('arfpmp');return{k:arfK(1),pmf:x.P,qs:x.S,exp:pmpArea()*arfK(1),r:JSON.stringify(q.filter(o=>o.T!=='PMF').map(o=>[o.T,o.P,o.S])),t:e&&e.closest('tr').cells[4].textContent,ph:e&&e.placeholder,tampil:pmpArea()*arfK(1)}});
 const P0=await pmp();await pilih('arfpmp','0.7');await sleep(600);const P1=await pmp();
 cek('ARF PMP diisi 0,7: PMP dan PMF memakai 0,7, banjir kala ulang tidak berubah',P0.k===0.8&&P1.k===0.7&&near(P1.pmf,P1.exp,1e-9)&&near(P1.pmf/P0.pmf,0.7/0.8,1e-9)&&P1.qs<P0.qs&&P1.r===P0.r&&P1.t===P1.tampil.toFixed(1).replace('.',','),[P0,P1]);
 await pilih('arfpmp','1.4');cek('ARF PMP di luar 0,1–1,0 tidak dipakai',(await pmp()).k===0.8);
 await pilih('arfpmp','0.7');await pg.evaluate(()=>{const e=document.getElementById('arfp');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(500);
 const P2=await pg.evaluate(()=>({k:arfK(1),ada:!!document.getElementById('arfpmp')}));cek('"ARF juga untuk PMP" dimatikan: ARF PMP = 1 dan kotaknya hilang',P2.k===1&&!P2.ada,P2);
 await pg.evaluate(()=>{const e=document.getElementById('arfp');e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))});await pilih('arfpmp','');await sleep(500);
 const P3=await pmp();cek('ARF PMP dikosongkan: PMF kembali persis seperti semula',P3.k===0.8&&P3.pmf===P0.pmf&&P3.qs===P0.qs&&P3.ph==='0,800',P3);
 // pola seperti Excel Way Apu: ARF turun tajam → peringatan
 await pilih(id(1000),'0.3');await sleep(600);
 const W=await pg.evaluate(()=>{const w=document.querySelector('#arfbox .w');return{w:w&&w.textContent,c:arfCek()}});
 cek('peringatan bila hujan wilayah tidak naik atau 0,5 PMP < R100',W.w&&(!W.c.naik||W.c.pmp50<W.c.r100)&&/Periksa kembali nilai ARF/.test(W.w),W);
 await pilih(id(1000),'0.8');

 console.log('4. Simpan dan pulihkan');
 // Muat halaman baru lalu tunggu pemulihannya benar-benar selesai. Menunggu dengan jeda tetap bisa lolos sebelum
 // pemulihan dimulai bila mesin sibuk, sehingga isian uji masuk saat simpan masih dikunci.
 const muat=async f=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),f()]);await pg.waitForFunction(()=>window.__pulih,null,{timeout:180000});await sleep(1000)};
 await muat(()=>pg.evaluate(()=>{HidroProyek.create({name:'Uji ARF',meta:{data:'contoh'}})}));
 const keTab=()=>pg.evaluate(()=>{const b=document.getElementById('arfbox');tab(+b.closest('[id^=p]').id.slice(1))});await keTab();await sleep(500);
 await pilih('arfm','mant');const ids2=await pg.evaluate(()=>[...document.querySelectorAll('#arfbox input[id^=arft]')].map(e=>[e.id,+e.dataset.t]));const id2=t=>ids2.find(x=>x[1]===t)[0];
 await pilih(id2(2),'0.93');await pilih(id2(100),'0.9');await pilih(id2(1000),'0.88');await pilih('arfpmp','0.75');
 await pg.evaluate(()=>HidroProyek.save());await sleep(800);await muat(()=>pg.reload({waitUntil:'commit'}));
 const S1=await pg.evaluate(()=>({m:ARF.m,vt:ARF.vt,vp:[ARF.vp,arfK(1),(document.getElementById('arfpmp')||{}).value],v:[...document.querySelectorAll('#arfbox input[id^=arft]')].filter(e=>e.value).map(e=>[+e.dataset.t,e.value]),P:LAST.P24,iT:R.T[+$('#iT').value]}));
 cek('ARF manual per kala ulang kembali setelah dibuka ulang',S1.m==='mant'&&S1.vt[2]===0.93&&S1.vt[100]===0.9&&S1.vt[1000]===0.88&&S1.v.length===3,S1);
 cek('ARF PMP kembali setelah dibuka ulang',S1.vp[0]===0.75&&S1.vp[1]===0.75&&S1.vp[2]==='0.75',S1.vp);
 await pilih('arfm','arr');await pilih('arfr','ecn');await pg.evaluate(()=>HidroProyek.save());await sleep(800);await muat(()=>pg.reload({waitUntil:'commit'}));
 const S2=await pg.evaluate(()=>({m:ARF.m,reg:ARF.reg,sel:$('#arfr').value}));
 cek('metode ARR dan wilayah koefisien kembali setelah dibuka ulang',S2.m==='arr'&&S2.reg==='ecn'&&S2.sel==='ecn',S2);

 console.log('5. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);
 await pg.evaluate(()=>{const b=document.getElementById('arfbox');tab(+b.closest('[id^=p]').id.slice(1))});await sleep(500);
 await pilih('arfm','arr');await sleep(1500);
 const en=await pg.evaluate(()=>{const b=document.getElementById('arfbox');return{t:b.textContent,o:[...b.querySelectorAll('option,optgroup')].map(o=>o.label||o.textContent)}});
 const sisa=['Titik pembanding','Sama untuk semua kala ulang','Berbeda per kala ulang','Wilayah koefisien','Penelitian menemukan','Koefisien','turun'].filter(s=>en.t.includes(s)||en.o.some(o=>o.includes(s)));
 cek('kartu ARF diterjemahkan',!sisa.length,sisa);
 cek('tanpa galat halaman',!err.length,err);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/arf_en.png'),fullPage:false});
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
