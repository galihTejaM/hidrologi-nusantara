// Uji satu kartu terbuka per tab di HP: kartu sebelumnya menutup sendiri, judul yang diketuk tetap terlihat, isian dan Qp tetap,
// "Buka semua" tetap ada, pilihan diingat, dan laptop tetap bisa membuka banyak kartu.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_satu_kartu.js
const {chromium}=require('playwright');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true},LAPTOP={viewport:{width:1366,height:800}},TAB=[0,4,6,1,2,11,8,9,10,7,3,5];
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async o=>{const c=await br.newContext(o);await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=t=>new Promise(r=>setTimeout(r,t));window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(600)};
   window.no=c=>(c.querySelector(':scope>h2 .stn')||c.querySelector(':scope>h2')).textContent.slice(0,24);window.terbuka=p=>[...document.querySelectorAll(`#p${p} .cc:not(.min)`)].map(no);
   window.kartu=(p,n)=>[...document.querySelectorAll(`#p${p} .cc`)].find(c=>no(c)===n)});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=async()=>{await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await pg.waitForTimeout(1500)};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.siap();return pg};

 const hp=(async()=>{const pg=await buka(HP);
  const a=await pg.evaluate(async T=>{const o={};for(const p of T){await ke(p);o[p]=terbuka(p)}return o},TAB);
  cek('HP: tepat satu kartu terbuka di tiap tab saat pertama dibuka',TAB.every(p=>a[p].length===1),a);
  cek('HP: tab 3 membuka Parameter DAS, tab 4 hujan rencana, tab 5 hidrograf',a[6][0]==='3.3'&&a[1][0]==='4.6'&&a[2][0]==='5.5',[a[6],a[1],a[2]]);
  // ketuk kartu di atas dan di bawah kartu yang sedang terbuka
  const g=[];for(const [p,n] of [[6,'3.5'],[6,'3.2'],[1,'4.12'],[1,'4.2'],[2,'5.8'],[2,'5.1']]){await pg.evaluate(p=>ke(p),p);
   const h=await pg.evaluateHandle(([p,n])=>kartu(p,n).querySelector('h2'),[p,n]);await h.evaluate(e=>e.scrollIntoView({block:'center'}));await pg.waitForTimeout(150);const y0=await h.evaluate(e=>e.getBoundingClientRect().top);
   await h.tap();await pg.waitForTimeout(500);g.push({n,b:await pg.evaluate(p=>terbuka(p),p),y0:Math.round(y0),y:Math.round(await h.evaluate(e=>e.getBoundingClientRect().top)),aria:await pg.evaluate(p=>[...document.querySelectorAll(`#p${p} .cc`)].every(c=>c.querySelector(':scope>h2 .ccb').getAttribute('aria-expanded')===String(!c.classList.contains('min'))),p)})}
  cek('HP: membuka kartu menutup kartu sebelumnya di tab itu',g.every(x=>x.b.join()===x.n&&x.aria),g);
  cek('HP: judul yang diketuk tidak bergeser dari tempatnya',g.every(x=>Math.abs(x.y-x.y0)<=4),g.map(x=>[x.n,x.y0,x.y]));
  // isian yang baru diketik lalu kartu lain diketuk: nilai tetap dipakai
  await pg.evaluate(async()=>{await ke(6);if(kartu(6,'3.2').classList.contains('min'))kartu(6,'3.2').querySelector('h2').click();await jeda(300)});await pg.fill('#iCN','80');await (await pg.evaluateHandle(()=>kartu(6,'3.4').querySelector('h2'))).tap();await pg.waitForTimeout(1500);
  const i=await pg.evaluate(()=>({cn:document.getElementById('iCN').value,q:LAST.CN,b:terbuka(6)}));cek('HP: angka yang baru diketik tetap tersimpan saat kartunya menutup',i.cn==='80'&&Math.abs(i.q-80)<.01&&i.b.join()==='3.4',i);
  await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value='75';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await pg.waitForTimeout(1200);
  const q=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS,terbuka(6)]);cek('Qp Way Apu tetap 518,9 dan 636,7 m³/s; kartu tetap sesudah hitung ulang',Math.abs(q[0]-518.94)<.05&&Math.abs(q[1]-636.74)<.05&&q[2].join()==='3.4',q);
  const s=await pg.evaluate(async()=>{kartu(6,'3.1').querySelector('h2').click();await jeda(400);document.querySelector('#sdb [data-sdpeta]').click();await jeda(900);const m=document.getElementById('lfmap').getBoundingClientRect();return{b:terbuka(6),t:m.top<innerHeight&&m.bottom>0}});
  cek('HP: "Lihat peta DAS" membuka Hujan wilayah, menutup 3.1, dan peta terlihat',s.b.join()==='3.4'&&s.t,s);
  await pg.reload();await pg.siap();const r=await pg.evaluate(async()=>{await ke(6);return terbuka(6)});cek('HP: kartu terakhir yang dibuka diingat',r.join()==='3.4',r);
  const m=await pg.evaluate(async()=>{const k=document.querySelector('[data-flow="open"]');if(!k)return null;k.click();await jeda(500);const n=terbuka(6).length;kartu(6,'3.2').querySelector('h2').click();await jeda(200);const t=terbuka(6).length;document.querySelector('[data-flow="min"]').click();await jeda(400);return{n,t,k:document.querySelectorAll('#p6 .cc').length,d:terbuka(6)}});
  cek('HP: "Buka semua" membuka semua kartu, menutup satu kartu tidak menutup yang lain, "Ringkas bawaan" kembali ke satu kartu',m&&m.n===m.k&&m.t===m.k-1&&m.d.join()==='3.3',m);
  await pg.context().close()})();

 const laptop=(async()=>{const pg=await buka(LAPTOP);const a=await pg.evaluate(async()=>{await ke(4);const o={t2:terbuka(4)};await ke(6);o.a=terbuka(6);for(const n of ['3.1','3.4']){kartu(6,n).querySelector('h2').click();await jeda(300)}o.b=terbuka(6);return o});
  cek('laptop: beberapa kartu tetap bisa terbuka bersamaan',a.t2.length===3&&a.a.join()==='3.3'&&a.b.join()==='3.1,3.3,3.4',a);await pg.context().close()})();
 await Promise.all([hp,laptop].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
