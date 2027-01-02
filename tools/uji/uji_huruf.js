// Uji huruf aplikasi (Plus Jakarta Sans, app.css): dipakai teks, tombol, isian, tabel, dan grafik di Original dan Timbul; spasi kata cukup;
// tab tidak meluap ke samping; teks menu bawah dan menu kiri utuh; Mandarin dan Jepang tetap terbaca (huruf perangkat); Qp tetap 518,9 m³/s.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_huruf.js   (GAMBAR=folder menyimpan tangkapan layar)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
const GB=process.env.GAMBAR,HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},LP={viewport:{width:1366,height:820}};
const KASUS=[['HP',HP,'id','cerah','original'],['HP',HP,'id','gelap','timbul'],['HP',HP,'en','cerah','timbul'],['HP',HP,'zh','gelap','original'],['HP',HP,'ja','cerah','original'],['laptop',LP,'id','cerah','original'],['laptop',LP,'ja','gelap','timbul']];
(async()=>{const br=await chromium.launch(),err=[];
 for(const [nm,opsi,bhs,tema,gaya] of KASUS){const K=`${nm} ${bhs} ${tema} ${gaya}`,c=await br.newContext(opsi);
  await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,t,g])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-tema',t);localStorage.setItem('hidro-gaya',g);sessionStorage.setItem('hidro-contoh','1')},[bhs,tema,gaya]);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto('http://127.0.0.1:8790/index.html');
  await p.waitForFunction(()=>!document.getElementById('boot')&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await p.evaluate(()=>document.fonts.ready);await sleep(800);
  cek(`${K}: Qp SCS 518,9 m³/s`,await p.evaluate(()=>Math.abs(LAST.mS-518.9367906184626)<1e-6));
  const r=await p.evaluate(async()=>{const jeda=t=>new Promise(r=>setTimeout(r,t)),L=[],P=[],F=new Set(),S=new Set();let n=0;
   for(const b of document.querySelectorAll('#nv button')){b.click();await jeda(350);const s=document.getElementById('p'+b.dataset.i);s.querySelectorAll('.cc.min>h2').forEach(h=>h.parentElement.classList.remove('min'));await jeda(150);
    const w=document.documentElement.scrollWidth-document.documentElement.clientWidth;if(w>0)L.push([b.dataset.i,w]);
    s.querySelectorAll('h2,p,.sub,button,.btn,input:not([type=checkbox]):not([type=radio]),select,td,th,label,svg.ch text').forEach(e=>{if(!e.getClientRects().length||(e.tagName==='BUTTON'&&!e.textContent.trim()))return;n++;const c=getComputedStyle(e);if(!/^"?Plus Jakarta Sans/.test(c.fontFamily)&&!/monospace/.test(c.fontFamily))F.add(e.tagName+'.'+(e.className.baseVal??e.className)+' '+c.fontFamily.slice(0,40));const k=parseFloat(c.wordSpacing)/parseFloat(c.fontSize);if(!/monospace/.test(c.fontFamily)&&(k<.03||k>.17))S.add(e.tagName+'.'+(e.className.baseVal??e.className)+' '+c.wordSpacing)});
    s.querySelectorAll('button,.btn').forEach(e=>{if(e.offsetWidth>30&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).textOverflow!=='ellipsis')P.push([b.dataset.i,e.textContent.trim().slice(0,30),e.scrollWidth-e.clientWidth])})}
   const M=[],utuh=u=>document.querySelectorAll('#bnav button>span,#nv button span').forEach(e=>{const q=document.createRange();q.selectNodeContents(e);if(e.offsetWidth&&q.getBoundingClientRect().width>e.getBoundingClientRect().width+.5)M.push(u+' '+e.textContent)});
   for(const z of ['','fz1','fz2']){if(z)document.documentElement.classList.add(z);for(const b of document.querySelectorAll('#bnav button[data-tab]')){b.click();await jeda(120);utuh(z+' '+b.textContent.trim())}if(z)document.documentElement.classList.remove(z)}
   return{n,F:[...F],S:[...S],L,P,M,muat:[400,600,700].filter(w=>!document.fonts.check(w+' 15px "Plus Jakarta Sans"'))}});
  cek(`${K}: ${r.n} unsur memakai huruf aplikasi`,r.n>300&&!r.F.length,r.F);cek(`${K}: spasi kata longgar`,!r.S.length,r.S);cek(`${K}: berkas huruf termuat`,!r.muat.length,r.muat);
  cek(`${K}: 12 tab tidak meluap`,!r.L.length,r.L);cek(`${K}: teks tombol muat`,!r.P.length,r.P);cek(`${K}: teks menu bawah dan menu kiri utuh`,!r.M.length,r.M);
  if(GB)for(const t of [2,1]){await p.evaluate(t=>{document.querySelector(`#nv button[data-i="${t}"]`).click()},t);await sleep(900);await p.evaluate(t=>{const k=document.getElementById(t===2?'qabox':'hrbox');k.classList.remove('min');k.scrollIntoView();scrollBy(0,-70)},t);await sleep(500);await p.screenshot({path:`${GB}/huruf_${nm}_${bhs}_${tema}_${gaya}_${t}.png`})}
  await c.close()}
 cek('tanpa galat halaman',!err.length,err);await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
