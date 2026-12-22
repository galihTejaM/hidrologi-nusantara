// Uji kursor grafik (Des 2026): batang/titik yang disorot, isi tooltip, dan letak kotak tooltip harus sesuai posisi
// kursor/sentuhan pada SEMUA grafik interaktif (svg.ch) di semua tab, di laptop dan HP, juga setelah ubah ukuran
// jendela, gulir, dan perbesaran huruf (html.fz2). Kebenaran diambil dari geometri hasil render (garis sorot
// dipindah ke tiap titik lalu dibaca getBoundingClientRect), bukan dari rumus yang sama dengan kode aplikasi.
// Penyebab bug lama: koordinat x = (clientX-left)/lebarKotak*lebarViewBox, padahal di layar lebar desktop.css
// membatasi tinggi grafik (max-height) sehingga gambar di-letterbox di tengah kotak → tahun bergeser 2–4 batang.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_kursor_grafik.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const U='http://127.0.0.1:8790/index.html';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const TABS=[0,4,6,1,2,11,8,9,10,7,3,5];const ARG=process.argv.slice(2);
const KV1='Jam Hujan Debit\n'+Array.from({length:30},(_,i)=>`${i+1}\t${i<6?[5,12,25,18,8,3][i]:0}\t${(20+300*Math.exp(-Math.pow((i-9)/4,2))).toFixed(1)}`).join('\n');
const QFT='Tahun Debit\n'+Array.from({length:15},(_,i)=>`${2005+i}\t${(250+90*Math.sin(i*1.7)+i*4).toFixed(0)}`).join('\n');
const RVT='Elevasi Tampungan\n'+Array.from({length:8},(_,i)=>`${100+i*2}\t${(i*i*0.4).toFixed(2)}`).join('\n');
(async()=>{const br=await chromium.launch();const err=[];
 const buka=async(opt)=>{const c=await br.newContext(opt);await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/tile\.openstreetmap|arcgisonline|tile\./,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto(U);
  await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(1500);
  // data contoh untuk tab kalibrasi, analisis frekuensi debit, dan penelusuran waduk agar grafiknya muncul
  await pg.evaluate(([a,b,d])=>{tab(8);for(const [id,v] of [['kv1',a],['qft',b],['rvtab',d]]){const t=document.getElementById(id);if(t){t.value=v;t.dispatchEvent(new Event('change',{bubbles:true}))}}},[KV1,QFT,RVT]);await sleep(1500);
  return {c,pg}};
 const bukaTab=async(pg,t)=>{await pg.evaluate(p=>{const b=document.querySelector(`#nv button[data-i="${p}"],#bnav button[data-i="${p}"]`);if(b&&b.offsetParent)b.click();else tab(p)},t);await sleep(900);
  await pg.evaluate(p=>{document.querySelectorAll(`#p${p} .cc.min>h2`).forEach(h=>h.click());document.querySelectorAll(`#p${p} details`).forEach(d=>d.open=true)},t);await sleep(500)};
 // uji satu grafik: kembalikan daftar kesalahan
 const ujiGrafik=async(pg,k,sentuh)=>{
  const info=await pg.evaluate(k=>{const sv=[...document.querySelectorAll('main section:not(.hid) svg.ch')].filter(s=>CHD[s.dataset.id]&&s.getBoundingClientRect().width>50)[k];if(!sv)return null;
   sv.scrollIntoView({block:'center'});const d=CHD[sv.dataset.id],xh=sv.querySelector('.xh'),n=d.px.length,idx=[...new Set(Array.from({length:Math.min(n,9)},(_,j)=>Math.round(j*(n-1)/Math.max(1,Math.min(n,9)-1))))];
   const S=d.px.map(p=>{xh.setAttribute('x1',p);xh.setAttribute('x2',p);const r=xh.getBoundingClientRect();return r.left+r.width/2});xh.setAttribute('opacity',0);
   const r=sv.getBoundingClientRect(),lbl=(sv.getAttribute('aria-label')||sv.dataset.id).slice(0,48);return {id:sv.dataset.id,lbl,S,idx,y:r.top+r.height*0.45,box:[r.left,r.right]}},k);
  if(!info)return null;await sleep(250);const salah=[];
  for(const i of info.idx){const S=info.S;let x=S[i];
   // geser sedikit ke arah titik tetangga (masih lebih dekat ke titik i)
   const nb=S[i+1]!==undefined?S[i+1]:S[i-1];if(nb!==undefined)x+=(nb-S[i])*0.3;
   if(x<info.box[0]+1||x>info.box[1]-1)x=S[i];
   if(sentuh)await pg.touchscreen.tap(x,info.y);else await pg.mouse.move(x,info.y,{steps:2});await sleep(60);
   const h=await pg.evaluate(([id,i,x,y])=>{const sv=document.querySelector(`svg.ch[data-id="${id}"]`),tp=document.getElementById('tip'),xh=sv.querySelector('.xh'),r=xh.getBoundingClientRect(),t=tp.getBoundingClientRect();
    const el=document.elementFromPoint(x,y);return {di:!!(el&&el.closest('svg.ch')===sv),tampil:tp.style.display==='block',isi:tp.innerHTML===CHD[id].tip[i],tipTeks:(tp.querySelector('b')||{}).textContent,harus:CHD[id].tip[i].replace(/<[^>]+>/g,' ').trim().slice(0,30),sorot:r.left+r.width/2,op:+xh.getAttribute('opacity'),kotak:[t.left,t.right,t.top,t.bottom],vw:innerWidth,vh:innerHeight}},[info.id,i,x,info.y]);
   if(!h.di)continue; // titik tertutup elemen lain (mis. menu melayang) → tidak bisa disentuh pengguna juga
   // kotak di samping kursor (kanan, atau kiri bila mepet tepi); di HP sempit kotak 230 px tidak muat di kedua sisi,
   // maka boleh menempel tepi layar asalkan seluruhnya di ATAS jari/kursor sehingga tidak menutupi titik yang disentuh
   const lebar=h.kotak[1]-h.kotak[0],muat=x+14+lebar<=h.vw-8||x-14-lebar>=8,dekat=muat?Math.min(Math.abs(h.kotak[0]-(x+14)),Math.abs(h.kotak[1]-(x-14))):(h.kotak[3]<=info.y-10&&h.kotak[0]>=8?0:99);
   if(!h.tampil||!h.isi||Math.abs(h.sorot-info.S[i])>1.5||!(h.op>0)||dekat>2||h.kotak[0]<0||h.kotak[1]>h.vw||h.kotak[2]<0||h.kotak[3]>info.y+2)
    salah.push({i,x:Math.round(x),tip:h.tipTeks,harus:h.harus,sorot:Math.round(h.sorot),titik:Math.round(info.S[i]),dekat:Math.round(dekat),kotak:h.kotak.map(Math.round)})}
  return {lbl:info.lbl,n:info.idx.length,salah}};
 const semuaTab=async(pg,judul,sentuh,tabs=TABS)=>{let total=0,bad=[];for(const t of tabs){await bukaTab(pg,t);
   const m=await pg.evaluate(()=>[...document.querySelectorAll('main section:not(.hid) svg.ch')].filter(s=>CHD[s.dataset.id]&&s.getBoundingClientRect().width>50).length);
   for(let k=0;k<m;k++){const r=await ujiGrafik(pg,k,sentuh);if(!r)continue;total++;if(r.salah.length)bad.push({tab:t,grafik:r.lbl,salah:r.salah.slice(0,3)})}}
  if(bad.length)console.log('    grafik meleset: '+bad.map(b=>`[tab ${b.tab}] ${b.grafik}`).join('; '));
  cek(`${judul}: ${total} grafik interaktif, sorotan + tooltip + letak kotak sesuai kursor`,total>=15&&bad.length===0,bad.length?bad:total);return total};
 console.log('1. Laptop 1440x900 (mouse)');{const {c,pg}=await buka({viewport:{width:1440,height:900}});
  await semuaTab(pg,'1440 px',false);
  console.log('2. Ubah ukuran jendela 1440 → 1180 → 1920 tanpa muat ulang');
  for(const W of [1180,1920]){await pg.setViewportSize({width:W,height:1000});await sleep(700);await semuaTab(pg,`setelah resize ${W} px`,false,[0,1,2])}
  console.log('3. Huruf besar (Setelan ukuran huruf: html.fz2, CSS zoom)');
  await pg.evaluate(()=>document.documentElement.classList.add('fz2'));await sleep(500);await semuaTab(pg,'1920 px + huruf besar',false,[0,1,2]);
  await pg.evaluate(()=>document.documentElement.classList.remove('fz2'));
  console.log('4. Gulir halaman lalu arahkan kursor lagi');{await bukaTab(pg,1);
   const r=await pg.evaluate(()=>{const sv=[...document.querySelectorAll('#p1 svg.ch')].filter(s=>CHD[s.dataset.id])[0];sv.scrollIntoView({block:'start'});window.scrollBy(0,-123);return sv.dataset.id});await sleep(300);
   const g=await pg.evaluate(id=>{const sv=document.querySelector(`svg.ch[data-id="${id}"]`),b=sv.getBoundingClientRect();return [b.left+b.width*0.7,b.top+b.height*0.45]},r);
   await pg.mouse.move(g[0],g[1]);await sleep(60);await pg.mouse.wheel(0,80);await sleep(200);
   const tersembunyi=await pg.evaluate(()=>document.getElementById('tip').style.display==='none');
   const r2=await ujiGrafik(pg,0,false);cek('tooltip disembunyikan saat halaman digulir, lalu tepat lagi setelah gulir',tersembunyi&&r2&&r2.salah.length===0,{tersembunyi,r2})}
  console.log('5. Peta sub-DAS (tab 3): zoom roda tetap berpusat di kursor');{await bukaTab(pg,6);
   const z=await pg.evaluate(()=>{const sv=document.getElementById('pgsvg');if(!sv)return 'tidak ada';sv.scrollIntoView({block:'center'});const b=sv.getBoundingClientRect();return [b.left+b.width*0.8,b.top+b.height*0.3]});
   if(z==='tidak ada')console.log('  – #pgsvg tidak ada di versi ini (peta memakai Leaflet), dilewati');
   else{const pt=()=>pg.evaluate(([x,y])=>svgXY(document.getElementById('pgsvg'),x,y),z);await pg.mouse.move(z[0],z[1]);const a=await pt();await pg.mouse.wheel(0,-100);await sleep(200);const b=await pt();cek('titik peta di bawah kursor tidak bergeser saat zoom',Math.hypot(a[0]-b[0],a[1]-b[1])<0.5,{a,b})}}
  await c.close()}
 console.log('6. HP 360x800 (sentuh)');{const {c,pg}=await buka({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await semuaTab(pg,'HP 360 px, ketuk',true);await c.close()}
 console.log('7. HP 360x800 (mouse/pena)');{const {c,pg}=await buka({viewport:{width:360,height:800}});await semuaTab(pg,'HP 360 px, kursor',false,[0,1,2]);await c.close()}
 cek('tidak ada galat JavaScript',err.length===0,err.slice(0,5));
 console.log(`\n${ok} lolos, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
