// ===== Kode redeem masa pakai =====
// kode/{KODE} {hari, sampai, aktif, oleh, at} dibuat superadmin dari Panel admin; satu kode berlaku untuk semua pengguna.
// Pengguna mengaktifkannya di Setelan > Kode redeem: satu transaksi menulis kode/{KODE}/pakai/{uid} dan izin/{uid},
// jadi satu akun hanya bisa memakai kode yang sama satu kali. Sisa masa pakai yang masih aktif ditambah, bukan diulang.
// Pemeriksaan sebenarnya ada di firestore.rules; berkas ini tampilan dan penulisannya.
import {doc,getDocs,setDoc,updateDoc,serverTimestamp,collection,query,orderBy,limit,getCountFromServer,runTransaction,Timestamp} from '../lib/firebase/firebase-firestore.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C().db(),me=()=>C()&&C().user&&C().user(),admin=()=>!!(window.HidroAdmin&&HidroAdmin.aktif());
const sheet=h=>window.HidroUI&&HidroUI.sheet&&HidroUI.sheet(h),el=i=>document.getElementById(i);
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC='<path d="M3.5 8.5v-2h17v2a3.5 3.5 0 0 0 0 7v2h-17v-2a3.5 3.5 0 0 0 0-7z"/><path d="M14 7v2M14 11v2M14 15v2"/>',CHEV='<path d="M9 6l6 6-6 6"/>';
const HARI=864e5,DAFTAR=30;
// tanpa 0, 1, I, L, O agar tidak tertukar saat diketik; 31^8 = 8,5 x 10^11 kemungkinan
const HURUF='ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function acak(){let s='';while(s.length<8)for(const b of crypto.getRandomValues(new Uint8Array(16)))if(b<248&&s.length<8)s+=HURUF[b%31];return s}
const tampil=k=>`HN-${k.slice(0,4)}-${k.slice(4)}`;
// "hn-7k4m-q2xp", "7K4M Q2XP" → 7K4MQ2XP; bentuk lain → ''
function baku(s){s=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(s.length===10&&s.startsWith('HN'))s=s.slice(2);return /^[A-HJKMNP-Z2-9]{8}$/.test(s)?s:''}
const lama=h=>{const p=HidroIzin.PILIHAN.find(x=>x[0]===h);return p?T(p[1]):T('{n} hari',{n:h})};
const tgl=t=>t&&t.toMillis?new Date(t.toMillis()).toLocaleDateString(L(),{day:'numeric',month:'short',year:'numeric'}):'';
const isoLokal=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const psn=(x,ok)=>{const m=el('kdmsg');if(m){m.className='pfmsg'+(ok?' ok':'');m.textContent=x}};
const baris=(a,b,s)=>`<button type="button" class="shi mi" data-kd="${a}"><i class="mic">${SVG(IC,20)}</i><span class="mtx"><b>${b}</b><span>${s}</span></span><i class="mch">${SVG(CHEV,18)}</i></button>`;

// ---------- pengguna: Setelan > Kode redeem ----------
const statusSaya=()=>{const x=window.HidroIzin&&HidroIzin.saya();return !x||x.bebas?'':HidroIzin.status(x)};
const menu=()=>me()&&!admin()?baris('isi',T('Kode redeem'),esc(statusSaya()||T('Tambah masa pakai + Pekerjaan baru'))):'';
const stIsi=()=>{const s=statusSaya(),e=el('kdst');if(!e)return;e.textContent=s?T('Masa pakai')+': '+s:'';e.classList.toggle('on',HidroIzin.habis(HidroIzin.saya())>Date.now())};
function isiSheet(){if(!me()||admin())return;
 sheet(`<h3 class="mhd">${T('Kode redeem')}</h3><form id="kdf" class="akx" autocomplete="off"><p id="kdst" class="aktx izst"></p>
 <label class="pfl">${T('Masukkan kode dari admin')}<input id="kdin" class="kdin" type="text" maxlength="20" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="HN-XXXX-XXXX"></label>
 <p class="aktx tsm">${T('Sisa masa pakai yang masih aktif ditambah. Satu akun hanya bisa memakai kode yang sama satu kali.')}</p>
 <div id="kdmsg" class="pfmsg" role="status"></div><button type="submit" class="pfsv" id="kdok">${T('Aktifkan kode')}</button></form>`);stIsi()}

