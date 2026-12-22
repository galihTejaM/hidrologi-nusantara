// Versi Capacitor: core, android, dan cli harus sama persis, terkunci di package-lock.json, dan tidak di bawah
// versi yang menutup CVE-2026-103922 (GHSA-rvm3-566m-v7fv) sekaligus memuat pengaman akses berkas (8.7.1).
// Hanya membaca package.json dan package-lock.json, tanpa internet.
const path=require('path'),AKAR=path.join(__dirname,'..','..'),MINIMAL='8.7.1';
const p=require(path.join(AKAR,'package.json')),kunci=require(path.join(AKAR,'package-lock.json')).packages;
let gagal=0;const cek=(n,ok,k='')=>{if(!ok)gagal++;console.log(`${ok?'✓':'✗'} ${n}${k?' — '+k:''}`)};
const angka=v=>v.split('.').map(Number),cukup=(v,m)=>{const a=angka(v),b=angka(m);for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];return true};
const tulis={core:p.dependencies['@capacitor/core'],android:p.dependencies['@capacitor/android'],cli:p.devDependencies['@capacitor/cli']};
cek('versi ditulis tetap (tanpa ^ atau ~)',Object.values(tulis).every(v=>/^\d+\.\d+\.\d+$/.test(v)),JSON.stringify(tulis));
cek('core, android, dan cli sama',new Set(Object.values(tulis)).size===1);
for(const [n,v] of Object.entries(tulis)){
 const letak=Object.keys(kunci).filter(k=>k.endsWith('node_modules/@capacitor/'+n));
 cek(`${n}: satu salinan di package-lock.json, versi sama`,letak.length===1&&kunci[letak[0]].version===v,letak.map(k=>kunci[k].version).join(', '));
 cek(`${n}: minimal ${MINIMAL}`,cukup(v,MINIMAL),v)}
console.log(gagal?`${gagal} cek gagal`:'Semua cek versi Capacitor lulus');process.exit(gagal?1:0);
