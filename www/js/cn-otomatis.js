// ===== CN otomatis dari data global (kartu "Tutupan lahan, jenis tanah, dan CN", tab 3) =====
// Tutupan lahan: ESA WorldCover 10 m 2021 v200 (CC BY 4.0), dikumpulkan ke 1/1200° (±93 m, modus 10×10 piksel).
// Kelompok hidrologi tanah: HYSOGs250m (Ross dkk. 2018, ORNL DAAC, domain publik), grid asli 1/480° (±250 m).
// Ubin 1°×1° (zlib, uint8) dibuat oleh tools/cn-data/bangun_cn_data.py dan disimpan di Firebase Hosting /cn-data/.
// Hasil hanya pratinjau: angka lain tidak berubah sampai pengguna menekan "Pakai". "Pakai" memasang kedua lapisan
// sebagai berkas di #lcf/#soilf (ikut tersimpan di pekerjaan) dan mengirim CN ke Parameter DAS (#iCN).
(function(){
'use strict';
const WEB='https://aplikasi-hidrologi.web.app/cn-data/';
const asli=()=>{try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(_){return false}};
// kode ubin tutupan lahan 1..11 = kode WorldCover 10..100
const LCN=['','Pohon / hutan (WorldCover 10)','Semak belukar (WorldCover 20)','Padang rumput (WorldCover 30)','Lahan pertanian (WorldCover 40)','Lahan terbangun (WorldCover 50)','Lahan terbuka / vegetasi jarang (WorldCover 60)','Salju dan es (WorldCover 70)','Badan air permanen (WorldCover 80)','Lahan basah herba (WorldCover 90)','Mangrove (WorldCover 95)','Lumut dan lichen (WorldCover 100)'];
const HSN={1:'HSG A',2:'HSG B',3:'HSG C',4:'HSG D',11:'HSG A/D (muka air tanah dangkal)',12:'HSG B/D (muka air tanah dangkal)',13:'HSG C/D (muka air tanah dangkal)',14:'HSG D/D (muka air tanah dangkal)'};
// padanan bawaan kelas WorldCover -> baris tabel CN (TR-55 Tabel 2-2 atau Modul 2 BTB 2022 tabel 3.2). -1 = abaikan.
const LCD={tr55:['','Hutan, tutupan sedang','Semak belukar, sedang','Padang penggembalaan, sedang','Tanaman semusim, baris lurus, baik','Permukiman kavling 1/4 acre (38% kedap)','Lahan baru dikupas / tanah gundul',-1,'Badan air (sungai, danau, waduk, tambak, rawa)','Badan air (sungai, danau, waduk, tambak, rawa)','Badan air (sungai, danau, waduk, tambak, rawa)','Padang rumput (meadow), baik'],
 id:['','Indonesia: Hutan','Indonesia: Semak belukar','Indonesia: Padang rumput / tanah kosong','Indonesia: Tanah ladang','Indonesia: Permukiman','Indonesia: Padang rumput / tanah kosong',-1,'Indonesia: Air tawar','Indonesia: Rawa','Indonesia: Rawa','Indonesia: Padang rumput / tanah kosong']};
// HSG ganda (muka air tanah < 60 cm): NEH-630 Bab 7, kondisi tidak didrainase = D. Bisa diubah ke kelompok pertama bila lahan didrainase.
const HSD={1:'A',2:'B',3:'C',4:'D',11:'D',12:'D',13:'D',14:'D'};
const S=window.CNA={st:'idle',msg:'',pv:null,bak:null,uid:0,idx:null,base:null,tile:new Map(),amc:'2'};
const T=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o&&k in o?o[k]:m);

async function indeks(){if(S.idx)return S.idx;const cobalah=asli()||location.protocol==='file:'?[WEB]:['cn-data/',WEB];let e0;
 for(const b of cobalah){try{const r=await fetch(b+'indeks.json',{cache:'no-cache'});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();S.base=b;return S.idx=j}catch(e){e0=e}}throw e0||new Error('indeks')}
async function inflate(buf){const ds=new DecompressionStream('deflate');return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer())}
const nm=(lon,lat)=>(lat<0?'S'+String(-lat).padStart(2,'0'):'N'+String(lat).padStart(2,'0'))+(lon<0?'W'+String(-lon).padStart(3,'0'):'E'+String(lon).padStart(3,'0'));
async function ubin(jenis,lon,lat){const k=jenis+'/'+nm(lon,lat);if(S.tile.has(k))return S.tile.get(k);const I=S.idx[jenis];let v=null;
 if(I&&I.ubin.includes(nm(lon,lat))){const r=await fetch(S.base+k+'.bin');if(!r.ok)throw new Error(T('Ubin {k} gagal diunduh (HTTP {s}).',{k,s:r.status}));v=await inflate(await r.arrayBuffer());if(v.length!==I.n*I.n)throw new Error(T('Ubin {k} rusak.',{k}))}
 S.tile.set(k,v);return v}
