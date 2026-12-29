// ===== Peringatan yang mengikuti kondisi DAS di kartu Parameter DAS (3.3) =====
// Tiap butir: nilai sekarang, pembandingnya di DAS ini, pengaruhnya pada Qp, dan kartu perbaikannya. Penilaian di waspada-das.js; isian tidak pernah diubah.
(function(){'use strict';
const W=HidroWaspada,alur=document.getElementById('alurbox');if(!alur)return;
const kotak=document.createElement('div');kotak.id='wdbox';alur.before(kotak);
const g=(v,d=1)=>isFinite(v)?f(v,d):'-',S_=v=>f(+v.toPrecision(3),v<.001?6:v<.01?5:4),NM={L:'L',Lc:'Lc',S:'S',Lr:'Lr',CN:'CN'},UN={L:' km',Lc:' km',Lr:' km',S:'',CN:''},ang=(k,v)=>(k==='S'?S_(v):g(v,k==='CN'?1:2))+UN[k];
// debit 2 tahun DAS utuh: tidak bergantung pada v, supaya rentang v tidak bergeser saat v diubah
function q2(L){return simpanL(L,'q2utuh','',()=>{const i=R.T.indexOf(2);if(i<0)return NaN;const P=pq(L.met,i)*arfK(0,2);return P>0?Math.max(...sdBanjir(Object.assign({},L,L.lump||{},{sd:null}),P,2,[HidroHss.utama()]).q[HidroHss.utama()]):NaN})}
function rentang(){const L=typeof LAST!=='undefined'?LAST:null;if(!L)return null;try{return W.rentangV(SB.S0>0?SB.S0:L.S,q2(L))}catch(e){console.error(e);return null}}
// Qp desain bila baris atau v diganti nilai pembanding (hitungan coba, isian tetap)
function qp(L,rows,v){const v0=SB.v,k=HidroHss.utama();SB.v=v;try{const D=sdRun(L.sd.base,rows,L.P24,L.isPMF?'III':'II',undefined,[k]);return D?Math.max(...qbTot(D.q[k].qd,L.QB)):NaN}finally{SB.v=v0}}
const sekarang=L=>L['m'+HidroHss.utama()],akibat=(a,q)=>isFinite(a)?` <span>Dengan nilai itu Qp menjadi ${g(a)} m³/s, sekarang ${g(q)} m³/s.</span>`:'';
const nama=(x,fn)=>`<span class="notr">${x.map(w=>esc(w.nm)+(fn?` (${fn(w)})`:'')).join(', ')}</span>`;
const JUDUL={Lpendek:'L terlalu pendek untuk luasnya.',Lpanjang:'L terlalu panjang untuk luasnya.',Lc:'Lc lebih panjang dari L.',nol:'Nilai harus lebih dari 0.',Ssatuan:'S tidak mungkin sebesar ini.',Lr:'Jarak alur Lr melebihi panjang sungai utama.',CN:'CN di luar rentang 30–100.',CNbeda:'CN berbeda dari peta tutupan lahan.'};
const ALASAN={Lpendek:'Jalur aliran terpanjang tidak mungkin kurang dari √(A/π). Periksa L dan satuannya (km).',Lpanjang:'L lebih dari 6·√A. Periksa satuannya (km).',Lc:'Lc diukur pada jalur yang sama, sehingga tidak dapat melebihi L.',nol:'Isi pada tabel di atas.',Ssatuan:'S ditulis dalam m/m, bukan persen.',Lr:'Lr diukur sepanjang sungai sampai titik tinjau.',CN:'Periksa tutupan lahan dan jenis tanahnya.',CNbeda:'Bedanya lebih dari 10%.'};
function butir(L){const o=[],v=SB.v,q=sekarang(L),rows=SB.rows;
 if(SB.m==='v'&&KV.alur!=='cocok'&&rows.some(r=>r.on&&r.Lr>0)){const r=rentang(),n=r?W.nilaiV(v,r):'';
  if(n==='rendah'||n==='tinggi')o.push(`<b>${n==='rendah'?'v lebih rendah dari taksiran untuk sungai ini.':'v lebih tinggi dari taksiran untuk sungai ini.'}</b> <span>Isian ${g(v)} m/s, taksiran ${g(r.lo)}–${g(r.hi)} m/s menurut kemiringan sungai ${S_(r.S)} dan debit 2 tahun ${g(r.Q2,0)} m³/s.</span> <span>Dalam rentang itu Qp menjadi ${g(qp(L,rows,r.lo))}–${g(qp(L,rows,r.hi))} m³/s, sekarang ${g(q)} m³/s.</span> ${HidroLokasi.isi('kalib','kv1','Pastikan di')}`);
  else if(r&&r.kurang==='curam')o.push('<b>Sungai ini sangat curam.</b> <span>Rentang v tidak ditaksir karena kemiringannya di luar batas rumus (0,09).</span> '+HidroLokasi.data('kalib','kv1'))}
 const X=W.baris(rows,SB.ukur,L.L,{ukurSah:!HidroDemPerangkat.kurang('dem'),cnPeta:KV.pakai||HidroCnSub.pakai()==='das'?null:sbCnOf,kecil:r=>sbKecil(r,rows.reduce((a,x)=>a+x.A,0))}),per={};X.forEach(w=>(per[w.j+(['beda','taksir','nol'].includes(w.j)?w.k:'')]=per[w.j+(['beda','taksir','nol'].includes(w.j)?w.k:'')]||[]).push(w));
 Object.values(per).forEach(x=>{const {j,k}=x[0];
  if(j==='taksir'){o.push(`<b class="notr">${NM[k]}</b> <b>belum terukur dari peta.</b> ${nama(x)}. <span>Sementara diturunkan dari nilai DAS utuh.</span> ${HidroLokasi.data('impor')}`);return}
  if(j==='beda'||j==='CNbeda'){const R2=rows.map((r,i)=>{const w=x.find(w=>w.i===i);return w?Object.assign({},r,{[k]:w.u}):r});
   o.push(`${j==='beda'?`<b class="notr">${NM[k]}</b> <b>berbeda lebih dari 25% dari hasil ukur peta.</b>`:`<b>${JUDUL[j]}</b> <span>${ALASAN[j]}</span>`} ${nama(x,w=>`${ang(k,w.v)} → ${ang(k,w.u)}`)}.${akibat(qp(L,R2,v),q)} ${j==='beda'?HidroLokasi.isi('batas','','Periksa petanya di'):HidroLokasi.isi('cn','','Periksa di')}`);return}
  o.push(`${j==='nol'?`<b class="notr">${NM[k]}:</b> `:''}<b>${JUDUL[j]}</b> ${nama(x,w=>ang(k,w.v)+(w.b>0&&j!=='Ssatuan'?(j==='Lpendek'?' < ':' > ')+ang(k,w.b):''))}. <span>${ALASAN[j]}</span>${j==='CN'?' '+HidroLokasi.isi('cn','','Periksa di'):''}`)});
 return o}
// dasar taksiran ditulis di Rincian kartu yang sudah ada (satu Rincian per kartu): butir Rumus dan Catatan
function keterangan(x){const li=[...document.querySelectorAll('#dasbox details.rin li')];[li[0],li[2]].forEach((e,i)=>{if(!e)return;let s=e.querySelector('.wdk');if(!s){s=document.createElement('span');s.className='wdk';e.append(s)}if(s._h!==x[i]){s._h=x[i];s.innerHTML=x[i]}})}
let lama=null,tm=0;
function gambar(){tm=0;const L=typeof LAST!=='undefined'?LAST:null,p=document.getElementById('p6');if(!p||p.classList.contains('hid'))return;let h='',ket=['',''];
 if(L&&L.sd&&SB.rows&&SB.rows.length){const o=butir(L),r=SB.m==='v'?rentang():null;
  h=o.length?`<div class="w utuh mt"><b>Perlu diperiksa untuk DAS ini (${o.length})</b><ul class="wdu">${o.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'<div class="ok mt">Parameter sub-DAS sesuai dengan kondisi DAS ini.</div>';
  ket=[r&&!r.kurang?` <b>Taksiran v:</b> <span>kecepatan rambat c = dQ/dA (Cunge, 1969) dari rumus Manning, lebar sungai ${g(r.B,0)} m = 7,2·√Q2 (Andreadis dkk., 2013), ${r.landai?'n 0,030–0,050 (Chow, 1959)':'n menurut Jarrett (1984) ±25%'}, dan debit ½·Q2 sampai Q2.</span>`:'',' <b>Batas aplikasi, bukan patokan baku:</b> <span>beda 25% dari hasil ukur peta, beda CN 10%, dan L 6·√A.</span> <span>Taksiran tidak menggantikan kalibrasi dengan debit terukur, dan isian Anda tidak diubah.</span>']}
 keterangan(ket);
 if(h===lama)return;lama=h;kotak.innerHTML=h}
const nanti=()=>{if(!tm)tm=setTimeout(()=>{try{gambar()}catch(e){console.error(e)}},120)};
const asli=window.calc;if(typeof asli==='function')window.calc=function(){const r=asli.apply(this,arguments);nanti();return r};
document.addEventListener('change',e=>{if(e.target.id==='kvcal')nanti()});const nv=document.getElementById('nv');if(nv)nv.addEventListener('click',nanti);
window.HidroWaspadaKartu={rentang,gambar};nanti();
})();
