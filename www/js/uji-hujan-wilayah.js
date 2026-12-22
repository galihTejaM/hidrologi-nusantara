// ===== Uji metode hujan wilayah (Des 2026, dari kajian perangkat lunak pembanding) =====
// Kartu di tab 3 bagian B, sesudah "Tabel bobot titik GPM". Membandingkan metode hujan wilayah pada data GPM pekerjaan ini:
// A. Hujan wilayah tiap metode terhadap acuan sel grid (bobot = persentase luas sub-DAS di tiap sel GPM). Untuk data grid,
//    cara sel grid adalah rata-rata luas yang eksak, jadi metode lain dinilai dari selisihnya terhadap acuan ini.
// B. Uji tinggalkan-satu-titik (leave-one-out): hujan harian di satu titik GPM ditebak dari titik lain dengan cara tiap metode
//    (aritmetik = rata-rata titik lain, Thiessen = titik terdekat, isohyet IDW = bobot 1/d^p). Ukuran: RMSE, KGE (Gupta dkk., 2009)
//    dan |bias rata-rata hujan maksimum tahunan|; peringkat ketiganya dijumlahkan.
// Keputusan: sel grid bila cakupan sel GPM ≥ 95% di setiap sub-DAS aktif (eksak untuk data grid); bila tidak, metode titik dengan
// jumlah peringkat terkecil pada uji B. Rujukan: Thiessen (1911); Chow dkk. (1988) bab 3.4; WMO-No. 168 (2009) bab 5.
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
const NM={grid:'Sel grid GPM',thiessen:'Poligon Thiessen',isohyet:'Isohyet (IDW)',aritmetik:'Rata-rata aritmetik'};
let HWU={k:'',res:null,err:''};
const key=()=>{try{return JSON.stringify([YR,GPMALL.map(s=>s.name),PG.polys.filter(p=>p.on).map(p=>p.name),GPMALL.map(s=>{const c=PG.coords[s.name];return c?[c.lon,c.lat]:0}),okCF(),okCF()?[BC.meth,BC.mode,BC.ser,BC.qmEkor]:0,PG.pw,pgDist(),R.am.length])}catch(_){return ''}};
function kge(o,p){const n=o.length;if(n<10)return NaN;let so=0,sp=0;for(let i=0;i<n;i++){so+=o[i];sp+=p[i]}const mo=so/n,mp=sp/n;let vo=0,vp=0,cv=0;for(let i=0;i<n;i++){vo+=(o[i]-mo)**2;vp+=(p[i]-mp)**2;cv+=(o[i]-mo)*(p[i]-mp)}
 if(!(vo>0)||!(vp>0)||!(mo>0))return NaN;const r=cv/Math.sqrt(vo*vp);return 1-Math.sqrt((r-1)**2+(Math.sqrt(vp/vo)-1)**2+(mp/mo-1)**2)}
