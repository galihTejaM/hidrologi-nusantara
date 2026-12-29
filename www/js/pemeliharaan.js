// ===== Pita pemeliharaan (APK dan website) =====
// status/aplikasi {pemeliharaan: bool, at}: dibaca semua orang (juga sebelum masuk), diubah hanya superadmin lewat sakelar di
// Panel admin (ditegakkan firestore.rules). Pita hanya memberi tahu; aplikasi tetap bisa dipakai.
// Luring atau status gagal dibaca: pita yang sudah tampil dibiarkan, pita baru tidak dimunculkan.
// Kalimat cloud mengikuti keadaan sebenarnya di perangkat ini (HidroCloud.belumMasuk).
import {doc,onSnapshot,runTransaction,serverTimestamp} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C()&&C().db();
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||18}" height="${w||18}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const KUNCI='<path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L3.6 17.4a2 2 0 0 0 2.9 2.9l5.9-5.9a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.5-.4-.4-2.5z"/>';
const AWAN='<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.4 4.4 0 0 0 7 18Z"/>',AMAN=AWAN+'<path d="M9.3 13.3l2 2 3.6-3.8"/>',BELUM=AWAN+'<path d="M12 10.6v2.6M12 15.4v.1"/>';

// nyala: true/false menurut server, null = belum terbaca; galat: kode galat terakhir (aturan belum ditempel = permission-denied)
let nyala=null,sejak=0,galat='',lepas=null,ket=null;

// ---------- isi pita ----------
function kalimat(k){if(!k)return [AMAN,T('Pekerjaan yang sudah tersinkron aman dalam cloud.')];
 if(k.n)return [BELUM,T('{n} pekerjaan belum masuk cloud, tersimpan di perangkat ini.',{n:k.n})];
 if(k.besar)return [BELUM,T('Pekerjaan aman dalam cloud, kecuali {n} berkas DEM atau berkas besar yang hanya ada di perangkat ini.',{n:k.besar})];
 return [AMAN,T('Semua pekerjaan aman dalam cloud.')]}
// kedip merah = salinan tulisan di atas tulisan dasar, hanya opacity yang dianimasikan; salinannya tidak dibaca pembaca layar
const isi=k=>{const j=esc(T('Sedang pemeliharaan.')),[ik,t]=kalimat(k);return `<span>${SVG(KUNCI)}<b>${j}<i aria-hidden="true">${j}</i></b></span><span>${SVG(ik)}<span>${esc(t)}</span></span>`};

// ---------- letak: beranda, halaman analisa, layar masuk/kunci, halaman muka ----------
const muka=()=>{const m=document.getElementById('muka');return m&&m.shadowRoot};
const LETAK=[
 ['beranda',()=>document.querySelector('#home .hlist'),(e,p)=>e.prepend(p)],
 ['analisa',()=>document.querySelector('body>main>#pjbar'),(e,p)=>e.after(p)],
 ['masuk',()=>document.querySelector('#gate>.gcard'),(e,p)=>e.before(p),1],
 ['muka',()=>muka()&&muka().querySelector('header .nav'),(e,p)=>e.after(p),1]];
function pasang(){antre=0;for(const [nama,cari,taruh,umum] of LETAK){const akar=nama==='muka'?muka():document;if(!akar)continue;
  let p=akar.querySelector('.ppita[data-letak="'+nama+'"]');if(!nyala){if(p)p.remove();continue}
  const e=cari();if(!e)continue;
  if(!p){p=document.createElement('div');p.className='ppita';p.dataset.letak=nama;p.setAttribute('role','status');taruh(e,p);
   if(nama==='muka'&&!akar.getElementById('ppcss')){const l=document.createElement('link');l.id='ppcss';l.rel='stylesheet';l.href='css/pemeliharaan.css';akar.appendChild(l)}}
  const h=isi(umum?null:ket);if(p._h!==h){p._h=h;p.innerHTML=h}}
 awasi()}
let antre=0;const minta=()=>{if(!antre)antre=requestAnimationFrame(pasang)};
// beranda dan bilah atas digambar ulang oleh ui.js/project.js: pita dipasang lagi (pengawas hanya hidup selama pita menyala)
let mo=null,terawasi=null;
function awasi(){const h=document.getElementById('home');if(!nyala){if(mo)mo.disconnect();mo=null;terawasi=null;return}
 if(mo&&terawasi===h)return;if(!mo)mo=new MutationObserver(minta);mo.disconnect();terawasi=h;
 for(const e of [document.body,document.querySelector('body>main'),h])if(e)mo.observe(e,{childList:true})}
