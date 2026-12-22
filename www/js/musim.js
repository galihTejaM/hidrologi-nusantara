// ===== Prakiraan debit musim dari prediksi musim BMKG (tab Debit andalan) =====
// Sumber prakiraan: buku BMKG per Zona Musim (ZOM), data/zom-pmh.json (dibuat dengan tools/zom/ambil_zom.py).
// Sifat hujan musim (BMKG): Atas Normal (AN) > 115 %, Normal (N) 85–115 %, Bawah Normal (BN) < 85 % dari normal.
// Cara hitung (tahun analog):
//   1. Hujan musim tiap tahun data = jumlah hujan bulanan DAS (GPM) selama periode musim; normal = rata-rata semua tahun.
//   2. Rasio tahun = hujan musim / normal. Rentang sasaran DAS = Σ wᵢ·[batas bawah, batas atas] sifat ZOM ke-i
//      (wᵢ = bobot luas ZOM di DAS). Bila tiap bagian DAS berada dalam kategorinya, rasio DAS pasti di rentang ini.
//   3. Tahun yang rasionya masuk rentang = tahun analog. Debit bulanan F.J. Mock/NRECA pada tahun analog
//      (dengan parameter yang sama) menjadi rentang perkiraan debit (terendah, tengah = median, tertinggi).
//   Bila tahun analog < 2: hujan musim semua tahun dikalikan batas bawah, tengah, dan atas rentang, Mock/NRECA
//   dihitung ulang, lalu diambil median per bulan (cara skala).
// Lokasi DAS → ZOM: desa/kelurahan (data/desa.txt) di dalam batas DAS → kecamatan dan kabupaten
// (data/wilayah-nama.txt, cahyadsn/wilayah, MIT) → dicocokkan dengan uraian daerah ZOM. Pengguna memastikan pilihannya.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fx=(v,d)=>isFinite(v)?(+v).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d}):'-';
const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const BMAP={JAN:0,FEB:1,MAR:2,APR:3,MEI:4,JUN:5,JUL:6,AGT:7,AGU:7,AGS:7,SEP:8,OKT:9,NOV:10,DES:11};
const SIFAT={AN:{lo:1.15,hi:Infinity,n:'Atas Normal',w:'#1d4ed8',b:'rgba(37,99,235,.14)'},N:{lo:0.85,hi:1.15,n:'Normal',w:'#047857',b:'rgba(16,185,129,.15)'},BN:{lo:0,hi:0.85,n:'Bawah Normal',w:'#b45309',b:'rgba(245,158,11,.18)'}};
// awalan kode ZOM → kode provinsi Kepmendagri (Papua: BMKG memakai 3 kelompok untuk 6 provinsi)
const PROV={ACEH:[11],SUMUT:[12],SUMBAR:[13],RIAU:[14],JAMBI:[15],SUMSEL:[16],BENGKULU:[17],LAMPUNG:[18],BABEL:[19],KEPRI:[21],BANTENDKI:[31,36],JABAR:[32],JATENG:[33],DIY:[34],JATIM:[35],
 BALI:[51],NTB:[52],NTT:[53],KALBAR:[61],KALTENG:[62],KALSEL:[63],KALTIM:[64],KALTARA:[65],SULUT:[71],SULTENG:[72],SULSEL:[73],SULTRA:[74],GORONTALO:[75],SULBAR:[76],MALUKU:[81],MALUT:[82],
 PAPUA:[91,92,93,94,95,96],PAPBAR:[91,92,93,94,95,96],PAPSEL:[91,92,93,94,95,96]};

const MS={z:[],s:null,y:null,L:null};   // z: [{k:kode ZOM, w:bobot %}]; s,y,L: bulan mulai, tahun mulai, lama (bulan)
let Z=null,BYK={},NAMA=null,DESA=null,SAR=null,SARmsg='',CARI='',muat=null;

