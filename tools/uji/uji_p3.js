// Uji paket P3 (Modul 2 BTB 2022 §3.4, §4.5): λ abstraksi awal, batas S oleh AWC, % kedap air, CN Indonesia (tabel 3.2–3.3),
// tc Kerby–Kirpich dan metode kecepatan NRCS. Acuan dihitung ulang di Node; metode kecepatan diperiksa dengan rumus TR-55
// satuan Inggris (ft, inci) agar konversi koefisien SI ikut teruji.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b));
const peRef=(P,CN,lam,imp,awc)=>{const S=Math.min(25400/CN-254,awc||Infinity),Ia=lam*S,q=P>Ia?(P-Ia)**2/(P-Ia+S):0;return imp*P+(1-imp)*q};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa',sessionStorage.getItem('uji-bhs')||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2000);
 const set=async o=>{await pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}calc()},o);await sleep(500)};

 console.log('1. Bawaan tidak berubah (λ 0,2, kedap 0, tanpa AWC)');
 const d0=await pg.evaluate(()=>({K:lossK(),CN:LAST.CNe,Ia:LAST.Ia,S:LAST.Sx,cp:LAST.cp,Pe:LAST.Pe,mS:LAST.mS}));
 cek('λ 0,2, kedap 0, AWC tak terbatas',d0.K.lam===0.2&&d0.K.imp===0&&d0.K.awc===Infinity,d0.K);
 cek('Ia = 0,2·(25400/CN − 254)',rel(d0.Ia,0.2*(25400/d0.CN-254))<1e-12,d0);
 cek('Pe total = rumus SCS-CN',rel(d0.Pe,peRef(d0.cp,d0.CN,.2,0))<1e-9,[d0.Pe,peRef(d0.cp,d0.CN,.2,0)]);

 console.log('2. λ, AWC, kedap air');
 await set({iLam:'0.05',iImp:'12',iAwc:'60'});
 const d1=await pg.evaluate(()=>({CN:LAST.CNe,Ia:LAST.Ia,S:LAST.Sx,cp:LAST.cp,Pe:LAST.Pe,mS:LAST.mS,H:LAST.ord.map((p,i)=>LAST.pe[i])}));
 const S1=Math.min(25400/d1.CN-254,60);
 cek('S dibatasi AWC 60 mm',rel(d1.S,S1)<1e-12,[d1.S,S1]);cek('Ia = 0,05·S',rel(d1.Ia,.05*S1)<1e-12,d1.Ia);
 cek('Pe total = 0,12·P + 0,88·Pe CN',rel(d1.Pe,peRef(d1.cp,d1.CN,.05,.12,60))<1e-9,[d1.Pe,peRef(d1.cp,d1.CN,.05,.12,60)]);
 cek('debit puncak naik (Ia lebih kecil, ada kedap air)',d1.mS>d0.mS,[d0.mS,d1.mS]);
 const kv=await pg.evaluate(()=>{const P=[5,20,40,10],a=kvPe(P,70);let c=0;return{a,ref:P.map(p=>c+=p)}});
 const kvr=kv.ref.map(c=>peRef(c,70,.05,.12,60)),kvd=kvr.map((v,i)=>v-(i?kvr[i-1]:0));
 cek('kalibrasi (kvPe) memakai λ, AWC, kedap yang sama',kv.a.every((v,i)=>Math.abs(v-kvd[i])<1e-9),[kv.a,kvd]);
 const hm=await pg.evaluate(()=>{const b=document.getElementById('hmsbox');return b?[...b.querySelectorAll('tr')].map(t=>t.textContent):[]});
 const row=k=>hm.find(t=>t.startsWith(k))||'';
 cek('HEC-HMS: Initial Abstraction = 0,05·S',/= 0,05·S/.test(row('Initial Abstraction')),row('Initial Abstraction'));
 cek('HEC-HMS: Impervious 12',/12\.0/.test(row('Impervious')),row('Impervious'));
 const cnh=25400/(S1+254);cek('HEC-HMS: CN setara S dibatasi AWC',row('Curve Number').includes(cnh.toFixed(1))&&/AWC/.test(row('Curve Number')),[row('Curve Number'),cnh]);
 const ring=await pg.evaluate(()=>document.getElementById('das5').textContent);
 cek('ringkasan tab 5 menampilkan λ, kedap air, AWC',/λ/.test(ring)&&/kedap air/.test(ring)&&/AWC/.test(ring),ring);
 await set({iLam:'0.2',iImp:'0',iAwc:''});

 console.log('3. CN Indonesia (tabel 3.2) dan kedap air (tabel 3.3)');
 const cn=await pg.evaluate(()=>({r:CNX.slice(1),sw:lcGuessId('sawah irigasi'),th:lcGuessId('sawah tadah hujan'),pm:lcGuessId('permukiman'),ht:lcGuessId('hutan lahan kering primer'),lab:i=>0,idx:cnIdx('Indonesia: Sawah irigasi')}));
 const T32={Permukiman:[61,75,83,87],Kebun:[57,73,82,86],Rawa:[100,100,100,100],'Semak belukar':[48,67,77,83],'Padang rumput / tanah kosong':[72,82,87,89],'Tanah ladang':[66,77,85,89],'Air tawar':[100,100,100,100],Hutan:[57,73,82,86],'Sawah irigasi':[62,71,78,81],'Sawah tadah hujan':[72,81,88,91],'Pasir darat':[72,82,87,89]};
 cek('11 baris CN sama dengan tabel 3.2',cn.r.length===11&&cn.r.every(r=>{const k=r[0].replace('Indonesia: ','');return T32[k]&&T32[k].every((v,i)=>v===r[i+1])}),cn.r);
 cek('kedap air: permukiman 30%, air 100%, hutan/sawah 5%',cn.r.find(r=>/Permukiman/.test(r[0]))[5]===30&&cn.r.find(r=>/Air tawar/.test(r[0]))[5]===100&&cn.r.find(r=>/Hutan/.test(r[0]))[5]===5);
 cek('tebakan Indonesia: sawah, tadah hujan, permukiman',cn.sw===cn.idx&&cn.th===cn.idx+1&&cn.pm!==null,cn);
 const mx=await pg.evaluate(()=>{const k1=cnIdx('Indonesia: Permukiman'),k2=cnIdx('Indonesia: Hutan');CR=[{k:k1,g:1,a:10},{k:k2,g:2,a:30}];cnForm();const x=cnMix();return{x,btn:!document.getElementById('cnimp').hidden}});
 cek('tabel CN manual: CN = (75·10 + 82·30)/40',rel(mx.x.c2,(75*10+82*30)/40)<1e-12,mx.x);
 cek('kedap air tertimbang = (30·10 + 5·30)/40 dan tombol Pakai tampil',rel(mx.x.ki,(30*10+5*30)/40)<1e-12&&mx.btn,mx);
 await pg.evaluate(()=>{document.querySelector('#cnbox [data-cn="imp"]').click()});await sleep(400);
 cek('tombol Pakai kedap air mengisi 3.3',await pg.evaluate(()=>document.getElementById('iImp').value)==='11.3');
 await set({iImp:'0'});

 console.log('4. Waktu konsentrasi Kerby–Kirpich dan NRCS kecepatan');
 await set({iTc:'kerby',iKbL:'250',iKbN:'0.6'});
 const k=await pg.evaluate(()=>({tc:LAST.tc,A:LAST.A,L:LAST.L,S:LAST.S,hid:[...document.querySelectorAll('.tcx')].map(e=>[e.dataset.tc,getComputedStyle(e).display==="none"])}));
 const kir=0.06628*Math.pow(k.L,0.77)*Math.pow(k.S,-0.385);
 const kb=1.44*Math.pow(250*0.6/Math.sqrt(k.S),0.467)/60;
 cek('Kerby–Kirpich = 1,44(LoN/√S)^0,467 menit + Kirpich (Modul 2: 0,06628 L^0,77 S^−0,385)',rel(k.tc,kb+kir)<2e-3,[k.tc,kb+kir]);
 cek('isian Kerby tampil, isian kecepatan tersembunyi',k.hid.every(([t,h])=>t==='kerby'?!h:h),k.hid);
 await set({iTc:'vel',iShL:'30',iShN:'0.24',iScL:'400',iChN:'0.035',iChR:'1.5'});
 const v=await pg.evaluate(()=>({tc:LAST.tc,L:LAST.L,S:LAST.S,P2:tcPar().P2,hid:[...document.querySelectorAll('.tcx')].map(e=>[e.dataset.tc,getComputedStyle(e).display==="none"])}));
 const s=v.S,ts=0.007*Math.pow(0.24*30/0.3048,0.8)/(Math.pow(v.P2/25.4,0.5)*Math.pow(s,0.4)),tsc=(400/0.3048)/(16.1345*Math.sqrt(s))/3600,tch=v.L*1000/(Math.pow(1.5,2/3)*Math.sqrt(s)/0.035)/3600;
 cek('NRCS kecepatan = sheet (TR-55 ft/inci) + shallow 16,1345√s ft/s + alur Manning (±0,1%)',rel(v.tc,ts+tsc+tch)<1e-3,[v.tc,ts+tsc+tch]);
 cek('P2 = hujan rencana T2 tab 4',v.P2>50&&v.P2<200,v.P2);
 cek('isian kecepatan tampil',v.hid.every(([t,h])=>t==='vel'?!h:h));
 const tb=await pg.evaluate(()=>document.querySelector('#tcout').textContent);
 cek('tabel pembanding tc memuat Kerby–Kirpich, NRCS kecepatan, dan saran menurut luas',/Kerby–Kirpich/.test(tb)&&/NRCS kecepatan/.test(tb)&&/Saran untuk luas/.test(tb));
 await set({iTc:'kir'});

 console.log('5. Bahasa Inggris');
 await pg.evaluate(()=>sessionStorage.setItem('uji-bhs','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>{const t=id=>{const e=document.querySelector(`label[for="${id}"]`);return e?e.textContent:''};return{lam:t('iLam'),imp:t('iImp'),awc:t('iAwc'),kb:t('iKbL'),sh:t('iShN'),out:document.getElementById('out').textContent}});
 cek('label isian baru diterjemahkan',!/Rasio|Kedap|Batas|Panjang|Manning sheet/.test(en.lam+en.imp+en.awc+en.kb)&&/ratio/i.test(en.lam),en);
 cek('saran rumus tc diterjemahkan',!/Saran untuk luas/.test(en.out));
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
