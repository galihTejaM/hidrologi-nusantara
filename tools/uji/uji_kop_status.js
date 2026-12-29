// Uji kop terhadap lajur jam HP (safe-area atas APK Android): saat digulir, tombol kembali, judul, dan menu tetap di bawah jam,
// lajur jam tetap biru polos, beranda dan tablet ikut, website (tanpa lajur jam) tidak berubah, Qp Way Apu tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_kop_status.js
const {chromium}=require('playwright');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true},JAM=40;
const LAYAR=[{n:'HP cerah',o:HP,jam:JAM,tema:'cerah'},{n:'HP gelap',o:HP,jam:JAM,tema:'gelap'},{n:'tablet tegak',o:{viewport:{width:900,height:1200},isMobile:true,hasTouch:true},jam:24,tema:'cerah'},
 {n:'tablet mendatar',o:{viewport:{width:1280,height:800},isMobile:true,hasTouch:true},jam:24,tema:'cerah'},{n:'laptop',o:{viewport:{width:1366,height:800}},jam:0,tema:'cerah'},{n:'HP tanpa lajur jam',o:HP,jam:0,tema:'cerah'}];
(async()=>{const br=await chromium.launch(),err=[];
 const uji=async({n,o,jam,tema})=>{const c=await br.newContext({...o,colorScheme:'light'});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(t=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-tema',t);
   localStorage.setItem('hidro-aifab-pos','{"s":"r","y":0}')},tema);// tombol AI ditaruh paling atas
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(n+': '+e.message));
  if(jam)await (await c.newCDPSession(pg)).send('Emulation.setSafeAreaInsetsOverride',{insets:{top:jam,topMax:jam,bottom:24,bottomMax:24}});
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot')&&document.querySelector('#home [data-ho="__contoh"]'),null,{timeout:60000});await pg.waitForTimeout(800);
  const gulir=async y=>{await pg.evaluate(y=>scrollTo(0,y),y);await pg.waitForTimeout(350)};
  // separuh kiri saja: bayangan tombol AI di tepi kanan boleh menyentuh lajur
  const lajur=async()=>jam?(await pg.screenshot({clip:{x:0,y:0,width:o.viewport.width/2,height:jam}})).toString('base64'):'';
  const ukur=()=>pg.evaluate(()=>{const k=q=>{const e=document.querySelector(q);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return{a:r.top,b:r.bottom}};
   return{y:Math.round(scrollY),env:parseFloat(getComputedStyle(document.documentElement).paddingTop),kop:k('#pjbar.tb'),isi:[...document.querySelectorAll('#pjbar.tb button,#pjbar.tb .tbt')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().top),
    hh:k('#home .hhead'),nv:k('#nv'),ai:k('#aifab'),warna:getComputedStyle(document.body,'::before').backgroundColor}});
  // beranda
  const b0=await ukur(),l0=await lajur();cek(`${n}: lajur jam terbaca ${jam} px dan kop beranda mulai tepat di bawahnya`,b0.env===jam&&b0.hh&&Math.abs(b0.hh.a-jam)<1,b0);
  // isi kop paling atas (tombol di HP; judul dua baris di layar lebar) dekat di bawah jam (dulu lajur jam terhitung dua kali sehingga kop turun), di kedua tampilan
  for(const g of ['original','timbul']){const t=await pg.evaluate(g=>{const h=document.documentElement,l=h.classList.contains('timbul');h.classList.toggle('timbul',g==='timbul');const y=Math.min(...[...document.querySelectorAll('#home .hhead>*')].filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect().top));h.classList.toggle('timbul',l);return y},g);cek(`${n} ${g}: isi kop beranda 6–16 px di bawah jam`,t-jam>=6&&t-jam<=16,t-jam)}
  await pg.evaluate(()=>{const d=document.createElement('div');d.style.height='1500px';document.getElementById('home').appendChild(d)});await gulir(500);const b1=await ukur();
  cek(`${n}: beranda digulir, isi tidak lewat di belakang jam`,b1.y>=400&&await lajur()===l0,b1);
  if(o.viewport.width>760)cek(`${n}: kop beranda menempel di bawah lajur jam`,Math.abs(b1.hh.a-jam)<1,b1);
  // pekerjaan contoh Way Apu
  await gulir(0);await pg.evaluate(()=>document.querySelector('[data-ho="__contoh"]').click());
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.documentElement.classList.contains('home'),null,{timeout:60000});await pg.waitForTimeout(1200);
  const g=[];for(const p of [0,2]){await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await pg.waitForTimeout(600);for(const y of [0,300,99999]){await gulir(y);g.push({p,...await ukur(),l:await lajur()===l0})}}
  cek(`${n}: kop tetap tepat di bawah lajur jam, digulir atau tidak`,g.some(x=>x.y>=300)&&g.every(x=>Math.abs(x.kop.a-jam)<1),g);
  cek(`${n}: tombol kembali, judul, dan menu tidak tertimpa jam`,g.every(x=>x.isi.length>=3&&x.isi.every(t=>t>=jam)),g);
  if(jam)cek(`${n}: lajur jam tetap biru polos`,g.every(x=>x.l)&&g[0].warna===(tema==='gelap'?'rgb(26, 58, 156)':'rgb(31, 86, 224)'),g);
  cek(`${n}: tombol AI di posisi teratas tidak menutupi kop`,g.every(x=>!x.ai||x.ai.a>=x.kop.b),g);
  if(o.viewport.width>=1100)cek(`${n}: menu kiri menempel di bawah kop`,g.every(x=>x.nv.a>=x.kop.b-1),g);
  const q=await pg.evaluate(()=>[LAST.mS,LAST.lump.mS]);cek(`${n}: Qp Way Apu tetap 518,9 dan 636,7 m³/s`,Math.abs(q[0]-518.94)<.05&&Math.abs(q[1]-636.74)<.05,q);
  await c.close()};
 for(let i=0;i<LAYAR.length;i+=3)await Promise.all(LAYAR.slice(i,i+3).map(x=>uji(x).catch(e=>cek(x.n+': uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