// ---------- data ----------
function zomObj(a){return{no:a[0],k:a[1],daerah:a[2],awal:a[3],awalB:a[4],sifat:a[5],puncak:a[6],puncakB:a[7],pjg:a[8],pjgB:a[9],sifat1:a[10],puncak1:a[11],puncak1B:a[12]}}
async function zomMuat(){if(Z)return Z;const j=await (await fetch('data/zom-pmh.json')).json();Z={judul:j.judul,sumber:j.sumber,tahun:j.tahun,d:j.d.map(zomObj)};BYK={};Z.d.forEach(z=>BYK[z.k]=z);return Z}
async function namaMuat(){if(NAMA)return NAMA;const t=await (await fetch('data/wilayah-nama.txt')).text(),m={};t.split('\n').forEach(l=>{const i=l.indexOf('|');if(i>0)m[l.slice(0,i)]=l.slice(i+1).trim()});return NAMA=m}
async function desaMuat(){if(DESA)return DESA;const t=await (await fetch('data/desa.txt')).text(),a=[];
 for(const ln of t.split('\n')){if(!ln)continue;const i=ln.indexOf(':'),kec=ln.slice(0,i);let la=0,lo=0,first=true;
  for(const e of ln.slice(i+1).split(';')){const p=e.split(',');if(first){la=+p[1];lo=+p[2];first=false}else{la+=+p[1];lo+=+p[2]}a.push([kec,la/1e4,lo/1e4])}}
 return DESA=a}
const sifatOf=z=>z.sifat||z.sifat1||'';
const satuMusim=z=>!z.sifat&&!!z.sifat1;

// ---------- periode musim dari ZOM ----------
function jendela(z){const th=Z?Z.tahun:2026;if(satuMusim(z))return{s:8,y:th,L:6,cat:'Zona satu musim: sifat hujan BMKG untuk Sep–Feb.'};
 const m=/^([A-Z]{3})/.exec(z.awal||''),pj=parseInt(z.pjg,10),L=isFinite(pj)?Math.max(1,Math.min(12,Math.ceil(pj/3))):6;
 if(m&&m[1] in BMAP){const s=BMAP[m[1]];return{s,y:s>=6?th:th+1,L}}
 return{s:10,y:th,L,cat:'Musim hujan sudah berjalan sebelum November; periode dihitung mulai Nov.'}}
function pilihan(){return MS.z.map(o=>({o,z:BYK[o.k]})).filter(x=>x.z)}
function utama(sel){let b=null;sel.forEach(x=>{if(!b||(+x.o.w||0)>(+b.o.w||0))b=x});return b}
function periode(sel){const u=utama(sel),j=u?jendela(u.z):{s:10,y:2026,L:6};return{s:MS.s!=null?MS.s:j.s,y:MS.y!=null?MS.y:j.y,L:MS.L!=null?MS.L:j.L,cat:MS.s!=null?'':j.cat||''}}

// ---------- lokasi DAS → saran ZOM ----------
function dasTitik(){try{const P=(PG.polys||[]).filter(p=>p.on).length?PG.polys.filter(p=>p.on):(PG.polys||[]);if(P.length)return{P}}catch(_){}
 try{const N=rivNet();if(N&&N.ctr)return{c:[N.ctr[0],N.ctr[1]]}}catch(_){}return null}
