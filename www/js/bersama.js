// ===== Pekerjaan bersama: 2–4 orang, kode undangan + persetujuan pemilik, giliran edit, diskusi =====
// Data di Firestore (paket Spark, tanpa Cloud Functions):
//   tim/{id}            pemilik, anggota [uid], nama {uid:nama}, minta {uid:{...}}, kunci (giliran edit), kode, pesanAkhir
//   tim/{id}/data/isi   isi pekerjaan (format sama dengan users/{uid}/projects/{id})
//   tim/{id}/berkas/*   potongan berkas unggahan
//   tim/{id}/pesan/*    grup diskusi
//   undangan/{KODE}     kode 8 huruf, berlaku 48 jam, hanya bisa dibaca bila kodenya diketahui
// Keamanan dijaga firestore.rules: hanya anggota yang bisa membaca, hanya pemegang giliran edit yang bisa
// menulis isi (jadi dua orang tidak pernah menimpa pekerjaan secara bersamaan), dan calon anggota hanya bisa
// "mengetuk pintu" dengan kode yang berlaku, lalu pemilik yang memutuskan.
import {doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,collection,query,where,orderBy,limit,onSnapshot,writeBatch,serverTimestamp,deleteField,arrayUnion,Timestamp} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,P=()=>window.HidroProyek,db=()=>C().db(),me=()=>C()&&C().user&&C().user();
const MAKS=4,SEWA=5*60e3,PERPANJANG=2*60e3,KODE_JAM=48,HURUF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={tim:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
 chat:'<path d="M4 5h16v11H9l-5 4z"/>',pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',send:'<path d="M4 12l16-8-6 16-3-7z"/>',out:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
 share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'};
let tims={},aktif=null,mode='',kunciAt=0,lastAct=Date.now(),tRenew=0,unTim=null,unData=null,unChat=null,versiBaru=null,mulai=false;

// ---------- bantu ----------
const namaSaya=()=>{const u=me(),pf=C()&&C().profil&&C().profil();return ((pf&&pf.nama)||(u&&(u.displayName||String(u.email||'').split('@')[0]))||'?').slice(0,80)};
const ms=t=>t&&t.toMillis?t.toMillis():0;
const IDK=()=>'hidro-tim-'+(me()?me().uid:'');
const simpanIds=()=>{try{localStorage.setItem(IDK(),JSON.stringify(Object.keys(tims)))}catch(_){}};
const idsLokal=()=>{try{return JSON.parse(localStorage.getItem(IDK())||'[]')}catch(_){return[]}};
const adalahTim=id=>!!(tims[id]||idsLokal().includes(id));
const pemilikSaya=t=>t&&me()&&t.pemilik===me().uid;
function toast(m){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),4500)}
const sheet=h=>window.HidroUI&&HidroUI.sheet?HidroUI.sheet(h):null,tutup=()=>window.HidroUI&&HidroUI.closeSheet&&HidroUI.closeSheet();
const kodeAcak=()=>{const a=new Uint32Array(8);crypto.getRandomValues(a);return [...a].map(x=>HURUF[x%HURUF.length]).join('')};
const kodeTampil=k=>k?k.slice(0,4)+'-'+k.slice(4):'';
const ava=(n,cls)=>`<span class="tav${cls?' '+cls:''}">${esc(String(n||'?').trim()[0]||'?').toUpperCase()}</span>`;
const pegangLokal=()=>{const t=tims[aktif],u=me();return !!(t&&u&&t.kunci&&t.kunci.uid===u.uid&&Date.now()-kunciAt<SEWA)};
function kunciLain(t){const u=me();if(!t||!t.kunci||!u||t.kunci.uid===u.uid)return null;const at=ms(t.kunci.at);return at&&Date.now()-at<SEWA?t.kunci:null}

// ---------- sinkron daftar pekerjaan bersama (dipanggil dari cloud.js saat sinkron) ----------
async function sync(){const u=me();if(!u)return {turun:0};
 const snap=await getDocs(query(collection(db(),'tim'),where('anggota','array-contains',u.uid)));
 const baru={};snap.forEach(d=>baru[d.id]=d.data());const lama=tims;tims=baru;simpanIds();
 let turun=0,hilang=[];const lokal={};for(const p of await P().list())lokal[p.id]=p;
 for(const p of Object.values(lokal))if(p.tim&&p.owner===u.uid&&!baru[p.id]){await P().del(p.id);if(!(lama[p.id]&&lama[p.id].pemilik===u.uid))hilang.push(p.name)}
 for(const id of Object.keys(baru)){const l=lokal[id];
  if(l&&!l.tim){l.tim=id;await P().put(l)}
  const d=await getDoc(doc(db(),'tim',id,'data','isi'));if(!d.exists())continue;const r=d.data();
  if(!l||String(r.updated||'')>String(l.updated||'')){await C().pull(id,r,`tim/${id}/berkas`,{tim:id,hasil:r.hasil||null,maks:r.maks||0});turun++}}
 if(hilang.length)toast(T('Sesi grup sudah ditutup atau Anda dikeluarkan: {n}',{n:hilang.join(', ')}));
 dengar();bar();return {turun}}

