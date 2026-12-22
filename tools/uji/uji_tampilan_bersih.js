// Uji Tampilan bersih (Des 2026, konsep tata letak alat rekayasa): gaya kartu datar, kepala langkah ringkas,
// nilai utama di subbab yang diringkas, peringatan panjang dilipat. Syarat utama: tidak ada teks/angka yang hilang.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_tampilan_bersih.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
const U='http://127.0.0.1:8790/index.html',TAB=[0,4,6,1,2];
(async()=>{const br=await chromium.launch();const err=[];
 const buka=async({w=360,h=800,rapi='1',bhs='id',tema=null}={})=>{const c=await br.newContext({viewport:{width:w,height:h}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/tile\.openstreetmap|arcgisonline|tiles\.maps\.eox/,r=>r.abort());
  await c.addInitScript(([r,b,t])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   if(r!==null)localStorage.setItem('hidro-rapi',r);if(t)localStorage.setItem('hidro-tema',t)},[rapi,bhs,tema]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));pg.on('dialog',d=>d.accept());await pg.goto(U);
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2500);return pg};
 const tab=(pg,p)=>pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p).then(()=>sleep(1600));
 // seluruh teks tab (termasuk bagian tersembunyi/dilipat) dipecah menjadi kata
 const kata=(pg,p)=>pg.evaluate(p=>{const t=['p'+p,'flow','sub'].map(i=>{const e=document.getElementById(i);if(!e)return '';const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),o=[];let n;while((n=w.nextNode()))if(!n.parentElement.closest('script,style'))o.push(n.nodeValue);return o.join(' ')}).join(' ');
  return t.replace(/diringkas · klik untuk membuka|ada peringatan · ketuk untuk membuka|Masukan dan keluaran|… Selengkapnya/g,' ').split(/\s+/).filter(Boolean)},p);

 console.log('1. Aktif bawaan dan sakelar Setelan');
 let pg=await buka({rapi:null});
 cek('kelas html.rapi aktif bila belum pernah diatur',await pg.evaluate(()=>document.documentElement.classList.contains('rapi')));
 await pg.evaluate(()=>document.querySelector('[data-ui="menu"],[data-ui="set"]').click());await sleep(500);
 const sw=await pg.evaluate(()=>{const b=document.querySelector('#sheet [data-ui="rapi"]');if(!b)return null;const a=b.getAttribute('aria-checked');b.click();return{a,b:b.getAttribute('aria-checked'),cls:document.documentElement.classList.contains('rapi'),ls:localStorage.getItem('hidro-rapi')}});
 cek('sakelar "Tampilan bersih" di Setelan: aktif → mati, tersimpan',sw&&sw.a==='true'&&sw.b==='false'&&!sw.cls&&sw.ls==='0',sw);
 cek('kepala langkah kembali ke bentuk lama saat dimatikan',await pg.evaluate(()=>!document.querySelector('#flow details.fio')&&/Masukan:/.test(document.getElementById('flow').textContent)));
 await pg.context().close();

 console.log('2. Tidak ada teks/angka yang hilang (tab 1–5, HP 360 px)');
 const lama={},baru={};
 pg=await buka({rapi:'0'});cek('rapi = 0: kelas tidak aktif',!(await pg.evaluate(()=>document.documentElement.classList.contains('rapi'))));
 for(const p of TAB){await tab(pg,p);lama[p]=await kata(pg,p)}await pg.context().close();
 pg=await buka({rapi:'1'});for(const p of TAB){await tab(pg,p);baru[p]=await kata(pg,p)}
 for(const p of TAB){const m=new Map();baru[p].forEach(w=>m.set(w,(m.get(w)||0)+1));const hilang=[];lama[p].forEach(w=>{const n=m.get(w)||0;if(n>0)m.set(w,n-1);else hilang.push(w)});
  cek(`p${p}: semua ${lama[p].length} kata/angka tampilan lama ada di tampilan bersih`,hilang.length===0,hilang.slice(0,30))}

 console.log('3. Tata letak HP 360 px');
 for(const p of TAB){await tab(pg,p);await pg.evaluate(()=>scrollTo(0,0));
  const r=await pg.evaluate(p=>{const W=innerWidth,lebar=[...document.querySelectorAll(`#p${p} .card, #p${p} .cc, #flow .flow, #sub`)].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().right>W+1).length;
   const chip=[...document.querySelectorAll('#sub .sbc')].filter(e=>e.checkVisibility()).map(e=>{const b=e.getBoundingClientRect();return{t:e.textContent,ok:b.left>=0&&b.right<=W+0.5&&e.scrollWidth<=e.clientWidth+1}});
   const fch=document.querySelector('#flow .fch');return{lebar,chip:chip.filter(c=>!c.ok),n:chip.length,fch:fch?fch.scrollWidth<=fch.clientWidth+1:true}},p);
  cek(`p${p}: kartu tidak melebar, ${r.n} kapsul kop terbaca utuh, status langkah tidak perlu digeser`,r.lebar===0&&r.chip.length===0&&r.fch,r)}

 console.log('4. Nilai utama di subbab yang diringkas');
 await tab(pg,1);const s1=await pg.evaluate(()=>[...document.querySelectorAll('#p1 .cc.min>h2')].map(h=>[h.dataset.k,(h.querySelector('.cch')||{}).textContent,(h.querySelector('.cch.ccv')?1:0)]));
 const pen=s1.find(x=>/^Uji pencilan/.test(x[0]));
 cek('4.2 Uji pencilan diringkas menampilkan hasil uji (LOLOS/TIDAK + batas)',pen&&pen[2]&&/LOLOS|TIDAK/i.test(pen[1])&&/mm/.test(pen[1]),pen);
 cek('subbab diringkas tanpa nilai tetap memakai teks "diringkas · klik untuk membuka"',s1.some(x=>!x[2]&&/diringkas/.test(x[1])),s1);
 const kon=s1.find(x=>/^Uji konsistensi/.test(x[0]));cek('4.3 Uji konsistensi menampilkan jumlah uji terpenuhi',kon&&kon[2],kon);
 await pg.evaluate(()=>{const h=[...document.querySelectorAll('#p1 .cc.min>h2')].find(h=>/^Uji pencilan/.test(h.dataset.k));h.click()});await sleep(500);
 cek('subbab dibuka: isi lengkap tampil, ringkasan disembunyikan',await pg.evaluate(()=>{const h=[...document.querySelectorAll('#p1 .cc>h2')].find(h=>/^Uji pencilan/.test(h.dataset.k));const c=h.parentElement;
  return !c.classList.contains('min')&&!h.querySelector('.cch').checkVisibility()&&[...c.children].filter(e=>e!==h).some(e=>e.checkVisibility())}));
 await pg.evaluate(()=>{const h=[...document.querySelectorAll('#p1 .cc>h2')].find(h=>/^Uji pencilan/.test(h.dataset.k));h.click()});

 console.log('5. Kepala langkah ringkas');
 const f=await pg.evaluate(()=>{const d=document.querySelector('#flow details.fio');return{ada:!!d,buka:d&&d.open,isi:d&&/Masukan:.*Keluaran:/.test(d.textContent),bg:getComputedStyle(document.querySelector('#flow .flow')).backgroundImage}});
 cek('Masukan/Keluaran ada di lipatan "Masukan dan keluaran" (tertutup, isi utuh)',f.ada&&!f.buka&&f.isi,f);
 cek('kepala langkah datar (tanpa gradasi)',f.bg==='none',f.bg);
 await pg.evaluate(()=>{const d=document.querySelector('#flow details.fio');d.open=true});await sleep(200);await pg.evaluate(()=>flowShow(FCUR));
 cek('lipatan tetap terbuka setelah kepala digambar ulang',await pg.evaluate(()=>document.querySelector('#flow details.fio').open));
 await tab(pg,2);const q=await pg.evaluate(()=>({pakai:document.querySelectorAll('#flow .frt.frp').length,banding:document.querySelectorAll('#flow .frt.frc').length}));
 cek('tab 5: satu Qp "Dipakai" dan 3 pembanding tetap tampil di kepala',q.pakai===1&&q.banding===3,q);

 console.log('6. Peringatan panjang dilipat 3 baris');
 await tab(pg,4);const w=await pg.evaluate(()=>{const e=[...document.querySelectorAll('#p4 .w.rk')].find(e=>e.checkVisibility());if(!e)return null;const t=e.textContent.length,h=e.clientHeight,lh=parseFloat(getComputedStyle(e).lineHeight)||19;
  e.click();return{t,baris:Math.round(h/lh),buka:e.classList.contains('open'),penuh:e.scrollHeight<=e.clientHeight+2}});
 cek('peringatan panjang tab 2 dipendekkan (≤3 baris + Selengkapnya) dan terbuka penuh saat diketuk',w&&w.baris<=4&&w.buka&&w.penuh,w);
 cek('peringatan bertombol tidak dilipat',await pg.evaluate(()=>[...document.querySelectorAll('main .w.rk')].every(e=>!e.querySelector('button,input,select'))));
 await pg.context().close();

 console.log('7. Tema gelap, bahasa, desktop');
 pg=await buka({tema:'gelap'});const g=await pg.evaluate(()=>{const s=getComputedStyle(document.querySelector('#flow .flow')),c=getComputedStyle(document.querySelector('main section:not(.hid) .card'));return{fb:s.backgroundColor,cb:c.backgroundColor}});
 cek('tema gelap: kepala langkah dan kartu berlatar gelap',[g.fb,g.cb].every(x=>{const m=x.match(/\d+/g).map(Number);return m[0]+m[1]+m[2]<200}),g);await pg.context().close();
 for(const [b,re] of [['en',/Inputs and outputs/],['zh',/输入与输出/],['ja',/入力と出力/]]){pg=await buka({bhs:b});await tab(pg,1);
  cek(`bahasa ${b}: lipatan kepala langkah diterjemahkan`,re.test(await pg.evaluate(()=>document.querySelector('#flow details.fio summary').textContent)));await pg.context().close()}
 pg=await buka({w:1440,h:900});for(const p of TAB){await tab(pg,p)}
 const d=await pg.evaluate(()=>({flow:!!document.querySelector('#flow details.fio'),lebar:document.documentElement.scrollWidth<=innerWidth}));
 cek('desktop 1440 px: kepala langkah ringkas, tanpa gulir samping',d.flow&&d.lebar,d);await pg.context().close();

 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
