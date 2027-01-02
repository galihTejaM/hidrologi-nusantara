// ===== Panel admin: cadangan data malam (server/cadangan-worker) =====
// Menampilkan status cadangan terakhir dari Worker (/status) dan membuat kunci cadangan 32 byte DI PERANGKAT INI.
// Kunci tidak dikirim ke mana pun: admin menyalinnya sendiri ke rahasia GitHub KUNCI_CADANGAN dan menyimpan salinannya.
(function(){'use strict';
const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MB=b=>(b/1048576).toLocaleString(L(),{maximumFractionDigits:b<1048576?2:1})+' MB';
const waktu=s=>{const d=new Date(s);return isNaN(d)?'–':d.toLocaleString(L(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const TGL=t=>{const d=new Date(t+'T12:00:00');return isNaN(d)?t:d.toLocaleDateString(L(),{day:'numeric',month:'short',year:'numeric'})};
const GH=()=>{const r=(window.HIDRO_CADANGAN||{}).repo;return r&&/^[\w.-]+\/[\w.-]+$/.test(r)?'https://github.com/'+r+'/actions/workflows/':''};
const GALAT={'terlalu-banyak':'Dokumen melebihi batas bacaan harian, cadangan dihentikan.','terlalu-besar':'Cadangan melebihi 24 MB, tidak bisa disimpan di KV.'};
function isi(s){
 if(!s)return `<p class="tsm">${T('Status cadangan tidak bisa dimuat. Cadangan mungkin belum dipasang.')}</p>`;
 if(s.belum)return `<p class="tsm">${T('Belum ada cadangan. Cadangan pertama berjalan pukul 02.00 WIT sesudah dipasang.')}</p>`;
 const ok=s.ok?`<p class="fbkt">${T('Terakhir: {t} · {u} · {n} dokumen',{t:waktu(s.dibuat),u:MB(s.ukuran||0),n:(s.dokumen||0).toLocaleString(L())})}</p><p class="tsm">${T('{n} salinan malam tersimpan, terkunci AES-256.',{n:s.salinan||0})}</p>`
  :`<p class="fbkt fbkg">${T('Cadangan {t} gagal: {g}',{t:waktu(s.dibuat),g:esc(T(GALAT[s.galat]||s.galat||'–'))})}</p><p class="tsm">${s.terakhirBerhasil?T('Cadangan terakhir yang berhasil: {t}',{t:waktu(s.terakhirBerhasil)}):T('Belum ada cadangan yang berhasil.')}</p>`;
 // jadwal malam mati (misalnya rahasia kedaluwarsa atau jadwal GitHub dimatikan): cadangan yang berhasil sudah lebih dari 2 hari
 const tb=Date.parse(s.ok?s.dibuat:s.terakhirBerhasil),hari=Math.floor((Date.now()-tb)/864e5);
 const d=(s.daftar||[]).filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.t));
 // daftar salinan: tanggal bisa disalin untuk ditempel di halaman pemulihan GitHub (GitHub tidak bisa mengisinya dari tautan)
 const daftar=d.length?`<details class="fbkd" id="adcdl"><summary>${T('Salinan tersimpan ({n})',{n:d.length})}</summary><div class="adcdl" role="list">${d.map(x=>`<div class="adcdr" role="listitem"><span><b>${esc(TGL(x.t))}</b><small>${MB(x.u||0)} · ${T('{n} dokumen',{n:(x.n||0).toLocaleString(L())})}</small></span><button type="button" class="tbs" data-cdk="tgl" data-t="${esc(x.t)}" aria-label="${esc(T('Salin tanggal {t}',{t:x.t}))}">${T('Salin tanggal')}</button></div>`).join('')}</div></details>`:'';
 return ok+(tb&&hari>=2?`<p class="tsm fbkg">${T('Cadangan yang berhasil terakhir {n} hari lalu. Periksa jadwal Cadangan malam di repo cadangan.',{n:hari})}</p>`:'')+daftar}
// pemulihan tetap di GitHub (repo private cadangan): tombol ini hanya tautan, tidak memberi akses apa pun
function pulih(){const g=GH();if(!g)return '';return `<details class="fbkd" id="adcdp"><summary>${T('Pulihkan data')}</summary>
 <p class="tsm">${T('Pemulihan dijalankan di GitHub dan meminta kamu masuk ke akun GitHub. Pilih perintah pulihkan, tempel tanggal salinan, lalu tempel uid akun (tombol Salin uid ada di daftar pengguna) atau tulis SEMUA. Jalankan dulu tanpa centang "jalankan" untuk menghitung, baru dengan centang untuk menimpa data.')}</p>
 <div class="adcdb"><a class="tbs" href="${g}pulihkan.yml" data-luar="1">${T('Buka pemulihan di GitHub')}</a><a class="tbs" href="${g}cadangan-malam.yml" data-luar="1">${T('Lihat jalannya cadangan')}</a></div></details>`}
function kartu(){return `<div class="fbkk" id="adcd"><div class="fbkh"><b>${T('Cadangan data')}</b></div><div id="adcds"><p class="tsm">${T('Memuat…')}</p></div>${pulih()}
 <details class="fbkd" id="adcdkd"><summary>${T('Buat kunci cadangan')}</summary><p class="tsm">${T('Kunci dibuat di perangkat ini dan tidak dikirim ke mana pun. Simpan salinannya di tempat aman, lalu isi sebagai rahasia GitHub KUNCI_CADANGAN. Tanpa kunci ini cadangan tidak bisa dibuka.')}</p>
 <button type="button" class="tbs" data-cdk="buat">${T('Buat kunci baru')}</button><div id="adcdk" hidden><textarea readonly rows="2" id="adcdt" aria-label="${T('Kunci cadangan')}"></textarea><button type="button" class="tbs" data-cdk="salin">${T('Salin')}</button></div></details></div>`}
async function muat(){const el=document.getElementById('adcds'),srv=(window.HIDRO_CADANGAN||{}).server;if(!el)return;
 let s=null;if(srv)try{const r=await fetch(srv.replace(/\/$/,'')+'/status',{cache:'no-store'});if(r.ok)s=await r.json()}catch(_){}
 const e2=document.getElementById('adcds');if(e2)e2.innerHTML=isi(s)}
function kunciBaru(){const b=new Uint8Array(32);crypto.getRandomValues(b);return btoa(String.fromCharCode(...b))}
// salin ke papan klip; bila tidak bisa, teksnya ditampilkan supaya bisa disalin manual
function salin(teks,btn){const ok=()=>{btn.textContent=T('Tersalin')},gagal=()=>{if(window.HidroDialog&&HidroDialog.kabar)HidroDialog.kabar(teks)};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(teks).then(ok,gagal);else gagal()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cdk]');if(!t)return;
 if(t.dataset.cdk==='tgl')return salin(t.dataset.t,t);
 const box=document.getElementById('adcdk'),ta=document.getElementById('adcdt');if(!box||!ta)return;
 if(t.dataset.cdk==='buat'){ta.value=kunciBaru();box.hidden=false;ta.focus();ta.select();return}
 if(t.dataset.cdk==='salin'&&ta.value){const ok=()=>{t.textContent=T('Tersalin')};if(navigator.clipboard)navigator.clipboard.writeText(ta.value).then(ok,()=>{ta.select()});else ta.select()}});
window.HidroCadangan={kartu,muat,isi,salin};
})();