// ---------- unggah isi (dipanggil cloud.js setiap pekerjaan bersama tersimpan) ----------
async function push(p){const u=me();if(!u)return;
 if(!(aktif===p.id&&pegangLokal())){status(T('Tersimpan di perangkat. Belum terkirim ke tim karena Anda tidak sedang memegang giliran edit.'));return}
 await C().pushKe(p,`tim/${p.id}/data/isi`,`tim/${p.id}/berkas`,{hasil:p.hasil||null,maks:p.maks||0,oleh:{uid:u.uid,nama:namaSaya()}})}
const status=t=>{const s=document.getElementById('pjst');if(s)s.textContent=t};

// ---------- jadikan pekerjaan bersama ----------
async function jadikan(id){const u=me();if(!u)throw new Error(T('Masuk ke akun dulu untuk bekerja bersama.'));
 await P().save();const p=await P().get(id);if(!p)return;const nm=namaSaya();
 await setDoc(doc(db(),'tim',id),{pemilik:u.uid,anggota:[u.uid],nama:{[u.uid]:nm},minta:{},judul:String(p.name||'').slice(0,100),dibuat:serverTimestamp(),kunci:{uid:u.uid,nama:nm,at:serverTimestamp()}});
 kunciAt=Date.now();tims[id]=(await getDoc(doc(db(),'tim',id))).data();simpanIds();
 await C().pushKe(p,`tim/${id}/data/isi`,`tim/${id}/berkas`,{hasil:p.hasil||null,maks:p.maks||0,oleh:{uid:u.uid,nama:nm}});
 p.tim=id;await P().put(p);try{await C().hapusSalinanPribadi(id)}catch(_){}
 await kodeBaru(id);if(P().current()&&P().current().id===id){P().current().tim=id;mulaiTim(id)}}
async function kodeBaru(id){const t=tims[id]||(await getDoc(doc(db(),'tim',id))).data();
 if(t.kode&&t.kode.id)try{await deleteDoc(doc(db(),'undangan',t.kode.id))}catch(_){}
 const k=kodeAcak(),sampai=Timestamp.fromMillis(Date.now()+KODE_JAM*3600e3);
 await setDoc(doc(db(),'undangan',k),{tim:id,pemilik:me().uid,pemilikNama:namaSaya(),judul:String(t.judul||'').slice(0,100),sampai});
 await updateDoc(doc(db(),'tim',id),{kode:{id:k,sampai}});tims[id]=Object.assign({},t,{kode:{id:k,sampai}});return k}