class Tolak extends Error{}
const tukar=(k,uid,lanjut)=>runTransaction(db(),async tx=>{const rk=doc(db(),'kode',k),rp=doc(db(),'kode',k,'pakai',uid),ri=doc(db(),'izin',uid);
 const d=await tx.get(rk);if(!d.exists())throw new Tolak(T('Kode tidak ditemukan. Periksa lagi hurufnya.'));const x=d.data();
 if((await tx.get(rp)).exists())throw new Tolak(T('Kode ini sudah pernah dipakai di akun Anda.'));
 if(!x.aktif)throw new Tolak(T('Kode ini sudah dimatikan admin.'));
 const i=await tx.get(ri),z=i.exists()?i.data():null,on=lanjut(z);
 // masih aktif: waktu mulai tetap, lamanya bertambah; selain itu dihitung dari waktu server sekarang
 tx.set(rp,{at:serverTimestamp()});tx.set(ri,on?{hari:z.hari+x.hari,oleh:uid,at:z.at,kode:k}:{hari:x.hari,oleh:uid,at:serverTimestamp(),kode:k});
 return {hari:x.hari}},{maxAttempts:3});
async function aktifkan(){const u=me(),b=el('kdok'),k=baku((el('kdin')||{}).value);if(!u||!b||b.disabled)return;
 if(!k)return psn(T('Kode terdiri dari 8 huruf dan angka, contoh HN-7K4M-Q2XP.'));
 if(navigator.onLine===false)return psn(T('Tidak ada koneksi internet.'));
 b.disabled=true;psn(T('Memeriksa kode…'),1);const aktif=z=>!!z&&HidroIzin.habis(z)>Date.now();
 try{let r;try{r=await tukar(k,u.uid,aktif)}
  // jam HP yang meleset bisa salah menilai masa pakai masih aktif atau sudah habis: coba sekali lagi dengan penilaian sebaliknya
  catch(e){if(!e||e.code!=='permission-denied')throw e;r=await tukar(k,u.uid,z=>!!z&&!aktif(z))}
  await HidroIzin.periksa();stIsi();const i=el('kdin');if(i)i.value='';psn(T('Berhasil. Masa pakai bertambah {n}.',{n:lama(r.hari)}),1)}
 catch(e){psn(e instanceof Tolak?e.message:e&&e.code==='permission-denied'?T('Kode ini tidak bisa dipakai lagi atau sudah lewat batas akhirnya.'):T('Kode belum bisa diperiksa. Periksa koneksi lalu coba lagi.'))}
 const c=el('kdok');if(c)c.disabled=false}
document.addEventListener('submit',e=>{if(e.target.id!=='kdf')return;e.preventDefault();aktifkan()});
document.addEventListener('hidro-izin',stIsi);

// ---------- superadmin: Panel admin > Kode redeem ----------
const kartu=()=>`<div class="mgl kdkt">${baris('panel',T('Kode redeem'),T('Buat kode masa pakai untuk semua pengguna'))}</div>`;
let hari=30,baruKode='';
function panel(){if(!admin()||!window.HidroIzin)return;baruKode='';const n=new Date(),bt=new Date(n.getFullYear(),n.getMonth(),n.getDate()+30);
 sheet(`<h3 class="mhd">${T('Kode redeem')}</h3><div class="akx"><p class="aktx">${T('Satu kode bisa dipakai semua pengguna, masing-masing satu kali.')}</p>
 <div><b class="kdj">${T('Masa pakai')}</b><div class="izpl kdpl">${HidroIzin.PILIHAN.map(([h,t])=>`<button type="button" class="tbs${h===hari?' pri':''}" data-kd="hari" data-hari="${h}" aria-pressed="${h===hari}">${T(t)}</button>`).join('')}</div></div>
 <label class="pfl">${T('Batas akhir penukaran')}<input id="kdtg" type="date" min="${isoLokal(n)}" max="${isoLokal(new Date(n.getFullYear()+1,n.getMonth(),n.getDate()))}" value="${isoLokal(bt)}"></label>
 <button type="button" class="pfsv" data-kd="buat">${T('Buat kode redeem')}</button><div id="kdmsg" class="pfmsg" role="status"></div><div id="kdhs"></div>
 <div id="kddf"><div class="skl skh"><i></i><i></i></div></div><button type="button" class="akno" data-adm="buka">${T('Panel admin')}</button></div>`);daftar()}
