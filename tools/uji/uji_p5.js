// Uji paket P5 (Modul 2 BTB 2022 subbab 6.3 dan bab 8): kurva Creager, banjir desain SNI 3432:2020 (tabel 8.1/8.2),
// kapasitas pelimpah, tinggi jagaan H1/H2/H3. Acuan Creager dihitung dari rumus asli satuan Inggris (ft³/s, mi²).
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b));
const creagerSI=(C,Akm)=>{const mi=Akm/2.589988,cfs=46*C*Math.pow(mi,0.894*Math.pow(mi,-0.048));return cfs*0.3048**3};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);
 const set=async o=>{await pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}},o);await sleep(700)};

 console.log('1. Kurva Creager');
 const cr=await pg.evaluate(()=>({q:[1,10,100,1000,5000].map(A=>HidroBendungan.crQ(100,A)),A:LAST.A,pm:qAll(LAST).find(q=>q.T==='PMF'),c:HidroBendungan.crC(1000,451.26),
  pos:(()=>{const p=document.getElementById('phbox'),c=document.getElementById('crbox');return !!c&&c.closest('#p8')&&(!p||p.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)})(),
  t:document.getElementById('crbox').textContent}));
 cek('rumus SI = rumus asli 46·C·A^(0,894A^−0,048) ft³/s, mi² (A 1–5000 km²)',[1,10,100,1000,5000].every((A,i)=>rel(cr.q[i],creagerSI(100,A))<1e-5),cr.q);
 cek('bentuk ringkas 1,303·C·(0,386A)^(0,936A^−0,048) selisih < 0,2%',[1,10,100,1000,5000].every((A,i)=>rel(cr.q[i],1.303*100*Math.pow(0.386*A,0.936*Math.pow(A,-0.048)))<2e-3));
 cek('C balik dari Q: crQ(crC(Q)) = Q',rel(creagerSI(cr.c,451.26),1000)<1e-5,cr.c);
 cek('kartu Creager di tab Kalibrasi & validasi sesudah Pemilihan HSS',cr.pos);
 const cS=cr.pm.S/creagerSI(1,cr.A);
 cek('C PMF SCS di tabel sama dengan acuan',cr.t.includes(String(Math.round(cS))),cS);
 cek('PMF SCS Way Apu di atas C150 ditandai terlalu besar',cS>150&&/di atas C150: terlalu besar/.test(cr.t),cS);

 console.log('2. Banjir desain SNI 3432:2020 (tabel 8.1/8.2)');
 const tb=await pg.evaluate(()=>{const s=HidroBendungan.syarat,o={};for(const lama of ['lama','baru'])for(const h of [3,7,12,20,50,90])for(const k of [0,1])o[lama+h+k]=s({lama,tipe:'urukan',h,k});o.bl=s({lama:'lama',tipe:'beton',h:50,k:0});o.bb=s({lama:'baru',tipe:'beton',h:50,k:1});o.nan=s({lama:'baru',tipe:'urukan',h:NaN,k:0});return o});
 const T81={3:['Q100','Q100'],7:['Q500','Q100'],12:['QX','Q500'],20:['QX','QX'],50:['QX','QX'],90:['QX','QX']},T82={3:['Q100','Q100'],7:['QX','Q100'],12:['QX','Q500'],20:['PMF','P50'],50:['PMF','P75'],90:['PMF','PMF']};
 cek('tabel 8.1 bendungan urukan lama (6 kelas × 2 konsekuensi)',Object.entries(T81).every(([h,v])=>tb['lama'+h+0]===v[0]&&tb['lama'+h+1]===v[1]),tb);
 cek('tabel 8.2 bendungan urukan baru (6 kelas × 2 konsekuensi)',Object.entries(T82).every(([h,v])=>tb['baru'+h+0]===v[0]&&tb['baru'+h+1]===v[1]),tb);
 cek('bendungan beton: lama Q100, baru Q1000; tinggi kosong → belum ditentukan',tb.bl==='Q100'&&tb.bb==='Q1000'&&tb.nan===null);

 console.log('3. Penelusuran, kapasitas pelimpah, tinggi jagaan');
 await set({rvtab:'100 0\n110 20\n120 60\n130 120\n140 200\n150 300',rvc:'130',rvb:'60',rvcd:'2.1',rvtop:'137',sjh:'60',sjHw:'1.2',sjHs:'0.2',sjHr:'0.8',sjHe:'0.5',sjhu:'0.5',sjhc:'0.3'});
 const d=await pg.evaluate(()=>{const B=HidroBendungan.banjir,a=B('Q1000','S'),b=B('P50','S'),x=B('QX','S'),p=B('PMF','S'),q=qAll(LAST);return{a:[a.qp,a.P,a.em],b:[b.qp,b.P,b.em],x:[x.qp,x.pil],p:[p.qp,p.op,p.em],q1000:q.find(r=>r.T===1000).S,pmf:q.find(r=>r.T==='PMF').S,PP:pmpArea()*arfK(1),t:document.getElementById('sjres').textContent}});
 cek('Q1000 dan PMF banjir desain = tabel semua kala ulang (HSS SCS)',rel(d.a[0],d.q1000)<1e-9&&rel(d.p[0],d.pmf)<1e-9,[d.a[0],d.q1000,d.p[0],d.pmf]);
 cek('0,5 PMF memakai hujan 0,5 PMP',rel(d.b[1],0.5*d.PP)<1e-12,[d.b[1],d.PP]);
 cek('Q1000 atau 0,5 PMF memilih yang terbesar',d.x[0]===Math.max(d.a[0],d.b[0])&&d.x[1]===(d.a[0]>=d.b[0]?'Q1000':'0,5 PMF'),d.x);
 cek('urukan besar baru, konsekuensi besar → PMF',/PMFbanjir desain \(tabel 8\.2, urukan besar, konsekuensi besar\)/.test(d.t.replace(/\s+/g,' ').replace('PMF banjir','PMFbanjir')),d.t.slice(0,120));
 const H1=0.75*1.2+0.2+0.8+0.5+0.5+0.3,H2=H1-0.5;
 cek('H1 = 0,75Hw + Hs + Hr + He + hu + hc = 3,20 m; H2 = 2,70 m',d.t.includes('= 3,20 m')&&d.t.includes('= 2,70 m'),[H1,H2]);
 cek('H1: jagaan tersedia 137 − 130 = 7,00 m ≥ 3,20 m ✓',/7,00 m ≥ 3,20 m ✓/.test(d.t));
 cek('H3 PMF tanpa pintu: syarat 0,75 m, TMA PMF di atas puncak → !',d.t.includes((137-d.p[2]).toFixed(2).replace('.',',')+' m ≥ 0,75 m !'),[d.p[2]]);
 cek('kapasitas pelimpah ≥ 35% banjir desain (urukan besar)',d.t.includes('Kapasitas pelimpah ≥ 35% banjir desain')&&d.t.includes(Math.round(d.p[1]/d.p[0]*100)+'% inflow'),d.p);
 await set({sjpintu:'pintu'});
 cek('pelimpah berpintu: syarat H3 1,25 m',/H3 banjir PMF \(pelimpah berpintu\)/.test(await pg.evaluate(()=>document.getElementById('sjres').textContent))&&(await pg.evaluate(()=>document.getElementById('sjres').textContent)).includes('m ≥ 1,25 m'));
 await set({sjtipe:'beton',sjlama:'lama',sjpintu:'auto'});
 const bt=await pg.evaluate(()=>({t:document.getElementById('sjres').textContent,cap:rvO(137),q100:HidroBendungan.banjir('Q100','S').qp}));
 cek('beton lama: banjir desain Q100; kapasitas pada puncak dibanding 1,25 × Q100',/^\s*Q100banjir desain \(tabel 8\.1, bendungan beton/.test(bt.t)&&bt.t.includes('kapasitas pada puncak')&&bt.t.includes('1,25 × Q100 = ')&&bt.t.includes(bt.cap>=1.25*bt.q100?'✓':'!'),bt.t.slice(0,80));
 cek('nilai kapasitas pada puncak = rumus pelimpah C·B·(H)^1,5',rel(bt.cap,2.1*60*Math.pow(7,1.5))<1e-9,bt.cap);

 console.log('4. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>({c:document.querySelector('#crbox h2').textContent,s:document.querySelector('#sjbox h2').textContent,l:document.querySelector('label[for="sjtipe"]').textContent,o:[...document.querySelectorAll('#sjtipe option')].map(x=>x.textContent).join('|')}));
 cek('judul, label, pilihan diterjemahkan',/Creager curve/.test(en.c)&&/Design flood/.test(en.s)&&en.l==='Dam type'&&!/Urukan|Beton/.test(en.o),en);
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
