// Uji hitungan yang disimpan supaya cepat (kecepatan, paket 4): simpanan harus selalu sama dengan hitungan segar, juga sesudah isian berubah.
//  1 fillQ(o, k) satu distribusi = fillQ(o) semua distribusi; invN dan invG = bagi dua penuh; Muskingum = rumus langsung (McCarthy, 1938)
//  2 sesudah setiap isian berubah: debit semua kala ulang, durasi kritis, hujan per sub-DAS, dan selang kepercayaan = hitungan tanpa simpanan
//  3 aplikasi yang diam tidak membebani HP; kartu yang masukannya tidak berubah tidak dibangun ulang, dan distribusi hanya dihitung sekali per isian
const {chromium}=require('playwright');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async()=>{const c=await br.newContext({viewport:{width:1280,height:900}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.J=x=>JSON.stringify(x,(k,v)=>typeof v==='number'&&!isFinite(v)?String(v):v);
   window.diam=async()=>{let akhir=performance.now();const t0=akhir,m=new MutationObserver(()=>{akhir=performance.now()});m.observe(document.querySelector('main'),{childList:true,subtree:true});while(performance.now()-t0<12000&&performance.now()-akhir<500)await new Promise(r=>setTimeout(r,80));m.disconnect()};
   window.isi=async(id,v)=>{const e=document.getElementById(id)||document.querySelector(id);if(!e)return false;if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await diam();return true};
   // hasil dengan simpanan vs tanpa simpanan: salinan LAST = kunci simpanan baru, simpanan bootstrap dan hujan wilayah dikosongkan
   window.banding=()=>{const L=LAST,o={},angka=()=>document.getElementById('cibox').querySelector('table').textContent.replace(/\s+/g,' ');
    const kini={q:J(qAll()),d:J(durKritis(L,L.hy).out),w:J(wTabelUji()),c:angka(),r:J(R.am)};
    LAST=Object.assign({},L);CI.cache={};CRS=[];const t=document.createElement('div');t.innerHTML=ciCard();
    const segar={q:J(qAll()),d:J(durKritis(LAST,LAST.hy).out),w:J(wTabelUji(true)),c:t.querySelector('table').textContent.replace(/\s+/g,' '),r:J(computeR().am)};LAST=L;
    for(const k in kini)o[k]=kini[k]===segar[k];return{sama:Object.values(o).every(Boolean),o,sidik:kini.q+kini.c}};
   window.wTabelUji=segar=>{const C=pgCompute();return C?(segar?wTabHit(C):(wTab(C),wTab(C))):null}});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:60000});await pg.evaluate(()=>diam());return pg};

 const rumus=(async()=>{const pg=await buka();
  const h=await pg.evaluate(()=>{let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647,K=['gumbel','lognM','logn','lp3','gumbelS','p3','ln3'],beda=[];
   for(let k=0;k<60;k++){const n=5+Math.floor(r()*40),sk=.1+r()*2,x=[...Array(n)].map(()=>20+80*Math.exp(sk*(r()-.5)*2)),a=fillQ({am:x,T:R.T})||0,A={am:x,T:R.T};fillQ(A);for(const d of K){const B={am:x,T:R.T};fillQ(B,d);if(J(A[d])!==J(B[d])||!Array.isArray(A[d]))beda.push([k,d])}}
   const n0=p=>{let a=-10,b=10;for(let i=0;i<80;i++){const m=(a+b)/2;if(Phi(m)<p)a=m;else b=m}return(a+b)/2},g0=(a,p)=>{let hi=1;while(gP(a,hi)<p&&hi<1e12)hi*=2;let lo=0;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(gP(a,m)<p)lo=m;else hi=m}return(lo+hi)/2};
   let bn=0,bg=0;for(let k=0;k<200;k++){const p=k<100?r():1-Math.pow(10,-1-r()*6);if(invN(p)!==n0(p)||invN(p)!==n0(p))bn++;const a=.3+r()*300;if(k%2&&invG(a,p)!==g0(a,p))bg++}
   // Muskingum satu ruas, Δt 1 jam: O2 = C0 I2 + C1 I1 + C2 O1, ditulis ulang di sini tanpa memakai kode aplikasi
   let bm=0;for(let k=0;k<60;k++){const q=[...Array(60)].map((_,i)=>i<25?r()*300:0),X=r()*.4,Kj=.6+r()*(1/(2*Math.max(X,.05))-.6),D=2*Kj*(1-X)+1,c0=(1-2*Kj*X)/D,c1=(1+2*Kj*X)/D,c2=(2*Kj*(1-X)-1)/D;if(2*Kj*X>1||c2<0)continue;
    const o=[q[0]];for(let t=1;t<60;t++)o[t]=Math.max(0,c0*q[t]+c1*q[t-1]+c2*o[t-1]);const v=[...muskingum(q,Kj,X,1)];if(v.length<60||o.some((a,i)=>Math.abs(a-v[i])>1e-9*(1+a)))bm++}
   return{beda,bn,bg,bm,z:invN(.99)}});
  cek('Satu distribusi = semua distribusi (60 deret × 7 distribusi)',h.beda.length===0,h.beda);
  cek('invN dan invG sama persis dengan bagi dua penuh; z(0,99) = 2,3263',h.bn===0&&h.bg===0&&Math.abs(h.z-2.326348)<1e-5,h);
  cek('Muskingum = rumus langsung McCarthy',h.bm===0,h);
  // menu bawah (HP): bingkai berputar tidak boleh memaksa hitung ulang gaya saat aplikasi diam
  await pg.setViewportSize({width:360,height:780});await pg.waitForTimeout(1500);const cdp=await pg.context().newCDPSession(pg);await cdp.send('Performance.enable');const gaya=async()=>(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='RecalcStyleCount').value;
  // sisa gambar ulang sesudah layar berubah boleh selesai dulu: cukup satu jeda 1,5 dtk yang benar-benar diam (animasi lama ±90 kali di setiap jeda)
  const ulang=[];for(let i=0;i<6&&!ulang.some(n=>n<5);i++){const g0=await gaya();await pg.waitForTimeout(1500);ulang.push(await gaya()-g0)}const an=await pg.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName));
  cek('Aplikasi diam: gaya halaman tidak dihitung ulang terus-menerus, bingkai menu tetap berputar',ulang.some(n=>n<5)&&an.includes('bnputar'),{ulang,an});await pg.setViewportSize({width:1280,height:900});await pg.evaluate(()=>diam());
  // 3: tanpa masukan yang berubah kartu tidak dibangun ulang; ganti distribusi hanya sekali bootstrap
  const t=await pg.evaluate(async()=>{const a=document.getElementById('cibox');ciRe();const utuh=document.getElementById('cibox')===a;let n=0,c=0;const asli=fillQ,hit=calc;const lain={};window.fillQ=function(o,k){if(k&&o.am!==R.am&&o.am.length===R.am.length)lain[k]=(lain[k]||0)+1;return asli.apply(this,arguments)};window.calc=function(){c++;return hit.apply(this,arguments)};
   await isi('iM','lp3');const r={utuh,lain:{...lain},c};window.fillQ=asli;window.calc=hit;return r});
  cek('Kartu selang kepercayaan tidak dibangun ulang bila masukannya sama',t.utuh,t);
  cek('Ganti distribusi: 1.000 deret bootstrap hanya untuk distribusi terpilih, satu putaran',t.lain.lp3>=900&&t.lain.lp3<=1200&&!t.lain.gumbel&&!t.lain.p3,t);
  cek('Ganti distribusi: debit dihitung satu kali',t.c===1,t)})();

 // urutan isian: data (tahun, koreksi, kappa), hujan (distribusi, durasi, pola), DAS (CN, luas, waktu tunda), alur sub-DAS
 const jalur=async(nm,L)=>{const pg=await buka();let lama=(await pg.evaluate(()=>banding())).sidik;for(const [t,id,v,ubah] of L){const ada=await pg.evaluate(([i,v])=>isi(i,v),[id,v]),h=await pg.evaluate(()=>banding());cek(`${nm}: ${t}, simpanan = hitungan segar`,ada&&h.sama&&(ubah===0||h.sidik!==lama),{ada,o:h.o,ubah:h.sidik!==lama});lama=h.sidik}};
 await Promise.all([rumus,
  jalur('Hujan',[['tahun awal 2005','yr0','2005'],['distribusi log Pearson III','iM','lp3'],['durasi 8 jam','iTd','8'],['kembali GEV kappa','iM','gevK'],['kappa 0,1','kap','0.1']]),
  jalur('DAS',[['CN 80','iCN','80'],['kecepatan alur 2,5 m/s','sbv','2.5'],['kala ulang 100 tahun','iT','100',0],['cara Muskingum-Cunge','sbm','mc'],['tingkat kepercayaan 95%','cil','95'],['satu sub-DAS tidak dihitung','#sbbox input[type=checkbox][data-k=on]',false]])]);
 cek('Tidak ada kesalahan halaman',err.length===0,err);
 await br.close();console.log(`\nLULUS ${ok}, GAGAL ${gagal}`);process.exit(gagal?1:0)})();