function wb(x){return new RegExp('(^|[^a-z])'+x.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z])','i')}
async function saran(){SARmsg='<span>Mencari ZOM dari lokasi DAS…</span>';SAR=null;
 try{const D=dasTitik();if(!D){SARmsg='<span>Batas DAS belum ada. Cari ZOM dengan nama kabupaten di kotak pencarian.</span>';return}
  const [,N,A]=await Promise.all([zomMuat(),namaMuat(),desaMuat()]),kec={};
  if(D.P){let w=1e9,s=1e9,e=-1e9,n=-1e9;D.P.forEach(p=>p.rings.forEach(r=>r.forEach(v=>{w=Math.min(w,v[0]);e=Math.max(e,v[0]);s=Math.min(s,v[1]);n=Math.max(n,v[1])})));
   for(const d of A){if(d[2]<w||d[2]>e||d[1]<s||d[1]>n)continue;if(D.P.some(p=>p.rings.some(r=>pip(d[2],d[1],r))))kec[d[0]]=(kec[d[0]]||0)+1}
   if(!Object.keys(kec).length)D.c=[(w+e)/2,(s+n)/2]}
  if(D.c){const c=Math.cos(D.c[1]*Math.PI/180);let b=null,bd=1e9;for(const d of A){const dy=d[1]-D.c[1],dx=(d[2]-D.c[0])*c,q=dx*dx+dy*dy;if(q<bd){bd=q;b=d}}if(b)kec[b[0]]=1}
  const tot=Object.values(kec).reduce((x,y)=>x+y,0),kab={};Object.entries(kec).forEach(([k,n])=>{const kb=k.slice(0,4);kab[kb]=(kab[kb]||0)+n});
  const kabNama=Object.keys(kab).map(k=>{const nm=N[k]||'',kota=/^Kota /.test(nm),x=nm.replace(/^(Kabupaten|Kota|Kab\.?)\s+/,'');return{k,nm,kota,x,f:kab[k]/tot,prov:+k.slice(0,2)}}).filter(o=>o.x);
  const semua=Object.entries(N).filter(([k])=>k.length===4).map(([k,v])=>({k,x:v.replace(/^(Kabupaten|Kota)\s+/,'')})),
   kecNama=Object.keys(kec).map(k=>N[k]).filter(x=>x&&x.length>=4&&!/^(kota|utara|selatan|barat|timur|tengah)$/i.test(x));
  const hasil=[];
  for(const z of Z.d){const pv=PROV[z.k.split('_')[0]]||[],t=' '+z.daerah+' ';let sc=0;
   for(const o of kabNama){if(pv.length&&!pv.includes(o.prov))continue;let tt=t;
    // nama kabupaten lain yang memuat nama ini (mis. "Buru Selatan" untuk "Buru") dibuang dulu
    semua.forEach(q=>{if(q.k!==o.k&&q.x.length>o.x.length&&q.x.toLowerCase().includes(o.x.toLowerCase()))tt=tt.replace(wb(q.x),' # ')});
    if(o.kota?wb('Kota '+o.x).test(tt):(wb(o.x).test(tt)&&!wb('Kota '+o.x).test(tt)||wb('Kab. '+o.x).test(tt)||wb('Kab.'+o.x).test(tt)))sc+=2+3*o.f}
   if(pv.length&&!kabNama.some(o=>pv.includes(o.prov)))continue;
   kecNama.forEach(x=>{if(wb(x).test(t))sc+=1});
   if(sc>0)hasil.push({z,sc})}
  hasil.sort((a,b)=>b.sc-a.sc||a.z.no-b.z.no);SAR=hasil.slice(0,12).map(h=>h.z);
  SARmsg=kabNama.length?'<span>Lokasi DAS:</span> <span class="notr">'+esc(kabNama.sort((a,b)=>b.f-a.f).map(o=>o.nm+(kabNama.length>1?' ('+fx(o.f*100,0)+'%)':'')).join(', '))+'</span>'+(SAR.length?'':' <span>Tidak ada ZOM yang namanya cocok; cari manual.</span>'):'<span>Lokasi DAS tidak dikenali; cari manual.</span>'}
 catch(e){console.warn('musim',e);SARmsg='<span>Saran ZOM gagal dimuat:</span> '+esc(e.message)}
 finally{tampil()}}

// ---------- hitung ----------
const med=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):NaN};
function musimDari(M,p){const ix={};M.forEach(r=>ix[r.y*12+r.mo]=r);const ys=[...new Set(M.map(r=>r.y))].sort((a,b)=>a-b),out=[];
 for(const y of ys){const k0=y*12+p.s,rs=[];for(let j=0;j<p.L;j++){const r=ix[k0+j];if(!r)break;rs.push(r)}if(rs.length===p.L)out.push({y,P:rs.reduce((s,r)=>s+r.P,0),Q:rs.map(r=>r.Q)})}
 return out}
