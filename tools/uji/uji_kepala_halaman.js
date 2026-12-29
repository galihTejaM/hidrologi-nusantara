// Uji kepala halaman dan perpindahan tab (audit besar, paket 5):
//  1 tidak ada tombol lompat "Ubah di" di tab mana pun; nilai dari kartu lain hanya menyebut nomor kartunya
//  2 kepala tiap tab: nomor, judul, satu kalimat, satu baris ringkasan (≤3 butir), tanpa kapsul; tidak melebar di HP 360 px
//  3 tombol "Lanjut ke" di akhir tab menuntun dari tab 1 sampai 11, tombol sebelumnya kembali
//  4 peringatan satu baris muncul dan hilang sesuai keadaannya; pekerjaan kosong; 4 bahasa; kontras terang dan gelap
const {chromium}=require('playwright');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,700))}};
const URUT=[0,4,6,1,2,11,8,9,10,7,3];// section tab 1–11
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async({bhs='id',hp=true,tema='cerah',contoh=true}={})=>{const c=await br.newContext(hp?{viewport:{width:360,height:780},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:800}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(([b,t,k])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-tema',t);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(k)sessionStorage.setItem('hidro-contoh','1');
   window.jeda=ms=>new Promise(r=>setTimeout(r,ms));
   window.diam=async()=>{let akhir=performance.now();const t0=akhir,m=new MutationObserver(()=>{akhir=performance.now()});m.observe(document.querySelector('main'),{childList:true,subtree:true});while(performance.now()-t0<9000&&performance.now()-akhir<450)await jeda(60);m.disconnect()};
   window.ke=async i=>{document.querySelector(`#nv button[data-i="${i}"]`).click();await diam();await jeda(450)};
   window.kontras=e=>{const angka=s=>(s.match(/[\d.]+/g)||[0,0,0,0]).map(Number),L=c=>{const x=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*x[0]+.7152*x[1]+.0722*x[2]};
    let b=e,w;do{w=angka(getComputedStyle(b).backgroundColor);b=b.parentElement}while(b&&w.length>3&&w[3]===0);if(!b)w=angka(getComputedStyle(document.body).backgroundColor);
    const p=L(angka(getComputedStyle(e).color)),q=L(w);return(Math.max(p,q)+.05)/(Math.min(p,q)+.05)}},[bhs,tema,contoh]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(bhs+': '+e.message));pg.on('dialog',d=>d.accept());await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(k=>!document.getElementById('boot')&&(!k||typeof LAST!=='undefined'&&LAST&&LAST.sd)&&window.HidroProyek,contoh,{timeout:60000});await pg.evaluate(()=>diam());return pg};
 const tutup=pg=>pg.context().close();
 // isi kepala dan akhir tab
 const kepala=pg=>pg.evaluate(async U=>{const o=[];for(const p of U){await ke(p);scrollTo(0,0);const f=document.getElementById('flow'),W=innerWidth,s=document.getElementById('sub'),tinggi=e=>Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight));
   o.push({p,no:f.querySelector('.fno').textContent,jd:f.querySelector('.fhd b').textContent,k:f.querySelector('.fkt').textContent,s:s.textContent,n:s.children.length,baris:s.textContent?tinggi(s):0,bk:tinggi(f.querySelector('.fkt')),
    lebar:[...f.querySelectorAll('*'),...document.querySelectorAll('#fakhir *')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().right>W+.5).length+(document.documentElement.scrollWidth>W?1:0),
    lama:document.querySelectorAll('.fchip,.sbc,.fres,.fio,.fnav,#nextbar').length,lompat:[...document.querySelectorAll(`#p${p} button,#p${p} a`)].filter(e=>'goto' in e.dataset||/^(Ubah|Isi|Atur) (CN )?(per sub-DAS )?di\b/.test(e.textContent.trim())).map(e=>e.textContent),
    lj:(document.querySelector('#fakhir .fnx')||{}).textContent||'',sb:(document.querySelector('#fakhir .btn:not(.fnx)')||{}).textContent||'',akhir:document.getElementById('fakhir').getBoundingClientRect().top>=document.getElementById('p'+p).getBoundingClientRect().bottom-1})}return o},URUT);

 const hp=(async()=>{const pg=await buka(),K=await kepala(pg);
  cek('tidak ada tombol lompat antar tab',K.every(x=>!x.lompat.length),K.filter(x=>x.lompat.length).map(x=>[x.p,x.lompat]));
  cek('kepala 11 tab bernomor urut, satu kalimat',K.every((x,i)=>x.no===String(i+1)&&/^[^.]+\.$/.test(x.k)),K.map(x=>[x.no,x.k]));
  cek('ringkasan satu baris berisi 1–3 butir di HP 360 px',K.every(x=>x.n>=1&&x.n<=3&&x.baris===1&&x.bk<=2),K.map(x=>[x.p,x.n,x.baris,x.bk,x.s]));
  cek('tidak ada kapsul, kotak, atau tombol melayang yang lama; tidak melebar',K.every(x=>!x.lama&&!x.lebar),K.map(x=>[x.p,x.lama,x.lebar]));
  cek('tab 5: kala ulang, hujan, dan debit yang dipakai',K[4].s==='T 2 th · Hujan 96,4 mm · Qp SCS 518,9 m³/s',K[4].s);
  cek('akhir tab: Lanjut ke tab berikutnya, kecuali tab 11',K.every((x,i)=>x.akhir&&(i===10?x.lj==='':x.lj===`Lanjut ke ${i+2}. ${K[i+1].jd} →`)&&(i===0?x.sb==='':x.sb===`← ${i}. ${K[i-1].jd}`)),K.map(x=>[x.lj,x.sb]));
  // ketuk sungguhan dari tab 1 sampai 5, lalu kembali satu tab
  await pg.evaluate(()=>ke(0));const jalan=[];for(let i=0;i<4;i++){const b=pg.locator('#fakhir .fnx');await b.scrollIntoViewIfNeeded();await b.tap();await pg.evaluate(async()=>{await diam();await jeda(700)});jalan.push(await pg.evaluate(()=>[document.querySelector('.fno').textContent,scrollY<5]))}
  await pg.locator('#fakhir .btn:not(.fnx)').tap();await pg.evaluate(()=>diam());jalan.push(await pg.evaluate(()=>[document.querySelector('.fno').textContent]));
  cek('tombol Lanjut diketuk: tab 2, 3, 4, 5 dibuka dari atas; tombol sebelumnya kembali ke 4',jalan.map(x=>x[0]).join()==='2,3,4,5,4'&&jalan.slice(0,4).every(x=>x[1]),jalan);
  await tutup(pg)})();

 const ingat=(async()=>{const pg=await buka({hp:false});
  const r=await pg.evaluate(async()=>{const w=()=>[...document.querySelectorAll('#flow .fwr')].map(e=>(e.querySelector('summary')||e.querySelector('span')).textContent.trim()),isi=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await diam();await jeda(300)},o={};
   const q0=LAST.mS;await ke(2);o.a=w();const d=document.querySelector('#flow details.fwr');d.open=true;await isi('iT',document.getElementById('iT').options[2].value);o.buka=(document.querySelector('#flow details.fwr')||{}).open;o.s=document.getElementById('sub').textContent;await isi('iT','1');
   await isi('iTc','bw');o.b=w();await isi('iTc','kir');o.q=LAST.mS===q0;await ke(9);o.c=w();KV.cn=80;KV.kt=1.1;flowShow(9);o.d=w();KV.cn=null;KV.kt=1;
   o.ai=flowStatus(2);o.ind=HidroIndikator.teks('2');
   await ke(1);document.querySelector('#flow [data-flow="apply"]').click();await diam();await jeda(300);o.e=w();o.aw=!!AW;
   await ke(5);o.rd=[document.querySelector('.fhd b').textContent,!!document.getElementById('sub'),document.getElementById('fakhir').children.length];return o});
  cek('tab 5: peringatan bobot hujan dan tc Kirpich masing-masing satu baris',r.a.length===2&&/Bobot hujan wilayah/.test(r.a[0])&&/tc Kirpich hanya untuk DAS kecil; DAS ini 451,3 km²/.test(r.a[1]),r.a);
  cek('kala ulang diganti: ringkasan ikut, lipatan yang dibuka tetap terbuka',r.buka===true&&!/^T 2 th/.test(r.s),r);
  cek('rumus tc diganti: peringatan Kirpich hilang; dikembalikan: debit tetap',r.b.length===1&&r.q,r.b);
  cek('tab 8: hasil kalibrasi yang belum dipakai diingatkan',!r.c.length&&r.d.join()==='Hasil kalibrasi di tab 7 belum digunakan.',[r.c,r.d]);
  cek('tombol Pakai bobot: bobot dipakai, peringatan hilang',r.aw&&!r.e.length,r.e);
  cek('ringkasan untuk Asisten AI tetap lengkap (langkah 1–4 dan angka tab)',r.ai.length>=4&&/^Langkah 1: 8 titik GPM/.test(r.ai[0])&&/^Langkah 4: /.test(r.ai[3])&&r.ind.length===3,[r.ai,r.ind]);
  cek('Readme: kepala sederhana tanpa ringkasan dan tanpa tombol Lanjut',r.rd.join()==='Readme,false,0',r.rd);await tutup(pg)})();

 const kosong=(async()=>{const pg=await buka({contoh:false});
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'DAS Uji',meta:{awal:'kosong'}})})]);
  await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring')&&!document.getElementById('skel'),null,{timeout:60000});await pg.evaluate(()=>diam());
  const r=await pg.evaluate(async()=>{await ke(0);const a=[document.querySelector('.fkt').textContent,document.getElementById('sub').innerText,document.querySelector('#fakhir .fnx').checkVisibility()];await ke(2);return{a,b:[document.getElementById('flow').checkVisibility(),document.getElementById('fakhir').checkVisibility(),document.getElementById('kgk').checkVisibility()]}});
  cek('pekerjaan kosong: tab 1 berkepala tanpa angka, tab lain hanya kartu "Belum ada data hujan"',/^Masukkan berkas/.test(r.a[0])&&r.a[1]==='Belum ada data hujan'&&r.a[2]&&r.b.join()==='false,false,true',r);await tutup(pg)})();

 const bahasa=(async()=>{for(const [b,lj] of [['en',/^Next: \d+\. /],['zh',/^下一步： \d+\. /],['ja',/^次へ： \d+\. /]]){const pg=await buka({bhs:b}),K=await kepala(pg);
   const T=x=>[x.jd,x.k,x.s,x.lj,x.sb].join(' | '),ID=/\b(Menghitung|Memeriksa|Mengubah|Masukkan|Menyusun|Mengunduh|dan|hujan|Hujan|banjir|Lanjut|Koreksi|andalan|waduk|peta|Luas|titik|hari|jam|laporan)\b/;
   cek(`bahasa ${b}: judul, kalimat, ringkasan, dan tombol akhir tab diterjemahkan, tidak melebar`,K.every((x,i)=>!ID.test(T(x))&&(i===10||lj.test(x.lj))&&!x.lebar&&x.baris<=2),K.filter((x,i)=>ID.test(T(x))||i<10&&!lj.test(x.lj)||x.lebar||x.baris>2).map(x=>[x.p,x.baris,x.lebar,T(x)]));await tutup(pg)}})();

 const warna=(async()=>{for(const tema of ['cerah','gelap']){const pg=await buka({tema,hp:tema==='gelap'});
   const r=await pg.evaluate(async()=>{await ke(2);return[...document.querySelectorAll('.fno,.fhd b,.fkt,#sub,.fwr>span,.fwr>summary,.fwr .btn,.frb,.fcc .btn,#fakhir .btn')].filter(e=>e.checkVisibility()).map(e=>[e.className||e.id||e.tagName,+kontras(e).toFixed(2)])});
   cek(`tema ${tema}: kontras teks kepala dan akhir tab ≥ 4,5`,r.length>=8&&r.every(x=>x[1]>=4.5),r);await tutup(pg)}})();

 await Promise.all([hp,ingat,kosong,bahasa,warna].map(p=>p.catch(e=>cek('uji berjalan sampai akhir',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