// ---------- bergabung dengan kode ----------
async function gabung(kode){const u=me();if(!u)throw new Error(T('Masuk ke akun dulu untuk bekerja bersama.'));
 const k=String(kode||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(k.length!==8)throw new Error(T('Kode undangan terdiri dari 8 huruf/angka.'));
 const d=await getDoc(doc(db(),'undangan',k));if(!d.exists())throw new Error(T('Kode tidak ditemukan. Periksa lagi atau minta kode baru ke pemilik.'));
 const v=d.data();if(ms(v.sampai)<Date.now())throw new Error(T('Kode sudah kedaluwarsa. Minta kode baru ke pemilik.'));
 if(tims[v.tim])throw new Error(T('Anda sudah menjadi anggota pekerjaan ini.'));
 await updateDoc(doc(db(),'tim',v.tim),{['minta.'+u.uid]:{nama:namaSaya(),email:String(u.email||'').slice(0,120),kode:k,at:serverTimestamp()}});
 return v}

// ---------- pemilik: setujui / tolak / keluarkan; anggota: keluar ----------
async function setujui(id,uid){const t=tims[id],m=t&&t.minta&&t.minta[uid];if(!m)return;
 if((t.anggota||[]).length>=MAKS)throw new Error(T('Pekerjaan bersama maksimal {n} orang.',{n:MAKS}));
 await updateDoc(doc(db(),'tim',id),{anggota:arrayUnion(uid),['nama.'+uid]:m.nama||'?',['minta.'+uid]:deleteField()})}
const tolak=(id,uid)=>updateDoc(doc(db(),'tim',id),{['minta.'+uid]:deleteField()});
async function keluarkan(id,uid){const t=tims[id];await updateDoc(doc(db(),'tim',id),{anggota:(t.anggota||[]).filter(x=>x!==uid),['nama.'+uid]:deleteField()})}
// hapus dari beranda: pemilik menghapus untuk semua anggota, anggota hanya keluar
async function hapus(id){const u=me();if(!u)return true;try{let t=tims[id];if(!t){const s=await getDoc(doc(db(),'tim',id));t=s.exists()?s.data():null}if(!t)return true;
 if(t.pemilik===u.uid){for(const sub of ['berkas','pesan','data']){const cs=await getDocs(collection(db(),'tim',id,sub)),r=[];cs.forEach(d=>r.push(d.ref));for(let i=0;i<r.length;i+=400){const b=writeBatch(db());r.slice(i,i+400).forEach(x=>b.delete(x));await b.commit()}}
  if(t.kode&&t.kode.id)try{await deleteDoc(doc(db(),'undangan',t.kode.id))}catch(_){}await deleteDoc(doc(db(),'tim',id))}
 else{const v={anggota:(t.anggota||[]).filter(x=>x!==u.uid),['nama.'+u.uid]:deleteField()};if(t.kunci&&t.kunci.uid===u.uid)v.kunci=null;await updateDoc(doc(db(),'tim',id),v)}
 delete tims[id];simpanIds();return true}catch(e){status(T('Gagal: {e}',{e:e.code||e.message}));return false}}

// ---------- giliran edit ----------
async function ambil(){const id=aktif,u=me();if(!id||!u)return false;const t=tims[id],lain=kunciLain(t);
 if(lain){setMode('baca');return false}
 try{await updateDoc(doc(db(),'tim',id),{kunci:{uid:u.uid,nama:namaSaya(),at:serverTimestamp()}});kunciAt=Date.now();
  // pastikan isi di HP ini sama dengan versi terakhir tim sebelum mulai mengedit
  const d=await getDoc(doc(db(),'tim',id,'data','isi')),cur=P().current();
  if(d.exists()&&cur&&String(d.data().updated||'')>String(cur.updated||'')){const r=d.data();await C().pull(id,r,`tim/${id}/berkas`,{tim:id,hasil:r.hasil||null,maks:r.maks||0});P().open(id);return true}
  setMode('edit');return true}
 catch(e){setMode('baca');return false}}
async function lepas(){const id=aktif;if(!id||!pegangLokal())return;clearTimeout(tRenew);try{await C().flush()}catch(_){}
 try{await updateDoc(doc(db(),'tim',id),{kunci:null})}catch(_){}kunciAt=0;setMode('baca')}
async function perpanjang(){if(mode!=='edit'||!aktif)return;
 if(!pegangLokal()){setMode('baca');toast(T('Giliran edit dilepas karena tidak ada aktivitas 5 menit.'));return}
 if(Date.now()-lastAct<SEWA-PERPANJANG&&Date.now()-kunciAt>=PERPANJANG&&!document.hidden){try{await updateDoc(doc(db(),'tim',aktif),{kunci:{uid:me().uid,nama:namaSaya(),at:serverTimestamp()}});kunciAt=Date.now()}catch(_){}}}
function setMode(m){mode=m;const H=document.documentElement;H.classList.toggle('tim-baca',m==='baca');H.classList.toggle('tim-edit',m==='edit');
 clearInterval(tRenew);if(m==='edit')tRenew=setInterval(perpanjang,30e3);
 if(m==='baca'&&!unData&&aktif)unData=onSnapshot(doc(db(),'tim',aktif,'data','isi'),s=>{const cur=P().current();if(!s.exists()||!cur)return;const r=s.data();versiBaru=String(r.updated||'')>String(cur.updated||'')?r:null;bar()},()=>{});
 if(m==='edit'&&unData){unData();unData=null;versiBaru=null}
 bar()}
const sibuk=()=>{lastAct=Date.now()};
['input','change','pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,sibuk,{capture:true,passive:true}));
// mode lihat: isian tidak bisa diubah sampai pengguna memegang giliran edit
function blok(e){if(mode!=='baca'||!aktif)return;const el=e.target;if(!el||!el.closest||!el.closest('main section'))return;
 if(el.closest('input,select,textarea,label:has(input[type=file]),.btn.sg,[data-kunci-edit]')&&!el.closest('#nv,#timbar')){e.preventDefault();e.stopPropagation();
  const k=kunciLain(tims[aktif]);toast(k?T('Sedang diedit oleh {n}. Isian bisa diubah setelah gilirannya selesai.',{n:k.nama}):T('Ketuk "Mulai edit" di atas untuk mengubah isian.'))}}
['pointerdown','mousedown','click','keydown','beforeinput'].forEach(ev=>document.addEventListener(ev,blok,true));

// ---------- pendengar realtime (hanya saat aplikasi terlihat) ----------
function dengar(){const u=me();if(unTim||!u||document.hidden)return;
 unTim=onSnapshot(query(collection(db(),'tim'),where('anggota','array-contains',u.uid)),s=>{const lama=tims;const baru={};s.forEach(d=>baru[d.id]=d.data());tims=baru;simpanIds();
  const tambah=Object.keys(baru).some(id=>!lama[id]),kurang=Object.keys(lama).some(id=>!baru[id]);
  if(aktif&&!baru[aktif]&&lama[aktif]){toast(T('Sesi grup pekerjaan ini sudah ditutup atau Anda dikeluarkan.'));setTimeout(()=>C().syncAll().then(()=>P().open(null)),1500);return}
  if(aktif&&mode==='edit'&&kunciLain(baru[aktif])){kunciAt=0;setMode('baca')}
  if(tambah||kurang)C().syncAll();else{bar();document.dispatchEvent(new Event('hidro-proyek-daftar'))}},()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(unTim){unTim();unTim=null}}else if(me()){dengar();if(aktif&&mode==='edit'&&!pegangLokal())setMode('baca')}});

// ---------- membuka pekerjaan bersama ----------
async function mulaiTim(id){if(mulai&&aktif===id)return;mulai=true;aktif=id;if(!tims[id]){try{const s=await getDoc(doc(db(),'tim',id));if(s.exists())tims[id]=s.data()}catch(_){}}
 dengar();if(kunciLain(tims[id]))setMode('baca');else await ambil()}
function cekBuka(){const cur=P()&&P().current(),u=me();if(!cur||!u||!cur.tim){if(aktif&&!(cur&&cur.tim)){aktif=null;setMode('')}return}if(document.documentElement.classList.contains('restoring')){setTimeout(cekBuka,600);return}mulaiTim(cur.id)}
document.addEventListener('hidro-bar',()=>setTimeout(cekBuka,50));
document.addEventListener('hidro-akun',()=>setTimeout(cekBuka,50));
// kembali ke beranda: lepas giliran agar anggota lain bisa mengedit
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ui="home"]')&&mode==='edit')lepas()},true);