// jendela raster untuk kotak [w,s,e,n] pada grid 1/n derajat (baris dari utara)
async function jendela(jenis,bb,lapor){const n=S.idx[jenis].n,c0=Math.floor(bb[0]*n),c1=Math.ceil(bb[2]*n),r0=Math.floor(-bb[3]*n),r1=Math.ceil(-bb[1]*n),nx=c1-c0,ny=r1-r0,a=new Uint8Array(nx*ny);let hilang=0,ada=0;
 const L0=Math.floor((c0+.5)/n),L1=Math.floor((c1-.5)/n),B0=Math.floor(-(r1-.5)/n),B1=Math.floor(-(r0+.5)/n);let k=0,tot=(L1-L0+1)*(B1-B0+1);
 for(let la=B0;la<=B1;la++)for(let lo=L0;lo<=L1;lo++){lapor&&lapor(++k,tot);const t=await ubin(jenis,lo,la);if(!t){hilang++;continue}ada++;
  // ubin: kolom 0 = lo, baris 0 = la+1 (utara)
  const tc0=lo*n,tr0=-(la+1)*n;for(let r=Math.max(r0,tr0);r<Math.min(r1,tr0+n);r++){const src=(r-tr0)*n,dst=(r-r0)*nx;for(let c=Math.max(c0,tc0);c<Math.min(c1,tc0+n);c++)a[dst+c-c0]=t[src+c-tc0]}}
 return{a,nx,ny,w:c0/n,n:-r0/n,d:1/n,hilang,ada}}
// modus k×k (k>1) agar raster DAS besar tetap ringan; seri -> kode terkecil
function modus(R,k){if(k<=1)return R;const nx=Math.ceil(R.nx/k),ny=Math.ceil(R.ny/k),a=new Uint8Array(nx*ny),h=new Uint16Array(256);
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){h.fill(0);let best=0,bn=0;for(let i=r*k;i<Math.min(R.ny,r*k+k);i++)for(let j=c*k;j<Math.min(R.nx,c*k+k);j++){const v=R.a[i*R.nx+j];if(v){h[v]++;if(h[v]>bn||(h[v]===bn&&v<best)){bn=h[v];best=v}}}a[r*nx+c]=best}
 return{...R,a,nx,ny,d:R.d*k,k}}
// sel di dalam batas DAS (scanline, ruang bujur-lintang) lalu dilebarkan 1 sel
function topeng(R){const P=PG.polys.filter(p=>p.on).length?PG.polys.filter(p=>p.on):PG.polys,m=new Uint8Array(R.nx*R.ny),{nx,ny,w,n,d}=R;
 P.forEach(p=>{const E=[];p.rings.forEach(rg=>{for(let i=0,j=rg.length-1;i<rg.length;j=i++){const a=rg[j],b=rg[i];if(a[1]===b[1])continue;const lo=a[1]<b[1]?a:b,hi=a[1]<b[1]?b:a;E.push([lo[1],hi[1],lo[0],(hi[0]-lo[0])/(hi[1]-lo[1])])}});
  for(let r=0;r<ny;r++){const y=n-(r+.5)*d,xs=[];E.forEach(e=>{if(e[0]<=y&&e[1]>y)xs.push(e[2]+(y-e[0])*e[3])});xs.sort((a,b)=>a-b);
   for(let k=0;k+1<xs.length;k+=2){const c0=Math.max(0,Math.ceil((xs[k]-w)/d-.5)),c1=Math.min(nx-1,Math.floor((xs[k+1]-w)/d-.5));for(let c=c0;c<=c1;c++)m[r*nx+c]^=1}}});
 const o=new Uint8Array(m);for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)if(m[r*nx+c])for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const rr=r+i,cc=c+j;if(rr>=0&&cc>=0&&rr<ny&&cc<nx)o[rr*nx+cc]=1}return o}
