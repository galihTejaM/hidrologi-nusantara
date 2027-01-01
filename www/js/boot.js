// ===== Layar pemuatan: menyiapkan dan memindai aset =====
// 1) Aset aplikasi, sekali tiap build di perangkat ini (website dan APK): SHA-256 tiap berkas dibandingkan dengan asset-manifest.json
//    yang dibuat saat build. Buka ulang, muat ulang, dan membuka Pekerjaan tidak memindai lagi sampai ada versi baru.
// 2) Skrip dan gaya halaman termuat (HIDRO_GAGAL, dicatat di index.html), begitu juga data contoh dan modul hitung.
// 3) Proyek tersimpan di perangkat: isian terbaca dan berkas unggahan masih utuh.
// Bila ada yang rusak, hasilnya ditampilkan dengan pilihan tindakan; aplikasi tidak diam-diam lanjut.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const el=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t0=Date.now(),MIN=900,cap=window.Capacitor,native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform()),UTUH='hidro-aset-utuh',SERENTAK=6,
 TUNDA=new Set(['data/desa.txt','data/wilayah-nama.txt','data/zom-pmh.json','data/pasut.bin','lib/exceljs.min.js','lib/xlsx.full.min.js']);
function step(txt,p){const s=el('bstep'),b=el('bbar');if(s)s.textContent=txt;if(b&&p!=null)b.style.width=Math.round(p*100)+'%'}
const hex=buf=>[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,'0')).join('');
// Kotak nama berkas di bawah garis kemajuan: tiga berkas terakhir yang selesai, lalu dua yang sedang dibaca, dengan persen yang sudah terbaca.
// Isi: {f,p,x}, x = rusak.
let beres=[],jalan=[],jadwal=0;
function gambar(){jadwal=0;const k=el('bfile');if(!k)return;k.hidden=!(beres.length+jalan.length);
 k.innerHTML=beres.slice(-3).concat(jalan.slice(0,2)).map(b=>`<div${b.x?' class="bx"':b.p>=1?' class="bk"':''}><span>${esc(b.f)}</span><i></i><b>${Math.floor(b.p*100)}%</b></div>`).join('')}
const perbarui=()=>{if(!jadwal)jadwal=requestAnimationFrame(gambar)};
async function baca(a,cache,b){const r=await fetch(a.f,{cache});if(!r.ok)return {why:T('tidak ditemukan'),n:0};
 const isi=new Uint8Array(a.n);let n=0;
 if(r.body&&r.body.getReader){const rd=r.body.getReader();for(;;){const {value,done}=await rd.read();if(done)break;if(n+value.length<=a.n)isi.set(value,n);n+=value.length;b.p=Math.min(.99,n/(a.n||1));perbarui()}}
 else{const x=new Uint8Array(await r.arrayBuffer());n=x.length;if(n<=a.n)isi.set(x)}
 if(n!==a.n)return {n,why:T('ukuran {a} B, seharusnya {b} B',{a:n,b:a.n})};
 return {n,why:hex(await crypto.subtle.digest('SHA-256',isi))===a.h?'':T('isi berubah (checksum tidak cocok)')}}
