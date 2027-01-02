// ===== Login dan sinkron proyek ke cloud (Firebase Auth + Firestore) =====
// Proyek tetap disimpan di perangkat (project.js). Modul ini menambahkan:
// - masuk/daftar/lupa sandi dengan email dan kata sandi;
// - unggah proyek ke Firestore setiap kali tersimpan, dan unduh proyek dari cloud saat masuk,
//   sehingga proyek bisa dibuka di perangkat lain dengan akun yang sama.
// Struktur data: users/{uid}/projects/{id} (metadata + isian) dan
//                users/{uid}/projects/{id}/chunks/{inputId}_{n} (berkas unggahan, base64 dipotong).
import {initializeApp} from '../lib/firebase/firebase-app.js';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from '../lib/firebase/firebase-app-check.js';
import {getAuth,connectAuthEmulator,onAuthStateChanged,setPersistence,browserLocalPersistence,browserSessionPersistence,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,signOut,sendEmailVerification,updateProfile,reload,deleteUser,reauthenticateWithCredential,EmailAuthProvider,GoogleAuthProvider,signInWithCredential,signInWithPopup,reauthenticateWithPopup} from '../lib/firebase/firebase-auth.js';
import {getFirestore,connectFirestoreEmulator,onSnapshot,doc,setDoc,getDoc,getDocs,getDocsFromServer,deleteDoc,collection,writeBatch,serverTimestamp,query,where} from '../lib/firebase/firebase-firestore.js';
import {hapusPotongan,sapuLama} from './sisa-cloud.js';
import {DEM,pindahDem,ukuranDari} from './dem-cloud.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const CFG=window.HIDRO_FIREBASE;
const P=window.HidroProyek;
const CHUNK=700000,LOKAL_MAKS=25*1024*1024; // berkas > 25 MB hanya di perangkat // karakter base64 per dokumen (batas dokumen Firestore 1 MiB)
let auth=null,db=null,user=null,busy=false;
const pend=new Set();let tPush=0,menghapus=false;
// dikirim: sedang diunggah; sinkronOk: seluruh pekerjaan sudah dibandingkan dengan server sejak akun ini masuk
let dikirim=[],sinkronOk=false;

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{const s=document.getElementById('pjst');if(s)s.textContent=t};
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
const unb64=(s,type)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type})};
const pref=()=>`users/${user.uid}/projects`;
// perkiraan pemakaian cloud akun ini (pemakaian-cloud.js)
const pakai=(f,...a)=>{if(window.HidroPakai)HidroPakai[f](...a)};

// ---------- isian antarperangkat (HP ↔ laptop) ----------
// p.dasar = isian seperti yang terakhir sama dengan cloud. Isian yang berbeda dari dasar = ubahan di perangkat ini
// yang belum terkirim. Saat cloud berubah dari perangkat lain, yang digabung per isian: isian dari cloud dipakai,
// kecuali isian yang memang diubah di perangkat ini. Dengan begitu perangkat yang lama tidak dibuka tidak lagi
// menimpa seluruh isian perangkat lain.
let SAYA={b:0,v:''};fetch('version.json',{cache:'no-store'}).then(r=>r.json()).then(j=>{SAYA={b:+j.build||0,v:String(j.version||'')}}).catch(()=>{});
const parseF=x=>{if(x&&typeof x==='object')return x;try{return JSON.parse(x||'{}')||{}}catch(_){return{}}};
const sm=(a,b)=>a===b||String(a)===String(b);
function samaF(a,b){a=a||{};b=b||{};const ka=Object.keys(a);if(ka.length!==Object.keys(b).length)return false;return ka.every(k=>k in b&&sm(a[k],b[k]))}
function ubahan(fields,dasar){const o={};if(!dasar)return o;fields=fields||{};for(const k of Object.keys(fields))if(!(k in dasar)||!sm(fields[k],dasar[k]))o[k]=fields[k];return o}
// Berkas yang tidak ada di perangkat ini. Berkas besar hanya tersimpan di perangkat pengimpornya; di perangkat lain catatannya
// berisi r.kurang (keterangan berkas yang tidak ada) dan r.asal (tanda berkas itu di cloud). Catatan dari versi lama dikenali
// dari jumlah berkas yang kurang dari daftar nama p.files. Berkas yang tidak ada TIDAK berarti dihapus pengguna: tandanya di
// cloud dipertahankan, supaya perangkat yang menyimpan berkasnya tidak ikut kehilangan.
const tandaBerkas=r=>r.files.map(f=>f.name+':'+(f.blob.size||0)+':'+(f.last||0)).join('|');
const takAda=(p,k,r)=>!r||!r.files.length||!!(r.kurang&&r.kurang.length)||r.files.length<((p.files||{})[k]||[]).length;
// awan = fileSig di cloud, dipakai untuk berkas yang tidak ada di sini dan tidak punya catatan asal
async function sigLokal(p,awan){const sig={};for(const k of (p.order||[])){const r=await P.fileGet(p.id+'|'+k);
 if(!takAda(p,k,r))sig[k]=tandaBerkas(r);else{const s=r&&r.asal||(awan||{})[k];if(s)sig[k]=s}}return sig}
// Tanda berkas di cloud dikosongkan versi lama yang tidak punya berkasnya, padahal berkasnya ada di sini: bukan berkas baru.
const tandaPulih=(sr,sl)=>{const o=Object.assign({},sl);Object.keys(sr).forEach(k=>{if(sr[k])o[k]=sr[k]});return o};
async function dasarBaru(id,d){const q=await P.get(id);if(q){q.dasar=d;await P.put(q)}const c=P.current();if(c&&c.id===id)c.dasar=d}
// Pekerjaan terakhir disimpan dengan versi aplikasi yang lebih baru: sebagian isian mungkin tidak dikenali versi ini.
let verDiberi=0;
function cekVer(v){if(!v||!SAYA.b||!(+v.b>SAYA.b)||+v.b<=verDiberi)return;verDiberi=+v.b;
 const m=T('Pekerjaan ini terakhir disimpan dengan versi {v} yang lebih baru. Perbarui aplikasi agar semua isian terbaca.',{v:v.v||('build '+v.b)});
 setTimeout(()=>{if(P.kabar)P.kabar(m);say(m)},5500)}

// ---------- unggah ----------
// Pekerjaan bersama (p.tim) disimpan di tim/{id}/data/isi dan tim/{id}/berkas; diatur bersama.js.
async function push(id){const p=await P.get(id);if(!p||!user||(p.owner&&p.owner!==user.uid))return;
 if(p.tim){if(window.HidroBersama)await HidroBersama.push(p);return}
 try{await pushKe(p,pref()+'/'+id,pref()+'/'+id+'/chunks',p.diskusi?{diskusi:p.diskusi}:null);tahan.delete(id)}
 catch(e){if(!(e&&e.code==='permission-denied'&&e.baru))throw e;tahan.add(id);return false}}
// Pekerjaan baru yang ditolak server karena izin + Pekerjaan baru tidak aktif: tetap di perangkat ini dan tidak menghambat
// sinkron pekerjaan lain; dikirim ulang begitu admin memberi masa pakai.
const tahan=new Set(),TAHAN=()=>T('{n} pekerjaan baru hanya tersimpan di HP ini. Minta izin admin agar masuk ke cloud.',{n:tahan.size});
document.addEventListener('hidro-izin',()=>{if(tahan.size&&window.HidroIzin&&!HidroIzin.terkunci())[...tahan].forEach(queuePush)});
// opsi.maju(selesai, total): dipanggil setelah setiap kiriman (untuk persen kemajuan; boleh async)
async function pushKe(p,docPath,chPath,extra,opsi){const old=await getDoc(doc(db,docPath));
 try{return await tulisKe(p,docPath,chPath,extra,old,opsi)}catch(e){if(e&&!old.exists())e.baru=true;throw e}}
async function tulisKe(p,docPath,chPath,extra,old,opsi){const id=p.id,maju=opsi&&opsi.maju;
 const ref=doc(db,docPath),oldF=old.exists()?(old.data().fileSig||{}):{},oldLok=old.exists()?(old.data().lokal||{}):{},lok={};
 const sig={},batch=[],ganti=[];let besar=0,dem=0;
 for(const k of (p.order||[])){if(DEM.has(k)&&oldLok[k])lok[k]=1;const r=await P.fileGet(id+'|'+k),tak=takAda(p,k,r);
  // tidak ada di sini tetapi tercatat di cloud: catatan cloud dibiarkan apa adanya
  if(tak&&oldF[k]){sig[k]=oldF[k];continue}
  if(!r||tak&&!r.asal)continue;
  const s=tak?r.asal:tandaBerkas(r);sig[k]=s;if(oldF[k]===s)continue;
  // DEM hanya di perangkat. Potongan DEM lama yang masih di cloud dihapus dulu, baru penanda lokal dipasang (cekDem)
  if(DEM.has(k)){if(!oldF[k])lok[k]=1;demBeres.delete(id)}
  const meta=(tak&&r.kurang||[]).map(f=>Object.assign({},f,{n:0,lokal:1})),parts=[];for(const f of r.files){
   // berkas besar tidak diunggah: kuota gratis Firestore hanya 1 GiB untuk semua pengguna
   if(DEM.has(k)||(f.blob.size||0)>LOKAL_MAKS){meta.push({name:f.name,type:f.type,last:f.last||0,n:0,lokal:1,size:f.blob.size});if(DEM.has(k))dem++;else besar++;continue}
   const d=await b64(f.blob),n=Math.max(1,Math.ceil(d.length/CHUNK));meta.push({name:f.name,type:f.type,last:f.last||0,n});for(let i=0;i<n;i++)parts.push(d.slice(i*CHUNK,(i+1)*CHUNK))}
  parts.forEach((d,i)=>batch.push([doc(db,chPath,k+'_'+i),{k,i,d,at:serverTimestamp()}]));if(!tak)ganti.push([k,parts.length,s]);
  batch.push([doc(db,chPath,k+'_meta'),{k,meta,parts:parts.length}])}
 const total=Math.ceil(batch.length/8)+1;if(maju)await maju(0,total);
 for(let i=0;i<batch.length;i+=8){const b=writeBatch(db);batch.slice(i,i+8).forEach(([r,v])=>b.set(r,v));await b.commit();if(maju)await maju(i/8+1,total)}
 if(besar)setTimeout(()=>say(T('{n} berkas besar disimpan di perangkat ini saja (tidak ikut ke cloud).',{n:besar})),1500);
 else if(dem)setTimeout(()=>say(T('DEM disimpan di perangkat ini saja (tidak ikut ke cloud).')),1500);
 // isian cloud sudah diubah perangkat lain sejak dasar → gabung per isian, jangan timpa seluruhnya
 const od=old.exists()?old.data():null,pribadi=!p.tim&&docPath.startsWith('users/');let kirim=p.fields||{},gab=false;
 if(pribadi&&p.dasar&&od){const rf=parseF(od.fields);if(!samaF(rf,p.dasar)){const uu=ubahan(p.fields,p.dasar);kirim=Object.assign({},rf,uu);gab=!samaF(kirim,p.fields);const c0=P.current();if(c0&&c0.id===id)kabarBentrok(bentrok(rf,p.dasar,uu))}}
 await setDoc(ref,{meta:p.meta||{},name:p.name,desc:p.desc||'',created:p.created||'',updated:p.updated||'',tab:p.tab||0,order:p.order||[],files:p.files||{},fields:JSON.stringify(kirim),fileSig:sig,lokal:lok,ver:SAYA,at:serverTimestamp(),...(extra||{})});
 pakai('catat',docPath,{fields:JSON.stringify(kirim),fileSig:sig,lokal:lok,...(extra||{})});
 if(od)buangSisa(docPath,chPath,ganti.concat(Object.keys(oldF).filter(k=>!(k in sig)&&!(p.order||[]).includes(k)).map(k=>[k,0,''])),od.at);
 if(maju)await maju(total,total);
 if(!pribadi)return;
 // isian yang diubah di perangkat ini selama pengiriman tetap dipertahankan
 const q=await P.get(id);if(!q)return;const uq=ubahan(q.fields,p.fields);q.dasar=kirim;if(gab)q.fields=Object.assign({},kirim,uq);await P.put(q);
 const c=P.current();if(c&&c.id===id){c.dasar=kirim;if(gab&&P.terapkan){kabarLain();await P.terapkan(Object.assign({},kirim,uq))}}}
