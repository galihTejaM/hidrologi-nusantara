// Uji kotak hasil di kartu beranda (ui.js hnum/pasKotak, project.js ringkas): sebaris dan sejajar ikon, teks tidak menyentuh tepi kotak,
// jumlah sub-DAS dan titik GPM sama dengan hitungan, pekerjaan lama dan tanpa sub-DAS, Qp lima angka, huruf besar; Qp tetap 518,9 m³/s.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_kotak_beranda.js   (GAMBAR=folder menyimpan tangkapan layar)
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms)),GB=process.env.GAMBAR;
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:3},LP={viewport:{width:1366,height:820},deviceScaleFactor:2};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(opsi,bhs='id',tema='cerah',gaya='original')=>{const c=await br.newContext(opsi);await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,t,g])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-tema',t);localStorage.setItem('hidro-gaya',g)},[bhs,tema,gaya]);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto('http://127.0.0.1:8790/index.html');await p.waitForFunction(()=>!document.getElementById('boot')&&document.querySelector('#home .hlist'),null,{timeout:90000});await p.evaluate(()=>document.fonts.ready);return p};
 // 1. ringkasan pekerjaan nyata = hitungan
 {const p=await buka(HP);await Promise.all([p.waitForNavigation({waitUntil:'commit'}),p.evaluate(()=>{HidroProyek.create({name:'Uji kotak',meta:{data:'contoh'}})})]);
  await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroProyek&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring')&&!document.getElementById('boot'),null,{timeout:90000});await sleep(1500);
  const simpan=()=>p.evaluate(async()=>{document.querySelector('#nv button[data-i="2"]').click();await new Promise(r=>setTimeout(r,900));await HidroProyek.save();return{h:(await HidroProyek.get(HidroProyek.current().id)).hasil,mS:LAST.mS,sub:LAST.sd?LAST.sd.sub.length:null,g:GPMALL.length}});
  let r=await simpan();cek('Qp SCS tetap 518,9 m³/s',Math.abs(r.mS-518.9367906184626)<1e-6&&r.h.qs===r.mS,r);cek('jumlah sub-DAS dan titik GPM tersimpan = hitungan (17 dan 8)',r.h.sd===17&&r.sub===17&&r.h.gpm===8&&r.g===8,r);
  r=await p.evaluate(async()=>{const aw=AW;AW=Object.fromEntries(GPMALL.map((s,i)=>[s.name,i<3?1/3:0]));await HidroProyek.save();const a=HidroProyek.current().hasil.gpm;AW=aw;const sd=LAST.sd;LAST.sd=null;await HidroProyek.save();const b=HidroProyek.current().hasil;LAST.sd=sd;return[a,b.sd]});
  cek('titik berbobot nol tidak dihitung; DAS utuh tanpa jumlah sub-DAS',r[0]===3&&r[1]===null,r);await p.context().close()}
 // 2. tampilan
 const H={T:100,tr:100,qr:1381,pr:180,qpmf:4502,A:451.26,sd:17,gpm:8},lama={...H};delete lama.sd;delete lama.gpm;
 const isi=async(p,hs,prov='Maluku')=>{await p.evaluate(async([hs,prov])=>{HidroProyek.list=async()=>hs.map((h,i)=>({id:'x'+i,name:'Bendungan Way Apu',fields:{},files:{},meta:{prov,pembuat:'Uji'},maks:5,updated:'2027-01-02T01:00:0'+i+'Z',hasil:h}));document.dispatchEvent(new Event('hidro-proyek-daftar'))},[hs,prov]);await sleep(500)};
 const ukur=p=>p.evaluate(()=>({lebih:document.documentElement.scrollWidth-document.documentElement.clientWidth,k:[...document.querySelectorAll('#home .hcard:not(.hdemo)')].map(c=>{const q=e=>e.getBoundingClientRect(),K=[...c.querySelectorAll('.hnum>span')],r=document.createRange();
  return{n:K.length,baris:new Set(K.map(e=>Math.round(q(e).top))).size,kiri:Math.abs(q(K[0]).left-q(c.querySelector('.hci')).left),kaki:Math.abs(q(c.querySelector('.hct>small:last-child')).left-q(K[0]).left),ikon:q(K[0]).top-q(c.querySelector('.hci')).bottom,judul:q(c.querySelector('.hct>b')).left-q(c.querySelector('.hci')).right,
   ruang:Math.min(...K.flatMap(s=>[...s.children].map(e=>{r.selectNodeContents(e);const t=r.getBoundingClientRect(),b=q(s);return Math.min(t.left-b.left,b.right-t.right)}))),teks:K.map(e=>e.textContent)}})}));
 await Promise.all([['HP',HP,'id','cerah','timbul'],['HP',HP,'id','gelap','original'],['HP',HP,'en','cerah','timbul'],['HP',HP,'zh','gelap','timbul'],['HP',HP,'ja','cerah','original'],['laptop',LP,'id','cerah','timbul'],['laptop',LP,'en','gelap','original']].map(async([nm,o,b,t,g])=>{
  const K=`${nm} ${b} ${t} ${g}`,p=await buka(o,b,t,g);await isi(p,[H]);let u=await ukur(p),k=u.k[0];
  cek(`${K}: enam kotak sebaris, mulai dari tepi kiri ikon, tidak meluap`,k.n===6&&k.baris===1&&k.kiri<1&&k.kaki<1&&k.ikon>=4&&k.judul>=8&&u.lebih<=0,u);cek(`${K}: teks berjarak minimal 3 px dari tepi kotak`,k.ruang>=2.95,k);
  if(b==='en')cek(`${K}: terjemahan`,/Subbasin17units/.test(k.teks.join())&&/GPM8points/.test(k.teks.join()),k.teks);
  if(GB)await p.locator('#home .hcard').first().screenshot({path:`${GB}/kotak_${nm}_${b}_${t}_${g}.png`});
  await isi(p,[H],'');k=(await ukur(p)).k[0];cek(`${K}: tanpa lokasi, kotak tetap di bawah ikon`,k.baris===1&&k.kiri<1&&k.ikon>=4,k);
  if(nm==='HP'&&b==='id'){await isi(p,[lama,{...H,sd:null},{...H,qpmf:28888}]);u=await ukur(p);const [x,d,l]=u.k.slice().reverse().map(z=>z);// kartu terbaru di atas
   cek(`${K}: pekerjaan lama hanya empat kotak, tanpa angka perkiraan`,x.n===4&&x.baris===1&&!/Sub-DAS|GPM/.test(x.teks.join()),x);cek(`${K}: tanpa sub-DAS lima kotak`,d.n===5&&d.baris===1&&!/Sub-DAS/.test(d.teks.join()),d);
   cek(`${K}: Qp lima angka utuh dalam tiga sebaris`,l.n===6&&l.baris===2&&l.ruang>=3,l);if(GB)await p.screenshot({path:`${GB}/kotak_lain_${t}.png`});
   await isi(p,[H]);await p.evaluate(()=>{document.documentElement.classList.add('fz2');dispatchEvent(new Event('resize'))});await sleep(200);u=await ukur(p);cek(`${K}: huruf sangat besar tidak terpotong`,u.k[0].ruang>=2.95&&u.lebih<=0,u)}
  await p.context().close()}));
 cek('tanpa galat halaman',!err.length,err);await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
