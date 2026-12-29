// Uji Daftar cek analisa (awal tab 11): lokasi tiap butir ada di kartu dan tab yang disebut, urutan status, langkah untuk butir yang perlu
// diperiksa, tombol Lihat membuka kartu dan bagiannya (laptop dan HP 360 px), nilai terhadap hitungan terpisah, keadaan salah,
// pekerjaan kosong, kontras dua tema, 4 bahasa, dan debit tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_daftar_cek.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html';
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=600)=>new Promise(r=>setTimeout(r,t));window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(900)};
   window.ubah=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
   window.polos=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent;window.cari=t=>{const b=HidroDaftarCek.butir().find(b=>b.t===t);return b&&{s:b.s,v:polos(b.v),lang:polos(b.lang),ref:b.ref}};
   window.kontras=e=>{const px=c=>{const k=document.createElement('canvas');k.width=k.height=1;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},L=c=>{const v=c.slice(0,3).map(a=>{a/=255;return a<=.03928?a/12.92:((a+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
    const st=[];for(let n=e;n;n=n.parentElement){const b=px(getComputedStyle(n).backgroundColor);st.push(b);if(b[3]>.99)break}let bg=[255,255,255];st.reverse().forEach(b=>{bg=bg.map((q,i)=>q*(1-b[3])+b[i]*b[3])});const a=L(px(getComputedStyle(e).color)),z=L(bg);return(Math.max(a,z)+.05)/(Math.min(a,z)+.05)}},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||!window.HidroProyek||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-tenang>2500},null,{timeout:90000,polling:300});
  await pg.goto(URL_);await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await pg.siap();return pg};
 // ketuk Lihat pada tiap butir: tab, kartu, dan bagian terbuka, terlihat, dan ditandai
 const lihat=async pg=>pg.evaluate(async()=>{await ke(3);const n=document.querySelectorAll('#dcbox [data-dck]').length,o=[],sudah=new Set();for(let i=0;i<n;i++){const b=document.querySelectorAll('#dcbox [data-dck]')[i],d=b.closest('details');const {dck:k,dci:id}=b.dataset;if(sudah.has(k+id))continue;sudah.add(k+id);if(d)d.open=true;const t=b.closest('.dcr').querySelector('.dci').textContent;b.click();
   let e=null;for(let q=0;q<30&&!e;q++){await jeda(150);e=document.querySelector('.dcsorot')}await jeda(500);if(!e)o.push([k,id,'tidak ditandai',t]);else{const r=e.getBoundingClientRect(),c=e.closest('.cc'),no=c&&c.querySelector('.stn').textContent;if(!e.offsetHeight||r.bottom<60||r.top>innerHeight-60)o.push([k,id,'di luar layar',Math.round(r.top),Math.round(r.bottom)]);
    if(!c||c.classList.contains('min')||!t.includes(' · '+no+' '))o.push([k,id,'kartu',no]);if(id&&!(e.id===id||e.querySelector('#'+id)||e.closest('#'+id)))o.push([k,id,'bagian lain']);e.classList.remove('dcsorot')}
   await ke(3)}return{n:sudah.size,o}});

 const utama=(async()=>{const pg=await buka();
  const a=await pg.evaluate(async()=>{for(const t of [0,4,6,1,2,11,8])await ke(t);const qp=LAST.mS,t0=performance.now(),B=HidroDaftarCek.butir(),ms=performance.now()-t0;await ke(3);
   const jd={};document.querySelectorAll('.cc').forEach(c=>{const s=c.querySelector(':scope>h2 .stn');if(s)jd[s.textContent]=c});
   return{qp,qp1:LAST.mS,ms,B:B.map(b=>({s:b.s,t:b.t,ref:b.ref,bag:b.bag||'',v:polos(b.v),lang:polos(b.lang),tab:!!jd[b.ref]&&jd[b.ref].closest('#p'+b.p)!==null,id:b.id?!!(jd[b.ref]&&(jd[b.ref].id===b.id||jd[b.ref].querySelector('#'+b.id))):!b.bag})),
    layar:[...document.querySelectorAll('#dcbox .dcr')].map(e=>[e.querySelector('.dcs').textContent,e.querySelector('.dci').innerText]),kepala:document.querySelector('#dcbox .sub').textContent,no1:document.querySelector('#p3 h2 .stn').textContent,awal:document.getElementById('p3').firstElementChild.id,ok:document.querySelector('#dcok summary').textContent}});
  const U=['salah','periksa','info','ok'],S={salah:'SALAH',periksa:'PERIKSA',info:'INFO',ok:'OK'};
  cek('kartu di awal tab 11 tanpa mengubah nomor 11.1; sekurangnya 20 butir untuk contoh Way Apu',a.awal==='dcbox'&&a.no1==='11.1'&&a.B.length>=20,[a.awal,a.no1,a.B.length]);
  cek('tiap butir menunjuk kartu yang ada di tab itu, dan bagiannya ada di dalam kartu itu',a.B.every(b=>b.tab&&b.id),a.B.filter(b=>!b.tab||!b.id));
  cek('urutan: SALAH, PERIKSA, INFO, lalu OK; jumlah di kepala dan lipatan OK cocok',a.B.every((b,i)=>!i||U.indexOf(a.B[i-1].s)<=U.indexOf(b.s))&&a.layar.every((r,i)=>r[0]===S[a.B[i].s])&&a.kepala.includes(a.B.filter(b=>b.s==='periksa').length+' butir perlu diperiksa')&&a.ok.startsWith(a.B.filter(b=>b.s==='ok').length+' butir OK'),[a.kepala,a.ok]);
  cek('tiap butir di layar memuat lokasi Tab · nomor kartu; butir selain OK memuat langkah atau catatan',a.layar.every(([s,t])=>/Lokasi: Tab \d+ · \d+\.\d+ \S/.test(t)&&(s==='OK'||(s==='INFO'?/Catatan: \S/:/Langkah: \S/).test(t))),a.layar.filter(([s,t])=>!/Lokasi: Tab/.test(t)||s!=='OK'&&!/Langkah|Catatan/.test(t)));
  cek('nomor tab di lokasi sama dengan nomor kartunya',a.layar.every(([,t])=>{const m=/Tab (\d+) · (\d+)\.\d+/.exec(t);return m&&m[1]===m[2]}));
  cek('membuka daftar cek ringan (< 250 ms) dan debit T2 tetap 518,9 m³/s',a.ms<250&&Math.abs(a.qp-518.9)<.05&&a.qp1===a.qp,[a.ms,a.qp,a.qp1]);

  // hitungan terpisah dari data mentah
  const h=await pg.evaluate(()=>{const i=T=>R.T.indexOf(T),m=document.getElementById('iM').value,r100=pq(m,i(100)),r2=pq(m,i(2)),mx=Math.max(...R.am),J=6371.0088,luas=p=>{let s=0;p.rings.forEach((r,k)=>{let a=0;const la=r.reduce((t,v)=>t+v[1],0)/r.length*Math.PI/180;for(let q=0;q<r.length;q++){const u=r[q],w=r[(q+1)%r.length];a+=(u[0]*w[1]-w[0]*u[1])}a=Math.abs(a)/2*(Math.PI/180*J)**2*Math.cos(la);s+=k?-a:a});return s};
   const cn=+document.getElementById('iCN').value,s=25400/cn-254,P=r100,pe=(P-.2*s)**2/(P+.8*s);return{r100,rr:r100/r2,mx,th:R.years[R.am.indexOf(mx)],A:PG.polys.reduce((t,p)=>t+luas(p),0),c:pe/P,n:R.am.length,hr:cari('Kewajaran hujan rencana'),hm:cari('R100 terhadap hujan terbesar tercatat'),ls:cari('Luas sub-DAS'),kl:cari('Koefisien limpasan Q100'),cr:cari('PMF terhadap kurva Creager'),A0:+document.getElementById('iA').value,q:qAll(LAST).find(o=>o.T==='PMF')}});
  const an=(t,i)=>+((t.match(/\d[\d.]*(?:,\d+)?/g)||[])[i]||'x').replace(/\./g,'').replace(',','.');
  cek('R100, R100 ÷ R2, hujan terbesar, dan tahunnya sama dengan hitungan dari data',Math.abs(an(h.hr.v,1)-h.r100)<.06&&h.hr.v.includes('R100 ÷ R2 = '+h.rr.toFixed(2).replace('.',','))&&h.hm.v.includes(h.mx.toFixed(1).replace('.',',')+' mm ('+h.th+')'),[h.hr,h.hm,h.rr,h.mx,h.th]);
  cek('jumlah luas sub-DAS dari koordinat sesuai luas yang ditulis (beda < 1%)',Math.abs(h.A-an(h.ls.v,0))/h.A<.01&&h.ls.s==='ok',[h.A,h.ls]);
  cek('koefisien limpasan = hujan efektif SCS ÷ hujan (beda < 0,02)',Math.abs(+/= ([\d,]+)$/.exec(h.kl.v)[1].replace(',','.')-h.c)<.02&&h.kl.s==='info',[h.c,h.kl]);
  // Creager: Q = 46 C (0,3861 A)^(0,936 A^-0,048 bentuk mil²), satuan inggris
  const crC=(q,A)=>{const Am=A*.386102,Qf=q*35.3147;return Qf/(46*Math.pow(Am,.894*Math.pow(Am,-.048)))},cS=crC(h.q.S,h.A0);
  cek('koefisien Creager SCS dari rumus asli (satuan inggris) berada di rentang yang ditulis',cS>=an(h.cr.v,0)-1&&cS<=an(h.cr.v,1)+1,[cS,h.cr]);
  // keadaan buatan: daftar hanya membaca, jadi data dikembalikan sesudahnya
  const x=await pg.evaluate(()=>{const o={},i=R.am.length-1,v=R.am[i],w=R.warn;R.am[i]=400;o.besar=cari('R100 terhadap hujan terbesar tercatat');R.am[i]=v;R.warn='Tahun dengan data kurang dari 300 hari: 2003, 2011.';o.kurang=cari('Kelengkapan data hujan harian');R.warn=w;const f=ARF.f113,m=ARF.m;return o});
  cek('hujan terbesar di atas R100 → PERIKSA dengan peluang 1 − 0,99ⁿ; tahun kurang data disebut',x.besar.s==='periksa'&&x.besar.v.includes(Math.round((1-.99**h.n)*100)+'%')&&x.kurang.s==='periksa'&&/2003, 2011/.test(x.kurang.v),x);
  const s=await pg.evaluate(async()=>{const l={iA:0,iL:0,iLc:0};for(const k in l)l[k]=document.getElementById(k).value;ubah('iL','5');ubah('iLc','6');ubah('iA','300');await jeda(2500);await ke(3);const o={p:cari('Panjang dan kemiringan sungai'),l:cari('Luas sub-DAS'),d:cari('Luas DAS di hidrograf'),atas:document.querySelector('#dcbox .dcr').innerText,kep:document.querySelector('#dcbox .sub').textContent};for(const k in l)ubah(k,l[k]);await jeda(2500);o.qp=LAST.mS;o.p2=cari('Panjang dan kemiringan sungai').s;return o});
  cek('Lc ≥ L dan sungai terlalu pendek → SALAH dan tampil paling atas; luas berbeda → PERIKSA',s.p.s==='salah'&&/Lc tidak lebih kecil/.test(s.p.v)&&/terlalu pendek/.test(s.p.v)&&/^SALAH/.test(s.atas)&&/Panjang dan kemiringan/.test(s.atas)&&/1 SALAH/.test(s.kep)&&s.l.s==='periksa'&&s.d.s==='periksa',s);
  cek('isian dikembalikan → OK lagi dan debit kembali 518,9 m³/s',s.p2==='ok'&&Math.abs(s.qp-518.9)<.05,[s.p2,s.qp]);
  const L=await lihat(pg);cek(`Lihat membuka kartu dan menandai bagian yang disebut (laptop, ${L.n} tujuan)`,L.n>=14&&!L.o.length,L);
  await pg.context().close()})();

 const layar=(async()=>{const pg=await buka('id',HP);await pg.evaluate(()=>ke(3));const tutup=await pg.evaluate(()=>!document.getElementById('dcok').open);const L=await lihat(pg);cek(`Lihat membuka kartu dan menandai bagian yang disebut (HP 360 px, ${L.n} tujuan)`,L.n>=14&&!L.o.length,L);
  for(const tema of ['cerah','gelap']){const k=await pg.evaluate(async tema=>{HidroTema.set(tema);await ke(3);const b=document.getElementById('dcbox'),r=[...b.querySelectorAll('.dcr')].filter(e=>e.offsetHeight),W=innerWidth;const d=document.getElementById('dcok');const o={};d.open=true;await jeda(900);
    o.luar=[...b.querySelectorAll('.dcr *')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.right>W+1||q.left<-1)}).length;o.tombol=Math.min(...[...b.querySelectorAll('button[data-dck]')].map(e=>e.getBoundingClientRect().height));
    o.redup=[...b.querySelectorAll('.dcr b,.dcr span,.dcr div,.dcr button,.sub,.sm')].filter(e=>e.offsetHeight&&[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())).map(e=>[+kontras(e).toFixed(2),e.textContent.slice(0,40)]).filter(q=>q[0]<4.5);return o},tema);
   cek(`HP 360 px ${tema}: butir OK terlipat, tidak melebar, tombol ≥ 40 px, kontras ≥ 4,5`,tutup&&!k.luar&&k.tombol>=40&&!k.redup.length,k)}
  await pg.context().close();
  const c=await buka();await Promise.all([c.waitForNavigation({waitUntil:'commit'}),c.evaluate(()=>{HidroProyek.create({name:'Uji kosong',meta:{awal:'kosong'}})})]);await c.waitForFunction(()=>window.HidroProyek&&HidroProyek.current(),null,{timeout:60000});await c.siap();
  const z=await c.evaluate(async()=>{await ke(3);const e=document.getElementById('dcbox');return{B:HidroDaftarCek.butir().map(b=>[b.s,b.t,polos(b.v)]),t:e?e.innerText:''}});
  cek('pekerjaan kosong sebelum GPM diimpor: tidak ada butir, jadi tidak ada angka contoh Way Apu',!z.B.length&&!z.t,z);await c.context().close()})();

 const bahasa=(async()=>{for(const b of ['en','zh','ja']){const pg=await buka(b);const t=await pg.evaluate(async()=>{await ke(3);const o=[],ambil=()=>document.querySelectorAll('#dcbox .dcr,#dcbox .sub,#dcbox>.sm,#dcbox .rin li,#dcbox summary,#dcbox h3').forEach(e=>{const k=e.cloneNode(true);k.querySelectorAll('.notr').forEach(x=>x.remove());o.push(k.textContent.replace(/\s+/g,' ').trim())});ambil();ubah('iL','5');ubah('iLc','6');ubah('iA','300');await jeda(2500);await ke(3);await jeda(600);ambil();return o});
   const m=t.filter(x=>/\b(dan|yang|tidak|dengan|untuk|dari|bila|hujan|durasi|metode|tahun|jam|pada|dipakai|digunakan|rumus|debit|luas|lokasi|langkah|lihat|catatan|periksa|bandingkan|butir|kolom|tabel|nilai|sungai|rentang)\b/i.test(x));cek(b.toUpperCase()+': seluruh butir, lokasi, dan langkah diterjemahkan',t.length>40&&!m.length,m);await pg.context().close()}})();
 await Promise.all([utama,layar,bahasa].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
