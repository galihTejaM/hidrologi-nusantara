// Uji membuka pekerjaan: tidak ada kartu yang menggambar dirinya terus-menerus saat halaman diam (pernah membuat setiap
// tahap pemulihan menunggu batas 15 detik), dan semua isian per sub-DAS kembali sama dengan angka hasil yang sama.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_buka_pekerjaan.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true}),err=[];
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');
  // lama layar "Sedang memproses data" = selama html.restoring terpasang
  window.__buka={a:0,b:0};new MutationObserver(()=>{const r=document.documentElement.classList.contains('restoring');if(r&&!__buka.a)__buka.a=performance.now();if(!r&&__buka.a&&!__buka.b)__buka.b=performance.now()}).observe(document,{attributes:true,subtree:true,attributeFilter:['class']})});
 const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
 const siap=()=>pg.waitForFunction(()=>{const k=document.documentElement.classList,sibuk=typeof LAST==='undefined'||!LAST||!LAST.sd||!window.HidroProyek||!HidroProyek.current()||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');
  if(sibuk){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2500},null,{timeout:120000,polling:100});
 // banyaknya gambar ulang tiap kartu selama halaman dibiarkan diam 4 detik
 const diam=()=>pg.evaluate(()=>new Promise(r=>{const n={};const o=new MutationObserver(l=>l.forEach(m=>{const k=m.target.closest('.card[id],section[id]');if(k)n[k.id]=(n[k.id]||0)+1}));o.observe(document.querySelector('main'),{childList:true,subtree:true,characterData:true});setTimeout(()=>{o.disconnect();r(n)},4000)}));
 const keadaan=()=>pg.evaluate(()=>{const isian=HidroProyek.snapshot(),sb={};Object.keys(isian).filter(k=>/[|&]sb=\d+/.test(k)).forEach(k=>sb[k]=isian[k]);return{isian,sb,q:[LAST.mS,LAST.mN,LAST.mI,LAST.mK]}});
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.create,null,{timeout:90000});
 await Promise.all([pg.waitForNavigation({timeout:60000}),pg.evaluate(()=>HidroProyek.create({name:'Uji buka',meta:{data:'contoh'}}))]);await siap();
 const q0=(await keadaan()).q;
 console.log('1. Halaman diam, tab 6 belum pernah dibuka');
 const d1=await diam();cek('tidak ada kartu yang digambar ulang',!Object.keys(d1).length,d1);
 console.log('2. Isian tiap sub-DAS diubah, disimpan, lalu dibuka lagi');
 await pg.evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms)),n=SB.rows.length;
  for(let i=0;i<n;i++)for(const [k,f] of [['L',1.1],['Lc',0.9],['S',1.2]]){const e=document.querySelector(`#sbbox [data-sb="${i}"][data-k="${k}"]`);e.value=String(+(+e.value*f+0.001*i).toFixed(5));e.dispatchEvent(new Event('change',{bubbles:true}));await sl(20)}
  await sl(1500);await HidroProyek.save()});
 const A=await keadaan();cek('ubahan sub-DAS mengubah Qp',Math.abs(A.q[0]-q0[0])>1,{q0,q:A.q});
 await pg.reload();await siap();const B=await keadaan();
 cek(`${Object.keys(A.sb).length} isian sub-DAS kembali sama`,Object.keys(A.sb).length>=6&&JSON.stringify(A.sb)===JSON.stringify(B.sb),{A:A.sb,B:B.sb});
 const beda=Object.keys(A.isian).filter(k=>String(A.isian[k])!==String(B.isian[k]));cek('semua isian lain kembali sama',!beda.length,beda.slice(0,10));
 cek('Qp SCS, Snyder, ITB, Nakayasu sama persis',JSON.stringify(A.q)===JSON.stringify(B.q),{A:A.q,B:B.q});
 const d2=await diam();cek('sesudah dibuka lagi tidak ada kartu yang digambar ulang',!Object.keys(d2).length,d2);
 const t=await pg.evaluate(()=>__buka.b-__buka.a);console.log(`  (layar memuat ${(t/1000).toFixed(1)} dtk)`);
 cek('tidak ada galat JavaScript',!err.length,err);
 console.log(`\nBuka pekerjaan: ${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
