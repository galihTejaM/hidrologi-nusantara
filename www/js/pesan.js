// ===== Chat privat antar-pengguna =====
// dm/{uidA}_{uidB} (uid diurutkan): anggota [2 uid], nama {uid:nama}, akhir {uid,teks,at}, baca {uid:waktu}, blokir {uid:true}
// blokir: selama salah satu memblokir, tidak ada yang bisa mengirim pesan (dijaga firestore.rules); yang memblokir bisa membukanya lagi.
// dm/{id}/pesan/*: {uid, teks, at}. Hanya kedua orang itu yang bisa membaca/menulis (firestore.rules).
import {doc,getDoc,setDoc,updateDoc,deleteField,collection,query,where,orderBy,limit,onSnapshot,serverTimestamp} from '../lib/firebase/firebase-firestore.js';
import {kirim as kirimBatas,MAKS} from './batas-kirim.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=()=>window.HidroCloud,db=()=>C().db(),me=()=>C()&&C().user&&C().user();
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ms=t=>t&&t.toMillis?t.toMillis():0;
const sheet=h=>window.HidroUI&&HidroUI.sheet&&HidroUI.sheet(h);
function toast(m){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),4500)}
const namaSaya=()=>{const u=me(),pf=C().profil&&C().profil();return String((pf&&pf.nama)||(u&&(u.displayName||String(u.email||'').split('@')[0]))||'?').slice(0,80)};
const pasang=(a,b)=>a<b?[a,b]:[b,a];
let daftar={},unList=null,unChat=null,aktif=null;
const lain=d=>(d.anggota||[]).find(x=>x!==me().uid);
const belum=d=>{const u=me();return !!(d&&d.akhir&&d.akhir.uid!==u.uid&&ms(d.akhir.at)>ms(d.baca&&d.baca[u.uid]))};
const jumlahBelum=()=>Object.values(daftar).filter(belum).length;
function lencana(){const n=jumlahBelum();document.querySelectorAll('[data-ui="pesan"]').forEach(b=>{let i=b.querySelector('.tbd');if(n){if(!i){i=document.createElement('i');i.className='tbd';b.appendChild(i)}i.textContent=n}else if(i)i.remove()})}
// pendengar daftar percakapan (hanya saat aplikasi terlihat)
function dengar(){const u=me();if(unList||!u||document.hidden)return;
 unList=onSnapshot(query(collection(db(),'dm'),where('anggota','array-contains',u.uid)),s=>{daftar={};s.forEach(d=>daftar[d.id]=d.data());lencana();
  const sh=document.getElementById('sheet');if(sh&&sh.classList.contains('on')){if(sh.dataset.dmv==='kotak')kotak();else if(daftar[sh.dataset.dmv])blokUI(sh.dataset.dmv)}},()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(unList){unList();unList=null}}else dengar()});
document.addEventListener('hidro-akun',()=>{if(unList){unList();unList=null}daftar={};if(me())dengar();lencana()});
document.addEventListener('hidro-beranda-digambar',lencana);