// raster -> poligon persegi (sel sekelas digabung per baris lalu ke bawah), format sama dengan hasil cnLoad
function keLapisan(R,nama,meta){const feats=[],{nx,ny,w,n,d,a}=R;let buka=new Map();
 for(let r=0;r<ny;r++){const baru=new Map();let c=0;while(c<nx){const v=a[r*nx+c];if(!v){c++;continue}let e=c;while(e+1<nx&&a[r*nx+e+1]===v)e++;const key=c+'|'+e+'|'+v;let q=buka.get(key);
   if(q)q.r1=r;else{q={c0:c,c1:e,v,r0:r,r1:r};feats.push(q)}baru.set(key,q);c=e+1}buka=baru}
 const F=feats.map(q=>{const x0=w+q.c0*d,x1=w+(q.c1+1)*d,y1=n-q.r0*d,y0=n-(q.r1+1)*d;return{a:{kelas:nama[q.v]},r:[[[x0,y1],[x1,y1],[x1,y0],[x0,y0],[x0,y1]]],bb:[x0,y0,x1,y1]}});
 return{file:meta.file,lyrs:[{name:meta.file,fields:['kelas'],feats:F,crs:'geografis (WGS84)'}],li:0,map:{},field:'kelas',note:meta.note||'',src:meta.src,def:meta.def,meta:meta.info,ras:R,nama,uid:++S.uid}}
const defLc=()=>{const o={};['tr55','id'].forEach(k=>{o[k]={};LCN.forEach((l,i)=>{if(!i)return;const v=LCD[k][i];o[k][l]=v===-1?-1:(cnIdx(v)<0?null:cnIdx(v))})});return o};
const defHs=()=>{const o={all:{}};Object.keys(HSN).forEach(k=>o.all[HSN[k]]=HSD[k]);return o};
const namaArr=o=>{const a=[];Object.keys(o).forEach(k=>a[+k]=o[k]);return a};
function bungkus(R,jenis,nama){const das=(PG.pl&&PG.pl.das)||'DAS',I=S.idx[jenis];
 const info={sumber:I.sumber,lisensi:I.lisensi,atribusi:I.atribusi||'',olah:I.olah,res_m:Math.round(R.d*111320),k:R.k||1};
 const file=(jenis==='lc'?'tutupan-lahan-worldcover-':'hsg-hysogs250m-')+String(das).replace(/[^\w\-]+/g,'_').slice(0,40)+'.json';
 const L=keLapisan(R,nama,{file,src:jenis==='lc'?'wc':'hysogs',def:jenis==='lc'?defLc():defHs(),info});cnRemap(jenis==='lc'?'lc':'soil',L);return L}

async function ambil(){const bb=dasBB();if(!bb){S.st='gagal';S.msg=`<span>${esc('Batas DAS belum ada.')}</span>`;pgRender();return}
 S.st='muat';S.msg=T('Mengunduh data…');S.pv=null;pgRender();const el=()=>document.getElementById('cnamsg');
 const lapor=a=>(k,t)=>{const e=el();if(e)e.textContent=T('Mengunduh {a} ({k}/{t})…',{a,k,t})};
 try{await indeks();const luas=(bb[2]-bb[0])*(bb[3]-bb[1]);if(luas>36)throw new Error(T('DAS terlalu luas untuk dihitung di HP (kotak > 6° × 6°).'));
  const W=[],P={};let Rl=await jendela('lc',bb,lapor(T('tutupan lahan')));if(!Rl.ada)throw new Error(T('Data tutupan lahan tidak tersedia untuk lokasi ini (cakupan: Indonesia).'));
  if(Rl.hilang)W.push(T('{n} ubin tutupan lahan tidak tersedia (laut atau di luar cakupan).',{n:Rl.hilang}));
  const kL=Math.max(1,Math.ceil(Math.sqrt(Rl.nx*Rl.ny/1.2e6)));Rl=modus(Rl,kL);
  let Rh=null;if(S.idx.hsg){Rh=await jendela('hsg',bb,lapor(T('kelompok tanah')));if(!Rh.ada)Rh=null;else{const kH=Math.max(1,Math.ceil(Math.sqrt(Rh.nx*Rh.ny/1.2e6)));Rh=modus(Rh,kH)}}
  const mL=topeng(Rl);for(let i=0;i<mL.length;i++)if(!mL[i])Rl.a[i]=0;P.lc=bungkus(Rl,'lc',LCN);
  if(Rh){const mH=topeng(Rh);for(let i=0;i<mH.length;i++)if(!mH[i])Rh.a[i]=0;P.soil=bungkus(Rh,'hsg',namaArr(HSN))}
  S.pv={...P,warn:W,kL,t:Date.now()};S.st='siap';S.msg=''}
 catch(e){S.st='gagal';S.msg=`<span>Gagal:</span> <span>${esc(e.message||String(e))}</span>`}pgRender()}