// maksimum tahunan dari Map(t → nilai); tahun dengan data ≥ 300 hari (sama dengan pgSeries)
function amsOf(m){const by={},cn={};m.forEach((v,t)=>{const y=yrOf(t);cn[y]=(cn[y]||0)+1;if(!(y in by)||v>by[y])by[y]=v});return Object.keys(by).filter(y=>cn[y]>=300).sort().map(y=>by[y])}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
function rT(x,T){try{const i=R.T.indexOf(T),q=qFor(x,pgDist());return q&&i>=0?q[i]:NaN}catch(_){return NaN}}
function hitung(){const keep=PG.method;let C0;try{PG.method='grid';C0=pgCompute()}finally{PG.method=keep}
 if(!C0||!C0.P||C0.P.length<2||!(C0.A>0))return{err:'Uji memerlukan batas DAS (sub-DAS) dan minimal dua titik GPM berkoordinat.'};
 const P=C0.P,[y0,y1]=YR,cor=okCF();
 const maps=P.map(q=>{const s=GPMALL.find(x=>x.name==q.name),m=new Map();s.pts.forEach(([t,v])=>{const y=yrOf(t);if(isNaN(v)||v<0||y<y0||y>y1)return;m.set(t,cor?v*coefAt(t):v)});return m});
 const days=new Set();maps.forEach(m=>m.forEach((_,t)=>days.add(t)));const ds=[...days].sort((a,b)=>a-b);
 const cover=C0.per.filter(e=>e.poly.on).map(e=>e.poly.cover||0),covMin=cover.length?Math.min(...cover):0;
 const MS=['grid','isohyet','aritmetik'];if(typeof gridRegular!=='function'||!gridRegular())MS.splice(1,0,'thiessen');
 // A. hujan wilayah harian tiap metode
 const W={};MS.forEach(m=>{if(m==='grid'){W[m]=C0.tot;return}let C;try{PG.method=m;C=pgCompute()}finally{PG.method=keep}W[m]=C&&C.tot?C.tot:null});
 const ser={};MS.forEach(m=>{const w=W[m];if(!w)return;const s=new Map();ds.forEach(t=>{let n=0,d=0;maps.forEach((mm,i)=>{const v=mm.get(t);if(v!==undefined&&w[i]>0){n+=w[i]*v;d+=w[i]}});if(d>0)s.set(t,n/d)});ser[m]=s});
 const ref=ser.grid,amR=ref?amsOf(ref):[],mR=mean(amR),r100R=rT(amR,100);
 const A=MS.filter(m=>ser[m]).map(m=>{const s=ser[m],am=amsOf(s),mu=mean(am),r100=rT(am,100);let se=0,k=0;s.forEach((v,t)=>{const r=ref.get(t);if(r!==undefined){se+=(v-r)**2;k++}});
  return{m,mu,r100,rmse:k?Math.sqrt(se/k):NaN,bm:mR>0?(mu/mR-1)*100:NaN,br:r100R>0?(r100/r100R-1)*100:NaN}});
 // B. tinggalkan-satu-titik
 const PM=MS.filter(m=>m!=='grid'),pw=PG.pw||2;
 const B=PM.map(m=>{const o=[],p=[],bam=[];P.forEach((q,i)=>{const pr=new Map();maps[i].forEach((v,t)=>{let n=0,d=0,best=-1,bd=Infinity;
   for(let j=0;j<P.length;j++){if(j===i)continue;const u=maps[j].get(t);if(u===undefined)continue;const dist=Math.hypot(P[j].x-q.x,P[j].y-q.y);
    if(m==='aritmetik'){n+=u;d+=1}else if(m==='thiessen'){if(dist<bd){bd=dist;best=u}}else{const w=1/Math.pow(Math.max(dist,1e-6),pw);n+=w*u;d+=w}}
   const e=m==='thiessen'?(best>=0?best:NaN):(d>0?n/d:NaN);if(isFinite(e)){pr.set(t,e);o.push(v);p.push(e)}});
  const a1=amsOf(maps[i]),a2=amsOf(pr);if(a1.length>=3&&a2.length>=3){const x=mean(a1);if(x>0)bam.push((mean(a2)/x-1)*100)}});
  let se=0;for(let i=0;i<o.length;i++)se+=(p[i]-o[i])**2;return{m,rmse:o.length?Math.sqrt(se/o.length):NaN,kge:kge(o,p),bam:bam.length?mean(bam.map(Math.abs)):NaN,n:o.length}});
 // peringkat (1 terbaik; nilai sama berbagi peringkat lebih baik; tidak terhitung = terburuk)
 const UK=[['rmse',x=>x.rmse],['kge',x=>-x.kge],['bam',x=>x.bam]];
 UK.forEach(([k,fn])=>{const v=B.map(fn);B.forEach((b,i)=>{b.rk=b.rk||{};b.rk[k]=isFinite(v[i])?1+v.filter(w=>isFinite(w)&&w<v[i]-1e-12).length:B.length})});
 B.forEach(b=>b.sc=UK.reduce((s,[k])=>s+b.rk[k],0));
 const bB=[...B].filter(b=>isFinite(b.rmse)).sort((a,b)=>a.sc-b.sc||a.rmse-b.rmse)[0]||null;
 const gridOk=covMin>=0.95,pilih=gridOk?'grid':bB?bB.m:'grid';
 return{A,B,bB,pilih,gridOk,covMin,nP:P.length,nY:amR.length,cor,mR,r100R}}