// ---------- bilah status pekerjaan bersama (di bawah bilah atas) ----------
function belumDibaca(id){const t=tims[id],u=me();if(!t||!t.pesanAkhir||!u||t.pesanAkhir.uid===u.uid)return false;return ms(t.pesanAkhir.at)>+(localStorage.getItem('hidro-baca-'+id)||0)}
function bar(){let b=document.getElementById('timbar');const t=aktif&&tims[aktif];
 if(!t||document.documentElement.classList.contains('home')){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='timbar';const pj=document.getElementById('pjbar');if(pj&&pj.parentNode)pj.parentNode.insertBefore(b,pj.nextSibling);else return}
 const k=kunciLain(t),n=(t.anggota||[]).length,mintaN=pemilikSaya(t)?Object.keys(t.minta||{}).length:0;
 const st=mode==='edit'?`<span class="tst on">${SVG(IC.pen,16)}${T('Anda sedang mengedit')}</span>`:k?`<span class="tst">${SVG(IC.eye,16)}${T('Sedang diedit oleh {n}',{n:esc(String(k.nama).split(' ')[0])})}</span>`:`<span class="tst">${SVG(IC.eye,16)}${T('Mode lihat')}</span>`;
 b.innerHTML=`<button type="button" class="tbm" data-tb="anggota" aria-label="${T('Anggota')}"><span class="tavs">${(t.anggota||[]).slice(0,4).map(x=>ava((t.nama||{})[x],t.kunci&&t.kunci.uid===x&&(x===me().uid?mode==='edit':!!k)?'ked':'')).join('')}</span>${mintaN?`<i class="tbd">${mintaN}</i>`:''}</button>
  <div class="tbx">${st}${versiBaru&&mode!=='edit'?`<button type="button" class="tlk" data-tb="muat">${T('Ada versi baru dari {n}. Muat',{n:esc(String((versiBaru.oleh&&versiBaru.oleh.nama)||'').split(' ')[0])})}</button>`:`<small>${T('Pekerjaan bersama · {n} orang',{n})}</small>`}</div>
  ${mode==='edit'?`<button type="button" class="tbb" data-tb="lepas">${T('Selesai edit')}</button>`:`<button type="button" class="tbb pri" data-tb="ambil" ${k?'disabled':''}>${T('Mulai edit')}</button>`}
  <button type="button" class="tbi2" data-tb="chat" aria-label="${T('Diskusi')}">${SVG(IC.chat,20)}${belumDibaca(aktif)?'<i class="tdot"></i>':''}</button>`}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-tb]');if(!b)return;const a=b.dataset.tb;
 if(a==='anggota')return anggotaSheet(aktif);if(a==='chat')return chat(aktif);
 if(a==='ambil'){b.disabled=true;const ok=await ambil();if(!ok)toast(T('Belum bisa mengedit. Coba lagi sebentar.'));return}
 if(a==='lepas'){await lepas();toast(T('Giliran edit dilepas. Anggota lain sekarang bisa mengedit.'));return}
 if(a==='muat'&&versiBaru){const r=versiBaru;versiBaru=null;await C().pull(aktif,r,`tim/${aktif}/berkas`,{tim:aktif,hasil:r.hasil||null,maks:r.maks||0});P().open(aktif)}});

