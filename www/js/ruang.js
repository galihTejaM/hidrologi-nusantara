// ===== Ruang chat umum =====
// ruang/{id}: {uid, teks, at, admin?}. Semua pengguna yang masuk bisa membaca dan menulis (firestore.rules).
// Nama pengirim dibaca dari profilPublik/{uid} (nama profil maks 25 karakter, bukan email), tampil di atas setiap pesan
// (paling banyak 12 karakter, lihat pendek(); nama lengkapnya di profil pengirim, pesan pribadi, dan arsip).
// Tekan tahan 2 detik pada nama atau pesan orang lain: popup kecil "Lihat profil" dan "Pesan pribadi" (+ Bisukan / Hapus untuk admin).
// Pesan superadmin (admin: true, hanya bisa ditulis admin) bergelar "Admin" emas dengan bingkai pelangi.
// bisu/{uid} {sampai, alasan, oleh, at}: admin membisukan 2 jam – 7 hari; pengguna yang dibisukan tidak bisa mengirim.
// Batas 350 pesan: id pesan = slot n mod 350 dari ruangInfo/hitung, jadi pesan baru menimpa yang paling lama (transaksi).
// Pangkat: skor/{uid}.n = jumlah pesan yang pernah dikirim; ikon pangkat militer kecil di samping nama, sampai Veteran (1,5 juta).
// Profil hanya memakai data publik: profilPublik/{uid} (nama, foto) dan publikasi di publik/. Email hanya dibaca admin untuk export arsip; WA tidak pernah.
// Admin menghapus pesan orang lain: isi dikosongkan + dihapus (tampil "Pesan dihapus oleh admin."); arsip tetap utuh, ditandai dihapus.
// Kata kasar/jorok (KASAR, sama dengan rgKasar di firestore.rules) otomatis ditolak; pesan lama yang memuatnya disembunyikan.
import {doc,getDoc,getDocs,setDoc,deleteDoc,writeBatch,collection,query,where,orderBy,limit,startAfter,onSnapshot,serverTimestamp,Timestamp,runTransaction} from '../lib/firebase/firebase-firestore.js';
import {kirim as kirimBatas,MAKS} from './batas-kirim.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C().db(),me=()=>C()&&C().user&&C().user();
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ms=t=>t&&t.toMillis?t.toMillis():0;
const sheet=h=>window.HidroUI&&HidroUI.sheet&&HidroUI.sheet(h);
const adm=()=>!!(window.HidroAdmin&&HidroAdmin.aktif());
const TAHAN=2000,NMAX=12,SLOT=350;
// ---------- saringan kata kasar/jorok ----------
const KASAR='memek|mmek|kontol|kntl|jembut|jembud|cok|jancok|jancuk|dancok|dancuk|cuk|puki|pukimak|kimak|ngentot|ngentod|entot|entod|ngewe|colmek|coli|toket|pepek|peler|titit|itil|tempik|lonte|perek|sundal|jablay|bokep|bangsat|bajingan|asu'.split('|');
const ulang=w=>w.replace(/(.)\1+/g,'$1');
const KRE=new RegExp('^(di|nge|ng)?('+[...new Set(KASAR.concat(KASAR.map(ulang)))].join('|')+')(nya|mu|ku|lah|kah|in|an|i|lu)?$');
const LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','@':'a','$':'s','!':'i'};
function kasar(t){let x=String(t||'').toLowerCase().replace(/[0134578@$!]/g,c=>LEET[c]);
 // huruf yang dipisah-pisah (k o n t o l, k.o.n.t.o.l) disatukan dulu
 x=x.replace(/(?:^|[^a-z])((?:[a-z][\s.\-_*,+]+){2,}[a-z])(?=$|[^a-z])/g,(m,g)=>m[0]===g[0]?g.replace(/[^a-z]/g,''):m[0]+g.replace(/[^a-z]/g,''));
 return x.split(/[^a-z]+/).some(w=>w&&(KRE.test(w)||KRE.test(ulang(w))))}
const IKON={mahkota:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',profil:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',dm:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 hapus:'<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12"/>',bisu:'<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>',suara:'<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
 awas:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'};
function toast(m){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),4500)}
const awal=n=>esc(String(n||'?').trim()[0]||'?').toUpperCase();
// nama > 12 karakter: nama depan yang lazim disingkat (bila ada nama lain sesudahnya), lalu dipotong di akhir kata. Bila tidak ada
// kata utuh yang muat sesudah singkatan, atau kata pertamanya sendiri terlalu panjang, katanya dipotong dengan "…".
const SINGKAT=[[/^m(?:u|o|oe)(?:h|ch|kh)amm?[ae]d\s+/i,'M. '],[/^a(?:h|ch|kh)m[ae]d\s+/i,'A. '],[/^abd(?:u|oe)l\s+/i,'Abd. '],[/^sitt?i\s+/i,'St. '],
 [/^yohann?es\s+/i,'Yoh. '],[/^fran(?:s|c)is(?:k|c)us\s+/i,'Frans. '],[/^maria\s+/i,'Ma. '],[/^ida\s+bagus\s+/i,'I.B. '],[/^anak\s+agung\s+/i,'A.A. '],
 [/^i\s+gusti\s+/i,'I Gst. '],[/^(i\s+|ni\s+)?wayan\s+/i,'$1Wyn. '],[/^(i\s+|ni\s+)?nyoman\s+/i,'$1Nym. '],[/^raden\s+/i,'R. ']];