// lapisan tanah untuk pratinjau: HYSOGs bila ada; bila belum ada, pakai jenis tanah unggahan pengguna
const tanahPv=()=>S.pv&&(S.pv.soil||PG.soil&&PG.soil.src!=='hysogs'&&PG.soil||null);
const amc=(c2,m)=>Math.min(100,m==1?4.2*c2/(10-0.058*c2):m==3?23*c2/(10+0.13*c2):c2);
function hitung(C){if(!S.pv)return null;return cnCompute(C,S.pv.lc,tanahPv())}
function peringatan(R,C){const W=[...S.pv.warn],L=S.pv.lc,Sl=tanahPv(),tot=R.tot.area||1,pa=(A,c)=>{const o=A.find(q=>q.c===c);return o?o.a/tot*100:0};
 const rL=L.meta.res_m,rH=Sl&&Sl.meta?Sl.meta.res_m:null,nH=Sl&&Sl.meta?tot/((rH/1000)**2):Infinity;
 W.push(T('Resolusi: tutupan lahan ±{a} m, kelompok tanah ±{b} m. Data tanah global ini cocok untuk kajian DAS; untuk detail lokal, pakai peta tanah setempat bila ada.',{a:rL,b:rH||'-'}));if(L.meta.k>1)W.push(T('DAS luas: tutupan lahan dikumpulkan {k}×{k} sel agar ringan.',{k:L.meta.k}));
 if(nH<80)W.push(T('DAS kecil: hanya sekitar {n} sel tanah 250 m, sehingga CN peka terhadap beberapa sel di tepi DAS.',{n:Math.max(1,Math.round(nH))}));
 const un=[],ab=[],it=(c,p)=>`<span>${esc(c)}</span> <span>${f(p,1)}%</span>`;[['lc',L],['soil',Sl]].forEach(([k,X])=>{if(!X)return;const A=k==='lc'?R.aL:R.aS;cnClassesOf(X).forEach(c=>{const v=X.map[c],p=pa(A,c);if(p<=0)return;if(v===null||v===undefined||v==='')un.push(it(c,p));else if(v===-1)ab.push(it(c,p))})});
 if(un.length)W.push({h:`<span>${esc('Kelas belum dipetakan ke tabel CN (tidak ikut dihitung):')}</span> ${un.join('; ')}`});
 if(ab.length)W.push({h:`<span>${esc('Kelas diabaikan:')}</span> ${ab.join('; ')}`});
 if(R.tot.cov<99)W.push(T('{p}% luas DAS tidak ikut dihitung (tanpa data atau kelas belum dipetakan).',{p:f(100-R.tot.cov,1)}));
 const pt=pa(R.aL,LCN[4]);if(pt>=5)W.push(T('Lahan pertanian {p}%: WorldCover tidak membedakan sawah dan tegalan. Periksa padanannya bila sebagian besar berupa sawah.',{p:f(pt,1)}));
 const pb=pa(R.aL,LCN[5]);if(pb>=5)W.push(T('Lahan terbangun {p}%: kepadatan permukiman tidak diketahui dari citra; periksa padanannya.',{p:f(pb,1)}));
 if(Sl&&Sl.src==='hysogs'){const pd=[11,12,13,14].reduce((s,k)=>s+pa(R.aS,HSN[k]),0);
  if(pd>0.5){const alt=sensitif(C,Sl);W.push(T('{p}% luas bertanah HSG ganda (muka air tanah dangkal) dan dihitung sebagai D (tidak didrainase). Ubah ke kelompok pertama bila lahan didrainase.',{p:f(pd,1)})+(isFinite(alt)&&Math.abs(alt-cnPakai(R))>=0.05?' '+T('Bila semuanya dianggap didrainase, CN AMC II = {v}.',{v:f(alt,1)}):''))}
  const pab=pa(R.aS,HSN[1])+pa(R.aS,HSN[2])+pa(R.aS,HSN[11])+pa(R.aS,HSN[12]);if(pab<1)W.push(T('HYSOGs250m menggolongkan hampir seluruh DAS ini ke HSG C/D (umum di Indonesia karena tekstur liat pada SoilGrids). Tanah vulkanik berpori (andosol, regosol) di lapangan bisa termasuk A/B; bandingkan dengan peta tanah setempat bila ada.'))}
 if(!S.pv.soil)W.push(Sl?T('Kelompok tanah global belum tersedia; dipakai jenis tanah unggahan Anda.'):T('Kelompok tanah global belum tersedia [data perlu dilengkapi]. Unggah peta jenis tanah di 1.1 agar CN dapat dihitung.'));
 W.push(T('Tutupan lahan menggambarkan kondisi tahun 2021.'));return W}
const cnPakai=R=>R.slope?R.tot.cns:R.tot.cn;
// kepekaan: HSG ganda dianggap didrainase (A/D->A, B/D->B, C/D->C, D/D->D); hitung dulu, lalu pratinjau utama dihitung ulang (cache satu slot)
function sensitif(C,Sl){const m0=Sl.map,m1=Object.assign({},m0);[[11,'A'],[12,'B'],[13,'C'],[14,'D']].forEach(([k,h])=>{if(HSN[k] in m1)m1[HSN[k]]=h});
 if(JSON.stringify(m0)===JSON.stringify(m1))return NaN;Sl.map=m1;const R1=cnCompute(C,S.pv.lc,Sl);Sl.map=m0;const v=R1?cnPakai(R1):NaN;cnCompute(C,S.pv.lc,Sl);return v}

