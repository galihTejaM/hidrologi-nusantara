// ===== Pengumuman dari Panel admin (APK dan website) =====
// status/pengumuman {judul, isi, habis, at}: satu pengumuman aktif, dibaca semua orang (juga sebelum masuk), ditulis hanya superadmin
// (ditegakkan firestore.rules). Tampil di halaman muka dan beranda sampai waktu habis (akhir hari yang dipilih, jam perangkat admin).
// Terhapus otomatis tanpa layanan berbayar: layar menyembunyikannya tepat waktu, server menolak membacanya sesudah habis, dan
// aplikasi pertama yang terbuka sesudah itu menghapus dokumennya (server hanya mengizinkan bila memang sudah habis).
import {doc,onSnapshot,runTransaction,serverTimestamp,Timestamp} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C()&&C().db(),rujuk=()=>doc(db(),'status','pengumuman');
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TOA='<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1Z"/><path d="M19 9.5a3.5 3.5 0 0 1 0 5M8 15l1 5h2.5l-1-3.8"/>';
const MJ=80,MI=300,HARI=864e5;

// isi: pengumuman yang masih berlaku; siap: status server sudah terbaca; galat: kode galat terakhir (aturan belum ditempel = permission-denied)
let isi=null,siap=false,galat='',lepas=null,tHabis=0,coba=0;
const aktif=()=>isi&&isi.habis>Date.now()?isi:null;

// ---------- letak: beranda dan halaman muka ----------
const muka=()=>{const m=document.getElementById('muka');return m&&m.shadowRoot};
const LETAK=[
 ['beranda',()=>document,r=>r.querySelector('#home .hlist'),(e,p)=>e.prepend(p)],
 ['muka',muka,r=>r.querySelector('header'),(e,p)=>e.append(p)]];
function pasang(){antre=0;const d=aktif();for(const [nama,akarnya,cari,taruh] of LETAK){const akar=akarnya();if(!akar)continue;
  let p=akar.querySelector('.pgm[data-letak="'+nama+'"]');if(!d){if(p)p.remove();continue}
  const e=cari(akar);if(!e)continue;
  if(!p){p=document.createElement('section');p.className='pgm';p.dataset.letak=nama;p.setAttribute('role','status');
   if(nama==='muka'&&!akar.getElementById('pgcss')){const l=document.createElement('link');l.id='pgcss';l.rel='stylesheet';l.href='css/pengumuman.css';akar.appendChild(l)}
   taruh(e,p)}
  const h=`${SVG(TOA)}<div><b>${esc(d.judul)}</b><p>${esc(d.isi)}</p></div>`;if(p._h!==h){p._h=h;p.innerHTML=h}}
 awasi(!!d)}
let antre=0;const minta=()=>{if(!antre)antre=requestAnimationFrame(pasang)};
// beranda digambar ulang oleh ui.js: kotak dipasang lagi (pengawas hanya hidup selama ada pengumuman)
let mo=null,terawasi=null;
function awasi(nyala){const h=document.getElementById('home');if(!nyala){if(mo)mo.disconnect();mo=null;terawasi=null;return}
 if(mo&&terawasi===h)return;if(!mo)mo=new MutationObserver(minta);mo.disconnect();terawasi=h;
 for(const e of [document.body,h])if(e)mo.observe(e,{childList:true})}
document.addEventListener('hidro-muka-dibangun',minta);

// ---------- kedaluwarsa ----------
// setTimeout paling lama ±24,8 hari, jadi waktu yang lebih jauh ditunggu bertahap
function jadwal(){clearTimeout(tHabis);tHabis=0;if(!isi)return;const s=isi.habis-Date.now();
 if(s<=0){isi=null;minta();segarkan();buang();return}tHabis=setTimeout(jadwal,Math.min(s+50,HARI))}
// Transaksi tidak mengantre saat luring, jadi pengumuman baru tidak terhapus oleh perintah lama. Bila masih boleh dibaca (admin),
// waktunya diperiksa dulu; bila ditolak dibaca, server sendiri yang memutuskan apakah sudah habis.
async function buang(){try{await runTransaction(db(),async t=>{const s=await t.get(rujuk());if(s.exists()&&s.data().habis.toMillis()<=Date.now())t.delete(rujuk())})}
 catch(e){if(e&&e.code==='permission-denied')try{await runTransaction(db(),async t=>{t.delete(rujuk())})}catch(_){}}}

// ---------- status dari server (satu bacaan per pembukaan, lalu hanya saat berubah; dilepas saat aplikasi di latar) ----------
function dengar(){if(lepas||document.hidden||!db())return;
 lepas=onSnapshot(rujuk(),{includeMetadataChanges:true},s=>{if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
  const d=s.exists()?s.data():null;galat='';siap=true;coba=0;isi=d&&d.habis&&d.habis.toMillis?{judul:d.judul,isi:d.isi,habis:d.habis.toMillis()}:null;jadwal();minta();segarkan()},
  async e=>{lepas=null;galat=(e&&e.code)||'galat';
   // ditolak = sudah habis (atau aturan lama): hapus, lalu dengarkan sekali lagi agar pengumuman berikutnya tetap masuk
   if(galat==='permission-denied'){isi=null;clearTimeout(tHabis);minta();if(!coba){coba=1;await buang();dengar();return}}
   segarkan()})}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(lepas){lepas();lepas=null}}else{coba=0;jadwal();dengar()}});
document.addEventListener('hidro-akun',()=>{coba=0;dengar()});

