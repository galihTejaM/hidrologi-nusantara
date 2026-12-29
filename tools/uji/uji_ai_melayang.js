// Uji tombol Asisten AI bundar melayang (ai-melayang.js): tampil, ukuran sentuh, ketuk vs geser, posisi tersimpan,
// ikut jari di gaya Original dan Timbul,
// tidak menutupi menu bawah/tombol Lanjut/tombol +, sembunyi saat mengetik/terkunci/dimatikan, putar layar, 4 bahasa.
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_ai_melayang.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,400))};
const OUT=process.env.OUT||(require('./folder').TMP+'/aif');require('fs').mkdirSync(OUT,{recursive:true});
async function siap(br,o={}){const c=await br.newContext(Object.assign({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:o.dsf||1,colorScheme:o.tema||'light'},o.ctx||{}));
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.route('**/js/asisten-config.js',r=>r.fulfill({contentType:'application/javascript',body:`window.HIDRO_ASISTEN={server:'${o.server||''}',uji:true};`}));
 await c.route(/tile\.openstreetmap|arcgisonline|opentopomap/,r=>r.abort());
 await c.addInitScript(([l,k])=>{if(!sessionStorage.getItem('uji-awal')){sessionStorage.setItem('uji-awal','1');localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(k)localStorage.setItem('hidro-kontras','1')}},[o.lg||'id',!!o.kontras]);
 const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);return {c,pg,err}}
const buka=async pg=>{if(!await pg.evaluate(()=>document.documentElement.classList.contains('home')))return;await pg.click('#home >> text=/Way Apu/');await sleep(4500)};
const keTab=async(pg,i)=>{await pg.evaluate(i=>document.querySelector(`#nv button[data-i="${i}"]`).click(),i);await sleep(2000)};
// keadaan tombol + tumpang tindih dengan elemen lain
const info=pg=>pg.evaluate(()=>{const e=document.getElementById('aifab');if(!e)return null;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);
 const vis=x=>{if(!x)return null;const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return null;const q=x.getBoundingClientRect();return q.width&&q.height?q:null};
 const tindih=s=>{const q=vis(document.querySelector(s));return !!q&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top};
 return {tampil:!e.hidden&&cs.display!=='none',x:r.left,y:r.top,w:r.width,h:r.height,W:innerWidth,H:innerHeight,dalam:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,
  bnav:tindih('#bnav'),next:tindih('#fakhir .fnx'),fab:tindih('#home .fab'),bar:tindih('#pjbar.tb'),nv:tindih('#nv'),label:e.getAttribute('aria-label'),bg:cs.backgroundImage+cs.backgroundColor}});
async function geser(pg,dx,dy){const r=await pg.$eval('#aifab',e=>{const q=e.getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2}});
 await pg.mouse.move(r.x,r.y);await pg.mouse.down();for(let i=1;i<=8;i++){await pg.mouse.move(r.x+dx*i/8,r.y+dy*i/8);await sleep(16)}await pg.mouse.up();await sleep(500)}
