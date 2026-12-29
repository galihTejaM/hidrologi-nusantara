// Uji CN sub-DAS tetap mengikuti CN DAS / CN peta sesudah pekerjaan disimpan dan dibuka lagi (dulu terkunci di nilai lama),
// nilai yang diketik pengguna tetap dipertahankan, dan pekerjaan versi lama yang CN-nya berbeda diberi tahu tanpa mengubah angka.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_cn_terkunci.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,700))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t;
// Pe SCS-CN dihitung terpisah: S = 25400/CN − 254, Ia = 0,2 S (NEH-630 Bab 10)
const Pe=(P,cn)=>{const S=25400/cn-254;return P>.2*S?(P-.2*S)**2/(P+.8*S):0};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=900)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.ketik=async(i,v)=>{const e=document.querySelector(`#sbbox [data-sb="${i}"][data-k="CN"]`);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.st=()=>({q:LAST.mS,u:LAST.lump.mS,Pe:LAST.sd.Pe,P:LAST.P24,cn:SB.rows.map(r=>r.CN),ed:SB.rows.filter(r=>r.cnEd).length,lama:SB.rows.filter(r=>r.cnLama).length,kabar:!!document.querySelector('#out .cnlama'),ket:document.getElementById('cnket').textContent,catat:document.getElementById('sbcned').value})},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const k=document.documentElement.classList,s=typeof LAST==='undefined'||!LAST||!LAST.sd||!window.HidroProyek||!HidroProyek.current()||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},null,{timeout:120000,polling:100});
  pg.ulang=async()=>{await pg.reload();await sleep(1000);await pg.siap()};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek,null,{timeout:90000});await sleep(1500);
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji CN',meta:{data:'contoh'}})})]);await sleep(1500);await pg.siap();return pg};
 // tiru simpanan versi lama: catatan #sbcned belum ada
 const jadiLama=(pg,ubahIsian)=>pg.evaluate(async u=>{await HidroProyek.save();const p=await HidroProyek.get(HidroProyek.current().id);delete p.fields['#sbcned'];Object.assign(p.fields,u);await HidroProyek.put(p)},ubahIsian||{});

 const ikut=(async()=>{const pg=await buka();const a=await pg.evaluate(async()=>{await ubah('iCN','88.9');const b=st();await ubah('iCN','79');await HidroProyek.save();return{b,s:st()}});
  cek('pekerjaan baru: CN 79 dan 88,9 memberi Qp 615,0 dan 890,9 m³/s',dekat(a.s.q,615)&&dekat(a.b.q,890.93),a);
  await pg.ulang();const s=await pg.evaluate(()=>st());cek('dibuka lagi: angka sama, tidak ada baris terkunci',s.q===a.s.q&&s.ed===0&&!s.kabar&&s.ket==='',s);
  const n=await pg.evaluate(async()=>{await ubah('iCN','88.9');return st()});
  cek('dibuka lagi: CN 79 → 88,9 mengubah Qp sub-DAS sama dengan pekerjaan baru',Math.abs(n.q-a.b.q)<1e-9*n.q&&Math.abs(n.u-a.b.u)<1e-9*n.u,n);
  cek('hujan efektif = hitungan terpisah SCS-CN (CN 88,9)',dekat(n.Pe,Pe(n.P,88.9),1e-6),n);
  // diketik pengguna
  const t=await pg.evaluate(async()=>{await ketik(2,'70');await HidroProyek.save();return st()});await pg.ulang();
  const u=await pg.evaluate(async()=>{const a=st();await ubah('iCN','80');return{a,b:st()}});
  cek('CN yang diketik pengguna tetap sesudah dibuka lagi, baris lain ikut CN DAS',t.catat==='{"2":"t"}'&&u.a.q===t.q&&u.b.cn[2]===70&&u.b.cn.every((v,i)=>i===2||v===80)&&!u.b.kabar,u);
  cek('keterangan jumlah sub-DAS dengan CN sendiri',/tidak digunakan 1 dari 17 sub-DAS/.test(u.b.ket),u.b.ket);
  const r=await pg.evaluate(async()=>{document.getElementById('sbreset').click();await jeda();return st()});cek('Kembalikan nilai awal melepas CN yang diketik',r.ed===0&&r.cn.every(v=>v===80)&&r.catat==='{}',r);
  // disinkronkan dari perangkat lain
  const k=await pg.evaluate(async()=>{const f={},key=e=>e.closest('section').id+'|k=CN&sb='+e.dataset.sb;document.querySelectorAll('#sbbox [data-k="CN"]').forEach(e=>f[key(e)]=e.dataset.sb==='3'?'65':'85');f['#iCN']='85';f['#sbcned']='{"3":"t"}';await HidroProyek.terapkan(f);await jeda();const a=st();await ubah('iCN','82');return{a,b:st()}});
  cek('sinkron perangkat lain: hanya CN yang diketik yang dipertahankan',k.a.cn[3]===65&&k.b.cn.every((v,i)=>v===(i===3?65:82))&&!k.b.kabar,k)})();

 const lama=(async()=>{const pg=await buka();await pg.evaluate(async()=>{await ubah('iCN','79')});await jadiLama(pg);await pg.ulang();
  const a=await pg.evaluate(async()=>{const s=st();await ubah('iCN','80');return{s,b:st()}});cek('pekerjaan versi lama yang CN-nya sama: langsung ikut lagi',dekat(a.s.q,615)&&!a.s.kabar&&a.b.cn.every(v=>v===80),a);
  await pg.evaluate(()=>ubah('iCN','79'));await jadiLama(pg,{'#iCN':'88.9'});await pg.ulang();
  const b=await pg.evaluate(()=>st());cek('pekerjaan versi lama yang CN-nya beda: Qp tidak diubah diam-diam, diberi tahu',dekat(b.q,615)&&b.lama===17&&b.kabar&&/hanya mengubah Qp DAS utuh/.test(b.ket),b);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const b2=await pg.evaluate(()=>st());cek('pemberitahuan tetap ada sampai pengguna memilih',b2.kabar&&b2.lama===17&&dekat(b2.q,615),b2);
  const c=await pg.evaluate(async()=>{document.querySelector('#out [data-cnlama="1"]').click();await jeda();await HidroProyek.save();return st()});cek('Samakan CN: Qp 890,9 m³/s, pemberitahuan hilang',dekat(c.q,890.93)&&!c.kabar&&c.ed===0,c);
  await pg.ulang();const d=await pg.evaluate(()=>st());cek('sesudah Samakan CN dan dibuka lagi tetap 890,9',dekat(d.q,890.93)&&!d.kabar&&d.ed===0,d)})();

 const pertahan=(async()=>{const pg=await buka('id',{viewport:{width:360,height:780},isMobile:true,hasTouch:true});await pg.evaluate(()=>ubah('iCN','79'));await jadiLama(pg,{'#iCN':'88.9'});await pg.ulang();
  const c=await pg.evaluate(async()=>{document.querySelector('#out [data-cnlama="0"]').click();await jeda();await HidroProyek.save();return st()});await pg.ulang();const d=await pg.evaluate(()=>st());
  cek('Pertahankan: Qp tetap 615,0 dan tidak ditanya lagi',dekat(c.q,615)&&!c.kabar&&dekat(d.q,615)&&!d.kabar&&d.ed===17,{c,d});
  const m=await pg.evaluate(async()=>{document.getElementById('sbreset').click();await jeda();const s=CNC;CNC={slope:false,both:true,tot:{cn:80.2},cmb:[],subs:PG.polys.map(p=>({name:p.name,cn:80.2}))};const pr=cnCompute;window.cnCompute=()=>CNC;await ubah('iCN','70');const r=st();tab(+document.getElementById('sdcn').closest('[id^=p]').id.slice(1));for(let d=document.getElementById('cnket');d;d=d.parentElement)if(d.tagName==='DETAILS')d.open=true;{const c=document.getElementById('sdcn');if(c.classList.contains('min'))c.querySelector('h2').click()}await jeda();const k=document.getElementById('cnket'),K=k.getBoundingClientRect(),F=k.closest('.fld');r.tumpuk=!(K.height>0)||[...F.querySelectorAll('input,label')].concat([...F.parentNode.children].filter(x=>x!==F)).some(x=>{const b=x.getBoundingClientRect();return b.height&&b.top<K.bottom-1&&b.bottom>K.top+1&&b.left<K.right&&b.right>K.left});const w=document.createRange();w.setStart(k.parentNode,0);w.setEndBefore(k);r.tumpuk=r.tumpuk||w.getBoundingClientRect().bottom>K.top+2;window.cnCompute=pr;CNC=s;return r});
  cek('HP 360 px: keterangan CN tampil dan tidak menumpuk teks lain',m.tumpuk===false,m.tumpuk);
  cek('CN dari peta: dipakai Qp desain, keterangan tampil di isian CN DAS',m.cn.every(v=>v===80.2)&&/hanya mengubah Qp DAS utuh/.test(m.ket),m)})();

 const bahasa=Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);const t=await pg.evaluate(async()=>{SB.rows.forEach(r=>{r.CN=79;r.cnEd=r.cnLama=true});calc();await jeda(1500);const a=document.querySelector('#out .cnlama').textContent+document.getElementById('cnket').textContent;SB.rows.forEach((r,i)=>{r.cnLama=false;r.cnEd=i<2});calc();await jeda(1500);return a+document.getElementById('cnket').textContent});
  cek('pemberitahuan dan keterangan diterjemahkan: '+b,!/tidak|Nilai|Samakan|Pertahankan|hanya|dipakai/.test(t),t)}));
 await Promise.all([ikut,lama,pertahan,bahasa]);
 cek('tidak ada galat JavaScript',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