// ---------- lembar anggota & undangan ----------
const fmtJ=t=>new Date(ms(t)).toLocaleString(L(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function anggotaSheet(id){const t=tims[id];if(!t)return;const u=me(),own=pemilikSaya(t),k=t.kode,kodeOk=k&&ms(k.sampai)>Date.now();
 const minta=Object.entries(t.minta||{});
 sheet(`<h3 class="mhd">${T('Pekerjaan bersama')}</h3>
 <div class="tsec"><p class="tsh">${T('Anggota ({n} dari {m})',{n:(t.anggota||[]).length,m:MAKS})}</p>
  ${(t.anggota||[]).map(x=>`<div class="trow">${ava((t.nama||{})[x])}<span class="ttx"><b>${esc((t.nama||{})[x]||'?')}${x===u.uid?' ('+T('Anda')+')':''}</b><small>${x===t.pemilik?T('Pemilik'):T('Anggota')}${t.kunci&&t.kunci.uid===x&&Date.now()-ms(t.kunci.at)<SEWA?' · '+T('sedang mengedit'):''}</small></span>${own&&x!==u.uid?`<button type="button" class="tbs" data-ta="kick" data-u="${esc(x)}">${T('Keluarkan')}</button>`:''}</div>`).join('')}</div>
 ${own&&minta.length?`<div class="tsec tmin"><p class="tsh">${T('Minta bergabung')}</p>${minta.map(([x,m])=>`<div class="trow">${ava(m.nama)}<span class="ttx"><b>${esc(m.nama)}</b><small>${esc(m.email||'')}</small></span><button type="button" class="tbs" data-ta="tolak" data-u="${esc(x)}">${T('Tolak')}</button><button type="button" class="tbs pri" data-ta="terima" data-u="${esc(x)}">${T('Terima')}</button></div>`).join('')}</div>`:''}
 ${own?`<div class="tsec"><p class="tsh">${T('Kode undangan')}</p>${kodeOk?`<div class="tkode">${kodeTampil(k.id)}</div><p class="tsm">${T('Berlaku sampai {t}. Orang yang memakai kode ini tetap harus Anda setujui.',{t:fmtJ(k.sampai)})}</p>`:`<p class="tsm">${T('Belum ada kode yang berlaku.')}</p>`}
  <div class="tbtns">${kodeOk?`<button type="button" class="tbs pri" data-ta="bagi">${SVG(IC.share,18)}${T('Bagikan kode')}</button>`:''}<button type="button" class="tbs" data-ta="kode">${kodeOk?T('Ganti kode'):T('Buat kode')}</button></div></div><div class="tsec"><button type="button" class="tbs dng wide" data-ta="tutupsesi">${SVG(IC.out,18)}${T('Tutup sesi grup')}</button><p class="tsm">${T('Pilih ini bila sudah tidak ada yang didiskusikan.')}</p></div>`
  :`<div class="tsec"><button type="button" class="tbs dng" data-ta="keluar">${SVG(IC.out,18)}${T('Keluar dari grup')}</button></div>`}
 <p class="tsm">${T('Hanya satu orang yang bisa mengedit pada satu waktu. Anggota lain melihat hasil terbaru dan bisa berdiskusi.')}</p>`);
 const s=document.getElementById('sheet');if(s)s.dataset.tim=id}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#sheet [data-ta]');if(!b)return;const id=document.getElementById('sheet').dataset.tim,a=b.dataset.ta,x=b.dataset.u;b.disabled=true;
 try{if(a==='terima'){await setujui(id,x);toast(T('Anggota ditambahkan.'))}
  else if(a==='tolak')await tolak(id,x);
  else if(a==='kick'){if(!await HidroDialog.tanya(T('Keluarkan {n} dari pekerjaan ini?',{n:(tims[id].nama||{})[x]||''}),{ok:T('Keluarkan'),bahaya:true}))return void(b.disabled=false);await keluarkan(id,x)}
  else if(a==='kode')await kodeBaru(id);
  else if(a==='bagi')return bagikan(id);
  else if(a==='keluar'){tutup();return P().hapusDlg(id)}
  else if(a==='tutupsesi')return tutupSheet(id);
  else if(a==='tutup-simpan'||a==='tutup-hapus'){b.textContent=T('Menutup…');await tutupSesi(id,a==='tutup-simpan');tutup();toast(a==='tutup-simpan'?T('Sesi grup ditutup. Riwayat diskusi disimpan di pekerjaan ini.'):T('Sesi grup ditutup. Diskusi dihapus.'));return}
  else if(a==='arsip-hapus'){if(!await HidroDialog.tanya(T('Hapus arsip diskusi ini?'),{ok:T('Hapus'),bahaya:true}))return void(b.disabled=false);const p=await P().get(id);delete p.diskusi;p.updated=new Date().toISOString();await P().put(p);C().antre(id);tutup();return}
  else if(a==='jadikan'){b.textContent=T('Menyiapkan…');await jadikan(id);toast(T('Pekerjaan ini sekarang pekerjaan bersama.'))}
  setTimeout(()=>anggotaSheet(id),150)}
 catch(err){b.disabled=false;toast(T('Gagal: {e}',{e:err.code==='permission-denied'?T('tidak diizinkan'):(err.message||err.code)}))}});
