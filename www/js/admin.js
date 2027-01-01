// ===== Superadmin (penyusun aplikasi) =====
// Status admin = dokumen admin/{uid} yang hanya bisa dibuat dari Firebase Console (firestore.rules).
// Admin bisa: melihat jumlah pengguna/publikasi, daftar akun (nama, email, nomor WA),
// menghapus publikasi atau komentar yang tidak pantas (tombol Hapus di Ruang publikasi),
// dan memblokir akun (blokir/{uid}: akun itu ditolak di semua koleksi; data tidak dihapus).
// memberi masa pakai + Pekerjaan baru (izin/{uid}: 1 hari sampai 3 bulan, Off = terkunci),
// dan menyalakan pita pemeliharaan untuk semua pengguna (status/aplikasi, pemeliharaan.js),
// melihat perkiraan pemakaian penyimpanan cloud (pemakaian-cloud.js),
// serta menulis pengumuman berkedaluwarsa untuk semua pengguna (status/pengumuman, pengumuman.js).
// Isi pekerjaan pribadi dan chat privat tetap tidak bisa dibaca admin.
import {doc,getDoc,getDocs,setDoc,deleteDoc,serverTimestamp,collection,query,limit,getCountFromServer} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C().db(),me=()=>C()&&C().user&&C().user();
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const sheet=h=>window.HidroUI&&HidroUI.sheet&&HidroUI.sheet(h);
const IC='<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2 2 4-4"/>';
const MAKS=500,SEGAR=3e5; // daftar akun yang lebih lama dari 5 menit dibaca ulang saat panel dibuka

let aktif=false,cekUid=null,akun=null,akunAt=0,cari='',BLK=null,IZ=null;
async function cek(paksa){const u=me();if(!u){aktif=false;cekUid=null;akun=null;return}if(cekUid===u.uid&&!paksa)return;cekUid=u.uid;
 try{const d=await getDoc(doc(db(),'admin',u.uid));if(me()&&me().uid===u.uid)aktif=d.exists()}catch(_){aktif=false}
 if(aktif)document.dispatchEvent(new Event('hidro-profil'))}
document.addEventListener('hidro-akun',()=>{cekUid=null;aktif=false;akun=null;BLK=null;IZ=null;setTimeout(cek,300)});

const ms=t=>t&&t.toMillis?t.toMillis():0;
const tgl=t=>{const m=ms(t);return m?new Date(m).toLocaleDateString(L(),{day:'numeric',month:'short',year:'numeric'}):''};
const waLink=n=>'https://wa.me/'+String(n||'').replace(/\D/g,'');

function menu(){return aktif?`<button type="button" class="shi mi" data-adm="buka"><i class="mic">${SVG(IC,20)}</i><span class="mtx"><b>${T('Panel admin')}</b><span>${T('Pengguna, izin pekerjaan baru, blokir akun, dan moderasi publikasi')}</span></span></button>`:''}

// uid dipakai saat memulihkan satu akun dari cadangan (halaman pemulihan di GitHub)
const salinUid=a=>a.id&&window.HidroCadangan?`<button type="button" class="adcu" data-adm="uid" data-u="${esc(a.id)}">${T('Salin uid')}</button>`:'';
function baris(a){if(a.dihapus)return `<div class="trow adr adx"><span class="tav">${esc(String(a.nama||a.email||'?').trim()[0]||'?').toUpperCase()}</span><span class="ttx"><b>${esc(a.nama||T('(tanpa nama)'))} <span class="adbd">${T('Akun dihapus')}</span></b><small>${esc(a.email||'')}</small>
 <small>${T('Dihapus {t}',{t:tgl(a.dihapus)})}${a.dibuat?' · '+T('Daftar {t}',{t:tgl(a.dibuat)}):''}</small>${salinUid(a)}</span></div>`;
 const bk=BLK&&BLK[a.id];
 return `<div class="trow adr${bk?' adbl':''}"><span class="tav">${esc(String(a.nama||a.email||'?').trim()[0]||'?').toUpperCase()}</span><span class="ttx"><b>${esc(a.nama||T('(tanpa nama)'))}${bk?` <span class="adbd">${T('Diblokir')}</span>`:''}</b><small>${esc(a.email||'')}</small>
 ${bk?`<small class="adal">${T('Alasan: {a}',{a:esc(bk.alasan||'')})}${bk.at?' · '+tgl(bk.at):''}</small>`:''}
 <small>${a.wa?`<a href="${waLink(a.wa)}" data-luar="1" class="ablk">${esc(a.wa)}</a>`:T('Nomor WA belum diisi')}${a.dibuat?' · '+T('Daftar {t}',{t:tgl(a.dibuat)}):''}</small>${salinUid(a)}${a.id!==me().uid&&!bk&&IZ?`<small class="adiz${habis(IZ[a.id])>Date.now()?' on':''}">${T('+ Pekerjaan baru')}: ${statusIzin(IZ[a.id])}</small>`:''}</span>
 ${a.id!==me().uid?`<span class="adbt">${bk?'':`<button type="button" class="tbs" data-adm="izin" data-u="${esc(a.id)}">${T('Masa pakai')}</button>`}${window.HidroPesan&&!bk?`<button type="button" class="tbs" data-adm="dm" data-u="${esc(a.id)}" data-n="${esc(a.nama||a.email||'')}">${T('Chat')}</button>`:''}
 <button type="button" class="tbs ${bk?'adub':'adbk'}" data-adm="${bk?'unblok':'blok'}" data-u="${esc(a.id)}">${bk?T('Buka blokir'):T('Blokir')}</button></span>`:''}</div>`}

