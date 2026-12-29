// Tampilan HP 360 px dan laptop 1366 px, tema terang dan gelap, data contoh Way Apu dan pekerjaan kosong (aturan C2, E2):
// tidak ada galat, halaman tidak bergeser ke samping, dan kontras teks minimal 4,5:1 (axe-core, aturan color-contrast WCAG 2.1 AA).
const fs=require('fs'),{chromium,pencatat,buka,jumlahTab,tab,sleep}=require('./bantu'),{cek,info,selesai}=pencatat(),{TMP}=require('../uji/folder');
let AXE='';try{AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')}catch(_){}
const LAYAR=[['HP 360 px',{viewport:{width:360,height:780},isMobile:true,hasTouch:true}],['laptop 1366 px',{viewport:{width:1366,height:768}}]];
(async()=>{const br=await chromium.launch(),kerja=[];
 for(const[nm,o]of LAYAR)for(const tema of['light','dark'])for(const awal of['contoh','kosong'])kerja.push(async()=>{
  const J=`${nm}, ${tema==='dark'?'gelap':'terang'}, ${awal==='contoh'?'Way Apu':'pekerjaan kosong'}`,{c,pg,galat}=await buka(br,{awal,opsi:{...o,colorScheme:tema}}),geser=[],redup=new Map();
  /* content-visibility:auto membuat isi kartu di luar layar belum ditata, sehingga axe mengira baris tabel menumpuk di atas tombol di bawahnya: tata semua kartu dahulu */
  await pg.addStyleTag({content:'*{content-visibility:visible!important}'});
  if(AXE)await pg.evaluate(AXE);const n=await jumlahTab(pg);
  for(let i=0;i<n;i++){await tab(pg,i,900);/* di HP hanya satu kartu terbuka: buka semua supaya seluruh kartu ikut diperiksa */await pg.evaluate(()=>{(document.querySelector('[data-flow="open"]')||{click(){}}).click()});await sleep(500);const w=await pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);if(w[0]>w[1]+1)geser.push(`tab ${i+1}: lebar ${w[0]} px di layar ${w[1]} px`);
   if(AXE)(await pg.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'rule',values:['color-contrast']},resultTypes:['violations']});return r.violations.flatMap(v=>v.nodes.map(x=>({t:x.target.join(' '),r:x.any[0]&&x.any[0].data&&x.any[0].data.contrastRatio,b:x.any[0]&&x.any[0].data&&x.any[0].data.expectedContrastRatio})))})).forEach(x=>redup.has(x.t)||redup.set(x.t,`tab ${i+1}: ${x.t} kontras ${x.r}:1, minimal ${x.b}`));
   if(i===4)await pg.screenshot({path:`${TMP}/layar_${o.isMobile?'hp':'laptop'}_${tema}_${awal}.png`})}
  cek(`${J}: ${n} tab tanpa galat`,!galat.length,[...new Set(galat)],'Tinggi');cek(`${J}: tidak bergeser ke samping`,!geser.length,geser);
  if(AXE)cek(`${J}: kontras teks cukup (${redup.size} elemen kurang)`,!redup.size,[...redup.values()]);await c.close()});
 for(let i=0;i<kerja.length;i+=2)await Promise.all(kerja.slice(i,i+2).map(f=>f()));
 if(!AXE)cek('paket axe-core tersedia untuk uji kontras (npm run audit:pasang)',false);
 info('tangkapan layar tab 5: '+TMP);await br.close();process.exit(selesai())})();