(async()=>{const br=await chromium.launch();
 {console.log('HP 360 px');const {c,pg,err}=await siap(br,{dsf:2});
  let i=await info(pg);cek('beranda: tombol AI tampil',i&&i.tampil,i);
  cek('ukuran sentuh ≥ 48 px',i&&i.w>=48&&i.h>=48,i);cek('beranda: di dalam layar, tidak menutupi tombol + dan kop',i&&i.dalam&&!i.fab&&!i.bar,i);
  await pg.screenshot({path:OUT+'/hp-beranda.png'});
  await buka(pg);i=await info(pg);cek('Pekerjaan: tampil, tidak menutupi menu bawah dan kop',i&&i.tampil&&i.dalam&&!i.bnav&&!i.bar,i);
  await pg.screenshot({path:OUT+'/hp-langkah1.png'});
  await pg.tap('#aifab');await sleep(700);cek('ketuk membuka Asisten AI',!!await pg.$('#sheet.on .ais'));
  await pg.evaluate(()=>HidroUI.closeSheet());await sleep(400);
  await geser(pg,-250,-200);i=await info(pg);
  cek('geser: menempel ke tepi kiri',i&&i.x<=12,i);cek('geser tidak membuka Asisten',!await pg.$('#sheet.on .ais'));
  const ps=await pg.evaluate(()=>localStorage.getItem('hidro-aifab-pos'));cek('posisi tersimpan',/"s":"l"/.test(ps||''),ps);
  const y1=i.y;await pg.reload();await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);
  i=await info(pg);cek('setelah dibuka ulang posisi tetap di kiri',i&&i.x<=12,i);
  await buka(pg);i=await info(pg);cek('posisi tinggi kira-kira sama (±40 px)',i&&Math.abs(i.y-y1)<40,{y1,y:i&&i.y});
  // geser ke bawah kanan lalu gulir ke akhir halaman: tombol Lanjut terlihat utuh, tombol AI naik
  await geser(pg,300,600);for(let k=0;k<2;k++){await pg.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await sleep(900)}
  i=await info(pg);const nb=await pg.evaluate(()=>{const r=document.querySelector('#fakhir .fnx').getBoundingClientRect(),m=document.getElementById('bnav').getBoundingClientRect();return r.height>=44&&r.top>0&&r.bottom<=m.top});
  cek('tombol Lanjut tampil di akhir halaman',nb);cek('tidak menutupi tombol Lanjut maupun menu bawah',i&&!i.next&&!i.bnav&&i.dalam,i);
  await pg.screenshot({path:OUT+'/hp-lanjut.png'});
  // isian: sembunyi saat mengetik
  await pg.evaluate(()=>scrollTo(0,0));await keTab(pg,2);
  const ada=await pg.evaluate(()=>{for(const b of document.querySelectorAll('#p2 .ccb[aria-expanded=false]')){if([...document.querySelectorAll('#p2 :is(input[type=number],input.angka)')].some(e=>e.offsetParent&&!e.disabled))break;b.click()}const x=[...document.querySelectorAll('#p2 :is(input[type=number],input.angka),#p2 input:not([type])')].find(e=>{if(!e.offsetParent||e.disabled)return false;e.focus();return document.activeElement===e});return !!x});await sleep(300);
  i=await info(pg);cek('sembunyi saat mengisi isian',ada&&i&&!i.tampil,{ada,i});
  await pg.evaluate(()=>document.activeElement.blur());await sleep(400);i=await info(pg);cek('muncul lagi setelah selesai mengisi',i&&i.tampil,i);
  // ringkasan langkah (pemandu.js) dan hilangnya kartu Pemandu lama diuji di tools/uji/uji_pemandu.js
  // putar layar
  await pg.setViewportSize({width:800,height:360});await sleep(700);i=await info(pg);cek('layar diputar: tetap di dalam layar, tidak menutupi menu bawah',i&&i.tampil&&i.dalam&&!i.bnav,i);
  await pg.setViewportSize({width:360,height:800});await sleep(700);i=await info(pg);cek('kembali tegak: tetap di dalam layar',i&&i.dalam,i);
  // terkunci
  await pg.evaluate(()=>document.documentElement.classList.add('locked'));await sleep(300);i=await info(pg);cek('layar kunci/masuk: tombol tersembunyi',i&&!i.tampil,i);
  await pg.evaluate(()=>document.documentElement.classList.remove('locked'));await sleep(300);
  // Setelan: matikan / nyalakan
  await pg.evaluate(()=>document.querySelector('[data-ui="menu"]').click());await sleep(600);
  let sw=await pg.$('#sheet [data-ui="aifab"]');cek('Setelan punya sakelar Tombol Asisten melayang',!!sw);
  if(sw){await sw.click();await sleep(300);i=await info(pg);cek('sakelar mati: tombol hilang',i&&!i.tampil&&(await pg.evaluate(()=>localStorage.getItem('hidro-aifab')))==='0',i);
   cek('sheet Setelan tetap terbuka saat sakelar diketuk',!!await pg.$('#sheet.on [data-ui="aifab"]'));
   await sw.click();await sleep(300);await pg.evaluate(()=>HidroUI.closeSheet());await sleep(400);i=await info(pg);cek('sakelar nyala: tombol kembali (posisi awal kanan)',i&&i.tampil&&i.x>=290,i)}
  cek('tanpa galat JS',!err.length,err);await c.close()}
 // peta banjir kartu 10.4 dan 10.5: sepanjang guliran tombol layar penuh dan tombol perbesar tidak boleh tertutup, di posisi bawaan maupun posisi lain
 for(const[ww,hh]of[[360,800],[1366,900]]){console.log(`Peta banjir ${ww} px`);const{c,pg,err}=await siap(br,ww>500?{ctx:{viewport:{width:ww,height:hh},isMobile:false,hasTouch:false}}:{});await buka(pg);await keTab(pg,7);
  for(const k of['gn','hl'])for(const y of[.95,.6]){await pg.evaluate(async([k,y])=>{localStorage.setItem('hidro-aifab-pos',JSON.stringify({s:'r',y}));const h=document.querySelector(`#${k}box.min>h2`);if(h)h.click();await new Promise(r=>setTimeout(r,1200));const e=document.getElementById(k+'pt');e.style.display='block';/* kartu menyembunyikan peta yang belum dihitung */if(!e.firstChild){(k==='gn'?HidroGenanganPeta:HidroHuluPeta).buat(e);HidroLayarPenuh.pasang({box:document.getElementById(k+'box'),el:e,pas(){},judul:()=>'',grafik:()=>[],ganti(){}})}},[k,y]);await sleep(300);
   if(y===.6)await geser(pg,0,-150);let tutup=[],lihat=0,luar=0;const a=await pg.evaluate(k=>document.querySelector(`#${k}pt .gnpeta`).getBoundingClientRect().top+scrollY,k);
   for(let g=a-hh+80;g<a+500;g+=45){await pg.evaluate(g=>scrollTo({top:g,behavior:'instant'}),g);await sleep(330);const r=await pg.evaluate(k=>{const q=document.getElementById('aifab').getBoundingClientRect(),n=[...document.querySelectorAll(`#${k}pt .lpb,#${k}pt .gnzum button`)].filter(e=>e.offsetParent).map(e=>[e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,b])=>b.bottom>0&&b.top<innerHeight);return{n:n.length,t:n.filter(([,b])=>q.left<b.right&&q.right>b.left&&q.top<b.bottom&&q.bottom>b.top).map(v=>v[0]),d:q.top>=0&&q.bottom<=innerHeight&&!document.getElementById('aifab').hidden}},k);if(r.n)lihat++;if(!r.d)luar++;if(r.t.length)tutup.push([Math.round(g-a),...r.t])}
   cek(`${k==='gn'?'10.4':'10.5'}, posisi ${y===.6?'digeser':'bawaan'}: ${lihat} letak gulir, tombol peta tidak pernah tertutup dan tombol AI tetap di layar`,lihat>8&&!tutup.length&&!luar,[lihat,luar,tutup]);
   if(y===.95&&ww<500){await pg.evaluate(k=>{const b=document.querySelector(`#${k}pt .lpb`).getBoundingClientRect();scrollBy({top:b.bottom-innerHeight+130,behavior:'instant'})},k);await sleep(400);await pg.screenshot({path:`${OUT}/hp-peta-${k}.png`})}}
  cek('tanpa galat JS',!err.length,err);await c.close()}
 {console.log('Ketuk di langkah 5 membawa ringkasan pemandu (server tiruan)');const {c,pg,err}=await siap(br,{server:'https://tiruan.example'});
  await c.route('https://tiruan.example/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({model:'Uji',jawaban:'ok'})}));
  await buka(pg);await keTab(pg,2);await pg.tap('#aifab');await sleep(700);
  const s=await pg.evaluate(()=>(document.querySelector('#sheet .ais-ht small')||{}).textContent||'');cek('judul chat: Pemandu langkah 5',/Pemandu langkah 5/.test(s),s);
  await pg.evaluate(()=>HidroUI.closeSheet());await pg.click('[data-ui="home"]').catch(()=>{});await sleep(1500);
  await pg.tap('#aifab');await sleep(700);const s2=await pg.evaluate(()=>(document.querySelector('#sheet .ais-ht small')||{}).textContent||'');
  cek('dari beranda: chat biasa (tanpa pemandu)',!!s2&&!/Pemandu/.test(s2),s2);cek('tanpa galat JS',!err.length,err);await c.close()}
 for(const [lg,re] of [['en',/Tap to ask/],['zh',/点按提问/],['ja',/タップで質問/]]){const {c,pg,err}=await siap(br,{lg});const i=await info(pg);cek(`bahasa ${lg}: label tombol diterjemahkan`,i&&re.test(i.label),i&&i.label);cek(`bahasa ${lg}: tanpa galat`,!err.length,err);await c.close()}
 {console.log('Tema gelap + kontras tinggi');const {c,pg,err}=await siap(br,{tema:'dark',dsf:2});await buka(pg);await pg.screenshot({path:OUT+'/hp-gelap.png'});const i=await info(pg);cek('tema gelap: tampil',i&&i.tampil,i);await c.close();
  const k=await siap(br,{kontras:true,dsf:2});await buka(k.pg);const j=await info(k.pg);cek('kontras tinggi: latar biru tua polos',j&&/rgb\(30, 58, 138\)/.test(j.bg)&&/none/.test(j.bg),j&&j.bg);await k.pg.screenshot({path:OUT+'/hp-kontras.png'});await k.c.close()}
 {console.log('Laptop 1440 px');const {c,pg,err}=await siap(br,{dsf:2,ctx:{viewport:{width:1440,height:900},isMobile:false,hasTouch:false}});
  await buka(pg);let i=await info(pg);cek('tampil di layar lebar, 60 px, di dalam layar',i&&i.tampil&&i.w>=56&&i.dalam,i);
  await pg.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await sleep(900);i=await info(pg);cek('tidak menutupi tombol Lanjut',i&&!i.next,i);
  await pg.evaluate(()=>scrollTo(0,0));await sleep(300);await pg.screenshot({path:OUT+'/laptop.png'});
  await geser(pg,-1300,-300);i=await info(pg);cek('geser ke kiri: berhenti di sebelah menu kiri, tidak menutupinya',i&&!i.nv&&i.x<400,i);
  await pg.click('#aifab');await sleep(700);cek('klik mouse membuka Asisten',!!await pg.$('#sheet.on .ais'));
  await pg.evaluate(()=>HidroUI.closeSheet());await sleep(300);await pg.focus('#aifab');await pg.keyboard.press('ArrowRight');await sleep(400);i=await info(pg);cek('tombol panah memindah ke kanan',i&&i.x>1300,i);
  cek('tanpa galat JS',!err.length,err);await c.close()}
 // tombol harus menempel di jari/kursor sejak ditekan sampai dilepas; di Timbul gaya :active pernah menimpa letaknya (melompat ke pojok kiri atas)
 for(const hp of [true,false])for(const gaya of ['original','timbul']){const n=`${hp?'HP':'Laptop'} ${gaya}`;console.log('Ikut jari: '+n);const {c,pg,err}=await siap(br,hp?{}:{ctx:{viewport:{width:1366,height:768},isMobile:false,hasTouch:false}});
  await pg.evaluate(g=>localStorage.setItem('hidro-gaya',g),gaya);await pg.reload();await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1200);
  cek('gaya terpasang',await pg.evaluate(()=>document.documentElement.classList.contains('timbul'))===(gaya==='timbul'));
  const s=await c.newCDPSession(pg),pusat=()=>pg.$eval('#aifab',e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
  const kirim=(k,x,y)=>hp?s.send('Input.dispatchTouchEvent',{type:['touchStart','touchMove','touchEnd'][k],touchPoints:k===2?[]:[{x,y}]}):s.send('Input.dispatchMouseEvent',{type:['mousePressed','mouseMoved','mouseReleased'][k],x,y,button:'left',buttons:k===2?0:1,clickCount:1});
  const [x,y]=await pusat();if(!hp)await pg.mouse.move(x,y);await kirim(0,x,y);await sleep(80);const t=await pusat();cek('ditekan: tidak berpindah',Math.hypot(t[0]-x,t[1]-y)<=2,{x,y,t});
  let jauh=0;for(let i=1;i<=10;i++){await kirim(1,x-10*i,y-25*i);await sleep(16);const q=await pusat();jauh=Math.max(jauh,Math.hypot(q[0]-x+10*i,q[1]-y+25*i))}cek('digeser: tetap di bawah jari (≤ 2 px)',jauh<=2,jauh);
  await kirim(2,x-100,y-250);await sleep(500);const z=await pusat();cek('dilepas: tinggi tetap, menempel ke tepi kanan',Math.abs(z[1]-y+250)<=2&&Math.abs(z[0]-x)<=2,{x,y,z});
  await kirim(0,...z);await sleep(60);await kirim(2,...z);await sleep(700);cek('ketuk membuka Asisten',!!await pg.$('#sheet.on .ais'));cek('tanpa galat JS',!err.length,err);await c.close()}
 await br.close();console.log(`\n${ok} lolos, ${gagal} gagal`);process.exit(gagal?1:0)})();
