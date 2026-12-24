// Uji mengisi angka berurutan dengan ketukan dan ketikan sungguhan (HP 360 px dan laptop): kotak yang diketuk tetap mendapat kursor, ketikannya
// tersimpan, dan kotaknya tidak berpindah di layar walau kartunya digambar ulang. Kartu: ARF 4.6, 3.3, 3.4, 5.1, 6.4, 6.6, 6.7, 9.1, 9.2.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_jaga_isian.js
const {chromium}=require('playwright');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html',LAMBAT=+process.env.CPU||1;
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const KASUS=(k=>k.filter(x=>(process.env.HANYA||x[0]).split(',').some(h=>x[0].startsWith(h))))([['4.6 ARF per kala ulang',1,'#arfbox',['#arft1','#arft2','#arft3'],['0.95','0.93','0.91']],['3.3 Parameter DAS',6,'#sbbox',['[data-sb="0"][data-k="L"]','[data-sb="1"][data-k="L"]','[data-sb="2"][data-k="L"]'],['14','15','16']],
 ['3.4 grid sel',6,'#pgc',['#pgc','#pgc'],['0.2','0.1']],['5.1 pola empiris',2,'#tpiet',['#tpiet','#tppmin'],null],['6.4 Se',11,'#pmse',['#pmse','#pmsep'],['0.4','0.9']],['6.6 indeks phi',11,'#khphi',['#khphi','#khphi'],['5','6']],
 ['6.7 rumus lama',11,'#sna',['#sna','#snlk'],null],['9.1 iklim',10,'#dalat',['#dalat','#daz'],null],['9.2 Mock',10,'#dam',['#dam','#dai'],null]]);
(async()=>{const br=await chromium.launch();
 await Promise.all([['HP 360',{viewport:{width:360,height:640},isMobile:true,hasTouch:true}],['laptop',{viewport:{width:1300,height:800}}]].map(async([nm,o])=>{const c=await br.newContext(o),err=[],H=[];
  await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t))});
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(URL_);await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await p.waitForTimeout(1500);
  if(LAMBAT>1)await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:LAMBAT});
  const ketuk=async s=>o.hasTouch?p.tap(s):p.click(s);
  for(const [n,tab,kt,ids,v] of KASUS){try{
   const v0=await p.evaluate(async({tab,kt,ids})=>{document.querySelector(`#nv button[data-i="${tab}"]`).click();await jeda(500);if(kt==='#arfbox'){const s=document.getElementById('arfm');s.value='mant';s.dispatchEvent(new Event('change',{bubbles:true}));await jeda(900)}
    let q=document.querySelector(kt);const k=q.closest('.cc'),id=k.querySelector('h2').dataset.k;if(k.classList.contains('min')){k.querySelector('.ccb').click();await jeda(500)}q=document.querySelector(kt);for(let d=q.closest('details');d;d=d.parentElement.closest('details'))d.open=true;await jeda(300);
    const e=document.querySelector(ids[0]);if(!e||!e.offsetParent)return null;e.scrollIntoView({block:'center'});await jeda(400);return ids.map(s=>document.querySelector(s).value)},{tab,kt,ids});
   if(!v0){H.push([n,'tidak tampak']);continue}
   const isi=v||v0.map(x=>String(+(+x*1.05).toFixed(3))),R=[];
   for(let i=0;i<ids.length;i++){await p.evaluate(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();if(r.top<150||r.bottom>innerHeight-120)e.scrollIntoView({block:'center'})},ids[i]);await p.waitForTimeout(100);await p.evaluate(s=>{window.G=[];const y=document.querySelector(s).getBoundingClientRect().top;window.REK=true;// diukur sesudah layar digambar; pergeseran dihitung bila masih ada pada ukuran berikutnya, sebab ukuran tunggal bisa jatuh di antara
     // perubahan kartu dan koreksi yang terjadi sebelum gambar berikutnya
     const f=()=>{if(!REK)return;const m=new MessageChannel();m.port1.onmessage=()=>{const e=document.querySelector(s);G.push(e&&e.offsetParent?Math.abs(e.getBoundingClientRect().top-y):999);requestAnimationFrame(f)};m.port2.postMessage(0)};requestAnimationFrame(f)},ids[i]);
    await ketuk(ids[i]);await p.waitForTimeout(250*LAMBAT);const f=await p.evaluate(s=>document.activeElement===document.querySelector(s),ids[i]);await p.keyboard.press('Control+A');await p.keyboard.type(isi[i],{delay:50});await p.waitForTimeout(700*LAMBAT);
    R.push({f,g:await p.evaluate(()=>{REK=false;return Math.round(Math.max(0,...G.slice(1).map((v,i)=>Math.min(v,G[i]))))})})}
   await p.keyboard.press('Tab');await p.waitForTimeout(900*LAMBAT);const v1=await p.evaluate(ids=>ids.map(s=>document.querySelector(s).value),ids),sama=[...new Set(ids)].every(s=>+v1[ids.lastIndexOf(s)]===+isi[ids.lastIndexOf(s)]);
   if(!sama||R.some(r=>!r.f||r.g>6))H.push([n,R,isi,v1])}catch(e){H.push([n,e.message.slice(0,150)])}}
  console.log(nm+(LAMBAT>1?` CPU ${LAMBAT}x`:''));for(const [n] of KASUS)cek(n+': kursor pindah, angka tersimpan, kotak tidak bergeser',!H.some(h=>h[0]===n),H.find(h=>h[0]===n));
  cek('halaman bisa digulir pengguna dan tinggi halaman tidak tertahan',await p.evaluate(async()=>{await jeda(900);return !document.querySelector('main').style.minHeight}));cek('tanpa galat',!err.length,err)}));
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