function why(U){if(U.pilih==='grid')return `cakupan sel GPM terhadap setiap sub-DAS aktif ${g(U.covMin*100,0)}% (≥ 95%), sehingga bobot persentase luas sel adalah rata-rata luas yang eksak untuk data grid. Metode lain hanya mendekati nilai ini.`;
 return `<span>cakupan sel GPM hanya ${g(U.covMin*100,0)}% (< 95%), sehingga sel grid tidak menutup seluruh DAS.</span> <span>Dipilih metode titik dengan jumlah peringkat terkecil pada uji tinggalkan-satu-titik:</span> <span>${NM[U.pilih]}</span> <span>(jumlah peringkat ${U.bB?U.bB.sc:'-'}).</span>`}
function html(){if(typeof PG==='undefined'||!PG.polys||!PG.polys.length)return '';const U=HWU.k===key()?HWU.res:null;
 const btn=`<div class="mt"><button type="button" class="btn" data-hwuji>${U?'Uji ulang':'Uji metode hujan wilayah'}</button> <span class="sm">Membandingkan sel grid, Thiessen, isohyet, dan aritmetik pada data GPM pekerjaan ini, lalu memilih satu.</span></div>`;
 let h=`<div class="card" id="hwbox"><h2>Uji metode hujan wilayah</h2><div class="sub"><span>Memilih metode hujan wilayah dari data, bukan dari kebiasaan.</span> <span>Hujan rencana R100 memakai distribusi dari Pemilihan metode:</span> <span class="notr">${esc(ML[pgDist()]||pgDist())}</span>.</div>${btn}`;
 if(!U)return h+(HWU.err&&HWU.k===key()?`<div class="er mt">${esc(HWU.err)}</div>`:'')+'</div>';
 const cur=PG.method,pk=U.pilih,ap=!!AW;
 h+=`<div class="k mt"><div><b>${NM[pk]}</b><span>${cur===pk?'metode terpilih (sudah dipakai)':'metode terpilih'}</span></div><div><b>${g(U.covMin*100,0)}%</b><span>cakupan sel GPM terkecil di sub-DAS aktif</span></div><div><b>${f(U.nP,0)}</b><span>titik GPM · ${f(U.nY,0)} tahun</span></div></div>
 <div class="nt"><b>Alasan:</b> ${why(U)}</div>
 ${cur===pk?'':`<div class="mt"><button type="button" class="btn pri" data-hwpakai="${pk}"><span>Pakai</span> <span>${NM[pk]}</span></button>${ap?'':' <span class="sm"><span>Bobot hujan wilayah belum dipakai analisis; centang "Pakai bobot" di subbab</span> '+noJ(6,'Sel GPM dan metode','3.5')+'.</span>'}</div>`}
 <h3 style="font-size:15px;margin:14px 0 6px">A. Hujan wilayah tiap metode dibanding acuan sel grid</h3>
 <div class="sc"><table><tr><th style="text-align:left">Metode</th><th>Rata-rata maks. tahunan (mm)</th><th>R100 (mm)</th><th>Selisih maks. tahunan (%)</th><th>Selisih R100 (%)</th><th>RMSE harian (mm)</th></tr>
 ${U.A.map(r=>`<tr${r.m===pk?' style="background:var(--sf2,rgba(37,99,235,.08));font-weight:700"':''}><td style="text-align:left">${NM[r.m]}${r.m==='grid'?' <span class="sm">(acuan)</span>':''}${r.m===cur?' <span class="appl">Dipakai</span>':''}</td><td>${g(r.mu)}</td><td>${g(r.r100)}</td><td>${r.m==='grid'?'-':g(r.bm)}</td><td>${r.m==='grid'?'-':g(r.br)}</td><td>${r.m==='grid'?'-':g(r.rmse,2)}</td></tr>`).join('')}</table></div>
 <h3 style="font-size:15px;margin:14px 0 6px">B. Uji tinggalkan-satu-titik</h3>
 <div class="sc"><table><tr><th style="text-align:left">Metode</th><th>RMSE harian (mm) ↓</th><th>KGE ↑</th><th>|Bias maks. tahunan| (%) ↓</th><th>Jumlah peringkat</th></tr>
 ${U.B.map(r=>`<tr${U.bB&&r.m===U.bB.m?' style="font-weight:700"':''}><td style="text-align:left">${NM[r.m]}</td><td>${g(r.rmse,2)} <span class="sm">(${r.rk.rmse})</span></td><td>${g(r.kge,3)} <span class="sm">(${r.rk.kge})</span></td><td>${g(r.bam)} <span class="sm">(${r.rk.bam})</span></td><td><b>${r.sc}</b></td></tr>`).join('')}</table></div>
 <div class="sm mt">A: selisih terhadap sel grid; makin kecil makin dekat dengan rata-rata luas eksak. B: hujan harian tiap titik GPM ditebak dari titik lain (aritmetik = rata-rata titik lain, Thiessen = titik terdekat, isohyet = IDW pangkat ${g(PG.pw||2,1)}), menunjukkan seberapa baik metode titik mewakili tempat yang tidak teramati. Angka dalam kurung = peringkat (1 terbaik). </div><div class="sm">${U.cor?'GPM terkoreksi.':'GPM belum terkoreksi.'}</div>
 ${U.nP<4?'<div class="w mt">Titik GPM kurang dari 4, sehingga uji B lemah.</div>':''}<details class="nrc"><summary>Rincian</summary><div>Rujukan: Thiessen (1911); Chow dkk. (1988) Applied Hydrology bab 3.4; WMO-No. 168 (2009) bab 5; KGE: Gupta dkk. (2009). Sel grid dipakai sebagai acuan karena GPM IMERG adalah nilai rata-rata sel 0,1°, sehingga rata-rata berbobot luas sel yang jatuh di DAS adalah hujan wilayah yang sebenarnya dari data itu.</div></details></div>`;
 return h}
