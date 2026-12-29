// ===== Impor sub-DAS, batas DAS, dan sungai lewat tiga isian terpisah (Des 2026) =====
// #kml = sub-DAS (id lama, berkas gabungan tetap terbaca), #kmldas = batas DAS, #kmlriv = sungai. Tiap isian menyimpan berkasnya sendiri.
// Sub-DAS (PG.polys) tetap dasar hitungan: luas, CN, dan debit. Batas DAS (PG.das) hanya untuk garis batas di peta, kotak potong DEM, dan
// pemeriksaan luas; bila tidak ada sub-DAS impor, batas DAS dipakai sebagai satu poligon hitungan.
// Sungai dari isian Sungai didahulukan, lalu garis di berkas sub-DAS, lalu garis di berkas batas DAS.
(function(){'use strict';
const ID={kml:'sub',kmldas:'das',kmlriv:'riv'},UTAMA={riv:3,kml:2,das:1},BEDA=.01;
const $=id=>document.getElementById(id),pulih=()=>{const P=window.HidroProyek;return !!(P&&P.memulihkan&&P.memulihkan())};
Object.assign(PG,{das:null,polyAsal:'',rivAsal:'',dasMsg:'',rivMsg:''});
// isi berkas sub-DAS terakhir dan data awal pekerjaan (contoh, atau kosong), dipasang lagi bila batas DAS atau sungai dihapus
const asli={polys:null,lines:null},awal={polys:[],lines:[]};
const N=x=>`<span class="notr">${x}</span>`,S=t=>`<span>${t}</span>`;

// ---------- baca berkas ----------
const simpanan=new WeakMap();
async function bacaSatu(fl){if(simpanan.has(fl))return simpanan.get(fl);const buf=await fl.arrayBuffer(),u=new Uint8Array(buf,0,Math.min(2,buf.byteLength)),
  isi=u[0]===0x50&&u[1]===0x4b?await unzipKml(buf):[new TextDecoder().decode(buf)],r={isi,k:isi.map(parseKml)};simpanan.set(fl,r);return r}
async function baca(files){const o={polys:[],pts:[],lines:[],isi:[],nama:[]};for(const fl of files){const r=await bacaSatu(fl);o.isi.push(...r.isi);
  r.k.forEach(k=>{o.polys.push(...k.polys.map(p=>({name:p.name,rings:p.rings.slice(),on:true})));o.pts.push(...k.pts);o.lines.push(...k.lines)});o.nama.push(fl.name)}return o}
const kosong=K=>K.isi.some(t=>t.includes('"hidro-kosong"'));
function titik(pts){let m=0;pts.forEach(p=>{const s=GPMALL.find(x=>nrmK(x.name)==nrmK(p.name));if(s){PG.coords[s.name]=ctrC(p.lon,p.lat,PG.cell/2);m++}});return m}

// ---------- sungai ----------
function sungai(lines,dari){if(!PG.rivAsal&&PG.rivers.length)awal.lines=PG.rivers;PG.rivers=lines;PG.rivAsal=lines.length?dari:'';PG.outlet=null;RIV=null}
// garis dari berkas gabungan hanya dipakai bila tidak ada sungai dari sumber yang lebih utama untuk DAS yang sama
const boleh=dari=>!PG.rivers.length||(UTAMA[PG.rivAsal]||0)<=UTAMA[dari]||!HidroDasOto.sungaiCocok();
// sesudah poligon diganti: garis dari berkas yang sama dipakai; sungai milik DAS lain dibuang
function sesuaikan(lines,dari,ganti){if(lines.length&&boleh(dari)){sungai(lines,dari);return lines.length}if(ganti&&PG.rivers.length&&!HidroDasOto.sungaiCocok())sungai([],'');return 0}

const sungaiLama=()=>{const L=asli.lines||awal.lines;sungai(L,asli.lines?'kml':'');if(!HidroDasOto.sungaiCocok())sungai([],'')};

// ---------- terapkan ----------
// dipanggil inti.js sesudah berkas sub-DAS dibaca; mengembalikan jumlah ruas sungai yang dipakai
function sub(polys,lines){asli.lines=lines.length?lines:null;if(polys.length){asli.polys=polys;PG.polyAsal='kml';
 // berkas berisi batas DAS sekaligus sub-DAS: batasnya tidak ikut dihitung. Centangnya tersimpan; saat pekerjaan dibuka, centang tersimpan yang berlaku
 if(!pulih()){const i=induk(polys,.1);if(i>=0)polys[i].on=false}}return sesuaikan(lines,'kml',polys.length>0)}
// Berkas batas DAS → satu DAS. Bila satu poligon memuat semua yang lain, hanya poligon itu yang dipakai agar luas tidak terhitung ganda
function satuDas(P){const i=P.length>1?induk(P,0):0,Q=i>=0?[P[i]]:P;return{name:Q.length===1?Q[0].name:(PG.pl&&PG.pl.das)||'DAS',rings:Q.flatMap(p=>p.rings),n:Q.length}}
function pasangPoligon(P,asal){if(!PG.polyAsal&&PG.polys.length)awal.polys=PG.polys;PG.polys=P;PG.polyAsal=asal;HidroNamaSub.bersih()}
async function impor(el){const riv=el.id==='kmlriv',kunci=riv?'rivMsg':'dasMsg';
 try{const K=await baca(el.files),nm=K.nama.map(esc).join(', ');PG[kunci]='';
  if(kosong(K)){if(riv){if(PG.rivAsal==='riv')sungaiLama()}
   else{PG.das=null;if(PG.polyAsal==='das')pasangPoligon(asli.polys||awal.polys,asli.polys?'kml':'');else HidroDasOto.lewati();if(PG.rivAsal==='das'||!PG.rivers.length)sungaiLama()}}
  else if(riv){if(!K.lines.length)throw new Error('Berkas ini tidak memuat garis sungai.');sungai(K.lines,'riv');PG.msg=`Terbaca dari ${nm}: ${K.lines.length} ruas sungai.`}
  else{if(!K.polys.length)throw new Error('Berkas ini tidak memuat poligon batas DAS.');PG.das=satuDas(mergePolys(K.polys));PG.das.ps=[PG.das];
   // sub-DAS impor dipertahankan; batas contoh atau satu poligon DAS diganti
   const ganti=!(PG.polyAsal==='kml'&&PG.polys.length>1);if(!ganti)HidroDasOto.lewati();else pasangPoligon([{name:PG.das.name,rings:PG.das.rings,on:true}],'das');
   sesuaikan(K.lines,'das',ganti);PG.msg=`Terbaca dari ${nm}: batas DAS.`}
  titik(K.pts);RIV=null;if(PG.dem){demMask();PG.dem.url=demImg()}}
 catch(e){PG[kunci]='Gagal membaca KML/KMZ: '+esc(e.message)}}

// ---------- periksa sebelum disimpan ----------
// Berkas yang salah tidak boleh menimpa berkas baik yang sudah tersimpan, jadi dibaca dulu sebelum project.js menyimpannya.
// Berkas yang hanya berisi sungai di isian Sub-DAS dipindahkan ke isian Sungai.
const lolos=new WeakSet();
function kirim(id,files){const el=$(id);if(!el)return;const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));el.files=dt.files;lolos.add(el);el.dispatchEvent(new Event('change',{bubbles:true}))}
window.addEventListener('change',async e=>{const el=e.target;if(!el||el.type!=='file'||!(el.id in ID))return;if(lolos.has(el)){lolos.delete(el);return}
 if(pulih()||!el.files.length)return;e.stopImmediatePropagation();const id=el.id,files=[...el.files];let galat='';
 try{const K=await baca(files);
  if(kosong(K));else if(id==='kmldas'){if(!K.polys.length)galat='Berkas ini tidak memuat poligon batas DAS.'}
  else if(id==='kmlriv'){if(!K.lines.length)galat='Berkas ini tidak memuat garis sungai.'}
  else if(!K.polys.length){if(K.lines.length){kirim('kmlriv',files);return}
   if(!K.pts.length)galat='Tidak ada poligon, garis, atau titik (Placemark) pada berkas.';
   else{const m=titik(K.pts);PG.msg=`Terbaca dari ${K.nama.map(esc).join(', ')}: ${K.pts.length} titik (${m} cocok dengan nama titik GPM).`;el.value='';if(PG.apply)pgApply();else pgRender();return}}}
 catch(er){galat=er.message}
 if(galat){PG[id==='kml'?'kmlMsg':id==='kmldas'?'dasMsg':'rivMsg']='Gagal membaca KML/KMZ: '+esc(galat);el.value='';hubRender();return}
 PG.kmlMsg='';kirim(id,files)},true);
