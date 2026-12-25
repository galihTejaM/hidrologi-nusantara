// ===== Simpanan peta di perangkat (IndexedDB hidro-peta), dipakai kartu 10.4 dan 10.5 =====
// Petak citra dan relief, potongan berkas elevasi dan tutupan lahan, serta hitungan banjir 2D terakhir tiap Pekerjaan.
// Isinya hanya salinan yang bisa diunduh atau dihitung lagi: tidak ikut ke cloud, dan bila simpanan gagal aplikasi tetap berjalan seperti tanpa simpanan.
// Tiap jenis punya batas sendiri (ukuran DAS Way Apu: peta 3–5 MB, medan 9–16 MB, hasil 2 MB per kartu); yang paling lama tidak dipakai dihapus lebih dulu.
(function(){'use strict';
const NAMA='hidro-peta',MB=1e6,BATAS={peta:50*MB,medan:150*MB,hasil:100*MB},SISA=200*MB,SEGAR=36e5;// SISA = ruang kosong yang selalu ditinggalkan untuk data Pekerjaan
let buka_=null,D=null;// D = daftar isi: kunci → {k, j: jenis, n: byte, t: terakhir dipakai}
const janji=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const buka=()=>buka_||(buka_=(async()=>{const r=indexedDB.open(NAMA,1);r.onupgradeneeded=()=>{r.result.createObjectStore('isi');r.result.createObjectStore('daftar',{keyPath:'k'})};const db=await janji(r);db.onversionchange=()=>db.close();
 D=new Map((await janji(db.transaction('daftar').objectStore('daftar').getAll())).map(v=>[v.k,v]));return db})().catch(()=>null));
// satu transaksi tulis; f menerima kedua wadah
async function tulis(f){const db=await buka();if(!db)return false;try{const t=db.transaction(['isi','daftar'],'readwrite'),s=new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=()=>no(t.error)});f(t.objectStore('isi'),t.objectStore('daftar'));await s;return true}catch(_){return false}}
const jumlah=j=>{let n=0;for(const v of D.values())if(!j||v.j===j)n+=v.n;return n};
async function buang(K){for(const k of K)D.delete(k);return K.length?tulis((i,d)=>K.forEach(k=>{i.delete(k);d.delete(k)})):true}
async function ambil(k){const db=await buka();if(!db||!D.has(k))return null;try{const o=await janji(db.transaction('isi').objectStore('isi').get(k)),v=D.get(k);if(o===undefined){D.delete(k);return null}
  if(v&&Date.now()-v.t>SEGAR){v.t=Date.now();tulis((_,d)=>d.put(v))}return o}catch(_){return null}}
let ruang=null;// sisa ruang menurut peramban, ditanyakan paling sering tiap 30 detik
const cukup=async n=>{if(!navigator.storage||!navigator.storage.estimate)return true;if(!ruang||Date.now()-ruang.t>3e4)ruang={t:Date.now(),p:navigator.storage.estimate().then(e=>e.quota-e.usage).catch(()=>Infinity)};return await ruang.p>n+SISA};
async function taruh(k,j,isi,n){if(!await buka()||n>BATAS[j]||!await cukup(n))return false;const lama=D.get(k);let lebih=jumlah(j)-(lama?lama.n:0)+n-BATAS[j];
 if(lebih>0){lebih+=BATAS[j]*.1;const K=[];for(const v of[...D.values()].filter(v=>v.j===j&&v.k!==k).sort((a,b)=>a.t-b.t)){if(lebih<=0)break;lebih-=v.n;K.push(v.k)}await buang(K)}
 const v={k,j,n,t:Date.now()};D.set(k,v);if(await tulis((i,d)=>{i.put(isi,k);d.put(v)}))return true;if(lama)D.set(k,lama);else D.delete(k);return false}
