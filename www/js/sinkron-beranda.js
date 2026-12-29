// ===== Status sinkron di beranda: kemajuan unduhan, pesan gagal, coba lagi otomatis, dan tombol Muat ulang =====
// Hanya menampilkan HidroCloud.keadaanSinkron() (cloud.js) dan memanggil HidroCloud.syncAll(); tidak menyentuh data pekerjaan.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const JEDA=120000,KJ='hidro-muat-ulang';              // tombol Muat ulang: sekali tiap 2 menit, juga setelah aplikasi dibuka ulang
const ULANG=[15,30,60,120,120];                        // jeda coba lagi otomatis (detik), lalu berhenti agar kuota baca tidak habis
const C=()=>window.HidroCloud,K=()=>C()&&C().keadaanSinkron&&C().user()?C().keadaanSinkron():null;
const el=id=>document.getElementById(id),beranda=()=>document.documentElement.classList.contains('home')&&!document.hidden;
const jam=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
// jam HP yang dimundurkan tidak boleh mengunci tombol lebih dari 2 menit
const sisa=()=>{const t=(+localStorage.getItem(KJ)||0)-Date.now();return t>0&&t<=JEDA?t:0};
const PUTAR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
const TETAP=['resource-exhausted','permission-denied']; // mengulang tidak menolong
let coba=0,tCoba=0,tDetik=0;

const jalan=k=>k.tahap==='periksa'||k.tahap==='unduh';
function kalimat(k){
 if(k.tahap==='periksa')return T('Memeriksa pekerjaan di cloud…');
 if(k.tahap==='unduh')return T('Mengunduh pekerjaan {n} dari {m}…',{n:k.ke,m:k.total});
 if(k.tahap==='selesai')return T('Daftar pekerjaan terbaru · {t}',{t:new Date(k.waktu).toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'})});
 const s=navigator.onLine===false?T('Tidak ada internet. Daftar mungkin belum lengkap.'):k.galat==='resource-exhausted'?T('Cloud sedang penuh. Coba lagi nanti.'):!k.terbaca?T('Cloud belum terbaca. Daftar mungkin belum lengkap.'):T('{n} pekerjaan belum tersinkron.',{n:k.gagal});
 return tCoba?s+' '+T('Dicoba lagi otomatis.'):s}

function gambar(){const w=el('hsink'),k=K();if(!w)return;if(!k||!k.tahap){w.hidden=true;return}w.hidden=false;
 if(!w.firstChild){w.className='hsk';w.innerHTML=`<i class="hsptr" aria-hidden="true"></i><span class="hst" role="status"></span><b class="hspc"></b><button type="button" class="hsmu" data-sinkron="ulang">${PUTAR}<span>${T('Muat ulang')}</span><b class="hswk" aria-hidden="true"></b></button><div class="hsbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${T('Kemajuan unduhan pekerjaan')}"><i></i></div>`}
 const q=s=>w.querySelector(s),j=jalan(k),t=kalimat(k),p=Math.floor(100*(k.bagian||0)),s=sisa(),b=q('.hsmu');
 w.classList.toggle('jln',j);w.classList.toggle('ggl',k.tahap==='gagal');
 if(q('.hst').textContent!==t)q('.hst').textContent=t;
 q('.hspc').textContent=k.tahap==='unduh'?p+'%':j?jam(Date.now()-k.mulai):'';
 const br=q('.hsbar');br.classList.toggle('tgg',k.tahap==='periksa');br.firstChild.style.width=k.tahap==='unduh'?p+'%':'';if(k.tahap==='unduh')br.setAttribute('aria-valuenow',p);else br.removeAttribute('aria-valuenow');
 b.disabled=j||s>0;b.setAttribute('aria-label',s?T('Muat ulang bisa dipakai lagi dalam {t}',{t:jam(s)}):T('Muat ulang daftar pekerjaan'));
 const wk=q('.hswk');wk.textContent=wk.dataset.t=s?jam(s):'';
 // daftar kosong selagi cloud belum terbaca bukan berarti tidak punya pekerjaan
 const ks=el('hkos');if(ks&&k.tahap!=='selesai'){ks.querySelector('b').textContent=j?T('Pekerjaan sedang diambil dari cloud'):T('Daftar pekerjaan belum lengkap');ks.querySelector('span').textContent=j?T('Pekerjaan muncul di sini satu per satu.'):T('Pekerjaan di cloud belum terbaca, bukan berarti terhapus.')}
 clearTimeout(tDetik);tDetik=0;if(beranda()&&(s||k.tahap==='periksa'))tDetik=setTimeout(gambar,s?s%1000||1000:1000)}

// ---------- coba lagi otomatis (hanya di beranda, supaya pekerjaan yang sedang dibuka tidak terganggu) ----------
function batal(){clearTimeout(tCoba);tCoba=0}
function jadwalkan(){batal();const k=K();if(!k||k.tahap!=='gagal'||TETAP.includes(k.galat)||navigator.onLine===false||coba>=ULANG.length)return;
 tCoba=setTimeout(()=>{tCoba=0;if(!beranda())return;coba++;C().syncAll()},ULANG[coba]*1000)}
function segera(){const k=K();if(!k||k.tahap!=='gagal'||!beranda()||TETAP.includes(k.galat))return gambar();batal();coba=0;C().syncAll()}
let tahap='';
document.addEventListener('hidro-status-sinkron',()=>{const k=K();const baru=k?k.tahap:'';
 if(baru!==tahap){tahap=baru;if(baru==='selesai'){coba=0;batal()}else if(baru==='gagal')jadwalkan();else batal();
  if((baru==='selesai'||baru==='gagal')&&el('hkos'))document.dispatchEvent(new Event('hidro-proyek-daftar'))}
 gambar()});
document.addEventListener('hidro-akun',()=>{batal();coba=0;gambar()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)batal();else segera()});
addEventListener('online',()=>setTimeout(segera,1500));addEventListener('offline',()=>{batal();gambar()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sinkron]');if(!b||b.disabled||sisa()||!K())return;
 if(navigator.onLine===false){if(window.HidroDialog)HidroDialog.kabar(T('Tidak ada koneksi internet.'));return}
 try{localStorage.setItem(KJ,String(Date.now()+JEDA))}catch(_){}batal();coba=0;C().syncAll();gambar()});
window.HidroSinkron={gambar};
})();
