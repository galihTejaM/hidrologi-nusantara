// Uji susunan tab 6, 7, 8, 9, dan 11: 12/3/3/3/4 kartu, satu kalimat per kartu, Rincian paling banyak tiga butir, lipatan tidak menutup saat hitung ulang,
// hasil tiap kartu tetap, laporan mengikuti nama dan nomor kartu, simpan-pulihkan, pekerjaan kosong, HP 360 px, laptop, kontras, dan 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_susunan_tab_6_11.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t,HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
// data-i bagian → [nomor tab, judul kartu]
const SUSUN={11:[6,['Kepekaan parameter','Skenario otomatis','Banjir kejadian nyata','Dua pasangan metode','HSS Gama I','Metode hujan efektif','Metode Rasional dan rumus lama','Hasil program lain','Pengaruh tahun tertentu','Selang kepercayaan','Uji statistik lanjutan','Hujan rencana per titik']],
 8:[7,['Kalibrasi','Frekuensi debit tercatat','Saran HSS']],9:[8,['Geometri bangunan','Penelusuran banjir waduk','Banjir desain dan tinggi jagaan','Keruntuhan bendungan']],
 10:[9,['Evapotranspirasi','Debit andalan','Perkiraan musim']],3:[11,['Naskah artikel','Laporan perhitungan','Excel berumus','Isian HEC-HMS']]},TAB=[11,8,9,10,3];