function render(st){const el=document.getElementById('admv');if(!el)return;
 const q=cari.trim().toLowerCase(),qd=q.replace(/\D/g,'').replace(/^0/,'62'),L2=(akun||[]).filter(a=>!q||[a.nama,a.email].some(v=>String(v||'').toLowerCase().includes(q))||qd.length>=3&&String(a.wa||'').replace(/\D/g,'').includes(qd));
 el.innerHTML=`<div class="adst"><div><b>${Array.isArray(akun)&&typeof st.pengguna==='number'?st.pengguna-akun.filter(a=>a.dihapus||BLK&&BLK[a.id]).length:(st.pengguna??'…')}</b><span>${T('Pengguna aktif')}</span></div><div><b>${st.publik??'…'}</b><span>${T('Publikasi')}</span></div><div><b>${st.tim??'…'}</b><span>${T('Grup kerja')}</span></div><div class="adsx"><b>${Array.isArray(akun)?akun.filter(a=>a.dihapus).length:'…'}</b><span>${T('Akun dihapus')}</span></div><div class="adsx adsb"><b>${BLK?Object.keys(BLK).length:'…'}</b><span>${T('Diblokir')}</span></div></div>
 <input id="adcari" type="search" placeholder="${T('Cari nama, email, atau nomor WA')}" value="${esc(cari)}">
 ${akun===null?`<div class="skl skh"><i></i><i></i><i></i></div>`:akun===false?`<p class="tsm er">${T('Daftar pengguna tidak bisa dimuat. Pastikan aturan Firestore terbaru sudah ditempel.')}</p>`:`<div class="tsec">${L2.map(baris).join('')||`<p class="tsm">${T('Tidak ada yang cocok.')}</p>`}</div>`}
 <p class="tsm">${T('Hapus publikasi atau komentar yang tidak pantas langsung dari Ruang publikasi: sebagai admin, tombol Hapus muncul di semua publikasi.')}</p>`;
 const c=document.getElementById('adcari');if(c&&st.fokus){c.focus();c.setSelectionRange(c.value.length,c.value.length)}}

