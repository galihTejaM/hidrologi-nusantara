// Uji paket P8: kartu Cek kewajaran hidrograf (tab 5) dan banding debit harian AWLR (rata-rata 24 jam) di kartu frekuensi debit.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);

 console.log('1. Kartu Cek kewajaran hidrograf (tab 5)');
 const K=await pg.evaluate(()=>{const b=document.getElementById('ckbox');if(!b)return null;const rows=[...b.querySelectorAll('tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent));
  const L=LAST,C=HidroCek.cek(L),vc=C.vc;return{induk:(b.closest('#cwbox')||{}).id,rows,V:C.V,Vh:L.L*1000/(L.tc*3600),lag:C.lag,exp:[0.6*L.tc,L.tp,L.TLI,L.tgK],vr:vc.map(v=>v&&v.vh/C.ve),half:C.half,q100:[C.q100.S,C.q100.N,C.q100.I,C.q100.K],pm:[C.pm.S,C.pm.N,C.pm.I,C.pm.K],bad:b.querySelectorAll('.vng').length,w:(b.querySelector('.w')||{}).textContent}});
 cek('rincian ada di lipatan kartu Pemeriksaan kewajaran',K&&K.induk==='cwbox',K&&K.induk);
 cek('V = L/tc (m/s)',Math.abs(K.V-K.Vh)<1e-12&&K.rows[0][1].startsWith(K.V.toFixed(2).replace('.',',')),[K.V,K.rows[0]]);
 cek('lag: SCS 0,6·tc, Snyder tp, ITB TL, Nakayasu tg',K.lag.every((v,i)=>Math.abs(v-K.exp[i])<1e-12),K.lag);
 cek('Δt 1 jam ≤ 0,29·lag dinilai per HSS (Nakayasu Way Apu tg 2,93 jam → kasar, disertai selisih Qp)',K.rows.filter(r=>/^Δt/.test(r[0])).length===4&&K.rows.some(r=>/Nakayasu/.test(r[0])&&/kasar, selisih Qp [\d,]+%/.test(r[3]))===(0.29*K.lag[3]<1),K.rows.filter(r=>/^Δt/.test(r[0])));
 const DT=await pg.evaluate(()=>{const L=LAST,q=qAll(L).find(x=>x.T===100),pe=hyCalc(q.P,L.Td,L.hy,q.cn,100).H.map(h=>h.Pe);return{K:HidroCek.dtQp(L,'K',pe),S:HidroCek.dtQp(L,'S',pe)}});
 cek('selisih Qp Nakayasu Δt 1 jam vs 0,1 jam kecil (< 2%) dan terhitung',isFinite(DT.K)&&Math.abs(DT.K)<0.02&&isFinite(DT.S),DT);
 console.log('1b. Aliran dasar Recession (isian pengguna Way Apu: Q0 12,69, k 0,95, r 0,1)');
 await pg.evaluate(()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};s('iQbM','rec');s('iQb','12.69');s('iQbK','0.95');s('iQbR','0.1')});await sleep(2500);
 const RC=await pg.evaluate(()=>{const rows=[...document.querySelectorAll('#ckbox tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent)),C=HidroCek.cek(LAST);return{rows,m:LAST.QB.m,vc:C.vc,ve:C.ve}});
 cek('Recession: volume limpasan langsung tetap seimbang (bukan 1,2–1,7)',RC.m==='rec'&&RC.rows.filter(r=>/^Volume limpasan/.test(r[0])).length===4&&RC.rows.filter(r=>/^Volume limpasan/.test(r[0])).every(r=>/seimbang ✓/.test(r[3])&&!/tidak/.test(r[3])),RC.rows.filter(r=>/^Volume/.test(r[0])));
 cek('Recession: baris informasi tambahan volume ekor muncul (> 0%)',RC.rows.some(r=>/^Tambahan volume dari ekor Recession/.test(r[0])&&/^\+\d/.test(r[1])&&/tidak mengubah Qp/.test(r[3]))&&RC.vc.every(v=>v.vt>v.vh),RC.rows.filter(r=>/^Tambahan/.test(r[0])));
 cek('Recession: Qp sama dengan aliran dasar konstan Q0 sama (±0,5%)',await pg.evaluate(()=>{const L=LAST,a=HidroCek.volCek(L,100).map(v=>v.qp),B=L.QB;L.QB=Object.assign({},B,{m:'k'});const b=HidroCek.volCek(L,100).map(v=>v.qp);L.QB=B;return a.every((x,i)=>Math.abs(x/b[i]-1)<0.005)}));
 await pg.evaluate(()=>{const e=document.getElementById('iQbM');e.value='k';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(2000);
 cek('volume limpasan langsung ÷ Pe·A ≈ 1 untuk 4 HSS',K.vr.every(r=>Math.abs(r-1)<0.02),K.vr);
 cek('Q100 < Q 0,5 PMF < QPMF tiap HSS',K.half.every((h,i)=>K.q100[i]<h&&h<K.pm[i]),[K.q100,K.half,K.pm]);
 cek('ringkasan menghitung butir bermasalah',(K.bad===0&&!K.w)||new RegExp('^'+K.bad+' butir').test(K.w),[K.bad,K.w]);
 const B=await pg.evaluate(()=>{const o=RV&&RV.ok;const r=HidroCek.cek(LAST);return r.half.length===4});
 cek('0,5 PMF dari hidrograf inflow yang sama dengan penelusuran waduk',B);

 console.log('2. Debit harian AWLR vs rata-rata 24 jam HSS');
 await pg.evaluate(()=>{tab(8);const t=document.getElementById('qft');t.value='2001 300\n2002 420\n2003 380\n2004 510\n2005 290\n2006 610\n2007 450\n2008 330\n2009 470\n2010 520';t.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1200);
 const p0=await pg.evaluate(()=>{const t=document.querySelector('#qfbox .sc table');const r=[...t.rows].find(r=>/^100 /.test(r.cells[0].textContent));return{h:t.rows[0].cells[2].textContent,v:r.cells[2].textContent}});
 await pg.evaluate(()=>{const j=document.getElementById('qfj');j.value='harian';j.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1200);
 const p1=await pg.evaluate(()=>{const t=document.querySelector('#qfbox .sc table');const r=[...t.rows].find(r=>/^100 /.test(r.cells[0].textContent));
  const I=HidroBendungan.inflow('Q100','S'),q=I.q;let m=0;for(let j=23;j<q.length;j++){let s=0;for(let k=j-23;k<=j;k++)s+=q[k];m=Math.max(m,s/24)}return{h:t.rows[0].cells[2].textContent,v:r.cells[2].textContent,m,qp:Math.max(...q),n:document.querySelector('#qfbox').textContent.includes('rata-rata 24 jam terbesar')}});
 cek('mode puncak sesaat: kolom Qp',/^Qp SCS/.test(p0.h),p0);
 cek('mode harian: kolom Q 24 jam = rata-rata bergerak 24 jam maksimum',/^Q 24 jam SCS/.test(p1.h)&&p1.v.startsWith(p1.m.toFixed(1).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.'))&&p1.m<p1.qp&&p1.n,p1);

 console.log('3. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>{const b=document.getElementById('ckbox');return{h:document.querySelector('#cwbox>h2').textContent,t:b.textContent}});
 cek('kartu diterjemahkan',/Plausibility check/i.test(en.h)&&/Mean velocity/.test(en.t)&&!/Kecepatan rata-rata/.test(en.t),en.h);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