// potongan lama berkas yang mengecil atau dikeluarkan dari pekerjaan; gagal tidak mengganggu kiriman yang sudah selesai.
// Di pekerjaan bersama hanya pemilik yang boleh menghapus.
async function buangSisa(docPath,chPath,L,batas){if(docPath.startsWith('tim/')&&!HidroBersama.milikSaya(docPath.split('/')[1]))return;
 for(const [k,n,s] of L)try{await hapusPotongan(db,docPath,chPath,k,n,s,batas)}catch(e){console.warn('sisa',e&&e.code)}}
// DEM lama di cloud dipindahkan saat pekerjaannya terbuka: lihat dem-cloud.js. Pekerjaan bersama: hanya pemilik, saat memegang giliran edit.
let demJalan=false,demGagal=0;const demBeres=new Set();
async function cekDem(){const c=P.current(),u=user;if(!c||!u||!sinkronOk||busy||menghapus||demJalan||demBeres.has(c.id)||pend.has(c.id)||P.memulihkan()||document.hidden||navigator.onLine===false||c.owner&&c.owner!==u.uid)return;
 if(!(c.order||[]).some(k=>DEM.has(k))){demBeres.add(c.id);return}
 const B=window.HidroBersama;if(c.tim&&!(B&&B.milikSaya(c.id)&&B.pegang(c.id)))return;demJalan=true;
 try{const id=c.id,docPath=c.tim?`tim/${id}/data/isi`:pref()+'/'+id,chPath=c.tim?`tim/${id}/berkas`:docPath+'/chunks';demBeres.add(id);
  const d=await pindahDem({db,docPath,chPath,berkas:k=>P.fileGet(id+'|'+k),tanda:tandaBerkas,CHUNK,b64});if(d&&user===u)pakai('catat',docPath,d)}
 catch(e){console.warn('dem',e&&(e.code||e.message));if(++demGagal<4)demBeres.delete(c.id)}finally{demJalan=false}}
function kabarLain(){const m=T('Isian diperbarui dari perangkat lain');if(P.kabar)P.kabar(m);say(m)}
// Isian yang sama diubah di perangkat ini (belum terkirim) dan di perangkat lain (sudah di cloud), dengan nilai berbeda.
// Nilai di perangkat ini tetap dipakai seperti sebelumnya, tetapi sekarang pengguna diberi tahu, tidak diam-diam.
function bentrok(rf,dasar,u){return Object.keys(u).filter(k=>k in rf&&!sm(rf[k],(dasar||{})[k])&&!sm(rf[k],u[k]))}
function kabarBentrok(ks){if(!ks.length)return;const nm=ks.map(k=>P.namaIsian?P.namaIsian(k):k),m=ks.length===1?T('Isian {a} juga diubah di perangkat lain. Nilai di perangkat ini yang dipakai.',{a:nm[0]}):T('{n} isian juga diubah di perangkat lain ({a}). Nilai di perangkat ini yang dipakai.',{n:ks.length,a:nm.slice(0,3).join(', ')+(ks.length>3?', …':'')});
 if(P.kabar)P.kabar(m,10000);say(m)}