function pendek(n){let s=String(n||'').trim().replace(/\s+/g,' ');if(s.length<=NMAX)return s;
 let awal='';for(const [r,g] of SINGKAT){const m=s.match(r);if(m){awal=m[0].replace(r,g);s=s.slice(m[0].length);break}}
 if((awal+s).length<=NMAX)return awal+s;
 let o='';for(const k of s.split(' ')){const b=o?o+' '+k:k;if((awal+b).length>NMAX)break;o=b}
 return awal+(o||C().potongNama(s.split(' ')[0],NMAX-1-awal.length)+'…')}
const jam=t=>{const m=ms(t);if(!m)return T('mengirim…');const d=new Date(m),h=new Date();return d.toDateString()===h.toDateString()?d.toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(L(),{day:'numeric',month:'short'})+' '+d.toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'})};
const tglJam=m=>new Date(m).toLocaleString(L(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

// ---------- pangkat dari jumlah kontribusi pesan (urutan pangkat TNI AD, ditutup Veteran) ----------
// [ambang, nama, jenis lambang, jumlah]
const PANGKAT=[[1,'Prajurit Dua','gr',1],[10,'Prajurit Satu','gr',2],[25,'Prajurit Kepala','gr',3],
 [50,'Kopral Dua','v',1],[100,'Kopral Satu','v',2],[200,'Kopral Kepala','v',3],
 [350,'Sersan Dua','sv',1],[600,'Sersan Satu','sv',2],[1000,'Sersan Kepala','sv',3],[1600,'Sersan Mayor','sv',4],
 [2500,'Pembantu Letnan Dua','pl',1],[4000,'Pembantu Letnan Satu','pl',2],
 [6000,'Letnan Dua','bl',1],[9000,'Letnan Satu','bl',2],[14000,'Kapten','bl',3],
 [22000,'Mayor','ml',1],[35000,'Letnan Kolonel','ml',2],[55000,'Kolonel','ml',3],
 [90000,'Brigadir Jenderal','bt',1],[150000,'Mayor Jenderal','bt',2],[250000,'Letnan Jenderal','bt',3],[450000,'Jenderal','bt',4],
 [1500000,'Veteran','vt',1]];
const pangkat=n=>{let r=null;for(const p of PANGKAT)if(n>=p[0])r=p;return r};
const pangkatBerikut=n=>PANGKAT.find(p=>p[0]>n)||null;
const angka=n=>Number(n||0).toLocaleString(L());
// lambang 20×20: gr = balok miring prajurit, v = chevron kopral, sv = chevron + busur sersan, pl = balok perak bergaris,
// bl = balok emas perwira pertama, ml = melati perwira menengah, bt = bintang jenderal, vt = medali veteran
function lambang(p,uk){if(!p)return '';const [,nm,j,k]=p,w=uk||16;let g='';
 const bintang=(cx,cy,r)=>{let d='';for(let i=0;i<10;i++){const a=Math.PI/5*i-Math.PI/2,rr=i%2?r*.45:r;d+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(2)+' '+(cy+rr*Math.sin(a)).toFixed(2)}return `<path d="${d}Z"/>`};
 if(j!=='vt')g+=`<rect x=".5" y=".5" width="19" height="19" rx="4.5" fill="#3f4a2a" stroke="#1f2615" stroke-width=".8"/>`;
 if(j==='gr')for(let i=0;i<k;i++){const y=12.4-i*4.2;g+=`<path d="M4 ${y+2.6}L16 ${y-1}v2.6L4 ${y+5.2}z" fill="#f87171" stroke="#7f1d1d" stroke-width=".5"/>`}
 else if(j==='v'||j==='sv'){if(j==='sv')g+=`<path d="M3.5 6.2Q10 1 16.5 6.2" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>`;
  const t=j==='sv'?7.6:4;for(let i=0;i<k;i++){const y=t+i*(j==='sv'?2.9:4.2);g+=`<path d="M3.5 ${y}L10 ${y+4}L16.5 ${y}" fill="none" stroke="${j==='sv'?'#fbbf24':'#f87171'}" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>`}}
 else if(j==='pl'||j==='bl'){const n=k,wd=3.4,gap=1.8,x0=10-(n*wd+(n-1)*gap)/2;for(let i=0;i<n;i++){const x=x0+i*(wd+gap);g+=`<rect x="${x}" y="3" width="${wd}" height="14" rx="1" fill="${j==='pl'?'url(#rgPerak)':'url(#rgEmas)'}" stroke="${j==='pl'?'#64748b':'#92400e'}" stroke-width=".8"/>`+(j==='pl'?`<path d="M${x+wd/2} 5v10" stroke="#b91c1c" stroke-width="1"/>`:'')}}
 else if(j==='ml'){const pos=k===1?[[10,10]]:k===2?[[6,10],[14,10]]:[[10,5.5],[5.5,13.5],[14.5,13.5]],r=k===1?6:4.2;pos.forEach(([x,y])=>{for(let i=0;i<5;i++){const a=Math.PI*2/5*i-Math.PI/2;g+=`<circle cx="${(x+r*.55*Math.cos(a)).toFixed(2)}" cy="${(y+r*.55*Math.sin(a)).toFixed(2)}" r="${(r*.42).toFixed(2)}" fill="url(#rgEmas)" stroke="#92400e" stroke-width=".5"/>`}g+=`<circle cx="${x}" cy="${y}" r="${(r*.25).toFixed(2)}" fill="#fff7d6"/>`})}
 else if(j==='bt'){const pos=k===1?[[10,10,7]]:k===2?[[5.6,10,4.6],[14.4,10,4.6]]:k===3?[[10,5.2,4],[5.2,14,4],[14.8,14,4]]:[[5.4,5.4,4],[14.6,5.4,4],[5.4,14.6,4],[14.6,14.6,4]];g+=`<g fill="url(#rgEmas)" stroke="#92400e" stroke-width=".6">${pos.map(([x,y,r])=>bintang(x,y,r)).join('')}</g>`}
 else if(j==='vt')g+=`<path d="M6 1h3l1 5 1-5h3l-2.5 7h-3z" fill="url(#rgPelangi)"/><circle cx="10" cy="13" r="6" fill="url(#rgEmas)" stroke="#92400e" stroke-width=".8"/><g fill="#fff7d6" stroke="#92400e" stroke-width=".4">${bintang(10,13,3.6)}</g>`;
 return `<svg class="rpk" viewBox="0 0 20 20" width="${w}" height="${w}" role="img" aria-label="${esc(T('Pangkat'))}: ${esc(T(nm))}"><title>${esc(T(nm))}</title>${g}</svg>`}
// gradasi dipakai semua lambang (sekali di dokumen)
function pasangGradasi(){if(document.getElementById('rgDefs'))return;const d=document.createElement('div');d.id='rgDefs';d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
 d.innerHTML='<svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="rgEmas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient><linearGradient id="rgPerak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#94a3b8"/></linearGradient><linearGradient id="rgPelangi" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f472b6"/><stop offset=".25" stop-color="#facc15"/><stop offset=".5" stop-color="#4ade80"/><stop offset=".75" stop-color="#60a5fa"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs></svg>';document.body.appendChild(d)}
const SK={};
const skorDari=uid=>SK[uid]||0;

// ---------- profil publik (nama + foto) per pengguna, sekali baca per sesi ----------
const PP={},PPjalan={};
const namaPenuh=(uid,r)=>String((PP[uid]&&PP[uid].nama)||(r&&r.nama)||(me()&&uid===me().uid&&((C().profil()||{}).nama))||T('Pengguna')).trim();
const namaDari=(uid,r)=>pendek(namaPenuh(uid,r));
async function muatPP(uids){const baru=uids.filter(u=>u&&!(u in PP)&&!PPjalan[u]);if(!baru.length)return;
 await Promise.all(baru.map(async u=>{PPjalan[u]=1;const [a,b]=await Promise.all([getDoc(doc(db(),'profilPublik',u)).catch(()=>null),getDoc(doc(db(),'skor',u)).catch(()=>null)]);
  PP[u]=a&&a.exists()?a.data():{};if(!(u in SK)||b&&b.exists())SK[u]=Math.max(SK[u]||0,b&&b.exists()?+b.data().n||0:0);delete PPjalan[u]}));
 document.querySelectorAll('[data-rpk]').forEach(e=>{e.innerHTML=lambang(pangkat(skorDari(e.dataset.rpk)))});
 document.querySelectorAll('[data-rnu]').forEach(e=>{const u=e.dataset.rnu;if(PP[u]){const t=e.querySelector('.rnt');if(t)t.textContent=namaDari(u,PESAN[e.dataset.rm])}});
 document.querySelectorAll('[data-rav]').forEach(e=>{const f=PP[e.dataset.rav]&&PP[e.dataset.rav].foto;if(f&&!e.querySelector('img'))e.innerHTML=`<img src="${esc(f)}" alt="">`})}
const av=(uid,nm)=>{const f=PP[uid]&&PP[uid].foto;return `<span class="tav" data-rav="${esc(uid||'')}">${f?`<img src="${esc(f)}" alt="">`:awal(nm)}</span>`};

let un=null,unBisu=null,PESAN={},renderAt=0,tahan=null,BISU=null,tBisu=0;
const sh=()=>document.getElementById('sheet');
const terbuka=()=>{const s=sh();return !!(s&&s.classList.contains('on')&&s.dataset.dmv==='ruang')};
function henti(){if(un){un();un=null}if(unBisu){unBisu();unBisu=null}clearTimeout(tBisu)}

// ---------- status bisu akun sendiri ----------
const bisuAktif=()=>!!(BISU&&BISU.sampai>Date.now());
function bisuTampil(){const f=document.getElementById('rgf'),n=document.getElementById('rgbisu');if(!f||!n)return;const on=bisuAktif();f.hidden=on;n.hidden=!on;
 if(on){n.innerHTML=`${SVG(IKON.bisu,18)}<span>${T('Anda dibisukan admin sampai {t}.',{t:tglJam(BISU.sampai)})}${BISU.alasan?` <b>${T('Alasan')}: ${esc(T(BISU.alasan))}</b>`:''}</span>`;clearTimeout(tBisu);tBisu=setTimeout(bisuTampil,Math.min(BISU.sampai-Date.now()+500,2147e6))}}

function buka(){if(!me())return toast(T('Masuk ke akun dulu.'));henti();pasangGradasi();for(const k in SK)delete SK[k];for(const k in PP)delete PP[k];try{C().ppSync&&C().ppSync()}catch(_){}
 sheet(`<div class="dmh rgh"><span class="rgi">${SVG('<path d="M3 6h12v8H8l-5 4z"/><path d="M9 17h7l5 4V10h-4"/>',20)}</span><span><b>${T('Ruang chat')}</b>${adm()?`<button type="button" class="tbs rgab" data-rga="1">${SVG('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',16)}${T('Arsip')}</button>`:''}<small>${T('Terbuka untuk semua pengguna. Tekan tahan 2 detik pada nama atau pesan orang lain untuk melihat profil atau mengirim pesan pribadi.')}</small></span></div>
 <p class="rgwarn">${SVG(IKON.awas,15)}<span>${T('Dilarang menulis SARA, drama China, provokasi, politik, atau sarkasme.')} ${T('Pesan berisi kata kasar/jorok terhapus otomatis.')} <b>${T('Dilarang keras mempromosikan judol, pinjol, dan promosi terselubung.')}</b> ${T('Pelanggar dapat dibisukan admin 2 jam sampai 7 hari.')}</span></p>
 <div id="rgl" class="tcl rcl" aria-live="polite"><p class="tsm">${T('Memuat…')}</p></div>
 <p id="rgbisu" class="rgbisu" role="status" hidden></p>
 <form id="rgf" class="tcf"><textarea id="rgt" rows="1" maxlength="1000" placeholder="${T('Tulis pesan…')}" aria-label="${T('Tulis pesan…')}"></textarea><button class="tsend" aria-label="${T('Kirim')}">${SVG('<path d="M4 12l16-8-6 16-3-7z"/>',20)}</button></form>`);
 const s=sh();s.dataset.dmv='ruang';
 unBisu=onSnapshot(doc(db(),'bisu',me().uid),d=>{BISU=d.exists()?{sampai:ms(d.data().sampai),alasan:d.data().alasan||''}:null;bisuTampil()},()=>{});
 un=onSnapshot(query(collection(db(),'ruang'),orderBy('at','desc'),limit(60)),q=>{const el=document.getElementById('rgl');if(!el||!terbuka())return henti();
  const bawah=el.scrollHeight-el.scrollTop-el.clientHeight<80;
  PESAN={};const rows=[];q.forEach(x=>{const d=Object.assign({id:x.id},x.data());PESAN[x.id]=d;rows.push(d)});rows.reverse();
  el.innerHTML=rows.length?rows.map((r,i)=>{const mine=r.uid===me().uid,lanjut=i>0&&rows[i-1].uid===r.uid&&!!rows[i-1].admin===!!r.admin,a=!!r.admin,nm=namaDari(r.uid,r);
   const nama=`<button type="button" class="rnm${a?' adm':''}" data-rm="${esc(r.id)}" data-rnu="${esc(r.uid)}" aria-haspopup="menu"><span class="rnt">${esc(nm)}</span><span class="rpkw" data-rpk="${esc(r.uid)}">${lambang(pangkat(skorDari(r.uid)))}</span>${a?`<span class="radm">${SVG(IKON.mahkota,12)}${T('Admin')}</span>`:''}</button>`;
   return `<div class="rmw${mine?' me':''}${lanjut?' lj':''}">${mine?'':lanjut?'<span class="rav0"></span>':av(r.uid,nm)}<div class="rmc">${nama}<div class="tm rm${mine?' me':''}${a?' adm':''}${r.dihapus||kasar(r.teks)?' del':''}" data-rm="${esc(r.id)}" tabindex="0" aria-haspopup="menu">${r.dihapus?`<p class="rdel">${SVG(IKON.hapus,14)}${T('Pesan dihapus oleh admin.')}</p>`:kasar(r.teks)?`<p class="rdel">${SVG(IKON.awas,14)}${T('Pesan disembunyikan: berisi kata tidak pantas.')}</p>`:`<p>${esc(r.teks).replace(/\n/g,'<br>')}</p>`}<small>${jam(r.at)}</small></div></div></div>`}).join('')
   :`<p class="tsm">${T('Belum ada pesan. Jadilah yang pertama menyapa.')}</p>`;
  renderAt=performance.now();
  // pesan baru masuk saat jari sedang menahan: tandai lagi elemen yang sama (elemen lama sudah diganti)
  if(tahan){const n=el.querySelector(`.${tahan.el.classList.contains('rnm')?'rnm':'rm'}[data-rm="${CSS.escape(tahan.el.dataset.rm)}"]`);if(n){n.classList.add('tahan');tahan.el=n}else batal()}
  if(bawah||!el.dataset.awal){el.scrollTop=el.scrollHeight;el.dataset.awal='1'}
  muatPP([...new Set(rows.map(r=>r.uid))])},
  e=>{const el=document.getElementById('rgl');if(el)el.innerHTML='<p class="tsm">'+T('Pesan tidak bisa dimuat.')+(e&&e.code?' ('+esc(e.code)+')':'')+'</p>'})}

document.addEventListener('submit',async e=>{if(e.target.id!=='rgf')return;e.preventDefault();if(bisuAktif())return bisuTampil();const ta=document.getElementById('rgt'),teks=ta.value.trim().slice(0,1000);if(!teks)return;const u=me();ta.value='';
 if(kasar(teks)){toast(T('Pesan dihapus otomatis: berisi kata kasar/jorok.'));return}
 const el=document.getElementById('rgl');if(el)setTimeout(()=>{el.scrollTop=el.scrollHeight},60);
 try{let k=0;await kirimBatas(db(),u.uid,async(tx,laju)=>{const ir=doc(db(),'ruangInfo','hitung'),sr=doc(db(),'skor',u.uid);const i=await tx.get(ir),sk=await tx.get(sr);laju();
   const n=i.exists()?+i.data().n||0:0;k=(sk.exists()?+sk.data().n||0:0)+1;
   const ex=adm()?{admin:true}:{};
   tx.set(doc(db(),'ruang',String(n%SLOT)),Object.assign({uid:u.uid,teks,at:serverTimestamp()},ex));tx.set(ir,{n:n+1});tx.set(sr,{n:k});
   tx.set(doc(collection(db(),'arsip')),Object.assign({uid:u.uid,nama:String((C().profil()||{}).nama||'').slice(0,80),teks,at:serverTimestamp()},ex))});
  bersihArsip();
  const naik=pangkat(k),lama=pangkat(k-1);SK[u.uid]=k;document.querySelectorAll(`[data-rpk="${CSS.escape(u.uid)}"]`).forEach(e=>e.innerHTML=lambang(naik));
  if(naik&&naik!==lama)toast(T('Selamat! Pangkat Anda naik menjadi {p}.',{p:T(naik[1])}))}
 catch(err){ta.value=teks;toast(err.code==='batas-harian'?T('Batas {n} pesan per hari sudah tercapai. Coba lagi besok.',{n:MAKS}):T('Pesan gagal terkirim: {e}',{e:err.code||err.message}))}});
document.addEventListener('keydown',e=>{if(e.target.id==='rgt'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();document.getElementById('rgf').requestSubmit()}});

// ---------- arsip 30 hari (khusus admin) ----------
const HARI=864e5,SIMPAN=30*HARI;
// arsip lebih dari 30 hari dihapus sendiri sedikit demi sedikit setiap ada pesan terkirim (tanpa Cloud Functions)
async function bersihArsip(){try{const u=C().user&&C().user();if(!u)return;const batas=Date.now()-SIMPAN-3600e3;
 // hanya arsip milik sendiri (aturan list arsip); disaring umur di perangkat agar tidak perlu indeks gabungan
 const s=await getDocs(query(collection(db(),'arsip'),where('uid','==',u.uid),limit(50)));await Promise.all(s.docs.filter(d=>{const t=d.data().at;return t&&t.toMillis&&t.toMillis()<batas}).slice(0,10).map(d=>deleteDoc(d.ref).catch(()=>{})))}catch(_){}}
const tgl0=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x.getTime()};
const isoTgl=m=>{const d=new Date(m);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let ARH=tgl0(Date.now());
function arsipBuka(){if(!adm())return;tutup('rarsip');const p=document.createElement('div');p.id='rarsip';
 const mn=tgl0(Date.now()-SIMPAN+HARI),mx=tgl0(Date.now());if(ARH<mn||ARH>mx)ARH=mx;
 p.innerHTML=`<div class="rpbg" data-ra="tutup"></div><div class="rpc rac" role="dialog" aria-modal="true" aria-labelledby="raj">
  <div class="rbh rah">${SVG('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',22)}<b id="raj">${T('Arsip Ruang chat')}</b><button type="button" class="rpx" data-ra="tutup" aria-label="${T('Tutup')}">${SVG('<path d="M6 6l12 12M18 6L6 18"/>',18)}</button></div>
  <p class="tsm rainfo">${T('Semua pesan 30 hari terakhir, termasuk yang sudah terhapus atau tertimpa. Arsip lebih dari 30 hari terhapus sendiri.')}</p>
  <div class="rabar"><button type="button" class="tbs" data-ra="mundur" aria-label="${T('Hari sebelumnya')}">${SVG('<path d="M15 18l-6-6 6-6"/>',18)}</button>
   <input type="date" id="ratgl" min="${isoTgl(mn)}" max="${isoTgl(mx)}" value="${isoTgl(ARH)}" aria-label="${T('Tanggal')}">
   <button type="button" class="tbs" data-ra="maju" aria-label="${T('Hari berikutnya')}">${SVG('<path d="M9 6l6 6-6 6"/>',18)}</button></div>
  <div class="raex"><button type="button" class="tbs" data-ra="exhari">${SVG('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',16)}${T('Export tanggal ini (.txt)')}</button><button type="button" class="tbs" data-ra="exsemua">${SVG('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',16)}${T('Export 30 hari (.txt)')}</button></div>
  <p class="tsm" id="raexm" role="status"></p>
  <div id="ralist" class="ralist" aria-live="polite"></div></div>`;
 document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'));arsipMuat()}
async function arsipMuat(){const el=document.getElementById('ralist');if(!el)return;el.innerHTML=`<p class="tsm">${T('Memuat…')}</p>`;const t=document.getElementById('ratgl');if(t)t.value=isoTgl(ARH);
 const mn=tgl0(Date.now()-SIMPAN+HARI),mx=tgl0(Date.now());const bm=document.querySelector('#rarsip [data-ra="mundur"]'),bj=document.querySelector('#rarsip [data-ra="maju"]');if(bm)bm.disabled=ARH<=mn;if(bj)bj.disabled=ARH>=mx;
 try{const s=await getDocs(query(collection(db(),'arsip'),where('at','>=',Timestamp.fromMillis(ARH)),where('at','<',Timestamp.fromMillis(ARH+HARI)),orderBy('at'),limit(500)));
  const rows=s.docs.map(d=>d.data());await muatPP([...new Set(rows.map(r=>r.uid))]);
  el.innerHTML=rows.length?`<p class="tsm racnt">${T('{n} pesan pada {t}',{n:angka(rows.length),t:new Date(ARH).toLocaleDateString(L(),{weekday:'long',day:'numeric',month:'long',year:'numeric'})})}</p>`+rows.map(r=>`<div class="rari${r.admin?' adm':''}"><span class="raj">${new Date(ms(r.at)).toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'})}</span><div><b>${esc(namaDari(r.uid,r))}</b>${r.admin?` <span class="radm">${SVG(IKON.mahkota,12)}${T('Admin')}</span>`:''}<small class="rauid">${esc(String(r.uid).slice(0,8))}</small>${r.dihapus?`<span class="radel">${T('Dihapus admin')}</span>`:''}<p>${esc(r.teks).replace(/\n/g,'<br>')}</p></div></div>`).join('')
   :`<p class="tsm">${T('Tidak ada pesan pada tanggal ini.')}</p>`}
 catch(e){el.innerHTML=`<p class="tsm">${T('Arsip tidak bisa dimuat.')} (${esc(e.code||e.message)})</p>`}}
// export teks: "<no> <nama> <tanggal, jam> -> isi", nomor urut kembali ke 1 setiap ganti hari
const dua=n=>String(n).padStart(2,'0');
const tglTeks=m=>{const d=new Date(m);return dua(d.getDate())+'/'+dua(d.getMonth()+1)+'/'+d.getFullYear()};
const jamTeks=m=>{const d=new Date(m);return dua(d.getHours())+':'+dua(d.getMinutes())};
async function arsipAmbil(a,b){const out=[];let akhir=null;
 for(let i=0;i<50;i++){const q=[collection(db(),'arsip'),where('at','>=',Timestamp.fromMillis(a)),where('at','<',Timestamp.fromMillis(b)),orderBy('at')];if(akhir)q.push(startAfter(akhir));q.push(limit(1000));
  const s=await getDocs(query(...q));s.docs.forEach(d=>out.push(d.data()));if(s.size<1000)break;akhir=s.docs[s.docs.length-1]}
 return out}
// alamat email (users/{uid}, hanya bisa dibaca admin) ditulis di akhir baris: <alamat email>
async function emailAmbil(uids){const em={};await Promise.all(uids.map(u=>getDoc(doc(db(),'users',u)).then(d=>{em[u]=d.exists()&&d.data().email||''}).catch(()=>{em[u]=''})));return em}
function arsipTeks(rows,em){em=em||{};const baris=[];let hari='',no=0;
 rows.forEach(r=>{const m=ms(r.at),h=tglTeks(m);if(h!==hari){if(hari)baris.push('');hari=h;no=0}no++;
  baris.push(`${no} ${namaPenuh(r.uid,r)}${r.admin?' (Admin)':''} ${h}, ${jamTeks(m)} -> ${String(r.teks||'').replace(/\s*\n\s*/g,' ')}${r.dihapus?' [dihapus admin]':''} <${em[r.uid]||T('email tidak ada')}>`)});
 return baris.join('\r\n')+'\r\n'}
async function arsipExport(semua){const m=document.getElementById('raexm');const say=t=>{if(m)m.textContent=t};say(T('Menyiapkan…'));
 try{const a=semua?tgl0(Date.now()-SIMPAN+HARI):ARH,b=semua?tgl0(Date.now())+HARI:ARH+HARI;const rows=await arsipAmbil(a,b);
  if(!rows.length)return say(T('Tidak ada pesan untuk diekspor.'));const uids=[...new Set(rows.map(r=>r.uid))];await muatPP(uids);const em=await emailAmbil(uids);
  const nama=semua?`arsip-ruang-chat_${isoTgl(a)}_sd_${isoTgl(b-HARI)}.txt`:`arsip-ruang-chat_${isoTgl(a)}.txt`;
  if(!window.HidroSimpan)throw new Error(T('penyimpan berkas tidak tersedia'));await HidroSimpan.save({filename:nama,data:arsipTeks(rows,em)});
  say(T('{n} pesan diekspor ke {f}',{n:angka(rows.length),f:nama}))}
 catch(e){say(T('Export gagal: {e}',{e:e.code||e.message}))}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ra],[data-rga]');if(!t)return;if(t.dataset.rga!==undefined)return arsipBuka();const a=t.dataset.ra;
 if(a==='exhari'||a==='exsemua'){if(!adm())return;return arsipExport(a==='exsemua')}
 if(a==='tutup')return tutup('rarsip');if(a==='mundur'){ARH=tgl0(ARH-HARI/2);arsipMuat()}if(a==='maju'){ARH=tgl0(ARH+HARI*1.5);arsipMuat()}});
document.addEventListener('change',e=>{if(e.target.id!=='ratgl'||!e.target.value)return;const [y,m,d]=e.target.value.split('-').map(Number);ARH=new Date(y,m-1,d).getTime();arsipMuat()});

// ---------- tekan tahan 2 detik (nama atau gelembung pesan) ----------
function batal(){if(!tahan)return;clearTimeout(tahan.t);tahan.el.classList.remove('tahan');tahan=null}
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#rgl [data-rm]');if(!b||e.button>0)return;batal();
 tahan={el:b,x:e.clientX,y:e.clientY,t:setTimeout(()=>{const el=tahan&&tahan.el.isConnected?tahan.el:b;batal();if(navigator.vibrate)try{navigator.vibrate(25)}catch(_){}menu(el)},TAHAN)};b.classList.add('tahan')});
