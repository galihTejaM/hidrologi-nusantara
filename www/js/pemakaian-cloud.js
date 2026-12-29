// ===== Pemakaian penyimpanan cloud (Firestore, batas gratis 1 GiB untuk semua pengguna) =====
// Angka penyimpanan resmi Google tidak bisa dibaca aplikasi di paket Spark (Cloud Monitoring API meminta penagihan aktif), jadi tiap akun
// mencatat perkiraan ukuran datanya sendiri di users/{uid}.cloud {b: byte, n: jumlah pekerjaan, at}; Panel admin menjumlahkannya.
// Yang dicatat hanya ukuran, bukan isi. Pekerjaan bersama dihitung pada akun pemiliknya. Tidak ada bacaan Firestore tambahan:
// ukurannya dari dokumen yang memang sudah dibaca saat sinkron (cloud.js, bersama.js) dan dari kiriman perangkat ini.
// Belum terhitung: chat, publikasi, dan akun yang belum membuka versi ini.
import {doc,setDoc,serverTimestamp} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,uidSaya=()=>{const u=C()&&C().user&&C().user();return u?u.uid:''};
const BATAS=1073741824,CHUNK=700000,LOKAL_MAKS=25*1024*1024; // CHUNK dan LOKAL_MAKS sama dengan cloud.js

// ---------- ukuran satu pekerjaan ----------
// Ukuran dokumen Firestore = nama + isi + 32 byte, ditambah dua entri indeks per isian yang teksnya dipotong 1500 byte
// (firebase.google.com/docs/firestore/storage-size). Tetapan di bawah = bagian selain isi, dihitung dengan rumus itu
// di tools/ukur/ukur_penyimpanan.js dan dibandingkan oleh tools/uji/uji_pemakaian_cloud.js.
const DOK=5895,POTONG=4214,META=2070;
const panjang=s=>new Blob([s]).size;
function ukuran(d){let b=DOK+panjang(typeof d.fields==='string'?d.fields:JSON.stringify(d.fields||{}));
 for(const x of [d.diskusi,d.hasil])if(x)b+=panjang(JSON.stringify(x));
 // d.lokal = {k:1}: berkas yang memang hanya di perangkat, tidak punya potongan di cloud
 // fileSig: "nama:ukuran:waktu" per berkas, dipisah "|"; berkas disimpan sebagai base64 (4/3 kali)
 for(const [k,s] of Object.entries(d.fileSig||{})){if((d.lokal||{})[k])continue;b+=META;for(const f of String(s).split('|')){const m=/:(\d+):\d+$/.exec(f);if(!m||+m[1]>LOKAL_MAKS)continue;
  const p=Math.ceil(+m[1]/3)*4;b+=p+POTONG*Math.max(1,Math.ceil(p/CHUNK))}}
 return b}

// ---------- catatan akun sendiri ----------
// isi: {alamat dokumen: byte}; server: nilai yang tersimpan di users/{uid} (undefined = belum terbaca, jangan menulis)
let akun='',isi=null,server,tTulis=0;
function henti(){clearTimeout(tTulis);akun='';isi=null;server=undefined}
const milik=()=>{const u=uidSaya();if(u!==akun){henti();akun=u}return !!u};
const punyaSaya=a=>!a.startsWith('tim/')||!!(window.HidroBersama&&HidroBersama.milikSaya(a.split('/')[1]));
function nanti(){clearTimeout(tTulis);tTulis=setTimeout(tulis,8000)}
async function tulis(){if(!milik()||!isi||server===undefined||navigator.onLine===false)return;
 const v=Object.values(isi),b=v.reduce((a,x)=>a+x,0),n=v.length;
 // selisih kecil tidak ditulis supaya jatah tulis harian tidak terpakai
 if(server&&server.n===n&&Math.abs(server.b-b)<Math.max(20480,.01*server.b))return;
 try{await setDoc(doc(C().db(),'users',akun),{cloud:{b,n,at:serverTimestamp()}},{merge:true});server={b,n}}catch(e){console.warn('pemakaian',e&&e.code)}}