function queuePush(id){if(!user||menghapus)return;pend.add(id);clearTimeout(tPush);if(navigator.onLine===false){setTimeout(()=>say(T('Tersimpan di HP · dikirim ke cloud saat ada internet')),50);return}tPush=setTimeout(flush,2500)}
async function flush(){if(!user||busy||menghapus||!pend.size)return;busy=true;const ids=[...pend];pend.clear();dikirim=ids;
 try{for(const id of ids)await push(id);say(tahan.size?TAHAN():T('Tersinkron ke cloud {t}',{t:new Date().toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'})}))}
 catch(e){ids.forEach(i=>pend.add(i));say(T('Sinkron cloud gagal (akan dicoba lagi): {e}',{e:e.code||e.message}))}
 finally{busy=false;dikirim=[];render();kabarSinkron()}}

// ---------- unduh ----------
// maju(0–1): bagian pekerjaan ini yang sudah terunduh
async function pull(id,data,chPath,extra,maju){chPath=chPath||pref()+'/'+id+'/chunks';const N=(data.order||[]).length;let ks=-1;
 for(const k of (data.order||[])){ks++;const m=await getDoc(doc(db,chPath,k+'_meta'));if(!m.exists())continue;const {meta}=m.data();let i=0;const list=[],kurang=[],hilang=new Set(),np=meta.reduce((a,f)=>a+(f.lokal?0:f.n||0),0)||1;
  const lama=await P.fileGet(id+'|'+k);
  for(const f of meta){if(f.lokal){const ada=lama&&lama.files.find(x=>x.name===f.name&&(f.size===undefined||x.blob.size===f.size));if(ada)list.push(Object.assign({},ada,{last:f.last||0}));else kurang.push(f);continue}let s='';for(let j=0;j<f.n;j++,i++){const c=await getDoc(doc(db,chPath,k+'_'+i));if(!c.exists())hilang.add(f);s+=c.exists()?c.data().d:'';if(maju)maju((ks+(i+1)/np)/N)}
   // DEM sedang dipindahkan oleh perangkat lain: potongannya baru saja dihapus, jadi berkasnya dianggap tidak ada di sini
   if(DEM.has(k)&&hilang.has(f)){kurang.push({name:f.name,type:f.type,last:f.last||0,n:0,lokal:1,size:ukuranDari((data.fileSig||{})[k],meta.indexOf(f))});continue}
   list.push({name:f.name,type:f.type,last:f.last,blob:unb64(s,f.type)})}
  // namanya masih terdaftar tetapi keterangannya dikosongkan versi lama: berkas di perangkat ini tetap disimpan
  if(!meta.length&&lama)((data.files||{})[k]||[]).forEach(n=>{const ada=lama.files.find(x=>x.name===n);if(ada)list.push(ada)});
  await P.filePut({k:id+'|'+k,files:list,...(kurang.length?{kurang,asal:(data.fileSig||{})[k]||''}:{})})}
 // pekerjaan pribadi: isian yang diubah di perangkat ini dan belum terkirim tidak hilang (digabung, lalu dikirim)
 const pribadi=!(extra&&extra.tim),rf=parseF(data.fields),l=pribadi?await P.get(id):null,u=l?ubahan(l.fields,l.dasar):{},ada=Object.keys(u).length>0;
 if(ada){const c=P.current();if(c&&c.id===id)kabarBentrok(bentrok(rf,l.dasar,u))}
 await P.put({id,owner:user.uid,meta:data.meta||{},name:data.name,desc:data.desc||'',created:data.created,updated:ada&&String(l.updated)>String(data.updated)?l.updated:data.updated,tab:data.tab||0,order:data.order||[],files:data.files||{},fields:ada?Object.assign({},rf,u):rf,...(pribadi?{dasar:rf}:{}),...(data.diskusi?{diskusi:data.diskusi}:{}),...(extra||{})});
 if(pribadi){const c=P.current();if(c&&c.id===id)c.dasar=rf;cekVer(data.ver);if(ada)queuePush(id)}}

// Pantau pekerjaan yang sedang terbuka selama aplikasi tampil di layar (onSnapshot: dibaca hanya saat dokumen
// berubah, jadi lebih hemat kuota daripada memeriksa berkala). Dilepas saat aplikasi ke latar; dipasang lagi saat
// kembali (pemasangan ulang langsung membaca keadaan terbaru cloud).
let dengar=null,dengarId=null,antre=Promise.resolve();
function pantau(){const c=P.current();const id=user&&db&&c&&!c.tim&&!document.hidden&&(!c.owner||c.owner===user.uid)?c.id:null;if(id===dengarId)return;
 if(dengar){try{dengar()}catch(_){}dengar=null}dengarId=id;if(!id)return;
 dengar=onSnapshot(doc(db,pref()+'/'+id),s=>{if(!s.exists()||s.metadata.hasPendingWrites||s.metadata.fromCache)return;const r=s.data();antre=antre.then(()=>terima(id,r)).catch(e=>console.warn('pantau',e))},e=>console.warn('pantau',e))}
async function terima(id,r){if(busy||menghapus||dengarId!==id)return;const l=await P.get(id);if(!l)return;
 const c=P.current();if(!c||c.id!==id)return;cekVer(r.ver);
 const rf=parseF(r.fields),rBaru=String(r.updated||'')>String(l.updated||'');
 // berkas (CSV, KML, ...) diganti di perangkat lain → unduh lalu muat ulang pekerjaan
 // catatan kosong peninggalan versi lama tidak punya tanda asal: bila cloud lebih baru, keterangannya diunduh ulang
 const sl=await sigLokal(l,rBaru?null:r.fileSig),sr=tandaPulih(r.fileSig||{},sl);if(!samaF(sr,sl)){if(rBaru){await pull(id,r);sessionStorage.setItem('hidro-pesan',T('Isian diperbarui dari perangkat lain'));P.open(id)}else queuePush(id);return}
 if(l.dasar&&samaF(rf,l.dasar)){if(ubahan(l.fields,l.dasar)&&Object.keys(ubahan(l.fields,l.dasar)).length)queuePush(id);return} // tidak ada yang baru dari cloud
 if(!l.dasar){if(samaF(rf,l.fields)){await dasarBaru(id,rf);return}if(!rBaru){queuePush(id);return}} // pekerjaan lama tanpa dasar
 const u=ubahan(l.fields,l.dasar),gab=Object.assign({},rf,u),bt=bentrok(rf,l.dasar,u);
 if(rBaru){l.updated=r.updated;l.name=r.name;l.desc=r.desc||'';l.meta=r.meta||{};c.name=l.name;c.desc=l.desc;c.meta=l.meta;c.updated=l.updated}
 l.fields=gab;l.dasar=rf;await P.put(l);c.dasar=rf;
 if(!samaF(gab,c.fields)||Object.keys(rf).some(k=>!sm(rf[k],(c.fields||{})[k]))){kabarLain();await P.terapkan(gab);if(P.bar)P.bar()}
 kabarBentrok(bt);
 if(Object.keys(u).length)queuePush(id)}
document.addEventListener('visibilitychange',()=>setTimeout(pantau,document.hidden?0:300));
setInterval(()=>{pantau();cekDem()},20000);
// Keadaan sinkron untuk beranda (sinkron-beranda.js). tahap: '' belum pernah | 'periksa' | 'unduh' | 'selesai' | 'gagal';
// terbaca = daftar di server sudah terbaca; ke/total = pekerjaan yang diunduh, bagian = 0–1 dari seluruh unduhan, gagal = jumlah pekerjaan yang gagal, galat = kode galat terakhir.
let keadaan={tahap:''};
const lapor=o=>{keadaan=Object.assign({},keadaan,o);document.dispatchEvent(new Event('hidro-status-sinkron'))};
// Satu sinkron dalam satu waktu; permintaan yang datang saat sinkron berjalan diulang sekali sesudahnya.
let sinkronJalan=null,sinkronLagi=false;
function syncAll(){if(!user)return Promise.resolve();if(sinkronJalan){sinkronLagi=true;return sinkronJalan}
 sinkronJalan=(async()=>{do{sinkronLagi=false;await sinkronSemua()}while(sinkronLagi&&user)})().finally(()=>{sinkronJalan=null});return sinkronJalan}
async function sinkronSemua(){const u0=user;busy=true;say(T('Menyinkronkan proyek dengan cloud…'));lapor({tahap:'periksa',terbaca:false,mulai:Date.now(),ke:0,total:0,bagian:0,gagal:0,galat:''});
 let gagal=0,galat='';const catat=(apa,e)=>{gagal++;galat=(e&&(e.code||e.message))||'galat';console.warn(apa,e)},tetap=()=>{if(user!==u0)throw {code:'akun-berganti'}};
 try{// daftar selalu dari server: getDocs saat luring mengembalikan daftar kosong tanpa galat
  const snap=await getDocsFromServer(collection(db,pref())),remote={};snap.forEach(d=>remote[d.id]=d.data());tetap();lapor({terbaca:true});
  for(const k of hpPend()){const [u,id]=k.split('/');if(u===user.uid)await removeRemote(id)}
  const gone=new Set();try{(await getDocsFromServer(collection(db,`users/${user.uid}/dihapus`))).forEach(d=>gone.add(d.id))}catch(e){if(!e||e.code!=='permission-denied')throw e}
  hpPend().forEach(k=>{const [u,id]=k.split('/');if(u===user.uid)gone.add(id)});
  for(const id of gone)delete remote[id];tetap();
  const adaTim=id=>!!(window.HidroBersama&&HidroBersama.adalahTim(id)),baruDi=(r,l)=>!l||String(r.updated)>String(l.updated);
  // kemajuan: tiap pekerjaan bernilai sama, bagian di dalamnya dari potongan berkas yang sudah terunduh
  const punya={};for(const p of await P.list())punya[p.id]=p;let ke=0,total=Object.keys(remote).filter(id=>!adaTim(id)&&baruDi(remote[id],punya[id])).length;
  const mulai=()=>{ke++;total=Math.max(total,ke);lapor({tahap:'unduh',ke,total})},maju=f=>lapor({bagian:Math.max(keadaan.bagian||0,Math.min(1,(ke-1+f)/total))}),jadi=()=>{maju(1);P.refreshList()};
  // pekerjaan bersama diurus bersama.js (sekaligus menandai salinan lokal yang sudah menjadi pekerjaan bersama)
  let tim={turun:0},timOk=true;if(window.HidroBersama)try{tim=await HidroBersama.sync({tambah:n=>{total+=n},mulai,maju,jadi,gagal:e=>catat('unduh tim',e)})}catch(e){timOk=false;catat('sinkron tim',e)}
  tetap();
  let D=null;if(timOk){D={};for(const id of Object.keys(remote))D[pref()+'/'+id]=remote[id];pakai('semua',Object.assign(D,tim.isi))}
  const local={};for(const p of await P.list()){if(p.tim)continue;if(gone.has(p.id)&&(!p.owner||p.owner===user.uid)){await P.del(p.id);continue}local[p.id]=p}await P.buangDem(gone);let up=0,down=tim.turun||0;
  // yang terakhir diubah diunduh lebih dulu dan langsung tampil; satu yang gagal tidak menghentikan yang lain
  for(const id of Object.keys(remote).sort((a,b)=>String(remote[b].updated).localeCompare(String(remote[a].updated)))){const r=remote[id];if(adaTim(id)||!baruDi(r,local[id]))continue;tetap();mulai();
   try{await pull(id,r,null,null,maju);down++;jadi()}catch(e){catat('unduh',e)}}
  for(const id of Object.keys(local)){const r=remote[id],l=local[id];if(l.owner&&l.owner!==user.uid)continue;if(!l.owner){l.owner=user.uid;await P.put(l)}if(!r||String(l.updated)>String(r.updated)){tetap();try{if(await push(id)!==false)up++}catch(e){pend.add(id);catat('unggah',e)}}}
  tetap();say(gagal?T('Sinkron cloud gagal: {e}',{e:galat}):tahan.size?TAHAN():down||up?[down?T('{n} pekerjaan diperbarui dari cloud',{n:down}):'',up?T('{n} pekerjaan dikirim ke cloud',{n:up}):''].filter(Boolean).join(' · '):T('Semua pekerjaan sudah tersinkron'));P.refreshList();sinkronOk=timOk&&!gagal;
  const cur=P.current();if(cur&&remote[cur.id]&&String(remote[cur.id].updated)>String(cur.updated)&&down)P.open(cur.id);
  if(D&&!gagal)sapuLama(db,D,()=>user===u0&&!menghapus&&navigator.onLine!==false)}
 catch(e){sinkronOk=false;galat=(e&&(e.code||e.message))||'galat';gagal=gagal||1;if(galat!=='akun-berganti')say(T('Sinkron cloud gagal: {e}',{e:galat}))}
 finally{busy=false;lapor(user===u0?{tahap:gagal?'gagal':'selesai',gagal,galat,waktu:Date.now()}:{tahap:''});render();pantau();kabarSinkron();setTimeout(cekDem,3000);
  if(pend.size&&!gagal){clearTimeout(tPush);tPush=setTimeout(flush,2500)}}}
// Untuk pita pemeliharaan: pekerjaan di perangkat ini yang belum (seluruhnya) ada di cloud.
// null = belum diketahui (belum masuk, luring sejak dibuka, atau sinkron gagal); besar = DEM dan berkas > 25 MB yang memang tidak diunggah.
const kabarSinkron=()=>document.dispatchEvent(new Event('hidro-sinkron'));
async function belumMasuk(){const u=user;if(!u||!sinkronOk)return null;
 const id=new Set([...pend,...tahan,...dikirim,...(window.HidroBersama?HidroBersama.belumTerkirim():[])]);let n=0,besar=0;
 for(const p of await P.list()){if(p.owner&&p.owner!==u.uid)continue;if(id.has(p.id))n++;
  for(const k of (p.order||[])){const r=await P.fileGet(p.id+'|'+k);if(r)besar+=r.files.filter(f=>DEM.has(k)||(f.blob.size||0)>LOKAL_MAKS).length}}
 return user===u&&sinkronOk?{n,besar}:null}
// Hapus permanen: dokumen proyek + potongan berkas dihapus, lalu dicatat di users/{uid}/dihapus/{id}
// supaya perangkat lain yang masih menyimpan salinan ikut menghapusnya dan tidak mengunggahnya lagi.
const PEND='hidro-dihapus-tunda',hpPend=()=>{try{return JSON.parse(localStorage.getItem(PEND)||'[]')}catch(_){return[]}},hpSet=a=>localStorage.setItem(PEND,JSON.stringify([...new Set(a)]));
async function removeRemote(id){if(!user)return true;if(window.HidroBersama&&HidroBersama.adalahTim(id))return HidroBersama.hapus(id);const u=user.uid;pend.delete(id);tahan.delete(id);hpSet(hpPend().concat(u+'/'+id));
 try{const cs=await getDocs(collection(db,pref(),id,'chunks'));const ids=[];cs.forEach(d=>ids.push(d.ref));for(let i=0;i<ids.length;i+=400){const b=writeBatch(db);ids.slice(i,i+400).forEach(r=>b.delete(r));await b.commit()}await deleteDoc(doc(db,pref(),id));
  pakai('lepas',`users/${u}/projects/${id}`);await setDoc(doc(db,`users/${u}/dihapus`,id),{t:serverTimestamp()});hpSet(hpPend().filter(x=>x!==u+'/'+id));return true}
 catch(e){say(T('Hapus di cloud gagal: {e}',{e:e.code||e.message}));return false}}

async function hapusSalinanPribadi(id){const cs=await getDocs(collection(db,pref(),id,'chunks'));const ids=[];cs.forEach(d=>ids.push(d.ref));for(let i=0;i<ids.length;i+=400){const b=writeBatch(db);ids.slice(i,i+400).forEach(r=>b.delete(r));await b.commit()}await deleteDoc(doc(db,pref(),id));pakai('lepas',pref()+'/'+id)}

// ---------- tampilan ----------
function render(){const el=document.getElementById('pjcloud');if(!el)return;
 el.innerHTML=!CFG?'':user?`<button type="button" class="btn" data-cl="menu" title="${esc(user.email)}"><svg class="ikw ikc" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.4 4.4 0 0 0 7 18Z"/></svg>${esc(user.email.split('@')[0])}</button>`:'<button type="button" class="btn" data-cl="login">'+T('Masuk')+'</button>'}
const ERR={'auth/invalid-credential':'Email atau kata sandi salah.','auth/wrong-password':'Email atau kata sandi salah.','auth/user-not-found':'Email atau kata sandi salah.','auth/invalid-email':'Format email tidak valid.','auth/email-already-in-use':'Email ini sudah terdaftar. Pilih Masuk.','auth/weak-password':'Kata sandi minimal 6 karakter.','auth/too-many-requests':'Terlalu banyak percobaan. Tunggu beberapa menit.','auth/network-request-failed':'Tidak ada koneksi internet.','auth/missing-password':'Kata sandi belum diisi.'};
const msg=e=>ERR[e&&e.code]?T(ERR[e.code]):(e&&(e.code||e.message))||T('Gagal.');
function dlg(html){let d=document.getElementById('cldlg');if(!d){d=document.createElement('dialog');d.id='cldlg';d.className='pjdlg2';document.body.appendChild(d)}d.innerHTML=html;if(!d.open)d.showModal();return d}
function loginDlg(){const d=dlg(`<form method="dialog" class="clf"><h2>${T('Masuk ke akun')}</h2><p class="pjs">${T('Proyek akan tersimpan di cloud dan bisa dibuka di HP atau komputer lain dengan akun yang sama.')}</p>
 <label>${T('Email')}<input id="clem" type="email" autocomplete="email" required></label><label>${T('Kata sandi')}<input id="clpw" type="password" autocomplete="current-password" minlength="6"></label>
 <div id="clmsg" class="pjs"></div><div class="pjft"><button type="button" class="btn" data-cl="reset">${T('Lupa sandi')}</button><button type="button" class="btn" data-cl="signup">${T('Daftar baru')}</button><button type="button" class="btn fnx" data-cl="signin">${T('Masuk')}</button><button class="btn" value="x">${T('Tutup')}</button></div></form>`);
 setTimeout(()=>{const e=d.querySelector('#clem');if(e)e.focus()},50)}
function menuDlg(){dlg(`<form method="dialog" class="clf"><h2>${T('Akun')}</h2><p>${esc(user.email)}${user.emailVerified?'':' <span class="pjs">('+T('email belum diverifikasi')+')</span>'}</p>
 <p class="pjs">${T('Proyek tersimpan di perangkat dan diunggah otomatis ke cloud setiap kali berubah.')}</p><div id="clmsg" class="pjs"></div>
 ${BIO?(bioOn(user)?'<p class="pjs">'+T('Buka dengan sidik jari')+': <b>'+T('aktif')+'</b></p>':'<p class="pjs">'+T('Buka dengan sidik jari')+': '+T('nonaktif')+'</p>'):''}<div class="pjft">${BIO?(bioOn(user)?'<button type="button" class="btn" data-cl="bio-off">'+T('Matikan sidik jari')+'</button>':'<button type="button" class="btn" data-cl="bio-on">'+T('Aktifkan sidik jari')+'</button>'):''}<button type="button" class="btn" data-cl="sync">${T('Sinkron sekarang')}</button><button type="button" class="btn" data-cl="logout">${T('Keluar')}</button><button class="btn" value="x">${T('Tutup')}</button></div></form>`)}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-cl]');if(!b)return;const a=b.dataset.cl,m=t=>{const x=document.getElementById('clmsg');if(x)x.textContent=t};
 const em=()=>(document.getElementById('clem')||{}).value||'',pw=()=>(document.getElementById('clpw')||{}).value||'';
 try{if(a==='login')return gateShow();if(a==='menu')return menuDlg();
  if(a==='signin'){m(T('Memproses…'));await signInWithEmailAndPassword(auth,em().trim(),pw());document.getElementById('cldlg').close();return}
  if(a==='signup'){m(T('Mendaftarkan…'));const c=await createUserWithEmailAndPassword(auth,em().trim(),pw());try{await sendEmailVerification(c.user)}catch(_){}document.getElementById('cldlg').close();return}
  if(a==='reset'){if(!em().trim())return m(T('Isi email dulu.'));await sendPasswordResetEmail(auth,em().trim());return m(T('Tautan atur ulang kata sandi sudah dikirim ke email.'))}
  if(a==='sync'){document.getElementById('cldlg').close();return syncAll()}
  if(a==='logout'){const r=await keluar(m);if(r)m(r);return}
 }catch(err){m(msg(err))}});

// ---------- halaman login (gerbang) ----------
let gMode='in';
// persetujuan Syarat dan Ketentuan (www/syarat/) di formulir Daftar dan pelengkap profil akun Google baru
const setujuSyarat=()=>`<p class="gsyr">${T('Dengan membuat akun, Anda menyetujui {s}.',{s:`<a href="${HidroI18n.syarat()}" data-luar="1">${T('Syarat dan Ketentuan')}</a>`})}</p>`;
function gateHtml(){const reg=gMode==='up';return `<div class="gtabs" role="tablist"><button type="button" role="tab" aria-selected="${!reg}" class="${reg?'':'on'}" data-g="in">${T('Masuk')}</button><button type="button" role="tab" aria-selected="${reg}" class="${reg?'on':''}" data-g="up">${T('Daftar')}</button></div>
 <form id="gform" novalidate>${reg?`<label>${T('Nama profil')}<input id="gnm" type="text" autocomplete="nickname" autocapitalize="words" maxlength="${NAMA_MAKS}" placeholder="${T('nama Anda')}" required><small class="gnote">${T('Maksimal 25 karakter. Tampil di Ruang chat dan publikasi.')}</small></label><label>${T('Nomor WhatsApp')}<input id="gwa" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="08xx xxxx xxxx" required><small class="gnote">${T('Hanya Anda dan admin aplikasi yang dapat melihat nomor ini.')}</small></label>`:''}<label>${T('Email')}<input id="gem" type="email" autocomplete="email" inputmode="email" placeholder="${T('nama@email.com')}" required></label>
 <label>${T('Kata sandi')}<span class="gpw"><input id="gpw" type="password" autocomplete="${reg?'new-password':'current-password'}" minlength="6" placeholder="${reg?T('minimal 6 karakter'):T('kata sandi')}" required><button type="button" data-g="eye">${T('Lihat')}</button></span></label>
 ${reg?'<label>'+T('Ulangi kata sandi')+'<input id="gpw2" type="password" autocomplete="new-password" minlength="6" required></label>':'<button type="button" class="glink" data-g="reset">'+T('Lupa kata sandi?')+'</button>'}
 <label class="gck"><input type="checkbox" id="grem" ${localStorage.getItem('hidro-ingat')==='0'?'':'checked'}> ${T('Ingat saya di perangkat ini')}</label>
 <label class="gck"><input type="checkbox" id="gsandi" ${localStorage.getItem('hidro-sandi-tolak')?'':'checked'}> ${T('Ingat kata sandi')}<small class="gnote">${T('Saat aplikasi terkunci, cukup ketuk Buka tanpa mengetik kata sandi.')}</small></label>
 ${reg?setujuSyarat():''}<button class="gbtn" id="gsub">${reg?T('Buat akun'):T('Masuk')}</button>${gAda()?`<span class="gor">${T('atau')}</span><button type="button" class="ggo" data-g="google">${G_LOGO}<span>${T('Masuk dengan Google')}</span></button>`:''}<div id="gmsg" class="gmsg" role="status"></div></form>`}
function gateShow(){const b=document.getElementById('gbody');if(!b)return;const em=(document.getElementById('gem')||{}).value||localStorage.getItem('hidro-email')||'';b.innerHTML=gateHtml();const e=document.getElementById('gem');if(e)e.value=em;document.documentElement.classList.add('locked')}
function gateHide(){document.documentElement.classList.remove('locked')}
const gmsg=(t,ok)=>{const m=document.getElementById('gmsg');if(m){m.textContent=t;m.className='gmsg'+(ok?' ok':'')}};
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#gate [data-g]');if(!b)return;const a=b.dataset.g;
 if(a==='in'||a==='up'){gMode=a;gateShow();return}
 if(a==='eye'){const i=document.getElementById('gpw');i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?T('Lihat'):T('Sembunyi');return}
 if(a==='reset'){const em=document.getElementById('gem').value.trim();if(!em)return gmsg(T('Isi email dulu, lalu ketuk Lupa kata sandi.'));try{await sendPasswordResetEmail(auth,em);gmsg(T('Tautan atur ulang kata sandi sudah dikirim ke {e}.',{e:em}),1)}catch(err){gmsg(msg(err))}}});
