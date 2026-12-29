// ===== Izin + Pekerjaan baru =====
// izin/{uid} {hari, oleh, at} ditulis superadmin dari Panel admin (admin.js). Aktif selama hari x 24 jam sejak at (waktu server);
// tanpa dokumen, atau setelah habis, membuat, menyalin, dan mengimpor pekerjaan terkunci. Pekerjaan yang sudah ada tidak terpengaruh.
// Penolakan sebenarnya ada di firestore.rules; berkas ini hanya tampilannya.
import {doc,getDoc,onSnapshot} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C().db(),me=()=>C()&&C().user&&C().user();
const HARI=864e5,PILIHAN=[[1,'1 hari'],[3,'3 hari'],[7,'1 minggu'],[30,'1 bulan'],[90,'3 bulan']];
const KEY=uid=>'hidro-izin-'+uid;
// st: null = belum diketahui; {bebas:1} = admin, atau aturan server belum memuat izin; {hari, at} = masa pakai; {} = belum diberi
let st=null,lepas=null,jam=null,uidKini=null;

const mulai=x=>!x||!x.hari?0:x.at&&x.at.toMillis?x.at.toMillis():+x.at||Date.now();
const habis=x=>x&&x.hari?mulai(x)+x.hari*HARI:0;
const tglJam=m=>new Date(m).toLocaleString(L(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
function sisa(m){return m>=2*HARI?T('{n} hari',{n:Math.round(m/HARI)}):m>=2*36e5?T('{n} jam',{n:Math.floor(m/36e5)}):T('{n} menit',{n:Math.max(1,Math.ceil(m/6e4))})}
function status(x){const h=habis(x),s=h-Date.now();return !h?T('Terkunci'):s>0?T('Aktif sampai {t} ({s} lagi)',{t:tglJam(h),s:sisa(s)}):T('Habis pada {t}',{t:tglJam(h)})}

const admin=()=>!!(window.HidroAdmin&&HidroAdmin.aktif());
function terkunci(){if(!me()||admin()||st&&st.bebas)return false;return !(habis(st)>Date.now())}
function tandai(){document.documentElement.classList.toggle('izk',terkunci());clearTimeout(jam);
 const s=habis(st)-Date.now();if(s>0)jam=setTimeout(tandai,Math.min(s+500,HARI));document.dispatchEvent(new Event('hidro-izin'))}
function pakai(v,uid){if(!me()||me().uid!==uid)return;st=v;try{localStorage.setItem(KEY(uid),JSON.stringify(v))}catch(_){}tandai()}
const isi=d=>d.exists()?{hari:d.data().hari,at:mulai(d.data())}:{};
// aturan Firestore di server belum memuat izin/: kunci belum berlaku di server, jadi pengguna tidak dikunci
const tolak=e=>!!(e&&e.code==='permission-denied');

function dengar(){const u=me();if(!u||lepas||document.hidden)return;const uid=u.uid;
 lepas=onSnapshot(doc(db(),'izin',uid),d=>{if(!d.metadata.fromCache&&!admin())pakai(isi(d),uid)},e=>{lepas=null;if(tolak(e))pakai({bebas:1},uid)})}
function henti(){if(lepas){lepas();lepas=null}}
function akun(){const u=me(),uid=u?u.uid:null;if(uid!==uidKini){henti();uidKini=uid;st=null;if(uid)try{st=JSON.parse(localStorage.getItem(KEY(uid))||'null')}catch(_){}}
 tandai();dengar()}
document.addEventListener('hidro-akun',()=>setTimeout(akun,0));
document.addEventListener('visibilitychange',()=>{if(document.hidden)henti();else{tandai();dengar()}});
document.addEventListener('hidro-profil',()=>{if(admin()&&me()&&!(st&&st.bebas))pakai({bebas:1},me().uid)});

// Pemeriksaan ulang ke server saat tombol terkunci diketuk; true = berhasil diperiksa
async function periksa(){const u=me();if(!u)return true;if(navigator.onLine===false)return false;
 try{if(window.HidroAdmin)await HidroAdmin.cek(true);if(admin()){pakai({bebas:1},u.uid);return true}
  pakai(isi(await Promise.race([getDoc(doc(db(),'izin',u.uid)),new Promise((_,x)=>setTimeout(()=>x(new Error('lama')),8000))])),u.uid);return true}
 catch(e){if(tolak(e)){pakai({bebas:1},u.uid);return true}return false}}

const GEMBOK='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function kotak(isiTeks,chat){tutup();const p=document.createElement('div');p.id='pkunci';
 p.innerHTML=`<div class="pkbg" data-pk="x"></div><div class="pkc" role="alertdialog" aria-modal="true" aria-labelledby="pkj" aria-describedby="pkd"><div class="pki">${GEMBOK}</div>
  <b id="pkj">${T('Akses + Pekerjaan baru dikunci')}</b><p id="pkd">${isiTeks}</p>
  <div class="pkb"><button type="button" class="tbs" data-pk="x">${T('Nanti')}</button>${chat?`<button type="button" class="tbs pri" data-izin="chat">${T('Chat admin')}</button>`:''}</div>${chat&&window.HidroKode?`<button type="button" class="pkkd" data-kd="isi">${T('Punya kode redeem?')}</button>`:''}</div>`;
 document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'));const b=p.querySelector('.pkb button:last-child');if(b)b.focus()}
function tutup(){const p=document.getElementById('pkunci');if(p)p.remove()}
function popup(){if(!st)return kotak(T('Izin belum bisa diperiksa. Sambungkan internet lalu coba lagi.'));const h=habis(st);
 kotak(h?T('Masa pakai Anda habis pada {t}. Kirim chat ke admin untuk memperpanjang. Pekerjaan yang sudah ada tetap bisa dibuka.',{t:tglJam(h)}):T('Kirim chat ke admin untuk meminta izin. Pekerjaan yang sudah ada tetap bisa dibuka.'),true)}
function chatAdmin(){tutup();const p=window.HIDRO_PENYUSUN,u=me();if(!p||!u||!window.HidroPesan)return;const pf=C().profil&&C().profil();
 HidroPesan.buka(p.uid,p.nama,T('Halo admin, saya {n} ({e}) meminta izin + Pekerjaan baru.',{n:pf&&pf.nama||u.displayName||'',e:u.email||''}))}

// Pintu masuk: + Pekerjaan baru, Simpan sebagai, dan Impor. Profil yang belum lengkap diurus lebih dulu oleh ui.js.
const PINTU='[data-pj="new"],[data-pj="saveas"]';let sibuk=false;
document.addEventListener('click',async e=>{const t=e.target.closest&&(e.target.closest(PINTU)||[e.target.closest('label')].find(l=>l&&l.querySelector('#pjimp')));
 if(e.target.closest&&e.target.closest('[data-izin="chat"]'))return chatAdmin();
 if(!t||!terkunci())return;e.preventDefault();e.stopImmediatePropagation();if(sibuk)return;sibuk=true;
 kotak(T('Memeriksa izin…'));const ok=await periksa();sibuk=false;const masih=!!document.getElementById('pkunci');tutup();if(!masih)return;
 if(ok&&!terkunci())return t.click();if(ok)popup();else kotak(T('Izin belum bisa diperiksa. Sambungkan internet lalu coba lagi.'))},true);

// keterangan kecil di kepala formulir Pekerjaan baru
const baris=()=>habis(st)>Date.now()&&!admin()?`<span class="iznp">${esc(status(st))}</span>`:'';
window.HidroIzin={PILIHAN,habis,status,terkunci,popup,baris,periksa,saya:()=>st};
if(me())akun();
