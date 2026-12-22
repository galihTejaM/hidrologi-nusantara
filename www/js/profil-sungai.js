// ===== Elevasi dan profil sungai utama dari batas DAS otomatis (Des 2026, permintaan pengguna: satu elevasi outlet) =====
// Bila batas DAS otomatis (delineasi.js, kartu 3.1) sudah dibuat, elevasi hulu, tengah, dan outlet sungai utama serta
// profil memanjangnya dibaca dari DEM yang sama. Outlet memakai sel alur sungai hasil geser (snap), bukan titik ujung garis
// KMZ yang bisa jatuh di lereng; titik lain diinterpolasi bilinear di garis sungai. L dan Lc tetap dari garis sungai.
// Hanya mengubah tampilan (RIV): rivNet() tetap memberi nilai asal, dan Parameter DAS berubah hanya lewat tombol Kirim.
// Hasil disimpan ringkas di #dlprof sehingga tetap ada saat pekerjaan dibuka lagi tanpa mengunduh DEM.
(function(){'use strict';
const JMAX=0.5;// km; outlet batas otomatis lebih jauh dari ini dari ujung sungai = titik tinjau berbeda, profil tidak dipakai
let S=null,dasar='halus';// dasar elevasi dan S: 'halus' = garis profil halus (pilihan pengguna, bawaan), 'asli' = data DEM apa adanya
const kunci=N=>[N.out.k,N.path.length,N.L.toFixed(3)].join('|');
const jarak=(a,b)=>Math.hypot((a[0]-b[0])*111.32*Math.cos(a[1]*Math.PI/180),(a[1]-b[1])*110.57);
// kemiringan ekivalen Taylor–Schwarz m ruas sama panjang: S = [L / Σ(Li/√Si)]²; profil diratakan agar tidak turun ke arah hulu
function seq(prof,L){const m=10,zz=[];let run=prof[0][1];prof.forEach(p=>{run=Math.max(run,p[1]);zz.push(run)});let s=0;
 for(let i=0;i<m;i++){const a=Math.round(i*(prof.length-1)/m),b=Math.round((i+1)*(prof.length-1)/m),li=(prof[b][0]-prof[a][0])*1000,si=Math.max(1e-5,(zz[b]-zz[a])/li);s+=li/Math.sqrt(si)}
 return Math.pow(L*1000/s,2)}
// Garis profil halus. Dasar sungai tidak turun ke arah hulu; naik-turun
// kecil berasal dari sel DEM yang mengenai lereng lembah. Dua langkah:
//  1. regresi isotonik (pool adjacent violators; Barlow dkk., 1972): garis tidak turun dengan jumlah kuadrat selisih terkecil,
//     yaitu rata-rata data pada setiap bagian yang melawan arah aliran;
//  2. rata-rata bergerak Gauss σ = 2,5% L; ujung dicerminkan ganjil sehingga nilai ujung tetap dan garis tetap tidak turun.
function halus(prof){const P=prof.filter(q=>isFinite(q[1])),n=P.length;if(n<5)return P;const B=[];
 P.forEach(q=>{B.push([q[1],1]);while(B.length>1&&B[B.length-2][0]>B[B.length-1][0]){const b=B.pop(),a=B[B.length-1];a[0]=(a[0]*a[1]+b[0]*b[1])/(a[1]+b[1]);a[1]+=b[1]}});
 const v=[];B.forEach(b=>{for(let i=0;i<b[1];i++)v.push(b[0])});
 const s=Math.max(1,.025*(n-1)),r=Math.min(n-1,Math.ceil(3*s)),w=[];for(let k=0;k<=r;k++)w.push(Math.exp(-k*k/(2*s*s)));
 const at=i=>i<0?2*v[0]-v[-i]:i>=n?2*v[n-1]-v[2*(n-1)-i]:v[i];
 return P.map((q,i)=>{let a=0,t=0;for(let k=-r;k<=r;k++){const g=w[Math.abs(k)];a+=g*at(i+k);t+=g}return[q[0],a/t]})}
// titik sungai pada jarak d (km) dari outlet
function titik(N,d){const c=N.cum,p=N.path;let j=1;while(j<c.length-1&&c[j]<d)j++;const t=(d-c[j-1])/((c[j]-c[j-1])||1);return[p[j-1][0]+t*(p[j][0]-p[j-1][0]),p[j-1][1]+t*(p[j][1]-p[j-1][1])]}
// R = hasil HidroDelineasi.deliniasi, N = hasil rivNet; {jauh} atau null bila tidak bisa dipakai
function hitung(R,N){if(!R||!N||!(N.L>0)||!isFinite(R.zo))return null;const jr=jarak(R.outlet,N.path[0]);if(jr>JMAX)return{jauh:jr};
 const z=d=>{const q=titik(N,d);return demAt(q[0],q[1],R.G)},n=Math.min(400,Math.max(20,Math.round(N.L/0.1))),p=[+R.zo.toFixed(2)];
 for(let i=1;i<=n;i++){const v=z(N.L*i/n);p.push(isFinite(v)?+v.toFixed(2):null)}
 const zm=z(N.L/2),zh=z(N.L);if(!isFinite(zm)||!isFinite(zh))return null;
 return{v:1,k:kunci(N),src:R.G.sumber,geser:Math.round(R.geser),zo:p[0],zm:+zm.toFixed(2),zh:+zh.toFixed(2),p}}
const sah=o=>!!o&&o.v===1&&typeof o.k==='string'&&[o.zo,o.zm,o.zh].every(Number.isFinite)&&Array.isArray(o.p)&&o.p.length>1&&o.p.length<=401;
// pasang elevasi 3.1 pada hasil rivNet (dipanggil rivHtml); N tidak berubah bila belum ada batas otomatis yang cocok
function terap(N){const R=window.HidroDelin&&HidroDelin.res;let o=S&&S.k===kunci(N)?S:null;
 if(!o&&R){const h=hitung(R,N);if(h&&h.jauh)N.jauh31=h.jauh;else if(h){o=S=h;tulis()}}
 if(!o)return pilih(N);const n=o.p.length-1;
 N.zo=o.zo;N.zm=o.zm;N.zh=o.zh;N.zsrc='del';N.del31={geser:+o.geser||0,src:o.src==='dem'?'dem':'web'};
 N.prof=o.p.map((v,i)=>[N.L*i/n,Number.isFinite(v)?v:NaN]);N.Seq=N.prof.every(q=>isFinite(q[1]))?seq(N.prof,N.L):NaN;return pilih(N)}
// elevasi hulu, tengah, hilir dan kemiringan dari garis halus atau data asli (#rvdasar); hanya untuk profil dari DEM
function pilih(N){if(N.zsrc!=='del'&&N.zsrc!=='dem'||!N.prof||!isFinite(N.zo)||!isFinite(N.zh))return N;const H=halus(N.prof);if(H.length<5)return N;N.profH=H;N.dasar=dasar;
 if(dasar!=='halus')return N;const di=x=>{let j=1;while(j<H.length-1&&H[j][0]<x)j++;const a=H[j-1],b=H[j];return a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0])||1)};
 N.zo=H[0][1];N.zm=di(N.L/2);N.zh=H[H.length-1][1];N.Seq=H.length===N.prof.length?seq(H,N.L):NaN;return N}