document.addEventListener('submit',async e=>{if(e.target.id!=='gform')return;e.preventDefault();const em=document.getElementById('gem').value.trim(),pw=document.getElementById('gpw').value,btn=document.getElementById('gsub');
 if(!em||!pw)return gmsg(T('Email dan kata sandi wajib diisi.'));
 const nm=gMode==='up'?((document.getElementById('gnm')||{}).value||'').trim().replace(/\s+/g,' '):'';
 if(gMode==='up'&&nm.length<2)return gmsg(T('Nama lengkap wajib diisi.'));if(gMode==='up'&&nm.length>NAMA_MAKS)return gmsg(T('Nama profil maksimal 25 karakter.'));
 const wa=gMode==='up'?normWa((document.getElementById('gwa')||{}).value):'';
 if(gMode==='up'&&!wa)return gmsg(T('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.'));
 if(gMode==='up'){if(pw.length<6)return gmsg(T('Kata sandi minimal 6 karakter.'));if(pw!==document.getElementById('gpw2').value)return gmsg(T('Kedua kata sandi tidak sama.'))}
 btn.disabled=true;gmsg(gMode==='up'?T('Membuat akun…'):T('Memeriksa…'),1);
 const rem=document.getElementById('grem').checked;localStorage.setItem('hidro-ingat',rem?'1':'0');if(rem)localStorage.setItem('hidro-email',em);else localStorage.removeItem('hidro-email');
 try{await setPersistence(auth,rem?browserLocalPersistence:browserSessionPersistence)}catch(_){}
 bioOffer=true;fresh=true;
 const ingatSandi=!!(document.getElementById('gsandi')||{}).checked;
 try{if(gMode==='up'){const c=await createUserWithEmailAndPassword(auth,em,pw);sandiSet(c.user,ingatSandi);kvSimpan(c.user,pw);profSave({nama:nm,foto:'',wa,baru:1},c.user).catch(()=>{});try{await sendEmailVerification(c.user)}catch(_){}}else{const c=await signInWithEmailAndPassword(auth,em,pw);sandiSet(c.user,ingatSandi);kvSimpan(c.user,pw)}}
 catch(err){fresh=false;gmsg(msg(err))}finally{btn.disabled=false}});


