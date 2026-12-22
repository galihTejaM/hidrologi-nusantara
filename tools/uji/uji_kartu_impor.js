// Uji kartu 1.1 Impor data (Des 2026): baris status "berhasil" (kelas .ok) tidak boleh mendapat ikon ::before milik kotak pesan .ok,
// yang dulu menjadi kolom grid tambahan sehingga teks pecah satu kata per baris di HP. Juga kotak status .hubt di tab lain.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_kartu_impor.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,500))}};
(async()=>{const br=await chromium.launch();
 for(const [w,bhs,fz] of [[360,'id',''],[412,'en','fz2'],[360,'ja','fz1'],[1280,'en','']]){const mob=w<700;
  const c=await br.newContext({viewport:{width:w,height:900},isMobile:mob,hasTouch:mob});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/tile\.openstreetmap|arcgisonline|tiles\.maps\.eox/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},bhs);
  const pg=await c.newPage();await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2000);
  await pg.evaluate(()=>document.querySelector('#nv button[data-i="0"]').click());await sleep(1200);
  await pg.evaluate(z=>{PG.dem={name:'dem-global_DAS Way Apu.asc',nx:467,ny:378};hubRender();if(z)document.documentElement.classList.add(z)},fz);await sleep(1200);
  const r=await pg.evaluate(()=>{const row=document.querySelector('#hub .hubr[data-hub=dem]'),i=row.querySelector('.hubi').getBoundingClientRect(),m=row.querySelector('.hubm').getBoundingClientRect(),b=row.getBoundingClientRect();
   const tag=document.createElement('div');tag.innerHTML=hubTag('dem');document.body.appendChild(tag);const tb=getComputedStyle(tag.firstChild,'::before').content;tag.remove();
   return{before:getComputedStyle(row,'::before').content,tb,ikonKiri:i.left<m.left,lebarTeks:m.width/b.width,sebaris:Math.abs(i.top-m.top)<12,
    kata:[...row.querySelectorAll('.hubm *')].filter(e=>e.children.length===0&&e.textContent.trim().length>3).every(e=>e.getBoundingClientRect().height<120),
    terjemah:document.querySelector('#hub .hubr[data-hub=dem] .hubd').textContent}});
  const L=`${w}px ${bhs}${fz?' '+fz:''}`;
  cek(L+': baris DEM berhasil tanpa ikon ::before',r.before==='none'&&r.tb==='none',r);
  cek(L+': ikon di kiri, judul sebaris dengan ikon',r.ikonKiri&&r.sebaris,r);
  cek(L+': kolom teks ≥ 60% lebar kartu, tidak pecah per kata',r.lebarTeks>=.6&&r.kata,r);
  cek(L+': rincian sel ikut diterjemahkan',bhs==='id'?r.terjemah==='467 × 378 sel':!/sel$/.test(r.terjemah),r.terjemah);
  await c.close()}
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
