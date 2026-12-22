// Uji diagram alur Readme (tab 11): versi HP satu kolom tanpa geser ke samping, versi lebar di layar besar,
// semua teks diagram diterjemahkan (EN/ZH/JA), dan diagram laporan penelitian tanpa langkah aplikasi (Awal/Simpan).
// Siapkan: npx http-server www -p 8790   lalu: node tools/uji/uji_diagram_alur.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,l,info='')=>{l?ok++:gagal++;console.log(' ',l?'✓':'✗',n,l?'':info)};
const BOLEH=/^(Tab \d+|1\.1|→ HSG A–D|IDF|ET0 Penman-Monteith|quantile mapping|Gumbel, LP III, Log Normal, GEV-Max|Mononobe-ABM, Tanimoto, SCS I–III,|φ, Horton, Green-Ampt|NSE, PBIAS, KGE|Excel, Word, PDF,|→ TR-55)$/;
(async()=>{const br=await chromium.launch();
 const buka=async(l,w)=>{const c=await br.newContext({viewport:{width:w,height:900}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},l);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(2000);
  await pg.evaluate(()=>[...document.querySelectorAll('#nv button')].pop().click());await sleep(2500);pg.c=c;return pg};
 const teks=pg=>pg.evaluate(()=>[...document.querySelectorAll('.flw svg text,.fln svg text')].map(t=>t.textContent));
 console.log('Tampilan');
 for(const w of [360,390,1000]){const pg=await buka('id',w);
  const r=await pg.evaluate(()=>{const v=[...document.querySelectorAll('.flw svg,.fln svg')].filter(s=>s.getBoundingClientRect().width>0&&!s.closest('button')),s=v[0],sc=s&&s.closest('.sc');
   return{n:v.length,k:s&&s.parentNode.className||s.closest('.flw,.fln').className,geser:document.scrollingElement.scrollWidth>innerWidth||(!!sc&&sc.scrollWidth>sc.clientWidth+1),lebar:s&&s.getBoundingClientRect().width}});
  cek(`lebar ${w}px: satu diagram tampil (${w<760?'HP':'lebar'})`,r.n===1&&(w<760?/fln/.test(r.k):!/fln/.test(r.k)),JSON.stringify(r));
  cek(`lebar ${w}px: tidak perlu digeser ke samping`,!r.geser,JSON.stringify(r));cek(`lebar ${w}px: tanpa galat`,!pg.err.length,pg.err);await pg.c.close()}
 console.log('Isi diagram');
 {const pg=await buka('id',390),t=await teks(pg);
  for(const s of ['Masuk akun, lalu buat Pekerjaan baru','Uji Chi² dan Smirnov-Kolmogorov','GIUH (pilihan)','Analisis lanjutan','Debit bulanan F.J. Mock atau NRECA','Perkiraan debit musim (BMKG)','isian HEC-HMS','Simpan dan bagikan'])cek('memuat: '+s,t.includes(s));
  const p=await pg.evaluate(()=>{const d=document.createElement('div');d.innerHTML=flowSvg(1);const t=[...d.querySelectorAll('text')].map(x=>x.textContent);return{awal:t.includes('Awal'),simpan:t.includes('Simpan dan bagikan'),selesai:t.includes('Selesai')}});
  cek('diagram laporan penelitian tanpa langkah Awal/Simpan',!p.awal&&!p.simpan&&p.selesai,JSON.stringify(p));
  const sub=await pg.evaluate(()=>document.querySelector('#p5 .sub').textContent);cek('Readme memakai nama Hidrologi Nusantara dan menyebut cloud',/Hidrologi Nusantara/.test(sub)&&/cloud/.test(sub)&&!/tidak dikirim ke server/.test(sub),sub);
  const a=t;await pg.c.close();
  console.log('Terjemahan');
  for(const l of ['en','zh','ja']){const q=await buka(l,390),b=await teks(q);const sisa=[...new Set(a.filter((x,i)=>x===b[i]&&/[a-z]{3}/i.test(x)&&!BOLEH.test(x)))];
   cek(l+': semua teks diagram diterjemahkan',!sisa.length,sisa.join(' | '));cek(l+': tanpa galat',!q.err.length,q.err);await q.c.close()}}
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