document.addEventListener('pointermove',e=>{if(tahan&&Math.hypot(e.clientX-tahan.x,e.clientY-tahan.y)>12)batal()});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,batal,true));
// gulir oleh jari membatalkan; gulir otomatis karena pesan baru tidak
document.addEventListener('scroll',()=>{if(performance.now()-renderAt>200)batal()},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#rgl [data-rm]'))e.preventDefault()});
// ketuk biasa pada nama tidak berbuat apa-apa (hanya tekan tahan); papan ketik: Enter / tombol menu
document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('#rgl [data-rm]');if(b&&(e.key==='Enter'||e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){e.preventDefault();menu(b)}
 if(e.key==='Escape'){if(document.getElementById('rarsip'))return tutup('rarsip');if(document.getElementById('rbisu'))return tutup('rbisu');if(document.getElementById('rprof'))return tutup('rprof');if(document.getElementById('rpop'))tutup('rpop')}});

function tutup(id){const p=document.getElementById(id);if(p)p.remove()}
function menu(el){const r=PESAN[el.dataset.rm];if(!r)return;tutup('rpop');const mine=r.uid===me().uid,nm=namaDari(r.uid,r);
 const it=[];
 if(!mine){it.push(`<button type="button" role="menuitem" data-rp="profil">${SVG(IKON.profil,18)}${T('Lihat profil')}</button>`);
  if(window.HidroPesan)it.push(`<button type="button" role="menuitem" data-rp="dm">${SVG(IKON.dm,18)}${T('Pesan pribadi')}</button>`);
  if(adm()&&!r.admin)it.push(`<button type="button" role="menuitem" class="wrn" data-rp="bisu">${SVG(IKON.bisu,18)}${T('Bisukan')}</button>`)}
 if(mine||adm())it.push(`<button type="button" role="menuitem" class="dng" data-rp="hapus">${SVG(IKON.hapus,18)}${mine?T('Hapus pesan'):T('Hapus (admin)')}</button>`);
 if(!it.length)return;
 const p=document.createElement('div');p.id='rpop';p.dataset.rm=r.id;
 p.innerHTML=`<div class="rpbg" data-rp="tutup"></div><div class="rpm" role="menu" aria-label="${esc(nm)}"><div class="rph">${av(r.uid,nm)}<b>${esc(nm)}</b><span class="rpkw">${lambang(pangkat(skorDari(r.uid)))}</span>${r.admin?`<span class="radm">${SVG(IKON.mahkota,12)}${T('Admin')}</span>`:''}</div><div class="rpi">${it.join('')}</div><div class="rpbs" id="rpbst" hidden></div></div>`;
 document.body.appendChild(p);
 const m=p.querySelector('.rpm'),k=el.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight,vw=innerWidth,vh=innerHeight;
 let x=mine?k.right-w:k.left,y=k.bottom+6;if(y+h>vh-12)y=Math.max(12,k.top-h-6);x=Math.min(Math.max(12,x),vw-w-12);
 m.style.left=x+'px';m.style.top=y+'px';m.style.transformOrigin=(y<k.top?'bottom ':'top ')+(mine?'right':'left');
 requestAnimationFrame(()=>p.classList.add('on'));const f=m.querySelector('.rpi button');if(f)f.focus({preventScroll:true});
 // admin: tampilkan status bisu pengguna ini dan tombol Buka bisu
 if(adm()&&!mine&&!r.admin)getDoc(doc(db(),'bisu',r.uid)).then(d=>{if(!d.exists()||ms(d.data().sampai)<=Date.now()||!document.body.contains(p))return;const st=p.querySelector('#rpbst');st.hidden=false;
  st.innerHTML=`<span>${T('Dibisukan sampai {t}',{t:tglJam(ms(d.data().sampai))})}</span><button type="button" data-rp="lepas">${SVG(IKON.suara,16)}${T('Buka bisu')}</button>`;const b=p.querySelector('[data-rp="bisu"]');if(b)b.lastChild.textContent=T('Ubah bisu')}).catch(()=>{})}