async function bagikan(id){const t=tims[id],k=t&&t.kode;if(!k)return;
 const teks=T('Gabung ke pekerjaan "{j}" di aplikasi Hidrologi Nusantara. Buka beranda, ketuk "Gabung pekerjaan", lalu masukkan kode: {k} (berlaku 48 jam).',{j:t.judul,k:kodeTampil(k.id)});
 const S=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Share;
 try{if(S){if(window.HidroNoLock)HidroNoLock();await S.share({title:T('Kode undangan'),text:teks})}else if(navigator.share)await navigator.share({text:teks});else{await navigator.clipboard.writeText(teks);toast(T('Kode disalin. Tempel di WhatsApp atau email.'))}}catch(_){}}
// lembar untuk pekerjaan pribadi: jadikan pekerjaan bersama
function ajakSheet(id){const u=me();
 sheet(`<h3 class="mhd">${T('Kerjakan bersama')}</h3><div class="tsec"><div class="tstep"><i>1</i><span>${T('Anda mendapat kode undangan 8 huruf, berlaku 48 jam.')}</span></div><div class="tstep"><i>2</i><span>${T('Rekan memasukkan kode di beranda (tombol Gabung pekerjaan).')}</span></div><div class="tstep"><i>3</i><span>${T('Anda menyetujui satu per satu. Maksimal {n} orang.',{n:MAKS})}</span></div></div>
 ${u?`<button type="button" class="tbs pri wide" data-ta="jadikan">${SVG(IC.tim,18)}${T('Jadikan pekerjaan bersama')}</button>`:`<p class="tsm">${T('Masuk ke akun dulu untuk bekerja bersama.')}</p>`}`);
 const s=document.getElementById('sheet');if(s)s.dataset.tim=id}
function gabungSheet(){sheet(`<h3 class="mhd">${T('Gabung pekerjaan')}</h3><div class="tsec"><label class="tlab">${T('Kode undangan dari pemilik pekerjaan')}<input id="tkd" class="tin" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH"></label>
 <div id="tgm" class="tsm" role="status"></div><button type="button" class="tbs pri wide" data-tg="kirim">${T('Kirim permintaan')}</button></div>`);setTimeout(()=>{const i=document.getElementById('tkd');if(i)i.focus()},250)}
document.addEventListener('input',e=>{if(e.target.id!=='tkd')return;const v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);e.target.value=v.length>4?v.slice(0,4)+'-'+v.slice(4):v});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-tg]');if(!b)return;const m=document.getElementById('tgm');b.disabled=true;m.className='tsm';m.textContent=T('Memeriksa…');
 try{const v=await gabung(document.getElementById('tkd').value);m.className='tsm ok';m.textContent=T('Permintaan terkirim ke {n} untuk pekerjaan "{j}". Pekerjaan muncul di beranda setelah disetujui.',{n:v.pemilikNama,j:v.judul})}
 catch(err){b.disabled=false;m.className='tsm er';m.textContent=err.code==='permission-denied'?T('Kode tidak berlaku atau pekerjaan sudah penuh.'):(err.message||err.code)}});

