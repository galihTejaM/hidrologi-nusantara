// ===== Pembaruan dari dalam aplikasi =====
// Versi yang dipakai = cap <meta name="versi-aplikasi"> di halaman yang sedang terbuka (ditulis saat build dari version.json).
// APK: dibandingkan dengan version.json di Firebase Hosting; "Perbarui" membuka tautan APK di browser sistem.
// Website: dibandingkan dengan version.json di alamat yang sama; "Muat ulang" menyegarkan berkas tersimpan lalu memuat ulang.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const cap=window.Capacitor,native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
const CFG=window.HIDRO_FIREBASE,REMOTE=native||window.HIDRO_UPD_UJI?(CFG&&CFG.projectId?`https://${CFG.projectId}.web.app/version.json`:null):'version.json';
const plug=n=>cap&&((cap.Plugins&&cap.Plugins[n])||(cap.registerPlugin&&cap.registerPlugin(n)));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let info=null;
async function getJson(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
// Tanpa cap (versi pengembangan) dipakai version.json yang terbaca saat halaman dibuka.
const cap0=document.querySelector('meta[name="versi-aplikasi"]');
const PAKAI=cap0&&cap0.content?Promise.resolve({version:cap0.content,build:+cap0.dataset.build||0}):getJson('version.json').catch(()=>null);
PAKAI.then(v=>{const e=document.getElementById('bver');if(e&&v&&v.version&&!e.textContent)e.textContent=T('Versi {v}',{v:v.version})});
const lebihBaru=(rem,loc)=>(+(rem&&rem.build)||0)>(+(loc&&loc.build)||0);
// Satu kalimat keterangan versi untuk halaman masuk, Setelan, dan Tentang.
function kalimat(loc,rem){if(!loc||!loc.version)return '';
 if(!rem||!rem.version)return T('Versi dipakai {a}',{a:loc.version});
 return T(lebihBaru(rem,loc)?(native?'Versi dipakai {a}, terbaru {b} (perlu diperbarui)':'Versi dipakai {a}, terbaru {b} (perlu dimuat ulang)'):'Versi dipakai {a}, terbaru {b} (terkini)',{a:loc.version,b:lebihBaru(rem,loc)?rem.version:loc.version})}
async function keterangan(el){if(!el)return;const loc=await PAKAI;el.textContent=kalimat(loc,null);if(!REMOTE)return;try{el.textContent=kalimat(loc,await getJson(REMOTE+'?t='+Date.now()))}catch(_){}}
const batas=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
// Isian yang belum tersimpan disimpan dulu. Hanya salinan berkas aplikasi yang disegarkan; pekerjaan (IndexedDB) dan setelan tidak disentuh.
// Berkas lib/ dan data/ boleh disimpan browser sehari (firebase.json), jadi harus diambil ulang; html, js, css selalu dicek ke server.
async function muatUlang(b){if(b){b.disabled=true;b.textContent=T('Memuat ulang…')}
 try{if(window.HidroProyek&&HidroProyek.segera)await batas(HidroProyek.segera(),4000);
  const L=new Set(performance.getEntriesByType('resource').map(x=>x.name.split('#')[0]).filter(u=>u.startsWith(location.origin+'/')&&/\/(lib|data)\//.test(u)));
  await batas(Promise.all([...L].map(u=>fetch(u,{cache:'reload'}).then(r=>r.arrayBuffer()).catch(()=>{}))),15000)}catch(_){}
 location.reload()}
function banner(){if(!info)return;let b=document.getElementById('upd');if(!b){b=document.createElement('div');b.id='upd';document.body.appendChild(b)}
 b.innerHTML=`<div class="updc${native?'':' updw'}" role="status"><div><b>${T('Versi baru {v} tersedia',{v:esc(info.remote.version)})}</b><span>${native?(info.remote.notes?esc(info.remote.notes):''):T('Isian tersimpan tetap aman.')}${info.local&&info.local.version?'<small>'+T(native?'Terpasang: {v}':'Versi dipakai {a}',{v:esc(info.local.version),a:esc(info.local.version)})+'</small>':''}</span></div>
 <button type="button" class="updb" data-upd="go">${T(native?'Perbarui':'Muat ulang')}</button><button type="button" class="updx" data-upd="later" aria-label="${T('Nanti saja')}">✕</button></div>`}
async function check(manual){if(!REMOTE)return null;try{const [loc,rem]=await Promise.all([PAKAI,getJson(REMOTE+'?t='+Date.now())]);if(!loc)throw new Error('version.json');
  if(lebihBaru(rem,loc)){info={local:loc,remote:rem};if(manual||sessionStorage.getItem('hidro-upd-nanti')!==String(rem.build))banner();return info}
  return {none:true,local:loc}}catch(e){return {error:e.message}}}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-upd]');if(!t)return;
 if(t.dataset.upd==='later'){sessionStorage.setItem('hidro-upd-nanti',String(info.remote.build));const b=document.getElementById('upd');if(b)b.remove();return}
 if(t.dataset.upd==='go'){if(!native)return muatUlang(t);const url=info.remote.url;const br=plug('Browser');try{if(native&&br)await br.open({url});else window.open(url,'_blank')}catch(_){location.href=url}}});
