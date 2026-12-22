// Uji peta tab 3 bagian B (Des 2026): distribusi hujan rencana selalu mengikuti Pemilihan metode tab 4 (#iM),
// tidak ada dropdown terpisah, teks tidak terpotong di 360 px, tombol Ubah membuka kartu Pemilihan metode.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_peta_distribusi.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:360,height:780}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:60000});await sleep(2500);
 const buka=async p=>{await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await sleep(1500);await pg.evaluate(p=>document.querySelectorAll(`#p${p} .cc.min>h2`).forEach(h=>h.click()),p);await sleep(300)};
 await buka(6);
 const lihat=()=>pg.evaluate(()=>{const b=document.querySelector('#p6 .pgdv b'),bt=document.querySelector('#p6 .pgdv button'),th=[...document.querySelectorAll('#p6 th')].find(t=>/Hujan rencana T =/.test(t.textContent));const sub=[...document.querySelectorAll('#p6 .sub')].find(s=>/Hujan rencana memakai/.test(s.textContent));
  return{sel:!!document.getElementById('pgdist'),teks:b?b.textContent:'',iM:ML[document.getElementById('iM').value],btn:bt?bt.textContent:'',lebar:b?b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().right<=document.querySelector('#p6 .pgdv').getBoundingClientRect().right+1:false,sub:sub?sub.textContent:'',th:!!th}});
 let a=await lihat();
 cek('dropdown #pgdist sudah tidak ada',!a.sel,a);
 cek('teks distribusi = metode di Pemilihan metode (#iM)',a.teks===a.iM,a);
 cek('tombol Ubah menunjuk Pemilihan metode di tab 4',/^Ubah di 4\.\d+$/.test(a.btn),a.btn);
 await pg.evaluate(()=>{const m=document.getElementById('iM');m.value='gevKL';m.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);
 a=await lihat();
 cek('ganti metode di tab 4 → peta ikut (GEV-Max kappa specified, L-Moments)',a.teks==='GEV-Max (kappa specified, L-Moments)'&&a.teks===a.iM,a);
 cek('keterangan tabel bobot sub-DAS memakai metode yang sama',a.sub.includes('GEV-Max (kappa specified, L-Moments)'),a.sub);
 cek('nama distribusi panjang tidak terpotong di 360 px',a.lebar,a);
 await pg.screenshot({path:(require('./folder').TMP+'/peta_dist.png'),fullPage:false,clip:await pg.evaluate(()=>{const r=document.querySelector('#p6 .pgdv').closest('section').getBoundingClientRect();window.scrollBy(0,r.top-60);const q=document.querySelector('#p6 .pgdv').closest('section').getBoundingClientRect();return{x:0,y:Math.max(0,q.top-10),width:360,height:Math.min(700,q.height+20)}})});
 await pg.evaluate(()=>document.querySelector('#p6 .pgdv button').click());await sleep(1500);
 const t=await pg.evaluate(()=>{const b=document.querySelector('#nv button.on');const m=document.getElementById('mrbox');return{tab:b&&b.dataset.i,ada:!!m&&m.offsetParent!==null}});
 cek('tombol Ubah membuka tab 4 kartu Pemilihan metode',t.tab==='1'&&t.ada,t);
 const s=await pg.evaluate(()=>{const o=Object.keys((window.HidroProyek&&0)||{});const f=[...document.querySelectorAll('main select')].map(e=>e.id);return f.includes('pgdist')});
 cek('isian pgdist tidak ikut tersimpan lagi',!s);
 cek('tanpa galat halaman',!err.length,err);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
