// ===== Layar pemuatan: menyiapkan dan memindai aset =====
// 1) Aset aplikasi: SHA-256 tiap berkas dibandingkan dengan asset-manifest.json yang dibuat saat build.
// 2) Pustaka penting termuat (Excel, data contoh, modul hitung).
// 3) Proyek tersimpan di perangkat: isian terbaca dan berkas unggahan masih utuh.
// Bila ada yang rusak, hasilnya ditampilkan dengan pilihan tindakan; aplikasi tidak diam-diam lanjut.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const el=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t0=Date.now(),MIN=900;
function step(txt,p){const s=el('bstep'),b=el('bbar');if(s)s.textContent=txt;if(b&&p!=null)b.style.width=Math.round(p*100)+'%'}
const hex=buf=>[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function scanAssets(){let man;try{const r=await fetch('asset-manifest.json',{cache:'no-store'});if(!r.ok)return {skip:true};man=await r.json()}catch(_){return {skip:true}}
 const L=man.berkas||[],bad=[];let bytes=0;
 if(!(window.crypto&&crypto.subtle))return {skip:true,why:'crypto'};
 for(let i=0;i<L.length;i++){const a=L[i];step(T('Memindai aset {i}/{n}: {f}',{i:i+1,n:L.length,f:a.f}),0.1+0.6*(i/L.length));
  try{const r=await fetch(a.f,{cache:'no-store'});if(!r.ok){bad.push({f:a.f,why:T('tidak ditemukan')});continue}const b=await r.arrayBuffer();bytes+=b.byteLength;
   if(b.byteLength!==a.n){bad.push({f:a.f,why:T('ukuran {a} B, seharusnya {b} B',{a:b.byteLength,b:a.n})});continue}
   if(hex(await crypto.subtle.digest('SHA-256',b))!==a.h)bad.push({f:a.f,why:T('isi berubah (checksum tidak cocok)')})}catch(e){bad.push({f:a.f,why:e.message})}}
 return {n:L.length,bytes,bad}}
function scanLibs(){const need=[ // SheetJS (XLSX) sengaja dimuat setelah halaman siap (index.html), jadi tidak diperiksa di sini
 ['DEF',T('data contoh Way Apu')],['DEFGIS',T('batas DAS contoh')],['calc',T('modul hitung hidrograf')],['HidroProyek',T('manajer proyek')]],bad=[];
 for(const [k,nm] of need){let ok=false;try{ok=typeof window[k]!=='undefined'||typeof eval(k)!=='undefined'}catch(_){ok=false}if(!ok)bad.push({f:nm,why:T('gagal dimuat')})}return bad}
function scanProjects(){return new Promise(ok=>{let r;try{r=indexedDB.open('hidro-proyek')}catch(_){return ok({n:0,bad:[]})}
 r.onerror=()=>ok({n:0,bad:[],err:T('basis data proyek tidak bisa dibuka')});
 r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains('p')){db.close();return ok({n:0,bad:[]})}
  const tx=db.transaction(['p','f'],'readonly'),P=tx.objectStore('p').getAll(),F=tx.objectStore('f').getAll();
  tx.oncomplete=()=>{const fs={};(F.result||[]).forEach(x=>fs[x.k]=x);const bad=[];
   (P.result||[]).forEach(p=>{const why=[];if(!p.id||!p.name)why.push(T('identitas proyek kosong'));if(p.fields&&typeof p.fields!=='object')why.push(T('isian tidak terbaca'));
    (p.order||[]).forEach(k=>{const x=fs[p.id+'|'+k];if(!x||!Array.isArray(x.files)||!x.files.length)why.push(T('berkas {f} hilang',{f:k}));else x.files.forEach(f=>{if(!(f.blob instanceof Blob)||!f.blob.size)why.push(T('berkas {f} kosong/rusak',{f:f.name}))})});
    if(why.length)bad.push({id:p.id,f:p.name||p.id,why:why.join('; ')})});
   db.close();ok({n:(P.result||[]).length,bad})};tx.onerror=()=>{db.close();ok({n:0,bad:[],err:T('gagal membaca proyek')})}}})}
function done(){const b=el('boot');if(!b)return;b.classList.add('off');setTimeout(()=>b.remove(),400);document.documentElement.classList.remove('booting')}
async function run(){try{
 step(T('Menyiapkan aplikasi…'),0.05);const A=await scanAssets();
 step(T('Memeriksa pustaka…'),0.75);const Lb=scanLibs();
 step(T('Memeriksa proyek tersimpan…'),0.85);const Pj=await scanProjects();
 step(T('Selesai'),1);
 const sum=(A.skip?T('Pemindaian checksum dilewati (versi pengembangan)'):T('{n} aset ({m} MB) diperiksa',{n:A.n,m:(A.bytes/1e6).toLocaleString(window.HidroI18n?HidroI18n.locale():'id-ID',{maximumFractionDigits:1})}))+' · '+T('{n} proyek diperiksa',{n:Pj.n});
 window.HidroBoot={assets:A,libs:Lb,projects:Pj,summary:sum,ms:Date.now()-t0};
 const badA=(A.bad||[]).concat(Lb),badP=Pj.bad||[];
 if(!badA.length&&!badP.length&&!Pj.err){const s=el('bsum');if(s)s.textContent='✓ '+sum;await new Promise(r=>setTimeout(r,Math.max(0,MIN-(Date.now()-t0))));return done()}
 const box=el('bres');box.innerHTML=`${badA.length?`<div class="bbad"><b>${T('{n} aset aplikasi rusak atau hilang',{n:badA.length})}</b><ul>${badA.map(x=>`<li><code>${esc(x.f)}</code>: ${esc(x.why)}</li>`).join('')}</ul><span>${T('Pasang ulang APK terbaru dari halaman rilis agar hitungan tidak keliru.')}</span></div>`:''}
  ${Pj.err?`<div class="bbad"><b>${esc(Pj.err)}</b></div>`:''}
  ${badP.length?`<div class="bbad"><b>${T('{n} proyek di perangkat bermasalah',{n:badP.length})}</b><ul>${badP.map(x=>`<li><b>${esc(x.f)}</b>: ${esc(x.why)} <button type="button" class="bbtn2" data-boot-del="${esc(x.id)}">${T('Hapus salinan lokal')}</button></li>`).join('')}</ul><span>${T('Jika Anda masuk dengan akun, salinan dari cloud akan diunduh ulang setelah salinan lokal dihapus.')}</span></div>`:''}
  <div class="bact">${badA.length?'<button type="button" class="bbtn2" data-boot="rel">'+T('Buka halaman rilis')+'</button>':''}<button type="button" class="gbtn" data-boot="go">${T('Lanjutkan')}</button></div>`;
 el('boot').classList.add('warn')}catch(e){console.error(e);done()}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-boot],[data-boot-del]');if(!t)return;
 if(t.dataset.boot==='go')return done();
 if(t.dataset.boot==='rel'){const u='https://github.com/galihTejaM/analisa-hidrologi-rilis/releases/latest';const c=window.Capacitor,br=c&&c.registerPlugin?c.registerPlugin('Browser'):null;if(br&&c.isNativePlatform())br.open({url:u});else window.open(u,'_blank');return}
 if(t.dataset.bootDel&&window.HidroProyek){window.HidroProyek.del(t.dataset.bootDel).then(()=>{t.closest('li').innerHTML='<i>'+T('salinan lokal dihapus')+'</i>'})}});
if(document.readyState==='complete')run();else window.addEventListener('load',run);
})();
