// Uji tata letak tab 2–5 (Des 2026): urutan subbab mengikuti diagram alur, isian Parameter DAS di tab 3 (bukan 5.1),
// satu kartu durasi, uji homogenitas di kartu uji konsistensi, pembanding di kelompok C, rujukan nomor subbab tidak usang,
// dan tidak ada fungsi hitungan ganda (hyCalc, tpPat, konvolusi).
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_tata_letak.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{
 console.log('1. Fungsi hitungan tidak ganda (kode sumber)');
 const js=path.join(__dirname,'../../www/js'),src=fs.readdirSync(js).filter(f=>f.endsWith('.js')).map(f=>[f,fs.readFileSync(path.join(js,f),'utf8')]);
 for(const fn of ['hyCalc','tpPat','huffCum','udTests','grubbs','pmpFull','gevQs','dfFlood','durKritis','qPuncak']){const ada=src.filter(([,s])=>new RegExp('(^|[\\s;}])function\\s+'+fn+'\\s*\\(','m').test(s)).map(([f])=>f);cek(`${fn} didefinisikan satu kali (${ada.join(', ')})`,ada.length===1,ada)}
 cek('kartu Durasi kritis terpisah (sjdk) sudah tidak ada di kode',!src.some(([,s])=>/id="sjdk"/.test(s)));
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const buka=async p=>{await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await sleep(1500);await pg.evaluate(p=>{const b=document.querySelector('[data-flow="open"]');if(b)b.click();else document.querySelectorAll(`#p${p} .cc.min>h2`).forEach(h=>h.click())},p);await sleep(300)}; // subbab non-inti diringkas bawaan: buka semua agar isian bisa diuji
 const judul=p=>pg.evaluate(p=>[...document.querySelectorAll(`#p${p} h2`)].filter(h=>h.querySelector('.stn')).map(h=>{const s=h.querySelector('.stn').textContent;return s+' '+(h.dataset.k||h.textContent.slice(s.length)).trim()}),p);
 const urut=(J,daftar)=>{const i=daftar.map(d=>J.findIndex(t=>t.slice(t.indexOf(' ')+1).startsWith(d)));return i.every(x=>x>=0)&&i.every((x,k)=>!k||x>i[k-1])};
 for(const p of [4,6,1,2,11])await buka(p);

 console.log('2. Tab 3: Parameter DAS diisi di tab 3');
 const J3=await judul(6);
 cek('urutan tab 3: Batas DAS (berisi sungai utama) → Nilai CN → Parameter DAS → hujan wilayah → bobot → Ct/Cp tanpa data debit',urut(J3,['Batas DAS','Nilai CN','Parameter DAS','Hujan wilayah','Bobot titik GPM','Ct dan Cp tanpa data debit']),J3);
 const d=await pg.evaluate(()=>({ins:['iA','iL','iS','iLc','eH','slbox'].every(id=>{const e=document.getElementById(id);return e&&e.closest('#p6 #dasbox')})&&['iCN','cnbox'].every(id=>{const e=document.getElementById(id);return e&&e.closest('#p6 #sdcn')}),p2:!!document.querySelector('#p2 #iA,#p2 #rivinfo,#p2 #slbox,#p2 #cnbox'),ring:(document.getElementById('das5')||{}).textContent||''}));
 cek('isian A, L, S, Lc, kalkulator kemiringan di kartu 3.3; CN dan tabel CN di kartu 3.2 Nilai CN',d.ins,d);
 cek('tab 5 tidak lagi memuat isian ganda (A, Informasi dari peta, kemiringan, tabel CN)',!d.p2,d);
 cek('5.2 bagian 1 berisi ringkasan nilai dan rujukan ke 3.3',/451,26 km²/.test(d.ring)&&/Diisi di 3\.3/.test(d.ring),d.ring);
 await buka(6);const q0=await pg.evaluate(()=>LAST.mS);await pg.fill('#iCN','80');await sleep(900);
 const q1=await pg.evaluate(()=>({mS:LAST.mS,CN:LAST.CN,r:document.getElementById('das5').textContent}));
 cek('mengubah CN di tab 3 menghitung ulang hidrograf dan ringkasan 5.2',q1.CN===80&&q1.mS>q0&&/CN 80,0/.test(q1.r),{q0,q1});
 const rv=await pg.evaluate(()=>{pgRender();return{ada:!!document.querySelector('#p6 #sdcn #iCN'),cn:document.getElementById('iCN').value}});
 cek('kartu tetap ada dan nilainya utuh setelah tab 3 digambar ulang (pgRender)',rv.ada&&rv.cn==='80',rv);
 await pg.fill('#iCN','75');await sleep(900);
 const tb=await pg.evaluate(()=>{const b=document.getElementById('rivsend');return b?b.textContent:''});cek('tombol Kirim di 3.1 menunjuk ke 3.3',/Parameter DAS \(3\.3\)/.test(tb),tb);

 console.log('3. Tab 4: tujuh kartu');
 const J4=await judul(1);
 cek('tab 4: tujuh kartu, dari data sampai kurva IDF',J4.length===7&&urut(J4,['Hujan maksimum tahunan','Pemeriksaan data','Pilihan distribusi','Hujan rencana','Hujan maksimum boleh jadi','Faktor reduksi luas','Kurva IDF']),J4);
 const g4=await pg.evaluate(()=>({g:document.querySelectorAll('#p1>.grp.fx').length,u:(document.getElementById('sjcp')||document.body).closest('#ujidata')?1:0,lf:!!document.getElementById('lfcard'),dataCp:!!document.querySelector('#sjdata #sjcp'),gof:!!document.querySelector('#mrbox #mrgof'),fq:!!document.querySelector('#hrbox #fqbox')}));
 cek('tanpa judul kelompok; uji kecocokan di 4.3 dan kurva frekuensi di 4.4; kartu Lilliefors/AIC tidak ada',g4.g===0&&g4.gof&&g4.fq&&!g4.lf,g4);
 cek('uji Pettitt/SNHT berada di kartu Pemeriksaan data, bukan kartu data hujan',g4.u===1&&!g4.dataCp,g4);
 const mk=await pg.evaluate(()=>{const U=udTests(R.am,R.years),r=U.rows.find(r=>/Mann-Kendall/.test(r.u)),T=HidroSajian.senMK(R.years,R.am);return{a:Math.abs(T.Z),b:r.v}});
 cek('Z Mann-Kendall di 4.1 diambil dari uji konsistensi (satu rumus)',Math.abs(mk.a-mk.b)<1e-12,mk);

 console.log('4. Tab 5: lima kartu; tab 6 Analisis lanjutan');
 await buka(2);const J5=await judul(2);
 cek('tab 5: lima kartu, hujan jam-jaman → parameter → hasil → semua kala ulang → cek kewajaran',J5.length===5&&urut(J5,['Hujan jam-jaman','Parameter hidrograf','Hasil hidrograf','Debit semua kala ulang dan PMF','Cek kewajaran']),J5);
 const lip=await pg.evaluate(()=>['jjbox tdbox','jjbox tpbox','jjbox hyout','parbox tcout','parbox ctbox','cwbox ckbox','cwbox crbox','p11 pmbox','p11 kpbox','p11 pbbox','p11 cibox','p11 ksbox','p9 krbox','p3 hmsbox'].filter(x=>{const [a,b]=x.split(' ');return !document.querySelector(`#${a} #${b}`)}));cek('rincian ada di lipatan kartunya; kartu pembanding di tab 6, keruntuhan di tab 8, HEC-HMS di tab 11',!lip.length,lip);
 const nav=await pg.evaluate(()=>[...document.querySelectorAll('#nv button')].map(b=>b.textContent.trim()));
 cek('menu: 6. Analisis lanjutan sesudah 5. Hidrograf, langkah sesudahnya bergeser (7 Kalibrasi … 12 Readme)',nav[4]==='5. Hidrograf banjir'&&nav[5]==='6. Analisis lanjutan'&&nav[6]==='7. Kalibrasi & validasi'&&nav[11]==='12. Readme',nav);
 const lj=await pg.evaluate(()=>(document.querySelector('#fakhir .fnx')||{}).textContent||'');cek('tombol lanjut di tab 5 menuju 6. Analisis lanjutan',/6\. Analisis lanjutan/.test(lj),lj);
 await buka(11);const J6=await judul(11);
 cek('tab 6: sensitivitas → Gama I → hujan efektif pembanding → Rasional → hujan per titik → GPM vs stasiun',urut(J6,['Uji sensitivitas','Kepekaan hidrograf','Skenario otomatis','Dua pasangan metode','HSS Gama I','Pembanding hujan efektif','Metode Rasional','Metode pembanding SNI 2415','Pembanding software','Pengaruh tahun tertentu','Selang kepercayaan','Uji Kolmogorov','MLE untuk GEV','Statistik lanjutan','Hujan rencana per titik','Kurva hujan rencana'])&&J6[0].startsWith('6.1'),J6);
 const sisa=await pg.evaluate(()=>['snbox','gamabox','khbox','rsbox','ptbox','cdfbox'].filter(id=>{const e=document.getElementById(id);return !e||!e.closest('#p11')}));cek('6 kartu ada di tab 6 dan tidak tersisa di tab 4/5; tabel sub-DAS ada di Parameter DAS (tab 3)',!sisa.length&&await pg.evaluate(()=>!!document.querySelector('#p6 #dasbox #sbbox')),sisa);
 const cd=await pg.evaluate(async()=>{const s=document.getElementById('mrM'),v=s.value,o=[...s.options].map(x=>x.value).find(x=>x!==v);s.value=o;s.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,500));const m=CDF.meth,h=document.getElementById('cdfm').value;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,500));return{o,m,h,in:!!document.querySelector('#p11 #cdfbox')}});
 cek('kartu GPM vs stasiun di tab 6 mengikuti metode di tab 4',cd.m===cd.o&&cd.h===cd.o&&cd.in,cd);
 await pg.evaluate(()=>render());await sleep(800);cek('setelah tab 4 digambar ulang, kartu hujan per titik tetap satu di tab 6',await pg.evaluate(()=>document.querySelectorAll('#ptbox').length===1&&document.querySelectorAll('#cdfbox').length===1&&!document.querySelector('#p1 #ptbox,#p1 #cdfbox')));
 const dk=await pg.evaluate(()=>{const L=LAST,D=tdData(),r=D.H.out[L.Td-1];return{qS:r.S,mS:L.mS,qK:r.K,mK:L.mK,rows:D.rows.length}});
 cek('kartu durasi pada durasi yang dipakai = Qp hidrograf utama (SCS, Nakayasu)',Math.abs(dk.qS-dk.mS)<1e-9&&Math.abs(dk.qK-dk.mK)<1e-9,dk);

 console.log('5. Rujukan nomor subbab');
 const rj=await pg.evaluate(()=>{const map={};document.querySelectorAll('section[id^=p] h2 .stn').forEach(s=>map[s.textContent]=1);const bad=[];const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const re=/(?:di|kartu|Diisi di|rincian di)\s+(?:kartu\s+)?([2-5]\.\d{1,2})(?![\d,])/g;let m;while(m=re.exec(n.textContent))if(!map[m[1]])bad.push(m[0])}return{bad,qb:[...document.querySelectorAll('#qbar select')].map(e=>e.id).join()}});
 cek('semua rujukan "di 2.x/4.x/5.x" menunjuk subbab yang ada',!rj.bad.length,rj.bad);
 cek('bilah pilihan tab 5 berisi kala ulang dan HSS saja',rj.qb==='iT,hssp',rj.qb);
 await buka(2);await pg.selectOption('#iHy','scs1');await sleep(1200);cek('5.1 menyebut pola berdurasi tetap 24 jam',await pg.evaluate(()=>/durasi tetap 24 jam/.test(document.getElementById('tdinfo').textContent)));
 await pg.selectOption('#iHy','td');await sleep(800);
 cek('tanpa galat halaman',err.length===0,err);

 console.log('6. Bahasa Inggris');
 await c.addInitScript(()=>localStorage.setItem('hidro-bahasa','en'));await pg.reload();
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&document.getElementById('dasbox'),null,{timeout:60000});await sleep(2500);
 const en=await pg.evaluate(()=>[document.querySelector('#dasbox h2').textContent,document.querySelector('#tdbox h2').textContent,document.querySelector('#tdbox .rin').textContent,document.getElementById('das5').textContent]);
 cek('kartu baru diterjemahkan',/Catchment parameters/.test(en[0])&&/critical duration/.test(en[1])&&/tried one by one/.test(en[2])&&/Entered in 3\.3/.test(en[3]),en);
 cek('tanpa galat (EN)',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