function tabelPeta(R,X,kind){const A=kind==='lc'?R.aL:R.aS,tot=(R.tot.area||1),labs=cnLab(),ar=c=>{const o=A.find(q=>q.c===c);return o?o.a:0};
 const cls=cnClassesOf(X).map(c=>({c,a:ar(c)})).filter(o=>o.a>0).sort((a,b)=>b.a-a.a);
 const sel=c=>{const v=X.map[c];return kind==='lc'?`<select data-cnam="lc" data-c="${esc(c)}" aria-label="${esc(c)}"><option value=""${v===null||v===undefined?' selected':''}>(pilih)</option><option value="-1"${v===-1?' selected':''}>Abaikan</option>${labs.map((l,i)=>`<option value="${i}"${v===i?' selected':''}>${esc(l)}</option>`).join('')}</select>`:`<select data-cnam="soil" data-c="${esc(c)}" aria-label="${esc(c)}"><option value=""${!v?' selected':''}>(pilih)</option>${HSG.map(h=>`<option${v===h?' selected':''}>${h}</option>`).join('')}</select>`};
 const cnSel=c=>{const v=X.map[c];if(kind!=='lc'||typeof v!=='number'||v<0)return'';const r=cnRow(v);return r.slice(1,5).join(' / ')};
 return `<div class="sc"><table><tr><th>${kind==='lc'?'Kelas tutupan lahan':'Kelompok tanah (data)'}</th><th>%</th><th>${kind==='lc'?'Padanan tabel CN':'HSG dipakai'}</th>${kind==='lc'?'<th>CN A / B / C / D</th>':''}</tr>
 ${cls.map(o=>`<tr><td>${esc(o.c)}</td><td>${f(o.a/tot*100,1)}</td><td>${sel(o.c)}</td>${kind==='lc'?`<td>${cnSel(o.c)}</td>`:''}</tr>`).join('')}</table></div>`}