// ---------- Panel admin: baris status dan isian ----------
const tgl=m=>new Date(m).toLocaleDateString(L(),{day:'numeric',month:'long',year:'numeric'});
const iso=m=>{const d=new Date(m),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
// akhir hari menurut jam perangkat admin
const akhirHari=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||'');return m?new Date(+m[1],m[2]-1,+m[3],23,59,59).getTime():NaN};
const batasTgl=()=>Date.now()+365*HARI;
const PETUNJUK='Belum bisa dipakai. Tempel aturan Firestore terbaru dulu.';
function baris(){const d=aktif(),bisa=siap&&!galat;
 const s=galat==='permission-denied'?T(PETUNJUK):!bisa?T('Status belum terbaca. Periksa koneksi.'):d?T('Tampil sampai {t}: {j}',{t:tgl(d.habis),j:d.judul}):T('Belum ada. Ketuk untuk menulis.');
 return `<button type="button" class="adpm" data-pgm="form"${bisa?'':' disabled'}><span class="mic">${SVG(TOA)}</span><span class="mtx"><b>${T('Pengumuman')}</b><span>${esc(s)}</span></span></button>`}
function segarkan(){const e=document.getElementById('adpg');if(!e)return;const f=e.contains(document.activeElement);e.innerHTML=baris();if(f){const b=e.querySelector('button');if(b)b.focus()}}
function form(){if(!window.HidroUI)return;const d=aktif();
 HidroUI.sheet(`<h3 class="mhd">${T('Pengumuman')}</h3><div class="akx"><p class="aktx tsm">${T('Tampil di halaman muka dan beranda, di APK dan website, persis seperti yang ditulis.')}</p>
 <label class="pfl">${T('Judul')}<input id="pgjd" maxlength="${MJ}" autocomplete="off" value="${esc(d?d.judul:'')}"></label>
 <label class="pfl">${T('Isi pengumuman')}<textarea id="pgis" maxlength="${MI}" rows="4">${esc(d?d.isi:'')}</textarea><small id="pgn" class="pgn"></small></label>
 <label class="pfl">${T('Tampil sampai tanggal')}<input id="pgtg" type="date" min="${iso(Date.now())}" max="${iso(batasTgl())}" value="${d?iso(d.habis):iso(Date.now()+7*HARI)}"><small class="pgn">${T('Hilang sendiri pukul 23.59 jam HP Anda, lalu terhapus.')}</small></label>
 <div id="pgsg" class="pfmsg" role="status"></div><button type="button" class="pfsv" data-pgm="simpan">${d?T('Simpan perubahan'):T('Terbitkan')}</button>
 <div class="akbt${d?'':' pg1'}"><button type="button" class="akno" data-adm="buka">${T('Panel admin')}</button>${d?`<button type="button" class="akhp" data-pgm="hapus">${T('Hapus pengumuman')}</button>`:''}</div></div>`);hitung()}
const el=id=>document.getElementById(id);
function hitung(){const i=el('pgis');if(i)el('pgn').textContent=i.value.length+'/'+MI}
const pesan=(x,ok)=>{const e=el('pgsg');if(e){e.className='pfmsg'+(ok?' ok':'');e.textContent=x}};
const batasWaktu=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no({code:'waktu'}),20000))]);
const sebab=e=>e&&e.code==='permission-denied'?T('Ditolak server. Pastikan aturan Firestore terbaru sudah ditempel.'):T('Belum tersimpan. Periksa koneksi lalu coba lagi.');
let sibuk=false;
async function kirim(kerja,kabar){if(sibuk)return;sibuk=true;const b=[...document.querySelectorAll('#sheet [data-pgm]')];b.forEach(x=>x.disabled=true);pesan(T('Menyimpan…'),1);
 try{await batasWaktu(runTransaction(db(),kerja));HidroDialog.kabar(kabar);if(el('pgjd'))HidroAdmin.buka()}
 catch(e){b.forEach(x=>x.disabled=false);pesan(sebab(e))}finally{sibuk=false}}
function simpan(){const judul=el('pgjd').value.trim().replace(/\s+/g,' '),teks=el('pgis').value.trim().replace(/\n{3,}/g,'\n\n'),h=akhirHari(el('pgtg').value);
 if(judul.length<3)return pesan(T('Judul minimal 3 huruf.'));if(!teks)return pesan(T('Isi pengumuman belum ditulis.'));
 if(!(h>Date.now()))return pesan(T('Pilih tanggal hari ini atau sesudahnya.'));if(h>batasTgl()+HARI)return pesan(T('Paling lama 1 tahun dari hari ini.'));
 kirim(async t=>{t.set(rujuk(),{judul,isi:teks,habis:Timestamp.fromMillis(h),at:serverTimestamp()})},T('Pengumuman terbit.'))}
document.addEventListener('input',e=>{const i=e.target.id;if(i==='pgis')hitung();if(i==='pgjd'||i==='pgis'||i==='pgtg')pesan('')});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pgm]');if(!b||b.disabled)return;const a=b.dataset.pgm;
 if(a==='form')return form();if(a==='simpan')return simpan();
 if(a==='hapus'&&await HidroDialog.tanya(T('Hapus pengumuman ini dari semua APK dan website?'),{ok:T('Hapus'),bahaya:1}))kirim(async t=>{t.delete(rujuk())},T('Pengumuman dihapus.'))});

window.HidroPengumuman={baris,aktif};
dengar();