function hitung(){if(typeof daQ!=='function')return{er:'Modul debit andalan belum siap.'};const sel=pilihan();if(!sel.length)return null;
 let M;try{M=daQ()}catch(e){return{er:'Debit bulanan belum bisa dihitung: '+e.message}}if(daKurang().length)return{er:'Luas atau lintang DAS belum diisi. [data perlu dilengkapi]'};if(!M||!M.length)return{er:'Data hujan harian DAS belum ada atau belum cukup untuk neraca air bulanan.'};
 const p=periode(sel),W=sel.reduce((s,x)=>s+Math.max(0,+x.o.w||0),0),w=x=>W>0?Math.max(0,+x.o.w||0)/W:1/sel.length;
 let lo=0,hi=0;sel.forEach(x=>{const S=SIFAT[sifatOf(x.z)]||SIFAT.N;lo+=w(x)*S.lo;hi+=w(x)*S.hi});if(!isFinite(hi))hi=Infinity;
 const ms=musimDari(M,p);if(ms.length<3)return{er:`Data GPM hanya mencakup ${ms.length} musim lengkap (${BLN[p.s]}, ${p.L} bulan). Perlu minimal 3 tahun.`,p};
 const Pn=ms.reduce((s,m)=>s+m.P,0)/ms.length;ms.forEach(m=>{m.r=m.P/Pn;m.kat=m.r>1.15?'AN':m.r<0.85?'BN':'N';m.ok=m.r>=lo-1e-9&&m.r<=hi+1e-9});
 const an=ms.filter(m=>m.ok),qa=(typeof DA!=='undefined'?DA.q:80)/100,bln=[...Array(p.L)].map((_,j)=>(p.s+j)%12);
 const Qn=bln.map((_,j)=>ms.reduce((s,m)=>s+m.Q[j],0)/ms.length),Qd=bln.map(mo=>daPct(M.filter(r=>r.mo===mo).map(r=>r.Q),qa));
 const rmin=Math.min(...ms.map(m=>m.r)),rmax=Math.max(...ms.map(m=>m.r));let lo3,mid3,hi3,cara='analog',fk=null;
 if(an.length>=2){lo3=bln.map((_,j)=>Math.min(...an.map(m=>m.Q[j])));hi3=bln.map((_,j)=>Math.max(...an.map(m=>m.Q[j])));mid3=bln.map((_,j)=>med(an.map(m=>m.Q[j])))}
 else{cara='skala';const fl=lo>0?lo:Math.min(rmin,hi-0.15),fh=isFinite(hi)?hi:Math.max(rmax,lo+0.15);fk=[fl,(fl+fh)/2,fh];const set=new Set(bln);
  const run=f=>{window.daSkala=e=>set.has(e.mo)?f:1;try{return musimDari(daQ(),p)}finally{window.daSkala=null}};
  [lo3,mid3,hi3]=fk.map(f=>{const S=run(f);return bln.map((_,j)=>med(S.map(m=>m.Q[j])))})}
 return{p,lo,hi,ms,an,Pn,bln,Qn,Qd,lo3,mid3,hi3,cara,fk,q:qa*100,sel,w}}

// ---------- tampilan ----------
const chip=s=>{const S=SIFAT[s];return S?`<span style="display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:700;color:${S.w};background:${S.b}"><span class="notr">${s}</span> · <span>${S.n}</span></span>`:'-'};
const LANG=(window.HidroI18n&&HidroI18n.lang)||'id',bul=(m,y)=>{try{return new Date(Date.UTC(y,m,15)).toLocaleDateString(LANG==='id'?'id-ID':LANG,{month:'short',year:'numeric',timeZone:'UTC'})}catch(_){return BLN[m]+' '+y}};
function rentang(lo,hi){return isFinite(hi)?`${fx(lo*100,0)}–${fx(hi*100,0)} %`:`> ${fx(lo*100,0)} %`}
function zRow(x){const z=x.z,one=satuMusim(z);return `<tr><td style="text-align:left" class="notr"><b>${esc(z.k)}</b><div class="sm" style="max-width:260px;white-space:normal">${esc(z.daerah)}</div></td><td>${chip(sifatOf(z))}</td>
 <td${one?'':' class="notr"'}>${one?'Sep–Feb (1 musim)':esc(z.awal||'-')}</td><td class="notr">${esc(one?z.puncak1:z.puncak)||'-'}</td><td>${one?'-':esc(z.pjg||'-')}</td>
 <td><input name="msw:${esc(z.k)}" type="number" min="0" max="100" step="1" value="${esc(x.o.w)}" style="width:62px" aria-label="Bobot luas ${esc(z.k)} (%)"></td>
 <td><button class="btn" type="button" data-mshapus="${esc(z.k)}" aria-label="Hapus ${esc(z.k)}">✕</button></td></tr>`}
