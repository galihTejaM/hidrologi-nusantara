// Uji impor sub-DAS, batas DAS, dan sungai di isian terpisah (impor-batas.js): tidak saling menimpa, urutan impor bebas, berkas salah
// ditolak tanpa menghilangkan berkas lama, peringatan luas, hapus, simpan-pulihkan, simpanan versi lama, 4 bahasa. Tidak perlu internet.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_impor_terpisah.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(b='id',lebar=360,tema='light')=>{const c=await br.newContext({viewport:{width:lebar,height:780},colorScheme:tema,isMobile:lebar<700,hasTouch:lebar<700});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.st=()=>({n:PG.polys.length,aktif:PG.polys.filter(p=>p.on).length,riv:PG.rivers.length,das:PG.das?PG.das.name:'',q:typeof LAST!=='undefined'&&LAST&&LAST.lump?[LAST.mS,LAST.lump.mS,LAST.mN].join():'',das4:['iA','iL','iLc','iS'].map(k=>document.getElementById(k).value).join(),s:['kml','kmldas','kmlriv'].map(k=>impStat(k).s+'|'+impStat(k).t),w:HidroBatas.pesan().replace(/<[^>]+>/g,'')})},b);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const k=document.documentElement.classList,s=!window.HidroProyek||!HidroProyek.current()||k.contains('booting')||k.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>1500},null,{timeout:60000,polling:100});
  pg.st=()=>pg.evaluate(()=>st());pg.naik=async(id,isi,nama)=>{await pg.setInputFiles('#'+id,{name:nama||id+'.kml',mimeType:'text/xml',buffer:Buffer.from(isi)});await sleep(2200)};
  pg.baru=async meta=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Uji impor',meta:m})},meta||{})]);await sleep(800);await pg.siap()};
  pg.lagi=async()=>{await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(800);await pg.siap();return pg.st()};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroProyek&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await sleep(1200);return pg};
 // berkas uji dari data contoh Way Apu: 17 sub-DAS, batas luarnya, dan 16 ruas sungai
 const p0=await buka(),F=await p0.evaluate(()=>{const pl=(n,R)=>`<Placemark><name>${n}</name><MultiGeometry>${R.map(q=>`<Polygon><outerBoundaryIs><LinearRing><coordinates>${q.map(v=>v.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`).join('')}</MultiGeometry></Placemark>`,
   ln=r=>`<Placemark><name>${r.name}</name><LineString><coordinates>${r.pts.map(v=>v[0]+','+v[1]+','+r.z).join(' ')}</coordinates></LineString></Placemark>`,w=s=>'<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'+s+'</Document></kml>';
  const luar=dasLuar().slice().sort((a,b)=>b.length-a.length)[0],sub=DEFGIS.polys.map(q=>pl(q.name,q.rings)).join(''),riv=DEFGIS.rivers.map(ln).join(''),das=pl('DAS uji',[luar]),geser=(R,x)=>R.map(r=>r.map(v=>[v[0]+x,v[1]]));
  return{sub:w(sub),riv:w(riv),das:w(das),gab:w(sub+riv),semua:w(das+sub+riv),kurang:w(DEFGIS.polys.slice(1).map(q=>pl(q.name,q.rings)).join('')),lain:w(pl('DAS lain',geser([luar],5))),titik:w('<Placemark><name>X</name><Point><coordinates>126.9,-3.5</coordinates></Point></Placemark>')}});
 const awal=await p0.st();cek('Qp SCS T2 Way Apu 518,9 (sub-DAS) dan 636,7 (DAS utuh)',Math.abs(+awal.q.split(',')[0]-518.9)<.06&&Math.abs(+awal.q.split(',')[1]-636.7)<.06,awal);
 const tata=await p0.evaluate(()=>({k:[...document.querySelectorAll('#hub .hubr')].slice(0,4).map(e=>e.dataset.hub).join(),w:document.documentElement.scrollWidth}));cek('kartu 1.1: GPM, Sub-DAS, Batas DAS, Sungai; HP 360 px tidak melebar',tata.k==='gpm,kml,kmldas,kmlriv'&&tata.w<=360,tata);

 // acuan: berkas gabungan di #kml, cara impor sebelum isian dipisah
 await p0.naik('kml',F.gab);const q0=(await p0.st()).q;cek('berkas gabungan sub-DAS + sungai: Qp 518,9 dan 636,8',Math.abs(+q0.split(',')[0]-518.93)<.01&&Math.abs(+q0.split(',')[1]-636.82)<.01,q0);
 const utama=async()=>{const pg=await buka();await pg.baru();
  await pg.naik('kml',F.sub);await pg.naik('kmlriv',F.riv);await pg.naik('kmldas',F.das);const a=await pg.st();
  cek('sub-DAS, lalu sungai, lalu batas DAS: 17 sub-DAS dan 16 ruas tetap, Qp sama persis, tanpa peringatan',a.n===17&&a.riv===16&&a.das==='DAS uji'&&a.q===q0&&a.w==='',[a,q0]);
  const b=await pg.lagi();cek('pekerjaan dibuka lagi: ketiga berkas, Parameter DAS, dan Qp sama',JSON.stringify(b)===JSON.stringify(a),[a,b]);
  await pg.naik('kmlriv',F.das);const c=await pg.st();await pg.naik('kmldas',F.riv);await pg.naik('kml','<kml/>');const d=await pg.st();
  cek('berkas salah ditolak dengan keterangan, data lama tetap',/^bad\|.*tidak memuat garis sungai/.test(c.s[2])&&/^bad\|.*tidak memuat poligon/.test(d.s[1])&&/^bad\|/.test(d.s[0])&&d.n===17&&d.riv===16&&d.das==='DAS uji'&&d.q===q0,[c,d]);
  const e=await pg.lagi();cek('berkas salah tidak menimpa simpanan',JSON.stringify(e)===JSON.stringify(a),e);
  await pg.naik('kml',F.riv,'sungai-saja.kml');const g=await pg.lagi();cek('berkas sungai di kolom Sub-DAS dipindah ke kolom Sungai; sub-DAS tetap tersimpan',g.n===17&&g.riv===16&&/sungai-saja/.test(g.s[2])&&g.q===q0,g);
  await pg.naik('kml',F.titik);const t=await pg.lagi();cek('berkas berisi titik saja tidak menimpa sub-DAS',t.n===17&&t.q===q0,t);
  await pg.evaluate(()=>document.querySelector('[data-hbhapus="kmldas"]').click());await sleep(1800);await pg.evaluate(()=>document.querySelector('[data-hbhapus="kmlriv"]').click());await sleep(1800);const h=await pg.st(),h2=await pg.lagi();
  cek('hapus batas DAS dan sungai: kembali ke data sebelumnya, tetap sesudah dibuka lagi',h.das===''&&h.n===17&&h.riv===16&&/^def/.test(h.s[2])&&h.q===q0&&JSON.stringify(h)===JSON.stringify(h2),[h,h2]);
  await pg.context().close()};
 const kosong=async()=>{const pg=await buka();await pg.baru({awal:'kosong'});const k=await pg.st();cek('pekerjaan kosong: ketiga kolom "Belum ada"',k.s.every(s=>/^none/.test(s)),k);
  await pg.naik('kmldas',F.das);await pg.naik('kmlriv',F.riv);const a=await pg.st();
  cek('hanya batas DAS dan sungai: satu DAS, A, L, Lc, S terisi',a.n===1&&a.riv===16&&/^none/.test(a.s[0])&&Math.abs(+a.das4.split(',')[0]-451.27)<.1&&a.das4.split(',').every(v=>+v>0),a);
  const b=await pg.lagi();cek('dibuka lagi: sama',b.das4===a.das4&&b.n===1&&b.s.join()===a.s.join(),[a,b]);
  await pg.naik('kml',F.sub);const c=await pg.st();cek('sub-DAS menyusul: 17 sub-DAS dipakai, batas DAS dan sungai tetap',c.n===17&&c.das==='DAS uji'&&c.riv===16&&/kmlriv/.test(c.s[2]),c);
  await pg.naik('kml',F.kurang);const d=await pg.st();cek('luas tidak cocok: peringatan selisih, angka tidak diubah',d.n===16&&/Luas batas DAS 451,2\d km².*selisih -/.test(d.w)&&/Debit tetap dihitung dari sub-DAS/.test(d.w),d);
  const e=await pg.evaluate(()=>{const b=HidroBatas.banding(),A=PG.polys.reduce((s,p)=>s+p.area,0);return{b,A}});cek('selisih = hitungan terpisah dari luas tabel',Math.abs(e.b.As/e.A-1)<1e-4&&Math.abs(e.b.d-(e.b.As/e.b.A-1))<1e-12,e);
  await pg.naik('kmldas',F.sub);const s=await pg.st();cek('sub-DAS salah masuk kolom Batas DAS: digabung, ada petunjuk',/berisi 17 poligon/.test(s.w)&&s.n===16,s);
  await pg.naik('kmldas',F.lain);const l=await pg.st();cek('batas DAS lain tidak menghapus sub-DAS',l.n===16&&l.das==='DAS lain',l);await pg.context().close()};
 const gabungan=async()=>{const pg=await buka();await pg.baru();await pg.naik('kml',F.semua);const a=await pg.st();
  cek('batas DAS + sub-DAS + sungai dalam satu berkas: luas tidak ganda, Qp tetap',a.n===18&&a.aktif===17&&a.q===q0&&a.w===''&&/17 sub-DAS/.test(a.s[0]),a);
  const b=await pg.lagi();cek('dibuka lagi: tetap tidak ganda',b.q===q0&&b.aktif===17,b);
  // simpanan versi lama: semua di #kml, batas DAS ikut tercentang → angka lama tidak diubah, hanya diberi peringatan
  await pg.evaluate(()=>{const c=[...document.querySelectorAll('[data-pp]')].find(e=>!e.checked);c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);const d=await pg.lagi();
  cek('simpanan lama yang menghitung ganda: angka tetap, ada peringatan',d.aktif===18&&/terhitung ganda: DAS uji/.test(d.w),d);
  const g=await pg.evaluate(()=>{const s=dasLuar().length;document.querySelector('#nv button[data-i="6"]').click();return s});cek('garis batas DAS tetap tergambar',g>=1,g);await pg.context().close()};
 const tampil=async()=>{const pg=await buka('id',1366,'dark');await pg.naik('kmldas',F.das);await pg.naik('kml',F.sub);
  const r=await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="6"]').click();await new Promise(r=>setTimeout(r,1500));const b=HidroDaftarCek.butir();return{w:document.documentElement.scrollWidth,tag:[...document.querySelectorAll('#p6 .hubt')].length,cek:b.filter(x=>x.t==='Batas DAS dan sub-DAS').map(x=>x.s).join()}});
  cek('laptop gelap: tab 3 memuat status ketiganya, daftar cek memuat perbandingan luas',r.w<=1366&&r.tag>=4&&r.cek==='ok',r);await pg.context().close()};
 const bahasa=async h=>{const pg=await buka(h);await pg.naik('kmldas',F.sub);await pg.naik('kml',F.kurang);await pg.naik('kmlriv',F.das);const t=await pg.evaluate(async()=>{await new Promise(r=>setTimeout(r,800));return[...document.querySelectorAll('#hub .hubr[data-hub^="kml"],#hub>.w')].map(e=>e.innerText).join(' ')});
  cek(h.toUpperCase()+': kartu impor dan peringatan diterjemahkan',!/(wajib|dipakai|digunakan|Belum|Sungai|Hapus|Berkas|Luas|Debit|Gagal|ruas|Batas)/.test(t)&&t.length>80,t);await pg.context().close()};
 await p0.context().close();await Promise.all([utama(),kosong(),gabungan()]);await Promise.all([tampil(),...['en','zh','ja'].map(bahasa)]);
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