const salinBtn=k=>`<button type="button" class="tbs" data-kd="salin" data-k="${k}">${T('Salin')}</button>`;
async function daftar(){let D;try{D=(await getDocs(query(collection(db(),'kode'),orderBy('at','desc'),limit(DAFTAR)))).docs}
 catch(e){const w=el('kddf');if(w)w.innerHTML=`<p class="tsm er">${e&&e.code==='permission-denied'?T('Kode belum bisa dibaca. Pastikan aturan Firestore terbaru sudah ditempel.'):T('Kode belum bisa diperiksa. Periksa koneksi lalu coba lagi.')}</p>`;return}
 const w=el('kddf');if(!w)return;if(!D.length){w.innerHTML=`<p class="tsm">${T('Belum ada kode.')}</p>`;return}
 w.innerHTML=D.map(d=>{const x=d.data(),k=esc(d.id),lewat=x.sampai.toMillis()<=Date.now(),on=x.aktif&&!lewat;
  return `<div class="kdr${on?'':' off'}"><span class="ttx"><b class="kdk">${tampil(k)}</b><small>${lama(x.hari)} · ${lewat?T('Berakhir {t}',{t:tgl(x.sampai)}):T('Berlaku sampai {t}',{t:tgl(x.sampai)})}</small>
  <small><span data-kdn="${k}">…</span>${x.aktif?'':' · '+T('Dimatikan')}</small></span><span class="kdb">${on?salinBtn(k):''}${lewat?'':`<button type="button" class="tbs" data-kd="${x.aktif?'mati':'nyala'}" data-k="${k}">${x.aktif?T('Matikan'):T('Nyalakan')}</button>`}</span></div>`}).join('');
 D.forEach(async d=>{let n='–';try{n=(await getCountFromServer(collection(db(),'kode',d.id,'pakai'))).data().count}catch(_){}const e=w.querySelector(`[data-kdn="${d.id}"]`);if(e)e.textContent=T('{n} akun memakai',{n})})}
async function buat(b){const v=(el('kdtg')||{}).value,p=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||''),s=p?new Date(+p[1],p[2]-1,+p[3],23,59,59):null;
 if(!s||s<=Date.now()||s>Date.now()+367*HARI)return psn(T('Pilih batas akhir dari hari ini sampai 1 tahun ke depan.'));
 if(navigator.onLine===false)return psn(T('Tidak ada koneksi internet.'));b.disabled=true;psn(T('Menyimpan…'),1);
 try{const k=acak();await setDoc(doc(db(),'kode',k),{hari,sampai:Timestamp.fromDate(s),aktif:true,oleh:me().uid,at:serverTimestamp()});baruKode=k;psn(T('Kode siap dibagikan.'),1);
  const h=el('kdhs');if(h)h.innerHTML=`<div class="kdbr"><b class="kdk">${tampil(k)}</b>${salinBtn(k)}</div>`;await daftar()}
 catch(e){psn(e&&e.code==='permission-denied'?T('Kode ditolak server. Pastikan aturan Firestore terbaru sudah ditempel.'):T('Gagal menyimpan. Periksa koneksi lalu coba lagi.'))}b.disabled=false}
async function ubah(k,aktif,b){if(navigator.onLine===false)return psn(T('Tidak ada koneksi internet.'));b.disabled=true;
 try{await updateDoc(doc(db(),'kode',k),{aktif});if(!aktif&&baruKode===k){const h=el('kdhs');if(h)h.innerHTML='';psn('')}await daftar()}catch(_){b.disabled=false;psn(T('Gagal menyimpan. Periksa koneksi lalu coba lagi.'))}}
async function salin(k,b){let ok=false;try{await navigator.clipboard.writeText(tampil(k));ok=true}catch(_){const t=document.createElement('textarea');t.value=tampil(k);b.after(t);t.select();try{ok=document.execCommand('copy')}catch(_){}t.remove()}
 b.textContent=ok?T('Tersalin'):T('Salin');if(ok)setTimeout(()=>{b.textContent=T('Salin')},2000)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-kd]');if(!b)return;const a=b.dataset.kd,k=b.dataset.k;
 if(a==='isi'){const p=el('pkunci');if(p)p.remove();return isiSheet()}if(a==='panel')return panel();if(a==='buat')return buat(b);if(a==='salin')return salin(k,b);if(a==='mati'||a==='nyala')return ubah(k,a==='nyala',b);
 if(a==='hari'){hari=+b.dataset.hari;document.querySelectorAll('.kdpl button').forEach(x=>{const on=x===b;x.classList.toggle('pri',on);x.setAttribute('aria-pressed',on)})}});

window.HidroKode={menu,kartu,baku};