// Daftar aset harus dari build yang sama dengan halaman ini. Alamatnya diberi nomor build supaya salinan lama di cache mana pun
// (browser, jaringan) tidak terpakai; bila tetap berbeda, diminta sekali lagi dengan alamat unik, lalu pemindaian dilewati
// daripada menyatakan berkas yang benar sebagai rusak (kejadian 1 Jan 2027: daftar 29 Des dibandingkan dengan berkas 0.10.46).
const buildHal=()=>{const m=document.querySelector('meta[name="versi-aplikasi"]');return m?+m.dataset.build||0:0};
async function ambilDaftar(q){const r=await fetch('asset-manifest.json'+q,{cache:'no-store'});if(!r.ok)throw new Error(r.status);return r.json()}
async function scanAssets(){let man;const bh=buildHal();
 try{man=await ambilDaftar(bh?'?b='+bh:'');
  if(bh&&+man.build!==bh){man=await ambilDaftar('?b='+bh+'&t='+Date.now());if(+man.build!==bh)return {skip:true,why:'daftar-beda',daftar:man.build||null,halaman:bh}}}
 catch(_){return {skip:true}}
 let dulu='';try{dulu=localStorage.getItem(UTUH)}catch(_){}
 if(man.dibuat&&dulu===man.dibuat)return {skip:true,why:'utuh'};
 if(!(window.crypto&&crypto.subtle))return {skip:true,why:'crypto'};
 // Website: berkas besar yang baru diunduh saat fiturnya dipakai tidak dipindai di sini, supaya kunjungan pertama ringan. APK memindai semuanya.
 const L=(man.berkas||[]).filter(a=>native||!TUNDA.has(a.f)&&!(a.f==='data/i18n-analisa.js'&&window.HidroI18n&&HidroI18n.lang==='id')),bad=[];let bytes=0,ke=0,selesai=0;
 const maju=()=>{step(T('Memindai aset {i}/{n}',{i:selesai,n:L.length}),selesai/(L.length||1));const e=el('bpersen');if(e)e.textContent=Math.floor(100*selesai/(L.length||1))+'%'};maju();
 // Website: 'no-cache' hanya menanyakan ke server apakah salinan di browser masih sama, jadi berkas yang baru dimuat halaman tidak diunduh lagi.
 // Yang tidak cocok diambil sekali lagi utuh dari server sebelum dinyatakan rusak.
 const kerja=async()=>{while(ke<L.length){const a=L[ke++],b={f:a.f,p:0};jalan.push(b);perbarui();let h;
  try{h=await baca(a,native?'no-store':'no-cache',b);if(h.why&&!native)h=await baca(a,'reload',b)}catch(e){h={n:0,why:e.message}}
  bytes+=h.n;if(h.why){b.x=1;bad.push({f:a.f,why:h.why})}else b.p=1;jalan.splice(jalan.indexOf(b),1);beres.push(b);selesai++;maju();perbarui()}};
 await Promise.all(Array.from({length:SERENTAK},kerja));
 // hanya hasil yang bersih dicatat, jadi berkas yang rusak dipindai dan diperingatkan setiap kali dibuka
 if(!bad.length&&man.dibuat)try{localStorage.setItem(UTUH,man.dibuat)}catch(_){}
 return {n:L.length,bytes,bad}}
function scanLibs(){const need=[ // SheetJS (XLSX) baru dimuat saat berkas Excel dipakai (HidroXlsx di index.html), jadi tidak diperiksa di sini
 // typeof langsung (bukan eval): aturan skrip website melarang eval, dan typeof nama yang belum ada tetap aman
 [()=>typeof DEF,T('data contoh Way Apu')],[()=>typeof DEFGIS,T('batas DAS contoh')],[()=>typeof calc,T('modul hitung hidrograf')],[()=>typeof HidroProyek,T('manajer proyek')]],bad=[];
 for(const [k,nm] of need){let ok=false;try{ok=k()!=='undefined'}catch(_){ok=false}if(!ok)bad.push({f:nm,why:T('gagal dimuat')})}
 return bad.concat([...new Set(window.HIDRO_GAGAL||[])].map(f=>({f,why:T('gagal dimuat')})))}
function scanProjects(){return new Promise(ok=>{let r;try{r=indexedDB.open('hidro-proyek')}catch(_){return ok({n:0,bad:[]})}
 r.onerror=()=>ok({n:0,bad:[],err:T('basis data proyek tidak bisa dibuka')});
 r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains('p')){db.close();return ok({n:0,bad:[]})}
  const tx=db.transaction(['p','f'],'readonly'),P=tx.objectStore('p').getAll(),F=tx.objectStore('f').getAll();
  tx.oncomplete=()=>{const fs={};(F.result||[]).forEach(x=>fs[x.k]=x);const bad=[];
   // daftar berkas kosong = berkas besar yang hanya ada di perangkat pengimpornya (cloud.js), bukan kerusakan
   (P.result||[]).forEach(p=>{const why=[];if(!p.id||!p.name)why.push(T('identitas proyek kosong'));if(p.fields&&typeof p.fields!=='object')why.push(T('isian tidak terbaca'));
    (p.order||[]).forEach(k=>{const x=fs[p.id+'|'+k];if(!x||!Array.isArray(x.files))why.push(T('berkas {f} hilang',{f:k}));else x.files.forEach(f=>{if(!(f.blob instanceof Blob)||!f.blob.size)why.push(T('berkas {f} kosong/rusak',{f:f.name}))})});
    if(why.length)bad.push({id:p.id,f:p.name||p.id,why:why.join('; ')})});
   db.close();ok({n:(P.result||[]).length,bad})};tx.onerror=()=>{db.close();ok({n:0,bad:[],err:T('gagal membaca proyek')})}}})}
