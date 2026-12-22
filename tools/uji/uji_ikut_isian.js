// Uji isian yang mengikuti kartu lain: kedap air dan Cp pasangan 2 mengikuti 3.3 dan 5.1, tanah dan Se kartu pembanding hujan
// efektif mengikuti pasangan 2. Pekerjaan lama yang nilainya berbeda tetap memakai nilai lamanya sampai tombol Samakan ditekan.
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
  cek('bawaan Way Apu: pasangan 1 518,9, pasangan 2 882,7 m³/s, tanpa isian ganda',dekat(a.q1,518.94)&&dekat(a.q2,882.7)&&a.isian===0&&a.kabar==='',a);
  const b=await pg.evaluate(async()=>{await ubah('iImp','20');return st()});
  cek('kedap air 20% di 3.3 dipakai kedua pasangan',b.imp===20&&b.pmimp==='20'&&dekat(b.q1,667.9)&&dekat(b.q2,1000.6236)&&b.kabar==='',b);
  const c=await pg.evaluate(async()=>{await ubah('iImp','0');await ubah('iCp','0.7');return st()});
  cek('Cp 0,7 di 5.1 dipakai pasangan 2',c.cp===.7&&c.pmcp==='0.7'&&dekat(c.q2,1028.8515)&&c.kabar==='',c);
  const d=await pg.evaluate(async()=>{await ubah('khm','ga');await ubah('pmsoil','liat');await ubah('pmse','0.5');return st()});
  cek('jenis tanah dan Se kartu pembanding hujan efektif mengikuti pasangan 2',d.kh.join()==='liat,0.5'&&d.kabar==='',d);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const e=await pg.evaluate(()=>st());
  cek('dibuka lagi: nilai dan Qp sama, tetap mengikuti',e.q1===d.q1&&e.q2===d.q2&&e.kh.join()===d.kh.join()&&e.kabar==='',e);
  const g=await pg.evaluate(async()=>{document.querySelector('#pmbox [data-goto="2|iCp"]').click();await jeda(1500);const r=document.getElementById('iCp').getBoundingClientRect();return[r.height,r.top,innerHeight]});
  cek('tombol Ubah di 5.1 membuka dan menampilkan isian Cp',g[0]>0&&g[1]>=0&&g[1]<g[2],g)})();

 const lama=(async()=>{const pg=await buka();await pg.evaluate(async()=>{await ubah('khm','ga')});
  await pg.lama({'#iImp':'20','#pmimp':'0','#iCp':'0.7','#pmcp':'0.6','#khm':'ga','#khsoil':'liat','#khse':'0.5'});
  const a=await pg.evaluate(()=>st());
  cek('pekerjaan lama yang berbeda: angka pasangan 2 tetap 882,7 dan bedanya ditampilkan',dekat(a.q2,882.7)&&dekat(a.q1,667.9)&&a.pmimp==='0'&&a.pmcp==='0.6'&&a.kh.join()==='liat,0.5'&&a.kabar==='pmbox,khbox',a);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const b=await pg.evaluate(()=>st());
  cek('disimpan dan dibuka lagi: nilai lama tetap',b.q2===a.q2&&b.kabar===a.kabar&&b.kh.join()===a.kh.join(),b);
  await samakan(pg,'pm');await samakan(pg,'kh');const c=await pg.evaluate(()=>st());
  cek('Samakan: memakai nilai kartu sumber, pemberitahuan hilang',c.imp===20&&c.cp===.7&&c.kh.join()==='lempung,0.3'&&c.kabar==='',c);
  await pg.evaluate(()=>HidroProyek.save());await pg.ulang();const d=await pg.evaluate(()=>st());
  cek('sesudah Samakan lalu dibuka lagi: tetap sama',d.q2===c.q2&&d.kabar===''&&d.pmimp==='20',d)})();

 const layar=(async()=>{const pg=await buka('id',HP);await pg.evaluate(async()=>{await ubah('khm','ga')});await pg.lama({'#iImp':'20','#pmimp':'0','#khm':'ga','#khsoil':'liat'});const w={};
  for(const [i,k] of [[2,'pmbox'],[11,'khbox']]){w[k]=await pg.evaluate(async([i,k])=>{document.querySelector(`#nv button[data-i="${i}"]`).click();await jeda();const e=document.getElementById(k);if(e.classList.contains('min'))e.querySelector('h2').click();await jeda(400);
   const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(v=>/^color\(srgb/.test(s)?v*255:+v),lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},bg=x=>{for(;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;if(!/rgba\(.*,\s*0(\.\d+)?\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
   const kon=[];for(const t of ['cerah','gelap']){HidroTema.set(t);await jeda(500);kon.push(Math.min(...[...e.querySelectorAll('.cnlb,.cnv,.ikbeda,.ikbeda span,.ikbeda b,.ikbeda .btn')].map(x=>{const a=lum(rgb(getComputedStyle(x).color)),b=lum(rgb(bg(x)));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)})))}
   const b=e.querySelector('.ikbeda .btn').getBoundingClientRect();return{w:document.documentElement.scrollWidth,L:innerWidth,r:b.right,h:b.height,kon}},[i,k])}
  cek('HP 360 px: tidak melebar, tombol Samakan terlihat; kontras ≥ 4,5:1 cerah dan gelap',Object.values(w).every(x=>x.w<=x.L&&x.r<=x.L&&x.h>=30&&x.kon.every(v=>v>=4.5)),w)})();

 await Promise.all([baru,lama,layar]);
 await Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);await pg.evaluate(async()=>{await ubah('khm','ga')});await pg.lama({'#iImp':'20','#pmimp':'0','#khm':'ga','#khsoil':'liat'});
  const t=await pg.evaluate(()=>[...document.querySelectorAll('#pmbox .dg,#pmbox .ikbeda,#khbox .dg')].map(e=>{const k=e.cloneNode(true);k.querySelectorAll('select').forEach(x=>x.remove());return k.textContent}).join(' | '));
  const m=t.match(/Nilai lama|di sini|sumber|Samakan|Ubah|Kedap|Jenis tanah|Kejenuhan|kering|bawaan|\bLiat\b/);cek(b.toUpperCase()+': keterangan diterjemahkan',!m,m&&t.slice(Math.max(0,m.index-80),m.index+120))}));
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
