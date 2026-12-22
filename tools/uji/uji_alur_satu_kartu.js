// Uji penelusuran banjir antar sub-DAS di kartu Parameter DAS (3.3): isian hanya di satu tempat, Qp ikut berubah,
// kunci simpan lama tetap, simpan-pulihkan, tab 3 digambar ulang, HP 360 px, kontras, dan 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_alur_satu_kartu.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t,ALAMAT=process.env.ALAMAT||'http://127.0.0.1:8790/index.html';
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={},meta={data:'contoh'})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=1000)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.st=()=>({q:LAST.mS,u:LAST.lump&&LAST.lump.mS,K:SB.rows.map(r=>sbAlur(r,300,0,LAST.S).Kt),Lr:SB.rows.map(r=>r.Lr)})},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&(!LAST||!LAST.sd))||!window.HidroProyek||!HidroProyek.current()||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},meta.awal==='kosong',{timeout:120000});
  await pg.goto(ALAMAT);await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek,null,{timeout:90000});await sleep(1500);
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji alur',meta:m})},meta)]);await sleep(1500);await pg.siap();await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="6"]').click();await jeda()});return pg};
 const ulang=async pg=>{await pg.reload();await sleep(1000);await pg.siap()};

 const utama=(async()=>{const pg=await buka();
  const a=await pg.evaluate(()=>Object.assign(st(),{n:document.querySelectorAll('#sbm').length+','+document.querySelectorAll('#sbv').length,di:!!document.querySelector('#p6 #dasbox #sbv'),lain:document.querySelectorAll('#sbbox #sbm,#sbbox #sbv').length,t:document.getElementById('sbalur').textContent,
   k:document.querySelector('#dasbox h2 .stn').textContent}));
  cek('bawaan Way Apu: Qp 518,9 dan DAS utuh 636,7 m³/s',dekat(a.q,518.94)&&dekat(a.u,636.74),a);
  cek('v dan cara K, X hanya di kartu Parameter DAS; Model sub-DAS menampilkan nilainya dan menunjuk '+a.k,a.n==='1,1'&&a.di&&a.lain===0&&/v = 1,50 m\/s/.test(a.t)&&a.t.includes(a.k),a);
  const b=await pg.evaluate(async()=>{await ubah('sbv','3');const s=st();s.t=document.getElementById('sbalur').textContent;s.das=LAST.sd.v;await HidroProyek.save();const f=HidroProyek.current().fields;s.f=Object.keys(f).filter(k=>/^#sb[mvBzn]$|^#sbs0$/.test(k)).join();s.v=f['#sbv'];return s});
  cek('v 3 m/s: K = Lr/(3,6 v) dan Qp 808,3 m³/s seperti sebelum isian dipindah',dekat(b.q,808.3)&&b.K.every((k,i)=>dekat(k,b.Lr[i]/10.8,1e-9))&&/3,00/.test(b.t)&&b.das===3,b);
  cek('kunci simpan lama tetap (#sbm, #sbv)',b.f.split(',').sort().join()==='#sbm,#sbv'&&b.v==='3',b.f);
  await ulang(pg);const c=await pg.evaluate(()=>Object.assign(st(),{v:document.getElementById('sbv').value}));cek('dibuka lagi: v dan Qp sama',c.q===b.q&&c.v==='3',c);
  const d=await pg.evaluate(async()=>{await ubah('sbv','0');const v=document.getElementById('sbv').value,q=LAST.mS;pgRender();await jeda();return{v,q,n:document.querySelectorAll('#sbv').length,p:!!document.querySelector('#dasbox #sbv')}});
  cek('v = 0 kembali ke 1,5 m/s (nilai tampil = nilai dipakai); tetap satu isian sesudah tab 3 digambar ulang',d.v==='1.5'&&d.q===a.q&&d.n===1&&d.p,d);
  const e=await pg.evaluate(async()=>{await ubah('sbm','mc');const q0=LAST.mS;await ubah('sbB','40');await ubah('sbn','0.045');const s={q0,q:LAST.mS,ada:['sbB','sbz','sbs0','sbn'].every(i=>document.querySelector('#dasbox #'+i)),v:!!document.getElementById('sbv'),t:document.getElementById('sbalur').textContent};await HidroProyek.save();return s});
  cek('Muskingum-Cunge: isian penampang tampil di 3.3 dan mengubah Qp',e.ada&&!e.v&&e.q0!==a.q&&e.q!==e.q0&&/Muskingum-Cunge/.test(e.t),e);
  // angka versi sebelum isian dipindah (diukur dengan langkah yang sama)
  cek('Qp Muskingum-Cunge sama dengan sebelum isian dipindah',dekat(e.q0,1001.8136)&&dekat(e.q,879.6383),e);
  await ulang(pg);const g=await pg.evaluate(async()=>{const s={q:LAST.mS,m:document.getElementById('sbm').value,B:document.getElementById('sbB').value,n:document.getElementById('sbn').value};await ubah('sbm','v');s.b=LAST.mS;return s});
  cek('dibuka lagi: Muskingum-Cunge dan penampang sama; kembali ke v, Qp 518,9',g.q===e.q&&g.m==='mc'&&g.B==='40'&&g.n==='0.045'&&g.b===a.q,g)})();

 const kosong=(async()=>{const pg=await buka('id',HP,{awal:'kosong'});const s=await pg.evaluate(()=>({n:document.querySelectorAll('#sbv,#sbm').length,h:document.getElementById('alurbox').textContent}));
  cek('pekerjaan kosong tanpa sub-DAS: bagian penelusuran tidak tampil',s.n===0&&s.h==='',s)})();

 const layar=(async()=>{const pg=await buka('id',HP);
  const s=await pg.evaluate(()=>{const e=document.getElementById('sbv').getBoundingClientRect();return{w:document.documentElement.scrollWidth,L:innerWidth,r:e.right,h:e.height}});
  const kon=()=>pg.evaluate(()=>{const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(!/rgba\(.*,\s*0(\.\d+)?\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
   return Math.min(...[...document.querySelectorAll('#alurbox h3,#alurbox label,#alurbox small span,#alurbox input,#alurbox select')].map(e=>{const a=lum(rgb(getComputedStyle(e).color)),b=lum(rgb(bg(e)));return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)}))});
  const k=[];for(const t of ['cerah','gelap']){await pg.evaluate(async t=>{HidroTema.set(t);await jeda(600)},t);k.push(await kon())}
  cek('HP 360 px: tidak melebar, isian ≥ 40 px; kontras ≥ 4,5:1 tema cerah dan gelap',s.w<=s.L&&s.r<=s.L&&s.h>=40&&k.every(v=>v>=4.5),[s,k])})();

 const bahasa=Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);const t=await pg.evaluate(async()=>{const a=[document.getElementById('alurbox').textContent,document.getElementById('sbalur').textContent,document.querySelector('#dasbox .sdmod').textContent];await ubah('sbm','mc');return [...a,document.getElementById('alurbox').textContent,document.getElementById('sbalur').textContent].join(' | ')});
  const m=t.match(/Penelusuran|Kecepatan|Cara menentukan|lazim|belum|penampang|Lebar|Kemiringan|awal|sungai|diisi|Ubah|dari|penelusuran/);cek(b.toUpperCase()+': bagian penelusuran diterjemahkan',!m,m&&t.slice(Math.max(0,m.index-60),m.index+120))}));
 await Promise.all([utama,kosong,layar,bahasa]);
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