function done(){const b=el('boot');if(!b)return;b.classList.add('off');setTimeout(()=>b.remove(),400);document.documentElement.classList.remove('booting')}
async function run(){try{
 step(T('Menyiapkan aplikasi…'),0.05);const A=await scanAssets();
 step(T('Memeriksa pustaka…'),A.skip?0.75:1);const Lb=scanLibs();
 step(T('Memeriksa proyek tersimpan…'),A.skip?0.85:1);const Pj=await scanProjects();
 step(T('Selesai'),1);
 const sum=(A.skip?(A.why==='utuh'?'':T('Pemindaian checksum dilewati (versi pengembangan)')+' · '):T('{n} aset ({m} MB) diperiksa',{n:A.n,m:(A.bytes/1e6).toLocaleString(window.HidroI18n?HidroI18n.locale():'id-ID',{maximumFractionDigits:1})})+' · ')+T('{n} proyek diperiksa',{n:Pj.n});
 window.HidroBoot={assets:A,libs:Lb,projects:Pj,summary:sum,ms:Date.now()-t0};
 const badA=(A.bad||[]).concat(Lb),badP=Pj.bad||[];
 if(!badA.length&&!badP.length&&!Pj.err){const s=el('bsum');if(s)s.textContent='✓ '+sum;await new Promise(r=>setTimeout(r,Math.max(0,MIN-(Date.now()-t0))));return done()}
 const box=el('bres');box.innerHTML=`${badA.length?`<div class="bbad"><b>${T('{n} aset aplikasi rusak atau hilang',{n:badA.length})}</b><ul>${badA.map(x=>`<li><code>${esc(x.f)}</code>: ${esc(x.why)}</li>`).join('')}</ul><span>${T(native?'Pasang ulang APK terbaru dari halaman rilis agar hitungan tidak keliru.':'Muat ulang halaman ini agar hitungan tidak keliru.')}</span></div>`:''}
  ${Pj.err?`<div class="bbad"><b>${esc(Pj.err)}</b></div>`:''}
  ${badP.length?`<div class="bbad"><b>${T('{n} proyek di perangkat bermasalah',{n:badP.length})}</b><ul>${badP.map(x=>`<li><b>${esc(x.f)}</b>: ${esc(x.why)} <button type="button" class="bbtn2" data-boot-del="${esc(x.id)}">${T('Hapus salinan lokal')}</button></li>`).join('')}</ul><span>${T('Jika Anda masuk dengan akun, salinan dari cloud akan diunduh ulang setelah salinan lokal dihapus.')}</span></div>`:''}
  <div class="bact">${badA.length?`<button type="button" class="bbtn2" data-boot="${native?'rel':'ulang'}">${T(native?'Buka halaman rilis':'Muat ulang')}</button>`:''}<button type="button" class="gbtn" data-boot="go">${T('Lanjutkan')}</button></div>`;
 el('boot').classList.add('warn')}catch(e){console.error(e);done()}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-boot],[data-boot-del]');if(!t)return;
 if(t.dataset.boot==='go')return done();
 if(t.dataset.boot==='ulang')return location.reload();
 if(t.dataset.boot==='rel'){const u='https://github.com/galihTejaM/analisa-hidrologi-rilis/releases/latest';const c=window.Capacitor,br=c&&c.registerPlugin?c.registerPlugin('Browser'):null;if(br&&c.isNativePlatform())br.open({url:u});else window.open(u,'_blank');return}
 if(t.dataset.bootDel&&window.HidroProyek){window.HidroProyek.del(t.dataset.bootDel,true).then(()=>{t.closest('li').innerHTML='<i>'+T('salinan lokal dihapus')+'</i>'})}});
if(document.readyState==='complete')run();else window.addEventListener('load',run);
})();
