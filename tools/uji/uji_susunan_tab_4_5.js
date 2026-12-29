// Uji susunan tab 4 dan 5: 7 dan 6 kartu, satu kalimat per kartu, Rincian paling banyak tiga butir, kartu pembanding pindah ke tab 6, 8, dan 11,
// angka tetap, lipatan tidak menutup saat hitung ulang, laporan tetap lengkap, kunci simpan kartu yang pindah tetap,
// pekerjaan kosong, HP 360 px, laptop, kontras tema cerah dan gelap, dan 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_susunan_tab_4_5.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t,HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
const SUSUN={1:['Hujan maksimum tahunan','Pemeriksaan data','Pilihan distribusi','Hujan rencana','Hujan maksimum boleh jadi (PMP)','Faktor reduksi luas (ARF)','Kurva IDF'],
 2:['Hujan jam-jaman','Parameter hidrograf','Hasil hidrograf','Debit semua kala ulang dan PMF','Skenario HSS 1, 2, 3 harian hujan ekstrem','Pemeriksaan kewajaran']};
// kartu lama → tempat barunya: [id, bagian, kartu induk atau kosong]
const PINDAH=[['tpbox','p2','jjbox'],['tdbox','p2','jjbox'],['hyout','p2','jjbox'],['tcout','p2','parbox'],['ctbox','p2','parbox'],['ckbox','p2','cwbox'],['crbox','p2','cwbox'],['fqbox','p1','hrbox'],['rtb','p1','hrbox'],['iPa','p2','parbox'],
 ['pmbox','p11'],['kpbox','p11'],['pbbox','p11'],['sjthn','p11'],['cibox','p11'],['ksbox','p11'],['mlebox','p11'],['stlbox','p11'],['krbox','p9'],['hmsbox','p3']];
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={},meta)=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=1000)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(700)}},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&!LAST)||!window.HidroProyek||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},!!meta,{timeout:120000});
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>window.HidroProyek&&typeof HidroProyek.create==='function'&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await pg.siap();
  if(meta){await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji susunan',meta:m})},meta)]);await sleep(1500);await pg.siap()}
  return pg};

 const contoh=(async()=>{const pg=await buka();
  const a=await pg.evaluate(async()=>{const o={},tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';for(const p of [1,2,11,9,3]){await ke(p);
    o[p]=[...document.querySelectorAll(`#p${p} .cc`)].map(k=>{const h=k.querySelector('h2');return{no:tx(h.querySelector('.stn')),t:h.dataset.k,kk:[...k.querySelectorAll('.kk')].map(tx),rin:[...k.querySelectorAll('details.rin')].map(d=>d.querySelectorAll('li').length)}})}
   o.no=[...document.querySelectorAll('main h2 .stn')].map(e=>e.textContent);o.ruj=[...document.querySelectorAll('main .sdnj')].map(e=>e.textContent.trim()).filter(Boolean);o.grp=document.querySelectorAll('#p1>.grp.fx,#p2>.grp.fx').length;o.bar=[...document.querySelectorAll('#qbar select')].map(e=>e.id).join();return o});
  for(const p of [1,2])cek(`tab ${p+3}: ${SUSUN[p].length} kartu berurutan`,JSON.stringify(a[p].map(k=>k.t))===JSON.stringify(SUSUN[p])&&a[p].every((k,i)=>k.no===(p+3)+'.'+(i+1)),a[p].map(k=>[k.no,k.t]));
  const K=[...a[1],...a[2]];
  cek('tiap kartu punya tepat satu kalimat penjelasan, tanpa judul kelompok',a.grp===0&&K.every(k=>k.kk.length===1&&/^[^.]+\.$/.test(k.kk[0])),K.map(k=>k.kk));
  cek('Rincian paling banyak tiga butir',K.every(k=>k.rin.every(n=>n>0&&n<=3)),K.map(k=>[k.t,k.rin]));
  cek('semua nomor kartu yang dirujuk memang ada',a.ruj.length>5&&a.ruj.every(n=>a.no.includes(n)),a.ruj.filter(n=>!a.no.includes(n)));
  cek('bilah atas tab 5 hanya kala ulang dan HSS',a.bar==='iT,hssp',a.bar);
  const s=await pg.evaluate(L=>L.filter(([id,p,k])=>{const e=document.querySelectorAll('#'+id);return e.length!==1||!e[0].closest('#'+p)||k&&!e[0].closest('#'+k)}),PINDAH);
  cek('rincian ada di lipatan kartunya; kartu pembanding ada di tab 6, 8, dan 11, masing-masing satu',!s.length,s);

  const q=await pg.evaluate(()=>{const t=[...document.querySelectorAll('#qabox tr')].map(r=>[...r.cells].map(c=>c.textContent.trim())),b=x=>t.find(r=>r[0].startsWith(x));
   return{s:LAST.mS,l:LAST.lump.mS,kk:document.querySelector('#hgbox .kk').textContent,k:document.querySelector('#hgbox .kmx').textContent,q100:b('100 '),pmf:b('PMF'),nilai:document.getElementById('qabox').dataset.nilai,r2:document.querySelector('#hrpakai').textContent}});
  cek('Qp Way Apu tetap 518,9 dan 636,7 m³/s; Q100 1.567,0; hujan 2 tahun 96,4 mm',dekat(q.s,518.94)&&dekat(q.l,636.74)&&/518,9 m³\/s pada jam ke-8/.test(q.kk)&&/^518,9/.test(q.k)&&q.q100&&q.q100.includes('1.567,0')&&/PMF 9\.280/.test(q.nilai)&&/96,4/.test(q.r2),q);
  const h=await pg.evaluate(async()=>{const o={};for(const i of ['tdlip','hylip','tcband','hhpar','crlip'])document.getElementById(i).open=true;await ubah('hssp','N');o.kk=document.querySelector('#hgbox .kk').textContent;o.k=document.querySelector('#hgbox .kmx').textContent;
   await ubah('iTd','9');o.td=document.getElementById('tdinfo').textContent;o.buka=['tdlip','hylip','tcband','hhpar','crlip'].filter(i=>!document.getElementById(i).open);o.hy=document.querySelectorAll('#hyout svg').length;o.td9=[LAST.Td,document.getElementById('jjbox').dataset.nilai];await ubah('iTd','6');await ubah('hssp','S');o.q=LAST.mS;return o});
  cek('HSS diganti di bilah atas: kalimat dan kotak hasil ikut (Snyder 516,2)',/516,2 m³\/s/.test(h.kk)&&/Snyder \(digunakan\)/.test(h.k),h);
  cek('lipatan yang dibuka tetap terbuka sesudah hitung ulang; durasi 9 jam dikenali sebagai durasi kritis',!h.buka.length&&h.hy>0&&/sudah durasi kritis/.test(h.td)&&h.td9[0]===9&&h.td9[1]==='Durasi 9 jam'&&dekat(h.q,518.94),h);
  // masukan salah: hasil lama tidak boleh tertinggal di 5.1, 5.2, 5.3, dan 5.4
  const e=await pg.evaluate(async()=>{await ubah('iCp','0');const o={er:!!document.querySelector('#out .er'),sisa:['hgbox','qabox'].filter(i=>document.getElementById(i)),hy:document.getElementById('hyout').textContent,tc:document.getElementById('tcout').textContent};await ubah('iCp','0.6');o.q=LAST&&LAST.mS;return o});
  cek('isian salah: pesan galat tampil dan hasil lama dikosongkan, lalu pulih',e.er&&!e.sisa.length&&e.hy===''&&e.tc===''&&dekat(e.q,518.94),e);
  const r=await pg.evaluate(async()=>{const I=await rcIR(),c=I.filter(b=>b.t==='tbl').map(b=>b.cap);return{h:I.filter(b=>b.t==='h2c').map(b=>b.n+' '+b.x).filter(x=>/^[78]\./.test(x)),g:I.filter(b=>b.t==='img2').reduce((n,b)=>n+b.items.length,0),hms:c.some(x=>/Basin Model/.test(x)),hss:c.some(x=>/Parameter tiap HSS/.test(x)),q:c.some(x=>/Debit semua kala ulang/.test(x)),nT:document.getElementById('iT').options.length}});
  cek('laporan lengkap: bab 7 dan 8 memuat 7 dan 7 subbab (termasuk isian HEC-HMS), hidrograf tiap kala ulang tetap ada',r.h.filter(x=>x[0]==='7').length===7&&r.h.filter(x=>x[0]==='8').length===7&&r.g>=r.nT&&r.hms&&r.hss&&r.q,r);
  await pg.context().close()})();

 // kunci simpan kartu yang pindah memakai awalan tab asalnya, agar pekerjaan lama cocok
 const simpan=(async()=>{const pg=await buka('id',{},{awal:'contoh'});
  const f=await pg.evaluate(async()=>{await ubah('iPa','2');await ubah('hssp','K');await ubah('cil','95');await HidroProyek.save();const F=(await HidroProyek.get(HidroProyek.current().id)).fields;return{k:Object.keys(F).filter(k=>!k.startsWith('#')&&/^p(11|9|3)\W/.test(k)&&!/[|&]sb=/.test(k)),v:[F['#iPa'],F['#hssp'],F['#cil']],thn:Object.keys(F).filter(k=>/thn|fq/i.test(k)).slice(0,6)}});
  await pg.reload();await sleep(1000);await pg.siap();const b=await pg.evaluate(async()=>{await ke(2);return{v:['iPa','hssp','cil'].map(i=>document.getElementById(i).value),kk:document.querySelector('#hgbox .kk').textContent,pmf:qAll(LAST).find(q=>q.T==='PMF').cn,CN:LAST.CN}});
  cek('CN untuk PMF, HSS, dan derajat kepercayaan tersimpan lalu pulih',f.v.join()==='2,K,95'&&b.v.join()==='2,K,95'&&/448,5/.test(b.kk)&&dekat(b.pmf,b.CN),[f,b]);await pg.context().close()})();

 const kosong=(async()=>{const pg=await buka('id',HP,{awal:'kosong'});
  const a=await pg.evaluate(async()=>{await ke(2);const t=['p1','p2'].map(p=>document.getElementById(p)).filter(e=>e.checkVisibility()).map(e=>e.innerText).join(' ');return{t:/518,9|96,4 mm|739,2/.test(t),kg:document.documentElement.classList.contains('kg'),w:document.documentElement.scrollWidth}});
  cek('pekerjaan kosong: tanpa angka Way Apu, tidak melebar',!a.t&&a.kg&&a.w<=360,a);await pg.context().close()})();

 const layar=(async()=>{const ukur=(pg,hp)=>pg.evaluate(async hp=>{const r={lebar:[],k:[],kecil:[],alat:[]};
   const rgb=s=>s.match(/[\d.]+/g).map((v,i)=>/^color\(/.test(s)&&i<3?v*255:+v),lum=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},
    bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,q=rgb(c);if(q.length===3||q[3]>=.99)return q}return document.documentElement.classList.contains('gelap')?[0,0,0]:[255,255,255]};
   for(const t of ['cerah','gelap']){HidroTema.set(t);await jeda(500);for(const p of [1,2]){await ke(p);
     (document.querySelector('[data-flow="open"]')||{click(){}}).click();document.querySelectorAll(`#p${p} details.rin,#p${p} details.lip`).forEach(d=>{d.open=true});await jeda(1200);r.lebar.push(document.documentElement.scrollWidth-innerWidth);
     document.querySelectorAll(`#p${p} .kk,#p${p} .rin li,#p${p} .rin>summary,#p${p} .lip>summary,#p${p} .k b,#p${p} .k span,#p${p} .ingat,#p${p} .w`).forEach(e=>{if(!e.getClientRects().length||!e.textContent.trim())return;const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg(e)),v=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(v<4.5)r.k.push([t,p,e.className||e.tagName,+v.toFixed(2),e.textContent.slice(0,30)])});
     if(hp)document.querySelectorAll(`#p${p} .lip>summary,#p${p} .rin>summary`).forEach(e=>{const b=e.getBoundingClientRect();if(b.height&&b.height<40)r.kecil.push([p,e.textContent.slice(0,20),Math.round(b.height)])});
     r.alat.push([...document.querySelectorAll(`#p${p} .lip .card`)].filter(e=>{const s=getComputedStyle(e);return s.borderTopWidth!=='0px'||s.paddingLeft!=='0px'||[...e.children].some(h=>h.tagName==='H2'&&h.checkVisibility())}).length)}}
   return r},hp);
  const hp=await buka('id',HP),a=await ukur(hp,true);
  cek('HP 360 px: tidak melebar dengan semua kartu dan lipatan terbuka',a.lebar.every(v=>v<=0),a.lebar);cek('HP 360 px: lipatan mudah disentuh (≥ 40 px); isi lipatan tanpa kotak dan judul ganda',!a.kecil.length&&a.alat.every(v=>v===0),[a.kecil.slice(0,8),a.alat]);
  cek('HP: kontras teks ≥ 4,5:1 tema cerah dan gelap',!a.k.length,a.k.slice(0,10));await hp.context().close();
  const lp=await buka('id'),b=await ukur(lp,false);cek('laptop: tidak melebar, kontras ≥ 4,5:1 tema cerah dan gelap',b.lebar.every(v=>v<=0)&&!b.k.length&&b.alat.every(v=>v===0),[b.lebar,b.alat,b.k.slice(0,8)]);await lp.context().close()})();

 const bahasa=Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);const s=await pg.evaluate(async()=>{const o=[];for(const p of [1,2]){await ke(p);document.querySelectorAll(`#p${p} .kk,#p${p} .rin,#p${p} .lip>summary,#p${p} .cc>h2,#p${p} .k,#tdinfo,#hrbox .ingat`).forEach(e=>{const k=e.cloneNode(true);k.querySelectorAll('.notr').forEach(x=>x.remove());o.push(k.textContent.replace(/\s+/g,' '))})}return o});
  const m=s.filter(t=>/(^|[^\p{L}])(yang|dan|dengan|untuk|dari|tidak|belum|atau|dipakai|digunakan|hujan|luas|durasi|jam|tahun|debit|rumus|kurva|semua|hasil)(?!\p{L})/iu.test(t));
  cek(b.toUpperCase()+': judul, kalimat, Rincian, dan kotak angka tab 4 dan 5 diterjemahkan',s.length>46&&!m.length,m.map(t=>t.slice(0,160)));await pg.context().close()}));
 await Promise.all([contoh,simpan,kosong,layar,bahasa].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
