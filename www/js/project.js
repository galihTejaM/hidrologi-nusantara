// ===== Manajer proyek: simpan otomatis, proyek baru, buka, ekspor/impor =====
// Menyimpan isian (input/select/textarea) dan berkas yang diunggah ke IndexedDB per proyek.
// Saat proyek dibuka, halaman dimuat ulang lalu berkas diputar ulang ke input aslinya
// dan isian dikembalikan, sehingga semua hitungan berjalan lewat kode aplikasi yang sama.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const DBN='hidro-proyek',VER=1,CURK='hidro-proyek-aktif',FMT='hidro-proyek-v1';
let db=null,cur=null,restoring=false,tSave=0;
// Isian tersimpan yang belum berhasil diterapkan saat pekerjaan dibuka (elemen/opsi belum siap, atau ditimpa
// otomatis oleh aplikasi). Nilai ini tidak boleh tertimpa nilai bawaan saat simpan berikutnya, sampai pengguna
// sendiri mengubah isian tersebut. Kunci → nilai tersimpan.
let tunda={};const coba={};
// Selesai saat pekerjaan yang dibuka sudah pulih seluruhnya; perubahan dari perangkat lain menunggu ini.
let pulih=Promise.resolve();

// ---------- IndexedDB ----------
function openDb(){return new Promise((ok,no)=>{const r=indexedDB.open(DBN,VER);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('p'))d.createObjectStore('p',{keyPath:'id'});if(!d.objectStoreNames.contains('f'))d.createObjectStore('f',{keyPath:'k'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function tx(st,mode,fn){return new Promise((ok,no)=>{const t=db.transaction(st,mode),s=t.objectStore(st);let out;Promise.resolve(fn(s)).then(v=>out=v);t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error)})}
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const pGet=id=>tx('p','readonly',s=>req(s.get(id)));
const pAll=()=>tx('p','readonly',s=>req(s.getAll()));
const pPut=p=>tx('p','readwrite',s=>{s.put(p)});
const fGet=k=>tx('f','readonly',s=>req(s.get(k)));
const fPut=o=>tx('f','readwrite',s=>{s.put(o)});
const DEMK=['dem','gndem','hldem'];
// dem = true: berkas DEM pekerjaan ini tetap disimpan, karena DEM tidak punya salinan di cloud
async function pDel(id,dem){const p=await pGet(id);await tx('p','readwrite',s=>{s.delete(id)});if(p&&p.files)await tx('f','readwrite',s=>{Object.keys(p.files).forEach(i=>{if(!(dem&&DEMK.includes(i)))s.delete(id+'|'+i)})});if(window.HidroSimpananPeta)await HidroSimpananPeta.hapusHasil(id)}
// DEM yang ditinggal pDel(id, true) milik pekerjaan yang kemudian dihapus permanen; ids = Set
async function buangDem(ids){if(!ids.size)return;const ada=await tx('f','readonly',s=>req(s.getAllKeys())),L=ada.filter(k=>{const [id,i]=String(k).split('|');return ids.has(id)&&DEMK.includes(i)});if(L.length)await tx('f','readwrite',s=>{L.forEach(k=>s.delete(k))})}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const now=()=>new Date().toISOString();

// ---------- kunci isian ----------
function skip(el){return !el||el.type==='file'||el.type==='button'||el.type==='submit'||el.closest('#pjbar,#pjdlg')||!el.closest('main')}
function keyOf(el){if(el.id)return '#'+el.id;const d=el.dataset||{},ks=Object.keys(d).sort();if(!ks.length)return null;const pd=el.closest('#cibox,#sjthn,#ksbox,#mlebox,#stlbox,#pmbox,#kpbox,#pbbox,#krbox,#hmsbox'),sec='sb' in d?'p11':pd?(/^(cibox|sjthn|ksbox|mlebox|stlbox)$/.test(pd.id)?'p1':'p2'):(el.closest('section')||{}).id||'';/* kartu yang pindah tab (Des 2026): kunci simpan tetap memakai tab asal agar pekerjaan lama cocok */return sec+'|'+ks.map(k=>k+'='+d[k]).join('&')}
function fields(){const seen={},out=[];document.querySelectorAll('main input,main select,main textarea').forEach(el=>{if(skip(el))return;let k=keyOf(el);if(!k)return;seen[k]=(seen[k]||0)+1;if(seen[k]>1)k+='~'+seen[k];out.push([k,el])});return out}
function valOf(el){return el.type==='checkbox'||el.type==='radio'?!!el.checked:el.value}
function snapshot(){const o={};fields().forEach(([k,el])=>o[k]=valOf(el));return o}

// ---------- simpan ----------
// ringkasan untuk kartu di beranda: langkah terjauh (1–5) dan angka kunci hasil hidrograf
function ringkas(p){if(p.tab>=0&&p.tab<=4)p.maks=Math.max(p.maks||0,p.tab+1);
 if(window.HidroKosong&&HidroKosong.blok()){p.hasil=null;return}
 try{const X=typeof LAST!=='undefined'?LAST:null;if(X&&isFinite(X.mS)){
  // kartu beranda: Qp kala ulang (bila langkah 5 sedang PMF, pakai T 100 th), Qp PMF, hujan rencana, luas DAS,
  // jumlah sub-DAS dalam hidrograf desain (null = DAS utuh) dan titik GPM berbobot dalam hujan wilayah
  let Q=null;try{Q=typeof qAll==='function'?qAll(X):null}catch(_){}const qp=Q&&Q.find(q=>q.T==='PMF'),Tn=Q?Q.filter(q=>q.T!=='PMF'):[],qr=X.isPMF?(Tn.find(q=>q.T===100)||Tn[Tn.length-1]):null;
  p.hasil={T:X.isPMF?'PMF':X.Tk,P24:X.P24,qs:X.mS,qn:X.mN,qi:X.mI,qk:X.mK,A:X.A,CN:X.CN,
   tr:qr?qr.T:(X.isPMF?null:X.Tk),qr:qr?qr.S:(X.isPMF?null:X.mS),pr:qr?qr.P:(X.isPMF?null:X.P24),qpmf:qp?qp.S:(X.isPMF?X.mS:null),
   sd:X.sd&&X.sd.sub?X.sd.sub.length:null,gpm:GPMALL.filter(s=>wOf(s.name)>0).length}}}catch(_){}}
async function save(){if(!cur||restoring)return;clearTimeout(tSave);tSave=0;const sn=snapshot();for(const k of Object.keys(tunda))if(k in sn)sn[k]=tunda[k];cur.fields=Object.assign({},cur.fields||{},sn);const t=document.querySelector('#nv button.on');cur.tab=t?[...t.parentNode.children].indexOf(t):0;ringkas(cur);cur.updated=now();await pPut(cur);status(T('Tersimpan {t}',{t:new Date().toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'})}));emit(cur.id)}
function emit(id){try{document.dispatchEvent(new CustomEvent('hidro-proyek-tersimpan',{detail:{id}}))}catch(_){}}
function queueSave(){if(!cur||restoring)return;if(window.HidroBersama&&HidroBersama.bacaSaja())return;clearTimeout(tSave);status(T('Menyimpan…'));tSave=setTimeout(()=>{tSave=0;save().catch(e=>status(T('Gagal menyimpan: {e}',{e:e.message})))},800)}
// Pengguna sendiri mengubah isian, atau tindakannya (memilih di daftar lain, menekan tombol "Pakai …") ikut mengubah
// isian lain lewat kode → nilai tersimpan lama untuk isian itu tidak lagi dipertahankan.
function disentuh(el){const ks=Object.keys(tunda);if(!ks.length)return;const m=new Map(fields()),pra={};
 ks.forEach(k=>{const x=m.get(k);if(!x)return;if(x===el)delete tunda[k];else pra[k]=valOf(x)});
 setTimeout(()=>{const m2=new Map(fields());Object.keys(pra).forEach(k=>{const x=m2.get(k);if(x&&valOf(x)!==pra[k])delete tunda[k]})},300)}
document.addEventListener('input',e=>{if(skip(e.target))return;if(e.isTrusted)disentuh(e.target);queueSave()},true);
document.addEventListener('change',async e=>{const el=e.target;if(!el||!el.closest||el.closest('#pjbar,#pjdlg'))return;
 if(el.type==='file'&&el.id&&!restoring&&cur&&el.files&&el.files.length){const list=[];for(const f of el.files)list.push({name:f.name,type:f.type,last:f.lastModified,blob:f});
  await fPut({k:cur.id+'|'+el.id,files:list});cur.files=cur.files||{};cur.order=(cur.order||[]).filter(i=>i!==el.id).concat(el.id);cur.files[el.id]=list.map(f=>f.name);}
 if(e.isTrusted&&!skip(el))disentuh(el);if(!skip(el)||el.type==='file')queueSave()},true);
// Tombol di dalam halaman (mis. "Pakai GEV", "Pakai durasi 6 jam", "Pakai" koreksi bias, "Terapkan Ct") mengubah isian
// lewat kode tanpa peristiwa input/change. Simpan juga setelah tombol ditekan, dan isian tunda yang diubah tombol itu
// dianggap pilihan baru pengguna.
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest||!e.isTrusted&&!t.closest('#nv button'))return;if(t.closest('#pjbar,#pjdlg,#hpdlg'))return;
 if(t.closest('#nv button')){queueSave();return}if(!t.closest('main button,main [role=button]'))return;
 disentuh(null);setTimeout(queueSave,300)},true);
// Aplikasi ditutup, dipindah ke latar, atau dimuat ulang oleh pembaruan: simpan yang masih menunggu.
function segera(){return tSave&&cur&&!restoring?save().catch(()=>{}):Promise.resolve()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')segera()});
window.addEventListener('pagehide',segera);

// ---------- pulihkan ----------
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// petak peta yang masih diunduh, pemberitahuan, dan tombol melayang bukan tanda perhitungan belum selesai
const luarHitungan=n=>{const e=n.nodeType===1?n:n.parentElement;return !!(e&&e.closest('.leaflet-container,.maplibregl-map,#skel,#hptoast,#aifab,#home,#pjbar'))};
function idle(quiet=400,max=15000){return new Promise(ok=>{let t=setTimeout(done,quiet);const t0=Date.now(),mo=new MutationObserver(ms=>{if(ms.every(m=>luarHitungan(m.target)))return;clearTimeout(t);t=setTimeout(done,Date.now()-t0>max?0:quiet)});mo.observe(document.body,{childList:true,subtree:true,characterData:true});function done(){mo.disconnect();ok()}})}
function setVal(el,v){if(el.type==='checkbox'||el.type==='radio'){if(el.checked===!!v)return false;el.checked=!!v}else{if(el.value===String(v))return false;if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===String(v)))return false;const v0=el.value;el.value=v;if(el.value===v0)return false}
 if(el.disabled)el.disabled=false;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true}
// Kunci isian tanpa id memakai id bagian (tab), mis. "p2|k=L&sb=3". Bila kartunya dipindah ke tab lain pada
// versi baru, kunci lama dicocokkan ke kunci baru yang sisanya sama (hanya bila padanannya tunggal).
function pindahan(want){const out=Object.assign({},want),ada=new Set(fields().map(x=>x[0])),sisa=k=>k.slice(k.indexOf('|')+1),baru={};
 ada.forEach(k=>{if(k[0]==='#'||k in want||k.indexOf('|')<0)return;(baru[sisa(k)]=baru[sisa(k)]||[]).push(k)});
 const lama={};Object.keys(want).forEach(k=>{if(k[0]==='#'||ada.has(k)||k.indexOf('|')<0)return;(lama[sisa(k)]=lama[sisa(k)]||[]).push(k)});
 Object.keys(lama).forEach(r=>{if(lama[r].length===1&&baru[r]&&baru[r].length===1)out[baru[r][0]]=want[lama[r][0]]});return out}
const sama=(el,v)=>el.type==='checkbox'||el.type==='radio'?el.checked===!!v:el.value===String(v);
function selisih(want){const t={};for(const [k,el] of fields())if(k in want&&!sama(el,want[k]))t[k]=want[k];return t}
// Terapkan susulan: isian yang baru muncul/siap belakangan (opsi daftar terisi setelah data dihitung) diisi nilai tersimpannya.
// Tiap isian dicoba paling banyak 3 kali agar tidak berebut dengan aturan aplikasi yang memang menolak nilai itu.
let susulMo=null;
function susul(){if(susulMo)return;let h=0;const t0=Date.now();
 const jalan=()=>{h=0;if(restoring||!susulMo)return;const m=new Map(fields());
  for(const k of Object.keys(tunda)){const el=m.get(k);if(!el)continue;if(sama(el,tunda[k])){delete tunda[k];continue}if((coba[k]=(coba[k]||0)+1)>3)continue;restoring=true;try{setVal(el,tunda[k])}finally{restoring=false}if(sama(el,tunda[k]))delete tunda[k]}
  if(!Object.keys(tunda).length||Date.now()-t0>60000){susulMo.disconnect();susulMo=null}};
 susulMo=new MutationObserver(()=>{if(!h)h=setTimeout(jalan,400)});susulMo.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});setTimeout(jalan,400)}
// gambar ulang yang ditahan selama pemulihan (tahan.js) dijalankan sekali per tahap
const gambar=()=>{if(window.HidroTahan){HidroTahan.pasang();HidroTahan.jalankan()}};
// Jeda tenang tiap tahap (idle) dipersingkat 31 Des 2026: 600→300 ms sesudah tiap berkas, 200→100 ms per putaran, 300→150 ms di akhir.
// Pengukuran (ukur_buka_pekerjaan.js, 17 sub-DAS): sisa diam di ujung tiap jeda memakan ±3 detik di laptop, sedangkan kerja terakhir
// tiap tahap selesai jauh sebelum jeda habis. Isian dan angka hasil sesudah dibuka tetap sama di CPU 1x, 4x, dan 6x.
async function restore(p){restoring=true;if(window.HidroTahan)HidroTahan.pasang();status(T('Memuat proyek…'));const H=document.documentElement;H.classList.add('restoring');if(!document.getElementById('skel')){const k=document.createElement('div');k.id='skel';k.className='ldg';k.setAttribute('role','status');k.innerHTML='<span class="ldr" aria-hidden="true"></span><small>'+T('Sedang memproses data.')+'</small>';document.body.append(k)}
 if(window.HidroMaju)HidroMaju.pasang(document.getElementById('skel'));
 // persen naik hanya sesudah satu bagian selesai (kotak-maju.js); bobotnya dari ukuran waktu nyata (ukur_buka_pekerjaan.js)
 const maju=(x,t)=>{if(window.HidroMaju)HidroMaju.maju(x,t)};const nb=(p.order||[]).length;let ib=0;maju(0,nb?'Membaca berkas data':'Menyiapkan semua tab');
 const tabs=[...document.querySelectorAll('#nv button')],goal=()=>{const t=tabs[p.tab||0]||tabs[0];if(t&&!t.classList.contains('on'))t.click()};
 // point 7 Data awal: pekerjaan "Mulai kosong" tidak memakai data contoh Way Apu (kosong.js)
 if(window.HidroKosong&&HidroKosong.isKosong(p))try{HidroKosong.mulai()}catch(e){console.error(e)}
 // pustaka Excel diunduh saat dipakai; berkas tersimpan dibaca ulang hanya sesudah pustakanya siap
 if((p.order||[]).length&&window.HidroXlsx)try{await HidroXlsx()}catch(e){console.warn(e)}
 try{
  // Ukuran maksimum DEM dipasang sebelum berkasnya dibaca ulang; bila sesudahnya, DEM tersimpan dengan ukuran bawaan
  if(typeof PG!=='undefined'&&p.fields&&+p.fields['#demmax']>0)PG.demMax=+p.fields['#demmax'];
  for(const id of (p.order||[])){const el=document.getElementById(id),rec=await fGet(p.id+'|'+id);if(!el||!rec)continue;const dt=new DataTransfer();rec.files.forEach(f=>dt.items.add(new File([f.blob],f.name,{type:f.type,lastModified:f.last})));el.files=dt.files;el.dispatchEvent(new Event('change',{bubbles:true}));maju(2+16*++ib/nb,ib<nb?'Membaca berkas data':'Menyiapkan semua tab');await idle(300)}
  tabs.forEach(b=>b.click());goal();maju(22,'Menggambar tabel dan grafik');await idle(100);gambar();maju(45,'Menerapkan isian');await idle(100);
  const want=pindahan(window.HidroKosong?HidroKosong.bersih(p.fields||{}):p.fields||{});
  // Pekerjaan yang disimpan sebelum ada pilihan waktu tunda Snyder tetap dihitung dengan Ct miliknya
  if('#iCt' in want&&!('#iTpN' in want))want['#iTpN']='ct';
  // Pekerjaan yang disimpan sebelum ada pilihan peta dasar tetap tampil seperti semula
  if('#pltit' in want&&!('#plbase' in want))Object.assign(want,{'#plbase':'polos','#plluar':'warna','#lfluar':'warna'});
  // Semua tab sudah dibuka sekali di atas (isi tab yang dibangun saat dibuka sudah ada). Putaran berikutnya tidak
  // membuka ulang semua tab: tiap pembukaan menggambar ulang tab itu (koreksi bias, peta) tanpa mengubah angka.
  let lalu='';const nilai=el=>el.type==='checkbox'||el.type==='radio'?el.checked:el.value;
  for(let pass=0;pass<6;pass++){let n=0;if(pass)goal();await idle(100);
   // Kartu bisa digambar ulang setelah satu isian diterapkan (mis. tabel sub-DAS, koreksi bias); elemen lama
   // yang sudah terlepas dari halaman dicari ulang lewat kuncinya, agar nilainya tidak hilang diam-diam.
   // Isian per sub-DAS (kunci "…&sb=3") tidak saling bergantung: diterapkan sekaligus, lalu ditunggu satu kali.
   let m=new Map(fields());const ubah=[];
   for(const k of [...m.keys()]){if(!(k in want))continue;let el=m.get(k);if(!el||!el.isConnected){m=new Map(fields());el=m.get(k);if(!el)continue}
    const v0=nilai(el);if(setVal(el,want[k])){n++;ubah.push(k+'='+v0)}}
   maju(94-30/(pass+1),'Menghitung ulang');if(n)await idle(60,3000);
   gambar();maju(94-16/(pass+1),'Mencocokkan isian');await idle(100);const jejak=ubah.join('|');if(!n||jejak===lalu)break;lalu=jejak}
  maju(95);await idle(150,4000);tunda=selisih(want);
  goal();window.scrollTo(0,0)}
 catch(e){console.error(e);status(T('Sebagian isian gagal dipulihkan: {e}',{e:e.message}))}
 finally{restoring=false;if(window.HidroTahan)HidroTahan.lepas();goal();if(Object.keys(tunda).length)susul();if(window.HidroKosong)HidroKosong.perbarui();H.classList.remove('restoring');if(!(window.HidroMaju&&HidroMaju.selesai())){const k=document.getElementById('skel');if(k)k.remove()}}
 status(T('Proyek dimuat'))}
// Isian yang lebih baru dari perangkat lain (lewat cloud.js) diterapkan langsung ke halaman yang sedang terbuka,
// tanpa memuat ulang. Isian teks yang sedang diketik (fokus) tidak diubah. Isian yang belum tampil disimpan di `tunda`.
async function terapkan(f){await pulih;if(!cur||!f)return 0;cur.fields=Object.assign({},cur.fields||{},f);const ak=document.activeElement,lewat=new Set();let total=0;
 restoring=true;try{const want=pindahan(f);
  for(let pass=0;pass<4;pass++){let n=0,m=new Map(fields());
   for(const k of Object.keys(want)){let el=m.get(k);if(!el||!el.isConnected){m=new Map(fields());el=m.get(k);if(!el)continue}
    if(el===ak&&(el.tagName==='TEXTAREA'||el.tagName==='INPUT'&&!/^(checkbox|radio)$/.test(el.type))){lewat.add(k);continue}
    if(setVal(el,want[k])){n++;await idle(60,3000)}}
   total+=n;if(!n)break}
  await idle(200,3000);const sisa=selisih(want);Object.keys(want).forEach(k=>{if(k in sisa&&!lewat.has(k))tunda[k]=want[k];else delete tunda[k]})}
 catch(e){console.error(e)}
 finally{restoring=false;if(Object.keys(tunda).length)susul()}
 return total}
function kabar(m,ms){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),ms||5000)}
// nama isian yang dibaca orang (teks label), untuk pemberitahuan; kunci tanpa label ditulis apa adanya tanpa tanda #
function namaIsian(k){const el=new Map(fields()).get(k);let t='';if(el){const lb=(el.id&&document.querySelector('label[for="'+CSS.escape(el.id)+'"]'))||el.closest('label')||(el.previousElementSibling&&el.previousElementSibling.tagName==='LABEL'?el.previousElementSibling:null)||(el.parentElement&&el.parentElement.querySelector(':scope>label'));t=lb?lb.textContent:(el.getAttribute('aria-label')||'')}t=t.replace(/\s+/g,' ').trim();return (t||String(k).replace(/^#/,'')).slice(0,40)}

// ---------- ekspor / impor berkas proyek ----------
const b64=blob=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.readAsDataURL(blob)});
const unb64=(s,type)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type})};
// Format .hidro (sejak 0.1.34): arsip TAR (ustar) tanpa kompresi. Isinya hidro.json (data isian)
// lalu berkas asli apa adanya (tanpa base64). Berkas disusun dari potongan Blob dan dibaca lewat
// File.slice, jadi data besar (hingga 8 GB per berkas) tidak pernah dimuat sekaligus ke memori.
// Arsip bisa dibuka 7-Zip/WinRAR untuk diperiksa. Berkas lama .hidro.json tetap bisa diimpor.
const TFMT='hidro-tar-1',TMAX=8*1024**3-1;
const enc=new TextEncoder(),dec=new TextDecoder();
const oct=(n,len)=>n.toString(8).padStart(len-1,'0')+'\0';
function tarHead(name,size,mtime){const h=new Uint8Array(512),put=(str,off)=>h.set(enc.encode(str),off);
 put(name.slice(0,99),0);put('0000644\0',100);put('0000000\0',108);put('0000000\0',116);put(oct(size,12),124);put(oct(Math.floor(mtime/1000),12),136);
 put('        ',148);h[156]=48;put('ustar\0',257);put('00',263);put('hidro',265);put('hidro',297);
 let c=0;for(const b of h)c+=b;put(c.toString(8).padStart(6,'0')+'\0 ',148);return h}