// siap(): hitung bila belum ada hasil untuk data sekarang (dipakai ekspor laporan dan Excel); hanya membaca data, tidak mengubah metode
function siap(){if(typeof PG==='undefined'||!PG.polys||!PG.polys.length)return null;const k=key();if(HWU.k===k&&HWU.res)return HWU.res;try{const r=hitung();HWU=r.err?{k,res:null,err:r.err}:{k,res:r,err:''}}catch(er){HWU={k,res:null,err:String(er.message||er)}}
 const b=$('hwbox');if(b)b.outerHTML=html();return HWU.res}
window.hwUjiHtml=html;window.HidroHW={hitung,key,siap,NM,get:()=>HWU.k===key()?HWU.res:null};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-hwuji],[data-hwpakai]');if(!t)return;
 if(t.dataset.hwpakai){const s=$('pgm');if(s){s.value=t.dataset.hwpakai;s.dispatchEvent(new Event('change',{bubbles:true}))}else{PG.method=t.dataset.hwpakai;if(PG.apply)pgApply();else pgRender()}setTimeout(()=>{const b=$('hwbox');b&&b.scrollIntoView({block:'start'})},300);return}
 t.disabled=true;t.textContent='Menghitung…';setTimeout(()=>{const k=key();try{const r=hitung();HWU=r.err?{k,res:null,err:r.err}:{k,res:r,err:''}}catch(er){HWU={k,res:null,err:String(er.message||er)}}
  const b=$('hwbox');if(b)b.outerHTML=html();const b2=$('hwbox');b2&&b2.scrollIntoView({block:'start',behavior:'smooth'})},30)});
})();