// ---------- kotak masuk ----------
const waktu=t=>{const m=ms(t);if(!m)return '';const d=new Date(m),h=new Date();return d.toDateString()===h.toDateString()?d.toLocaleTimeString(L(),{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(L(),{day:'numeric',month:'short'})};
function kotak(){if(!me())return toast(T('Masuk ke akun dulu.'));dengar();
 const rows=Object.entries(daftar).filter(([,d])=>d.akhir).sort((a,b)=>ms(b[1].akhir.at)-ms(a[1].akhir.at));
 sheet(`<h3 class="mhd">${T('Pesan')}</h3>${rows.length?`<div class="tsec dml">${rows.map(([id,d])=>{const o=lain(d),nm=(d.nama||{})[o]||'?';return `<button type="button" class="trow dmr${belum(d)?' un':''}" data-dm="${esc(id)}"><span class="tav">${esc(String(nm).trim()[0]||'?').toUpperCase()}</span><span class="ttx"><b>${esc(nm)}</b><small>${saya(d)?T('Diblokir')+' · ':''}${d.akhir.uid===me().uid?T('Anda')+': ':''}${esc(d.akhir.teks)}</small></span><small class="dmt">${waktu(d.akhir.at)}</small></button>`}).join('')}</div>`
  :`<div class="hempty">${SVG('<path d="M4 5h16v11H9l-5 4z"/>',40)}<b>${T('Belum ada pesan')}</b><span>${T('Buka sebuah publikasi di Ruang publikasi lalu ketuk Chat untuk mengirim pesan ke pembuatnya.')}</span></div>`}`);
 const s=document.getElementById('sheet');if(s)s.dataset.dmv='kotak'}

// ---------- percakapan ----------
// teks: isi awal kotak pesan (belum terkirim)
async function buka(uid,nama,teks){const u=me();if(!u)return toast(T('Masuk ke akun dulu.'));if(!uid||uid===u.uid)return;
 const [a,b]=pasang(u.uid,uid),id=a+'_'+b,ref=doc(db(),'dm',id);
 try{const d=await getDoc(ref);if(!d.exists())await setDoc(ref,{anggota:[a,b],nama:{[u.uid]:namaSaya(),[uid]:String(nama||'?').slice(0,80)},dibuat:serverTimestamp()});
  else if((d.data().nama||{})[u.uid]!==namaSaya())await updateDoc(ref,{['nama.'+u.uid]:namaSaya()})}
 catch(e){return toast(T('Chat tidak bisa dibuka: {e}',{e:e.code||e.message}))}
 obrolan(id,nama);const ta=document.getElementById('dct');if(ta&&teks){ta.rows=3;ta.value=teks}}
// admin: beri masa pakai + Pekerjaan baru langsung dari percakapan
// ---------- blokir ----------
const saya=d=>!!(d&&d.blokir&&d.blokir[me().uid]),olehLain=d=>!!(d&&d.blokir&&Object.keys(d.blokir).some(k=>k!==me().uid));
const IBLOK=SVG('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',18);
// tombol di kepala percakapan, catatan, dan kotak tulis menyesuaikan keadaan blokir
function blokUI(id){const s=document.getElementById('sheet');if(!s||s.dataset.dmv!==id)return;const d=daftar[id]||{},o=lain(d),nm=(d.nama||{})[o]||'';
 const b=document.getElementById('dmbl'),f=document.getElementById('dcf'),c=document.getElementById('dmbc');if(!b||!f||!c)return;
 const aku=saya(d),dia=olehLain(d);
 b.setAttribute('aria-pressed',aku?'true':'false');b.title=aku?T('Buka blokir'):T('Blokir');b.setAttribute('aria-label',b.title);b.classList.toggle('on',aku);
 f.hidden=aku||dia;
 c.hidden=!(aku||dia);
 c.innerHTML=aku?`<span>${T('Anda memblokir {n}. Kalian berdua tidak bisa mengirim pesan di sini sampai blokir dibuka.',{n:esc(nm||'?')})}</span><button type="button" class="tbs" data-dmbl="buka">${T('Buka blokir')}</button>`
  :dia?`<span>${T('Pesan tidak bisa dikirim di percakapan ini.')}</span>`:''}
async function blokir(id,pasangkan){const u=me();if(!u)return;
 try{await updateDoc(doc(db(),'dm',id),{['blokir.'+u.uid]:pasangkan?true:deleteField()});
  const d=daftar[id]||(daftar[id]={});d.blokir=Object.assign({},d.blokir);if(pasangkan)d.blokir[u.uid]=true;else delete d.blokir[u.uid];blokUI(id);
  toast(pasangkan?T('Diblokir. Dia tidak bisa mengirim pesan kepada Anda.'):T('Blokir dibuka.'))}
 catch(e){toast(T('Gagal: {e}',{e:e.code||e.message}))}}
const tbIzin=(uid,nama)=>window.HidroAdmin&&HidroAdmin.aktif()?`<button type="button" class="tbs izbt" data-adm="izin" data-u="${esc(uid)}" data-n="${esc(nama)}">${T('Masa pakai')}</button>`:'';
function obrolan(id,nama){const u=me();aktif=id;if(unChat){unChat();unChat=null}const d=daftar[id],o=d?lain(d):null;nama=nama||(d&&(d.nama||{})[o])||'';
 sheet(`<div class="dmh"><button type="button" class="tbs" data-dmk="1" aria-label="${T('Kembali')}">${SVG('<path d="M15 18l-6-6 6-6"/>',18)}</button><span class="tav">${esc(String(nama||'?').trim()[0]||'?').toUpperCase()}</span><b>${esc(nama)}</b>${tbIzin(o||id.split('_').find(x=>x!==u.uid),nama)}<button type="button" class="tbs dmbl" id="dmbl" data-dmbl="tukar" aria-pressed="false" aria-label="${T('Blokir')}" title="${T('Blokir')}">${IBLOK}</button></div>
 <div id="dcl" class="tcl"><p class="tsm">${T('Memuat…')}</p></div><p class="tsm dmp">${T('Pesan ini hanya bisa dibaca Anda berdua.')}</p><div id="dmbc" class="dmbc" role="status" hidden></div>
 <form id="dcf" class="tcf"><textarea id="dct" rows="1" maxlength="1000" placeholder="${T('Tulis pesan…')}"></textarea><button class="tsend" aria-label="${T('Kirim')}">${SVG('<path d="M4 12l16-8-6 16-3-7z"/>',20)}</button></form>`);
 const s=document.getElementById('sheet');s.dataset.dmv=id;blokUI(id);
 unChat=onSnapshot(query(collection(db(),'dm',id,'pesan'),orderBy('at','desc'),limit(80)),q=>{const el=document.getElementById('dcl');if(!el||s.dataset.dmv!==id||!s.classList.contains('on')){if(unChat){unChat();unChat=null}return}
  const rows=[];q.forEach(x=>rows.push(x.data()));rows.reverse();
  el.innerHTML=rows.length?rows.map(r=>`<div class="tm${r.uid===u.uid?' me':''}"><p>${esc(r.teks).replace(/\n/g,'<br>')}</p><small>${r.at?waktu(r.at):T('mengirim…')}</small></div>`).join(''):`<p class="tsm">${T('Belum ada pesan. Sapa {n} lebih dulu.',{n:esc(nama)})}</p>`;
  el.scrollTop=el.scrollHeight;
  const dd=daftar[id];if(dd&&belum(dd))updateDoc(doc(db(),'dm',id),{['baca.'+u.uid]:serverTimestamp()}).catch(()=>{})},()=>{const el=document.getElementById('dcl');if(el)el.innerHTML='<p class="tsm">'+T('Pesan tidak bisa dimuat.')+'</p>'})}
document.addEventListener('submit',async e=>{if(e.target.id!=='dcf')return;e.preventDefault();const id=document.getElementById('sheet').dataset.dmv,ta=document.getElementById('dct'),teks=ta.value.trim().slice(0,1000);if(!teks)return;const u=me();ta.value='';
 try{await kirimBatas(db(),u.uid,async(tx,laju)=>{laju();tx.set(doc(collection(db(),'dm',id,'pesan')),{uid:u.uid,teks,at:serverTimestamp()});tx.update(doc(db(),'dm',id),{akhir:{uid:u.uid,teks:teks.slice(0,120),at:serverTimestamp()},['baca.'+u.uid]:serverTimestamp()})})}
 catch(err){ta.value=teks;toast(err.code==='batas-harian'?T('Batas {n} pesan per hari sudah tercapai. Coba lagi besok.',{n:MAKS}):T('Pesan gagal terkirim: {e}',{e:err.code||err.message}))}});
document.addEventListener('keydown',e=>{if(e.target.id==='dct'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();document.getElementById('dcf').requestSubmit()}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dmbl],[data-dm],[data-dmk],[data-ui="pesan"],[data-ui="penyusun"]');if(!t)return;
 if(t.dataset.dmbl){const id=document.getElementById('sheet').dataset.dmv;if(!id||id==='kotak')return;return blokir(id,t.dataset.dmbl==='buka'?false:!saya(daftar[id]))}
 if(t.dataset.ui==='pesan')return kotak();
 if(t.dataset.ui==='penyusun'){const p=window.HIDRO_PENYUSUN;if(p&&p.uid)return buka(p.uid,p.nama);return}
 if(t.dataset.dmk)return kotak();
 const id=t.dataset.dm,d=daftar[id];obrolan(id,d?(d.nama||{})[lain(d)]:'')});
window.HidroPesan={buka,kotak,belum:jumlahBelum,blokir};
if(me())dengar();