// ---------- masuk dengan Google ----------
// Android: pemilih akun Google bawaan HP (Credential Manager, plugin @capgo/capacitor-social-login) memberi idToken,
// lalu Firebase Auth masuk dengan kredensial itu. WebView tidak boleh membuka halaman login Google, jadi tidak memakai popup.
// Browser (uji/komputer): popup Firebase. Butuh window.HIDRO_GOOGLE.webClientId (Web client ID dari Firebase Console).
const G_LOGO='<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const GID=()=>((window.HIDRO_GOOGLE||{}).webClientId||'').trim();
const SL=()=>natPlug('SocialLogin');
const gAda=()=>isNative?!!GID():!!CFG;
const gSaja=u=>!!(u&&u.providerData&&u.providerData.some(p=>p.providerId==='google.com')&&!u.providerData.some(p=>p.providerId==='password'));
let slSiap=false;
async function gKred(){noLock();const sl=SL();
 if(!sl){if(isNative)throw new Error(T('Plugin login Google tidak ada di APK ini. Perbarui aplikasi.'));return null} // browser: pakai popup
 if(!slSiap){await sl.initialize({google:{webClientId:GID(),mode:'online'}});slSiap=true}
 let r;try{r=await sl.login({provider:'google',options:{}})}finally{noLockSelesai()}const t=r&&r.result&&r.result.idToken;
 if(!t)throw new Error(T('Google tidak mengirim token masuk. Coba lagi.'));const kr=GoogleAuthProvider.credential(t);kr.surel=tokenEmail(t);return kr}
// email di idToken (JWT). Dicek sebelum reauth: reauth dengan akun Google lain akan membuat akun baru di Firebase.
function tokenEmail(t){try{const x=t.trim().startsWith('{')?JSON.parse(t):JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))));return String(x.email||'').toLowerCase()}catch(_){return ''}}
function gSama(kr,u){if(kr&&kr.surel&&u.email&&kr.surel!==u.email.toLowerCase()){gLepas();throw {code:'auth/user-mismatch'}}}
async function gLepas(){const sl=SL();if(sl&&slSiap)try{await sl.logout({provider:'google'})}catch(_){}}
const gBatal=e=>/cancel/i.test(String((e&&(e.code||''))+' '+(e&&e.message||'')))||(e&&e.code==='auth/popup-closed-by-user');
const gPesan=e=>gBatal(e)?T('Dibatalkan.'):/28444|Developer console/i.test(String(e&&e.message))?T('Login Google belum disetel di Firebase Console (SHA-1 atau Web client ID).'):/no credentials|NoCredential/i.test(String(e&&e.message))?T('Belum ada akun Google di HP ini. Tambahkan di Setelan HP > Akun.'):msg(e);
async function gMasuk(){const rem=(document.getElementById('grem')||{checked:true}).checked,ingatSandi=(document.getElementById('gsandi')||{checked:true}).checked;
 localStorage.setItem('hidro-ingat',rem?'1':'0');try{await setPersistence(auth,rem?browserLocalPersistence:browserSessionPersistence)}catch(_){}
 const kr=await gKred();bioOffer=true;fresh=true;
 try{const c=kr?await signInWithCredential(auth,kr):await signInWithPopup(auth,new GoogleAuthProvider());sandiSet(c.user,ingatSandi);if(c.user.email)localStorage.setItem('hidro-email',c.user.email)}
 catch(e){fresh=false;throw e}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#gate [data-g="google"],#gate [data-g="gbuka"]');if(!b)return;b.disabled=true;gmsg(T('Membuka akun Google…'),1);
 try{if(b.dataset.g==='google'){await gMasuk();return}
  // layar kunci akun Google: pilih akun Google yang sama untuk membuka
  const kr=await gKred();gSama(kr,user);if(kr)await reauthenticateWithCredential(user,kr);else{const p=new GoogleAuthProvider();p.setCustomParameters({login_hint:user.email});await reauthenticateWithPopup(user,p)}
  opened()}
 catch(err){gmsg(err&&err.code==='auth/user-mismatch'?T('Pilih akun Google {e}.',{e:user.email}):gPesan(err))}finally{b.disabled=false}});
// Akun Google baru belum punya nomor WhatsApp (formulir Daftar dilewati): minta sekali setelah masuk.
function waShow(u){const b=document.getElementById('gbody');if(!b)return;const h=document.documentElement;h.classList.add('locked','verif');unlocked=false;const pf=profLocal(u)||{};
 b.innerHTML=`<form id="gwaf" class="glock gverif" novalidate><div class="gava">${esc(((pf.nama||u.displayName||u.email||'?')[0]).toUpperCase())}</div><b>${T('Lengkapi profil')}</b>
 <p class="glsub">${T('Satu langkah lagi untuk akun Google {e}.',{e:'<b>'+esc(u.email)+'</b>'})}</p>
 <label>${T('Nama profil')}<input id="gwnm" type="text" autocomplete="nickname" autocapitalize="words" maxlength="${NAMA_MAKS}" value="${esc(potongNama(pf.nama||u.displayName,NAMA_MAKS))}" required><small class="gnote">${T('Maksimal 25 karakter. Tampil di Ruang chat dan publikasi.')}</small></label>
 <label>${T('Nomor WhatsApp')}<input id="gwwa" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="08xx xxxx xxxx" required><small class="gnote">${T('Hanya Anda dan admin aplikasi yang dapat melihat nomor ini.')}</small></label>
 ${setujuSyarat()}<button class="gbtn" id="gwsub">${T('Simpan dan lanjutkan')}</button><button type="button" class="glink" data-g="other">${T('Masuk dengan akun lain')}</button><div id="gmsg" class="gmsg" role="status"></div></form>`}
document.addEventListener('submit',async e=>{if(e.target.id!=='gwaf')return;e.preventDefault();const nm=(document.getElementById('gwnm').value||'').trim().replace(/\s+/g,' '),wa=normWa(document.getElementById('gwwa').value),btn=document.getElementById('gwsub');
 if(nm.length<2)return gmsg(T('Nama lengkap wajib diisi.'));if(nm.length>NAMA_MAKS)return gmsg(T('Nama profil maksimal 25 karakter.'));if(!wa)return gmsg(T('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.'));
 btn.disabled=true;gmsg(T('Menyimpan…'),1);try{const v={nama:nm,wa};if(!(profLocal(user)||{}).foto&&user.photoURL){const f=await fotoGoogle(user.photoURL);if(f)v.foto=f}await profSave(v);document.documentElement.classList.remove('verif');opened()}catch(err){gmsg(msg(err))}finally{btn.disabled=false}});
// Foto akun Google dipakai sebagai foto profil awal (320 px JPEG, sama seperti unggahan dari galeri).
function fotoGoogle(url){return new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';const t=setTimeout(()=>r(''),8000);
 i.onload=()=>{clearTimeout(t);try{const S=320,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),m=Math.min(i.width,i.height);x.drawImage(i,(i.width-m)/2,(i.height-m)/2,m,m,0,0,S,S);r(c.toDataURL('image/jpeg',.82))}catch(_){r('')}};
 i.onerror=()=>{clearTimeout(t);r('')};i.src=String(url).replace(/=s\d+(-c)?$/,'=s320-c')})}
let waCekUid=null;
async function perluWa(u){const p=await profLoad();return !(p&&p.wa)}

// ---------- buka dengan sidik jari ----------
// Sesi login Firebase tetap tersimpan aman oleh Firebase; sidik jari hanya mengunci tampilan
// sampai pemilik HP terverifikasi. Kata sandi tidak pernah disimpan.
const capN=window.Capacitor,isNative=!!(capN&&capN.isNativePlatform&&capN.isNativePlatform());
// Di APK, Capacitor membuat Capacitor.Plugins[nama] untuk tiap plugin native; registerPlugin hanya ada bila @capacitor/core dimuat (tidak di aplikasi ini).
const natPlug=n=>isNative?((capN.Plugins&&capN.Plugins[n])||(capN.registerPlugin&&capN.registerPlugin(n))||null):null;
const BIO=natPlug('BiometricAuthNative');
let bioOffer=false,unlocked=false,hiddenAt=0,fresh=false;
// Sesi terbuka dalam proses aplikasi yang sama (memuat ulang halaman saat membuka proyek tidak mengunci lagi).
// Saat aplikasi baru dibuka (bukan muat ulang), sesi ini belum ada: kunci dulu, lalu masuk beranda.
const SESI='hidro-sesi',cold=!sessionStorage.getItem(SESI);let toHome=false;
// Verifikasi email hanya sekali, untuk akun yang didaftarkan sejak fitur ini ada (akun lama tidak diminta).
// Firebase mengirim tautan verifikasi gratis; setelah diketuk, emailVerified = true selamanya.
const SVG_MAIL='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/></svg>';
const VERIF_MULAI=Date.parse('2026-12-08T05:30:00Z');
// akun baru (dibuat sejak PROFIL_MULAI) wajib mengisi jurusan, universitas asal, dan angkatan sebelum membuat pekerjaan baru
const PROFIL_MULAI=Date.parse('2026-12-08T14:00:00Z');
const profilWajib=u=>{u=u||user;return !!(u&&Date.parse((u.metadata&&u.metadata.creationTime)||0)>=PROFIL_MULAI)};
const profilLengkap=()=>{if(!user||!profilWajib(user))return true;const p=prof||profLocal(user)||{};return !!(String(p.jurusan||'').trim().length>=2&&String(p.univ||'').trim().length>=2&&/^(19|20)\d\d$/.test(String(p.angkatan||'')))};
const perluVerif=u=>!!(u&&!u.emailVerified&&Date.parse((u.metadata&&u.metadata.creationTime)||0)>=VERIF_MULAI);
let kirimLagi=0;
function verifShow(u){const b=document.getElementById('gbody');if(!b)return;const h=document.documentElement;h.classList.add('locked','verif');unlocked=false;
 b.innerHTML=`<div class="glock gverif"><div class="gava">${SVG_MAIL}</div><b>${T('Verifikasi email Anda')}</b>
 <p class="glsub">${T('Kami mengirim tautan verifikasi ke {e}. Buka email itu, ketuk tautannya, lalu kembali ke sini.',{e:'<b>'+esc(u.email)+'</b>'})}</p>
 <small class="gnote">${T('Tidak ada di Kotak Masuk? Periksa folder Spam atau Promosi.')}</small>
 <button type="button" class="gbtn" data-g="vcek">${T('Sudah, lanjutkan')}</button>
 <button type="button" class="glink" data-g="vkirim">${T('Kirim ulang email')}</button>
 <button type="button" class="glink" data-g="other">${T('Salah email? Daftar ulang')}</button><div id="gmsg" class="gmsg" role="status"></div></div>`}