// Hapus = berkas penanda kosong, supaya ikut tersimpan dan tersinkron seperti impor biasa
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hbhapus]');if(!b)return;
 kirim(b.dataset.hbhapus,[new File(['<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><ExtendedData><Data name="hidro-kosong"><value>1</value></Data></ExtendedData></Document></kml>\n'],'kosong.kml',{type:'application/vnd.google-earth.kml+xml'})])});

// ---------- pemeriksaan ----------
const proyeksi=P=>{const L=P.flatMap(p=>p.rings.flat()),la=L.reduce((a,v)=>a+v[1],0)/L.length;return r=>r.map(v=>[v[0]*111.32*Math.cos(la*Math.PI/180),v[1]*110.57])};
const luas=(P,pr)=>P.map(p=>p.rings.reduce((a,r)=>a+parea(pr(r)),0));
// Indeks poligon yang memuat semua poligon lain (luasnya ± jumlah yang lain, titik tengah yang lain di dalamnya), atau -1.
// tol = selisih luas relatif yang diterima; 0 = berapa pun, dipakai berkas batas DAS
function induk(P,tol){if(P.length<2)return-1;const A=luas(P,proyeksi(P)),i=A.indexOf(Math.max(...A)),lain=A.reduce((a,b)=>a+b,0)-A[i];if(tol?P.length<3||Math.abs(A[i]/lain-1)>tol:A[i]<lain*.95)return-1;
 const tengah=p=>{const r=p.rings[0];return[r.reduce((a,v)=>a+v[0],0)/r.length,r.reduce((a,v)=>a+v[1],0)/r.length]},Q=P.filter((p,j)=>j!==i),n=Q.filter(p=>{const c=tengah(p);return P[i].rings.some(r=>pip(c[0],c[1],r))}).length;
 return n>=Q.length*.9?i:-1}