window.cnaHtml=function(C){const sub=`<div class="cna"><h3 style="font-size:15px;margin:10px 0 4px">CN otomatis dari data global</h3>`;
 if(S.st==='muat')return sub+`<div class="sm" id="cnamsg" role="status">${S.msg}</div></div>`;
 if(S.st!=='siap'||!S.pv)return sub+`<div class="sm">Hitung CN DAS langsung dari peta tutupan lahan ESA WorldCover dan kelompok tanah HYSOGs, tanpa mengunggah berkas.</div>${S.st==='gagal'?`<div class="w">${S.msg}</div>`:S.msg?`<div class="sm mt" role="status">${esc(S.msg)}</div>`:''}<div class="mt"><button type="button" class="btn" id="cnaget">Hitung CN otomatis</button>${S.bak?' <button type="button" class="btn sg" id="cnaundo">Kembalikan data sebelumnya</button>':''}</div></div>`;
 const R=hitung(C);if(!R)return sub+`<div class="w">Lapisan tidak dapat dihitung.</div></div>`;
 const Sl=tanahPv(),tot=R.tot.area||1,dom=A=>{const o=[...A].sort((a,b)=>b.a-a.a)[0];return o?`<span>${esc(o.c)}</span> <span>${f(o.a/tot*100,0)}%</span>`:'-'};
 const W=peringatan(R,C),m=+S.amc,c2=cnPakai(R),ok=R.both&&isFinite(c2);
 const ringkas=ok?`<span>CN tertimbang DAS</span> <b>${f(amc(c2,m),1)}</b> <span>(AMC ${['','I','II','III'][m]}${R.slope?', terkoreksi lereng':''}).</span> <span>Dominan:</span> ${dom(R.aL)} · ${dom(R.aS)}.`:`<span>CN belum dapat dihitung: kelompok tanah belum tersedia.</span>`;
 return sub+`<div class="sm" id="cnaring">${ringkas} <span>Angka lain belum berubah sampai Anda menekan Pakai.</span></div>
 ${ok?`<div class="k mt" id="cnak"><div><b>${f(amc(c2,1),1)}</b><span>CN AMC I (kering)</span></div><div><b>${f(c2,1)}</b><span>CN AMC II (normal)</span></div><div><b>${f(amc(c2,3),1)}</b><span>CN AMC III (basah)</span></div></div>`:''}
 <div class="g mt"><div class="fld"><label for="cnaamc">Kondisi AMC yang dikirim</label><select id="cnaamc"><option value="2"${m==2?' selected':''}>AMC II (normal)</option><option value="1"${m==1?' selected':''}>AMC I (kering)</option><option value="3"${m==3?' selected':''}>AMC III (basah)</option></select><small>CN(I) = 4,2·CN/(10 − 0,058·CN); CN(III) = 23·CN/(10 + 0,13·CN)</small></div></div>
 ${W.length?`<div class="w mt" id="cnawarn"><details style="display:inline"><summary style="display:inline;cursor:pointer;list-style:none"><b>Peringatan kualitas (${W.length})</b></summary><ul style="margin:4px 0 0 18px;padding:0">${W.map(x=>`<li>${typeof x==='string'?esc(x):x.h}</li>`).join('')}</ul></details></div>`:''}
 <details class="mt"><summary>Pemetaan kelas tutupan lahan × HSG ke CN (bisa diubah)</summary><div class="sm">${PG.cnRef==='id'?'Padanan bawaan mengikuti acuan Indonesia (Modul 2 BTB 2022). Ubah bila kondisi lapangan berbeda; CN dihitung ulang langsung.':'Padanan bawaan mengikuti acuan TR-55. Ubah bila kondisi lapangan berbeda; CN dihitung ulang langsung.'}</div>${tabelPeta(R,S.pv.lc,'lc')}${Sl?tabelPeta(R,Sl,'soil'):''}
 ${R.subs.length>1?`<div class="sc mt"><table><tr><th>Sub-DAS</th><th>Luas (km²)</th><th>Tercakup (%)</th><th>CN II</th>${R.slope?'<th>CN II terkoreksi lereng</th>':''}</tr>${R.subs.map(o=>`<tr><td>${esc(o.name)}</td><td>${f(o.area,2)}</td><td>${f(o.cov,1)}</td><td>${isFinite(o.cn)?f(o.cn,1):'-'}</td>${R.slope?`<td>${isFinite(o.cns)?f(o.cns,1):'-'}</td>`:''}</tr>`).join('')}</table></div>`:''}
 <div class="sm mt">CN = Σ(CNᵢ·Aᵢ)/ΣAᵢ dari ${R.cmb.length} kombinasi tutupan lahan × HSG.</div><div class="sm">Sumber data:</div><div class="sm notr">${esc(S.pv.lc.meta.atribusi)} (CC BY 4.0).${S.pv.soil?' Ross, C.W. et al. (2018) HYSOGs250m, ORNL DAAC, doi:10.3334/ORNLDAAC/1566 (U.S. Government work, public domain).':''}</div></details>
 <div class="mt">${ok?`<button type="button" class="btn" id="cnause">Pakai CN ${f(amc(c2,m),1)} dan lapisan ini</button> `:''}<button type="button" class="btn sg" id="cnaget">Hitung ulang</button> <button type="button" class="btn sg" id="cnaclose">Tutup</button>${S.bak?' <button type="button" class="btn sg" id="cnaundo">Kembalikan data sebelumnya</button>':''} <span class="sm" id="cnamsg2" role="status">${esc(S.msg)}</span></div></div>`};

// ---- simpan sebagai berkas (ikut tersimpan di pekerjaan lewat input #lcf/#soilf) ----
function rle(a){const o=[];let i=0;while(i<a.length){const v=a[i];let j=i;while(j+1<a.length&&a[j+1]===v)j++;o.push(v,j-i+1);i=j+1}return o}
function keBerkas(L){if(!L)return new File([JSON.stringify({jenis:'hn-raster',v:1,kosong:true})],'kosong.json',{type:'application/json'});const R=L.ras;
 const j={jenis:'hn-raster',v:1,src:L.src,w:R.w,n:R.n,d:R.d,nx:R.nx,ny:R.ny,k:R.k||1,nama:L.nama,def:L.def,peta:L.map,meta:L.meta,rle:rle(R.a)};
 return new File([JSON.stringify(j)],L.file,{type:'application/json'})}
window.cnaLoadFile=async function(fl){const j=JSON.parse(await fl.text());if(!j||j.jenis!=='hn-raster')throw new Error(T('Berkas JSON bukan lapisan raster Hidrologi Nusantara.'));if(j.kosong)return null;
 const a=new Uint8Array(j.nx*j.ny);let p=0;for(let i=0;i+1<j.rle.length;i+=2){a.fill(j.rle[i],p,p+j.rle[i+1]);p+=j.rle[i+1]}if(p!==a.length)throw new Error(T('Berkas lapisan raster rusak.'));
 const L=keLapisan({a,nx:j.nx,ny:j.ny,w:j.w,n:j.n,d:j.d,k:j.k},j.nama,{file:fl.name,src:j.src,def:j.def,info:j.meta,note:T('Data global {s}. ',{s:j.meta&&j.meta.sumber||''})});L.map=Object.assign({},j.peta||{});return L};