// Tombol pintas di halaman masuk: APK -> buka website (browser luar); website -> unduh APK.
function pintas(loc){
 if(native){const u=window.HIDRO_WEB_URL;if(!/^https:\/\//.test(u||''))return '';const tt=T('Buka Hidrologi Nusantara di browser, cocok untuk layar lebar');
  return `<button type="button" class="gpin gweb" data-gweb="1" title="${esc(tt)}" aria-label="${esc(T('Buka versi website')+'. '+tt)}"><i aria-hidden="true"><img src="img/website.png" alt="" width="40" height="40" decoding="async"></i><span><b>${T('Buka versi website')}</b><small>${esc(u.replace(/^https:\/\//,''))}</small></span></button>`}
 if(!(loc&&/^https:\/\//.test(loc.url||'')))return '';const tt=T('Unduh berkas APK lalu pasang di HP Android');
 return `<a class="gpin gapk" href="${esc(loc.url)}" target="_blank" rel="noopener" title="${esc(tt)}" aria-label="${esc(T('Unduh aplikasi Android')+'. '+tt)}"><i aria-hidden="true"><img src="img/android.png" alt="" width="40" height="40" decoding="async"></i><span><b>${T('Unduh aplikasi Android')}</b><small>${T('Berkas APK · gratis')}</small></span></a>`}
// Ikon bulat di pojok kanan atas kartu masuk: langsung terlihat tanpa menggulir (tombol berlabel tetap ada di bawah).
function pojok(loc){const c=document.querySelector('#gate .gcard');if(!c)return;let m=c.querySelector('.gpoj');const h=pintas(loc);if(!h){if(m)m.remove();return}
 const d=document.createElement('div');d.innerHTML=h;const el=d.firstElementChild;el.className+=' gpoj';el.querySelector('span').remove();if(m)m.replaceWith(el);else c.prepend(el)}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-gweb]');if(!t)return;const url=window.HIDRO_WEB_URL;if(!url)return;if(window.HidroNoLock)window.HidroNoLock();const br=plug('Browser');try{if(native&&br)await br.open({url});else window.open(url,'_blank','noopener')}catch(_){location.href=url}});
// Halaman masuk/kunci: tampilkan versi terpasang, dan catatan kecil bila ada versi lebih baru.
let gInfo=null;
async function gateVer(){const g=document.getElementById('gver');if(!g)return;const loc=await PAKAI;const draw=()=>{const up=lebihBaru(gInfo,loc),ket=kalimat(loc,gInfo);
  g.innerHTML=(up?`<div class="gupd" role="status"><i aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></i><span><b>${T('Versi baru {v} tersedia',{v:esc(gInfo.version)})}</b><small>${T(native?'Perlu diperbarui. Unduh lalu pasang.':'Isian tersimpan tetap aman.')}</small></span><button type="button" ${native?'data-gupd="1"':'data-upd="go"'}>${T(native?'Unduh':'Muat ulang')}</button></div>`:'')+(ket?`<span class="gvn">${esc(ket)}</span>`:'')+pintas(gInfo);pojok(gInfo)};
 draw();if(!REMOTE)return;try{gInfo=await getJson(REMOTE+'?t='+Date.now());draw()}catch(_){}}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-gupd]');if(!t||!gInfo||!gInfo.url)return;if(window.HidroNoLock)window.HidroNoLock();const url=gInfo.url;const br=plug('Browser');try{if(native&&br)await br.open({url});else window.open(url,'_blank')}catch(_){location.href=url}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',gateVer);else gateVer();
// Website: menu Setelan juga menawarkan unduhan APK (tautan dari version.json yang ditulis workflow di Firebase Hosting).
async function apkUrl(){try{const v=await getJson('version.json?t='+Date.now());return /^https:\/\//.test(v.url||'')?v.url:null}catch(_){return null}}
window.HidroUpdate={check,gateVer,keterangan,web:!native,apkUrl};
// APK: diperiksa setiap kali dibuka lagi. Website: tab bisa terbuka berhari-hari, jadi juga tiap 30 menit (paling sering 5 menit sekali).
let tCek=0;const cek=()=>{if(document.hidden||!native&&Date.now()-tCek<3e5)return;tCek=Date.now();check(false)};
if(REMOTE){setTimeout(cek,2500);document.addEventListener('visibilitychange',cek);if(!native)setInterval(cek,18e5)}
})();
