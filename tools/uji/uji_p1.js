// Uji paket P1 (Modul 1 BTB 2022): pola PSA-007 (tabel 8.2) termasuk 48/72 jam, reduksi durasi WMO (tabel 9.1),
// baris cek R100/R2 (1,7–3,2), saran durasi menurut luas DAS (tabel 8.1), dan data ekspor Excel.
// Acuan dihitung ulang di Node dari tabel modul. Tanpa Firebase.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const dekat=(a,b,tol=1e-9)=>Math.abs(a-b)<=tol*Math.max(1,Math.abs(b));
// tabel 8.2 Modul 1 (persen kumulatif R24)
const H=[0,.5,.75,1,2,3,6,12,24],TB={5:[0,32,41,48,59,66,78,88,100],10:[0,30,38,45,57,64,76,88,100],25:[0,28,36,43,55,63,75,88,100],50:[0,27,35,42,53,61,73,88,100],100:[0,26,34,41,52,60,72,88,100],1000:[0,25,32,39,49,57,69,88,100],PMF:[0,20,27,34,45,52,64,88,100]};
const D=(r,t)=>{if(t>=24)return 1;let i=0;while(t>H[i+1])i++;return (r[i]+(r[i+1]-r[i])*(t-H[i])/(H[i+1]-H[i]))/100};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);

 console.log('1. Tabel PSA-007 dan interpolasi');
 const a=await pg.evaluate(()=>({d50:[1,2,3,4,5,6].map(t=>psaD(50,t)),r20:psaRow(20),r2:psaRow(2),r5000:psaRow(5000),pmf:psaRow('PMF'),
  f6:tpPat('psa',6,50).f,f48:tpPat('psa48',6,100).f,f72:tpPat('psa72',6,100).f,day:tpPat('psa',24,100).f}));
 cek('T50: D(1..6 jam) sama dengan tabel 8.2 (3–6 jam interpolasi linear)',a.d50.every((v,i)=>dekat(v,D(TB[50],i+1))),a.d50);
 const rel=a.d50.map(v=>v/a.d50[5]);cek('T50 6 jam relatif R6 = 0,58 0,73 0,84 0,89 0,95 1,00',[.58,.73,.84,.89,.95,1].every((v,i)=>Math.abs(rel[i]-v)<.005),rel);
 const w=Math.log(20/10)/Math.log(25/10);cek('T20 diinterpolasi log T antara T10 dan T25',a.r20.every((v,k)=>dekat(v,TB[10][k]+(TB[25][k]-TB[10][k])*w)),a.r20);
 cek('T<5 memakai baris T5, T>1000 memakai baris T1000',a.r2.every((v,k)=>v===TB[5][k])&&a.r5000.every((v,k)=>v===TB[1000][k]));
 cek('PMF memakai baris CMB',a.pmf.every((v,k)=>v===TB.PMF[k]));
 cek('pola 6 jam: jumlah = D(6) = 0,73',dekat(a.f6.reduce((s,v)=>s+v,0),.73),a.f6);
 cek('pola 6 jam disusun ABM: blok terbesar (0,42) di jam ke-3',dekat(Math.max(...a.f6),.42)&&a.f6.indexOf(Math.max(...a.f6))===2,a.f6);
 cek('48 jam: 48 blok, jumlah 1,5 × R24, hari ke-2 = 50% hari ke-1',a.f48.length===48&&dekat(a.f48.reduce((s,v)=>s+v,0),1.5)&&a.f48.slice(24).every((v,i)=>dekat(v,a.f48[i]*.5)));
 cek('72 jam: 72 blok, jumlah 2 × R24, pola 50-100-50',a.f72.length===72&&dekat(a.f72.reduce((s,v)=>s+v,0),2)&&a.f72.slice(24,48).every((v,i)=>dekat(v,a.day[i]))&&a.f72.slice(0,24).every((v,i)=>dekat(v,a.day[i]*.5)));

 console.log('2. Reduksi durasi WMO');
 const wm=await pg.evaluate(()=>[3,4,5,6,9,12,18,24].map(wmoF));
 cek('faktor WMO 4/6/9/12/24 jam = 0,70/0,80/0,87/0,93/1; 5 jam 0,75; 18 jam 0,965; <4 jam 0,70',[.7,.7,.75,.8,.87,.93,.965,1].every((v,i)=>dekat(wm[i],v)),wm);

 console.log('3. Hitung utama dengan pola PSA');
 const set=async(o)=>pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}calc()},o);
 const iT=await pg.evaluate(()=>String(R.T.indexOf(50)));
 await set({iHy:'psa',iTd:'6',iT:iT,iRd:''});await sleep(800);
 const m1=await pg.evaluate(()=>({s:LAST.ord.reduce((a,b)=>a+b,0),P:LAST.P24,n:LAST.ord.length,Tk:LAST.Tk,at:LAST.hyt?LAST.hyt.AT.map(x=>({t:x.t,r:x.RT/x.p})):null}));
 cek('T50 Td 6 jam: total hujan = 0,73 × R24, 6 blok',m1.n===6&&dekat(m1.s/m1.P,.73,1e-9),m1);
 const pm=m1.at&&m1.at.find(x=>x.t==='PMF'),t100=m1.at&&m1.at.find(x=>x.t===100);
 cek('tabel semua kala ulang: PMF memakai baris CMB (0,64), T100 memakai baris T100 (0,72)',pm&&dekat(pm.r,.64,1e-9)&&t100&&dekat(t100.r,.72,1e-9),m1.at);
 await set({iHy:'psa48'});await sleep(800);
 const m2=await pg.evaluate(()=>({s:LAST.ord.reduce((a,b)=>a+b,0),P:LAST.P24,n:LAST.ord.length,q:LAST.mS}));
 cek('PSA 48 jam: 48 blok, total 1,5 × R24, debit puncak terhitung',m2.n===48&&dekat(m2.s/m2.P,1.5,1e-9)&&m2.q>0,m2);
 await set({iHy:'psa72'});await sleep(800);
 const m3=await pg.evaluate(()=>({s:LAST.ord.reduce((a,b)=>a+b,0),P:LAST.P24,n:LAST.ord.length}));
 cek('PSA 72 jam: 72 blok, total 2 × R24',m3.n===72&&dekat(m3.s/m3.P,2,1e-9),m3);
 const ex=await pg.evaluate(()=>{const d=HidroExcel.data();return{hy:d.hy,Td:d.Td,n:d.emp&&d.emp.length,pot:d.empPot}});
 cek('Excel: pola 72 jam diisi ke kolom Empiris (24 jam pertama) dan diberi catatan',ex.hy==='emp'&&ex.Td===24&&ex.n===24&&ex.pot===72,ex);

 console.log('4. Hitung utama dengan reduksi WMO');
 await set({iHy:'unif',iTd:'6',iRd:'wmo'});await sleep(800);
 const u1=await pg.evaluate(()=>({s:LAST.ord.reduce((a,b)=>a+b,0),P:LAST.P24,txt:(document.getElementById('out')||{}).textContent||''}));
 cek('Seragam 6 jam + WMO: total = 0,80 × R24',dekat(u1.s/u1.P,.8,1e-9),u1.s/u1.P);
 cek('catatan metode menyebut reduksi durasi WMO',/reduksi durasi WMO/.test(u1.txt));
 const ex2=await pg.evaluate(()=>{const d=HidroExcel.data();return{hy:d.hy,s:d.emp.reduce((a,b)=>a+b,0)}});
 cek('Excel: pola tereduksi masuk kolom Empiris (jumlah 0,80)',ex2.hy==='emp'&&dekat(ex2.s,.8,1e-9),ex2);
 await set({iHy:'scs2',iRd:'wmo'});await sleep(800);
 const u2=await pg.evaluate(()=>LAST.ord.reduce((a,b)=>a+b,0)/LAST.P24);
 cek('WMO tidak dipakai pada pola SCS 24 jam (total tetap 1)',dekat(u2,1,1e-9),u2);
 await set({iHy:'td',iTd:'6',iRd:''});await sleep(800);
 const u3=await pg.evaluate(()=>LAST.ord.reduce((a,b)=>a+b,0)/LAST.P24);
 cek('tanpa reduksi: Mononobe Td 6 jam tetap 100% R24 (perilaku lama)',dekat(u3,1,1e-9),u3);

 console.log('5. Cek R100/R2 dan saran durasi menurut luas');
 const r=await pg.evaluate(()=>{const tr=document.querySelector('#rtb tr.r1r2');const i2=R.T.indexOf(2),i1=R.T.indexOf(100);return{ada:!!tr,sel:tr?tr.querySelectorAll('td').length:0,gum:tr?tr.querySelectorAll('td')[5].textContent:'',ref:R.gumbel[i1]/R.gumbel[i2],hdr:document.querySelectorAll('#rtb').length?document.querySelector('#rtb').closest('table').querySelector('tr').children.length:0}});
 cek('baris R100/R2 ada dan jumlah selnya sama dengan kepala tabel',r.ada&&r.sel===r.hdr,r);
 cek('R100/R2 Gumbel = R.gumbel[100]/R.gumbel[2]',parseFloat(r.gum.replace(',','.'))===+r.ref.toFixed(2),r);
 const tl=await pg.evaluate(()=>[tdLuas({A:500,TbS:10},5),tdLuas({A:500,TbS:30},5),tdLuas({A:50,TbS:10},2.5),tdLuas({A:5,TbS:5},1)]);
 cek('DAS 500 km² dengan Tb < 12 jam: besar, disarankan 12 jam',/DAS besar/.test(tl[0])&&/disarankan 12 jam/.test(tl[0]),tl[0]);
 cek('DAS 500 km² dengan Tb 30 jam: besar, setidaknya 24 jam, tanpa saran 12 jam',/setidaknya 24 jam/.test(tl[1])&&!/12 jam/.test(tl[1]));
 cek('DAS 50 km² tc 2,5 jam: menengah, disarankan 6 jam',/DAS menengah/.test(tl[2])&&/6 jam/.test(tl[2]),tl[2]);
 cek('DAS 5 km²: kecil, kurang dari 24 jam',/DAS kecil/.test(tl[3])&&/kurang dari 24 jam/.test(tl[3]));
 cek('tidak ada galat halaman',err.length===0,err);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
