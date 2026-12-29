// Uji susunan tab 1–3: jumlah dan urutan kartu, satu kalimat per kartu, Rincian paling banyak tiga butir, rujukan nomor kartu benar,
// parameter DAS terisi sendiri dari KML tanpa menimpa ketikan pengguna atau pekerjaan tersimpan, kunci simpan tabel sub-DAS tetap,
// HP 360 px, laptop, kontras tema cerah dan gelap, dan 4 bahasa.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_susunan_awal.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=0.05)=>Math.abs(a-b)<=t,HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true};
const SUSUN={0:['Impor data','Rentang tahun dan kualitas data','Grafik hujan'],4:['Data stasiun','Metode koreksi','Keputusan'],
 6:['Batas DAS dan sungai','Nilai CN','Parameter DAS','Hujan wilayah','Bobot titik GPM','Ct dan Cp tanpa data debit']};
// DAS rekaan: dua sub-DAS dan satu sungai tiga ruas dari hulu ke hilir (Z 420, 90, 20 m); sungai = false memberi batas DAS saja
const kotak=(n,x0,x1,y)=>`<Placemark><name>${n}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${[[x0,3.35],[x1,3.35],[x1,y],[x0,y],[x0,3.35]].map(p=>p+',0').join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`;
const ruas=(n,z,...t)=>`<Placemark><name>${n}</name><LineString><coordinates>${t.map(p=>p+','+z).join(' ')}</coordinates></LineString></Placemark>`;
const kml=(sungai=true,y=3.43)=>`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${kotak('SUB A',116.9,117,y)}${kotak('SUB B',117,117.08,y)}${sungai?ruas('R1',20,[116.96,3.392],[116.905,3.39])+ruas('R2',90,[117.02,3.395],[116.96,3.392])+ruas('R3',420,[117.07,3.4],[117.02,3.395]):''}</Document></kml>`;
const ID=['iA','iL','iLc','iS','eH','eM','eD'];
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',o={},meta)=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=1000)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda()};
   window.ke=async p=>{document.querySelector(`#nv button[data-i="${p}"]`).click();await jeda(700)};
   window.par=()=>['iA','iL','iLc','iS','eH','eM','eD'].map(k=>document.getElementById(k).value)},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(k=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||(!k&&!LAST)||!window.HidroProyek||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>2000},!!meta,{timeout:120000});
  pg.kml=async(...a)=>{await pg.setInputFiles('#kml',{name:'das.kml',mimeType:'text/plain',buffer:Buffer.from(kml(...a))});await sleep(3000)};
  pg.ulang=async()=>{await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(1000);await pg.siap()};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>window.HidroProyek&&typeof HidroProyek.create==='function'&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await pg.siap();
  if(meta){await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji susunan',meta:m})},meta)]);await sleep(1500);await pg.siap()}
  return pg};

 const isi=pg=>pg.evaluate(async()=>{const o={};for(const p of [0,4,6]){await ke(p);const tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
   o[p]=[...document.querySelectorAll(`#p${p} .card`)].map(k=>{const h=k.querySelector('h2');return{no:tx(h.querySelector('.stn')),t:h.dataset.k||(typeof ccKey==='function'?ccKey(h):tx(h)),kk:[...k.querySelectorAll('.kk')].map(tx),rin:[...k.querySelectorAll('details.rin')].map(d=>d.querySelectorAll('li').length)}})}
  o.no=[...document.querySelectorAll('main h2 .stn')].map(e=>e.textContent);o.ruj=[...document.querySelectorAll('main .sdnj')].map(e=>e.textContent.trim()).filter(Boolean);
  o.teks=[0,4,6].map(p=>document.getElementById('p'+p).textContent).join(' ');return o});

 const contoh=(async()=>{const pg=await buka();const a=await isi(pg);
  for(const [p,L] of Object.entries(SUSUN))cek(`tab ${{0:1,4:2,6:3}[p]}: ${L.length} kartu berurutan`,JSON.stringify(a[p].map(k=>k.t))===JSON.stringify(L)&&a[p].every((k,i)=>k.no==={0:1,4:2,6:3}[p]+'.'+(i+1)),a[p].map(k=>[k.no,k.t]));
  const K=[...a[0],...a[4],...a[6]];
  cek('tiap kartu punya tepat satu kalimat penjelasan',K.every(k=>k.kk.length===1&&/^[^.]+\.$/.test(k.kk[0])),K.filter(k=>k.kk.length!==1||!/^[^.]+\.$/.test(k.kk[0])));
  cek('Rincian paling banyak tiga butir',K.every(k=>k.rin.length<=1&&k.rin.every(n=>n>0&&n<=3)),K.map(k=>[k.t,k.rin]));
  cek('semua nomor kartu yang dirujuk memang ada',a.ruj.length>5&&a.ruj.every(n=>a.no.includes(n)),a.ruj.filter(n=>!a.no.includes(n)));
  const q=await pg.evaluate(()=>({q:LAST.mS,l:LAST.lump.mS,g:document.getElementById('sbhasil').textContent,n:document.querySelectorAll('#sbbox tr').length,auto:document.getElementById('dasauto').value,par:par()}));
  cek('Qp Way Apu tetap: sub-DAS 518,9 dan DAS utuh 636,7 m³/s, keduanya tampil benar di grafik gabungan',dekat(q.q,518.94)&&dekat(q.l,636.74)&&/Muskingum · Qp 518,9/.test(q.g)&&/lumped\) · Qp 636,7/.test(q.g),q);
  cek('data contoh tidak diubah oleh isian otomatis',q.auto==='{}'&&q.par.join()==='451.26,43.63,19.06,0.00971,520,312,96',[q.auto,q.par]);
  // batas DAS lain tanpa sungai: nilai contoh milik Way Apu tidak boleh tertinggal
  await pg.kml(false);const b=await pg.evaluate(()=>({par:par(),r:PG.rivers.length,d:getComputedStyle(document.getElementById('kdn')).display}));
  cek('contoh diganti batas DAS tanpa sungai: luas terisi, L, Lc, S, dan elevasi Way Apu dikosongkan, tab 5 meminta dilengkapi',+b.par[0]>150&&b.par.slice(1).every(v=>v==='')&&b.r===0&&b.d!=='none',b);
  await pg.context().close()})();

 const kosong=(async()=>{const pg=await buka('id',HP,{awal:'kosong'});
  const a=await pg.evaluate(()=>({w:[...document.querySelectorAll('#hub>.hub>.hubr')].map(e=>e.dataset.hub),o:document.querySelectorAll('#hub .hubo .hubr').length,b:document.querySelector('#hub .hubo').open,t:document.querySelector('#hub .hubo summary').textContent}));
  cek('pekerjaan kosong: hujan GPM dan tiga kolom peta tampil, delapan berkas opsional dilipat',a.w.join()==='gpm,kml,kmldas,kmlriv'&&a.o===8&&!a.b&&/0 dari 8/.test(a.t),a);
  const n=await pg.evaluate(()=>{const c=document.getElementById('dasbox'),d=document.getElementById('dasutuh');return{b:d.open,j:d.querySelector('summary').textContent,k:c.querySelector('.kk').textContent,w:!!c.querySelector('.sdmod .w'),g:document.getElementById('sbhasil').hidden,n:document.getElementById('sdb')?document.getElementById('sdb').dataset.nilai:document.querySelector('#p6 .card').dataset.nilai}});
  cek('belum ada sub-DAS: isian DAS utuh terbuka dan tidak disebut pembanding, 3.1 menyebut belum ada batas DAS',n.b&&n.j==='Nilai DAS utuh'&&/^Isi ukuran DAS/.test(n.k)&&n.w&&n.g&&n.n==='Belum ada batas DAS',n);
  await pg.kml();const b=await pg.evaluate(()=>({p:par(),u:HidroDasOto.ukur()}));
  cek('impor KML: A, L, Lc, S, dan elevasi langsung terisi sama dengan hasil ukur peta',b.p.every((v,i)=>v!==''&&v===b.u[ID[i]]),b);
  // luas kotak dan panjang sungai dihitung terpisah: 111,32·cos(lintang) km per derajat bujur, 110,57 km per derajat lintang
  const k=111.32*Math.cos(3.39*Math.PI/180),jrk=(p,q)=>Math.hypot((q[0]-p[0])*k,(q[1]-p[1])*110.57),L=jrk([116.905,3.39],[116.96,3.392])+jrk([116.96,3.392],[117.02,3.395])+jrk([117.02,3.395],[117.07,3.4]);
  cek('A dan L cocok dengan hitungan terpisah',Math.abs(+b.p[0]/(.18*k*.08*110.57)-1)<.01&&Math.abs(+b.p[1]/L-1)<.01,[b.p[0],.18*k*.08*110.57,b.p[1],L]);
  await pg.evaluate(()=>ubah('iL','40'));await pg.kml(true,3.45);const c=await pg.evaluate(()=>par());
  cek('KML diganti: L yang diketik pengguna tetap 40, isian lain ikut peta baru',c[1]==='40'&&+c[0]>+b.p[0]*1.1,[b.p,c]);
  await pg.ulang();const d=await pg.evaluate(()=>par());cek('dibuka lagi: semua isian sama',d.join()===c.join(),[c,d]);
  await pg.kml(true,3.43);const e=await pg.evaluate(()=>par());cek('sesudah dibuka lagi, isian otomatis tetap mengikuti KML baru dan L tetap 40',e[0]===b.p[0]&&e[1]==='40',e);await pg.context().close()})();

 // pekerjaan yang disimpan versi lama tidak punya catatan #dasauto; tabel sub-DAS dulu ada di tab 6 (kunci berawalan p11)
 const lama=(async()=>{const pg=await buka('id',{},{awal:'contoh'});
  await pg.evaluate(async()=>{await ubah('iA','440');await ubah('iL','41');const e=document.querySelector('#sbbox input[data-k="L"]');e.value='15';e.dispatchEvent(new Event('change',{bubbles:true}));await jeda();await HidroProyek.save();
   const p=await HidroProyek.get(HidroProyek.current().id);delete p.fields['#dasauto'];HidroProyek.current().fields=p.fields;await HidroProyek.put(p)});
  const f=await pg.evaluate(()=>Object.keys(HidroProyek.current().fields).filter(k=>/[|&]sb=\d/.test(k))),q=await pg.evaluate(()=>LAST.mS);
  cek('kunci simpan tabel sub-DAS tetap berawalan p11',f.length>0&&f.every(k=>k.startsWith('p11')),f.slice(0,3));
  await pg.reload();await sleep(1000);await pg.siap();const a=await pg.evaluate(()=>({p:par(),q:LAST.mS,L:document.querySelector('#sbbox input[data-k="L"]').value}));
  cek('pekerjaan lama dibuka: isian DAS, tabel sub-DAS, dan Qp sama',a.p[0]==='440'&&a.p[1]==='41'&&a.L==='15'&&dekat(a.q,q,1e-6),[a,q]);await pg.context().close()})();

 const layar=(async()=>{const ukur=async(pg,semua)=>pg.evaluate(async semua=>{const r={};
   const rgb=s=>s.match(/[\d.]+/g).map(Number),lum=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]},
    bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;const q=rgb(c);if(q.length===3||q[3]>=.99)return q}return document.documentElement.classList.contains('gelap')?[0,0,0]:[255,255,255]};
   r.lebar=[];r.k=[];r.kecil=[];for(const t of ['cerah','gelap']){HidroTema.set(t);await jeda(500);for(const p of [0,4,6]){await ke(p);
     (document.querySelector('[data-flow="open"]')||{click(){}}).click();document.querySelectorAll(`#p${p} details.rin,#p${p} details.lip,#p${p} details.hubo`).forEach(d=>{d.open=true});await jeda(900);
     r.lebar.push(document.documentElement.scrollWidth-innerWidth);
     document.querySelectorAll(`#p${p} .kk,#p${p} .rin li,#p${p} .rin>summary,#p${p} .lip>summary,#p${p} .hubo>summary,#p${p} section>h3,#p${p} .hubf,#p${p} .fwr,#p${p} .sbk`).forEach(e=>{if(!e.getClientRects().length)return;const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg(e)),v=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(v<4.5)r.k.push([t,p,e.className||e.tagName,+v.toFixed(2),e.textContent.slice(0,30)])});
     if(semua)document.querySelectorAll(`#p${p} .lip>summary,#p${p} .rin>summary,#p${p} .hubo>summary,#sbbox :is(input[type=number],input.angka)`).forEach(e=>{const b=e.getBoundingClientRect();if(b.height&&b.height<40)r.kecil.push([p,e.textContent.slice(0,20)||e.id,Math.round(b.height)])})}}
   return r},semua);
  const hp=await buka('id',HP),a=await ukur(hp,true);
  cek('HP 360 px: tidak melebar dengan semua kartu dan lipatan terbuka',a.lebar.every(v=>v<=0),a.lebar);cek('HP 360 px: lipatan dan isian tabel mudah disentuh (≥ 40 px)',!a.kecil.length,a.kecil.slice(0,8));
  cek('HP: kontras teks baru ≥ 4,5:1 tema cerah dan gelap',!a.k.length,a.k.slice(0,8));await hp.context().close();
  const lp=await buka('id'),b=await ukur(lp,false);cek('laptop: tidak melebar, kontras ≥ 4,5:1 tema cerah dan gelap',b.lebar.every(v=>v<=0)&&!b.k.length,[b.lebar,b.k.slice(0,8)]);await lp.context().close()})();

 const bahasa=Promise.all(['en','zh','ja'].map(async b=>{const pg=await buka(b);const s=await pg.evaluate(async()=>{const o=[];for(const p of [0,4,6]){await ke(p);document.querySelectorAll(`#p${p} .kk,#p${p} .rin,#p${p} .lip>summary,#p${p} .hubo>summary,#p${p} section>h3`).forEach(e=>o.push(e.textContent.replace(/\s+/g,' ')))}return o});
  const m=s.filter(t=>/(^|[^\p{L}])(yang|dan|dengan|untuk|dari|tidak|belum|atau|dipakai|digunakan|hujan|luas|bobot|sungai|berkas)(?!\p{L})/iu.test(t.replace(/Data bawaan:[^]*?menggantinya\./,'')));
  cek(b.toUpperCase()+': kalimat, Rincian, dan judul lipatan tab 1–3 diterjemahkan',s.length>25&&!m.length,m.map(t=>t.slice(0,160)));
  const h=await pg.evaluate(()=>[0,4,6].map(p=>document.querySelectorAll(`#p${p} .card>h2`).length).join());cek(b.toUpperCase()+': jumlah kartu sama',h==='3,3,6',h);await pg.context().close()}));
 await Promise.all([contoh,kosong,lama,layar,bahasa].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
