// Uji lokasi pada peringatan data: status v di 3.3 mengikuti kalibrasi 7.1 (belum, cocok, berubah, kurang cocok, catatan lama), peringatan sub-DAS
// sangat kecil mengikuti centang Ikut, tombol lokasi membuka kartu yang disebut, 4 bahasa, HP 360 px dan laptop, kontras, pekerjaan kosong, Qp tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_lokasi_data.js
const {chromium}=require('playwright');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html',TMP=process.env.UJI_TMP||'/tmp';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const HP={viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={},ls={})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,ls])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');for(const k in ls)localStorage.setItem(k,ls[k]);
   window.jeda=(t=600)=>new Promise(r=>setTimeout(r,t));window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(900)};
   window.ubah=async(q,v)=>{const e=document.querySelector(q);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await jeda(900)};
   window.ket=()=>document.getElementById('alurbox').textContent.replace(/\s+/g,' ');window.kecil=()=>{const e=[...document.querySelectorAll('#sbbox .w')].find(e=>/Sub-DAS sangat kecil/.test(e.textContent));return e?e.textContent:''}},[bhs,ls]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(URL_);await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&document.querySelector('#alurbox .lokd'),null,{timeout:90000});await pg.waitForTimeout(1500);return pg};

 const status=(async()=>{const pg=await buka();
  const a=await pg.evaluate(async()=>{const o={qp:LAST.mS,awal:ket(),kecil:kecil()};await ubah('#sbv','1.8');o.v18=ket();await ubah('#sbv','1.5');o.qp1=LAST.mS;return o});
  cek('Qp contoh tetap 518,9 m³/s',Math.abs(a.qp-518.94)<.05&&Math.abs(a.qp1-a.qp)<1e-9,[a.qp,a.qp1]);
  cek('belum dikalibrasi: peringatan menyebut 7.1 Kalibrasi',/v belum dikalibrasi dengan debit terukur \[data perlu dilengkapi 7\.1 Kalibrasi\]/.test(a.awal),a.awal);
  cek('mengubah angka v saja tidak menghapus peringatan',/v belum dikalibrasi/.test(a.v18),a.v18);
  // kejadian buatan (bukan data lapangan): debit dari model sendiri dengan CN dan waktu lain, supaya kalibrasi pasti cocok
  const b=await pg.evaluate(async()=>{const P=[0,5,12,25,18,8,3,...Array(20).fill(0)],isi=async f=>{const q=kvSim({P,n:P.length},LAST.CN+3,1.2,10).q;await ubah('#kv1',P.map((p,i)=>[i+1,p,f(q[i],i).toFixed(3)].join('\t')).join('\n'))},o={};
   await isi(q=>q);KV.cn=78;KV.kt=1.2;kvShow();document.getElementById('kvuse').click();await jeda(1200);o.cocok=ket();o.pakai=!!KV.pakai;o.q=LAST.mS;
   await ubah('#sbv','2.5');o.berubah=ket();o.pakai2=!!KV.pakai;o.label=!!document.getElementById('kvapl');await ubah('#sbv','1.5');o.balik=ket();o.q2=LAST.mS;
   await ubah('#sbm','mc');o.mc=!!KV.pakai;await ubah('#sbm','v');
   const e=document.getElementById('kvcal'),c=JSON.parse(e.value),s=e.value;delete c.alur;delete c.ok;e.value=JSON.stringify(c);await ubah('#kvcal',e.value);o.lama=ket();o.lamaPakai=!!KV.pakai;await ubah('#kvcal',s);
   await isi((q,i)=>i%2?q*3:5);KV.cn=78;KV.kt=1;kvShow();document.getElementById('kvuse').click();await jeda(1200);o.kurang=ket();return o});
  cek('kalibrasi digunakan dan memenuhi: peringatan hilang',b.pakai&&/v ini digunakan dalam kalibrasi/.test(b.cocok)&&!/data perlu dilengkapi/.test(b.cocok),b.cocok);
  cek('v diubah sesudah kalibrasi: diminta kalibrasi ulang, status terkalibrasi dicabut',/v berubah sesudah kalibrasi\. Kalibrasi ulang di 7\.1/.test(b.berubah)&&!b.pakai2&&!b.label,b);
  cek('v dikembalikan: status dan debit kembali',/v ini digunakan/.test(b.balik)&&b.q2===b.q);cek('cara K dan X diganti: status dicabut',!b.mc);
  cek('catatan kalibrasi versi lama tetap berlaku, tetapi v diminta dikalibrasi ulang',b.lamaPakai&&/belum tercatat/.test(b.lama),b.lama);
  cek('kalibrasi yang tidak memenuhi batas tidak menghapus peringatan',/belum memenuhi batas kecocokan/.test(b.kurang),b.kurang);
  const d=await pg.evaluate(async()=>{const At=SB.rows.reduce((x,r)=>x+r.A,0),I=SB.rows.map((r,i)=>sbKecil(r,At)?i:-1).filter(i=>i>=0),o={n:I.length};await ubah(`[data-sb="${I[0]}"][data-k="on"]`,false);o.satu=kecil();await ubah(`[data-sb="${I[1]}"][data-k="on"]`,false);o.nol=kecil();o.tanda=document.querySelectorAll('#sbbox .sbk').length;await ubah(`[data-sb="${I[0]}"][data-k="on"]`,true);o.lagi=kecil();return o});
  cek('sub-DAS sangat kecil: menyebut 3.1, dan hilang bila centang Ikut dihapus',/W1010.*W1100.*Periksa batasnya di 3\.1/.test(a.kecil)&&d.n===2&&!/W1010/.test(d.satu)&&/W1100/.test(d.satu)&&d.nol===''&&d.tanda===0&&/W1010/.test(d.lagi),[a.kecil,d])})();

 const tujuan=(async()=>{const pg=await buka('id',HP);
  const r=await pg.evaluate(async()=>{const o=[];for(const k of ['impor','batas','cn','das','dist','rencana','kalib','bangunan','evap']){await ke(6);const w=document.createElement('div');w.innerHTML=HidroLokasi.data(k,k==='kalib'?'kv1':'');document.querySelector('main').append(w);const b=w.querySelector('button'),no=b.querySelector('.sdnj').textContent;b.click();w.remove();
    let e=null;for(let q=0;q<30&&!e;q++){await jeda(150);e=document.querySelector('.dcsorot')}await jeda(700);const c=e&&e.closest('.cc'),s=c&&c.querySelector('.stn').textContent,t=e&&e.getBoundingClientRect();o.push([k,no,s,!!c&&!c.classList.contains('min')&&t.bottom>0&&t.top<innerHeight]);if(e)e.classList.remove('dcsorot')}return o});
  cek('tombol lokasi membuka kartu dengan nomor yang sama dan terlihat (HP)',r.every(x=>x[1]===x[2]&&x[3]),r)})();

 // tampilan: HP dan laptop, terang/gelap, Original/Timbul
 const layar=async(nm,o,tema,gaya)=>{const pg=await buka('id',Object.assign({colorScheme:tema},o),{'hidro-tema':tema==='dark'?'gelap':'terang','hidro-gaya':gaya?'timbul':'original'});
  const r=await pg.evaluate(async()=>{await ke(6);const c=document.getElementById('dasbox').closest('.cc')||document.getElementById('dasbox');if(c.classList.contains('min'))c.querySelector('h2').click();await jeda(900);
   const px=c=>{const k=document.createElement('canvas');k.width=k.height=1;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},L=v=>{const q=v.slice(0,3).map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*q[0]+.7152*q[1]+.0722*q[2]};
   const kon=e=>{const st=[];for(let n=e;n;n=n.parentElement){const b=px(getComputedStyle(n).backgroundColor);st.push(b);if(b[3]>.99)break}let bg=[255,255,255];st.reverse().forEach(b=>{bg=bg.map((q,i)=>q*(1-b[3])+b[i]*b[3])});const a=L(px(getComputedStyle(e).color)),b=L(bg);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
   const w=document.querySelector('#alurbox .sdwt'),B=[...document.querySelectorAll('#dasbox .lokd')];w.scrollIntoView({block:'center'});await jeda(300);const ok=document.createElement('span');ok.className='sdok';ok.textContent='x';w.after(ok);const ks=kon(ok);ok.remove();
   return{k:[kon(w),ks,...B.map(kon)],n:B.length,t:B.map(b=>b.getBoundingClientRect().height),lebar:document.documentElement.scrollWidth<=innerWidth,dlm:B.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})}});
  await pg.screenshot({path:`${TMP}/lokasi_${nm}.png`});cek(`${nm}: kontras ≥ 4,5, tombol ≥ 40 px, tidak melebar`,r.n>=2&&r.k.every(x=>x>=4.5)&&r.t.every(x=>x>=39.9)&&r.lebar&&r.dlm,r);await pg.context().close()};
 const tampil=(async()=>{await Promise.all([layar('hp_terang',HP,'light'),layar('laptop_terang',{},'light')]);await Promise.all([layar('hp_timbul_gelap',HP,'dark',1),layar('laptop_gelap',{},'dark')])})();

 const bahasa=(async()=>{for(const b of ['en','zh','ja']){const pg=await buka(b);const r=await pg.evaluate(async()=>{await ke(6);return[...document.querySelectorAll('#alurbox small,#sbbox .w')].map(e=>e.textContent).join(' ')});cek(b+': peringatan diterjemahkan',!/dilengkapi|Lengkapi|belum|Biasanya|Kalibrasi|Periksa|Batas DAS/.test(r)&&/7\.1/.test(r)&&/3\.1/.test(r),r);await pg.context().close()}})();

 const kosong=(async()=>{const pg=await buka();await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji kosong',meta:{awal:'kosong'}})})]);
  await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&window.HidroLokasi&&!document.documentElement.classList.contains('booting')&&!document.documentElement.classList.contains('restoring'),null,{timeout:60000});await pg.waitForTimeout(2500);
  const r=await pg.evaluate(async()=>{await ke(10);return document.getElementById('p10').textContent.replace(/\s+/g,' ')});cek('pekerjaan kosong: tab 9 menunjuk 1.1, 3.3, dan 9.1',/perlu dilengkapi 1\.1 Impor data\]/.test(r)&&/Luas DAS belum diisi \[data perlu dilengkapi 3\.3 Parameter DAS\]/.test(r)&&/Lintang DAS belum diisi \[data perlu dilengkapi 9\.1 Evapotranspirasi\]/.test(r),r.slice(0,700))})();
 for(const x of [status,tujuan,tampil,bahasa,kosong])try{await x}catch(e){cek('uji berjalan sampai selesai',false,e.message)}
 cek('tanpa galat halaman',!err.length,err);await br.close();console.log(`Lulus ${ok}, gagal ${gagal}`);process.exit(gagal?1:0)})();