function daftar(list,ada){return list.length?`<div style="display:flex;flex-direction:column;gap:6px">${list.map(z=>`<button class="btn" type="button" data-mstambah="${esc(z.k)}" style="text-align:left;display:flex;gap:8px;align-items:center;flex-wrap:wrap"${ada.has(z.k)?' disabled':''}><b class="notr">${ada.has(z.k)?'✓':'+'} ${esc(z.k)}</b>${chip(sifatOf(z))}<span class="sm notr" style="flex:1 1 180px">${esc(z.daerah)}</span></button>`).join('')}</div>`:''}
function cariList(){if(!Z||CARI.trim().length<2)return[];const q=CARI.trim().toLowerCase();return Z.d.filter(z=>z.k.toLowerCase().includes(q)||z.daerah.toLowerCase().includes(q)).slice(0,10)}
function hasilHtml(R){if(!R)return '<div class="sm mt">Tambahkan ZOM yang menutupi DAS untuk melihat perkiraan debit.</div>';if(R.er)return `<div class="er mt">${esc(R.er)}</div>`;
 const p=R.p,lab=R.bln.map((mo,j)=>bul(mo,p.y+Math.floor((p.s+j)/12))),mod=typeof DA!=='undefined'&&DA.mod==='nreca'?'NRECA':'F.J. Mock',avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const ys=R.ms.map(m=>`<span title="${m.kat}" style="display:inline-block;margin:2px 6px 2px 0;${m.ok?'font-weight:700;text-decoration:underline':'opacity:.65'}">${m.y}/${String(m.y+1).slice(2)} ${fx(m.r*100,0)}%</span>`).join('');
 const ch=typeof chart==='function'?chart({t:'Perkiraan debit bulanan musim '+(Z?Z.judul.replace(/^.*Musim Hujan\s*/,''):''),xl:'Bulan',yl:'Debit (m³/s)',x:lab,u:' m³/s',td:2,s:[
  {type:'bar',c:'c1',n:'Debit tengah (median)',y:R.mid3,w:.6,td:2},{type:'line',c:'c2',n:'Terendah',y:R.lo3,td:2,dash:'5 4'},{type:'line',c:'c2',n:'Tertinggi',y:R.hi3,td:2,dash:'2 3'},
  {type:'line',c:'c3',n:'Rata-rata semua tahun',y:R.Qn,td:2},{type:'line',c:'c4',n:'Debit andalan Q'+R.q,y:R.Qd,td:2,dash:'6 3'}]}):'';
 const sel=R.sel.map(x=>`${x.z.k} ${sifatOf(x.z)} ${fx(R.w(x)*100,0)}%`).join(', ');
 return `<div class="k mt"><div><b>${fx(avg(R.mid3),2)}</b><span>debit tengah rata-rata (m³/s)</span></div><div><b>${fx(avg(R.Qn),2)}</b><span>rata-rata semua tahun (m³/s)</span></div><div><b>${rentang(R.lo,R.hi)}</b><span>hujan musim thd normal</span></div><div><b>${R.cara==='analog'?R.an.length+' tahun':'skala'}</b><span>${R.cara==='analog'?'tahun analog':'tahun analog < 2'}</span></div></div>
 <div class="sm mt"><span>Gabungan ZOM:</span> <span class="notr">${esc(sel)}.</span> <span>Hujan musim mulai</span> <span>${bul(p.s,p.y)}</span> <span>(${p.L} bulan) diperkirakan ${rentang(R.lo,R.hi)} dari normal.</span> <span>Normal = rata-rata hujan musim GPM ${R.ms[0].y}–${R.ms[R.ms.length-1].y} = ${fx(R.Pn,0)} mm (BMKG memakai normal 1991–2020).</span></div>
 <div class="sm mt"><b>Rasio hujan musim tiap tahun</b> <span>(garis bawah = tahun analog):</span><br><span class="notr">${ys}</span></div>
 ${R.cara==='analog'&&R.an.length>=0.8*R.ms.length?`<div class="w mt">Hampir semua tahun masuk rentang karena ZOM yang dipilih berbeda sifat atau rentangnya lebar. Hasilnya mendekati kondisi rata-rata. Periksa bobot luas tiap ZOM.</div>`:''}
 ${R.cara==='skala'?`<div class="w mt"><span>Tahun yang hujan musimnya masuk rentang ini kurang dari 2.</span> <span>Debit dihitung dengan cara skala: hujan musim semua tahun dikalikan ${R.fk.map(f=>fx(f,2)).join(' / ')}, lalu ${mod} dihitung ulang dan diambil median tiap bulan.</span></div>`:''}
 ${ch}
 <div class="sc mt"><table><tr><th style="text-align:left">Bulan</th><th>Terendah</th><th>Tengah</th><th>Tertinggi</th><th>Rata-rata semua tahun</th><th>Q${R.q}</th></tr>
 ${lab.map((l,j)=>`<tr><td style="text-align:left">${l}</td><td>${fx(R.lo3[j],2)}</td><td><b>${fx(R.mid3[j],2)}</b></td><td>${fx(R.hi3[j],2)}</td><td>${fx(R.Qn[j],2)}</td><td>${fx(R.Qd[j],2)}</td></tr>`).join('')}</table></div>
 <div class="sm mt"><span>Debit dalam m³/s dari ${mod} dengan parameter di atas.</span> ${R.cara==='analog'?`<span>Terendah, tengah (median), dan tertinggi dari ${R.an.length} tahun analog.</span>`:''}</div>`}
