// Uji kartu Nilai CN (3.2): sumber (isi manual / data impor), pemakaian (CN-DAS / CN-sub-DAS), angka Qp, simpan-pulihkan,
// kunci isian lama tetap, pekerjaan tanpa batas DAS, HP 360 px, kontras tema gelap, dan 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_cn_satu_kartu.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t;
// Pe SCS-CN dihitung terpisah: S = 25400/CN − 254, Ia = 0,2 S (NEH-630 Bab 10)
const Pe=(P,cn)=>{const S=25400/cn-254;return P>.2*S?(P-.2*S)**2/(P+.8*S):0};
const PeSub=s=>s.r.reduce((a,x)=>a+x.A*Pe(s.P,x.CN),0)/s.r.reduce((a,x)=>a+x.A,0);
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={},meta={data:'contoh'})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=900)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.pilih=async k=>{document.querySelector(`[data-cnpilih="${k}"]`).click();await jeda()};
   window.isiCN=async(k,v)=>{const e=document.querySelectorAll('#sdcn .cnin')[k];e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await jeda();
    // kartu digambar ulang sesudah hitungan selesai; di mesin sibuk bisa lebih lama dari jeda, jadi ditunggu sampai memuat Qp terbaru (paling lama 15 dtk)
    const q=()=>LAST.mS.toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1}).replace(/\D/g,'');for(let i=0;i<60&&!document.querySelector('.cnhasil').textContent.replace(/\D/g,'').includes(q());i++)await new Promise(r=>setTimeout(r,250))};
   // CN peta tiruan (sub-DAS 60–92) agar uji tidak bergantung pada unduhan ubin
   window.petaTiruan=async()=>{const s=PG.polys.map((p,i)=>({name:p.name,area:p.area,cov:100,cn:60+2*i})),A=s.reduce((a,x)=>a+x.area,0),C={slope:false,both:true,tot:{cn:s.reduce((a,x)=>a+x.area*x.cn,0)/A,cov:100,area:A},cmb:[],subs:s,aL:[],aS:[],d:0.1};CNC=C;window.cnCompute=()=>CNC=C;pgRender();calc();await jeda();return C.tot.cn};
   window.st=()=>({q:LAST.mS,u:LAST.lump&&LAST.lump.mS,P:LAST.P24,Pe:LAST.sd&&LAST.sd.Pe,r:SB.rows.map(r=>({A:r.A,CN:r.CN})),cn:SB.rows.map(r=>r.CN),i:document.getElementById('iCN').value,on:[...document.querySelectorAll('[data-cnpilih][aria-pressed="true"]')].map(b=>b.dataset.cnpilih).join(),h:document.querySelector('.cnhasil').textContent,t:document.querySelector('#cnlkh2 .sdcnt').textContent})},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&(!LAST||!LAST.sd))||!window.HidroProyek||!HidroProyek.current()||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},meta.awal==='kosong',{timeout:120000,polling:100});
  pg.ulang=async()=>{await pg.reload();await sleep(1000);await pg.siap()};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek,null,{timeout:90000});await sleep(1500);
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji CN',meta:m})},meta)]);await sleep(1500);await pg.siap();await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="6"]').click();await jeda()});return pg};

 const manual=(async()=>{const pg=await buka();const a=await pg.evaluate(()=>st());
  cek('bawaan Way Apu: Isi manual + CN-DAS, Qp 518,9 dan DAS utuh 636,7 m³/s',a.on==='cnsrc|man,cnuse|das'&&dekat(a.q,518.94)&&dekat(a.u,636.74)&&/CN digunakan: 75,0/.test(a.h)&&/518,9/.test(a.h),a);
  const b=await pg.evaluate(async()=>{await pilih('cnuse|sub');const s=st();await isiCN(2,'88');await isiCN(5,'60');return{s,b:st(),id:[...document.querySelectorAll('.cnin')].some(e=>e.id||Object.keys(e.dataset).length)}});
  cek('memilih CN-sub-DAS saja tidak mengubah angka',b.s.q===a.q,b.s);
  cek('CN diketik di dua sub-DAS: hujan efektif = hitungan terpisah tertimbang luas',b.b.cn[2]===88&&b.b.cn[5]===60&&dekat(b.b.Pe,PeSub(b.b),1e-9)&&/60,0–88,0/.test(b.b.h),b.b);
  const k=await pg.evaluate(async()=>{await HidroProyek.save();const f=HidroProyek.current().fields;return{n:Object.keys(f).filter(k=>/k=CN&sb=/.test(k)),v:f['p11|k=CN&sb=2'],use:f['#cnuse'],ced:f['#sbcned']}});
  cek('tersimpan dengan kunci lama (p11|k=CN&sb=n), tidak ada kunci ganda',k.n.length===17&&k.n.every(x=>x.startsWith('p11|'))&&k.v==='88'&&k.use==='sub'&&k.ced==='{"2":"t","5":"t"}'&&!b.id,k);
  await pg.ulang();const c=await pg.evaluate(()=>st());cek('dibuka lagi: Qp dan pilihan sama',c.q===b.b.q&&c.on===b.b.on,c);
  const d=await pg.evaluate(async()=>{await pilih('cnuse|das');const s=st();await HidroProyek.save();return s});
  cek('CN-DAS: semua sub-DAS memakai 75, Qp kembali 518,9',d.q===a.q&&d.cn.every(v=>v===75),d);
  await pg.ulang();const e=await pg.evaluate(async()=>{const s=st();await ubah('iCN','80');const t=st();await ubah('iCN','75');await pilih('cnuse|sub');return{s,t,b:st()}});
  cek('dibuka lagi: tetap CN-DAS 518,9, dan ikut saat CN diganti',e.s.q===a.q&&e.s.on==='cnsrc|man,cnuse|das'&&e.t.cn.every(v=>v===80)&&e.t.q>a.q,e);
  cek('kembali ke CN-sub-DAS: nilai yang diketik tidak hilang',e.b.q===b.b.q&&e.b.cn[2]===88&&e.b.cn[5]===60,e.b);
  const g=await pg.evaluate(async()=>{const x=+document.querySelectorAll('.cnin')[1].value;await isiCN(1,'140');const v=+document.querySelectorAll('.cnin')[1].value;document.querySelector('[data-cnlepas]').click();await jeda();return{x,v,s:st()}});
  cek('CN di luar 1–100 ditolak; Hapus CN yang diketik mengembalikan CN DAS',g.v===g.x&&g.s.q===a.q,g);
  const r=await pg.evaluate(async()=>{pgRender();await jeda();const n=s=>document.querySelectorAll(s).length;return{n:[n('#iCN'),n('#cnsrc'),n('#cnlkh1'),n('#sdcn'),n('#lcf'),n('#cnaget')],d:!!document.querySelector('#p6 #sdcn #iCN'),das:document.querySelectorAll('#dasbox input#iCN,#sbbox :is(input[type=number],input.angka)[data-k="CN"]').length,l:document.getElementById('cnlihat').textContent}});
  cek('sesudah tab 3 digambar ulang tiap isian tetap satu; kartu 3.3 dan Model sub-DAS hanya menampilkan CN',r.n.every(x=>x===1)&&r.d&&r.das===0&&r.l==='75,0',r)})();

 const impor=(async()=>{const pg=await buka();const a=await pg.evaluate(async()=>{const t=await petaTiruan();CNA.st='idle';const s0=st();await pilih('cnsrc|imp');return{t,s0,s:st()}});
  cek('CN peta dipakai tiap sub-DAS (perilaku lama tetap), hujan efektif = hitungan terpisah',a.s0.cn.every((v,i)=>v===60+2*i)&&dekat(a.s0.Pe,PeSub(a.s0),1e-9)&&/cnuse\|sub/.test(a.s0.on),a.s0);
  cek('memilih Data impor: CN DAS = rata-rata tertimbang luas peta',+a.s.i===+a.t.toFixed(1)&&a.s.q===a.s0.q&&a.s.on==='cnsrc|imp,cnuse|sub',a.s);
  const b=await pg.evaluate(async()=>{await pilih('cnuse|das');const s=st();await pilih('cnsrc|man');const m=st();await pilih('cnuse|sub');return{s,m,k:st()}});
  cek('Data impor + CN-DAS: satu nilai rata-rata peta untuk semua sub-DAS',b.s.cn.every(v=>v===+a.t.toFixed(1))&&dekat(b.s.Pe,Pe(b.s.P,+a.t.toFixed(1)),1e-9),b.s);
  cek('kembali ke Isi manual: CN 75 dan Qp 518,9 lagi, CN peta tidak dipakai',b.m.i==='75'&&dekat(b.m.q,518.94)&&b.k.cn.every(v=>v===75),b)})();

 const kosong=(async()=>{const pg=await buka('id',HP,{awal:'kosong'});const s=await pg.evaluate(async()=>{const c=document.getElementById('sdcn');const a={c:!!c,i:!!c.querySelector('#iCN'),v:document.getElementById('iCN').value,h:document.querySelector('.cnhasil').textContent,sub:document.querySelector('[data-cnpilih="cnuse|sub"]').disabled};await ubah('iCN','70');await HidroProyek.save();a.f=HidroProyek.current().fields['#iCN'];return a});
  cek('pekerjaan kosong tanpa batas DAS: CN tetap bisa diisi manual, CN-sub-DAS belum bisa dipilih',s.c&&s.i&&s.v===''&&/CN belum diisi/.test(s.h)&&s.sub&&s.f==='70',s)})();

 const layar=(async()=>{const pg=await buka('id',HP);const s=await pg.evaluate(async()=>{await pilih('cnuse|sub');tab(6);{const c=document.getElementById('sdcn');if(c.classList.contains('min'))c.querySelector('h2').click()}await jeda();const L=innerWidth,b=[...document.querySelectorAll('[data-cnpilih]')].map(e=>e.getBoundingClientRect()),t=document.querySelector('#sdcn .sdcnt .sc');
   return{w:document.documentElement.scrollWidth,L,t:b.map(r=>Math.round(r.height)),k:b.every(r=>r.right<=L),sc:[t.scrollWidth,t.clientWidth]}});
  cek('HP 360 px: tidak melebar, tombol ≥ 44 px, tabel muat tanpa digeser',s.w<=s.L&&s.k&&s.t.every(h=>h>=44)&&s.sc[0]<=s.sc[1]+1,s);
  const kon=()=>pg.evaluate(()=>{const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(!/rgba\(.*,\s*0(\.\d+)?\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
   return Math.min(...[...document.querySelectorAll('#sdcn h2,#sdcn h3 span,#sdcn .btn,#sdcn .cnhasil,#sdcn .cnhasil b,#sdcn td,#sdcn .sdwt,#sdcn .cnin,#dasbox .cnv')].filter(e=>e.checkVisibility()&&!e.classList.contains('dn')).map(e=>{const a=lum(rgb(getComputedStyle(e).color)),b=lum(rgb(bg(e)));return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)}))});
  const t=await kon();await pg.evaluate(async()=>{HidroTema.set('gelap');await jeda()});const g=await kon();cek('kontras teks ≥ 4,5:1 di tema terang dan gelap',t>=4.5&&g>=4.5,[t,g])})();

 const bahasa=Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);const t=await pg.evaluate(async()=>{const T=()=>document.getElementById('sdcn').innerText+document.querySelector('#cnlkh2').textContent+document.querySelector('#dasbox .cnv').parentElement.textContent;let a=T();await pilih('cnsrc|imp');a+=T();await pilih('cnuse|sub');await isiCN(1,'80');await jeda();return a+T()});
  const s=t.match(/.{0,40}\b(yang|dan|dipakai|digunakan|belum|tiap|Isi|Ubah|diketik|Hapus|tahun|desain|Sumber|Pemakaian|Nilai|Berkas|memakai|menggunakan)\b.{0,40}/g);cek('kartu diterjemahkan: '+b,!s,s)}));
 await Promise.all([manual,impor,kosong,layar,bahasa]);
 cek('tidak ada galat JavaScript',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
