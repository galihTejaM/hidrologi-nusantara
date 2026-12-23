// Uji U5–U8 (penilaian kemudahan pakai di HP, Des 2026):
// U5 isian lanjutan HSS di 5.1 tersimpan di "Pengaturan lanjutan" (tertutup, menyebut jumlah yang diubah, hitungan tetap jalan);
// U6 singkatan bergaris titik-titik dan bisa diketuk untuk melihat artinya; U7 tombol Lanjut hanya muncul dekat akhir halaman;
// U8 catatan pengembang "Pilihan hujan rencana dipindah..." tidak tampil, nomor bagian 5.2 berurutan.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_u5_u8.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:360,height:800}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const tab=p=>pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p).then(()=>sleep(1500));

 console.log('1. U5 dan U8: 5.2 Parameter hidrograf');await tab(2);await pg.evaluate(()=>{const h=document.querySelector('#parbox.min>h2');if(h)h.click()});await sleep(500);
 const a=await pg.evaluate(()=>{const p=document.getElementById('p2'),card=document.getElementById('iTc').closest('.card');
  const vis=e=>e.checkVisibility?e.checkVisibility({contentVisibilityAuto:true}):!!e.offsetParent;const isi=[...card.querySelectorAll('input,select')].filter(e=>vis(e)&&e.type!=='hidden').map(e=>e.id);
  const dv=[...p.querySelectorAll('details.dadv')];return{isi,dadv:dv.length,tertutup:dv.every(d=>!d.open),ringkas:dv.map(d=>d.querySelector('summary').textContent),
   dev:/dipindah supaya dekat/.test(p.textContent),no:[...p.querySelectorAll('section.dsec')].filter(vis).map(s=>s.querySelector('.dn').textContent).join(',')}});
 cek('isian yang langsung tampil di 5.2 tinggal ≤ 10',a.isi.length<=10,a.isi);
 cek('5 kelompok "Pengaturan lanjutan" (SCS, Snyder, ITB, Nakayasu, aliran dasar), semua tertutup',a.dadv===5&&a.tertutup&&a.ringkas.every(t=>t==='Pengaturan lanjutan'),a);
 cek('catatan pengembang "dipindah supaya dekat dengan hasilnya" tidak tampil',!a.dev);
 cek('nomor bagian 5.2 berurutan',/^1,2,3,4,5,6$/.test(a.no)||/^2,3,4,5,6$/.test(a.no)||/^1,2,3,4,5$/.test(a.no),a.no);
 cek('tc manual tersembunyi selama rumus tc bukan "Isi manual"',await pg.evaluate(()=>!document.getElementById('iTcm').offsetParent));
 await pg.selectOption('#iTc','man');await sleep(500);cek('tc manual tampil bila rumus tc = Isi manual',await pg.evaluate(()=>!!document.getElementById('iTcm').offsetParent));await pg.selectOption('#iTc','kir');await sleep(500);
 const q0=await pg.evaluate(()=>LAST.mS);await pg.evaluate(()=>{const d=document.getElementById('iSH').closest('details');d.open=true});await pg.click('#iSH');await sleep(1200);
 const b=await pg.evaluate(()=>({q:LAST.mS,s:document.getElementById('iSH').closest('details').querySelector('summary').textContent}));
 cek('mengubah isian lanjutan (Setara HEC-HMS) menghitung ulang Qp SCS dan judul menyebut "1 diubah"',b.q!==q0&&/1 diubah/.test(b.s),{q0,b});
 await pg.click('#iSH');await sleep(1000);

 console.log('2. U6 singkatan');await tab(4);await sleep(800);
 const h=await pg.evaluate(()=>{const H=CSS.highlights.get('hsingkat');if(!H)return{n:0};const rs=[...H];const r=rs.find(r=>r.toString()==='PBIAS'&&r.getBoundingClientRect().width>0)||rs.find(r=>r.getBoundingClientRect().width>0);
  r.startContainer.parentElement.scrollIntoView({block:'center'});return{n:rs.length,k:r.toString()}});
 cek('singkatan di tab 2 bergaris titik-titik (CSS highlight)',h.n>=3,h);await sleep(400);
 const pos=await pg.evaluate(k=>{const r=[...CSS.highlights.get('hsingkat')].find(r=>r.toString()===k&&r.getBoundingClientRect().width>0);const q=r.getBoundingClientRect();return{x:q.left+q.width/2,y:q.top+q.height/2}},h.k);
 await pg.mouse.click(pos.x,pos.y);await sleep(300);
 const g=await pg.evaluate(()=>{const e=document.querySelector('.gsing');return e?{k:e.querySelector('b').textContent,t:e.querySelector('span').textContent,r:e.getBoundingClientRect().right}:null});
 cek(`ketuk "${h.k}" → gelembung arti muncul di dalam layar`,g&&g.k===h.k&&g.t.length>10&&g.r<=360,g);
 await pg.mouse.click(10,400);await sleep(200);cek('ketuk di tempat lain menutup gelembung',await pg.evaluate(()=>!document.querySelector('.gsing')));
 const teks=await pg.evaluate(()=>!document.querySelector('main [data-sing]')&&!document.querySelector('main abbr.gs'));cek('teks halaman tidak diubah (penerjemah tetap bekerja)',teks);

 console.log('3. U7 tombol Lanjut');await tab(1);
 const lj=await pg.evaluate(()=>{const e=document.querySelector('#fakhir .fnx');return{p:getComputedStyle(e).position,bawah:e.getBoundingClientRect().top>document.getElementById('p1').getBoundingClientRect().bottom-1,layang:!!document.getElementById('nextbar')}});
 cek('tombol Lanjut diam di akhir tab, tidak melayang menutupi teks',lj.p==='static'&&lj.bawah&&!lj.layang,lj);

 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