// ---------- grup diskusi ----------
function chat(id){const t=tims[id];if(!t)return;if(unChat){unChat();unChat=null}
 sheet(`<h3 class="mhd">${T('Diskusi')} · ${esc(t.judul||'')}</h3><div id="tcl" class="tcl"><p class="tsm">${T('Memuat…')}</p></div>
 <form id="tcf" class="tcf"><textarea id="tct" rows="1" maxlength="1000" placeholder="${T('Tulis pesan…')}"></textarea><button class="tsend" aria-label="${T('Kirim')}">${SVG(IC.send,20)}</button></form>`);
 const s=document.getElementById('sheet');s.dataset.tim=id;
 unChat=onSnapshot(query(collection(db(),'tim',id,'pesan'),orderBy('at','desc'),limit(60)),q=>{const el=document.getElementById('tcl');if(!el||!s.classList.contains('on')){if(unChat){unChat();unChat=null}return}
  const u=me(),rows=[];q.forEach(d=>rows.push(Object.assign({id:d.id},d.data())));rows.reverse();
  el.innerHTML=rows.length?rows.map(r=>`<div class="tm${r.uid===u.uid?' me':''}">${r.uid===u.uid?'':`<b>${esc(r.nama)}</b>`}<p>${esc(r.teks).replace(/\n/g,'<br>')}</p><small>${r.at?fmtJ(r.at):T('mengirim…')}</small></div>`).join(''):`<p class="tsm">${T('Belum ada pesan. Mulai diskusi tentang pekerjaan ini.')}</p>`;
  el.scrollTop=el.scrollHeight;localStorage.setItem('hidro-baca-'+id,String(Date.now()));bar()},()=>{const el=document.getElementById('tcl');if(el)el.innerHTML='<p class="tsm">'+T('Diskusi tidak bisa dimuat.')+'</p>'})}
document.addEventListener('submit',async e=>{if(e.target.id!=='tcf')return;e.preventDefault();const id=document.getElementById('sheet').dataset.tim,ta=document.getElementById('tct'),teks=ta.value.trim().slice(0,1000);if(!teks)return;const u=me(),nm=namaSaya();ta.value='';
 try{await setDoc(doc(collection(db(),'tim',id,'pesan')),{uid:u.uid,nama:nm,teks,at:serverTimestamp()});await updateDoc(doc(db(),'tim',id),{pesanAkhir:{uid:u.uid,nama:nm,at:serverTimestamp()}})}
 catch(err){ta.value=teks;toast(T('Pesan gagal terkirim: {e}',{e:err.code||err.message}))}});
document.addEventListener('keydown',e=>{if(e.target.id==='tct'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();document.getElementById('tcf').requestSubmit()}});

// ---------- tutup sesi grup (manual, oleh pemilik) ----------
// Anggota lain otomatis keluar, kode undangan tidak berlaku, dan pekerjaan kembali menjadi pekerjaan pribadi pemilik.
// Riwayat diskusi bisa disimpan sebagai arsip (dibaca saja) di pekerjaan itu, atau dihapus.
function tutupSheet(id){const t=tims[id];if(!t||!pemilikSaya(t))return;const n=(t.anggota||[]).length-1;
 sheet(`<h3 class="mhd">${T('Tutup sesi grup?')}</h3><div class="tsec"><div class="tstep"><i>1</i><span>${n?T('{n} anggota lain otomatis keluar dari pekerjaan ini.',{n}):T('Belum ada anggota lain.')}</span></div><div class="tstep"><i>2</i><span>${T('Kode undangan tidak berlaku lagi.')}</span></div><div class="tstep"><i>3</i><span>${T('Pekerjaan kembali menjadi pekerjaan pribadi Anda. Isian dan hasil tidak berubah.')}</span></div></div>
 <p class="tsm">${T('Bisa dibuka lagi kapan saja lewat Kerjakan bersama, dengan kode baru.')}</p>
 <div class="tbtns tcol"><button type="button" class="tbs pri wide" data-ta="tutup-simpan">${T('Tutup, simpan riwayat diskusi')}</button><button type="button" class="tbs dng wide" data-ta="tutup-hapus">${T('Tutup, hapus diskusi')}</button><button type="button" class="tbs wide" data-ui="close">${T('Batal')}</button></div>`);
 const s=document.getElementById('sheet');if(s)s.dataset.tim=id}