function html(){const sel=pilihan(),ada=new Set(MS.z.map(o=>o.k)),p=periode(sel),th=Z?Z.tahun:2026;let R=null;try{R=hitung()}catch(e){console.warn('musim',e);R={er:e.message}}
 const mOpt=[];for(let y=th;y<=th+1;y++)for(let m=0;m<12;m++)mOpt.push(`<option value="${y}-${m}"${p.y===y&&p.s===m?' selected':''}>${bul(m,y)}</option>`);
 return `<div class="card" id="msbox"><h2>Perkiraan debit musim ${Z?esc(Z.judul.replace(/^.*Musim Hujan\s*/,'')):'2026/2027'} (prakiraan BMKG)</h2>
 <div class="sub"><span>Memakai sifat hujan Zona Musim (ZOM) dari buku BMKG dan debit bulanan di atas.</span> <span class="notr">${Z?esc(Z.judul):''}</span></div>
 <input type="hidden" id="msset" value="${esc(JSON.stringify(MS))}">
 <h3 style="font-size:15px;margin:12px 0 6px">1. ZOM yang menutupi DAS</h3>
 ${sel.length?`<div class="sc"><table><tr><th style="text-align:left">ZOM</th><th>Sifat hujan</th><th>Awal musim</th><th>Puncak</th><th>Lama (dasarian)</th><th>Bobot luas (%)</th><th></th></tr>${sel.map(zRow).join('')}</table></div><div class="sm">Isi bobot sesuai perkiraan luas DAS di tiap ZOM (lihat peta ZOM di buku BMKG).</div>`:'<div class="sm">Belum ada ZOM dipilih.</div>'}
 <div class="sm mt" id="mssm">${SARmsg}</div><div id="mssar" class="mt">${SAR?daftar(SAR,ada):''}</div>
 <div class="fld mt"><input name="msq" type="search" placeholder="Cari ZOM: nama kabupaten, kecamatan, atau kode" value="${esc(CARI)}" aria-label="Cari ZOM"></div><div id="mscari">${daftar(cariList(),ada)}</div>
 <h3 style="font-size:15px;margin:14px 0 6px">2. Periode musim</h3>
 <div class="g"><div class="fld"><label>Mulai</label><select name="mss">${mOpt.join('')}</select></div><div class="fld"><label>Lama</label><select name="msl">${[...Array(12)].map((_,i)=>`<option value="${i+1}"${p.L===i+1?' selected':''}>${i+1} bulan</option>`).join('')}</select></div></div>
 ${p.cat?`<div class="sm">${esc(p.cat)}</div>`:''}${MS.s!=null?'<div class="sm">Periode diubah manual. <button class="btn" type="button" data-msauto="1">Kembalikan dari ZOM</button></div>':'<div class="sm">Diisi otomatis dari awal dan lama musim ZOM utama.</div>'}
 <h3 style="font-size:15px;margin:14px 0 6px">3. Hasil</h3>${hasilHtml(R)}
 <div class="w mt"><b>Ini skenario, bukan angka pasti.</b> <span>Prakiraan BMKG berupa kategori tanpa angka peluang. Batas ZOM tidak sama dengan batas DAS.</span> <span>Ketepatan debit bergantung pada kalibrasi ${typeof DA!=='undefined'&&DA.mod==='nreca'?'NRECA':'F.J. Mock'} dengan debit terukur.</span> <span>Perbarui ZOM tiap BMKG menerbitkan buku prediksi baru.</span></div>
 <div class="sm mt"><span>Sumber:</span> <span class="notr">${Z?esc(Z.sumber)+', '+esc(Z.judul):'BMKG'}.</span> <span>Nama wilayah:</span> <span class="notr">Kepmendagri 2025 (cahyadsn/wilayah, MIT).</span></div></div>`}
