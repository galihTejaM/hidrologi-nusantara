// Uji penyederhanaan tab 1–5 di HP 360 px (Des 2026, U1–U4):
// U1 Pekerjaan "Mulai kosong": tab 1 tidak menampilkan data contoh, tab 6 menampilkan kartu "Belum ada data hujan GPM";
// U2 hanya subbab inti terbuka bawaan, subbab berperingatan bertanda, tautan "Lihat grafik" membuka subbab yang diringkas;
// U3 tabel kecil yang tidak muat jadi daftar "nama: nilai", tabel lebar berkolom pertama tetap;
// U4 tab 5: kepala halaman menyebut satu debit yang dipakai, peringatan tc ringkas (bisa dibuka).
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_hp_sederhana.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const U='http://127.0.0.1:8790/index.html';
(async()=>{const br=await chromium.launch();const err=[];
 const ctx=async contoh=>{const c=await br.newContext({viewport:{width:360,height:800}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(m=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(m)sessionStorage.setItem('hidro-contoh','1')},contoh);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());await pg.goto(U);return pg};
 const tab=(pg,p)=>pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p).then(()=>sleep(1500));

 console.log('1. U1 Pekerjaan kosong');
 let pg=await ctx(false);await sleep(4500);await pg.evaluate(()=>HidroUI.newForm());await pg.waitForSelector('#np-nama');await pg.fill('#np-nama','DAS Kosong');
 await pg.$eval('input[name="np-awal"][value="kosong"]',e=>e.click());await Promise.all([pg.waitForNavigation({timeout:20000}),pg.click('#np-ok')]);
 await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring'),null,{timeout:60000});await sleep(2000);
 await tab(pg,0);const k1=await pg.evaluate(()=>({imp:!!document.getElementById('imp').offsetParent,t:[...document.querySelectorAll('#dat .card')].map(c=>c.classList.contains('tunggu')&&c.classList.contains('min')&&/menunggu data hujan/.test(c.querySelector('h2').textContent)&&![...c.children].some(e=>e.tagName!=='H2'&&e.checkVisibility()))}));
 cek('tab 1: kartu impor tampil, kartu kualitas data dan grafik terkunci menunggu data hujan (tanpa angka contoh)',k1.imp&&k1.t.length===2&&k1.t.every(Boolean),k1);
 for(const p of [4,6,1,2,11]){await tab(pg,p);const v=await pg.evaluate(p=>({sec:!!document.getElementById('p'+p).offsetParent,kgk:!!(document.getElementById('kgk')||{}).offsetParent}),p);
  cek(`tab p${p}: isi contoh tersembunyi, kartu "Belum ada data hujan GPM" tampil`,!v.sec&&v.kgk,v)}
 await pg.context().close();

 console.log('2. U2 subbab inti');
 pg=await ctx(true);await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const INTI={4:['2.1','2.2','2.3'],6:['3.3'],1:['4.1','4.5','4.6'],2:['5.1','5.5']};
 for(const p of [4,6,1,2]){await tab(pg,p);const s=await pg.evaluate(p=>[...document.querySelectorAll(`#p${p} .cc`)].filter(b=>b.querySelector('.stn')).map(b=>[b.querySelector('.stn').textContent,!b.classList.contains('min')]),p);
  const buka=s.filter(x=>x[1]).map(x=>x[0]);cek(`p${p}: yang terbuka hanya ${INTI[p].join(', ')}`,JSON.stringify(buka)===JSON.stringify(INTI[p]),buka)}
 await tab(pg,2);const bw=await pg.evaluate(()=>[...document.querySelectorAll('#p2 .cc.min')].filter(b=>b.querySelector('.cchw')).map(b=>b.querySelector('h2').dataset.k));
 cek('subbab diringkas yang berisi peringatan diberi tanda (5.3 durasi)',bw.some(k=>/^Durasi hujan/.test(k)),bw);
 await pg.evaluate(()=>{const h=[...document.querySelectorAll('#p2 h2')].find(h=>/^Hidrograf banjir/.test(h.dataset.k));if(!h.closest('.cc').classList.contains('min'))h.click();document.querySelector('#flow [data-flowgo]').click()});await sleep(1500);
 cek('tautan "Lihat grafik hidrograf" membuka subbab yang diringkas dan menampilkannya',await pg.evaluate(()=>{const h=[...document.querySelectorAll('#p2 h2')].find(h=>/^Hidrograf banjir/.test(h.dataset.k)),y=h.getBoundingClientRect().top;return !h.closest('.cc').classList.contains('min')&&y>=0&&y<400}));
 const tinggi={};for(const p of [4,6,1,2]){await tab(pg,p);await pg.evaluate(()=>scrollTo(0,0));tinggi[p]=await pg.evaluate(p=>+(document.getElementById('p'+p).getBoundingClientRect().height/800).toFixed(1),p)}
 console.log('    panjang gulir (layar 800 px):',JSON.stringify(tinggi));

 console.log('3. U3 tabel di HP');
 await tab(pg,6);const t3=await pg.evaluate(async()=>{const k=document.getElementById('sdb');if(k.classList.contains('min'))k.querySelector('h2').click();const d=document.querySelector('#rivcard details.sdlt');d.open=true;await new Promise(r=>setTimeout(r,600));const t=d.querySelector('table');
  const td=[...t.querySelectorAll('td[data-l]')].find(c=>/km²/.test(c.textContent));const r=td&&td.getBoundingClientRect();return{kv:t.classList.contains('tkv'),lbl:td&&td.dataset.l,kanan:r&&r.right<=360,muat:t.scrollWidth<=t.parentElement.clientWidth+2}});
 cek('3.1 Parameter sungai jadi daftar "nama: nilai", nilai km² terlihat di layar',t3.kv&&t3.lbl==='Nilai'&&t3.kanan&&t3.muat,t3);
 await tab(pg,4);const t2=await pg.evaluate(()=>{const ts=[...document.querySelectorAll('#p4 table.tsk')];const t=ts[0];if(!t)return{n:0};const c=t.querySelector('td');return{n:ts.length,pos:getComputedStyle(c).position}});
 cek('tabel lebar tab 2: kolom pertama tetap saat digeser (sticky)',t2.n>0&&t2.pos==='sticky',t2);
 const sisa=await pg.evaluate(()=>[...document.querySelectorAll('main table.tkv')].filter(t=>t.offsetParent&&t.scrollWidth>t.parentElement.clientWidth+2).length);
 cek('tabel daftar tidak perlu digeser ke samping',sisa===0,sisa);

 console.log('4. U4 debit puncak tab 5');
 await tab(pg,2);const q=await pg.evaluate(()=>{const f=document.getElementById('flow'),d=f.querySelector('details.fwr')||{querySelector:()=>({})};return{s:document.getElementById('sub').textContent,ring:d.querySelector('summary').textContent||'',buka:!!d.open}});
 cek('kepala tab 5 hanya menyebut satu debit, yaitu HSS yang dipakai',q.s==='T 2 th · Hujan 96,4 mm · Qp SCS 518,9 m³/s',q);
 cek('peringatan tc diringkas satu baris dan tertutup',/tc Kirpich hanya untuk DAS kecil/.test(q.ring)&&!q.buka,q);
 const dipakai=()=>pg.evaluate(()=>{flowShow(2);return[document.getElementById('sub').textContent]});
 await pg.evaluate(()=>{const u=(i,v)=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};u('hssp','N');u('kv1','1 0 5\n2 20 5\n3 30 40\n4 5 90\n5 0 60\n6 0 30')});await sleep(900);
 await pg.evaluate(()=>{KV.cn=78;KV.kt=1.1;kvShow()});const q1=await dipakai();await pg.evaluate(()=>document.getElementById('kvuse').click());await sleep(900);const q2=await dipakai();
 cek('hasil kalibrasi disebut terkalibrasi hanya sesudah dipakai (langkah 7)',q1.length===1&&/Snyder/.test(q1[0])&&!/terkalibrasi/.test(q1[0])&&q2.length===1&&/Snyder/.test(q2[0])&&/terkalibrasi/.test(q2[0]),[q1,q2]);

 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