let ST={};
const pakai=()=>{const e=document.getElementById('adpk');if(e&&window.HidroPakai)e.innerHTML=HidroPakai.kartu(akun)};
async function buka(){if(!aktif)return;ST={};if(akun&&Date.now()-akunAt>SEGAR)akun=null;
 sheet(`<h3 class="mhd">${T('Panel admin')}</h3><div id="adpm">${window.HidroPemeliharaan?HidroPemeliharaan.saklar():''}</div><div id="adpg">${window.HidroPengumuman?HidroPengumuman.baris():''}</div>${window.HidroKode?HidroKode.kartu():''}<div id="adpk"></div>${window.HidroCadangan?HidroCadangan.kartu():''}<div id="admv"></div>`);render(ST);pakai();if(window.HidroCadangan)HidroCadangan.muat();
 const hit=async n=>{try{return (await getCountFromServer(collection(db(),n))).data().count}catch(_){return '–'}};
 Promise.all([hit('users'),hit('publik'),hit('tim')]).then(([a,b,c])=>{ST={pengguna:a,publik:b,tim:c};render(ST)});
 if(akun===null||akun===false){try{const s=await getDocs(query(collection(db(),'users'),limit(MAKS)));akun=[];s.forEach(d=>{const x=d.data();akun.push({id:d.id,nama:x.nama||'',email:x.email||'',wa:x.wa||'',dibuat:x.dibuat||null,dihapus:x.dihapus||null,cloud:x.cloud||null,foto:String(x.foto||'').length})});akunAt=Date.now();
  akun.sort((a,b)=>ms(b.dibuat)-ms(a.dibuat)||String(a.nama).localeCompare(String(b.nama)))}catch(_){akun=false}pakai()}
 if(BLK===null){try{const s=await getDocs(collection(db(),'blokir'));BLK={};s.forEach(d=>{BLK[d.id]=d.data()})}catch(_){BLK={}}}
 if(IZ===null){try{const s=await getDocs(collection(db(),'izin'));IZ={};s.forEach(d=>{IZ[d.id]=d.data()})}catch(_){IZ=null}}
 render(ST)}

// ---------- masa pakai + Pekerjaan baru ----------
const habis=x=>window.HidroIzin?HidroIzin.habis(x):0,statusIzin=x=>window.HidroIzin?HidroIzin.status(x):'';
async function izinSheet(id,nama){if(!aktif||!window.HidroIzin)return;const a=cari1(id),nm=a.nama||nama||T('(tanpa nama)');let x=IZ&&IZ[id]||null,galat='';
 try{const d=await getDoc(doc(db(),'izin',id));x=d.exists()?d.data():null;IZ=IZ||{};if(x)IZ[id]=x;else delete IZ[id]}catch(_){galat=T('Masa pakai belum bisa dibaca. Pastikan aturan Firestore terbaru sudah ditempel.')}
 const on=habis(x)>Date.now(),b=(v,t,pilih)=>`<button type="button" class="tbs${pilih?' pri':''}" data-adm="izinok" data-u="${esc(id)}" data-hari="${v}" aria-pressed="${!!pilih}">${t}</button>`;
 sheet(`<h3 class="mhd">${T('Masa pakai + Pekerjaan baru')}</h3><div class="akx"><p class="aktx"><b>${esc(nm)}</b>${a.email?`<br><small>${esc(a.email)}</small>`:''}</p>
 <p class="aktx izst${on?' on':''}">${statusIzin(x)}</p>
 <div class="izpl">${HidroIzin.PILIHAN.map(([h,t])=>b(h,T(t),on&&x.hari===h)).join('')}${b(0,'Off',!on)}</div>
 <p class="aktx tsm">${T('Waktu dihitung sejak tombol diketuk; memilih lagi mengulang hitungan dari awal. Off langsung mengunci. Pekerjaan yang sudah ada tetap bisa dibuka.')}</p>
 <div id="admsg" class="pfmsg" role="status">${galat}</div><button type="button" class="akno" data-adm="buka">${T('Panel admin')}</button></div>`)}
async function izinSimpan(id,hari){document.querySelectorAll('[data-adm="izinok"]').forEach(b=>b.disabled=true);amsg(T('Menyimpan…'),1);
 try{const r=doc(db(),'izin',id);if(hari)await setDoc(r,{hari,oleh:me().uid,at:serverTimestamp()});else await deleteDoc(r);await izinSheet(id,izNama);amsg(hari?T('Masa pakai tersimpan.'):T('+ Pekerjaan baru dikunci.'),1)}
 catch(e){document.querySelectorAll('[data-adm="izinok"]').forEach(b=>b.disabled=false);amsg(e&&e.code==='permission-denied'?T('Masa pakai ditolak server. Pastikan aturan Firestore terbaru sudah ditempel.'):T('Gagal menyimpan. Periksa koneksi lalu coba lagi.'))}}
let izNama='';