// ---------- petak gambar ----------
// Paling banyak 8 unduhan sekaligus, jadi batas waktu dihitung sejak petaknya benar-benar diminta.
const antre=[],jalan=new Map();let aktif=0;
const giliran=()=>new Promise(ok=>{if(aktif<8){aktif++;ok()}else antre.push(ok)}),lepas=()=>{const f=antre.shift();if(f)f();else aktif--};
async function unduh(url,ms){await giliran();const h=new AbortController(),t=setTimeout(()=>h.abort(),ms);try{const r=await fetch(url,{signal:h.signal});if(!r.ok)throw new Error('petak '+r.status);return await r.arrayBuffer()}finally{clearTimeout(t);lepas()}}
async function jadiGambar(b){const u=URL.createObjectURL(new Blob([b])),i=new Image();try{i.src=u;await i.decode();return i}finally{URL.revokeObjectURL(u)}}
// gambar dari simpanan, atau diunduh lalu disimpan. luring = hanya dari simpanan (null bila belum ada)
function gambar(url,{ms=20000,luring=false}={}){if(luring)return ambil(url).then(b=>b?jadiGambar(b):null).catch(()=>null);if(jalan.has(url))return jalan.get(url);
 const p=(async()=>{const b=await ambil(url);if(b)try{return await jadiGambar(b)}catch(_){await buang([url])}
  const x=await unduh(url,ms),i=await jadiGambar(x);taruh(url,'peta',x,x.byteLength);return i})().finally(()=>jalan.delete(url));jalan.set(url,p);return p}
// ---------- hitungan banjir terakhir ----------
// Larik bertipe dipisahkan dari kerangka objeknya lalu dimampatkan satu per satu, supaya tidak perlu salinan utuh di memori.
const LARIK={Uint8Array,Int8Array,Uint8ClampedArray,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array},byte=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
function pisah(o,A){if(ArrayBuffer.isView(o)){A.push(o);return{$larik:o.constructor.name,n:o.length}}if(Array.isArray(o))return o.map(v=>pisah(v,A));if(o&&typeof o==='object')return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,pisah(v,A)]));return o}
function gabung(o,A){if(Array.isArray(o))return o.map(v=>gabung(v,A));if(!o||typeof o!=='object')return o;if(o.$larik){const a=new LARIK[o.$larik](o.n);A.push(a);return a}return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,gabung(v,A)]))}
const kunciHasil=(id,kartu)=>`hasil|${id}|${kartu}`,adaMampat=()=>typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
// cap = sidik ringkasan yang tersimpan di Pekerjaan; hasil hanya dibuka lagi bila capnya sama
async function simpanHasil(id,kartu,cap,o){if(!id||!adaMampat()||!await buka())return false;try{const A=[],r=pisah(o,A),m=new CompressionStream('deflate-raw'),b=new Response(m.readable).arrayBuffer(),w=m.writable.getWriter();for(const a of A)if(a.byteLength)await w.write(byte(a));await w.close();const B=await b;return await taruh(kunciHasil(id,kartu),'hasil',{cap,r,b:B},B.byteLength)}catch(_){return false}}
async function bacaHasil(id,kartu,cap){if(!id||!adaMampat())return null;const s=await ambil(kunciHasil(id,kartu));if(!s||s.cap!==cap)return null;
 try{const A=[],o=gabung(s.r,A),m=new Blob([s.b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),B=A.filter(a=>a.byteLength).map(byte);let i=0,p=0;
  for(;;){const{done,value}=await m.read();if(done)break;for(let q=0;q<value.length;){if(i>=B.length)return null;const n=Math.min(value.length-q,B[i].length-p);B[i].set(value.subarray(q,q+n),p);q+=n;p+=n;if(p===B[i].length){i++;p=0}}}
  return i===B.length?o:null}catch(_){return null}}
const hapusHasil=async id=>{if(await buka())await buang([...D.keys()].filter(k=>k.startsWith(`hasil|${id}|`)))};
// ---------- ukuran dan pengosongan (Setelan) ----------
async function ukuran(){const a=await buka(),o={ada:!!a,batas:BATAS};for(const j in BATAS)o[j]=a?jumlah(j):0;o.semua=o.peta+o.medan+o.hasil;return o}
async function kosongkan(){if(!await buka())return false;D.clear();return tulis((i,d)=>{i.clear();d.clear()})}
window.HidroSimpananPeta={ambil,taruh,gambar,simpanHasil,bacaHasil,hapusHasil,ukuran,kosongkan};
})();
