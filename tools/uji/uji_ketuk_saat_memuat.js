// Uji: menu bawah diketuk saat pekerjaan masih dimuat di HP lambat (CPU 4x dan 6x) tidak menimpa isian tersimpan dengan
// nilai bawaan, dan isian dari perangkat lain yang datang saat memuat tetap masuk tanpa menghapus isian lain.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
async function siapkan(br,opsi){const c=await br.newContext(opsi);
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');
  // __pulih: pemulihan pada halaman ini pernah dimulai dan sudah selesai; __ketuk: ketukan yang benar-benar diterima saat memuat
  window.__ketuk=0;let mulai=false;const muat=()=>document.documentElement.classList.contains('restoring');
  new MutationObserver(()=>{if(!document.documentElement)return;if(muat())mulai=true;else if(mulai)window.__pulih=true}).observe(document,{attributes:true,subtree:true,attributeFilter:['class']});
  document.addEventListener('click',e=>{if(e.isTrusted&&muat())window.__ketuk++},true)});
 const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
 const muat=async f=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),f()])};
 const pulih=async()=>{await pg.waitForFunction(()=>window.__pulih,null,{timeout:180000});await sleep(1200)};
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:60000});
 await muat(()=>pg.evaluate(()=>{HidroProyek.create({name:'Uji ketuk',meta:{data:'contoh'}})}));await pulih();
 await pg.evaluate(async()=>{const isi=(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
  isi(document.getElementById('iCN'),'88');isi(document.getElementById('arfm'),'mant');
  isi(document.querySelector('#arfbox input[data-t="100"]'),'0.9')});
 // tunggu CN tabel sub-DAS ikut 88 sebelum disimpan (tabelnya digambar ulang belakangan)
 await pg.waitForFunction(()=>{const e=[...document.querySelectorAll('[data-sb][data-k="CN"]')];return e.length&&e.every(x=>+x.value===88)},null,{timeout:20000});await pg.evaluate(()=>HidroProyek.save());
 const cdp=await c.newCDPSession(pg);
 return{c,pg,err,muat,pulih,laju:r=>cdp.send('Emulation.setCPUThrottlingRate',{rate:r}),
  simpanan:()=>pg.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields),
  layar:()=>pg.evaluate(()=>({cn:$('#iCN').value,arf:ARF.m,a100:ARF.vt[100],qp:LAST.mS}))}}
async function ketuk(br,nama,opsi,menu,r){const s=await siapkan(br,opsi),{pg}=s;const f0=await s.simpanan(),l0=await s.layar();
 await s.laju(r);await s.muat(()=>pg.reload({waitUntil:'commit'}));
 // ketuk begitu tombol menu tampak dan tidak tertutup layar pembuka
 const p=await(await pg.waitForFunction(sel=>{const v=[...document.querySelectorAll(sel)].map(e=>[e,e.getBoundingClientRect()]).filter(([e,b])=>b.width&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)));
  return v.length>1&&{x:v[1][1].x+v[1][1].width/2,y:v[1][1].y+v[1][1].height/2}},menu,{polling:20,timeout:120000})).jsonValue();
 if(opsi.hasTouch)await pg.touchscreen.tap(p.x,p.y);else await pg.mouse.click(p.x,p.y);
 await s.pulih();const n=await pg.evaluate(()=>__ketuk),f1=await s.simpanan(),l1=await s.layar();
 const beda=Object.keys(f0).filter(k=>f0[k]!==f1[k]).map(k=>[k,f0[k],f1[k]]);
 cek(`${nama} CPU ${r}x: ketukan diterima saat memuat`,n>=1,n);
 cek(`${nama} CPU ${r}x: ${Object.keys(f0).length} isian tersimpan tidak berubah`,f0['#iCN']==='88'&&!beda.length,beda.slice(0,8));
 cek(`${nama} CPU ${r}x: CN, ARF manual, dan Qp di layar sama (${l0.qp.toFixed(1)} m³/s)`,JSON.stringify(l0)===JSON.stringify(l1),{l0,l1});
 cek(`${nama} CPU ${r}x: tanpa galat halaman`,!s.err.length,s.err);await s.c.close()}
async function perangkatLain(br){const s=await siapkan(br,{viewport:{width:360,height:800}}),{pg}=s;const f0=await s.simpanan();
 await s.muat(()=>pg.reload({waitUntil:'commit'}));
 await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&document.documentElement.classList.contains('restoring'),null,{polling:20,timeout:60000});
 // simpan diminta segera sesudah isian perangkat lain diterapkan, seperti alur sinkron cloud
 const saat=await pg.evaluate(async()=>{const m=document.documentElement.classList.contains('restoring');window.__t=HidroProyek.terapkan({'#iCN':'82'}).then(()=>HidroProyek.save());return m});
 await s.pulih();await pg.evaluate(()=>__t);const f1=await s.simpanan(),l=await s.layar();
 cek('isian perangkat lain datang saat memuat: CN baru dipakai, ARF manual tetap',saat&&l.cn==='82'&&l.arf==='mant'&&l.a100===0.9,{saat,l});
 cek('simpanan sesudahnya memuat keduanya',f1['#iCN']==='82'&&f1['#arfm']===f0['#arfm'],{cn:f1['#iCN'],arf:f1['#arfm']});
 cek('tanpa galat halaman',!s.err.length,s.err);await s.c.close()}
(async()=>{const br=await chromium.launch(),hp={viewport:{width:360,height:800},hasTouch:true,isMobile:true};
 // berpasangan, bukan sekaligus, agar perlambatan CPU tetap sesuai
 await Promise.all([ketuk(br,'HP 360 px',hp,'#bnav button',4),ketuk(br,'HP 360 px',hp,'#bnav button',6)]);
 await Promise.all([ketuk(br,'Laptop',{viewport:{width:1280,height:800}},'#nv button',6),perangkatLain(br)]);
 console.log(`\nKetuk saat memuat: ${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