// ---------- blokir akun ----------
const cari1=id=>(akun||[]).find(a=>a.id===id)||{id};
function blokSheet(id){const a=cari1(id);
 sheet(`<h3 class="mhd akmr">${T('Blokir akun?')}</h3><div class="akx"><p class="aktx"><b>${esc(a.nama||T('(tanpa nama)'))}</b><br><small>${esc(a.email||'')}</small></p>
 <p class="aktx tsm">${T('Akun ini tidak bisa lagi membuka pekerjaan cloud, publikasi, grup kerja, dan chat. Saat membuka aplikasi, pemiliknya melihat alasan di bawah. Data akun tidak dihapus dan blokir bisa dibuka kapan saja.')}</p>
 <label class="pfl">${T('Alasan (wajib, terlihat oleh pemilik akun)')}<textarea id="adal" maxlength="300" rows="3"></textarea></label>
 <div id="admsg" class="pfmsg" role="status"></div><div class="akbt"><button type="button" class="akno" data-adm="buka">${T('Batal')}</button><button type="button" class="akhp" data-adm="blokok" data-u="${esc(id)}" disabled>${T('Blokir akun')}</button></div></div>`)}
function unblokSheet(id){const a=cari1(id),bk=(BLK||{})[id]||{};
 sheet(`<h3 class="mhd">${T('Buka blokir?')}</h3><div class="akx"><p class="aktx"><b>${esc(a.nama||T('(tanpa nama)'))}</b><br><small>${esc(a.email||'')}</small></p>
 ${bk.alasan?`<p class="aktx tsm">${T('Alasan: {a}',{a:esc(bk.alasan)})}</p>`:''}<p class="aktx tsm">${T('Akun ini bisa memakai semua fitur lagi setelah membuka ulang aplikasi.')}</p>
 <div id="admsg" class="pfmsg" role="status"></div><div class="akbt"><button type="button" class="akno" data-adm="buka">${T('Batal')}</button><button type="button" class="pfsv" data-adm="unblokok" data-u="${esc(id)}">${T('Buka blokir')}</button></div></div>`)}
const amsg=(x,ok)=>{const el=document.getElementById('admsg');if(el){el.className='pfmsg'+(ok?' ok':'');el.textContent=x}};
async function blokir(id,b){const al=(document.getElementById('adal').value||'').trim().replace(/\s+/g,' '),a=cari1(id);if(al.length<5)return amsg(T('Alasan minimal 5 karakter.'));
 b.disabled=true;amsg(T('Memblokir…'),1);
 try{await setDoc(doc(db(),'blokir',id),{alasan:al,oleh:me().uid,at:serverTimestamp(),nama:String(a.nama||'').slice(0,80),email:String(a.email||'').slice(0,120)});
  BLK=BLK||{};BLK[id]={alasan:al,at:{toMillis:()=>Date.now()}};buka()}
 catch(e){b.disabled=false;amsg(e&&e.code==='permission-denied'?T('Akun ini tidak bisa diblokir (admin, atau aturan Firestore terbaru belum ditempel).'):T('Gagal memblokir. Periksa koneksi lalu coba lagi.'))}}
async function unblokir(id,b){b.disabled=true;amsg(T('Membuka blokir…'),1);
 try{await deleteDoc(doc(db(),'blokir',id));if(BLK)delete BLK[id];buka()}catch(e){b.disabled=false;amsg(T('Gagal membuka blokir. Periksa koneksi lalu coba lagi.'))}}
document.addEventListener('input',e=>{if(e.target.id!=='adal')return;const b=document.querySelector('[data-adm="blokok"]');if(b)b.disabled=e.target.value.trim().length<5});

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-adm]');if(!b)return;
 if(b.dataset.adm==='buka')return buka();
 if(b.dataset.adm==='uid'&&window.HidroCadangan)return HidroCadangan.salin(b.dataset.u,b);
 if(b.dataset.adm==='blok')return blokSheet(b.dataset.u);if(b.dataset.adm==='unblok')return unblokSheet(b.dataset.u);
 if(b.dataset.adm==='blokok')return blokir(b.dataset.u,b);if(b.dataset.adm==='unblokok')return unblokir(b.dataset.u,b);
 if(b.dataset.adm==='izin'){izNama=b.dataset.n||'';return izinSheet(b.dataset.u,izNama)}if(b.dataset.adm==='izinok')return izinSimpan(b.dataset.u,+b.dataset.hari);
 if(b.dataset.adm==='dm'&&window.HidroPesan)HidroPesan.buka(b.dataset.u,b.dataset.n)});
document.addEventListener('input',e=>{if(e.target.id!=='adcari')return;cari=e.target.value;render(Object.assign({},ST,{fokus:1}))});

window.HidroAdmin={aktif:()=>aktif,menu,buka,cek};