function pasang(id,file){const el=document.getElementById(id);if(!el)return false;const dt=new DataTransfer();(Array.isArray(file)?file:[file]).forEach(x=>dt.items.add(x));el.files=dt.files;el.dispatchEvent(new Event('change',{bubbles:true}));return true}
const tunggu=async(fn,ms=15000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(fn())return true;await new Promise(r=>setTimeout(r,120))}return false};
const salin=el=>el&&el.files?[...el.files]:[];
// berkas asli lapisan sebelumnya: dari penyimpanan pekerjaan (input bisa sudah digambar ulang), atau dari input
async function asal(id){try{const P=window.HidroProyek,c=P&&P.current&&P.current();if(c){const r=await P.fileGet(c.id+'|'+id);if(r&&r.files&&r.files.length)return r.files.map(x=>new File([x.blob],x.name,{type:x.type,lastModified:x.last}))}}catch(_){}return salin(document.getElementById(id))}
async function pakai(){const C=pgCompute(),R=hitung(C);if(!R||!R.both)return;const m=+S.amc,v=amc(cnPakai(R),m);if(!isFinite(v))return;
 const pv=S.pv,iCN=document.getElementById('iCN');
 if(!S.bak)S.bak={lc:PG.lc?await asal('lcf'):[],soil:PG.soil?await asal('soilf'):[],lcObj:PG.lc,soilObj:PG.soil,cn:iCN?iCN.value:'',lcMap:PG.lc?Object.assign({},PG.lc.map):null,soilMap:PG.soil?Object.assign({},PG.soil.map):null};
 S.msg=T('Memasang lapisan…');const e2=document.getElementById('cnamsg2');if(e2)e2.textContent=S.msg;
 S.berkas={lc:keBerkas(pv.lc),soil:pv.soil?keBerkas(pv.soil):null};pasang('lcf',S.berkas.lc);const okL=await tunggu(()=>PG.lc&&PG.lc.src==='wc'&&PG.lc.file===pv.lc.file);
 let okS=true;if(pv.soil){pasang('soilf',S.berkas.soil);okS=await tunggu(()=>PG.soil&&PG.soil.src==='hysogs')}
 if(PG.lc&&PG.lc.src==='wc')PG.lc.map=Object.assign({},pv.lc.map);if(pv.soil&&PG.soil&&PG.soil.src==='hysogs')PG.soil.map=Object.assign({},pv.soil.map);
 PG.hide.cn=false;
 if(iCN){iCN.value=+v.toFixed(1);iCN.dispatchEvent(new Event('change',{bubbles:true}));if(typeof calc==='function')calc()}
 S.st='idle';S.pv=null;S.msg=okL&&okS?T('Terpakai: CN = {v} dikirim ke Parameter DAS (tab 5); lapisan tutupan lahan dan kelompok tanah terpasang.',{v:f(v,1)}):T('Sebagian lapisan gagal terpasang; periksa kartu di bawah.');CNVR++;pgRender()}
async function kembalikan(){const B=S.bak;if(!B)return;
 // lapisan lama tanpa berkas (mis. tidak ada pekerjaan aktif): pasang objeknya langsung
 for(const [k,id,F,O] of [['lc','lcf',B.lc,B.lcObj],['soil','soilf',B.soil,B.soilObj]]){const lama=PG[k];
  if(F.length){pasang(id,F);await tunggu(()=>PG[k]&&PG[k]!==lama)}else{pasang(id,keBerkas(null));await tunggu(()=>!PG[k]);if(O){PG[k]=O}}}
 if(PG.lc&&B.lcMap)PG.lc.map=B.lcMap;if(PG.soil&&B.soilMap)PG.soil.map=B.soilMap;
 const iCN=document.getElementById('iCN');if(iCN&&B.cn!==''){iCN.value=B.cn;iCN.dispatchEvent(new Event('change',{bubbles:true}));if(typeof calc==='function')calc()}
 S.bak=null;S.st='idle';S.msg='';CNVR++;pgRender();const e=document.querySelector('#cnaget');if(e)e.insertAdjacentHTML('afterend',' <span class="sm" role="status">'+esc(T('Data sebelumnya dikembalikan.'))+'</span>')}

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#cnaget,#cnause,#cnaclose,#cnaundo');if(!b)return;
 if(b.id==='cnaget')ambil();else if(b.id==='cnause')pakai();else if(b.id==='cnaundo')kembalikan();else{S.st='idle';S.pv=null;S.msg='';pgRender()}});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='cnaamc'){S.amc=el.value;pgRender();return}
 if(el.dataset&&el.dataset.cnam&&S.pv){const X=el.dataset.cnam==='lc'?S.pv.lc:tanahPv();if(!X)return;X.map[el.dataset.c]=el.value===''?null:el.dataset.cnam==='lc'?+el.value:el.value;pgRender();return}
 if(el.id==='cnref'&&S.pv){[['lc',S.pv.lc],['soil',S.pv.soil]].forEach(([k,X])=>{if(!X)return;Object.keys(X.map).forEach(c=>{if(X.guess&&X.guess[c])delete X.map[c]});cnRemap(k,X)});setTimeout(pgRender,0)}});