function pasang(){const el=$('p10');if(!el)return;const old=$('msbox');const box=document.createElement('div');box.innerHTML=html();const n=box.firstElementChild;if(old)old.replaceWith(n);else el.appendChild(n);
}
function tampil(){try{pasang()}catch(e){console.warn('musim',e)}}
function simpan(){const h=$('msset');if(h){h.value=JSON.stringify(MS);h.dispatchEvent(new Event('change',{bubbles:true}))}else tampil()}
function setDari(v){try{const o=JSON.parse(v||'{}');MS.z=Array.isArray(o.z)?o.z.filter(x=>x&&typeof x.k==='string').map(x=>({k:x.k,w:+x.w||0})):[];MS.s=Number.isInteger(o.s)?o.s:null;MS.y=Number.isInteger(o.y)?o.y:null;MS.L=Number.isInteger(o.L)?o.L:null}catch(_){}}

// ---------- kejadian ----------
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#msbox button');if(!t)return;
 if(t.dataset.mstambah){const k=t.dataset.mstambah;if(!MS.z.some(o=>o.k===k)){const n=MS.z.length+1;MS.z.push({k,w:0});MS.z.forEach(o=>o.w=Math.round(100/n))}simpan()}
 else if(t.dataset.mshapus){MS.z=MS.z.filter(o=>o.k!==t.dataset.mshapus);if(MS.z.length===1)MS.z[0].w=100;if(!MS.z.length){MS.s=MS.y=MS.L=null}simpan()}
 else if(t.dataset.msauto){MS.s=MS.y=MS.L=null;simpan()}});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#msbox'))return;
 if(t.id==='msset'){setDari(t.value);return}   // tab akan digambar ulang oleh daRender (ketersediaan-air.js)
 const nm=t.name||'';if(nm.startsWith('msw:')){const o=MS.z.find(o=>o.k===nm.slice(4));if(o)o.w=Math.max(0,+t.value||0)}
 else if(nm==='mss'){const [y,m]=t.value.split('-').map(Number);const p=periode(pilihan());MS.y=y;MS.s=m;MS.L=p.L}
 else if(nm==='msl'){const p=periode(pilihan());MS.s=p.s;MS.y=p.y;MS.L=+t.value}
 else return;const h=$('msset');if(h)h.value=JSON.stringify(MS)});
// kotak cari: didengar di window (fase tangkap) karena ketersediaan-air.js menghentikan kejadian input di #p10
window.addEventListener('input',e=>{const t=e.target;if(!t||t.name!=='msq'||!t.closest('#msbox'))return;CARI=t.value;const c=$('mscari');if(c)c.innerHTML=daftar(cariList(),new Set(MS.z.map(o=>o.k)))},true);
// digambar ulang setiap tab debit andalan digambar (daRender)
const asli=window.daRender;if(typeof asli==='function')window.daRender=function(){const r=asli.apply(this,arguments);if(!dimulai)mulai();else tampil();return r};
// Data ZOM, nama wilayah, dan desa (± 0,5 MB terkompresi) baru dimuat saat tab Debit andalan dibuka,
// bukan saat aplikasi dibuka, agar website dan APK terbuka lebih cepat.
let dimulai=false;
async function mulai(){dimulai=true;try{await zomMuat()}catch(e){console.warn('musim: data ZOM',e)}tampil();if(!muat)muat=saran()}
window.HidroMusim={MS,hitung,saran,jendela,muat:zomMuat,_set:setDari,_uji:{SIFAT,BYK:()=>BYK,SAR:()=>SAR,SARmsg:()=>SARmsg}};
{const p=document.getElementById('p10'),cek=()=>{if(!dimulai&&p&&!p.classList.contains('hid'))mulai()};if(p){new MutationObserver(cek).observe(p,{attributes:true,attributeFilter:['class']});cek()}}
})();
