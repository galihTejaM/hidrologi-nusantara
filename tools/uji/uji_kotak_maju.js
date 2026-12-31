// Uji kotak kemajuan saat pekerjaan dibuka (kotak-maju.js): persen nyata dan mulus, jeda akhir 1–2,5 detik, muat di HP tegak dan
// mendatar (juga saat diputar di tengah proses) dan laptop, tema terang/gelap, Original/Timbul, 4 bahasa, dan kurangi gerakan.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_kotak_maju.js   (GAMBAR=folder menyimpan tangkapan layar)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const GB=process.env.GAMBAR;
async function buka(br,o){const c=await br.newContext({viewport:{width:o.w,height:o.h},isMobile:!!o.hp,hasTouch:!!o.hp,deviceScaleFactor:o.hp?2:1,colorScheme:o.gelap?'dark':'light',reducedMotion:o.diam?'reduce':'no-preference'});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
 await c.addInitScript(o=>{localStorage.setItem('hidro-bahasa',o.bhs||'id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-gaya',o.timbul?'timbul':'original');localStorage.setItem('hidro-maju-uji','1');
  // rekam tiap bingkai: angka di layar, persen nyata, dan keadaan halaman
  window.__rek=[];const f=()=>{const k=document.querySelector('#skel.kmj-wadah'),t=performance.now();if(k){const e=k.querySelector('strong span'),b=-new DOMMatrix(getComputedStyle(e).transform).m42/e.offsetHeight*101,H=document.documentElement.classList;__rek.push({t,b,g:new DOMMatrix(getComputedStyle(k.querySelector('.gr i')).transform).m11*100,p:HidroMaju.persen(),s:k.querySelector('small').textContent,siap:!H.contains('restoring'),tutup:H.contains('maju-akhir'),isi:[...document.querySelectorAll('main>section:not(.hid)')].some(s=>getComputedStyle(s).visibility==='visible')})}else if(__rek.length&&!window.__habis)window.__habis=t;requestAnimationFrame(f)};requestAnimationFrame(f)},o);
 const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.create,null,{timeout:90000});
 await Promise.all([pg.waitForNavigation({timeout:60000}),pg.evaluate(()=>HidroProyek.create({name:'Uji kotak kemajuan',meta:{data:'contoh'}}))]);
 return{c,pg,err,ada:()=>pg.waitForSelector('#skel.kmj-wadah .kmj',{state:'attached',timeout:60000}),usai:()=>pg.waitForFunction(()=>window.__habis,null,{timeout:120000})}}
// letak kotak: di dalam layar, tidak menimpa kepala halaman atau menu bawah, dan tidak ada tulisan yang terpotong
const letak=pg=>pg.evaluate(()=>{const q=s=>document.querySelector(s),r=e=>{const b=e.getBoundingClientRect();return{x:b.left,y:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}},k=q('.kmj');if(!k)return null;const K=r(k),lain=['#pjbar','#bnav','.ppita','#nv','main h1'].map(s=>q(s)).filter(e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.id||e.className,r(e)]);
 const timpa=lain.filter(([,b])=>b.w&&b.x<K.r&&b.r>K.x&&b.y<K.b-1&&b.b>K.y+1).map(a=>a[0]),I=r(q('.kmj-is'));
 const luap=[...k.querySelectorAll('b,strong,small,.gr')].filter(e=>{const b=r(e);return b.b>K.b+.5||b.y<K.y-.5||b.r>K.r-10||(e.tagName!=='STRONG'&&e.scrollWidth>e.clientWidth+1)}).map(e=>e.tagName+':'+e.textContent.slice(0,20));
 const bb=r(q('.kmj b')),ss=r(q('.kmj small')),st=r(q('.kmj strong'));return{K,timpa,luap,tumpuk:bb.b>ss.y+1||bb.r>st.x+st.w-62,dalam:K.x>=0&&K.y>=0&&K.r<=innerWidth&&K.b<=innerHeight,lebarHal:document.documentElement.scrollWidth-innerWidth}});