async function tutupSesi(id,simpan){const u=me(),t=tims[id];if(!u||!t||t.pemilik!==u.uid)throw new Error(T('Hanya pemilik yang bisa menutup sesi grup.'));
 try{await C().flush()}catch(_){}if(P().current()&&P().current().id===id){try{await P().save()}catch(_){}}
 let arsip=null;if(simpan){const q=await getDocs(query(collection(db(),'tim',id,'pesan'),orderBy('at','asc'),limit(500)));arsip=[];q.forEach(d=>{const x=d.data();arsip.push({nama:x.nama||'',teks:x.teks||'',at:ms(x.at)})})}
 const p=await P().get(id);if(!p)throw new Error(T('Pekerjaan tidak ditemukan di perangkat ini.'));
 delete p.tim;if(arsip)p.diskusi=(p.diskusi||[]).concat(arsip).slice(-500);p.owner=u.uid;p.updated=new Date().toISOString();await P().put(p);
 // salinan pribadi di cloud dulu, baru data tim dihapus (tidak ada saat pekerjaan hilang dari cloud)
 await C().pushKe(p,`users/${u.uid}/projects/${id}`,`users/${u.uid}/projects/${id}/chunks`,p.diskusi?{diskusi:p.diskusi}:null);
 const buka=aktif===id;if(buka){clearInterval(tRenew);kunciAt=0;if(unData){unData();unData=null}aktif=null;mulai=false}
 const ok=await hapus(id);if(!ok)throw new Error(T('Data grup di cloud belum terhapus. Periksa internet lalu coba lagi.'));
 if(buka){setMode('');const cur=P().current();if(cur){delete cur.tim;if(arsip)cur.diskusi=p.diskusi}bar();if(window.HidroProyek)P().bar()}
 document.dispatchEvent(new Event('hidro-proyek-daftar'))}
function arsipSheet(cur){const a=cur.diskusi||[];
 sheet(`<h3 class="mhd">${T('Arsip diskusi')}</h3><p class="tsm">${T('Riwayat dari sesi grup yang sudah ditutup. Hanya bisa dibaca.')}</p><div class="tcl">${a.map(r=>`<div class="tm"><b>${esc(r.nama)}</b><p>${esc(r.teks).replace(/\n/g,'<br>')}</p><small>${r.at?new Date(r.at).toLocaleString(L(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):''}</small></div>`).join('')}</div>
 <div class="tbtns"><button type="button" class="tbs dng" data-ta="arsip-hapus">${T('Hapus arsip')}</button></div>`);
 const s=document.getElementById('sheet');if(s)s.dataset.tim=cur.id}

// ---------- untuk ui.js ----------
function kartu(p){const t=tims[p.id];if(!p.tim||!t)return '';const own=pemilikSaya(t),mn=own?Object.keys(t.minta||{}).length:0,k=kunciLain(t);
 return `<span class="htim">${SVG(IC.tim,14)} ${T('Bersama · {n} orang',{n:(t.anggota||[]).length})}${k?' · '+T('{n} mengedit',{n:esc(k.nama)}):''}${mn?` · <b>${T('{n} minta bergabung',{n:mn})}</b>`:''}${belumDibaca(p.id)?` · <b>${T('pesan baru')}</b>`:''}</span>`}
function menu(cur){if(!cur||!me())return '';const t=cur.tim&&tims[cur.id];const arsip=!t&&cur.diskusi&&cur.diskusi.length;const it=(a,ic,b,s)=>`<button type="button" class="shi mi" data-tbm="${a}"><i class="mic">${SVG(IC[ic],20)}</i><span class="mtx"><b>${b}</b><span>${s}</span></span></button>`;
 return t?it('anggota','tim',T('Anggota & undangan'),T('{n} dari {m} orang',{n:(t.anggota||[]).length,m:MAKS}))+it('chat','chat',T('Diskusi'),T('Grup diskusi anggota pekerjaan ini'))+(pemilikSaya(t)?it('tutupsesi','out',T('Tutup sesi grup'),T('Bila sudah tidak ada yang didiskusikan')):'')
  :((!cur.owner||cur.owner===me().uid)?it('ajak','tim',T('Kerjakan bersama'),T('Ajak 1–3 rekan dengan kode undangan')):'')+(arsip?it('arsip','chat',T('Arsip diskusi'),T('{n} pesan dari sesi grup yang sudah ditutup',{n:cur.diskusi.length})):'')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tbm]');if(!b)return;const cur=P().current();if(!cur)return;const a=b.dataset.tbm;setTimeout(()=>a==='anggota'?anggotaSheet(cur.id):a==='chat'?chat(cur.id):a==='tutupsesi'?tutupSheet(cur.id):a==='arsip'?arsipSheet(cur):ajakSheet(cur.id),220)});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ui="gabung"]'))gabungSheet()});

window.HidroBersama={sync,push,hapus,tutupSesi,adalahTim,kartu,menu,gabungSheet,anggotaSheet,ajakSheet,chat,bacaSaja:()=>mode==='baca'&&!!aktif,tim:id=>tims[id],
 _uji:{ambil,lepas,setujui,gabung,jadikan,kodeBaru,state:()=>({aktif,mode,kunciAt,tims})}};
if(me())cekBuka();