// kartu lama yang kini menjadi lipatan: [id, bagian, kartu induk]
const LIPAT=[['snbox','p11','kppbox'],['rsbox','p11','rsgbox'],['snibox','p11','rsgbox'],['ksbox','p11','ujlbox'],['mlebox','p11','ujlbox'],['stlbox','p11','ujlbox']];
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
  const a=await pg.evaluate(async T=>{const o={},tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';for(const p of T){await ke(p);
    o[p]=[...document.querySelectorAll(`#p${p} .cc`)].map(k=>{const h=k.querySelector('h2');return{no:tx(h.querySelector('.stn')),t:h.dataset.k,kk:[...k.querySelectorAll('.kk')].map(tx),rin:[...k.querySelectorAll('details.rin')].map(d=>d.querySelectorAll('li').length)}})}
   o.no=[...document.querySelectorAll('main h2 .stn')].map(e=>e.textContent);o.ruj=[...document.querySelectorAll('main .sdnj')].map(e=>e.textContent.trim()).filter(Boolean);
   const id=[...document.querySelectorAll('[id]')].map(e=>e.id);o.ganda=id.filter((x,i)=>id.indexOf(x)!==i);return o},TAB);
  for(const p of TAB){const [n,L]=SUSUN[p];cek(`tab ${n}: ${L.length} kartu berurutan`,JSON.stringify(a[p].map(k=>k.t))===JSON.stringify(L)&&a[p].every((k,i)=>k.no===n+'.'+(i+1)),a[p].map(k=>[k.no,k.t]))}
  const K=TAB.flatMap(p=>a[p]);
  cek('tiap kartu punya tepat satu kalimat penjelasan',K.every(k=>k.kk.length===1&&/^.+[^.]\.$/.test(k.kk[0])&&!/\. [A-Z]/.test(k.kk[0])),K.filter(k=>k.kk.length!==1||!/\.$/.test(k.kk[0])).map(k=>[k.t,k.kk]));
  cek('Rincian paling banyak tiga butir',K.every(k=>k.rin.every(n=>n>0&&n<=3)),K.map(k=>[k.t,k.rin]));
  cek('semua nomor kartu yang dirujuk memang ada, tidak ada id ganda',a.ruj.length>5&&a.ruj.every(n=>a.no.includes(n))&&!a.ganda.length,[a.ruj.filter(n=>!a.no.includes(n)),a.ganda]);
  const s=await pg.evaluate(L=>L.filter(([id,p,k])=>{const e=document.querySelectorAll('#'+id);return e.length!==1||!e[0].closest('#'+p)||!e[0].closest('#'+k)}),LIPAT);
  cek('kartu yang digabung ada di lipatan kartu induknya, masing-masing satu',!s.length,s);
  const q=await pg.evaluate(()=>({s:LAST.mS,l:LAST.lump.mS,pm:document.getElementById('pmbox').textContent,g:document.getElementById('gamabox').textContent.length,da:document.getElementById('damock').textContent}));
  cek('Qp Way Apu tetap 518,9 dan 636,7 m³/s; pasangan 2 tetap 710,9; Q80 tetap 1,65',dekat(q.s,518.94)&&dekat(q.l,636.74)&&/710,9/.test(q.pm)&&/1,65/.test(q.da),[q.s,q.l,/710,9/.test(q.pm),/1,65/.test(q.da)]);

  // data uji: kejadian banjir, debit tahunan, dan waduk; lipatan yang dibuka harus tetap terbuka
  const h=await pg.evaluate(async()=>{const o={},L=LAST,ev=s=>L.ord.map((h,i)=>`${i+1}\t${h.toFixed(2)}\t${(L.qS[i+1]*s).toFixed(1)}`).concat([...Array(30)].map((_,k)=>{const t=L.ord.length+k+1;return `${t}\t0\t${((L.qS[t]||0)*s).toFixed(1)}`})).join('\n');
   const lip=b=>[...document.querySelectorAll('#'+b+' details[id]')],buka=b=>lip(b).forEach(d=>{d.open=true}),tutup=b=>lip(b).filter(d=>!d.open).map(d=>d.id);
   await ke(8);await ubah('kv1',ev(1));buka('kvbox');[...document.querySelectorAll('#kvbox button')].find(b=>/Kalibrasi otomatis/.test(b.textContent)).click();await jeda(2500);o.kv=document.getElementById('kvres').textContent;o.kvt=tutup('kvbox');
   const t=document.querySelector('#qfbox textarea');await ubah(t.id,[...Array(25)].map((_,i)=>`${1998+i}\t${Math.round(300+Math.abs(Math.sin(i*7.3))*500)}`).join('\n'));o.qf=document.getElementById('qfbox').textContent;o.ph=document.getElementById('phbox').textContent;
   await ke(9);buka('rvbox');buka('sjbox');buka('krbox');await ubah('rvh',document.getElementById('rvh').value);o.rv=[...tutup('rvbox'),...tutup('sjbox'),...tutup('krbox')];
   await ke(11);buka('kppbox');buka('pmbox');buka('rsgbox');buka('ujlbox');const v=document.getElementById('iCN').value;await ubah('iCN','80');await jeda(1500);o.t11=['kppbox','pmbox','rsgbox','ujlbox'].flatMap(tutup);await ubah('iCN',v);await jeda(1500);o.q=LAST.mS;return o});
  cek('7.1 kalibrasi pada data tiruan dari model sendiri: MEMENUHI; 7.2 dan 7.3 terisi dari debit tahunan',/MEMENUHI/.test(h.kv)&&!/BELUM MEMENUHI/.test(h.kv)&&/m³\/s/.test(h.qf)&&/HSS/.test(h.ph),[h.kv.slice(0,300),h.qf.slice(0,200)]);
  cek('lipatan yang dibuka tetap terbuka sesudah hitung ulang di tab 6, 7, dan 8; Qp kembali 518,9',!h.kvt.length&&!h.rv.length&&!h.t11.length&&dekat(h.q,518.94),[h.kvt,h.rv,h.t11,h.q]);
  const r=await pg.evaluate(async()=>{const I=await rcIR(),A=I.filter(b=>b.t==='h2c'||b.t==='h1'||b.t==='h1c').map(b=>(b.n||'')+' '+b.x);return{A,teks:I.map(b=>[b.x,b.cap,b.y].filter(v=>typeof v==='string').join(' ')).join(' ')}});
  cek('laporan 11.2 memuat bab kalibrasi, waduk, dan debit andalan memakai nama kartu yang baru; nama lama tidak ada',['Kalibrasi','Penelusuran banjir waduk','Debit andalan','Kepekaan parameter'].every(n=>r.A.some(x=>x.includes(n)))&&!/Ruang chat|undefined|NaN/.test(r.teks),r.A);
  await pg.context().close()})();

 const simpan=(async()=>{const pg=await buka('id',{},{awal:'contoh'});
  const ID=await pg.evaluate(async T=>{const o={};for(const p of T){await ke(p);for(const e of document.querySelectorAll(`#p${p} :is(input[type=number],input.angka)[id]`)){if(o[e.id]||Object.keys(o).filter(k=>e.closest('.cc')&&document.getElementById(k)&&document.getElementById(k).closest('.cc')===e.closest('.cc')).length>1||e.disabled||e.readOnly)continue;const v=+e.value,b=String(e.max&&v*1.1>+e.max?+(v*.9).toFixed(3):v?+(v*1.1).toFixed(3):e.min>0?e.min:1);if(e.step==='1'&&b%1)continue;o[e.id]=b}}
    for(const [k,v] of Object.entries(o)){const e=document.getElementById(k);if(!e){delete o[k];continue}await ubah(k,v)}for(const k in o){const e=document.getElementById(k);if(!e)delete o[k];else o[k]=e.value}await HidroProyek.save();return o},TAB);
  await pg.reload();await sleep(1000);await pg.siap();
  const b=await pg.evaluate(async([T,ID])=>{for(const p of T)await ke(p);return Object.keys(ID).filter(k=>!document.getElementById(k)||document.getElementById(k).value!==ID[k]).map(k=>[k,ID[k],(document.getElementById(k)||{}).value])},[TAB,ID]);
  cek(`${Object.keys(ID).length} isian tab 6–11 tersimpan dan pulih sama`,Object.keys(ID).length>=8&&!b.length,[b,ID]);await pg.context().close()})();

 const kosong=(async()=>{const pg=await buka('id',HP,{awal:'kosong'});
  const a=await pg.evaluate(async T=>{const o=[];for(const p of T){await ke(p);const e=document.getElementById('p'+p);if(e.checkVisibility())o.push(e.innerText)}const t=o.join(' ');return{t:(t.match(/518,9|96,4 mm|739,2|451,26|Way Apu/g)||[]),w:document.documentElement.scrollWidth}},TAB);
  cek('pekerjaan kosong: tanpa angka Way Apu di tab 6–11, tidak melebar',!a.t.length&&a.w<=360,a);await pg.context().close()})();

 const layar=(async()=>{const ukur=(pg,hp)=>pg.evaluate(async hp=>{const r={lebar:[],k:[],kecil:[],alat:[]};
   const rgb=s=>s.match(/[\d.]+/g).map((v,i)=>/^color\(/.test(s)&&i<3?v*255:+v),lum=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},
    bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,q=rgb(c);if(q.length===3||q[3]>=.99)return q}return document.documentElement.classList.contains('gelap')?[0,0,0]:[255,255,255]};
   for(const t of ['cerah','gelap']){HidroTema.set(t);await jeda(500);for(const p of [11,8,9,10,3]){await ke(p);
     (document.querySelector('[data-flow="open"]')||{click(){}}).click();document.querySelectorAll(`#p${p} details.rin,#p${p} details.lip`).forEach(d=>{d.open=true});await jeda(1200);r.lebar.push(document.documentElement.scrollWidth-innerWidth);
     document.querySelectorAll(`#p${p} .kk,#p${p} .rin li,#p${p} .rin>summary,#p${p} .lip>summary,#p${p} .k b,#p${p} .k span,#p${p} .ingat,#p${p} .w`).forEach(e=>{if(!e.getClientRects().length||!e.textContent.trim())return;const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg(e)),v=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(v<4.5)r.k.push([t,p,e.className||e.tagName,+v.toFixed(2),e.textContent.slice(0,30)])});
     if(hp)document.querySelectorAll(`#p${p} .lip>summary,#p${p} .rin>summary`).forEach(e=>{const b=e.getBoundingClientRect();if(b.height&&b.height<40)r.kecil.push([p,e.textContent.slice(0,20),Math.round(b.height)])});
     r.alat.push([...document.querySelectorAll(`#p${p} .lip .card`)].filter(e=>{const s=getComputedStyle(e);return s.borderTopWidth!=='0px'||s.paddingLeft!=='0px'||[...e.children].some(h=>h.tagName==='H2'&&h.checkVisibility())}).length)}}
   return r},hp);
  const hp=await buka('id',HP),a=await ukur(hp,true);
  cek('HP 360 px: tidak melebar dengan semua kartu dan lipatan terbuka',a.lebar.every(v=>v<=0),a.lebar);cek('HP 360 px: lipatan mudah disentuh (≥ 40 px); isi lipatan tanpa kotak dan judul ganda',!a.kecil.length&&a.alat.every(v=>v===0),[a.kecil.slice(0,8),a.alat]);
  cek('HP: kontras teks ≥ 4,5:1 tema cerah dan gelap',!a.k.length,a.k.slice(0,10));await hp.context().close();
  const lp=await buka('id'),b=await ukur(lp,false);cek('laptop: tidak melebar, kontras ≥ 4,5:1 tema cerah dan gelap',b.lebar.every(v=>v<=0)&&!b.k.length&&b.alat.every(v=>v===0),[b.lebar,b.alat,b.k.slice(0,8)]);await lp.context().close()})();

 const bahasa=Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);const s=await pg.evaluate(async()=>{const o=[];for(const p of [11,8,9,10,3]){await ke(p);document.querySelectorAll(`#p${p} .kk,#p${p} .rin,#p${p} .lip>summary,#p${p} .cc>h2,#p${p} .k`).forEach(e=>{const k=e.cloneNode(true);k.querySelectorAll('.notr').forEach(x=>x.remove());o.push(k.textContent.replace(/\s+/g,' '))})}return o});
  const m=s.filter(t=>/(^|[^\p{L}])(yang|dan|dengan|untuk|dari|tidak|belum|atau|dipakai|digunakan|hujan|luas|durasi|jam|tahun|debit|rumus|kurva|semua|hasil)(?!\p{L})/iu.test(t));
  cek(b.toUpperCase()+': judul, kalimat, Rincian, dan kotak angka tab 6–11 diterjemahkan',s.length>60&&!m.length,m.map(t=>t.slice(0,160)));await pg.context().close()}));
 await Promise.all([contoh,simpan,kosong,layar,bahasa].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