document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-ui="ruang"],[data-rp],[data-rb]');if(!t)return;
 if(t.dataset.ui==='ruang')return buka();
 if(t.dataset.rb!==undefined)return bisuKlik(t);
 const a=t.dataset.rp,id=(document.getElementById('rpop')||{}).dataset?.rm,r=id&&PESAN[id];
 if(a==='tutup')return tutup('rpop');
 if(a==='pdm'){const pr=document.getElementById('rprof');const u=pr&&pr.dataset.u,n=pr&&pr.dataset.n;tutup('rprof');if(u&&window.HidroPesan)HidroPesan.buka(u,n);return}
 if(a==='ptutup')return tutup('rprof');
 tutup('rpop');if(!r)return;const nm=namaPenuh(r.uid,r);
 if(a==='profil')return profil(r.uid,nm);
 if(a==='dm'){if(window.HidroPesan)HidroPesan.buka(r.uid,nm);return}
 if(a==='bisu')return bisuDialog(r.uid,nm);
 if(a==='lepas'){try{await deleteDoc(doc(db(),'bisu',r.uid));toast(T('{n} bisa mengirim pesan lagi.',{n:nm}))}catch(err){toast(T('Gagal: {e}',{e:err.code||err.message}))}return}
 if(a==='hapus'){const tandai=adm()&&r.uid!==me().uid&&!r.dihapus;
  if(!await HidroDialog.tanya(tandai?T('Hapus pesan ini? Di Ruang chat akan tertulis "Pesan dihapus oleh admin.", isi aslinya tetap di arsip.'):T('Hapus pesan ini dari Ruang chat?'),{ok:T('Hapus'),bahaya:true}))return;
  try{if(!tandai)return await deleteDoc(doc(db(),'ruang',r.id));
   const b=writeBatch(db());b.update(doc(db(),'ruang',r.id),{teks:'',dihapus:serverTimestamp()});
   const s=await getDocs(query(collection(db(),'arsip'),where('uid','==',r.uid),where('at','==',r.at)));
   s.docs.filter(d=>!d.data().dihapus).forEach(d=>b.update(d.ref,{dihapus:serverTimestamp(),dihapusOleh:me().uid}));await b.commit()}
  catch(err){toast(T('Pesan tidak bisa dihapus: {e}',{e:err.code||err.message}))}}});