async function cekVerif(diam){const u=user;if(!u)return;try{await reload(u)}catch(_){}
 if(u.emailVerified){document.documentElement.classList.remove('verif');try{await u.getIdToken(true)}catch(_){}opened();return}
 if(!diam)gmsg(T('Email belum terverifikasi. Ketuk tautan di email, lalu coba lagi.'))}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#gate [data-g="vcek"],#gate [data-g="vkirim"]');if(!b)return;
 if(b.dataset.g==='vcek'){b.disabled=true;gmsg(T('Memeriksa…'),1);await cekVerif();b.disabled=false;return}
 if(Date.now()<kirimLagi)return gmsg(T('Tunggu {s} detik sebelum mengirim ulang.',{s:Math.ceil((kirimLagi-Date.now())/1000)}));
 try{await sendEmailVerification(user);kirimLagi=Date.now()+60000;gmsg(T('Email verifikasi dikirim ulang ke {e}.',{e:user.email}),1)}catch(err){gmsg(msg(err))}});
let dlgTutup=[];
// Akun yang diblokir superadmin: layar blokir berisi alasan, hanya bisa keluar akun.
let blokCekUid=null,blokData=null,blokAkhir=0;
const blokKey=u=>'hidro-blokir-'+u.uid;
function blokShow(u,x){const b=document.getElementById('gbody');if(!b)return;const h=document.documentElement;h.classList.add('locked','verif');unlocked=false;
 const ms=x&&x.at?(x.at.toMillis?x.at.toMillis():+x.at):0,tg=ms?new Date(ms).toLocaleDateString(window.HidroI18n?HidroI18n.locale():'id-ID',{day:'numeric',month:'long',year:'numeric'}):'';
 b.innerHTML=`<div id="gblok" class="glock gverif"><div class="gava gblk" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg></div><b>${T('Akun Anda diblokir')}</b>
 <p class="glsub">${T('Admin aplikasi memblokir akun {e}{t}. Anda tidak dapat membuka pekerjaan cloud, publikasi, grup kerja, maupun chat.',{e:'<b>'+esc(u.email||'')+'</b>',t:tg?' '+T('pada {t}',{t:tg}):''})}</p>
 ${x&&x.alasan?`<div class="gbalas"><small>${T('Alasan')}</small><p>${esc(x.alasan)}</p></div>`:''}
 <p class="glsub tsm">${T('Jika menurut Anda ini keliru, hubungi penyusun aplikasi.')}</p>
 <button type="button" class="gbtn" data-g="other">${T('Keluar akun')}</button><div id="gmsg" class="gmsg" role="status"></div></div>`}
function blokCek(u){blokCekUid=u.uid;blokAkhir=Date.now();let c=null;try{c=JSON.parse(localStorage.getItem(blokKey(u))||'null')}catch(_){}
 getDoc(doc(db,'blokir',u.uid)).then(d=>{if(user!==u)return;if(d.exists()){const x=d.data();blokData={alasan:x.alasan||'',at:x.at&&x.at.toMillis?x.at.toMillis():Date.now()};localStorage.setItem(blokKey(u),JSON.stringify(blokData))}else{blokData=null;localStorage.removeItem(blokKey(u))}opened()})
 .catch(()=>{if(user!==u)return;blokData=c;opened()})}
function opened(){if(perluVerif(user)){verifShow(user);return}
 if(user&&blokCekUid!==user.uid){blokCek(user);return}
 if(user&&blokData){blokShow(user,blokData);return}
 if(user&&Date.now()-blokAkhir>3e5){blokAkhir=Date.now();const u=user;getDoc(doc(db,'blokir',u.uid)).then(d=>{if(user===u&&d.exists()){blokCekUid=null;opened()}}).catch(()=>{})}if(gSaja(user)&&waCekUid!==user.uid&&!(profLocal(user)||{}).wa){const u=user;waCekUid=u.uid;perluWa(u).then(y=>{if(user!==u)return;if(y)waShow(u);else opened()}).catch(()=>opened());return}document.documentElement.classList.remove('verif');sessionStorage.setItem(SESI,'1');unlocked=true;gateHide();const ds=dlgTutup;dlgTutup=[];ds.forEach(d=>{try{if(d.isConnected&&!d.open)d.showModal()}catch(_){}});if(toHome){toHome=false;goHome()}if(bioTunda){bioTunda=false;setTimeout(()=>user&&offerBio(user),400)}}