const inp=document.createElement('input');inp.type='hidden';inp.id='dlprof';(document.querySelector('main')||document.body).appendChild(inp);
function tulis(){const v=S?JSON.stringify(S):'';if(inp.value===v)return;inp.value=v;setTimeout(()=>inp.dispatchEvent(new Event('input',{bubbles:true})),0)}
function hapus(){S=null;tulis()}
// gambar ulang hanya bagian sungai di 3.1 dan peta cetak (tab 10); peta Leaflet dan kartu lain tidak disentuh
function gambar(){const el=document.getElementById('rivcard');if(!el){pgRender();return}el.outerHTML=rivHtml();if(PLH){pgHtml();document.getElementById('p7').innerHTML=PLH;try{plBind()}catch(_){}}
 if(window.HidroSdTab)HidroSdTab.pasang()}
// batas otomatis baru dibuat (delineasi.js): hitung ulang dari hasil terbaru
function baru(){hapus();gambar()}
inp.addEventListener('change',()=>{let o=null;try{o=JSON.parse(inp.value||'null')}catch(_){}S=sah(o)?o:null;pgRender()});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='rvdasar'){dasar=e.target.value==='asli'?'asli':'halus';gambar()}});
// DEM pekerjaan diganti pengguna: hasil dari DEM lama tidak berlaku (DEM global yang disimpan dari 3.1 adalah DEM yang sama).
// Saat pekerjaan dipulihkan, berkas diputar lebih dulu, baru #dlprof diisi, sehingga hasil tersimpan tidak hilang.
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='dem'&&t.files&&t.files.length&&!t.files[0].name.startsWith('dem-global_')){hapus();if(window.HidroDelin)HidroDelin.res=null}},true);
document.addEventListener('click',e=>{if(e.target&&e.target.id==='demdel'&&S&&S.src==='dem'){hapus();if(window.HidroDelin)HidroDelin.res=null}},true);
window.HidroProfil={seq,halus,hitung,terap,baru};
})();