// ---------- admin: bisukan pengguna ----------
const ALASAN=['SARA','Drama China','Provokasi','Politik','Sarkasme','Judol/pinjol','Promosi terselubung','Lainnya'],LAMA=[[2,'2 jam'],[5,'5 jam'],[24,'1 hari'],[72,'3 hari'],[168,'7 hari']];
const PIL={};
function bisuDialog(uid,nm){tutup('rbisu');PIL.uid=uid;PIL.nm=nm;PIL.alasan='';PIL.jam=0;
 const p=document.createElement('div');p.id='rbisu';
 p.innerHTML=`<div class="rpbg" data-rb="batal"></div><div class="rpc rbc" role="dialog" aria-modal="true" aria-labelledby="rbj">
  <div class="rbh">${SVG(IKON.bisu,22)}<b id="rbj">${T('Bisukan {n}',{n:esc(nm)})}</b></div>
  <p class="rbl">${T('Alasan')}</p><div class="rbch" role="group">${ALASAN.map(a=>`<button type="button" class="rbp" data-rb="a" data-v="${a}" aria-pressed="false">${T(a)}</button>`).join('')}</div>
  <p class="rbl">${T('Lama')}</p><div class="rbch" role="group">${LAMA.map(([j,l])=>`<button type="button" class="rbp" data-rb="j" data-v="${j}" aria-pressed="false">${T(l)}</button>`).join('')}</div>
  <p class="tsm rbinfo">${T('Selama dibisukan, {n} masih bisa membaca Ruang chat tetapi tidak bisa mengirim pesan.',{n:esc(nm)})}</p>
  <div class="rbb"><button type="button" class="tbs" data-rb="batal">${T('Batal')}</button><button type="button" class="tbs wrn" data-rb="ok" disabled>${T('Bisukan')}</button></div></div>`;
 document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'))}
async function bisuKlik(t){const k=t.dataset.rb,p=document.getElementById('rbisu');if(!p)return;
 if(k==='batal')return tutup('rbisu');
 if(k==='a'||k==='j'){p.querySelectorAll(`[data-rb="${k}"]`).forEach(b=>{const on=b===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});if(k==='a')PIL.alasan=t.dataset.v;else PIL.jam=+t.dataset.v;
  p.querySelector('[data-rb="ok"]').disabled=!(PIL.alasan&&PIL.jam);return}
 if(k==='ok'){if(!(PIL.alasan&&PIL.jam))return;t.disabled=true;
  try{await setDoc(doc(db(),'bisu',PIL.uid),{sampai:Timestamp.fromMillis(Date.now()+PIL.jam*3600e3),alasan:PIL.alasan,oleh:me().uid,at:serverTimestamp()});tutup('rbisu');
   toast(T('{n} dibisukan sampai {t}.',{n:PIL.nm,t:tglJam(Date.now()+PIL.jam*3600e3)}))}
  catch(err){t.disabled=false;toast(T('Gagal: {e}',{e:err.code||err.message}))}}}

// ---------- profil publik (tanpa email / WA) ----------
async function profil(uid,nama){tutup('rprof');
 const p=document.createElement('div');p.id='rprof';p.dataset.u=uid;p.dataset.n=nama||'';
 p.innerHTML=`<div class="rpbg" data-rp="ptutup"></div><div class="rpc" role="dialog" aria-modal="true" aria-label="${T('Profil')}">
  <div class="rpband"></div>
  <button type="button" class="rpx" data-rp="ptutup" aria-label="${T('Tutup')}">${SVG('<path d="M6 6l12 12M18 6L6 18"/>',18)}</button>
  <span class="tav rpav" data-rav="${esc(uid)}">${awal(nama)}</span><b class="rpnm">${esc(nama)}</b>
  <div class="rpis" id="rpis"><p class="tsm">${T('Memuat…')}</p></div>
  ${window.HidroPesan?`<button type="button" class="tbs pri rpdm" data-rp="pdm">${SVG(IKON.dm,18)}${T('Pesan pribadi')}</button>`:''}
  <p class="tsm rppv">${SVG('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',14)} ${T('Email dan nomor WhatsApp tidak ditampilkan.')}</p></div>`;
 document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'));
 let nm=nama,pub=[];
 try{delete PP[uid];await muatPP([uid]);const x=PP[uid]||{};if(x.nama)nm=x.nama;if(x.foto){const a=p.querySelector('.rpav');a.innerHTML=`<img src="${esc(x.foto)}" alt="">`}}catch(_){}
 try{const s=await getDocs(query(collection(db(),'publik'),where('uid','==',uid),limit(20)));s.forEach(x=>{const d=x.data();pub.push({judul:d.judul||'',lokasi:[d.lokasi,d.prov].filter(Boolean).join(', '),at:ms(d.diubah||d.dibuat)})})}catch(_){}
 if(!document.body.contains(p))return;
 p.querySelector('.rpnm').textContent=nm;p.dataset.n=nm;
 pub.sort((a,b)=>b.at-a.at);
 const n=skorDari(uid),pk=pangkat(n),nx=pangkatBerikut(n),pr=nx?Math.round((n-(pk?pk[0]:0))/(nx[0]-(pk?pk[0]:0))*100):100;
 p.querySelector('#rpis').innerHTML=`<div class="rppk">${pk?lambang(pk,30):''}<div><b>${pk?esc(T(pk[1])):T('Belum berpangkat')}</b><small>${T('{n} pesan di Ruang chat',{n:angka(n)})}</small>${nx?`<span class="rppb" role="progressbar" aria-valuenow="${pr}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pr}%"></i></span><small>${T('{n} pesan lagi menuju {p}',{n:angka(nx[0]-n),p:esc(T(nx[1]))})}</small>`:''}</div></div>
  <div class="rpst"><b>${pub.length}</b><span>${T('Publikasi')}</span></div>`+
  (pub.length?`<ul class="rppl">${pub.slice(0,5).map(x=>`<li><b>${esc(x.judul||T('Tanpa judul'))}</b>${x.lokasi?`<small>${esc(x.lokasi)}</small>`:''}</li>`).join('')}</ul>`:`<p class="tsm">${T('Belum ada publikasi.')}</p>`)}

document.addEventListener('hidro-akun',()=>{henti();BISU=null;['rpop','rprof','rbisu','rarsip'].forEach(tutup);for(const k in PP)delete PP[k]});
document.addEventListener('hidro-profil',()=>{const u=me();if(u&&PP[u.uid])PP[u.uid].nama=(C().profil()||{}).nama||PP[u.uid].nama});
document.addEventListener('visibilitychange',()=>{if(document.hidden)henti();else if(terbuka()&&!un)buka()});
window.HidroRuang={buka,profil,_arsipTeks:arsipTeks,_pendek:pendek};
