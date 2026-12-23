// Uji isian yang mengikuti kartu lain: kedap air dan Cp pasangan 2 mengikuti 3.3 dan 5.1, tanah dan Se kartu pembanding hujan
// efektif mengikuti pasangan 2. Pekerjaan lama yang nilainya berbeda tetap memakai nilai lamanya sampai tombol Samakan ditekan.
// Metode distribusi dan kappa hanya diisi di kartu Pilihan distribusi (4.3); selang kepercayaan dan kurva GPM vs stasiun mengikuti.
// Angka pasangan 2 dihitung per sub-DAS sejak 22 Des 2026 (dulu DAS utuh 882,7); acuan terpisahnya di uji_debit_sama.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_ikut_isian.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t,HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=1000)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.st=()=>{const H=HidroPasangan.hitung(),r=H.rows.find(r=>r.T===2),v=i=>{const e=document.getElementById(i);return e&&e.value};
    return{q1:r.Q1,q2:r.Q2,imp:HidroPasangan.ST.imp,cp:H.cp,pmimp:v('pmimp'),pmcp:v('pmcp'),kh:[v('khsoil'),v('khse')],kabar:[...document.querySelectorAll('.ikbeda')].map(e=>e.closest('.card').id).join(),
     isian:document.querySelectorAll('#pmbox input:not([type=hidden])#pmimp,#pmbox input:not([type=hidden])#pmcp,#khbox select#khsoil').length}}},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||!LAST||!LAST.sd||!window.HidroProyek||!HidroProyek.current()||c.contains('booting')||c.contains('restoring')||document.getElementById('skel')||!document.getElementById('pmbox');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},null,{timeout:120000});
  pg.ulang=async()=>{await pg.reload();await sleep(1000);await pg.siap()};
  // tiru simpanan versi lama: isian di kartu pembanding berbeda dari kartu sumber
  pg.lama=async u=>{await pg.evaluate(async u=>{await HidroProyek.save();const p=await HidroProyek.get(HidroProyek.current().id);Object.assign(p.fields,u);await HidroProyek.put(p)},u);await pg.ulang()};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek,null,{timeout:90000});await sleep(1500);
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji ikut',meta:{data:'contoh'}})})]);await pg.siap();return pg};
 const samakan=async(pg,k)=>{await pg.evaluate(k=>{document.querySelector(`[data-samakan="${k}"]`).click()},k);await sleep(600)};

 const baru=(async()=>{const pg=await buka();const a=await pg.evaluate(()=>st());
  cek('bawaan Way Apu: pasangan 1 518,9, pasangan 2 710,9 m³/s, tanpa isian ganda',dekat(a.q1,518.94)&&dekat(a.q2,710.8968)&&a.isian===0&&a.kabar==='',a);
  const b=await pg.evaluate(async()=>{await ubah('iImp','20');return st()});
  cek('kedap air 20% di 3.3 dipakai kedua pasangan',b.imp===20&&b.pmimp==='20'&&dekat(b.q1,667.9)&&dekat(b.q2,809.318)&&b.kabar==='',b);
  const c=await pg.evaluate(async()=>{await ubah('iImp','0');await ubah('iCp','0.7');return st()});
  cek('Cp 0,7 di 5.1 dipakai pasangan 2',c.cp===.7&&c.pmcp==='0.7'&&dekat(c.q2,754.3838)&&c.kabar==='',c);
  const d=await pg.evaluate(async()=>{await ubah('khm','ga');await ubah('pmsoil','liat');await ubah('pmse','0.5');return st()});
  cek('jenis tanah dan Se kartu pembanding hujan efektif mengikuti pasangan 2',d.kh.join()==='liat,0.5'&&d.kabar==='',d);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const e=await pg.evaluate(()=>st());
  cek('dibuka lagi: nilai dan Qp sama, tetap mengikuti',e.q1===d.q1&&e.q2===d.q2&&e.kh.join()===d.kh.join()&&e.kabar==='',e);
  const g=await pg.evaluate(async()=>{return[document.querySelector('#pmbox [data-ikut="pmcp"]').closest('.fld').querySelector('small').textContent,document.getElementById('iCp').closest('.card').querySelector('h2 .stn').textContent,document.querySelectorAll('main [data-goto]').length]});
  cek('Cp di pasangan 2 hanya menyebut nomor kartu isiannya, tanpa tombol lompat',g[0].endsWith('Diisi di '+g[1])&&g[2]===0,g)})();

 const lama=(async()=>{const pg=await buka();await pg.evaluate(async()=>{await ubah('khm','ga')});
  await pg.lama({'#iImp':'20','#pmimp':'0','#iCp':'0.7','#pmcp':'0.6','#khm':'ga','#khsoil':'liat','#khse':'0.5'});
  const a=await pg.evaluate(()=>st());
  cek('pekerjaan lama yang berbeda: angka pasangan 2 tetap 710,9 dan bedanya ditampilkan',dekat(a.q2,710.8968)&&dekat(a.q1,667.9)&&a.pmimp==='0'&&a.pmcp==='0.6'&&a.kh.join()==='liat,0.5'&&a.kabar==='pmbox,khbox',a);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const b=await pg.evaluate(()=>st());
  cek('disimpan dan dibuka lagi: nilai lama tetap',b.q2===a.q2&&b.kabar===a.kabar&&b.kh.join()===a.kh.join(),b);
  await samakan(pg,'pm');await samakan(pg,'kh');const c=await pg.evaluate(()=>st());
  cek('Samakan: memakai nilai kartu sumber, pemberitahuan hilang',c.imp===20&&c.cp===.7&&c.kh.join()==='lempung,0.3'&&c.kabar==='',c);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const d=await pg.evaluate(()=>st());
  cek('sesudah Samakan lalu dibuka lagi: tetap sama',d.q2===c.q2&&d.kabar===''&&d.pmimp==='20',d)})();

 const hujan=(async()=>{const pg=await buka();const t=()=>pg.evaluate(()=>({m:document.getElementById('mrM').value,iM:document.getElementById('iM').value,c:[CDF.meth,document.getElementById('cdfm').value],i:[CI.dist,document.getElementById('cim').value],
   judul:[...document.querySelectorAll('#cdfbox [data-ikut],#cibox [data-ikut]')].map(e=>e.textContent).join('|'),q:cdfData().find(s=>s.id==='areal1'||s.id==='areal0').q,ci:document.querySelector('#cibox table').textContent.length,kabar:[...document.querySelectorAll('.ikbeda')].map(e=>e.closest('.card').id).join(),
   n:document.querySelectorAll('#kap').length+','+document.querySelectorAll('#p11 select#cim,#p11 select#cdfm').length,di:!!document.querySelector('#mrbox #kap'),kap:document.getElementById('kap').value,iK:document.getElementById('iK').value,kv:document.getElementById('kapv').textContent,qs:LAST.mS,no:['cdfm','cim'].map(i=>document.querySelector(`[data-ikut="${i}"]`).closest('.fld').querySelector('.sdnj').textContent).join(),mr:document.querySelector('#mrbox h2 .stn').textContent}));
  const a=await t();cek('distribusi dan kappa hanya diisi di '+a.mr+'; nomor rujukan benar',a.n==='1,0'&&a.di&&a.m==='gev'&&a.c.join()==='gev,gev'&&a.i.join()==='gev,gev'&&a.no.split(',').every(x=>x===a.mr)&&dekat(a.qs,518.94)&&a.kabar==='',a);
  await pg.evaluate(async()=>{await ubah('mrM','ln3')});const b=await t();
  cek('metode diganti: hidrograf, selang kepercayaan, dan kurva GPM vs stasiun ikut',b.iM==='ln3'&&b.c.join()==='ln3,ln3'&&b.i.join()==='ln3,ln3'&&b.judul==='Log Normal 3 parameter|Log Normal 3 parameter'&&b.q.every(isFinite)&&b.q[7]!==a.q[7]&&b.qs!==a.qs,b);
  await pg.evaluate(async()=>{await ubah('mrM','gevK');document.querySelector('#nv button[data-i="1"]').click();await jeda();const x=document.getElementById('mrbox');if(x.classList.contains('min'))x.querySelector('h2').click();await jeda(400);const e=document.getElementById('kap');e.scrollIntoView();e.focus();e.select()});await pg.keyboard.type('0.25',{delay:120});await sleep(900);
  const c=await t(),fk=await pg.evaluate(()=>document.activeElement.id);
  cek('kappa diketik di 4.3 tanpa terputus, dipakai di semua tempat',c.kap==='0.25'&&c.iK==='0.25'&&c.kv==='0,25'&&fk==='kap'&&c.qs!==b.qs,[c.kap,c.iK,c.kv,fk]);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const d=await t();cek('dibuka lagi: metode, kappa, dan Qp sama',d.m==='gevK'&&d.kap==='0.25'&&d.qs===c.qs&&d.kabar==='',d);
  await pg.evaluate(()=>render());await sleep(900);const g=await t();cek('tab 4 digambar ulang: kappa tetap satu isian',g.n==='1,0'&&g.kap==='0.25'&&g.m==='gevK',g);
  await pg.lama({'#iM':'lp3','#mrM':'lp3','#cdfm':'gumbel','#cim':'gevL'});const e=await t();
  cek('pekerjaan lama dengan distribusi berbeda: pilihan lama tetap dan ditampilkan bedanya',e.iM==='lp3'&&e.c.join()==='gumbel,gumbel'&&e.i.join()==='gevL,gevL'&&e.kabar.split(',').sort().join()==='cibox,pttbox',e);
  await samakan(pg,'cdf');await samakan(pg,'ci');const h=await t();cek('Samakan pada kedua kartu',h.c.join()==='lp3,lp3'&&h.i.join()==='lp3,lp3'&&h.kabar==='',h)})();

 // HSS dipilih sekali di bilah atas tab 5 (#hssp)
 const hss=(async()=>{const pg=await buka();
  await pg.evaluate(async()=>{await ubah('rvtab','100\t0\n110\t5\n120\t20\n130\t60');await ubah('rvc','120');await ubah('rvb','50')});
  const t=()=>pg.evaluate(()=>{const v=i=>document.getElementById(i).value,q=k=>LAST['q'+k];return{p:v('hssp'),n:document.querySelectorAll('#hssp').length+','+document.querySelectorAll('select#sbh,select#snh,select#kphss,select#kvh,select#rvh').length,
   k:[v('sbh'),v('snh'),v('kphss'),v('kvh'),v('rvh')].join(),s:[SB.hss,SN.hss,HidroHss.ikut.kp.nilai(),KV.hss,KV.rh].join(),qp:[LAST.mS,LAST.mN,LAST.mI,LAST.mK],
   rv:document.querySelector('#rvres .k b').textContent,mx:f(Math.max(...q(KV.rh)),1)+' m³/s',kabar:[...document.querySelectorAll('.ikbeda')].map(e=>e.closest('.card').id).sort().join(),kal:[KV.cn,KV.kt].join(),
   no:[...new Set([...document.querySelectorAll('[data-ikut="sbh"],[data-ikut="snh"],[data-ikut="kphss"],[data-ikut="kvh"],[data-ikut="rvh"]')].map(e=>e.closest('.fld').querySelector('small').textContent.replace(/.*Dipilih/,'Dipilih')))].join('|'),hb:'Dipilih di bilah atas tab 5.'}});
  const a=await t();cek('HSS hanya dipilih di bilah atas tab 5; bawaan SCS, Qp 518,9, lima kartu mengikuti',a.n==='1,0'&&a.p==='S'&&a.k==='S,S,S,S,S'&&a.s===a.k&&a.no===a.hb&&dekat(a.qp[0],518.94)&&a.rv===a.mx&&a.kabar==='',a);
  await pg.evaluate(async()=>{KV.cn=80;KV.kt=1.2;await ubah('hssp','N')});const b=await t();
  cek('pilih Snyder: lima kartu ikut, inflow waduk = hidrograf Snyder, kalibrasi SCS dilepas',b.p==='N'&&b.k==='N,N,N,N,N'&&b.s===b.k&&b.rv===b.mx&&b.rv!==a.rv&&b.kal===',1'&&b.kabar==='',b);
  cek('keempat hidrograf tidak berubah oleh pilihan HSS',b.qp.join()===a.qp.join(),[a.qp,b.qp]);
  const kd=await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="2"]').click();for(let i=0;i<20&&!/Qp Snyder/.test(document.getElementById('sub').textContent);i++)await jeda(300);return document.getElementById('sub').textContent});
  cek('ringkasan tab 5 menyebut debit Snyder yang dipakai',/Qp Snyder 516,2 m³\/s$/.test(kd),kd);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const c=await t();cek('dibuka lagi: pilihan HSS dan inflow waduk sama',c.p==='N'&&c.k===b.k&&c.rv===b.rv&&c.kabar==='',c);
  await pg.evaluate(async()=>{const p=await HidroProyek.get(HidroProyek.current().id);delete p.fields['#hssp'];Object.assign(p.fields,{'#sbh':'K','#snh':'S','#kphss':'S','#kvh':'S','#rvh':'N'});HidroProyek.current().fields=p.fields;await HidroProyek.put(p)});await pg.ulang();const d=await t();
  cek('pekerjaan lama dengan HSS berbeda: inflow waduk tetap Snyder, bedanya ditampilkan',d.p==='S'&&d.k==='K,S,S,S,N'&&d.s===d.k&&d.rv===b.rv&&d.kabar==='dasbox,rvbox',d);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const e=await t();cek('disimpan dan dibuka lagi: HSS lama tetap',e.k===d.k&&e.rv===d.rv&&e.kabar===d.kabar,e);
  await samakan(pg,'hss-rv');await samakan(pg,'hss-sb');await sleep(600);const g=await t();cek('Samakan: waduk dan sub-DAS memakai HSS kartu sumber',g.k==='S,S,S,S,S'&&g.rv===a.rv&&g.kabar==='',g)})();

 // data waduk diisi di 8.1; kartu 5.11 dan 8.2 menawarkan turunannya. Kerapatan jaringan D 5.1 mengikuti kartu HSS Gama I
 const waduk=(async()=>{const pg=await buka();
  const t=()=>pg.evaluate(()=>{const v=i=>document.getElementById(i).value,x=i=>document.getElementById(i).textContent;return{k:[v('krbhw'),v('krbv'),v('krbas')].join(),h:v('sjh'),kw:x('krbwd'),sw:x('sjwd'),qp:x('krbres').slice(0,60),D:v('iQbD'),Dt:document.querySelector('[data-ikut="iQbD"]').textContent,qb:v('iQb'),q:LAST.mS,kabar:[...document.querySelectorAll('.ikbeda [data-samakan]')].map(e=>e.dataset.samakan).join()}});
  const klik=async s=>{await pg.evaluate(s=>document.querySelector(s).click(),s);await sleep(700)};
  const a=await t();cek('waduk kosong: 5.11 dan 8.2 menunjuk 8.1, isian tidak diisi sendiri',/belum diisi/.test(a.kw)&&/8\.1/.test(a.kw)&&/8\.1/.test(a.sw)&&a.k===',,'&&a.h==='',a);
  await pg.evaluate(async()=>{await ubah('rvtab','100\t0\n110\t5\n120\t20\n130\t60');await ubah('rvc','120');await ubah('rvb','50');await ubah('rvtop','128')});const b=await t();
  // hitungan tangan: S(128) = 20 + 40·0,8 = 52 juta m³; h = 28 m; A = 40/10 = 4 km²
  cek('waduk terisi: ditawarkan hw 28 m, Vw 52 juta m³, 4 km², h 28 m; isian belum berubah',/hw 28,00 m, Vw 52,000 juta m³, 4,000 km²/.test(b.kw)&&/h 28,00 m/.test(b.sw)&&b.k===',,'&&b.h===''&&b.q===a.q,b);
  await klik('[data-waduk="krbwd"]');await klik('[data-waduk="sjwd"]');const c=await t();
  cek('Pakai angka ini: isian terisi dan keruntuhan dihitung',c.k==='28,52,4'&&c.h==='28'&&/^Sama dengan/.test(c.kw)&&/^Sama dengan/.test(c.sw)&&/Qp bobol/.test(c.qp),c);
  await pg.evaluate(async()=>{await ubah('krbhw','25');await ubah('rvtop','126')});const d=await t();
  cek('isian sendiri tidak ditimpa saat data waduk berubah; angka baru hanya ditawarkan',d.k==='25,52,4'&&d.h==='28'&&/hw 26,00 m, Vw 44,000/.test(d.kw)&&/h 26,00 m/.test(d.sw),d);
  await pg.evaluate(async()=>{await ubah('krbmode','piping')});const e=await t();cek('piping memakai muka air awal (mercu 120 m): hw 20 m, Vw 20 juta m³',/muka air awal 120,00 m/.test(e.kw)&&/hw 20,00 m, Vw 20,000/.test(e.kw),e.kw);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const g=await t();cek('dibuka lagi: isian sama',g.k===d.k&&g.h===d.h&&g.kw===e.kw&&g.q===a.q,g);
  await pg.evaluate(async()=>{await ubah('gD','0.8');document.getElementById('qbgama').click();await jeda()});const h=await t(),A=await pg.evaluate(()=>+document.getElementById('iA').value),qb=0.4751*A**0.6444*0.8**0.943;
  cek('D diisi di kartu HSS Gama I: dipakai rumus Qb di 5.1',a.Dt==='belum diisi'&&h.D==='0.8'&&h.Dt==='0,8'&&dekat(+h.qb,qb,0.006)&&h.kabar==='',[h,qb]);
  await pg.lama({'#iQbD':'0.5','#gD':'0.8'});const i=await t();cek('pekerjaan lama dengan D berbeda: nilai lama tetap, bedanya ditampilkan',i.D==='0.5'&&i.Dt==='0,5'&&i.kabar==='qbd'&&i.qb===h.qb,i);
  await samakan(pg,'qbd');const j=await t();cek('Samakan D',j.D==='0.8'&&j.kabar==='',j)})();

 // penyusun dan kualitas PDF laporan lengkap (11.2) mengikuti 11.1
 const laporan=(async()=>{const pg=await buka();
  const t=()=>pg.evaluate(async()=>{const v=i=>document.getElementById(i).value,x=i=>document.querySelector(`[data-ikut="${i}"]`).textContent;const c=(await rcIR()).find(o=>o.t==='cover');return{rp:[v('rpa'),v('rpdpi')].join(),rc:[v('rco'),v('rcdpi')].join(),pakai:[RC.by,RC.dpi].join(),teks:[x('rco'),x('rcdpi')],sampul:c.by,judul:c.title,kabar:!!document.querySelector('[data-samakan="lap"]'),n:document.querySelectorAll('select#rcdpi,#rco:not([type=hidden])').length,
   no:document.querySelector('[data-ikut="rco"]').closest('.fld').querySelector('.sdnj').textContent,na:document.querySelector('#rpcard h2 .stn').textContent}});
  const a=await t();cek('penyusun dan kualitas PDF hanya diisi di '+a.na,a.n===0&&a.no===a.na&&a.rc===',150'&&a.teks[0]==='belum diisi'&&a.sampul==='[Nama penyusun]'&&!a.kabar,a);
  await pg.evaluate(async()=>{await ubah('rpa','Budi & Sari');await ubah('rpdpi','300')});const b=await t();
  cek('diisi di 11.1: sampul dan kualitas laporan lengkap ikut, judul laporan tetap sendiri',b.rc==='Budi & Sari,300'&&b.pakai===b.rc&&b.teks[0]==='Budi & Sari'&&/^300 DPI/.test(b.teks[1])&&b.sampul==='Budi & Sari'&&b.judul===a.judul&&!b.kabar,b);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const c=await t();cek('dibuka lagi: identitas laporan sama',c.rc===b.rc&&c.pakai===b.pakai&&c.sampul===b.sampul&&!c.kabar,c);
  await pg.lama({'#rpa':'Budi','#rco':'Dinas PU','#rpdpi':'150','#rcdpi':'200'});const d=await t();
  cek('pekerjaan lama dengan penyusun berbeda: nilai lama tetap, bedanya ditampilkan',d.pakai==='Dinas PU,200'&&d.sampul==='Dinas PU'&&d.kabar,d);
  await samakan(pg,'lap');const e=await t();cek('Samakan identitas laporan',e.pakai==='Budi,150'&&e.sampul==='Budi'&&!e.kabar,e)})();

 const layar=(async()=>{const pg=await buka('id',HP);await pg.evaluate(async()=>{await ubah('khm','ga')});await pg.lama({'#iImp':'20','#pmimp':'0','#khm':'ga','#khsoil':'liat'});const w={};
  for(const [i,k] of [[11,'pmbox'],[11,'khbox']]){w[k]=await pg.evaluate(async([i,k])=>{document.querySelector(`#nv button[data-i="${i}"]`).click();await jeda();const e=document.getElementById(k);if(e.classList.contains('min'))e.querySelector('h2').click();await jeda(400);
   const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(v=>/^color\(srgb/.test(s)?v*255:+v),lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},bg=x=>{for(;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;if(!/rgba\(.*,\s*0(\.\d+)?\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
   const kon=[];for(const t of ['cerah','gelap']){HidroTema.set(t);await jeda(500);kon.push(Math.min(...[...e.querySelectorAll('.cnlb,.cnv,.ikbeda,.ikbeda span,.ikbeda b,.ikbeda .btn')].map(x=>{const a=lum(rgb(getComputedStyle(x).color)),b=lum(rgb(bg(x)));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)})))}
   const b=e.querySelector('.ikbeda .btn').getBoundingClientRect();return{w:document.documentElement.scrollWidth,L:innerWidth,r:b.right,h:b.height,kon}},[i,k])}
  cek('HP 360 px: tidak melebar, tombol Samakan terlihat; kontras ≥ 4,5:1 cerah dan gelap',Object.values(w).every(x=>x.w<=x.L&&x.r<=x.L&&x.h>=30&&x.kon.every(v=>v>=4.5)),w)})();

 await Promise.all([baru,lama,hujan]);await Promise.all([hss,waduk,laporan]);await layar;
 await Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);await pg.evaluate(async()=>{await ubah('khm','ga')});await pg.lama({'#iImp':'20','#pmimp':'0','#khm':'ga','#khsoil':'liat'});
  const t=await pg.evaluate(()=>[...document.querySelectorAll('#pmbox .dg,#pmbox .ikbeda,#khbox .dg')].map(e=>{const k=e.cloneNode(true);k.querySelectorAll('select').forEach(x=>x.remove());return k.textContent}).join(' | '));
  const m=t.match(/Nilai lama|di sini|sumber|Samakan|Ubah|Kedap|Jenis tanah|Kejenuhan|kering|bawaan|\bLiat\b/);cek(b.toUpperCase()+': keterangan diterjemahkan',!m,m&&t.slice(Math.max(0,m.index-80),m.index+120))}));
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