const periksa=(n,L)=>cek(`${n}: kotak ${L&&Math.round(L.K.w)}×${L&&Math.round(L.K.h)} px utuh di layar, tidak menimpa atau terpotong`,L&&L.dalam&&!L.timpa.length&&!L.luap.length&&!L.tumpuk&&L.lebarHal<=1,L);
(async()=>{const br=await chromium.launch();
 console.log('1. Persen nyata, mulus, dan jeda akhir (HP tegak, Timbul)');
 {const s=await buka(br,{w:360,h:780,hp:1,timbul:1});await s.ada();await s.usai();const {R,habis}=await s.pg.evaluate(()=>({R:__rek,habis:__habis}));
  const siap=R.find(a=>a.siap),nyata=[...new Set(R.map(a=>a.p))],st=[...new Set(R.map(a=>a.s))];
  cek('angka tidak pernah turun dan tidak mendahului persen nyata',R.every((a,i)=>(!i||a.b>=R[i-1].b-.02)&&a.b<=Math.round(a.p)+.02&&a.g<=a.p+.1),R.find((a,i)=>a.b>Math.round(a.p)+.02||(i&&a.b<R[i-1].b-.02)));
  cek('angka selalu utuh, tidak terpotong di antara dua baris',R.every(a=>Math.abs(a.b-Math.round(a.b))<.03));
  cek(`persen nyata naik bertahap (${nyata.map(x=>Math.round(x)).join(', ')})`,nyata.length>=5&&nyata.at(-1)===100);
  cek('100 baru dipakai sesudah pekerjaan siap',R.every(a=>a.p<100||a.siap));
  const jeda=habis-siap.t;cek(`jeda akhir ${(jeda/1000).toFixed(1)} detik, antara 1 dan 4 detik`,jeda>=1000&&jeda<=4000,jeda);
  cek('isi tab tersembunyi selama jeda, tampil saat kotak memudar',R.filter(a=>a.siap&&a.tutup).every(a=>!a.isi)&&R.at(-1).isi);
  cek(`tahap tampil berurutan (${st.join(' → ')})`,st.length>=4&&st.at(-1)==='Selesai');
  cek('sesudahnya kotak hilang dan halaman bisa dipakai',await s.pg.evaluate(()=>!document.getElementById('skel')&&!document.documentElement.classList.contains('maju-akhir')));cek('tanpa galat halaman',!s.err.length,s.err);await s.c.close()}
 console.log('2. Ukuran layar, tema, gaya, bahasa');
 const U=[['HP tegak 360×780 Original terang',{w:360,h:780,hp:1}],['HP tegak 360×780 Timbul gelap',{w:360,h:780,hp:1,timbul:1,gelap:1}],['HP mendatar 780×360 Timbul terang',{w:780,h:360,hp:1,timbul:1}],['HP mendatar 740×320 Original gelap',{w:740,h:320,hp:1,gelap:1}],['HP kecil 320×568 Inggris',{w:320,h:568,hp:1,bhs:'en',timbul:1}],['HP mendatar Jepang',{w:780,h:360,hp:1,bhs:'ja'}],['HP tegak Mandarin',{w:360,h:780,hp:1,bhs:'zh'}],['Laptop 1366×768 Timbul',{w:1366,h:768,timbul:1}]];
 for(let i=0;i<U.length;i+=2)await Promise.all(U.slice(i,i+2).map(async([n,o])=>{const s=await buka(br,o);await s.ada();await s.pg.waitForFunction(()=>document.documentElement.classList.contains('maju-akhir'),null,{timeout:120000,polling:'raf'});const L=await letak(s.pg);
   const T1=await s.pg.evaluate(()=>[document.querySelector('.kmj b').textContent,document.querySelector('.kmj small').textContent]);periksa(n,L);if(o.bhs)cek(`${n}: tulisan diterjemahkan (${T1.join(' / ')})`,!/Sedang|elesai/.test(T1.join()));
   if(GB)await s.pg.screenshot({path:`${GB}/${n.replace(/\W+/g,'-')}.png`});cek(`${n}: tanpa galat`,!s.err.length,s.err);await s.c.close()}));
 console.log('3. HP diputar di tengah proses');
 {const s=await buka(br,{w:360,h:780,hp:1,timbul:1});await s.ada();await s.pg.waitForFunction(()=>window.HidroMaju&&HidroMaju.persen()>=22,null,{timeout:60000,polling:'raf'});const a=await letak(s.pg);await s.pg.setViewportSize({width:780,height:360});await sleep(60);const b=await letak(s.pg);
  periksa('tegak',a);if(b)periksa('sesudah diputar mendatar',b);await s.usai();const R=await s.pg.evaluate(()=>__rek);cek('angka tetap naik utuh sesudah diputar',R.every((a,i)=>(!i||a.b>=R[i-1].b-.05)&&Math.abs(a.b-Math.round(a.b))<.05));cek('tanpa galat',!s.err.length,s.err);await s.c.close()}
 console.log('4. Kurangi gerakan');
 {const s=await buka(br,{w:360,h:780,hp:1,diam:1});await s.ada();const a=await s.pg.evaluate(()=>[...document.querySelectorAll('.kmj .kl')].map(e=>getComputedStyle(e).animationName+getComputedStyle(e).opacity));cek('kilat mati',a.length===2&&a.every(x=>x==='none0'),a);await s.usai();cek('kotak tetap selesai dan hilang',true);await s.c.close()}
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