function goHome(){const h=document.documentElement;if(h.classList.contains('home'))return;sessionStorage.removeItem('hidro-contoh');h.classList.add('home');window.scrollTo(0,0);document.dispatchEvent(new Event('hidro-proyek-daftar'))}
// APK: kunci lagi bila aplikasi ditinggal lebih dari 10 detik.
// Website di layar lebar (Chrome desktop, >= 1100 px, sama dengan batas tata letak desktop): pindah ke Excel/PDF
// atau tab lain untuk menyalin parameter itu wajar, jadi tab yang tersembunyi baru dikunci setelah 5 menit, dan tab
// yang terbuka tapi tidak disentuh dikunci setelah 15 menit. Browser HP tetap 10 detik seperti APK.
const webLebar=()=>!isNative&&window.innerWidth>=1100;
const LOCK_APK=10*1000,LOCK_WEB=5*60*1000,IDLE_MS=15*60*1000;
// Setelan > Keamanan > Kunci otomatis: pilihan pengguna di perangkat ini (detik; 0 = mati). Kosong = bawaan di atas.
// Mati = tidak dikunci saat ditinggal/diam; membuka ulang aplikasi atau tab baru tetap meminta buka kunci.
const KUNCI_OPSI=[10,60,300,900,0];
const kunciGet=()=>{const v=localStorage.getItem('hidro-kunci');return v!==null&&KUNCI_OPSI.includes(+v)?+v:null};
const kunciSet=v=>{if(v===null||v===''||!KUNCI_OPSI.includes(+v))localStorage.removeItem('hidro-kunci');else localStorage.setItem('hidro-kunci',String(+v));return kunciGet()};
const batasPergi=()=>{const k=kunciGet();return k===0?Infinity:k?k*1000:(webLebar()?LOCK_WEB:LOCK_APK)};
// diam di layar yang terbuka (website saja): bawaan 15 menit di layar lebar; pilihan pengguna minimal 5 menit
const batasDiam=()=>{const k=kunciGet();return k===0?Infinity:k?Math.max(k*1000,LOCK_WEB):(webLebar()?IDLE_MS:Infinity)};
// Membuka pemilih berkas, lembar bagikan, atau dialog sidik jari juga menyembunyikan aplikasi; itu bukan "ditinggal".
let skipUntil=0;const noLock=()=>{skipUntil=Date.now()+5*60*1000};window.HidroNoLock=noLock;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('input[type=file],label:has(input[type=file])'))noLock()},true);
// Ingat kata sandi: kata sandi TIDAK disimpan. Sesi login Firebase memang sudah tersimpan,
// jadi saat aplikasi terkunci cukup ketuk Buka. Penanda hanya berlaku untuk akun ini di HP ini.
const sandiOn=u=>!!(u&&localStorage.getItem('hidro-sandi')===u.uid);
function sandiSet(u,v){if(!u)return;if(v){localStorage.setItem('hidro-sandi',u.uid);localStorage.removeItem('hidro-sandi-tolak')}else{if(localStorage.getItem('hidro-sandi')===u.uid)localStorage.removeItem('hidro-sandi');localStorage.setItem('hidro-sandi-tolak','1')}}
const bioOn=u=>!!(u&&BIO&&localStorage.getItem('hidro-bio')===u.uid);
async function bioAvail(){if(!BIO)return false;try{const r=await BIO.checkBiometry();return !!(r&&(r.isAvailable||r.deviceIsSecure))}catch(_){return false}}
// Pengecualian kunci hanya selama dialog sistem terbuka; setelah selesai, ditinggal >10 dtk kembali mengunci.
const noLockSelesai=()=>setTimeout(()=>{skipUntil=0},1500);
async function bioAuth(){noLock();try{await BIO.internalAuthenticate({reason:T('Buka Hidrologi Nusantara'),androidTitle:T('Hidrologi Nusantara'),androidSubtitle:T('Verifikasi sidik jari untuk membuka'),cancelTitle:T('Batal'),allowDeviceCredential:true,androidConfirmationRequired:false})}finally{noLockSelesai()}}
function lockShow(u){const b=document.getElementById('gbody');if(!b)return;
 // dialog modal tampil di lapisan paling atas (di atas layar kunci): tutup dulu, buka lagi setelah kunci dibuka
 document.querySelectorAll('dialog[open]').forEach(d=>{if(d.id!=='cldlg')dlgTutup.push(d);d.close()});
 document.documentElement.classList.add('locked');unlocked=false;sessionStorage.removeItem(SESI);
 const ingat=sandiOn(u),bio=bioOn(u); // sidik jari aktif selalu ditawarkan; Ingat kata sandi tetap memberi tombol Buka
 b.innerHTML=`<div class="glock">${(()=>{const pf=profLocal(u)||{};return `<div class="gava">${pf.foto?`<img src="${esc(pf.foto)}" alt="">`:esc(((pf.nama||u.displayName||u.email||'?')[0]).toUpperCase())}</div><b>${esc(pf.nama||u.displayName||u.email)}</b>${pf.nama||u.displayName?`<small class="glem">${esc(u.email)}</small>`:''}`})()}<span class="glsub">${T('Aplikasi terkunci')}</span>
 ${bio?`<button type="button" class="gbio" data-g="bio" aria-label="${T('Buka dengan sidik jari')}"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M12 11v4M8.5 8.5A5 5 0 0 1 17 12v1M7 12c0 3 .7 5 2 7M17 16c-.4 1.6-1 2.8-1.8 4M12 7a5 5 0 0 0-5 5M4.5 9A8.5 8.5 0 0 1 19.5 9M12 15c0 2-.4 3.5-1.2 5"/></svg><span>${T('Ketuk untuk sidik jari')}</span></button>`:''}
 ${ingat?`${bio?`<span class="gor">${T('atau')}</span>`:''}<button type="button" class="gbtn" data-g="buka">${T('Buka')}</button>`:gSaja(u)?`${bio?`<span class="gor">${T('atau')}</span>`:''}<button type="button" class="ggo" data-g="gbuka">${G_LOGO}<span>${T('Buka dengan Google')}</span></button>`:`<form id="glkf" class="glkf${bio?' alt':''}" novalidate>${bio?`<span class="gor">${T('atau')}</span>`:''}<label>${T('Kata sandi')}<span class="gpw"><input id="glpw" type="password" autocomplete="current-password" placeholder="${T('kata sandi')}"><button type="button" data-g="eye2">${T('Lihat')}</button></span></label><label class="gck"><input type="checkbox" id="glsandi" ${localStorage.getItem('hidro-sandi-tolak')?'':'checked'}> ${T('Ingat kata sandi')}<small class="gnote">${T('Saat aplikasi terkunci, cukup ketuk Buka tanpa mengetik kata sandi.')}</small></label><button class="gbtn" id="glsub">${T('Buka')}</button></form>`}
 <button type="button" class="glink" data-g="other">${T('Masuk dengan akun lain')}</button><div id="gmsg" class="gmsg" role="status"></div></div>`;
 if(bio)setTimeout(tryBio,350)}
document.addEventListener('submit',async e=>{if(e.target.id!=='glkf')return;e.preventDefault();const pw=document.getElementById('glpw').value,btn=document.getElementById('glsub');if(!pw)return gmsg(T('Kata sandi belum diisi.'));
 btn.disabled=true;gmsg(T('Memeriksa…'),1);fresh=true;bioOffer=true;try{await signInWithEmailAndPassword(auth,user.email,pw);sandiSet(user,!!(document.getElementById('glsandi')||{}).checked);kvSimpan(user,pw);fresh=false;opened();offerBio(user)}
 catch(err){fresh=false;bioOffer=false;
  if(err&&err.code==='auth/network-request-failed'){try{const c=await kvCocok(user,pw);if(c){opened();return}if(c===false)err={code:'auth/wrong-password'}}catch(e2){err=e2}}
  gmsg(msg(err))}finally{btn.disabled=false}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#gate [data-g="eye2"]');if(!b)return;const i=document.getElementById('glpw');i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?T('Lihat'):T('Sembunyi')});
// Pembanding sandi lokal agar layar kunci bisa dibuka saat luring. Yang disimpan hanya hash PBKDF2-SHA256
// (garam acak, 150.000 putaran), bukan kata sandinya. Dipakai hanya bila server tidak bisa dihubungi.
const KV=uid=>'hidro-kv-'+uid,kb64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
async function kvHash(pw,garam){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
 return kb64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(garam),c=>c.charCodeAt(0)),iterations:150000},k,256))}
async function kvSimpan(u,pw){try{if(!u||!crypto.subtle)return;const g=kb64(crypto.getRandomValues(new Uint8Array(16)));localStorage.setItem(KV(u.uid),JSON.stringify({g,h:await kvHash(pw,g)}))}catch(_){}}
async function kvCocok(u,pw){const x=JSON.parse(localStorage.getItem(KV(u.uid))||'null');if(!x)return null;
 const gl=+sessionStorage.getItem('hidro-kv-gagal')||0;if(gl>=5&&Date.now()-(+sessionStorage.getItem('hidro-kv-at')||0)<30000)throw {code:'auth/too-many-requests'};
 const ok=(await kvHash(pw,x.g))===x.h;sessionStorage.setItem('hidro-kv-gagal',ok?0:gl+1);sessionStorage.setItem('hidro-kv-at',Date.now());return ok}
async function tryBio(){try{await bioAuth();opened()}catch(e){const m=document.getElementById('gmsg');if(m)m.textContent=String((e&&e.code)||'').includes('Cancel')||String(e&&e.message).includes('Cancel')?T('Dibatalkan. Ketuk tombol untuk mencoba lagi.'):T('Sidik jari tidak dikenali. Coba lagi.')}}
let bioTunda=false;
async function offerBio(u){if(!bioOffer||!BIO||bioOn(u)||localStorage.getItem('hidro-bio-tolak')===u.uid)return;
 // masih di layar verifikasi/lengkapi profil: tawarkan setelah aplikasi terbuka
 if(document.documentElement.classList.contains('locked')){bioTunda=true;return}bioOffer=false;if(!(await bioAvail()))return;
 dlg(`<form method="dialog" class="clf"><h2>${T('Buka dengan sidik jari?')}</h2><p class="pjs">${T('Lain kali aplikasi dibuka cukup dengan sidik jari, tanpa mengetik kata sandi. Bisa dimatikan di Setelan.')}</p>
 <div class="pjft"><button type="button" class="btn" data-cl="bio-no">${T('Tidak')}</button><button type="button" class="btn fnx" data-cl="bio-yes">${T('Aktifkan')}</button></div></form>`)}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-g="bio"],[data-g="buka"],[data-g="other"],[data-cl^="bio-"]');if(!b)return;const a=b.dataset.g||b.dataset.cl;
 if(a==='bio')return tryBio();
 if(a==='buka')return opened();
 if(a==='other'){localStorage.removeItem('hidro-bio');localStorage.removeItem('hidro-sandi');unlocked=false;waCekUid=null;blokCekUid=null;blokData=null;document.documentElement.classList.remove('verif');await gLepas();await signOut(auth);return}
 const d=document.getElementById('cldlg');
 if(a==='bio-yes'){try{await bioAuth();localStorage.setItem('hidro-bio',user.uid);try{await setPersistence(auth,browserLocalPersistence)}catch(_){}unlocked=true;if(d)d.close()}catch(_){const m=d&&d.querySelector('.pjs');if(m)m.textContent=T('Verifikasi gagal atau dibatalkan. Coba lagi.')}return}
 if(a==='bio-no'){localStorage.setItem('hidro-bio-tolak',user.uid);if(d)d.close();return}
 if(a==='bio-off'){localStorage.removeItem('hidro-bio');menuDlg();return}
 if(a==='bio-on'){localStorage.removeItem('hidro-bio-tolak');bioOffer=true;offerBio(user);return}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();return}if(document.documentElement.classList.contains('verif')){hiddenAt=0;cekVerif(1);return}const away=hiddenAt?Date.now()-hiddenAt:0,skip=hiddenAt<skipUntil&&away<5*60*1000;hiddenAt=0;skipUntil=0;if(user&&!skip&&away>batasPergi())lockShow(user)});
if(!isNative){let aktif=Date.now();['pointerdown','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{aktif=Date.now()},{passive:true,capture:true}));
 setInterval(()=>{if(user&&unlocked&&!document.hidden&&Date.now()-aktif>batasDiam()&&Date.now()>skipUntil){aktif=Date.now();lockShow(user)}},30*1000)}
document.addEventListener('hidro-bar',render);
document.addEventListener('hidro-proyek-tersimpan',e=>queuePush(e.detail.id));
window.addEventListener('online',()=>{if(pend.size)flush()});

if(CFG&&P){try{const app=initializeApp(CFG);
 // Firebase App Check (gratis): hanya aplikasi ini (website resmi dan APK) yang boleh memakai kuota Firestore/Auth.
 // Aktif bila window.HIDRO_APPCHECK.siteKey diisi (firebase-config.js). Penegakan dinyalakan terpisah di Firebase Console.
 const AC=window.HIDRO_APPCHECK;if(AC&&AC.siteKey&&!CFG.emulator){try{if(AC.debug)self.FIREBASE_APPCHECK_DEBUG_TOKEN=AC.debug;initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(AC.siteKey),isTokenAutoRefreshEnabled:true})}catch(e){console.warn('App Check',e)}}
 auth=getAuth(app);db=getFirestore(app);
 if(CFG.emulator){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)} // hanya untuk uji lokal
 onAuthStateChanged(auth,u=>{
  // "Ingat saya" mati: sesi hanya boleh hidup selama aplikasi terbuka. Sisa sesi tersimpan permanen (mis. dari login lama) dibuang.
  if(u&&!fresh&&localStorage.getItem('hidro-ingat')==='0'&&!bioOn(u)&&!Object.keys(sessionStorage).some(k=>k.startsWith('firebase:authUser:'))){signOut(auth);return}
  const was=user&&user.uid;user=u;prof=null;if((u&&u.uid)!==was)sinkronOk=false;if(u)profLoad();render();document.dispatchEvent(new Event('hidro-akun'));if(u){if(fresh){fresh=false;toHome=true;opened();offerBio(u)}else if(unlocked||!cold&&sessionStorage.getItem(SESI))opened();else{toHome=cold;lockShow(u)}if(u.uid!==was)syncAll()}else{if(was)gMode='in';gateShow()}})}
 catch(e){console.error(e);gateHide();say(T('Firebase gagal dimulai: {e}',{e:e.message}))}}
else gateHide();
render();
// ---------- profil pengguna (nama + foto + nomor WhatsApp) ----------
// Nomor WhatsApp hanya disimpan di users/{uid}: aturan Firestore membatasi dokumen ini
// untuk pemiliknya dan superadmin (admin/{uid}, dibuat dari Console), dan nomor tidak pernah ikut ke publikasi, tim, atau chat.
// Disimpan dalam bentuk +62…; 08… otomatis diubah ke +628…
function normWa(v){let d=String(v||'').replace(/[\s().-]/g,'');if(/^0\d/.test(d))d='+62'+d.slice(1);else if(/^62\d/.test(d))d='+'+d;return /^\+[1-9]\d{8,14}$/.test(d)?d:''}
// Disimpan di dokumen users/{uid} (Firestore, paket Spark; Cloud Storage tidak dipakai).
// Foto sudah dikompres di perangkat (persegi 320 px, JPEG, sekitar 20–40 KB) sebelum diunggah.
// Salinan lokal dipakai untuk layar kunci dan saat luring.
let prof=null;const PK=uid=>'hidro-profil-'+uid;
const profLocal=u=>{try{return JSON.parse(localStorage.getItem(PK(u.uid))||'null')}catch(_){return null}};
const profEmit=()=>document.dispatchEvent(new Event('hidro-profil'));
async function profLoad(){if(!user)return null;const u=user;prof=profLocal(u)||{nama:u.displayName||'',foto:''};profEmit();
 try{const d=await getDoc(doc(db,'users',u.uid));if(user!==u)return prof;pakai('dariServer',d.exists()?d.data().cloud:null);if(d.exists()){const x=d.data();prof={nama:x.nama||u.displayName||'',foto:x.foto||'',wa:x.wa||'',namaAt:+x.namaAt||0,namaLengkap:x.namaLengkap||'',jurusan:x.jurusan||'',univ:x.univ||'',angkatan:x.angkatan||''};localStorage.setItem(PK(u.uid),JSON.stringify(prof));profEmit();ppSimpan(prof,u);if(x.email!==u.email)setDoc(doc(db,'users',u.uid),{email:u.email||''},{merge:true}).catch(()=>{})}
  else setDoc(doc(db,'users',u.uid),{nama:prof.nama||'',email:u.email||'',dibuat:serverTimestamp()},{merge:true}).catch(()=>{})}catch(_){}return prof}
// Foto profil publik: versi kecil 96 px (±4 KB) di profilPublik/{uid}, dibaca pengguna lain di Ruang publikasi.
function fotoKecil(url){return new Promise(r=>{if(!url)return r('');const i=new Image();i.onload=()=>{try{const S=96,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),m=Math.min(i.width,i.height);x.drawImage(i,(i.width-m)/2,(i.height-m)/2,m,m,0,0,S,S);r(c.toDataURL('image/jpeg',.8))}catch(_){r('')}};i.onerror=()=>r('');i.src=url})}
const PPK=uid=>'hidro-pp-'+uid,ppSig=p=>String((p.nama||'')+'|'+(p.foto||'').length+'|'+(p.foto||'').slice(-24));
// ganti nama: namaAt = waktu server (aturan: nama baru maks 25 karakter, paling cepat 30 hari sejak ganti terakhir)
async function ppSimpan(p,u,ganti){if(!u||!db)return;const sig=ppSig(p);if(!ganti&&localStorage.getItem(PPK(u.uid))===sig)return;
 const d={nama:String(p.nama||'').slice(0,80),foto:await fotoKecil(p.foto||''),diubah:serverTimestamp()};if(ganti)d.namaAt=serverTimestamp();
 try{await setDoc(doc(db,'profilPublik',u.uid),d,{merge:true});localStorage.setItem(PPK(u.uid),sig)}catch(e){console.warn('profilPublik',e&&e.code);if(ganti)throw e&&e.code==='permission-denied'&&d.nama.length>12?new Error(T('nama lebih dari 12 karakter belum diterima server. Gunakan nama yang lebih pendek atau coba lagi nanti.')):e}}
// nama profil: maks 25 karakter (sama dengan firestore.rules), ganti 1x per 30 hari (nama pertama saat daftar tidak dihitung)
const NAMA_MAKS=25,NAMA_JEDA=30*864e5;
// potong nama paling panjang maks karakter tanpa membelah emoji atau huruf bertanda
function potongNama(n,maks){const s=String(n||'').trim();if(s.length<=maks)return s;
 const h=window.Intl&&Intl.Segmenter?[...new Intl.Segmenter().segment(s)].map(x=>x.segment):Array.from(s);let o='';for(const x of h){if(o&&o.length+x.length>maks)break;o+=x}return o}
const namaBebas=p=>{const t=+((p||{}).namaAt)||0;return t?t+NAMA_JEDA:0};
async function profSave(v,u){u=u||user;if(!u)throw new Error(T('Belum masuk.'));const lama=(user===u&&prof)||profLocal(u)||{};
 const ganti='nama' in v&&!v.baru&&!!lama.nama&&v.nama!==lama.nama&&v.namaGanti;
 if(ganti){if(String(v.nama).length>NAMA_MAKS)throw new Error(T('Nama profil maksimal 25 karakter.'));const b=namaBebas(lama);if(b>Date.now())throw new Error(T('Nama profil hanya bisa diganti sekali dalam 30 hari. Bisa diganti lagi mulai {t}.',{t:new Date(b).toLocaleDateString()}))}
 const p=Object.assign({nama:'',foto:''},lama,v);delete p.baru;delete p.namaGanti;if(ganti){p.namaAt=Date.now();await ppSimpan(p,u,true)}
 if(!u||user===u||!user)prof=p;localStorage.setItem(PK(u.uid),JSON.stringify(p));profEmit();
 if('nama' in v)try{await updateProfile(u,{displayName:p.nama})}catch(_){}
 await setDoc(doc(db,'users',u.uid),Object.assign({nama:p.nama||'',foto:p.foto||'',wa:p.wa||'',email:u.email||'',diubah:serverTimestamp()},'jurusan' in v?{jurusan:p.jurusan||'',univ:p.univ||'',angkatan:p.angkatan||''}:{},'namaLengkap' in v?{namaLengkap:p.namaLengkap||''}:{},v.baru?{dibuat:serverTimestamp()}:{},ganti?{namaAt:p.namaAt}:{}),{merge:true});if(!ganti)ppSimpan(p,u);return p}

// ---------- keluar akun dan hapus akun ----------
// dem = true: DEM tetap di perangkat ini, karena tidak ada salinannya di cloud; terpasang lagi saat akun masuk kembali (pull)
async function bersihLokal(uid,dem){for(const p of await P.list())if(p.owner===uid)await P.del(p.id,dem);
 localStorage.removeItem('hidro-proyek-aktif');localStorage.removeItem('hidro-bio');localStorage.removeItem('hidro-sandi');localStorage.removeItem(KV(uid));localStorage.removeItem(PK(uid));sessionStorage.removeItem(SESI)}
function bersihJejak(uid){Object.keys(localStorage).filter(k=>k.startsWith('hidro-')&&k.includes(uid)).forEach(k=>localStorage.removeItem(k))}
async function keluar(m){m=m||(()=>{});if(!user)return null;m(T('Menyimpan perubahan terakhir ke cloud…'));await flush();
 if(pend.size)return T('Masih ada perubahan yang belum terunggah. Periksa internet lalu coba lagi.');
 if(tahan.size)return T('{n} pekerjaan belum masuk cloud dan akan hilang bila Anda keluar. Minta izin admin, atau ekspor lalu hapus pekerjaan itu.',{n:tahan.size});
 await bersihLokal(user.uid,true);await gLepas();await signOut(auth);location.reload();return null}
async function hapusSemua(refs){for(let i=0;i<refs.length;i+=400){const b=writeBatch(db);refs.slice(i,i+400).forEach(r=>b.delete(r));await b.commit()}}
const refsDari=async q=>{const s=await getDocs(q),r=[];s.forEach(d=>r.push(d.ref));return r};
// Menghapus semua data milik akun, menyisakan catatan users/{uid} {nama,email,dibuat,dihapus} untuk admin, lalu menghapus akun login.
async function hapusAkun(sandi,m){m=m||(()=>{});const u=user;if(!u)throw new Error(T('Belum masuk.'));
 if(!navigator.onLine)throw new Error(T('Tidak ada koneksi internet.'));
 if(gSaja(u)){m(T('Konfirmasi dengan akun Google…'));const kr=await gKred();gSama(kr,u);if(kr)await reauthenticateWithCredential(u,kr);else await reauthenticateWithPopup(u,new GoogleAuthProvider())}
 else{m(T('Memeriksa kata sandi…'));await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,sandi))}
 const uid=u.uid;menghapus=true;clearTimeout(tPush);pend.clear();pakai('henti');
 try{
 m(T('Menghapus grup kerja…'));
 try{const s=await getDocs(query(collection(db,'tim'),where('anggota','array-contains',uid)));for(const d of s.docs)if(window.HidroBersama&&HidroBersama.hapus)await HidroBersama.hapus(d.id)}catch(e){console.warn('tim',e)}
 // undangan di aplikasi (Kirim ke…) yang dikirim akun ini dan yang ditujukan kepadanya
 try{if(window.HidroBersama&&HidroBersama.hapusAjakan)await HidroBersama.hapusAjakan();await hapusSemua(await refsDari(query(collection(db,'ajakan'),where('untuk','==',uid))))}catch(e){console.warn('ajakan',e)}
 m(T('Menghapus publikasi…'));
 try{const s=await getDocs(query(collection(db,'publik'),where('uid','==',uid)));for(const d of s.docs){for(const sub of ['komentar','reaksi','detail'])await hapusSemua(await refsDari(collection(db,'publik',d.id,sub)));await deleteDoc(d.ref)}}catch(e){console.warn('publik',e)}
 m(T('Menghapus chat…'));
 try{const s=await getDocs(query(collection(db,'dm'),where('anggota','array-contains',uid)));for(const d of s.docs)await hapusSemua(await refsDari(query(collection(db,'dm',d.id,'pesan'),where('uid','==',uid))))}catch(e){console.warn('dm',e)}
 try{await hapusSemua(await refsDari(query(collection(db,'ruang'),where('uid','==',uid))))}catch(e){console.warn('ruang',e)}
 try{await deleteDoc(doc(db,'skor',uid))}catch(_){}
 m(T('Menghapus pekerjaan dan berkas…'));
 const pj=await getDocs(collection(db,`users/${uid}/projects`));
 for(const d of pj.docs){await hapusSemua(await refsDari(collection(db,`users/${uid}/projects`,d.id,'chunks')));await deleteDoc(d.ref)}
 await hapusSemua(await refsDari(collection(db,`users/${uid}/dihapus`)));
 try{await deleteDoc(doc(db,'profilPublik',uid))}catch(_){}
 let lama={};try{const d=await getDoc(doc(db,'users',uid));if(d.exists())lama=d.data()}catch(_){}
 await setDoc(doc(db,'users',uid),Object.assign({nama:String(lama.nama||'').slice(0,80),email:u.email||'',dihapus:serverTimestamp()},lama.dibuat?{dibuat:lama.dibuat}:{}));
 m(T('Menghapus akun…'));
 await bersihLokal(uid);bersihJejak(uid);pend.clear();
 await deleteUser(u);await gLepas();location.reload()}catch(e){menghapus=false;throw e}}
window.HidroCloud={NAMA_MAKS,potongNama,belumMasuk,keadaanSinkron:()=>keadaan,profilWajib,profilLengkap,google:{saja:()=>gSaja(user)},keluar,hapusAkun,sandi:{on:()=>sandiOn(user),set:v=>{sandiSet(user,v);return sandiOn(user)}},kunci:{get:kunciGet,set:kunciSet,opsi:KUNCI_OPSI,web:!isNative,lebar:webLebar},syncAll,flush,user:()=>user,db:()=>db,pushKe,pull,hapusPotongan:(...a)=>hapusPotongan(db,...a),hapusSalinanPribadi,antre:queuePush,remove:removeRemote,bio:{ada:!!BIO,on:()=>bioOn(user),set:async v=>{if(!user)return false;if(!v){localStorage.removeItem('hidro-bio');return false}
  if(!(await bioAvail()))throw new Error(T('Sidik jari belum didaftarkan di pengaturan HP.'));await bioAuth();localStorage.setItem('hidro-bio',user.uid);localStorage.removeItem('hidro-bio-tolak');try{await setPersistence(auth,browserLocalPersistence)}catch(_){}unlocked=true;return true}},normWa,profil:()=>prof||(user?profLocal(user)||{nama:user.displayName||'',foto:''}:null),simpanProfil:v=>profSave(v),namaBebas:()=>namaBebas(prof),NAMA_MAKS,ppSync:()=>user&&prof?ppSimpan(prof,user):null};