document.addEventListener('hidro-muka-dibangun',minta);

// ---------- pekerjaan yang belum masuk cloud ----------
// Ubahan biasa terkirim dalam beberapa detik: baru disebut "belum masuk" bila tertahan lebih dari JEDA.
const JEDA=8000;let tKet=0,ulang=false;
async function periksa(){clearTimeout(tKet);tKet=0;if(!nyala)return;let k=null;try{k=C().belumMasuk?await C().belumMasuk():null}catch(_){}
 if(k&&k.n&&!(ket&&ket.n)&&navigator.onLine!==false&&!ulang){ulang=true;clearTimeout(tKet);tKet=setTimeout(periksa,JEDA);return}
 ulang=false;ket=k;minta()}
['hidro-sinkron','hidro-proyek-tersimpan','hidro-proyek-daftar','hidro-akun'].forEach(n=>document.addEventListener(n,()=>{if(nyala&&!tKet)tKet=setTimeout(periksa,n==='hidro-proyek-tersimpan'?JEDA:300)}));
['online','offline'].forEach(n=>addEventListener(n,()=>{if(nyala)periksa()}));

// ---------- status dari server (satu bacaan per pembukaan, lalu hanya saat berubah; dilepas saat aplikasi di latar) ----------
function dengar(){if(lepas||document.hidden||!db())return;
 lepas=onSnapshot(doc(db(),'status','aplikasi'),{includeMetadataChanges:true},s=>{if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
  const d=s.exists()?s.data():{};galat='';nyala=d.pemeliharaan===true;sejak=d.at&&d.at.toMillis?d.at.toMillis():0;if(nyala)periksa();minta();segarkan()},
  e=>{lepas=null;galat=(e&&e.code)||'galat';segarkan()})}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(lepas){lepas();lepas=null}}else dengar()});
document.addEventListener('hidro-akun',dengar);

// ---------- sakelar di Panel admin ----------
let menyimpan=false;
function saklar(){const on=nyala===true,siap=nyala!==null&&!menyimpan,j=sejak?new Date(sejak).toLocaleString(L(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 const s=menyimpan?T('Menyimpan…'):galat==='permission-denied'?T('Belum bisa dipakai. Tempel aturan Firestore terbaru dulu.'):nyala===null?T('Status belum terbaca. Periksa koneksi.'):on?T('Menyala di APK dan website sejak {t}',{t:j}):T('Mati. Nyalakan saat aplikasi sedang dipelihara.');
 return `<button type="button" class="adpm" role="switch" aria-checked="${on}" data-pml="1"${siap?'':' disabled'}><span class="mic">${SVG(KUNCI,20)}</span><span class="mtx"><b>${T('Pita pemeliharaan')}</b><span>${esc(s)}</span></span><i class="msw${on?' on':''}" aria-hidden="true"></i></button>`}
function segarkan(){const e=document.getElementById('adpm');if(!e)return;const f=e.contains(document.activeElement);e.innerHTML=saklar();if(f){const b=e.querySelector('button');if(b)b.focus()}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pml]');if(!b||menyimpan||nyala===null)return;const mau=!nyala;
 if(mau&&!(await HidroDialog.tanya(T('Nyalakan pita pemeliharaan untuk semua pengguna APK dan website?'),{ok:T('Nyalakan')})))return;
 menyimpan=true;segarkan();
 // transaksi: tidak mengantre saat luring, jadi pita tidak menyala belakangan tanpa disadari
 try{await Promise.race([runTransaction(db(),async t=>{t.set(doc(db(),'status','aplikasi'),{pemeliharaan:mau,at:serverTimestamp()})}),new Promise((_,no)=>setTimeout(()=>no({code:'waktu'}),20000))]);
  HidroDialog.kabar(mau?T('Pita pemeliharaan menyala.'):T('Pita pemeliharaan dimatikan.'))}
 catch(err){HidroDialog.kabar(err&&err.code==='permission-denied'?T('Ditolak server. Pastikan aturan Firestore terbaru sudah ditempel.'):T('Belum tersimpan. Periksa koneksi lalu coba lagi.'))}
 finally{menyimpan=false;segarkan()}});

window.HidroPemeliharaan={saklar,nyala:()=>nyala};
dengar();
