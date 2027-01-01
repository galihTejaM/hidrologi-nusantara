// ===== Panel admin: cadangan data malam (server/cadangan-worker) =====
// Menampilkan status cadangan terakhir dari Worker (/status) dan membuat kunci cadangan 32 byte DI PERANGKAT INI.
// Kunci tidak dikirim ke mana pun: admin menyalinnya sendiri ke rahasia GitHub KUNCI_CADANGAN dan menyimpan salinannya.
(function(){'use strict';
const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MB=b=>(b/1048576).toLocaleString(L(),{maximumFractionDigits:b<1048576?2:1})+' MB';
const waktu=s=>{const d=new Date(s);return isNaN(d)?'–':d.toLocaleString(L(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const GALAT={'terlalu-banyak':'Dokumen melebihi batas bacaan harian, cadangan dihentikan.','terlalu-besar':'Cadangan melebihi 24 MB, tidak bisa disimpan di KV.'};
function isi(s){
 if(!s)return `<p class="tsm">${T('Status cadangan tidak bisa dimuat. Cadangan mungkin belum dipasang.')}</p>`;
 if(s.belum)return `<p class="tsm">${T('Belum ada cadangan. Cadangan pertama berjalan pukul 02.00 WIT sesudah dipasang.')}</p>`;
 const ok=s.ok?`<p class="fbkt">${T('Terakhir: {t} · {u} · {n} dokumen',{t:waktu(s.dibuat),u:MB(s.ukuran||0),n:(s.dokumen||0).toLocaleString(L())})}</p><p class="tsm">${T('{n} salinan malam tersimpan, terkunci AES-256.',{n:s.salinan||0})}</p>`
  :`<p class="fbkt fbkg">${T('Cadangan {t} gagal: {g}',{t:waktu(s.dibuat),g:esc(T(GALAT[s.galat]||s.galat||'–'))})}</p><p class="tsm">${s.terakhirBerhasil?T('Cadangan terakhir yang berhasil: {t}',{t:waktu(s.terakhirBerhasil)}):T('Belum ada cadangan yang berhasil.')}</p>`;
 // jadwal malam mati (misalnya rahasia kedaluwarsa atau jadwal GitHub dimatikan): cadangan yang berhasil sudah lebih dari 2 hari
 const tb=Date.parse(s.ok?s.dibuat:s.terakhirBerhasil),hari=Math.floor((Date.now()-tb)/864e5);
 return ok+(tb&&hari>=2?`<p class="tsm fbkg">${T('Cadangan yang berhasil terakhir {n} hari lalu. Periksa jadwal Cadangan malam di repo cadangan.',{n:hari})}</p>`:'')}
function kartu(){return `<div class="fbkk" id="adcd"><div class="fbkh"><b>${T('Cadangan data')}</b></div><div id="adcds"><p class="tsm">${T('Memuat…')}</p></div>
 <details class="fbkd"><summary>${T('Buat kunci cadangan')}</summary><p class="tsm">${T('Kunci dibuat di perangkat ini dan tidak dikirim ke mana pun. Simpan salinannya di tempat aman, lalu isi sebagai rahasia GitHub KUNCI_CADANGAN. Tanpa kunci ini cadangan tidak bisa dibuka.')}</p>
 <button type="button" class="tbs" data-cdk="buat">${T('Buat kunci baru')}</button><div id="adcdk" hidden><textarea readonly rows="2" id="adcdt" aria-label="${T('Kunci cadangan')}"></textarea><button type="button" class="tbs" data-cdk="salin">${T('Salin')}</button></div></details></div>`}
async function muat(){const el=document.getElementById('adcds'),srv=(window.HIDRO_CADANGAN||{}).server;if(!el)return;
 let s=null;if(srv)try{const r=await fetch(srv.replace(/\/$/,'')+'/status',{cache:'no-store'});if(r.ok)s=await r.json()}catch(_){}
 const e2=document.getElementById('adcds');if(e2)e2.innerHTML=isi(s)}
function kunciBaru(){const b=new Uint8Array(32);crypto.getRandomValues(b);return btoa(String.fromCharCode(...b))}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cdk]');if(!t)return;
 const box=document.getElementById('adcdk'),ta=document.getElementById('adcdt');if(!box||!ta)return;
 if(t.dataset.cdk==='buat'){ta.value=kunciBaru();box.hidden=false;ta.focus();ta.select();return}
 if(t.dataset.cdk==='salin'&&ta.value){const ok=()=>{t.textContent=T('Tersalin')};if(navigator.clipboard)navigator.clipboard.writeText(ta.value).then(ok,()=>{ta.select()});else ta.select()}});
window.HidroCadangan={kartu,muat,isi};
})();
