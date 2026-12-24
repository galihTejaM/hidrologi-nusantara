// ===== Parameter DAS terisi sendiri dari peta (Des 2026) =====
// Sesudah pengguna mengimpor batas DAS/sungai (KML/KMZ), DEM, atau mengganti outlet dan sub-DAS yang ikut dihitung, isian A, L, Lc, S,
// dan elevasi sungai diisi dari hasil ukur peta. Dulu pengguna harus menekan tombol "Kirim" di kartu Batas DAS dan sungai.
// Yang diisi hanya isian yang masih kosong, masih nilai contoh saat KML diimpor, atau masih sama dengan isian otomatis terakhir (#dasauto).
// Nilai yang diketik pengguna dan nilai pada pekerjaan tersimpan tidak pernah ditimpa; tombol Kirim tetap ada untuk itu.
(function(){'use strict';
const $=id=>document.getElementById(id),kartu=$('dasbox');if(!kartu)return;
const cat=document.createElement('input');cat.type='hidden';cat.id='dasauto';cat.value='{}';kartu.appendChild(cat);
const ID=['iA','iL','iLc','iS','eH','eM','eD'],sama=(a,b)=>a!==''&&b!=null&&Math.abs(+a-+b)<1e-9;
const baca=()=>{try{return JSON.parse(cat.value)||{}}catch(_){return{}}};
const pulih=()=>{const P=window.HidroProyek;return !!(P&&P.memulihkan&&P.memulihkan())};
// sungai milik DAS lain (kotak batasnya tidak bersinggungan dengan batas DAS yang baru diimpor) dibuang saat impor KML (inti.js)
const kotak=v=>v.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1/0,1/0,-1/0,-1/0]);
function sungaiCocok(){const P=PG.polys.filter(p=>p.on!==false);if(!P.length)return true;const a=kotak(PG.rivers.flatMap(r=>r.pts)),b=kotak(P.flatMap(p=>p.rings.flat()));
 return !isFinite(b[0])||(a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1])}
// hasil ukur peta dengan pembulatan yang sama seperti tombol Kirim (rivSend)
function ukur(){const o={};let N=null;try{N=PG.rivers.length?RIV||rivNet():null}catch(_){}
 const A=PG.polys.filter(p=>p.on!==false&&p.area>0).reduce((a,p)=>a+p.area,0),isi=(k,v,d)=>{if(isFinite(v))o[k]=String(+(+v).toFixed(d))};
 if(!N){if(A>0)isi('iA',A,2);return o}
 isi('iA',N.A,2);isi('iL',N.L,2);isi('iLc',N.Lc,2);isi('eH',N.zh,1);isi('eM',N.zm,1);isi('eD',N.zo,1);
 const S=isFinite(N.Ste)?N.Ste:N.Sa;if(isFinite(S)&&S>0)o.iS=S.toPrecision(4);return o}
// "Kembalikan batas sebelumnya": isian otomatis kembali ke nilai sebelum batas diganti; yang diketik pengguna sesudahnya tetap
let KB=null;const foto=()=>({v:Object.fromEntries(ID.map(k=>[k,($(k)||{}).value])),c:cat.value}),kembali=f=>{KB=f;setTimeout(()=>{if(KB===f)KB=null},5000)};
function terap(kml){const F=KB;KB=null;const M=F?F.v:ukur(),c=baca(),ubah=[];
 ID.forEach(k=>{const e=$(k);if(!e)return;const v=e.value,bebas=v===''||sama(v,c[k])||(kml&&sama(v,e.defaultValue));if(!bebas)return;
  // sungai atau elevasi belum ada: nilai contoh atau nilai peta lama dikosongkan, bukan dibiarkan milik DAS lain
  const b=M[k]===undefined?'':M[k];if(b&&!F)c[k]=b;else delete c[k];if(v!==b){e.value=b;ubah.push(k)}});
 cat.value=F?F.c:JSON.stringify(c);if(!ubah.length)return;
 try{calc();slCalc()}catch(e){console.error(e)}
 ubah.forEach(k=>$(k).dispatchEvent(new Event('change',{bubbles:true})))}
// peristiwa dicatat dulu, lalu dijalankan sesudah peta selesai digambar ulang dengan data barunya
let T=null;const tanda=()=>[PG.polys,PG.rivers,PG.dem,PG.outlet];
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};if(pulih())return;const k=/^kml(das|riv)?$/.test(t.id)?'kml':t.id==='dem'||t.id==='rivout'||t.id==='rvdasar'||'pp' in d?'peta':'';if(!k)return;
 if((k==='kml'||t.id==='dem')&&!t.files.length)return;T={k,dulu:tanda(),tunggu:k==='kml'||t.id==='dem'}},true);
const asli=window.pgRender;
if(typeof asli==='function')window.pgRender=function(){const r=asli.apply(this,arguments);
 if(T&&!pulih()&&(!T.tunggu||tanda().some((v,i)=>v!==T.dulu[i]))){const k=T.k;T=null;setTimeout(()=>{if(!pulih())terap(k==='kml')},0)}return r};
// batas DAS diimpor tetapi sub-DAS tetap: tidak ada nilai peta yang berubah, jadi isian tidak disentuh
window.HidroDasOto={lewati:()=>{T=null},ukur,terap,foto,kembali,sungaiCocok};
})();