function banding(){if(!PG.das||PG.polyAsal==='das')return null;const P=PG.polys.filter(p=>p.on!==false);if(!P.length)return null;const pr=proyeksi(PG.das.ps),As=luas(P,pr).reduce((a,b)=>a+b,0),A=luas(PG.das.ps,pr)[0];return{A,As,d:As/A-1,ok:Math.abs(As/A-1)<=BEDA}}
// poligon batas DAS di dalam berkas sub-DAS (dicari sekali per berkas)
let IK={};const dalam=()=>{if(IK.p!==PG.polys)IK={p:PG.polys,i:PG.polyAsal==='kml'?induk(PG.polys,.1):-1};return IK.i<0?null:PG.polys[IK.i]};
let CK=null;
function cek(){const k=[PG.polys,PG.das,PG.rivers,PG.polys.map(p=>p.on?1:0).join('')];if(CK&&CK.k.every((v,i)=>v===k[i]))return CK.v;const w=[];
 const d=dalam();if(d&&d.on!==false)w.push(S('Satu poligon memuat semua sub-DAS lain, sehingga luas terhitung ganda:')+' '+N(esc(d.name))+'. '+S('Hilangkan centangnya di tabel sub-DAS (tab 3).'));
 else{const b=banding();if(b&&!b.ok)w.push(S(`Luas batas DAS ${f(b.A,2)} km², jumlah sub-DAS ${f(b.As,2)} km² (selisih ${f(b.d*100,1)}%).`)+' '+S('Debit tetap dihitung dari sub-DAS; periksa kedua berkas.'))}
 if(PG.das&&PG.das.n>1)w.push(S(`Berkas batas DAS berisi ${PG.das.n} poligon dan digabung menjadi satu DAS.`)+' '+S('Bila isinya sub-DAS, impor di kolom Sub-DAS.'));
 if(PG.rivAsal==='riv'&&!HidroDasOto.sungaiCocok())w.push(S('Garis sungai berada di luar batas DAS; periksa berkasnya.'));
 CK={k,v:w};return w}
const pesan=()=>{let w=[];try{w=cek()}catch(_){}return w.map(t=>`<div class="w mt">${t}</div>`).join('')};

// ---------- status kartu 1.1 ----------
const ruas=()=>PG.rivers.length+' ruas sungai';
function status(k){const G=/^Gagal/,nm=x=>esc(IMP[x]||'');
 if(k==='kml'){const m=PG.kmlMsg||PG.msg||'';if(G.test(m))return{s:'bad',t:m};if(!PG.polys.length||PG.polyAsal==='das')return{s:'none',t:'Belum ada'};
  return PG.polyAsal==='kml'?{s:'ok',t:nm('kml')+' · '+(PG.polys.length-(dalam()?1:0))+' sub-DAS'}:{s:'def',t:'Data contoh (bawaan)'+' · '+PG.polys.length+' sub-DAS'}}
 if(k==='kmldas'){if(G.test(PG.dasMsg))return{s:'bad',t:PG.dasMsg};if(PG.das)return{s:'ok',t:(nm('kmldas')||'KML')+' · '+f(luas(PG.das.ps,proyeksi(PG.das.ps))[0],2)+' km²'};
  if(dalam())return{s:'ok',t:'Dari berkas sub-DAS'};
  return PG.polys.length?{s:PG.polyAsal?'ok':'def',t:'Dibentuk dari gabungan sub-DAS'}:{s:'none',t:'Belum ada'}}
 if(G.test(PG.rivMsg))return{s:'bad',t:PG.rivMsg};if(!PG.rivers.length)return{s:'none',t:'Belum ada'};
 return PG.rivAsal?{s:'ok',t:nm({riv:'kmlriv',kml:'kml',das:'kmldas'}[PG.rivAsal])+' · '+ruas()}:{s:'def',t:'Data contoh (bawaan)'+' · '+ruas()}}
const hapus=k=>(k==='kmldas'?PG.das:PG.rivAsal==='riv')?`<button type="button" class="btn sg" data-hbhapus="${k}">${k==='kmldas'?'Hapus batas DAS':'Hapus sungai'}</button>`:'';
// poligon batas DAS untuk peta: batas DAS impor, batas di dalam berkas sub-DAS, atau semua sub-DAS
let LP={};const poligon=()=>{if(PG.das)return PG.das.ps;const d=dalam();if(!d)return PG.polys;if(LP.d!==d)LP={d,ps:[d]};return LP.ps};
window.HidroBatas={ID,baca,titik,sub,impor,status,hapus,pesan,banding,poligon,induk};
})();