// ---- laporan Word (kalimat metode) dan Excel (lembar CN_Otomatis); aktif bila lapisan terpasang berasal dari data global ----
const aktif=()=>PG.lc&&PG.lc.src==='wc';
window.cnaLaporan=function(){if(!aktif())return null;const R=CNC,L=PG.lc,Sl=PG.soil,F=(v,d)=>isFinite(v)?f(v,d):'-';
 let p=`Tutupan lahan diambil otomatis dari ESA WorldCover 10 m tahun 2021 {cw} (lisensi CC BY 4.0) yang dikumpulkan ke grid ±${L.meta.res_m} m dengan kelas terbanyak`;
 p+=Sl&&Sl.src==='hysogs'?`, sedangkan kelompok hidrologi tanah diambil dari HYSOGs250m {ch} pada grid asli ±${Sl.meta.res_m} m. Tanah berkelompok ganda (A/D, B/D, C/D, D/D; muka air tanah dangkal) diperlakukan sesuai padanan pada Tabel CN_Otomatis.`:Sl?', sedangkan jenis tanah memakai peta unggahan pengguna.':'.';
 if(R&&R.both)p+=` Hasil tumpang susun memberikan CN tertimbang luas ${F(R.tot.cn,1)} (AMC II)${R.slope?` atau ${F(R.tot.cns,1)} setelah koreksi lereng`:''} dari ${R.cmb.length} kombinasi tutupan lahan × kelompok tanah.`;
 p+=' Padanan kelas ke tabel CN dapat diperiksa dan diubah pengguna; data global ini tidak menggantikan peta tanah dan tutupan lahan setempat bila tersedia.';
 return{p,ref:['© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Zanaga, D. dkk. (2022) ESA WorldCover 10 m 2021 v200. doi:10.5281/zenodo.7254221.','Ross, C.W., Prihodko, L., Anchang, J.Y., Kumar, S.S., Ji, W., Hanan, N.P. (2018) HYSOGs250m, global gridded hydrologic soil groups for curve-number-based runoff modeling. Scientific Data 5, 180091; ORNL DAAC doi:10.3334/ORNLDAAC/1566.']}};
window.cnaExcel=function(){if(!aktif())return null;const L=PG.lc,Sl=PG.soil,R=CNC,rows=[['Butir','Nilai']];
 rows.push(['Tutupan lahan',L.meta.sumber],['Lisensi tutupan lahan',L.meta.lisensi],['Atribusi',L.meta.atribusi],['Pengolahan tutupan lahan',L.meta.olah],['Resolusi tutupan lahan (m)',L.meta.res_m]);
 if(Sl&&Sl.src==='hysogs')rows.push(['Kelompok tanah',Sl.meta.sumber],['Lisensi kelompok tanah',Sl.meta.lisensi],['Resolusi kelompok tanah (m)',Sl.meta.res_m]);
 if(R&&R.both)rows.push(['CN AMC II tertimbang',R.tot.cn],['CN AMC I',amc(R.tot.cn,1)],['CN AMC III',amc(R.tot.cn,3)],['Tercakup (%)',R.tot.cov]);
 rows.push([],['Kelas tutupan lahan','Padanan tabel CN','CN A','CN B','CN C','CN D']);cnClassesOf(L).forEach(c=>{const v=L.map[c],r=typeof v==='number'&&v>=0?cnRow(v):null;rows.push([c,r?r[0]:v===-1?'Abaikan':'(belum dipilih)',...(r?r.slice(1,5):['','','',''])])});
 if(Sl){rows.push([],['Kelompok tanah (data)','HSG dipakai']);cnClassesOf(Sl).forEach(c=>rows.push([c,Sl.map[c]||'(belum dipilih)']))}return rows};
// untuk uji dan laporan
// kartu tab 3 bisa sudah digambar sebelum berkas ini dimuat
try{if(typeof PG!=='undefined'&&PG.polys&&PG.polys.length&&typeof pgRender==='function')setTimeout(()=>{if(!document.querySelector('.cna'))pgRender()},0)}catch(_){}
window.HidroCNA={indeks,jendela,modus,keLapisan,rle,LCN,HSN,LCD,HSD,state:S,hitung:()=>hitung(pgCompute())};
})();
