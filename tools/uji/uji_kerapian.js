// Uji kerapian tabel dan tombol di 12 tab, laptop dan HP 360 px: isi tabel di tengah (kolom nama dan kalimat panjang rata kiri), satu perataan
// tiap kolom, angka di kotak isian tidak terpotong, tinggi tombol .btn sebaris sama, halaman tidak bergeser, dan Qp tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_kerapian.js
const {chromium}=require('playwright');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
(async()=>{const br=await chromium.launch();
 await Promise.all([['laptop',{viewport:{width:1300,height:900}}],['HP 360',{viewport:{width:360,height:780},isMobile:true,hasTouch:true}]].map(async([nm,o])=>{const c=await br.newContext(o),err=[];
  await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t))});
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(URL_);await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await p.waitForTimeout(1500);
  const q0=await p.evaluate(()=>[LAST.mS,LAST.lump.mS]),S={isi:[],campur:[],potong:[],tombol:[],geser:[],n:0};
  for(let i=0;i<12;i++){await p.evaluate(i=>document.querySelector(`#nv button[data-i="${i}"]`).click(),i).catch(()=>{});await p.waitForTimeout(500);
   const r=await p.evaluate(async()=>{const o={isi:[],campur:[],potong:[],tombol:[],n:0,geser:0},ada=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
    const ukur=akar=>{akar.querySelectorAll('details').forEach(d=>d.open=true);const kt=(akar.querySelector('h2')||{}).textContent||'';
     akar.querySelectorAll('table:not(.ntt)').forEach(t=>{if(!ada(t))return;o.n++;const kv=t.classList.contains('tkv')&&innerWidth<=560;if(kv)return;const kol={};
      [...t.rows].forEach(b=>[...b.cells].forEach(c=>{if(!ada(c)||!c.textContent.trim()&&!c.children.length)return;const a=getComputedStyle(c).textAlign,s=c.getAttribute('style')||'',kal=/white-space:normal/.test(s)&&/text-align:left/.test(s);if(c.cellIndex&&!kal&&a!=='center')o.isi.push([kt,c.textContent.trim().slice(0,30),a]);
       if(c.cellIndex&&c.tagName==='TD'&&c.colSpan===1&&b.cells.length===t.rows[0].cells.length)(kol[c.cellIndex]=kol[c.cellIndex]||new Set).add(a)}));if(Object.values(kol).some(s=>s.size>1))o.campur.push(kt)});
     akar.querySelectorAll('table input:not([type=checkbox]):not([type=radio])').forEach(e=>{if(ada(e)&&e.scrollWidth>e.clientWidth+1)o.potong.push([kt,e.dataset.k||e.id,e.value,e.clientWidth,e.scrollWidth])});
     const G=new Map;akar.querySelectorAll('.btn').forEach(b=>{if(ada(b)&&!b.closest('table')){const l=G.get(b.parentElement)||[];l.push(b.getBoundingClientRect());G.set(b.parentElement,l)}});G.forEach((R,e)=>R.forEach((a,i)=>R.slice(i+1).forEach(b=>{if(Math.abs(a.top-b.top)<a.height*.6&&Math.abs(a.height-b.height)>.6)o.tombol.push([kt,e.textContent.trim().slice(0,50),a.height,b.height])})))};
    const K=[...document.querySelectorAll('main .ccb')].filter(b=>ada(b.closest('.card')));for(const b of K){const k=b.closest('.card');if(b.getAttribute('aria-expanded')==='false'){b.click();await jeda(250)}ukur(k);o.geser=Math.max(o.geser,document.documentElement.scrollWidth-innerWidth)}
    [...document.querySelectorAll('main section > .card')].filter(k=>ada(k)&&!k.querySelector('.ccb')).forEach(ukur);return o});
   S.n+=r.n;['isi','campur','potong','tombol'].forEach(k=>S[k].push(...r[k].map(x=>[i+1].concat(x))));if(r.geser>1)S.geser.push([i+1,r.geser])}
  console.log(nm);cek(`${S.n} tabel: isi dan judul kolom di tengah`,S.n>30&&!S.isi.length,S.isi);cek('satu perataan tiap kolom',!S.campur.length,S.campur);cek('angka di kotak isian tidak terpotong',!S.potong.length,S.potong);
  cek('tinggi tombol sebaris sama',!S.tombol.length,S.tombol);cek('halaman tidak bergeser ke samping',!S.geser.length,S.geser);
  cek('Qp tetap 518,9 dan 636,7; tanpa galat',!err.length&&Math.abs(q0[0]-518.9)<.05&&Math.abs(q0[1]-636.7)<.05&&JSON.stringify(await p.evaluate(()=>[LAST.mS,LAST.lump.mS]))===JSON.stringify(q0),[q0,err])}));
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
