// Uji Karakteristik DAS (tab 3) dan wajib sub-DAS (Des 2026): kartu 3.1–3.4 terpisah berurutan (tanpa subtab), keterangan
// dilipat tanpa teks hilang, Qp desain tab 5 dari model sub-DAS (CN per sub-DAS + Muskingum) dengan DAS utuh sebagai pembanding,
// qAll dan inflow waduk memakai model yang sama, peringatan wajib sub-DAS, bagi sub-DAS otomatis dari DEM global (bila jaringan ada).
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_subtab_subdas.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const U='http://127.0.0.1:8790/index.html';
(async()=>{const br=await chromium.launch();const err=[];
 const buka=async({w=360,bhs='id'}={})=>{const c=await br.newContext({viewport:{width:w,height:800}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/tile\.openstreetmap|arcgisonline|tiles\.maps\.eox/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());await pg.goto(U);
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd,null,{timeout:90000});await sleep(2500);return pg};
 const tab=(pg,p)=>pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p).then(()=>sleep(1500));

 console.log('1. Kartu 3.1–3.4 terpisah (HP 360 px)');
 let pg=await buka();await tab(pg,6);
 const id=['sdb','sdcn','dasbox','giuhbox'];
 const s0=await pg.evaluate(id=>{const K=id.map(i=>document.getElementById(i)),p=document.getElementById('p6');
  return{ada:K.map(c=>!!c&&c.parentElement===p),h2:K.map(c=>{const h=c&&c.querySelector(':scope>h2');return h&&h.checkVisibility()?h.textContent.match(/^\d+\.\d+/)?.[0]:null}),
   urut:K.every((c,i)=>!i||(K[i-1].compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)),bar:!!document.querySelector('#sdtab,.sdtl,[data-sdt]'),
   min:K.map(c=>c.classList.contains('min')),lebar:[...p.querySelectorAll('.card')].filter(c=>c.checkVisibility()&&c.getBoundingClientRect().right>innerWidth+0.5).length}},id);
 cek('tidak ada baris subtab/kelompok',!s0.bar,s0);
 cek('kartu DAS terpisah di tab 3, urut, bernomor 3.1, 3.2, 3.3, dan 3.6',s0.ada.every(Boolean)&&s0.urut&&s0.h2.join(' ')==='3.1 3.2 3.3 3.6',s0);
 cek('hanya Parameter DAS (3.3) yang terbuka, kartu lain ringkas (dapat dibuka)',s0.min.join()==='true,true,false,true',s0.min);
 cek('tidak ada kartu keluar layar HP',s0.lebar===0,s0);
 for(const i of [0,1,3]){await pg.click(`#${id[i]}>h2`);await sleep(300);cek(`ketuk judul ${s0.h2[i]} membuka kartu #${id[i]}`,await pg.evaluate(i=>{const c=document.getElementById(i);return !c.classList.contains('min')&&[...c.children].filter(e=>e.tagName!=='H2'&&e.checkVisibility()).length>0},id[i]))}
 const lp=await pg.evaluate(()=>{const d=['sdb','sdcn','dasbox','giuhbox'].map(i=>document.querySelector('#'+i+' details.rin'));return{n:d.filter(Boolean).length,isi:d.map(x=>x?x.textContent.length:0),das:[...document.querySelectorAll("#dasbox details.rin")].some(e=>/Muskingum/.test(e.textContent))}});
 cek('penjelasan panjang dilipat di Rincian (3.1, 3.2, 3.3, 3.6)',lp.n===4&&lp.isi.every(x=>x>60)&&lp.das,lp);
 await pg.click('#sdb>h2');await sleep(400);
 const rk=await pg.evaluate(()=>{const d1=document.querySelector('#sdb>details.sdlt'),d2=document.querySelector('#rivcard>details.sdlt'),r=document.querySelector('#rivcard>.sdrs');
  return{d1:d1&&!d1.open&&d1.querySelectorAll('input[type=checkbox]').length,s1:d1&&d1.querySelector('summary').textContent,d2:d2&&!d2.open&&/Luas DAS A/.test(d2.textContent)&&!d2.querySelector('svg[role=img]')&&!!document.querySelector('#sdb #rivcard svg[role=img]')?.checkVisibility(),r:r&&r.textContent,h:Math.round(document.getElementById('sdb').getBoundingClientRect().height)}});
 cek('3.1: daftar 17 sub-DAS dilipat (centang tetap ada)',rk.d1===17&&/\(17\)/.test(rk.s1),rk);
 cek('3.1 sungai utama: satu baris angka A, L, Lc, S; tabel dilipat, profil tampil',rk.d2&&/451,26/.test(rk.r)&&/43,63/.test(rk.r)&&/19,06/.test(rk.r),rk);
 cek('3.1 gabungan < 1400 px di HP (dulu 3.1 dan 3.2 masing-masing < 700)',rk.h<1400,rk.h);
 const ub=await pg.evaluate(async()=>{const d=document.querySelector('#sdb>details.sdlt');d.open=true;await new Promise(r=>setTimeout(r,200));const cb=d.querySelector('input[type=checkbox]');cb.click();await new Promise(r=>setTimeout(r,1200));
  const on=()=>PG.polys.filter(p=>p.on!==false).length,n1=on(),d2=document.querySelector('#sdb>details.sdlt');const cb2=d2.querySelector('input[type=checkbox]');cb2.click();await new Promise(r=>setTimeout(r,1200));return{n1,n2:on(),buka:d2.open,s:d2.querySelector('summary').textContent}});
 cek('centang di daftar terlipat tetap bekerja (17 → 16 → 17) dan lipatan tetap terbuka',ub.n1===16&&ub.n2===17&&ub.buka,ub);
 await pg.click('#sdb [data-sdpeta]');await sleep(1200);
 cek('3.1: tombol Lihat peta DAS menggulir ke peta (3.4) dan peta tampil',await pg.evaluate(()=>{const m=document.getElementById('lfmap').getBoundingClientRect();return !!document.querySelector('#sdb [data-ui="globe"]')&&m.height>100&&m.top<innerHeight&&m.bottom>0}));

 console.log('2. Qp desain dari model sub-DAS');
 const d=await pg.evaluate(()=>{const L=LAST,Q=qAll(L),q2=Q.find(q=>q.T===L.Tk);let sb=NaN;try{const t=document.createElement('div');t.innerHTML=sbCard();const r=[...t.querySelectorAll('table tr')].pop();sb=+r.cells[r.cells.length-2].textContent.replace(/\./g,'').replace(',','.')}catch(_){}
  const I=HidroBendungan.inflow('Q'+L.Tk,'S');return{n:L.sd.n,mS:L.mS,lump:L.lump.mS,mN:L.mN,lN:L.lump.mN,q2:q2&&q2.S,q2sd:q2&&q2.sd,sb,inf:I&&Math.max(...I.q),infsd:I&&I.sd,Tk:L.Tk}});
 cek('17 sub-DAS Way Apu dipakai',d.n===17,d);
 cek('Qp SCS desain = jumlah tabel sub-DAS (3.3)',Math.abs(d.mS-d.sb)<0.06,d);
 cek('Qp SCS desain (sub-DAS) ≈ 518,9 m³/s, pembanding DAS utuh ≈ 636,7 m³/s',Math.abs(d.mS-518.94)<0.5&&Math.abs(d.lump-636.74)<0.5,d);
 cek('tabel semua kala ulang memakai model sub-DAS (sama dengan Qp utama)',d.q2sd===1&&Math.abs(d.q2-d.mS)<1e-6,d);
 cek('inflow waduk memakai model sub-DAS',d.infsd===1&&Math.abs(d.inf-d.mS)<1e-6,d);
 await tab(pg,2);
 const t5=await pg.evaluate(()=>{const o=document.querySelector('#out .sdok');return{ada:!!o,t:o&&o.textContent,k:(()=>{const h=[...document.querySelectorAll('#out h2')].find(h=>/Hasil hidrograf/.test(h.textContent));return h?h.parentElement.querySelector('.k').textContent:''})()}});
 cek('tab 5 menyebut model sub-DAS dan pembanding DAS utuh',t5.ada&&/17 sub-DAS/.test(t5.t)&&/Pembanding DAS utuh/.test(t5.t)&&/637/.test(t5.t),t5);
 cek('angka Qp di kartu Hasil hidrograf = model sub-DAS (518,9)',/518,9/.test(t5.k)||/519/.test(t5.k),t5.k);

 console.log('3. CN per sub-DAS (hujan efektif tidak linier terhadap CN)');
 const c1=await pg.evaluate(async()=>{const R=sbRows();R.forEach((r,i)=>{r.CN=i%2?65:88;r.cnEd=true});calc();await new Promise(r=>setTimeout(r,300));const L=LAST,At=R.reduce((a,r)=>a+r.A,0),cnA=R.reduce((a,r)=>a+r.A*r.CN,0)/At;
  const Z=hyCalc(L.P24,L.Td,L.hy,cnA),pe=R.reduce((a,r)=>a+r.A*hyCalc(L.P24,L.Td,L.hy,r.CN).Pe,0)/At;return{PeSd:L.PeSd,pe,peAvg:Z.Pe,min:L.sd.cnMin,max:L.sd.cnMax}});
 cek('hujan efektif desain = rata-rata tertimbang Pe tiap sub-DAS (bukan Pe dari CN rata-rata)',Math.abs(c1.PeSd-c1.pe)<1e-9&&Math.abs(c1.pe-c1.peAvg)>0.5,c1);
 cek('rentang CN sub-DAS 65–88 tercatat',c1.min===65&&c1.max===88,c1);
 await tab(pg,6);await sleep(500);
 const c2=await pg.evaluate(()=>{const t=document.querySelector('#sdcn .sdcnt');return{t:t&&t.textContent,v:t&&[...new Set([...t.querySelectorAll('.cnin')].map(e=>e.value))].sort().join()}});
 cek('kartu 3.2 CN: tabel CN per sub-DAS (sumber "diketik", 65 dan 88)',c2.t&&/CN digunakan per sub-DAS/.test(c2.t)&&/diketik/.test(c2.t)&&c2.v==='65,88',c2);
 await pg.evaluate(()=>{SB.rows=null;calc()});await sleep(400);
 let c3=await pg.evaluate(()=>{const R=sbRows();return{cn:[...new Set(R.map(r=>r.CN))],src:[...new Set(R.map(r=>r.cnSrc))]}});await sleep(400);
 c3.warn=await pg.evaluate(()=>/data perlu dilengkapi/.test(document.querySelector('#sdcn .sdcnt').textContent));
 cek('tanpa peta tutupan lahan: CN sub-DAS = CN DAS, kartu CN diberi tanda [data perlu dilengkapi]',c3.cn.length===1&&c3.src[0]==='DAS'&&c3.warn,c3);

 console.log('4. Wajib sub-DAS: DAS satu poligon');
 const w=await pg.evaluate(async()=>{const bak=PG.polys;PG.polys=[bak[0]];pgRender();await new Promise(r=>setTimeout(r,900));const o={sd:!!LAST.sd,bar:!!document.querySelector('#sdb>.sdwj'),btn:!document.getElementById('sdb').classList.contains('min'),t5:!!document.querySelector('#out .sdw'),bagi:!!document.querySelector('[data-sdbagi]'),m:LAST.mS,lump:!!LAST.lump};
  PG.polys=bak;pgRender();await new Promise(r=>setTimeout(r,900));o.balik=!!LAST.sd;o.hilang=!document.querySelector('#sdb>.sdwj');return o});
 cek('satu poligon: perhitungan DAS utuh, kotak merah Wajib sub-DAS di kartu 3.1 (terbuka) dan tab 5, tombol Bagi otomatis',!w.sd&&!w.lump&&w.bar&&w.btn&&w.t5&&w.bagi,w);
 cek('sub-DAS dikembalikan: model sub-DAS aktif lagi, kotak wajib hilang',w.balik&&w.hilang,w);

 console.log('5. Tema gelap dan bahasa Inggris');
 await pg.context().close();pg=await buka({w:1440});await tab(pg,6);
 // kontras tema gelap: teks kotak wajib/tanda kuning dan kartu 3.1–3.4 terbaca (≥ 4,5:1)
 const kont=async()=>pg.evaluate(()=>{const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},rasio=(a,b)=>{const x=lum(rgb(a)),y=lum(rgb(b));return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
  const bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(!/rgba\(.*,\s*0\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
  return [...document.querySelectorAll('#sdb>h2,#sdcn .sdcnt b,#sdcn .sdcnt td,#dasbox .sub,#dasbox summary,#sdb .sdpeta span,#rivcard>h3,#rivcard .rvsrc b,#rivcard .rvsrc span,#rivcard .sdrs b')].filter(e=>e.checkVisibility()).map(e=>+rasio(getComputedStyle(e).color,bg(e)).toFixed(2))});
 await pg.emulateMedia({colorScheme:'dark'});await sleep(300);const kt=await kont();
 cek('tema gelap (sistem): kontras teks kartu 3.1–3.4 ≥ 4,5:1',kt.length>5&&Math.min(...kt)>=4.5,kt);
 await pg.evaluate(()=>HidroTema.set('gelap'));await pg.emulateMedia({colorScheme:'light'});await sleep(300);const kt2=await kont();
 cek('tema gelap dipilih manual: kontras ≥ 4,5:1',kt2.length>5&&Math.min(...kt2)>=4.5,kt2);
 await pg.context().close();pg=await buka({bhs:'en'});await tab(pg,6);
 const en=await pg.evaluate(()=>[...document.querySelectorAll('#sdb .sdpeta,#sdcn .sdcnt,#dasbox .sub')].map(e=>e.textContent).join(' | '));
 cek('bahasa Inggris: isi tambahan kartu diterjemahkan',/View catchment map/.test(en)&&/sub-basin/i.test(en)&&!/Lihat peta DAS/.test(en),en);

 console.log('6. Bagi otomatis jadi sub-DAS (DEM global, perlu jaringan)');
 let net=false;try{net=await pg.evaluate(async()=>{try{const r=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/447/260.png');return r.ok}catch(_){return false}})}catch(_){}
 if(!net)console.log('  - dilewati: ubin DEM tidak dapat diunduh');
 else{await pg.context().close();pg=await buka();await tab(pg,6);
  const b=await pg.evaluate(async()=>{HidroDelin.amb=0.05;await HidroDelineasi.bagi();await new Promise(r=>setTimeout(r,4000));const P=PG.polys;return{n:P.length,A:P.reduce((a,p)=>a+p.area,0),nm:P.map(p=>p.name),sd:LAST.sd&&LAST.sd.n,msg:HidroDelin.msg,kecil:P.filter(p=>p.area<0.05*452*0.25).length}});
  cek('DAS dibagi jadi ≥ 5 sub-DAS, luas total ≈ 452 km², nama W… dari data impor tetap dipakai dan tidak kembar',b.n>=5&&Math.abs(b.A-452.47)<2&&b.nm.every(n=>/^W\d+(-\d+)?$/.test(n))&&new Set(b.nm).size===b.n,b);
  cek('tidak ada sub-DAS < 25% ambang alur',b.kecil===0,b);
  cek('model sub-DAS langsung dipakai untuk Qp desain',b.sd===b.n,b);
  const bk=await pg.evaluate(async()=>{document.querySelector('[data-dl="balik"]').click();await new Promise(r=>setTimeout(r,2500));return PG.polys.length});
  cek('"Kembalikan batas sebelumnya" memulihkan 17 sub-DAS',bk===17,bk)}

 cek('tidak ada galat JavaScript',err.length===0,err);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