const pad=n=>new Uint8Array((512-n%512)%512);
const mb=n=>(n/1048576).toLocaleString(L(),{maximumFractionDigits:n<1048576*10?1:0})+' MB';
async function exportP(id){const p=await pGet(id);if(!p)return;
 const meta={},parts=[],t=Date.now();let total=0,j=0;
 const daftar=[];for(const k of (p.order||[])){const r=await fGet(id+'|'+k);if(!r)continue;meta[k]=r.files.map((f,i)=>{const path=`berkas/${j++}`,size=f.blob.size||0;if(size>TMAX)throw new Error(T('Berkas {f} melebihi 8 GB.',{f:f.name}));daftar.push([path,f.blob,f.last]);total+=size;return {name:f.name,type:f.type,last:f.last,size,path}})}
 const head=enc.encode(JSON.stringify({format:TFMT,exported:now(),app:'Hidrologi Nusantara',project:{name:p.name,desc:p.desc||'',meta:p.meta||{},created:p.created,updated:p.updated,fields:p.fields,tab:p.tab,order:p.order,files:p.files},berkas:meta}));
 parts.push(tarHead('hidro.json',head.length,t),head,pad(head.length));
 for(const [path,blob,last] of daftar){const n=blob.size||0;parts.push(tarHead(path,n,last>315619200000?last:t),blob,pad(n))}
 parts.push(new Uint8Array(1024));
 const out=new Blob(parts,{type:'application/x-tar'});
 await window.HidroSimpan.save({filename:String(p.name||'pekerjaan').replace(/[\\/:*?"<>|]+/g,'_').slice(0,80)+'.hidro',data:out});status(T('Ekspor selesai ({n}).',{n:mb(out.size)}))}
async function importP(file){const sig=new Uint8Array(await file.slice(257,263).arrayBuffer());
 if(dec.decode(sig).startsWith('ustar'))return importTar(file);
 // format lama .hidro.json (base64 di dalam JSON)
 if(file.size>400*1048576)throw new Error(T('Berkas .hidro.json terlalu besar untuk dibaca. Ekspor ulang dengan versi terbaru (format .hidro).'));
 const o=JSON.parse(await file.text());if(!o||o.format!==FMT)throw new Error(T('Bukan berkas proyek aplikasi ini.'));const id=uid(),p=Object.assign({},o.project,{id,name:o.project.name+' ('+T('impor')+')',updated:now()});
 for(const k of Object.keys(o.data||{}))await fPut({k:id+'|'+k,files:o.data[k].map(f=>({name:f.name,type:f.type,last:f.last,blob:unb64(f.data,f.type)}))});await pPut(p);return id}
async function importTar(file){const ent={};let head=null,o=0;
 while(o+512<=file.size){const h=new Uint8Array(await file.slice(o,o+512).arrayBuffer());if(h.every(b=>b===0))break;
  const name=dec.decode(h.subarray(0,100)).replace(/\0.*$/s,''),size=parseInt(dec.decode(h.subarray(124,136)).replace(/\0.*$/s,'').trim()||'0',8);
  if(!isFinite(size)||size<0||o+512+size>file.size)throw new Error(T('Berkas .hidro rusak atau tidak lengkap.'));
  const blob=file.slice(o+512,o+512+size);if(name==='hidro.json')head=JSON.parse(await blob.text());else ent[name]=blob;
  o+=512+size+(512-size%512)%512}
 if(!head||head.format!==TFMT)throw new Error(T('Bukan berkas proyek aplikasi ini.'));
 const id=uid(),p=Object.assign({},head.project,{id,owner:window.HidroCloud&&HidroCloud.user()?HidroCloud.user().uid:undefined,name:head.project.name+' ('+T('impor')+')',updated:now()});
 const big=Object.values(ent).reduce((a,b)=>a+b.size,0)>20*1048576;let n=0;const N=Object.values(head.berkas||{}).flat().length;
 for(const k of Object.keys(head.berkas||{})){const files=[];for(const f of head.berkas[k]){const b=ent[f.path];if(!b)throw new Error(T('Berkas .hidro rusak atau tidak lengkap.'));
   // salin ke Blob baru agar tidak bergantung pada berkas sumber yang bisa dipindah/dihapus
   files.push({name:f.name,type:f.type,last:f.last,blob:new Blob([b],{type:f.type||''})});if(big)status(T('Mengimpor… {p}%',{p:Math.round(++n/N*100)}))}
  await fPut({k:id+'|'+k,files})}
 await pPut(p);return id}

// ---------- tindakan ----------
function go(id){sessionStorage.removeItem('hidro-contoh');if(id)localStorage.setItem(CURK,id);else localStorage.removeItem(CURK);location.reload()}
// izin + Pekerjaan baru dari admin (izin-pekerjaan.js): true = terkunci, popup sudah ditampilkan
const izinHabis=()=>!!(window.HidroIzin&&HidroIzin.terkunci()&&(HidroIzin.popup(),true));
async function create(meta){if(izinHabis())return false;const own=window.HidroCloud&&window.HidroCloud.user()?window.HidroCloud.user().uid:undefined;const p=Object.assign({id:uid(),owner:own,created:now(),updated:now(),fields:{},files:{},order:[],tab:0},meta);await pPut(p);go(p.id)}
async function updateMeta(id,meta){const p=await pGet(id);if(!p)return;Object.assign(p,meta,{updated:now()});await pPut(p);if(cur&&cur.id===id){Object.assign(cur,meta,{updated:p.updated});bar()}emit(id)}
async function newP(){if(izinHabis())return;if(window.HidroUI&&window.HidroUI.newForm)return window.HidroUI.newForm();const name=await prompt2(T('Nama proyek baru (misalnya nama DAS atau kegiatan):'),'');if(!name)return;const own=window.HidroCloud&&window.HidroCloud.user()?window.HidroCloud.user().uid:undefined;const p={id:uid(),owner:own,name:name.trim(),desc:'',created:now(),updated:now(),fields:{},files:{},order:[],tab:0};await pPut(p);go(p.id)}
async function saveAs(){if(izinHabis())return;const name=await prompt2(T('Simpan isian saat ini sebagai proyek:'),cur?cur.name+' ('+T('salinan')+')':'');if(!name)return;const id=uid(),p={id,owner:window.HidroCloud&&window.HidroCloud.user()?window.HidroCloud.user().uid:undefined,name:name.trim(),desc:'',created:now(),updated:now(),fields:snapshot(),files:{},order:[],tab:0};
 if(cur){for(const k of (cur.order||[])){const r=await fGet(cur.id+'|'+k);if(r)await fPut(Object.assign({},r,{k:id+'|'+k}))}p.order=(cur.order||[]).slice();p.files=Object.assign({},cur.files)}
 await pPut(p);cur=p;localStorage.setItem(CURK,id);bar();status(T('Tersimpan sebagai proyek baru'));emit(id)}
// nama diisi lewat jendela bergaya aplikasi (dialog-aplikasi.js); kosong atau batal = null
function prompt2(msg,def){return window.HidroDialog.isian(msg,def)}

// ---------- tampilan ----------
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(t){const s=document.getElementById('pjst');if(s)s.textContent=t}
function bar(){let b=document.getElementById('pjbar');if(!b){b=document.createElement('div');b.id='pjbar';const m=document.querySelector('main'),nv=document.getElementById('nv');m.insertBefore(b,nv)}
 b.innerHTML=`<div class="pjn"><span class="pjl">Proyek</span><b>${cur?esc(cur.name):'Contoh DAS Way Apu (tidak disimpan)'}</b><span id="pjst" class="pjs"></span></div>
 <div class="pjb"><button type="button" class="btn" data-pj="new">+ Proyek baru</button><button type="button" class="btn" data-pj="list">Buka</button><button type="button" class="btn" data-pj="saveas">Simpan sebagai</button>${cur?'<button type="button" class="btn" data-pj="export">Ekspor</button>':''}<span id="pjcloud"></span></div>`;document.dispatchEvent(new Event('hidro-bar'))}
async function listDlg(){const me=window.HidroCloud&&window.HidroCloud.user()?window.HidroCloud.user().uid:null;const all=(await pAll()).filter(p=>!me||!p.owner||p.owner===me).sort((a,b)=>String(b.updated).localeCompare(String(a.updated)));let d=document.getElementById('pjdlg');if(!d){d=document.createElement('dialog');d.id='pjdlg';document.body.appendChild(d)}
 const fmt=s=>s?new Date(s).toLocaleString(L(),{dateStyle:'medium',timeStyle:'short'}):'-';
 d.innerHTML=`<form method="dialog"><h2>${T('Proyek tersimpan')}</h2>${all.length?`<div class="pjls">${all.map(p=>`<div class="pjit${cur&&cur.id===p.id?' pjcur':''}"><div class="pjnm">${esc(p.name)}${cur&&cur.id===p.id?' <span class="pjs">('+T('aktif')+')</span>':''}</div><div class="pjs">${T('Diubah {d}',{d:fmt(p.updated)})} · ${T('Berkas')}: ${Object.values(p.files||{}).flat().map(esc).join(', ')||T('belum ada (data contoh)')}</div><div class="pjact"><button type="button" class="btn" data-pjo="${p.id}">${T('Buka')}</button><button type="button" class="btn" data-pjr="${p.id}">${T('Ganti nama')}</button><button type="button" class="btn" data-pjx="${p.id}">${T('Ekspor')}</button><button type="button" class="btn" data-pjd="${p.id}">${T('Hapus')}</button></div></div>`).join('')}</div>`:'<p>'+T('Belum ada proyek tersimpan.')+'</p>'}
 <div class="pjft"><label class="btn">${T('Impor berkas proyek (.hidro)')}<input type="file" id="pjimp" accept=".hidro,.json,application/x-tar,application/json,application/octet-stream" hidden></label>${cur?'<button type="button" class="btn" data-pjo="">'+T('Tutup proyek (kembali ke contoh)')+'</button>':''}<button class="btn" value="x">${T('Tutup')}</button></div></form>`;
 if(!d.open)d.showModal()}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-pj],[data-pjo],[data-pjr],[data-pjx],[data-pjd]');if(!t)return;
 try{const a=t.dataset;
  if(a.pj==='new')return newP();if(a.pj==='list')return listDlg();if(a.pj==='saveas')return saveAs();if(a.pj==='export'&&cur){await save();return exportP(cur.id)}
  if('pjo' in a)return go(a.pjo);
  if(a.pjx)return exportP(a.pjx);
  if(a.pjr){const p=await pGet(a.pjr),n=await prompt2(T('Nama baru:'),p.name);if(n){p.name=n;p.updated=now();await pPut(p);if(cur&&cur.id===p.id){cur.name=n;bar()}listDlg()}return}
  if(a.pj==='del'&&cur)return hapusDlg(cur.id);
  if(a.pjd)return hapusDlg(a.pjd);
 }catch(err){HidroDialog.kabar(T('Gagal: {e}',{e:err.message}))}});
document.addEventListener('change',async e=>{if(e.target.id!=='pjimp'||!e.target.files[0])return;if(izinHabis()){e.target.value='';return}try{const id=await importP(e.target.files[0]);go(id)}catch(err){HidroDialog.kabar(T('Gagal impor: {e}',{e:err.message}))}});

// ---------- mulai ----------
// ---------- hapus proyek (permanen, dengan verifikasi ketik HAPUS) ----------
const KATA='HAPUS';
const timMilik=p=>{const t=window.HidroBersama&&HidroBersama.tim(p.id),u=window.HidroCloud&&HidroCloud.user&&HidroCloud.user();return !!(t&&u&&t.pemilik===u.uid)};
async function hapusDlg(id){const p=await pGet(id);if(!p)return;const sh=document.getElementById('sheet');if(sh)sh.classList.remove('on');const ld=document.getElementById('pjdlg');if(ld&&ld.open)ld.close();
 let d=document.getElementById('hpdlg');if(!d){d=document.createElement('dialog');d.id='hpdlg';document.body.appendChild(d)}
 const cu=window.HidroCloud&&window.HidroCloud.user&&window.HidroCloud.user();
 d.innerHTML=`<form method="dialog" class="hpf" novalidate><div class="hpic" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12M10 11v6M14 11v6"/></svg></div>
 <h2>${p.tim&&!timMilik(p)?T('Keluar dari pekerjaan bersama?'):T('Hapus proyek ini?')}</h2><p class="hpn">${esc(p.name)}</p>
 <p class="hpt">${p.tim?(timMilik(p)?T('Pekerjaan bersama ini akan dihapus untuk semua anggota, termasuk diskusinya.'):T('Salinan di perangkat ini dihapus dan Anda keluar dari pekerjaan bersama. Pekerjaan tetap ada untuk anggota lain.')):cu?T('Seluruh isian, hasil analisa, dan berkas proyek ini akan dihapus dari perangkat ini dan dari akun cloud Anda.'):T('Seluruh isian, hasil analisa, dan berkas proyek ini akan dihapus dari perangkat ini.')}</p>
 <div class="hpw"><b>${T('Mohon diperhatikan')}</b><span>${T('Penghapusan bersifat permanen dan tidak dapat dipulihkan kembali. Bila proyek masih diperlukan, silakan ekspor terlebih dahulu sebagai cadangan.')}</span><button type="button" class="hpx" data-hp="ekspor">${T('Ekspor dulu')}</button></div>
 <label class="hpl"><span>${T('Untuk melanjutkan, ketik {k} pada kolom di bawah ini.',{k:'<b>'+KATA+'</b>'})}</span><input id="hpin" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" inputmode="text" placeholder="${KATA}" aria-describedby="hpmsg"></label>
 <div id="hpmsg" class="hpm" role="status"></div>
 <div class="hpb"><button class="btn hpc" value="x">${T('Batal')}</button><button type="button" class="btn hpd" data-hp="ok" disabled>${T('Hapus permanen')}</button></div></form>`;
 const inp=d.querySelector('#hpin'),ok=d.querySelector('[data-hp="ok"]');
 // ketik manual: tempel (paste) tidak diterima, dan harus persis HAPUS
 inp.addEventListener('paste',e=>{e.preventDefault();d.querySelector('#hpmsg').textContent=T('Silakan ketik secara manual.')});
 inp.addEventListener('input',()=>{ok.disabled=inp.value.trim()!==KATA;d.querySelector('#hpmsg').textContent=''});
 d.onclick=async e=>{const b=e.target.closest&&e.target.closest('[data-hp]');if(!b)return;
  if(b.dataset.hp==='ekspor'){if(cur&&cur.id===id)await save();return exportP(id)}
  if(b.dataset.hp==='ok'){if(inp.value.trim()!==KATA)return;ok.disabled=true;ok.textContent=T('Menghapus…');
   if(cur&&cur.id===id){clearTimeout(tSave);restoring=true}await pDel(id);let cl=true;try{if(window.HidroCloud&&HidroCloud.remove)cl=await HidroCloud.remove(id)}catch(_){cl=false}
   sessionStorage.setItem('hidro-pesan',cl?T('Proyek "{n}" telah dihapus.',{n:p.name}):T('Proyek "{n}" telah dihapus dari perangkat ini. Penghapusan di cloud akan diselesaikan otomatis saat tersambung internet.',{n:p.name}));
   d.close();if(cur&&cur.id===id)return go(null);document.dispatchEvent(new Event('hidro-proyek-daftar'));pesan()}};
 d.showModal();setTimeout(()=>inp.focus(),80)}
function pesan(){const m=sessionStorage.getItem('hidro-pesan');if(!m)return;sessionStorage.removeItem('hidro-pesan');let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),4500)}
setTimeout(pesan,600);
window.HidroProyek={segera,terapkan,memulihkan:()=>restoring,kabar,namaIsian,status,hapusDlg,importP,save,snapshot,list:pAll,get:pGet,put:pPut,del:pDel,buangDem,fileGet:fGet,filePut:fPut,current:()=>cur,open:go,refreshList:()=>{const d=document.getElementById('pjdlg');if(d&&d.open)listDlg();document.dispatchEvent(new Event('hidro-proyek-daftar'))},newP,create,updateMeta,saveAs,exportP,listDlg,bar:()=>bar(),ready:null};
(async()=>{try{db=await openDb();const id=localStorage.getItem(CURK);cur=id?await pGet(id):null;if(id&&!cur)localStorage.removeItem(CURK);if(!cur&&!sessionStorage.getItem('hidro-contoh'))document.documentElement.classList.add('home');bar();document.dispatchEvent(new Event('hidro-proyek-daftar'));if(cur){document.documentElement.classList.add('restoring');
  // Kunci simpan sejak pekerjaan terbaca: layar masih berisi nilai bawaan, jadi menu yang diketuk sebelum pemulihan
  // selesai tidak boleh memicu simpan yang menimpa isian tersimpan (uji_ketuk_saat_memuat.js).
  restoring=true;pulih=idle(300).then(()=>restore(cur));await pulih}else if(window.HidroTahan)HidroTahan.lepas()}
 catch(e){console.error(e);if(window.HidroTahan)HidroTahan.lepas();bar();status(T('Penyimpanan proyek tidak tersedia: {e}',{e:e.message}))}})();
})();