// daftar lengkap dari sinkron: {alamat: data dokumen}
function semua(D){if(!milik())return;isi={};for(const [a,d] of Object.entries(D))isi[a]=ukuran(d);nanti()}
function catat(a,d){if(!milik()||!isi||!punyaSaya(a))return;isi[a]=ukuran(d);nanti()}
function lepas(a){if(!milik()||!isi||!(a in isi))return;delete isi[a];nanti()}
function dariServer(c){if(!milik())return;server=c&&typeof c.b==='number'?{b:c.b,n:+c.n||0}:null;if(isi)nanti()}

// ---------- Panel admin ----------
const angka=(x,d)=>x.toLocaleString(L(),{minimumFractionDigits:d,maximumFractionDigits:d});
function besar(b){const m=b/1048576;return m>=1024?angka(m/1024,2)+' GB':m>=.1||!b?angka(m,1)+' MB':angka(b/1024,0)+' KB'}
const persen=b=>{const p=b/BATAS*100;return p>0&&p<.1?'<'+angka(.1,1)+'%':angka(p,1)+'%'};
// nilai dari akun lain tidak dipercaya begitu saja: hanya bilangan wajar yang dijumlah
const sah=c=>c&&Number.isFinite(c.b)&&c.b>=0&&c.b<=BATAS;
// A = daftar akun Panel admin {nama, email, dihapus, cloud, foto: panjang foto profil}; null = sedang dimuat, false = gagal
function kartu(A){const pid=(window.HIDRO_FIREBASE||{}).projectId||'';
 const kepala=(p,k)=>`<div class="fbkh"><b>${T('Penyimpanan Firebase')}</b><b class="fbkp">${p}</b></div>${k}`;
 const kuota=`<a class="tbs fbkl" data-luar="1" target="_blank" rel="noopener noreferrer" href="https://console.firebase.google.com/project/${encodeURIComponent(pid)}/usage">${T('Lihat kuota Firebase')}</a>`;
 if(!A)return `<div class="fbkk">${kepala(A===null?'…':'–',A===null?'<div class="fbkb kos"></div>':`<p class="tsm">${T('Pemakaian belum bisa dimuat.')}</p>`)}${kuota}</div>`;
 const H=A.filter(a=>!a.dihapus).map(a=>({a,ada:!!sah(a.cloud),b:(sah(a.cloud)?a.cloud.b:0)+(a.foto||0)})),b=H.reduce((s,x)=>s+x.b,0),n=H.filter(x=>x.ada).length,p=b/BATAS*100;
 const top=H.filter(x=>x.ada&&x.b).sort((x,y)=>y.b-x.b).slice(0,5),kls=p>=90?' fbkm':p>=70?' fbkw':'';
 return `<div class="fbkk${kls}">${kepala(persen(b),`<div class="fbkb${b?'':' kos'}" role="progressbar" aria-label="${T('Penyimpanan Firebase')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100,p).toFixed(1)}" aria-valuetext="${persen(b)}"><i style="--p:${Math.min(100,p).toFixed(2)}"></i></div>`)}
 <p class="fbkt">${T('Perkiraan terpakai: {a} dari 1 GB',{a:besar(b)})}</p>${p>=70?`<p class="fbkt fbkg">${p>=90?T('Hampir penuh. Hapus pekerjaan besar yang tidak dipakai.'):T('Mulai penuh. Periksa akun terbesar.')}</p>`:''}
 <p class="tsm">${T('Terhitung {a} dari {b} akun. Akun lain terhitung setelah membuka versi terbaru.',{a:n,b:H.length})}</p>
 ${top.length?`<details class="fbkd"><summary>${T('Akun terbesar')}</summary><ol>${top.map(x=>`<li><span>${esc(x.a.nama||x.a.email||T('(tanpa nama)'))}<small>${T('{n} pekerjaan',{n:+x.a.cloud.n||0})}</small></span><b>${besar(x.b)}</b></li>`).join('')}</ol></details>`:''}${kuota}</div>`}

window.HidroPakai={ukuran,semua,catat,lepas,dariServer,henti,kartu,BATAS};
