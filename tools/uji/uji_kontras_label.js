// Uji kontras teks (≥ 4,5:1, huruf besar ≥ 3:1) dan label isian di 12 tab, tema cerah dan gelap, laptop dan HP 360 px, serta
// sisa teks Indonesia di EN, ZH, JA: contoh isian di kotak teks, label sumbu grafik, Readme, dan catatan saat PMF dipilih.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_kontras_label.js
const {chromium}=require('playwright');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1500))}};
const TAB=[0,4,6,1,2,11,8,9,10,7,3,5],HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true},LAP={viewport:{width:1300,height:900}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs,o)=>{const c=await br.newContext(o);await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t));
   // buka semua kartu dan lipatan pada satu tab
   window.bukaTab=async t=>{document.querySelector(`#nv button[data-i="${t}"]`).click();await jeda(700);const s=document.getElementById('p'+t);s.querySelectorAll('.cc.min>h2').forEach(h=>h.parentElement.classList.remove('min'));s.querySelectorAll('details').forEach(d=>d.open=true);await jeda(800);return s};
   window.ubah=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}},bhs);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(URL_);await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await p.waitForTimeout(2500);return p};

 const warna=async(nm,o)=>{const p=await buka('id',o);for(const tema of ['cerah','gelap']){const r=await p.evaluate(async([tema,TAB])=>{HidroTema.set(tema);await jeda(1200);
   const k1=document.createElement('canvas');k1.width=k1.height=1;const x1=k1.getContext('2d',{willReadFrequently:true}),px=c=>{x1.clearRect(0,0,1,1);x1.fillStyle=c;x1.fillRect(0,0,1,1);const d=x1.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},L=c=>{const v=c.map(a=>{a/=255;return a<=.03928?a/12.92:((a+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   // latar bergradasi atau bergambar tidak bisa dihitung dari gaya, jadi dilewati
   const kon=(e,ps)=>{const st=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(/gradient|url/.test(s.backgroundImage))return 99;const b=px(s.backgroundColor);st.push(b);if(b[3]>.99)break}let bg=[255,255,255];st.reverse().forEach(b=>{bg=bg.map((q,i)=>q*(1-b[3])+b[i]*b[3])});const f=px(getComputedStyle(e,ps).color),a=L(f.slice(0,3).map((v,i)=>v*f[3]+bg[i]*(1-f[3]))),z=L(bg);return(Math.max(a,z)+.05)/(Math.min(a,z)+.05)};
   const K=[],U=[];let n=0;for(const t of TAB){const s=await bukaTab(t);s.querySelectorAll('*').forEach(e=>{if(!e.offsetHeight||e.closest('svg')||e.closest('[disabled]'))return;const tx=[...e.childNodes].filter(q=>q.nodeType===3).map(q=>q.nodeValue).join('').trim();if(!/[\p{L}\p{N}]/u.test(tx))return;n++;const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize),k=kon(e),min=fs>=24||fs>=18.66&&+cs.fontWeight>=700?3:4.5;if(k<min)K.push([t,+k.toFixed(2),tx.slice(0,40)])});
    s.querySelectorAll('input,select,textarea').forEach(e=>{if(e.type==='hidden'||!e.offsetHeight)return;if(!(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.title||[...e.labels].map(l=>l.textContent.trim()).join('')))U.push([t,e.id||JSON.stringify(e.dataset)]);
     if(e.placeholder){const k=kon(e,'::placeholder');if(k<4.5)K.push([t,+k.toFixed(2),'contoh isian '+e.placeholder.slice(0,30)])}})}
   return{n,K,U}},[tema,TAB]);
  cek(`${nm} ${tema}: kontras ${r.n} teks di 12 tab`,r.n>1500&&!r.K.length,r.K);cek(`${nm} ${tema}: semua isian yang tampil berlabel`,!r.U.length,r.U)}await p.context().close()};

 const bahasa=async b=>{const p=await buka(b,LAP);const r=await p.evaluate(async TAB=>{const o=new Set();
   // daftar pustaka, judul baku (SNI, modul), dan istilah kode ditulis dalam bahasa aslinya
   const ID=/\b(yang|tidak|dengan|untuk|dari|bila|hujan|tahun|jam|pada|dipakai|digunakan|luas|menit|bulan|kosong|sama|skala|titik|debit|kumulatif|stasiun|elevasi|tampungan|sedang|lalu)\b/i,PUSTAKA=/\(\d{4}\)|SNI \d+:\d+ Tata cara|Direktorat Jenderal|Analisis Curah Hujan|^Hidrologi untuk|^\.? ?[A-Z][a-z]+, [A-Z]\./;
   const ambil=t=>{const s=document.getElementById('p'+t),w=document.createTreeWalker(s,4);let q;while(q=w.nextNode()){const e=q.parentElement,x=q.nodeValue.replace(/\s+/g,' ').trim();if(!x||e.closest('.notr,script,style')||e.tagName==='TEXTAREA'||e.closest('li')&&t===5&&/\(\d{4}\)/.test(e.closest('li').textContent))continue;if(ID.test(x)&&!PUSTAKA.test(x))o.add(t+' '+x.slice(0,110))}
    s.querySelectorAll('[placeholder]').forEach(e=>{const x=e.placeholder.replace(/\s+/g,' ');if(ID.test(x)&&!e.closest('.notr'))o.add(t+' @'+x.slice(0,110))})};
   for(const t of TAB){await bukaTab(t);ambil(t)}
   ubah('iT','pmf');ubah('iQb','20');await jeda(2500);for(const t of [2,3]){await bukaTab(t);ambil(t)}ubah('iA','20');await jeda(2500);await bukaTab(6);ambil(6);
   const ph=['kv1','qfbox textarea'].map(i=>document.querySelector('#'+i).placeholder);return{o:[...o],ph}},TAB);
  cek(b.toUpperCase()+': tidak ada sisa teks Indonesia, termasuk sumbu grafik, contoh isian, Readme, dan PMF',!r.o.length,r.o);
  cek(b.toUpperCase()+': contoh isian tetap berbaris dan berkolom',r.ph.every(x=>x.split('\n').length===4&&/\t/.test(x)),r.ph);await p.context().close()};
 await Promise.all([warna('laptop',LAP),warna('HP 360 px',HP),(async()=>{for(const b of ['en','zh','ja'])await bahasa(b)})()].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
