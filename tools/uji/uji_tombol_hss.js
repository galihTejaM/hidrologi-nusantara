// Uji tombol pilihan hidrograf tab 5 (gaya Timbul, tampilan-gaya.js): nama pendek yang sama di 4 bahasa, satu baris, muat di dalam tombol
// pada HP 360 px dan laptop, cerah dan gelap, untuk tiap pilihan aktif; Qp tetap 518,9 m³/s. Gaya Original tetap memakai nama lengkap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_tombol_hss.js   (GAMBAR=folder menyimpan tangkapan layar)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,800))}};
const GB=process.env.GAMBAR,LEBAR={HP:{viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},laptop:{viewport:{width:1366,height:820}}};
const LENGKAP={id:['HSS SCS','HSS Snyder','HSS ITB-#','HSS Nakayasu'],en:['SCS unit hydrograph','Snyder unit hydrograph','ITB-# unit hydrograph','Nakayasu unit hydrograph'],zh:['SCS 单位线','Snyder 单位线','ITB-# 单位线','Nakayasu 单位线'],ja:['SCS 単位図','Snyder 単位図','ITB-# 単位図','中安単位図']};
(async()=>{const br=await chromium.launch(),err=[];
 for(const [nm,opsi] of Object.entries(LEBAR))for(const [bhs,penuh] of Object.entries(LENGKAP)){const gelap=['en','ja'].includes(bhs)===(nm==='HP'),c=await br.newContext(opsi);
  await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,t])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-tema',t);localStorage.setItem('hidro-gaya','timbul');sessionStorage.setItem('hidro-contoh','1')},[bhs,gelap?'gelap':'cerah']);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto('http://127.0.0.1:8790/index.html');
  await p.waitForFunction(()=>!document.getElementById('boot')&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(1200);
  await p.evaluate(()=>document.querySelector('#nv button[data-i="2"]').click());await p.waitForSelector('.gyseg button');await sleep(900);
  const ukur=()=>p.evaluate(()=>{const s=document.querySelector('.gyseg'),S=s.getBoundingClientRect();return{itb:LAST.itV||'1',opsi:[...document.querySelectorAll('#hssp option')].map(o=>o.textContent),label:s.getAttribute('aria-label'),meluap:document.documentElement.scrollWidth-document.documentElement.clientWidth,qp:LAST.mS,
   B:[...s.querySelectorAll('button')].map(b=>{const g=document.createRange();g.selectNodeContents(b);const t=g.getBoundingClientRect(),r=b.getBoundingClientRect();return{t:b.textContent,baris:new Set([...g.getClientRects()].map(a=>Math.round(a.top))).size,kiri:t.left-r.left,kanan:r.right-t.right,tinggi:r.height,dalam:r.left>=S.left&&r.right<=S.right+.5}})}});
  const rapi=u=>u.meluap<=0&&u.B.every(b=>b.baris===1&&b.kiri>=2&&b.kanan>=2&&b.dalam&&b.tinggi>=44&&b.tinggi<=48);
  const u=await ukur(),nama=['SCS','Snyder','ITB-'+u.itb,'Nakayasu'],tanda=`${bhs} ${nm}${gelap?' gelap':' cerah'}`;
  cek(`${tanda}: nama pendek yang sama`,u.B.map(b=>b.t).join()===nama.join(),u.B);
  const X=[];for(const k of ['N','I','K']){await p.click(`[data-gyhss="${k}"]`);await sleep(1500);const a=await ukur();if(!rapi(a)||a.B.map(b=>b.t).join()!==nama.join())X.push([k,a.B,a.meluap])}
  cek(`${tanda}: satu baris dan muat di tombol untuk tiap pilihan`,rapi(u)&&!X.length,rapi(u)?X:u);
  cek(`${tanda}: Qp SCS tetap 518,9 m³/s`,Math.abs(u.qp-518.9)<.05,u.qp);
  if(GB)await p.screenshot({path:`${GB}/tombol_hss_${bhs}_${nm}.png`});
  await p.evaluate(()=>HidroGaya.set('original'));await sleep(300);const o=await p.evaluate(()=>{const h=document.getElementById('hssp');return{t:[...h.options].map(x=>x.textContent),tampil:h.offsetHeight>0}});
  cek(`${tanda}: Original tetap daftar pilihan bernama lengkap`,o.tampil&&o.t.join()===penuh.join().replace('#',u.itb),o);await c.close()}
 cek('tanpa galat halaman',!err.length,err);await br.close();console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
