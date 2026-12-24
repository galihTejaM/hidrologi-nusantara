// Tema dan opacity lapisan peta tab 10 (HidroTemaPeta). Tema menentukan lapisan yang menyala, urutan legenda, judul, subjudul,
// kotak data, sumber, dan nama berkas; penggeser 0–100% mengatur opacity tiap lapisan. Hanya tampilan, tidak menyentuh hitungan.
// Dimuat sebelum inti.js: PG, CNC, dan fungsi peta baru dibaca saat dipanggil.
window.HidroTemaPeta=(()=>{
const TEMA={
 hujan:{t:'Hujan dan DAS',j:'Peta',nyala:['dem','das','sub','riv','gpm','pts','thi','iso']},
 dem:{t:'Elevasi DEM',j:'Peta Elevasi',b:'Elevasi',nyala:['dem','das','sub','riv']},
 soil:{t:'Jenis tanah',j:'Peta Jenis Tanah',b:'Jenis-tanah',nyala:['soil','das','sub','riv']},
 lc:{t:'Tutupan lahan',j:'Peta Tutupan Lahan',b:'Tutupan-lahan',nyala:['lc','das','sub','riv']}};
const LAPIS=['dem','das','sub','lc','soil','cn','riv','gpm','pts','thi','pct','iso'];
// opacity awal = tampilan sebelum ada penggeser; lapisan lain 100%. DEM memakai PG.demAlpha, sama dengan penggeser di tab 3.
// Pada tema tanah dan lahan opacity awalnya 90% supaya warna di peta sama dengan legenda walau peta dasarnya citra satelit
const AWAL={lc:.78,soil:.7,cn:.8,iso:.75},OP={};
const tema=()=>TEMA[PG.pl.tema]?PG.pl.tema:'hujan';
const op=k=>k==='dem'?PG.demAlpha:k in OP?OP[k]:k===tema()&&k in AWAL?.9:k in AWAL?AWAL[k]:1,persen=k=>Math.round(op(k)*100);
// garis = 1: garis isohyet tampil penuh pada opacity awal dan ikut memudar di bawahnya
const nilai=(k,garis)=>+(garis?Math.min(1,op(k)/AWAL[k]):op(k)).toFixed(3);
const atr=(k,garis)=>`data-op="${k}"${garis?' data-garis="1"':''} opacity="${nilai(k,garis)}"`;
const bungkus=(k,g,garis)=>g?`<g ${atr(k,garis)}>${g}</g>`:'';
const ada=k=>k==='hujan'||!!(k==='dem'?PG.dem&&PG.dem.url:PG[k]);

// ---------- tema ----------
// judul dianggap otomatis bila masih "awalan tema + nama DAS"; judul yang diketik pengguna tidak diubah
function judulOtomatis(){const P=PG.pl;return Object.values(TEMA).some(q=>P.title===q.j+' '+P.das||P.title===plTr(q.j)+' '+P.das)}
function pilih(v){if(!TEMA[v])return;const oto=judulOtomatis();PG.pl.tema=v;LAPIS.forEach(k=>{PG.hide[k]=!TEMA[v].nyala.includes(k)});if(oto)PG.pl.title=plTr(TEMA[v].j)+' '+PG.pl.das}
// HSG ganda (mis. D/D, muka air tanah < 60 cm; Ross dkk. 2018) ditampilkan menurut kelompok yang dipakai hitungan CN (map).
// Kelas lain, dan kelas ganda yang padanannya belum dipilih, memakai namanya sendiri.
const ganda=c=>/^HSG [A-D]\/D/.test(c),kelompok=c=>{const h=ganda(c)&&PG.soil&&PG.soil.map[c];return /^[A-D]$/.test(h||'')?'HSG '+h:c};
// luas tiap kelas di dalam DAS (km²) dari hitungan CN yang sama; siap() menjamin hitungannya mutakhir sebelum peta digambar
function siap(C){if(PG[tema()]&&/^(soil|lc)$/.test(tema()))cnCompute(C)}
function kelas(kind){const L=PG[kind];if(!L)return[];const R=CNC,W=cnWarna(kind),A=R?(kind==='lc'?R.aL:R.aS):[],s=c=>(A.find(q=>q.c===c)||{}).a||0,no=R?(kind==='lc'?R.noL:R.noS):0;
 const G=new Map();cnClasses(kind).forEach(c=>{const k=kind==='soil'?kelompok(c):c,q=G.get(k)||{c:W.get(c),n:k+(kind==='soil'&&L.map[c]&&!c.includes('HSG')?` (${L.map[c]})`:''),a:0,dk:0};q.a+=s(c);if(k!==c)q.dk+=s(c);G.set(k,q)});
 const a=[...G.values()].filter(q=>!A.length||q.a>0).sort((p,q)=>q.a-p.a),tot=A.length?a.reduce((p,q)=>p+q.a,0)+no:0;
 if(tot&&no/tot>=.005)a.push({c:'#ffffff',n:'Tanpa data',a:no});a.forEach(q=>{q.p=tot?q.a/tot*100:NaN});return a}
function subjudul(){const t=tema();if(t==='hujan')return null;if(!ada(t))return plTr(TEMA[t].t)+' '+plTr('[data perlu dilengkapi]');
 if(t==='dem')return plTr(`Elevasi ${f(PG.dem.zmn,0)} sampai ${f(PG.dem.zmx,0)} m`);return plTr(`${kelas(t).filter(q=>q.n!=='Tanpa data').length} kelas di dalam DAS`)}
// legenda: kelompok tema paling atas; kelas tanah dan lahan disertai luasnya
function legenda(it){const t=tema();if(t==='hujan')return it;const i=it.findIndex(q=>q.y===t&&q.k==='g');if(i>0)it.unshift(...it.splice(i,1));
 if((t==='soil'||t==='lc')&&ada(t)&&!PG.hide[t]){const a=kelas(t),maks=14,s=a.slice(maks-1);if(a.length>maks)a.splice(maks-1,a.length,{c:'#ffffff',n:'Kelas lain',a:s.reduce((p,q)=>p+q.a,0),p:s.reduce((p,q)=>p+q.p,0)});it.unshift({k:'u',y:t,t:t==='soil'?'Jenis tanah (kelompok hidrologi)':'Tutupan lahan',L:a})}return it}
function data(){if(tema()!=='dem'||!ada('dem'))return null;const s=PG.dem.st,m=v=>f(v,0)+' m';return[['Elevasi terendah',m(s?s.mn:PG.dem.zmn)],['Elevasi tertinggi',m(s?s.mx:PG.dem.zmx)]].concat(s?[['Elevasi rata-rata',m(s.mean)]]:[])}
// sumber lapisan tanah dan lahan yang sedang tampil; lapisan otomatis wajib menyebut lisensinya
const sumber=()=>['soil','lc'].filter(k=>PG[k]&&!PG.hide[k]).map(k=>{const L=PG[k],m=L.meta;return plTr(TEMA[k].t)+': '+(m&&m.sumber?m.sumber+(m.lisensi?' ('+plTr(m.lisensi)+')':''):L.file)+(m&&m.atribusi?' · '+m.atribusi:'')}).concat(HidroPetaLahan.relief()&&!/relief/.test(PG.plBase&&PG.plBase.a||'')?[plTr('Bayangan relief: Terrain Tiles (Mapzen, NASA SRTM, dan lainnya)')]:[]);
const hujanTampil=()=>tema()==='hujan'||['gpm','pts','thi','iso'].some(k=>!PG.hide[k]);
// keterangan gambar peta di laporan
const takarir=biasa=>tema()==='hujan'?biasa:TEMA[tema()].j+' DAS';

// Peta tiap tema digambar bergantian untuk laporan. gambar(tema) dipanggil sesudah #plsvg memuat tema itu; nilai baliknya = tema tanpa data.
// Tema yang sedang dipakai mengikuti lapisan (selama lapisan utamanya menyala) dan judul pilihan pengguna, tema lain memakai lapisan bawaan. Pilihan pengguna dikembalikan.
async function semua(gambar){const P=PG.pl,awal=tema(),s={tema:P.tema,title:P.title,sub:P.sub,hide:{...PG.hide}},tanpa=[],balik=()=>{P.tema=s.tema;P.title=s.title;P.sub=s.sub;Object.keys(PG.hide).forEach(k=>delete PG.hide[k]);Object.assign(PG.hide,s.hide)};
 try{for(const k of Object.keys(TEMA)){if(!ada(k)){tanpa.push(TEMA[k].t);continue}
   balik();if(k!==awal){pilih(k);P.title=plTr(TEMA[k].j)+' '+P.das;P.sub=''}
   else if(PG.hide[k]&&k!=='hujan')LAPIS.forEach(q=>{PG.hide[q]=!TEMA[k].nyala.includes(q)}); // lapisan utamanya dimatikan: gambar harus tetap sesuai judulnya
   pgRender();await gambar(k)}}
 finally{balik();pgRender()}
 return tanpa}
// satu kalimat angka peta untuk laporan
function ringkas(k){if(!ada(k))return '';if(k==='dem'){const s=PG.dem.st;return s?`Elevasi di dalam DAS berkisar ${f(s.mn,0)} sampai ${f(s.mx,0)} m dengan rata-rata ${f(s.mean,0)} m.`:`Elevasi berkisar ${f(PG.dem.zmn,0)} sampai ${f(PG.dem.zmx,0)} m.`}
 if(k!=='soil'&&k!=='lc')return '';const a=kelas(k).filter(q=>q.a>0&&isFinite(q.p)).slice(0,3);return a.length?`${k==='soil'?'Kelompok tanah':'Tutupan lahan'} terluas adalah ${a.map(q=>`${q.n} ${f(q.a,1)} km² (${f(q.p,1)}%)`).join(', ')}.`:''}

// ---------- isian ----------
// empat tombol di atas peta; select #pltema disembunyikan dan tetap menjadi isian yang disimpan bersama pekerjaan
const opsi=()=>`<div class="plth" role="group" aria-label="Tema peta">${Object.entries(TEMA).map(([k,q])=>`<button type="button" class="btn sg" data-pltema="${k}" aria-pressed="${tema()===k}"><span>${q.t}</span>${ada(k)?'':'<small>belum ada data</small>'}</button>`).join('')}</div><select id="pltema" hidden aria-label="Tema peta">${Object.entries(TEMA).map(([k,q])=>`<option value="${k}"${tema()===k?' selected':''}>${q.t}</option>`).join('')}</select>`;
const kurang=()=>ada(tema())?'':`<div class="nt" id="pltmk"><span>Data untuk tema ini belum ada.</span> <span>Impor di</span> <span class="notr">${noJ(0,'Impor data','1.1')}</span></div>`;
const geser=(k,t)=>`<div class="lyrop"${PG.hide[k]?' hidden':''}><input type="range" id="plo-${k}" data-plop="${k}" min="0" max="100" step="1" value="${persen(k)}" aria-label="Opacity ${t}"><output for="plo-${k}" class="notr">${persen(k)}%</output></div>`;
function atur(el){const k=el.dataset.plop,v=Math.min(100,Math.max(0,+el.value||0))/100;if(k==='dem')PG.demAlpha=v;else OP[k]=v;if(el.nextElementSibling)el.nextElementSibling.textContent=persen(k)+'%';
 document.querySelectorAll(`#plsvg [data-op="${k}"]`).forEach(e=>e.setAttribute('opacity',nilai(k,e.dataset.garis)))}
// legenda dan peta tab 3 disusun ulang sekali saat penggeser dilepas
function segarkan(){const s=document.getElementById('plstat');if(s&&PG.plC&&PG.plG){s.innerHTML=hurufAman(plStatic(PG.plC,PG.plG));plDyn()}}
function selesai(k){segarkan();
 if(k==='dem'){const d=document.getElementById('dema');if(d){d.value=PG.demAlpha;const l=document.querySelector('label[for="dema"]');if(l)l.textContent=`Opacity DEM di peta: ${persen('dem')}%`}lfInit()}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pltema]'),s=b&&document.getElementById('pltema');if(!s||s.value===b.dataset.pltema)return;
 s.value=b.dataset.pltema;s.dispatchEvent(new Event('change',{bubbles:true}));const n=document.querySelector(`[data-pltema="${s.value}"]`);if(n)n.focus({preventScroll:true})});
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.plop)atur(e.target)});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='pltema'){pilih(el.value);pgRender()}else if(el.dataset&&el.dataset.plop){atur(el);selesai(el.dataset.plop)}});
return{tema,semua,ringkas,keterangan:(k,biasa)=>k==='hujan'?biasa:TEMA[k].j+' DAS',siap,kelas,kelompok,nama:()=>TEMA[tema()].t,awalan:()=>TEMA[tema()].j,berkas:()=>TEMA[tema()].b,op:nilai,atr,bungkus,subjudul,legenda,data,sumber,hujanTampil,takarir,opsi,kurang,geser,segarkan}})();
