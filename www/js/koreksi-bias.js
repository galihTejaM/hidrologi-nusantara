// Pecahan dari inti.js (perapian tahap E, isi tidak diubah): data GPM dan ground station, koreksi bias, quantile mapping, generator, probabilitas HHMT.
// Dimuat berurutan sebelum inti.js; semua nama tetap global seperti sebelumnya.
// ===== Data, rentang tahun, ground station, koreksi bias =====
const [sy0,sm0,sd0]=RAW.start.split('-').map(Number),T0=Date.UTC(sy0,sm0-1,sd0),DAY=864e5;
const mkSeries=o=>Object.entries(o).map(([k,a])=>({name:k.trim(),pts:a.map((v,i)=>[T0+i*DAY,v===null?NaN:v]).filter(p=>!isNaN(p[1]))}));
let GPMALL=mkSeries(RAW.gpm),GSALL=mkSeries(RAW.gs),SRC='GPM_mentah_dan_Ground_Station.xlsx (bawaan)',YR=[0,0],CF=null,BCMSG='',GA=null,GAk=null;
let PMPK=15,PMPM='full';
const BC={qmEkor:'p100',use:false,mode:'global',lag:0,nmin:30,skipdup:true,off:{},meth:'mae',ser:'harian',adv:false,edges:[2.5,5,10,15,20,40],fix:false,fk:[0,1,1.1,1.14,1.16,1.18,1.2],crit:'ex',z0:false,mono:true};
const FX=()=>BC.fix?BC.fk:null,BK=()=>BC.crit+(BC.z0?'z':'')+(BC.mono?'m':'');
const monthlyOn=()=>BC.mode==='global'?false:BC.mode==='monthly'&&BC.meth==='rasio';
const ymM=t=>{const z=Math.floor(t/864e5)+719468,era=Math.floor(z/146097),doe=z-era*146097,yoe=Math.floor((doe-Math.floor(doe/1460)+Math.floor(doe/36524)-Math.floor(doe/146096))/365),doy=doe-(365*yoe+Math.floor(yoe/4)-Math.floor(yoe/100)),mp=Math.floor((5*doy+2)/153);return mp<10?mp+2:mp-10},// bulan UTC 0–11 tanpa new Date (days-from-civil, Hinnant)
 moOf=ymM,thOf=t=>{const z=Math.floor(t/864e5)+719468,era=Math.floor(z/146097),doe=z-era*146097,yoe=Math.floor((doe-Math.floor(doe/1460)+Math.floor(doe/36524)-Math.floor(doe/146096))/365),doy=doe-(365*yoe+Math.floor(yoe/4)-Math.floor(yoe/100)),mp=Math.floor((5*doy+2)/153);return yoe+era*400+(mp>=10?1:0)};
// Tahun UTC. Deret harian dibaca berurutan, jadi batas tahun terakhir disimpan: hari di tahun yang sama tidak dihitung ulang.
let TH=NaN,TH0=1,TH1=0;
const yrOf=t=>{if(t>=TH0&&t<TH1)return TH;const y=thOf(t);if(y>=100){TH=y;TH0=Date.UTC(y,0,1);TH1=Date.UTC(y+1,0,1)}return y};
function yearsOf(S){let a=1e9,b=-1e9;S.forEach(s=>{if(s.pts.length){a=Math.min(a,yrOf(s.pts[0][0]));b=Math.max(b,yrOf(s.pts[s.pts.length-1][0]))}});return[a,b]}
const okCF=()=>BC.use&&CF&&!CF.err;
const binIdx=(v,e)=>{let i=0;while(i<e.length&&v>=e[i])i++;return i};
const kBin=v=>CF.bins.ks[binIdx(v,CF.bins.edges)];
const coefAt=t=>{if(BC.meth=='bin'&&CF&&CF.bins){const a=getA().get(t);if(a!==undefined)return kBin(a)}if(BC.meth=='qm'&&CF&&CF.qm){const a=getA().get(t);if(a!==undefined)return qmK(a)}return monthlyOn()?CF.month[moOf(t)]:CF.glob};
const methLbl=()=>BC.meth=='qm'?'quantile mapping empiris':BC.meth=='bin'?'tabel koefisien per interval hujan ('+(BC.fix?'manual':BC.crit=='ex'?'MAE peluang terlampaui':'MAE')+')':BC.meth=='mae'?'trial and error MAE':monthlyOn()?'rasio bulanan':'rasio tunggal';
// Hasil terakhir disimpan: beberapa kartu meminta deret yang sama (terkoreksi dan tidak). Kunci = data, bobot, koreksi bias, dan rentang tahun;
// GPMALL, CF, dan AW selalu diganti objek baru bila isinya berubah. Pemanggil menerima salinan, karena R baru menandai hujan berganti.
let CRS=[];
function computeR(fc){const cor=fc===undefined?okCF():(fc&&!!CF&&!CF.err),k=JSON.stringify([YR,cor,SRC,AWm,BC.mode,BC.meth,BC.fix]),a=[GPMALL,cor?CF:null,AW];
 let s=CRS.find(s=>s.k===k&&s.a.every((v,i)=>v===a[i]));if(!s){s={k,a,v:computeR0(cor)};CRS=[s,...CRS].slice(0,3)}return{...s.v}}
function computeR0(cor){const [y0,y1]=YR;
 const S=GPMALL.map(s=>({name:s.name,pts:s.pts.filter(p=>{const y=yrOf(p[0]);return y>=y0&&y<=y1}).map(p=>cor?[p[0],p[1]*coefAt(p[0])]:p)}));
 const res=analyze(S,SRC+' ('+y0+'–'+y1+')'+(AW?', hujan areal berbobot '+AWm:'')+(cor?', dikoreksi dengan koefisien '+(BC.meth=='bin'?'per interval hujan':monthlyOn()?'bulanan':'tunggal '+f(CF.glob,3)):''));if(!res.err)fillQ(res);return res}
function refreshAll(){const res=computeR();if(!res.err)R=res;render();calc();renderExp();renderBC();pgIkutHujan();return res}
function setYR(a,b){const old=YR;if(a>b){render();$('#yrmsg').innerHTML='<div class="er">Tahun awal tidak boleh lebih besar dari tahun akhir.</div>';return}
 YR=[a,b];bcCompute();const res=computeR();if(res.err){YR=old;bcCompute();render();$('#yrmsg').innerHTML='<div class="er">'+esc(res.err)+' Rentang dikembalikan ke '+old[0]+'–'+old[1]+'.</div>';return}refreshAll()}
function getA(){if(GAk!==GPMALL||GAw!==AW){GAw=AW;const m=new Map();GPMALL.forEach(s=>{const w=wOf(s.name);if(w>0)s.pts.forEach(([t,v])=>{if(isNaN(v))return;const e=m.get(t);if(e){e[0]+=v*w;e[1]+=w}else m.set(t,[v*w,w])})});GA=new Map();m.forEach((e,t)=>GA.set(t,e[0]/e[1]));GAk=GPMALL}return GA}
function dupInfo(s){if(s._d)return s._d;const by={};s.pts.forEach(([t,v])=>{if(isNaN(v))return;const d=new Date(t),y=d.getUTCFullYear(),k=d.getUTCMonth()*100+d.getUTCDate();(by[y]=by[y]||{})[k]=v});
 const ys=Object.keys(by).map(Number),bad=new Set(),pairs=[];for(let i=0;i<ys.length;i++)for(let j=i+1;j<ys.length;j++){const a=by[ys[i]],b=by[ys[j]];let n=0,same=0,nz=0;for(const k in a)if(k in b){n++;if(Math.abs(a[k]-b[k])<1e-9){same++;if(a[k]>0)nz++}}if(n>=300&&same/n>0.95&&nz/n>0.15){bad.add(ys[i]);bad.add(ys[j]);pairs.push([ys[i],ys[j]])}}
 return s._d={bad,pairs}}
function stValid(s){const [y0,y1]=YR,d=dupInfo(s);return s.pts.filter(([t,v])=>{if(isNaN(v)||v<0)return false;const y=yrOf(t);return y>=y0&&y<=y1&&!(BC.skipdup&&d.bad.has(y))})}
let PAIRC=null;// cache sementara selama bcCmpRows (pasangan hari tidak bergantung pada metode koreksi)
function pairs(list,lag){lag=lag===undefined?BC.lag:lag;if(PAIRC){const ck=list.map(s=>s.name).join('\u0001')+'|'+lag,hit=PAIRC.get(ck);if(hit)return hit;const r=pairs0(list,lag);PAIRC.set(ck,r);return r}return pairs0(list,lag)}
function pairs0(list,lag){const A=getA(),m=new Map();list.forEach(s=>stValid(s).forEach(([t,v])=>{const e=m.get(t);if(e){e[0]+=v;e[1]++}else m.set(t,[v,1])}));
 const out={t:[],o:[],g:[]};[...m.keys()].sort((a,b)=>a-b).forEach(t=>{const g=A.get(t+lag*DAY);if(g!==undefined){const e=m.get(t);out.t.push(t);out.o.push(e[0]/e[1]);out.g.push(g)}});return out}
// Modul 1 BTB 2022 subbab 4.1: seleksi stasiun dari korelasi hujan bulanan stasiun vs satelit (r > 0,6; Mamenun dkk., 2014).
// Bulan dipakai bila ≥ 90% harinya berpasangan; jumlah bulanan dihitung dari hari berpasangan saja.
function rBul(p){const M=new Map();for(let i=0;i<p.t.length;i++){const d=new Date(p.t[i]),k=d.getUTCFullYear()*12+d.getUTCMonth();let e=M.get(k);if(!e){e=[0,0,0,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()];M.set(k,e)}e[0]+=p.o[i];e[1]+=p.g[i];e[2]++}
 const L=[...M.values()].filter(e=>e[2]>=0.9*e[3]),n=L.length;if(n<6)return{n,r:NaN};const mo=L.reduce((a,e)=>a+e[0],0)/n,mg=L.reduce((a,e)=>a+e[1],0)/n;let c=0,vo=0,vg=0;L.forEach(e=>{c+=(e[0]-mo)*(e[1]-mg);vo+=(e[0]-mo)**2;vg+=(e[1]-mg)**2});return{n,r:vo>0&&vg>0?c/Math.sqrt(vo*vg):NaN}}
function met(p){const n=p.o.length;if(n<10)return null;let so=0,sg=0;for(let i=0;i<n;i++){so+=p.o[i];sg+=p.g[i]}const mo=so/n,mg=sg/n;let vo=0,vg=0,cv=0,se=0,H=0,M=0,F=0;
 for(let i=0;i<n;i++){const o=p.o[i],g=p.g[i];vo+=(o-mo)**2;vg+=(g-mg)**2;cv+=(o-mo)*(g-mg);se+=(g-o)**2;const a=o>=1,b=g>=1;if(a&&b)H++;else if(a)M++;else if(b)F++}
 const r=cv/Math.sqrt(vo*vg),so_=Math.sqrt(vo/n),sg_=Math.sqrt(vg/n);
 return{n,so,sg,coef:so/sg,r,rmse:Math.sqrt(se/n),pb:(sg-so)/so*100,kge:1-Math.sqrt((r-1)**2+(sg_/so_-1)**2+(mg/mo-1)**2),pod:H/((H+M)||1),far:F/((H+F)||1),csi:H/((H+M+F)||1)}}
function monthlyCoef(p,from,to,glob){const mo=Array(12).fill(0),mg=Array(12).fill(0),mn=Array(12).fill(0);for(let i=from;i<to;i++){const m=moOf(p.t[i]);mo[m]+=p.o[i];mg[m]+=p.g[i];mn[m]++}return{month:mo.map((v,m)=>mn[m]>=BC.nmin&&mg[m]>0?v/mg[m]:glob),mn}}
const cle=(a,x)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m]<=x)l=m+1;else h=m}return l};
function sub(p,a,b){return{t:p.t.slice(a,b),o:p.o.slice(a,b),g:p.g.slice(a,b)}}
function ratioOf(p){let a=0,b=0;for(let i=0;i<p.o.length;i++){a+=p.o[i];b+=p.g[i]}return b>0?a/b:1}
// Deret yang dibandingkan pada trial and error: semua hari, atau maksimum tahunan (tahun dengan >=250 hari berpasangan)
function serOf(p){if(BC.ser!='amax')return{o:p.o,g:p.g,nu:'hari'};const by=new Map();for(let i=0;i<p.o.length;i++){const y=yrOf(p.t[i]);let e=by.get(y);if(!e){e={o:0,g:0,n:0};by.set(y,e)}e.n++;if(p.o[i]>e.o)e.o=p.o[i];if(p.g[i]>e.g)e.g=p.g[i]}
 const o=[],g=[];by.forEach(e=>{if(e.n>=250){o.push(e.o);g.push(e.g)}});return{o,g,nu:'tahun'}}
// MAE selisih probabilitas non-lampau (Weibull, i/(n+1)) pada kedalaman hujan yang sama; GPM dikalikan k
function maeAt(s,k){const n=s.o.length;if(n<5)return NaN;const so=Float64Array.from(s.o).sort(),sg=Float64Array.from(s.g).sort();let a=0,c=0;for(let j=0;j<n;j++)if(so[j]>=1){a+=Math.abs(cle(so,so[j])-cle(sg,so[j]/k));c++}return c?a/c/(n+1):NaN}
function maeCurve(s){const n=s.o.length;if(n<5)return null;const so=Float64Array.from(s.o).sort(),sg=Float64Array.from(s.g).sort(),Po=new Float64Array(n);let j0=0;for(let i=0;i<n;i++)Po[i]=cle(so,so[i]);while(j0<n&&so[j0]<1)j0++;if(n-j0<5)return null;
 const ks=[],ms=[];let bi=0;for(let i=30;i<=300;i++){const k=i/100;let a=0,q=0;for(let j=j0;j<n;j++){const x=so[j]/k;while(q<n&&sg[q]<=x)q++;a+=Math.abs(Po[j]-q)}a=a/(n-j0)/(n+1);ks.push(k);ms.push(a);if(a<ms[bi])bi=ks.length-1}
 return{ks,ms,k:ks[bi],m:ms[bi],m1:ms[70],n:n-j0,nu:s.nu,edge:bi==0||bi==ks.length-1}}
const MINB=20;
function fitBins(p,edges,step,fix,crit,z0,mono){const n=p.o.length,nb=edges.length+1,so=Float64Array.from(p.o).sort(),Po=new Int32Array(n);for(let i=0;i<n;i++)Po[i]=cle(so,so[i]);let j0=0;while(j0<n&&so[j0]<1)j0++;
 const idx=p.g.map(v=>binIdx(v,edges)),cnt=Array(nb).fill(0),sO=Array(nb).fill(0),sG=Array(nb).fill(0);idx.forEach((b,i)=>{cnt[b]++;sO[b]+=p.o[i];sG[b]+=p.g[i]});
 const base=ratioOf(p),g2=new Float64Array(n),evW=kk=>{for(let i=0;i<n;i++)g2[i]=p.g[i]*kk[idx[i]];g2.sort();let a=0;for(let j=j0;j<n;j++)a+=Math.abs(Po[j]-cle(g2,so[j]));return a/(n-j0)/(n+1)},
 eo=crit=='ex'?(EXST=exSt(p.o,p.g),excv(p.o)):null,hc=new Float64Array(62),evE=kk=>{hc.fill(0);for(let i=0;i<n;i++){const v=p.g[i]*kk[idx[i]],j=v<=0?0:Math.ceil(v/EXST-1e-12);hc[j>61?61:j]++}let c=0,a=0;for(let j=0;j<=60;j++){c+=hc[j];a+=Math.abs((1-c/n)-eo[j])}return a/61},ev=crit=='ex'?evE:evW;
 const ks=Array(nb).fill(base),N=Math.round(2/step);
 if(fix)for(let b=0;b<nb;b++)ks[b]=fix[Math.min(b,fix.length-1)];
 if(!fix&&z0)ks[0]=0;
 const k0=crit=='ex'?0:.4;
 for(let pass=0;pass<(fix?0:crit=='ex'?3:2);pass++)for(let b=0;b<nb;b++){if(cnt[b]<MINB||(z0&&b==0))continue;let bk=ks[b],bm=Infinity;const lo=mono?(b>0?ks[b-1]:0):0,hi=mono?(b<nb-1?Math.min(ks[b+1],2.4):2.4):9;for(let i=0;i<=N;i++){const k=Math.round((k0+i*step)*1000)/1000;if(mono&&(k<lo-1e-9||k>hi+1e-9))continue;ks[b]=k;const m=ev(ks);if(m<bm-1e-15){bm=m;bk=k}}ks[b]=bk}
 if(!fix)for(let b=0;b<nb;b++)if(cnt[b]<MINB&&!(z0&&b==0))ks[b]=b>0?ks[b-1]:base;
 let a=0,c=0;idx.forEach((b,i)=>{a+=p.g[i]*ks[b];c+=p.g[i]});
 return{fix:!!fix,crit:crit||'mae',z0:!!z0,edges:edges.slice(),ks,cnt,ro:sO.map((v,b)=>sG[b]>0?v/sG[b]:NaN),mae:ev(ks),mae1:ev(Array(nb).fill(1)),maeR:ev(Array(nb).fill(base)),eff:c>0?a/c:1,base,n:n-j0}}
function crossValBins(p){const n=p.o.length,h=Math.floor(n/2);if(h<60)return null;const p1=sub(p,0,h),f1=fitBins(p1,BC.edges,.04,FX(),BC.crit,BC.z0,BC.mono),f2=fitBins(sub(p,h,n),BC.edges,.04,FX(),BC.crit,BC.z0,BC.mono);
 let so2=0,sg2=0,sgB=0,eB=0,eG=0;for(let i=h;i<n;i++){const o=p.o[i],g=p.g[i],gk=g*f1.ks[binIdx(g,f1.edges)];so2+=o;sg2+=g;sgB+=gk;eB+=(g-o)**2;eG+=(gk-o)**2}const n2=n-h,pbT=(sgB-so2)/so2*100,rT=Math.sqrt(eG/n2);
 return{n1:h,n2,g1:f1.eff,g2:f2.eff,pbB:(sg2-so2)/so2*100,pbG:pbT,pbM:pbT,rB:Math.sqrt(eB/n2),rG:rT,rM:rT}}
let BCK={k:''};
function kOf(p){const r=ratioOf(p);if(BC.meth!='mae')return r;const m=maeCurve(serOf(p));return m?m.k:r}
function crossVal(p){const n=p.o.length,h=Math.floor(n/2);if(h<60)return null;const p1=sub(p,0,h),p2=sub(p,h,n),g1=kOf(p1),g2=kOf(p2),mc=monthlyCoef(p,0,h,ratioOf(p1));
 let so2=0,sg2=0,sgM=0,eB=0,eG=0,eM=0;for(let i=h;i<n;i++){const o=p.o[i],g=p.g[i],cm=mc.month[moOf(p.t[i])];so2+=o;sg2+=g;sgM+=g*cm;eB+=(g-o)**2;eG+=(g*g1-o)**2;eM+=(g*cm-o)**2}const n2=n-h;
 return{n1:h,n2,g1,g2,pbB:(sg2-so2)/so2*100,pbG:(sg2*g1-so2)/so2*100,pbM:(sgM-so2)/so2*100,rB:Math.sqrt(eB/n2),rG:Math.sqrt(eG/n2),rM:Math.sqrt(eM/n2)}}
// Validitas data terkoreksi
const VAL={n:1095,pb:10,pbcv:15,kge:.5,r:.5,stab:25};
function corP(p){return{t:p.t,o:p.o,g:p.g.map((v,i)=>BC.meth=='bin'&&CF.bins?v*kBin(v):v*coefAt(p.t[i]))}}
const stat=(rows)=>{const fl=rows.filter(x=>x[3]===false).length;return fl==0?'VALID':fl<=2?'VALID BERSYARAT':'TIDAK VALID'};
function validity(){if(!CF||CF.err)return null;const sel=GSALL.filter(s=>!BC.off[s.name]),p=pairs(sel),pc=corP(p),m0=CF.m,m1=met(pc),c=CF.cv;if(!m1)return null;
 const cvpb=c?((monthlyOn())?c.pbM:c.pbG):NaN,stab=c?Math.abs(c.g1-c.g2)/((c.g1+c.g2)/2)*100:NaN,e0=maeAt(serOf(p),1),e1=maeAt(serOf(pc),1);
 const ck=(v,fn)=>isFinite(v)?fn(v):null;
 const sts=sel.map(s=>{const q=pairs([s]),mm=met(corP(q));if(!mm)return{nm:s.name,n:q.o.length,st:'DATA KURANG'};const okp=Math.abs(mm.pb)<=VAL.pbcv,okk=mm.kge>=VAL.kge;return{nm:s.name,n:mm.n,pb:mm.pb,r:mm.r,kge:mm.kge,st:okp&&okk?'VALID':okp?'VALID BERSYARAT':'TIDAK VALID'}}),nbad=sts.filter(x=>x.st=='TIDAK VALID').length;
 const rows=[['Panjang data berpasangan (hari)',CF.n,'≥ '+VAL.n,CF.n>=VAL.n],
 ['|PBIAS| setelah koreksi (%)',Math.abs(m1.pb),'≤ '+VAL.pb,Math.abs(m1.pb)<=VAL.pb],
 ['|PBIAS| periode uji validasi silang (%)',Math.abs(cvpb),'≤ '+VAL.pbcv,ck(cvpb,v=>Math.abs(v)<=VAL.pbcv)],
 ['KGE setelah koreksi',m1.kge,'≥ '+VAL.kge,m1.kge>=VAL.kge],
 ['Korelasi harian r (tidak berubah oleh koreksi pengali)',m0.r,'≥ '+VAL.r,m0.r>=VAL.r],
 ['Beda koefisien paruh data pertama dan kedua (%)',stab,'≤ '+VAL.stab,ck(stab,v=>v<=VAL.stab)],
 ['MAE probabilitas ('+serOf(p).nu+') turun setelah koreksi',e1,'≤ '+(isFinite(e0)?f(e0,4)+' (tanpa koreksi)':'-'),ck(e1,v=>isFinite(e0)&&v<=e0+1e-12)],
 ['Jumlah stasiun berstatus TIDAK VALID',nbad,'0',nbad==0]];
 return{rows,st:stat(rows),sts,m1,e0,e1}}
const BCMS=[['rasio','global','harian','Rasio total, tunggal','koefisien = Σ stasiun ÷ Σ GPM (hari berpasangan)'],['rasio','monthly','harian','Rasio total, bulanan','12 koefisien rasio, satu per bulan'],['mae','global','harian','Trial and error MAE, semua hari','k 0,30–3,00 dengan MAE probabilitas terkecil (deret harian)'],['mae','global','amax','Trial and error MAE, maksimum tahunan','k dengan MAE terkecil pada deret maksimum tahunan'],['bin','global','harian','Per interval hujan','faktor berbeda tiap rentang hujan harian'],['qm','global','harian','Quantile mapping empiris','memetakan kuantil GPM ke kuantil stasiun; tepat untuk ekstrem']];
let BCMC={k:'',rows:null};
function bcCmpRows(){const key=JSON.stringify([GSALL.length,GSALL.filter(x=>!BC.off[x.name]).map(x=>x.name),YR,BC.qmEkor,BC.lag,BC.skipdup,BC.edges,BC.fix,BC.fk,BC.crit,BC.z0,BC.mono,BC.nmin,AW?AWm:0]);if(BCMC.k===key&&BCMC.rows)return BCMC.rows;
 const keep={meth:BC.meth,mode:BC.mode,ser:BC.ser},rows=[];PAIRC=new Map();
 try{for(const [m,mode,ser,nm,pr] of BCMS){BC.meth=m;BC.mode=mode;BC.ser=ser;let r={m,mode,ser,nm,pr};try{bcCompute();if(CF&&!CF.err){const v=validity();r.k=CF.glob;if(v){r.st=v.st;r.pb=v.m1.pb;r.kge=v.m1.kge;r.e1=v.e1;r.fail=v.rows.filter(x=>x[3]===false).map(x=>x[0]);r.nf=r.fail.length}}else r.err=CF&&CF.err}catch(err){r.err=String(err.message||err)}rows.push(r)}}finally{PAIRC=null}
 Object.assign(BC,keep);bcCompute();BCMC={k:key,rows};return rows}
function bcCmpHtml(){let R0;try{R0=bcCmpRows()}catch(_){return ''}const cur=r=>r.m===BC.meth&&(r.m!=='rasio'||r.mode===(monthlyOn()?'monthly':'global'))&&(r.m!=='mae'||r.ser===BC.ser),rank={'VALID':0,'VALID BERSYARAT':1,'TIDAK VALID':2},best=[...R0].filter(r=>r.st).sort((a,b)=>rank[a.st]-rank[b.st]||a.nf-b.nf||(a.e1-b.e1))[0];
 return `<h3 style="font-size:15px;margin:16px 0 6px">Perbandingan metode dan status validitas</h3><div class="sc"><table><tr><th style="text-align:left">Metode dan prinsip</th><th>Koefisien efektif</th><th>PBIAS (%)</th><th>KGE</th><th>MAE peluang</th><th style="text-align:left">Status validitas</th><th></th></tr>
 ${R0.map(r=>`<tr${cur(r)?' style="background:var(--sf2,rgba(37,99,235,.08));font-weight:700"':''}><td style="text-align:left;white-space:normal;min-width:200px">${r.nm}${r===best?' <span class="sm" style="color:var(--c3)">(terbaik)</span>':''}<div class="sm" style="font-weight:400">${r.pr}</div></td><td>${r.err?'-':f(r.k,3)}</td><td>${isFinite(r.pb)?f(r.pb,1):'-'}</td><td>${isFinite(r.kge)?f(r.kge,3):'-'}</td><td>${isFinite(r.e1)?f(r.e1,4):'-'}</td><td style="text-align:left;white-space:normal;min-width:220px"><b style="color:${VC(r.st||'TIDAK VALID')}">${r.st||'TIDAK DAPAT DIHITUNG'}</b><div class="sm" style="font-weight:400">${r.err?esc(r.err):r.nf?'Belum terpenuhi: '+r.fail.join('; '):'Semua kriteria terpenuhi'}</div></td><td>${cur(r)?'<span class="appl">Dipakai</span>':`<button type="button" class="btn" data-bcmeth="${r.m}|${r.mode}|${r.ser}" style="padding:4px 10px">Pakai</button>`}</td></tr>`).join('')}</table></div>
 <div class="sm">Status memakai kriteria yang sama dengan 2.7: VALID bila semua kriteria terpenuhi, VALID BERSYARAT bila 1–2 kriteria tidak terpenuhi, TIDAK VALID bila lebih dari 2. "Terbaik" = status paling baik, lalu kriteria gagal paling sedikit, lalu MAE probabilitas terkecil. Validasi silang (PBIAS periode uji) memakai koefisien tunggal dari paruh data pertama, kecuali metode per interval.</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bcmeth]');if(!b)return;const [m,mode,ser]=b.dataset.bcmeth.split('|');BC.meth=m;BC.mode=mode;BC.ser=ser;bcCompute();refreshAll()});
function cmp(){if(!CF||CF.err)return null;const rw=computeR(false),cr=computeR(true);return rw.err||cr.err?null:{rw,cr}}
function daily(){const A=getA(),[y0,y1]=YR,sel=new Set(GSALL.filter(s=>!BC.off[s.name]).map(s=>s.name)),cor=CF&&!CF.err,gm=GPMALL.map(s=>new Map(s.pts)),sm=GSALL.map(s=>new Map(stValid(s)));
 const hd=['Tanggal',...GPMALL.map(s=>s.name+' sebelum terkoreksi (mm)'),'GPM areal sebelum terkoreksi (mm)','GPM areal terkoreksi (mm)','Rata-rata stasiun terpilih (mm)',...GSALL.map(s=>s.name+' (mm)')],out=[hd];
 [...A.keys()].sort((a,b)=>a-b).forEach(t=>{const y=yrOf(t);if(y<y0||y>y1)return;let s=0,n=0;sm.forEach((m,i)=>{if(sel.has(GSALL[i].name)&&m.has(t)){s+=m.get(t);n++}});
  out.push([new Date(t).toISOString().slice(0,10),...gm.map(m=>m.has(t)?m.get(t):null),A.get(t),cor?A.get(t)*coefAt(t):null,n?s/n:null,...sm.map(m=>m.has(t)?m.get(t):null)])});return out}
// ===== Quantile mapping empiris =====
const QMP=[0,.5,.6,.7,.8,.85,.9,.92,.94,.95,.96,.97,.98,.985,.99,.993,.995,.997,.998,.999,1];
// Pilihan batas ekor atas quantile mapping (persentil). Nilai lama 'p100'/'p95' tetap berlaku.
const EKP={p100:1,p999:.999,p998:.998,p995:.995,p99:.99,p98:.98,p97:.97,p96:.96,p95:.95};
const ekPs=k=>{const v=Math.round((EKP[k]||1)*1000);return f(v/10,v%10?1:0)},ekLbl=k=>'P'+ekPs(k),ekKey=v=>EKP[v]!==undefined?v:'p100';
function qmFit(p,pmx){const g=[...p.g].sort((a,b)=>a-b),o=[...p.o].sort((a,b)=>a-b),n=g.length,q=(a,pp)=>{const h=(n-1)*pp,i=Math.floor(h);return a[i]+(a[Math.min(i+1,n-1)]-a[i])*(h-i)};
 // Batas ekor (BC.qmEkor, lihat EKP): 'p100' = kurva sampai kuantil tertinggi, di atasnya rasio maks stasiun ÷ maks GPM (cara lama);
 // 'p95'…'p999' = kurva sampai persentil itu, di atasnya rasio tetap Q_stasiun,P ÷ Q_GPM,P agar hujan ekstrem tidak terpotong oleh maks stasiun yang pendek.
 // pmx boleh diberikan langsung (dipakai Uji batas ekor); bila tidak, diambil dari BC.qmEkor.
 if(pmx===undefined)pmx=EKP[ekKey(BC.qmEkor)];let N=QMP.filter(pp=>pp<=pmx+1e-9).map(pp=>[pp,q(g,pp),q(o,pp)]);const U=[[0,0,0]];N.forEach(r=>{if(r[1]>U[U.length-1][1]+1e-9)U.push(r);else if(r[1]<=1e-9)U[0]=[r[0],0,0]});for(let i=1;i<U.length;i++)U[i][2]=Math.max(U[i][2],U[i-1][2]);
 const top=U[U.length-1],rt=top[1]>0?top[2]/top[1]:1,fx=v=>{if(v<=0)return 0;if(v>=top[1])return v*rt;let i=1;while(i<U.length&&U[i][1]<v)i++;const a=U[i-1],b=U[i];return a[2]+(b[2]-a[2])*(v-a[1])/(b[1]-a[1])};
 let sf=0,sg=0;p.g.forEach(v=>{sf+=fx(v);sg+=v});return{nodes:U,fx,eff:sg>0?sf/sg:1,rt,n,ekor:Object.keys(EKP).find(k=>Math.abs(EKP[k]-pmx)<1e-9)||'p100'}}
// ===== Uji batas ekor quantile mapping (pilih P dari data) =====
// Tiap batas ekor diuji dengan validasi silang tinggalkan-satu-tahun: fungsi QM dibuat dari tahun lain, lalu hujan maksimum
// tahunan GPM terkoreksi pada tahun yang disisihkan dibandingkan dengan maksimum stasiun (hari berpasangan).
// R100/R2 memakai Gumbel momen yang sama dengan fillQ() (α = 0,78 s). Karena fungsi QM naik monoton dan koreksi QM sama untuk semua
// titik GPM pada hari yang sama, maks tahunan areal terkoreksi = fx(maks tahunan areal GPM), jadi tidak perlu computeR.
let QMU={k:'',rows:null};
function qmUjiKey(){return JSON.stringify([GSALL.length,GSALL.filter(x=>!BC.off[x.name]).map(x=>x.name),YR,BC.lag,BC.skipdup,AW?AWm:0])}
function qmUji(){const sel=GSALL.filter(s=>!BC.off[s.name]);if(!sel.length||!GPMALL.length)return null;const p=pairs(sel),n=p.o.length;if(n<30)return null;
 const yr=p.t.map(yrOf),cnt={},amO={};yr.forEach((y,i)=>{cnt[y]=(cnt[y]||0)+1;amO[y]=Math.max(amO[y]||0,p.o[i])});
 const yt=Object.keys(cnt).map(Number).filter(y=>cnt[y]>=300).sort((a,b)=>a-b);
 const [y0,y1]=YR,amA={};getA().forEach((v,t)=>{const y=yrOf(t);if(y<y0||y>y1||!(v>=0))return;if(!(y in amA)||v>amA[y])amA[y]=v});const yA=Object.keys(amA).map(Number);
 const gum=(x,T)=>{const k=x.length;if(k<3)return NaN;const mu=x.reduce((a,b)=>a+b,0)/k,sd=Math.sqrt(x.reduce((a,b)=>a+(b-mu)**2,0)/(k-1)),al=0.78*sd;return Math.round((mu-0.5772*al-al*Math.log(-Math.log(1-1/T)))*10)/10};// sama dengan fillQ()
 const rr=fn=>{const x=yA.map(y=>Math.round(fn(amA[y])*100)/100);// dibulatkan 0,01 mm seperti analyze()
 return{r100:gum(x,100),r2:gum(x,2)}};
 const part=f2=>{const o={t:[],o:[],g:[]};for(let i=0;i<n;i++)if(f2(yr[i])){o.t.push(p.t[i]);o.o.push(p.o[i]);o.g.push(p.g[i])}return o};
 const folds=yt.map(Y=>({Y,tr:part(y=>y!==Y),te:part(y=>y===Y)})).filter(F=>F.tr.o.length>=30);
 const st=yt.map(y=>amO[y]),stR={r100:gum(st,100),r2:gum(st,2)};
 const rows=Object.keys(EKP).map(k=>{const P=EKP[k],F=qmFit(p,P),a=rr(F.fx);let se=0,be=0,m=0;const r100=[];
  folds.forEach(({tr,te})=>{const g=qmFit(tr,P);let mc=0,mo=0;te.g.forEach((v,i)=>{mc=Math.max(mc,g.fx(v));mo=Math.max(mo,te.o[i])});se+=(mc-mo)**2;be+=mc-mo;m++;r100.push(rr(g.fx).r100)});
  return{k,rt:F.rt,r100:a.r100,r2:a.r2,rs:a.r100/a.r2,rmse:m?Math.sqrt(se/m):NaN,bias:m?be/m:NaN,lo:r100.length?Math.min(...r100):NaN,hi:r100.length?Math.max(...r100):NaN}});
 // Rekomendasi: galat maks tahunan terkecil di antara batas yang R100-nya tidak lebih dari 10% di bawah R100 stasiun.
 const okR=r=>!(stR.r100>0)||r.r100>=0.9*stR.r100,cand=rows.filter(r=>okR(r)&&isFinite(r.rmse));
 const best=cand.length?cand.reduce((a,b)=>b.rmse<a.rmse?b:a):rows.reduce((a,b)=>b.r100>a.r100?b:a);
 return{rows,st:stR,ny:folds.length,best:best.k,low:!cand.length,okR}}
function qmUjiHtml(){const U=QMU.k===qmUjiKey()?QMU.rows:null,g=(v,d=1)=>isFinite(v)?f(v,d):'-';
 const btn=`<div class="mt"><button type="button" class="btn" data-qmuji>${U?'Uji ulang batas ekor':'Uji batas ekor'}</button> <span class="sm">Membandingkan P100 sampai P95 dengan data stasiun Anda, lalu menyarankan satu.</span></div>`;
 if(!U)return QMU.err?btn+`<div class="er mt">${esc(QMU.err)}</div>`:btn;
 const cur=ekKey(BC.qmEkor);
 return btn+`<div class="sc mt"><table><tr><th style="text-align:left">Batas ekor</th><th>Faktor di atas batas</th><th>R100 (mm)</th><th>R100 ÷ R2</th><th>Galat maks tahunan, RMSE (mm)</th><th>Bias maks tahunan (mm)</th><th>R100 uji silang (mm)</th><th></th></tr>
 ${U.rows.map(r=>`<tr${r.k===cur?' style="background:var(--sf2,rgba(37,99,235,.08));font-weight:700"':''}><td style="text-align:left">${ekLbl(r.k)}${r.k===U.best?' <span class="sm" style="color:var(--c3)">(disarankan)</span>':''}</td><td>${g(r.rt,3)}</td><td${U.okR(r)?'':' style="color:var(--c2)"'}>${g(r.r100)}</td><td>${g(r.rs,2)}</td><td>${g(r.rmse)}</td><td>${g(r.bias)}</td><td>${g(r.lo)} – ${g(r.hi)}</td><td>${r.k===cur?'<span class="appl">Dipakai</span>':`<button type="button" class="btn" data-qmek="${r.k}" style="padding:4px 10px">Pakai</button>`}</td></tr>`).join('')}
 <tr><td style="text-align:left">Stasiun langsung (pembanding)</td><td>-</td><td>${g(U.st.r100)}</td><td>${g(U.st.r100/U.st.r2,2)}</td><td>-</td><td>-</td><td>-</td><td></td></tr></table></div>
 <div class="sm">Uji silang: tiap tahun (${f(U.ny,0)} tahun) disisihkan bergantian, fungsi dibuat dari tahun lain, lalu maks tahunan GPM terkoreksi dibandingkan dengan maks stasiun. Disarankan: RMSE terkecil dengan R100 tidak lebih dari 10% di bawah R100 stasiun (angka merah).</div>
 ${U.ny<10?`<div class="w mt">Data berpasangan hanya ${f(U.ny,0)} tahun penuh, jadi hasil uji ini lemah. Pertimbangkan juga R100 stasiun di sekitar DAS.</div>`:''}${U.low?'<div class="w mt">Semua batas memberi R100 lebih dari 10% di bawah R100 stasiun; yang disarankan adalah R100 terbesar.</div>':''}`}
function qmBuka(){const d=document.getElementById('qmbox');if(d){d.open=true}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-qmuji],[data-qmek]');if(!t)return;
 if(t.dataset.qmek){BC.qmEkor=ekKey(t.dataset.qmek);bcCompute();refreshAll();qmBuka();return}
 t.disabled=true;t.textContent='Menghitung…';setTimeout(()=>{const k=qmUjiKey();try{const r=qmUji();QMU=r?{k,rows:r}:{k:'',rows:null,err:'Hari berpasangan stasiun dan GPM terlalu sedikit untuk uji batas ekor.'}}catch(er){QMU={k:'',rows:null,err:String(er.message||er)}}renderBC();qmBuka();const d=document.getElementById('qmbox');d&&d.querySelector('[data-qmuji]')&&d.querySelector('[data-qmuji]').scrollIntoView({block:'start',behavior:'smooth'})},30)});
function qmK(v){const Q=CF&&CF.qm;if(!Q||!(v>0))return 1;return Q.fx(v)/v}
function qmHtml(){if(BC.meth!=='qm'||!CF||!CF.qm)return '';const Q=CF.qm,g=(v,d=2)=>isFinite(v)?f(v,d):'-';
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Quantile mapping empiris</h2><div class="sub">Fungsi koreksi memetakan kuantil hujan GPM areal harian ke kuantil hujan stasiun pada peluang yang sama: x′ = F<sub>stasiun</sub><sup>−1</sup>(F<sub>GPM</sub>(x)) (Panofsky &amp; Brier, 1968; Gudmundsson dkk., 2012). Di atas ${Q.ekor==='p100'?'kuantil tertinggi':'persentil '+ekPs(Q.ekor)} dipakai rasio tetap ${g(Q.rt,3)}. Fungsi dibuat dari ${f(Q.n,0)} hari berpasangan.</div>
 <div class="g"><div class="fld"><label for="bcqmekor">Batas ekor atas</label><select id="bcqmekor">${Object.keys(EKP).map(k=>`<option value="${k}"${Q.ekor===k?' selected':''}>${k==='p100'?'Persentil 100: sampai kuantil tertinggi':`Persentil ${ekPs(k)}: rasio tetap di atasnya`}</option>`).join('')}</select><small>Tidak yakin? Tekan Uji batas ekor di bawah.</small></div></div>
 ${qmUjiHtml()}
 <div class="sc"><table><tr><th>Peluang tak terlampaui</th><th>Kuantil GPM (mm)</th><th>Kuantil stasiun (mm)</th><th>Faktor (stasiun ÷ GPM)</th></tr>${Q.nodes.filter(r=>r[1]>0).map(r=>`<tr><td>${g(r[0]*100,1)}%</td><td>${g(r[1])}</td><td>${g(r[2])}</td><td><b>${g(r[2]/r[1],3)}</b></td></tr>`).join('')}</table></div>
 <div class="k mt"><div><b>${g(Q.eff,3)}</b><span>koefisien efektif (Σ terkoreksi ÷ Σ GPM)</span></div><div><b>${g(Q.rt,3)}</b><span>faktor di ekor atas</span></div></div>
 <div class="nt">Kuantil tertinggi bersandar pada sedikit data; periksa validasi silang dan perbandingan hujan maksimum tahunan.</div></div>`}

function bcCompute(){const sel=GSALL.filter(s=>!BC.off[s.name]);if(!sel.length||!GPMALL.length){CF=null;return}
 const p=pairs(sel),n=p.o.length;if(n<30){CF={err:'Hari berpasangan stasiun dan GPM hanya '+n+' (minimal 30). Periksa rentang tahun, pilihan stasiun, atau lag.',n};return}
 let so=0,sg=0;for(let i=0;i<n;i++){so+=p.o[i];sg+=p.g[i]}const glob=so/sg,mc=monthlyCoef(p,0,n,glob);
 const lr=[-1,0,1].map(l=>{const m=met(pairs(sel,l));return m?m.r:NaN});
 const mae=maeCurve(serOf(p));let bins=null;if(BC.meth=='bin'){const key=sel.map(s=>s.name).join('|')+'|'+YR+'|'+BC.lag+'|'+BC.skipdup+'|'+BC.edges+'|'+(BC.fix?BC.fk.join():'a')+BK()+'|'+n+'|'+so.toFixed(3);if(BCK.k!==key)BCK={k:key,bins:fitBins(p,BC.edges,BC.crit=='ex'?.02:.02,FX(),BC.crit,BC.z0,BC.mono),cv:crossValBins(p)};bins=BCK.bins}
 CF={light:lightSug(p),n,so,sg,bins,glob:bins?bins.eff:BC.meth=='qm'?qmFit(p).eff:BC.meth=='mae'&&mae?mae.k:glob,qm:BC.meth=='qm'?qmFit(p):null,ratio:glob,mae,maeFail:BC.meth=='mae'&&!mae,month:mc.month,mn:mc.mn,m:met(p),lr,cv:bins?BCK.cv:crossVal(p),sel:sel.map(s=>s.name)}}
function effect(){const A=getA(),[y0,y1]=YR;let a=0,b=0,n=0;A.forEach((v,t)=>{const y=yrOf(t);if(y>=y0&&y<=y1){a+=v;b+=v*coefAt(t);n++}});const yrs=n/365.25;return{raw:a/yrs,cor:b/yrs}}
function stRows(){return GSALL.map(s=>{const v=stValid(s),pp=pairs([s]),m=met(pp),rb=rBul(pp),d=dupInfo(s);return{rb,nm:s.name,a:s.pts.length?new Date(s.pts[0][0]).toISOString().slice(0,7):'-',b:s.pts.length?new Date(s.pts[s.pts.length-1][0]).toISOString().slice(0,7):'-',n:v.length,dup:[...d.bad].sort(),m}})}
const MONS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const VC=s=>s=='VALID'?'var(--c3)':s=='VALID BERSYARAT'?'var(--warn)':s=='TIDAK VALID'||s=='DATA KURANG'?'#dc2626':'var(--mu)';
const binLab=(e,i)=>i==0?'< '+e[0]:i==e.length?'≥ '+e[e.length-1]:e[i-1]+'–'+e[i];
function binHtml(){const b=CF.bins;if(BC.meth!='bin'||!b)return '';
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Tabel koefisien koreksi per interval hujan</h2>
 <div class="sub">Interval mengacu pada hujan GPM areal harian yang dikoreksi. ${b.fix?'Faktor tiap interval <b>diisi sendiri</b> (bukan hasil pencarian). Faktor 0 pada interval terendah berarti hujan ringan di bawah batas itu dihapus.':(b.crit=='ex'?'Koefisien tiap interval dicari dengan trial and error (k = 0 sampai 2,40, langkah 0,02, tiga putaran) agar MAE peluang terlampaui (61 batas hujan, 0–'+EXST*60+' mm, langkah '+EXST+' mm, seperti Excel) minimum.':'Koefisien tiap interval dicari dengan trial and error (k = 0,40 sampai 2,40, langkah 0,02, dua putaran per interval) agar MAE selisih probabilitas seluruh sampel minimum.')+(b.z0?' Interval pertama dipaksa faktor 0 (hujan ringan dihapus).':'')+' Interval dengan data kurang dari '+MINB+' hari tidak dicari sendiri, memakai koefisien interval sebelumnya.'}</div>
 <div class="sc"><table><tr><th>Interval hujan GPM (mm)</th><th>Jumlah hari</th><th>Rasio Σ stasiun ÷ Σ GPM</th><th>${b.fix?'Faktor (manual)':'Koefisien koreksi (MAE)'}</th></tr>${b.ks.map((k,i)=>`<tr><td>${binLab(b.edges,i)}</td><td>${f(b.cnt[i],0)}</td><td>${f(b.ro[i],3)}</td><td><b>${f(k,2)}</b>${!b.fix&&b.cnt[i]<MINB?' <span style="color:var(--c2)">data sedikit</span>':''}</td></tr>`).join('')}</table></div>
 <div class="k mt"><div><b>${f(b.mae1,4)}</b><span>MAE tanpa koreksi</span></div><div><b>${f(b.maeR,4)}</b><span>MAE dengan koefisien rasio (${f(b.base,3)})</span></div><div><b>${f(b.mae,4)}</b><span>MAE dengan tabel interval</span></div><div><b>${f(b.eff,3)}</b><span>koefisien efektif (rata-rata terbobot hujan GPM)</span></div></div>
 <div class="w">Koefisien per interval dapat dikoreksi berlebihan (overfit) bila data pada interval tinggi sedikit. Periksa kolom jumlah hari dan hasil validasi silang. Koreksi dikalikan pada seluruh titik GPM di hari yang sama sesuai interval hujan areal harian.</div></div>`}
// ===== Generator koreksi otomatis =====
let GEN=null;
const genKey=()=>GSALL.filter(s=>!BC.off[s.name]).map(s=>s.name).join('|')+'|'+YR+'|'+BC.lag+'|'+BC.skipdup;
const gNice=v=>v<10?Math.round(v*2)/2:v<20?Math.round(v):v<50?Math.round(v/5)*5:Math.round(v/10)*10;
function genEdges(p,tau){const n=p.g.length,w=p.g.filter(v=>v>=Math.max(tau,1)).sort((a,b)=>a-b);if(w.length<40)return tau>0?[tau,20]:[5,20];
 let E=[.5,.75,.9,.97].map(q=>gNice(w[Math.min(w.length-1,Math.floor(q*w.length))]));if(tau>0)E.unshift(tau);E=[...new Set(E)].filter(x=>x>0).sort((a,b)=>a-b);
 const thr=Math.max(30,Math.round(n*.003));
 for(let it=0;it<10;it++){const c=Array(E.length+1).fill(0);p.g.forEach(v=>c[binIdx(v,E)]++);let bad=-1;for(let b=E.length;b>=1;b--){if(c[b]<thr&&!(tau>0&&b==1&&E[0]==tau&&false)){bad=b;break}}if(bad<0)break;E.splice(bad-1,1)}
 return E.length?E:[tau>0?tau:5]}
function genCore(p){EXL=0;EXL=exSt(p.o,p.g);try{return genCore0(p)}finally{EXL=0}}
function genCore0(p){const n=p.o.length;if(n<150)return{err:'Data berpasangan terlalu pendek (kurang dari 150 hari).'}
 // Uji silang dua lipatan (paruh pertama ↔ paruh kedua hari berpasangan): faktor dibuat dari satu paruh, diuji pada paruh lain.
 // Tiap kandidat dinilai dengan 6 ukuran pada data uji; peringkat tiap ukuran dijumlahkan dan jumlah terkecil dipilih
 // (cara jumlah peringkat seperti pemilihan distribusi pada perangkat lunak frekuensi hujan; ukuran: MAE peluang terlampaui,
 // |PBIAS|, KGE (Gupta dkk., 2009), RMSE, |bias P99 harian| dan |bias rata-rata hujan maksimum tahunan|).
 const L=lightSug(p),tau=L&&L.tau>0?Math.max(.5,Math.round(L.tau*2)/2):0,edges=genEdges(p,tau),h=Math.floor(n/2),folds=[[sub(p,0,h),sub(p,h,n)],[sub(p,h,n),sub(p,0,h)]];
 const C=[{id:'none',nm:'Tanpa koreksi'},{id:'rasio',nm:'Rasio total (satu koefisien)'},{id:'rasioM',nm:'Rasio total bulanan (12 koefisien)'},{id:'mae',nm:'Satu koefisien, trial and error MAE (harian)'},{id:'maeA',nm:'Satu koefisien, trial and error MAE (maksimum tahunan)'},{id:'bin',nm:'Per interval hujan (otomatis)'},{id:'qm',nm:'Quantile mapping empiris',ek:ekLbl(BC.qmEkor)}];
 const amx=q=>{const by=new Map();for(let i=0;i<q.o.length;i++){const y=yrOf(q.t[i]);let e=by.get(y);if(!e){e={o:0,g:0,n:0};by.set(y,e)}e.n++;if(q.o[i]>e.o)e.o=q.o[i];if(q.g[i]>e.g)e.g=q.g[i]}const o=[],g=[];by.forEach(e=>{if(e.n>=250){o.push(e.o);g.push(e.g)}});return{o,g,nu:'tahun'}};
 const q99=a=>{const s=Float64Array.from(a).sort(),k=(s.length-1)*.99,i=Math.floor(k);return s.length?s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(k-i):NaN};
 C.forEach(c=>{const A={ex:[],pb:[],kge:[],rmse:[],p99:[],am:[]};folds.forEach(([cal,ts])=>{let fn;
  if(c.id=='none')fn=g=>g;
  else if(c.id=='rasio'){const k=ratioOf(cal);fn=g=>g*k}
  else if(c.id=='rasioM'){const mc=monthlyCoef(cal,0,cal.o.length,ratioOf(cal));fn=(g,t)=>g*mc.month[moOf(t)]}
  else if(c.id=='mae'){const mc=maeCurve({o:cal.o,g:cal.g,nu:'hari'}),k=mc?mc.k:ratioOf(cal);fn=g=>g*k}
  else if(c.id=='maeA'){const mc=maeCurve(amx(cal)),k=mc?mc.k:ratioOf(cal);fn=g=>g*k}
  else if(c.id=='qm'){const Q=qmFit(cal);fn=g=>g>0?Q.fx(g):g}
  else{const b=fitBins(cal,edges,.04,null,'ex',tau>0,true);fn=g=>g*b.ks[binIdx(g,b.edges)]}
  const tg=ts.g.map((g,i)=>fn(g,ts.t[i])),eo=excv(ts.o),eg=excv(tg);if(!eo||!eg)return;let so=0,sg=0;for(let i=0;i<tg.length;i++){so+=ts.o[i];sg+=tg[i]}
  const m=met({t:ts.t,o:ts.o,g:tg}),po=q99(ts.o),pg=q99(tg),a=amx({t:ts.t,o:ts.o,g:tg}),ao=a.o.length?a.o.reduce((x,y)=>x+y,0)/a.o.length:NaN,ag=a.g.length?a.g.reduce((x,y)=>x+y,0)/a.g.length:NaN;
  A.ex.push(exMae(eo,eg));A.pb.push(so>0?(sg-so)/so*100:NaN);A.kge.push(m?m.kge:NaN);A.rmse.push(m?m.rmse:NaN);A.p99.push(po>0?(pg-po)/po*100:NaN);A.am.push(ao>0?(ag-ao)/ao*100:NaN)});
  const mu=v=>{const w=v.filter(isFinite);return w.length?w.reduce((x,y)=>x+y,0)/w.length:NaN};Object.keys(A).forEach(k=>c[k]=mu(A[k]))});
 // Peringkat 1 = terbaik; nilai sama berbagi peringkat yang lebih baik; ukuran yang tidak dapat dihitung diberi peringkat terburuk.
 const UK=GENUK.map(u=>u[0]),val=(c,k)=>k==='kge'?-c.kge:['pb','p99','am'].includes(k)?Math.abs(c[k]):c[k];
 UK.forEach(k=>{const v=C.map(c=>val(c,k));C.forEach((c,i)=>{c.rk=c.rk||{};c.rk[k]=isFinite(v[i])?1+v.filter(w=>isFinite(w)&&w<v[i]-1e-12).length:C.length})});
 C.forEach(c=>c.sc=UK.reduce((s,k)=>s+c.rk[k],0));
 const base=C[0].ex,cs=C.filter(c=>isFinite(c.ex));if(cs.length<2)return{err:'Perbandingan gagal dihitung.'};
 const best=[...cs].sort((a,b)=>a.sc-b.sc||a.ex-b.ex)[0];
 const imp=best.id==='none'?0:1-best.ex/base,warn=[];if(n<1095)warn.push('Data berpasangan hanya '+f(n,0)+' hari (kurang dari 3 tahun). Hasil kurang stabil.');
 if(best.id==='none')warn.push('Tanpa koreksi mendapat jumlah peringkat terbaik pada data uji. Koreksi tidak disarankan.');
 return{n,L,tau,edges,rows:C,best,imp,warn,none:best.id==='none',uk:2}}
// Ukuran uji silang generator: kunci, judul kolom, arah (↓ kecil lebih baik, ↑ besar lebih baik), jumlah desimal
const GENUK=[['ex','Galat sebaran (MAE peluang terlampaui)','↓',4],['pb','PBIAS (%)','↓|·|',1],['kge','KGE','↑',3],['rmse','RMSE harian (mm)','↓',2],['p99','Bias P99 harian (%)','↓|·|',1],['am','Bias rata-rata maks. tahunan (%)','↓|·|',1]];
function genRun(){const sel=GSALL.filter(s=>!BC.off[s.name]);if(!sel.length||!GPMALL.length){GEN=null;return}
 const g=genCore(pairs(sel));g.key=genKey();GEN=g;if(g.err)return;
 if(g.none){BC.use=false;return}
 const id=g.best.id;if(id=='rasio'||id=='rasioM'){BC.meth='rasio';BC.mode=id=='rasioM'?'monthly':'global'}else if(id=='mae'||id=='maeA'){BC.meth='mae';BC.ser=id=='maeA'?'amax':'harian'}else if(id=='qm')BC.meth='qm';
 else{BC.meth='bin';BC.fix=false;BC.crit='ex';BC.z0=g.tau>0;BC.mono=true;BC.edges=g.edges.slice()}
 BC.adv=true;bcCompute();const v=CF&&!CF.err?validity():null;g.st=v?v.st:null;
 if(CF&&CF.bins&&CF.bins.ks.some(k=>k>=2.38))g.warn.push('Ada faktor yang menempel di batas atas pencarian (2,4). Bias GPM mungkin lebih besar dari rentang pencarian.');
 if(g.st=='TIDAK VALID')g.warn.push('Status validitas setelah koreksi: TIDAK VALID. Periksa langkah 3 sebelum dipakai.')}
function genSum(){if(!GEN||GEN.key!=genKey()||GEN.err)return '';return `<div class="sm mt">Generator: metode terpilih <b>${GEN.none?'tanpa koreksi':GEN.best.nm}</b>${GEN.none?'':'. Jumlah peringkat '+GEN.best.sc+' (terbaik dari '+GEN.rows.length+' kandidat); galat sebaran pada data uji turun '+f(GEN.imp*100,0)+'% dibanding tanpa koreksi.'}</div>`}
function genHtml(){const ok=GSALL.some(s=>!BC.off[s.name])&&GPMALL.length,g=GEN&&GEN.key==genKey()?GEN:null;if(!GEN)return '';
 return `<div class="bcp"><div class="bct">Hasil generator koreksi otomatis</div>
 ${GEN&&!g?'<div class="w mt">Data atau pengaturan berubah sejak generator dijalankan. Jalankan ulang.</div>':''}
 ${g&&g.err?'<div class="er mt">'+esc(g.err)+'</div>':''}
 ${g&&!g.err?`<div class="mt"><b>${g.none?'Hasil: koreksi tidak disarankan untuk data ini.':'<span>Hasil:</span> <span>'+g.best.nm+'</span>.'}</b></div>
 <div class="sc"><table><tr><th style="text-align:left">Kandidat</th>${GENUK.map(u=>`<th>${u[1]} ${u[2].replace('|·|','')}</th>`).join('')}<th>Jumlah peringkat</th><th></th></tr>${g.rows.map(c=>`<tr${c.id==g.best.id?' style="background:var(--sf2,rgba(37,99,235,.08));font-weight:700"':''}><td style="text-align:left">${c.nm}${c.ek?` <span class="notr">(${c.ek})</span>`:''}</td>${GENUK.map(u=>`<td>${isFinite(c[u[0]])?f(c[u[0]],u[3]):'-'}${c.rk?` <span class="sm">(${c.rk[u[0]]})</span>`:''}</td>`).join('')}<td><b>${isFinite(c.sc)?c.sc:'-'}</b></td><td style="color:var(--c3)"><b>${c.id==g.best.id?'dipilih':''}</b></td></tr>`).join('')}</table></div>
 <div class="sm mt">Uji silang dua lipatan: faktor dibuat dari paruh pertama hari berpasangan lalu diuji pada paruh kedua, dan sebaliknya; angka = rata-rata kedua lipatan. Angka dalam kurung = peringkat (1 terbaik) pada ukuran itu; ↓ makin kecil makin baik, ↑ makin besar makin baik, bias dinilai dari nilai mutlaknya. Metode dipilih dari jumlah peringkat enam ukuran yang terkecil (bila sama, galat sebaran terkecil). Bias P99 dan bias maksimum tahunan menilai hujan ekstrem yang menentukan hujan rencana.</div>
 <div class="sm mt">Batas interval otomatis (mm/hari): ${g.edges.map(x=>f(x,1)).join(' / ')}. ${g.tau>0?'Batas hujan ringan '+f(g.tau,1)+' mm dihapus (frekuensi hari ≥ 1 mm: GPM '+f(g.L.fg*100,0)+'%, stasiun '+f(g.L.fo*100,0)+'%).':'Penghapusan hujan ringan tidak diperlukan.'} Dipakai ${f(g.n,0)} hari berpasangan.${g.st?' Status validitas setelah koreksi: <b>'+g.st+'</b>.':''}${g.none?'':' Langkah 3 di '+noJ(4,'Keputusan','2.4')+' (centang pakai data terkoreksi) tetap keputusan Anda.'}</div>
 ${g.warn.length?'<div class="w mt">'+g.warn.map(x=>'• '+x).join('<br>')+'</div>':''}`:''}</div>`}
// Usulan batas hujan ringan: GPM dipotong pada kuantil yang membuat frekuensi hari >= 1 mm sama dengan stasiun
function lightSug(p){const n=p.o.length;if(n<30)return null;let co=0,cg=0;for(let i=0;i<n;i++){if(p.o[i]>=1)co++;if(p.g[i]>=1)cg++}const fo=co/n,fg=cg/n,sg=Float64Array.from(p.g).sort();let tau=fg>fo?sg[Math.min(n-1,Math.floor((1-fo)*n))]:0;tau=Math.round(tau*10)/10;return{fo,fg,tau}}
function lightHtml(){const L=CF&&CF.light;if(!L)return '';const e=v=>f(v*100,1)+'%';
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Batas hujan ringan (usulan)</h2><div class="sm">Hari dengan hujan ≥ 1 mm: GPM areal ${e(L.fg)}, stasiun ${e(L.fo)}. ${L.tau>0?'GPM memiliki lebih banyak hari hujan (gerimis). Bila hujan GPM di bawah <b>'+f(L.tau,1)+' mm</b> dihapus, frekuensi hari hujan GPM menjadi sama dengan stasiun.':'GPM tidak memiliki hari hujan lebih banyak dari stasiun, jadi penghapusan hujan ringan tidak diperlukan.'}</div>
 ${L.tau>0?`<button class="btn mt" id="bclight" type="button">Pakai ${f(L.tau,1)} mm sebagai batas pertama (faktor 0), faktor lain dicari otomatis</button>`:''}</div>`}
// ===== Probabilitas terlampaui HHMT: stasiun vs titik GPM, sebelum dan sesudah koreksi =====
const HHC=['#c00000','#7030a0','#0b7a3b','#1f5fbf','#b8860b','#d94f9c','#0f766e'];
function hhData(){if(!CF||CF.err)return null;const st=GSALL.filter(s=>!BC.off[s.name]).map(s=>{const yv=annMaxY(stValid(s));return{nm:s.name,yv,x:yv.map(p=>p[1])}}).filter(s=>s.x.length>=2);
 const gs=GPMALL.map(s=>{const ry=annMaxY(s.pts),cy=annMaxY(s.pts.map(([t,v])=>[t,isNaN(v)?v:v*coefAt(t)]));return{nm:s.name,r:ry.map(p=>p[1]),c:cy.map(p=>p[1]),rY:new Map(ry),cY:new Map(cy)}}).filter(g=>g.r.length>=2);
 if(!st.length||!gs.length)return null;let mx=0,mc=0;[...st.map(s=>s.x),...gs.map(g=>g.r)].forEach(a=>a.forEach(v=>{if(v>mx)mx=v}));gs.forEach(g=>g.c.forEach(v=>{if(v>mc)mc=v}));
 const step=[1,2,5,10,20,50].find(x=>x>=Math.max(mx,50)/60)||100,nR=Math.ceil(mx/step)+2,nb=Math.max(nR,Math.ceil(mc/step)+2),B=Array.from({length:nb},(_,i)=>i*step);
 const ex=a=>{const z=Float64Array.from(a).sort();return B.map(b=>1-cle(z,b)/z.length)},mae=(a,b)=>{let t=0;for(let i=0;i<nR;i++)t+=Math.abs(a[i]-b[i]);return t/nR};
 st.forEach(s=>s.e=ex(s.x));gs.forEach(g=>{g.er=ex(g.r);g.ec=ex(g.c)});
 st.forEach(s=>{s.mb=gs.reduce((t,g)=>t+mae(g.er,s.e),0)/gs.length;s.ma=gs.reduce((t,g)=>t+mae(g.ec,s.e),0)/gs.length;let a=0,b=0,c=0,n=0;s.yv.forEach(([y,v])=>gs.forEach(g=>{if(g.rY.has(y)&&g.cY.has(y)){a+=v;b+=g.rY.get(y);c+=g.cY.get(y);n++}}));s.om=n?a/n:NaN;s.gb=n?b/n:NaN;s.ga=n?c/n:NaN});
 let kA=null;try{const p=pairs(GSALL.filter(s=>!BC.off[s.name])),by=new Map();for(let i=0;i<p.o.length;i++){const y=yrOf(p.t[i]);let e=by.get(y);if(!e){e={o:0,g:0,n:0};by.set(y,e)}e.n++;if(p.o[i]>e.o)e.o=p.o[i];if(p.g[i]>e.g)e.g=p.g[i]}const o=[],g=[];by.forEach(e=>{if(e.n>=250){o.push(e.o);g.push(e.g)}});const mc=maeCurve({o,g,nu:'tahun'});if(mc&&!mc.edge)kA=mc.k}catch(e){}
 if(kA)st.forEach(s=>{s.mk=gs.reduce((t,g)=>t+mae(ex(g.r.map(v=>v*kA)),s.e),0)/gs.length});
 return{st,gs,B,step,xmax:B[B.length-1],kA}}
function hhSvg(d,cor){const W=440,H=330,L=50,Rr=12,Tt=10,Bb=46,pw=W-L-Rr,ph=H-Tt-Bb,X=v=>L+v/d.xmax*pw,Y=p=>Tt+(1-p)*ph,tk=[5,10,25,50,100,200].find(t=>d.xmax/t<=7)||500;
 let g='';for(let p=0;p<=10;p++){const y=Y(p/10);g+=`<line x1="${L}" x2="${W-Rr}" y1="${y}" y2="${y}" style="stroke:var(--glb)" stroke-width="1"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="12.5" style="fill:var(--mu)">${p*10}%</text>`}
 for(let v=0;v<=d.xmax+1e-9;v+=tk){const x=X(v);g+=`<line x1="${x}" x2="${x}" y1="${Tt}" y2="${Tt+ph}" style="stroke:var(--glb)" stroke-width="1"/><text x="${x}" y="${Tt+ph+16}" text-anchor="middle" font-size="12.5" style="fill:var(--mu)">${v}</text>`}
 const pl=(e,col,w,da,t)=>`<polyline fill="none" stroke="${col}" stroke-width="${w}" ${da?'stroke-dasharray="'+da+'"':''} stroke-linejoin="round" points="${e.map((p,i)=>X(d.B[i]).toFixed(1)+','+Y(p).toFixed(1)).join(' ')}"><title>${esc(t)}</title></polyline>`;
 d.gs.forEach((q,i)=>g+=pl(cor?q.ec:q.er,CDP[i%CDP.length],1.4,'',q.nm+(cor?' terkoreksi':' sebelum koreksi')));
 d.st.forEach((q,i)=>g+=pl(q.e,HHC[i%HHC.length],3.2,'9 6',q.nm+' (stasiun)'));
 g+=`<text x="${L+pw/2}" y="${H-6}" text-anchor="middle" font-size="13" style="fill:var(--tx)">Hujan harian maksimum tahunan (mm)</text><text transform="translate(13,${Tt+ph/2}) rotate(-90)" text-anchor="middle" font-size="13" style="fill:var(--tx)">Probabilitas terlampaui</text>`;
 return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Probabilitas terlampaui hujan harian maksimum tahunan, stasiun dan titik GPM ${cor?'setelah':'sebelum'} koreksi" style="width:100%;height:auto;display:block">${g}</svg>`}
function hhAdvice(d){const w=d.st.filter(s=>s.ma>s.mb);if(!w.length)return '';const ok=d.st.filter(s=>s.ma<=s.mb),av=k=>d.st.reduce((t,s)=>t+s[k],0)/d.st.length,aC=av('ma'),aN=av('mb'),aK=d.kA&&d.st.every(s=>isFinite(s.mk))?av('mk'):NaN;
 const up=w.filter(s=>s.ga>s.om&&Math.abs(s.ga-s.om)>Math.abs(s.gb-s.om)),dn=w.filter(s=>s.ga<s.om&&Math.abs(s.ga-s.om)>Math.abs(s.gb-s.om)),nm=a=>a.map(s=>esc(s.nm)).join(', '),mm=s=>`${esc(s.nm)}: GPM ${f(s.ga,0)}, stasiun ${f(s.om,0)} mm`;
 const why=up.length?`hujan ekstrem GPM jadi terlalu tinggi (${up.map(mm).join('; ')})`:dn.length?`hujan ekstrem GPM jadi terlalu rendah (${dn.map(mm).join('; ')})`:'bentuk sebaran GPM menjauh dari stasiun';
 const best=Math.min(aC,aN,isFinite(aK)?aK:Infinity),S=[];
 if(isFinite(aK)&&aK===best&&aK<aC)S.push(`Untuk hujan rencana, pakai satu koefisien dari maksimum tahunan (k = ${f(d.kA,2)}; MAE ${f(aK,4)} vs ${f(aC,4)}). <button class="btn sg" type="button" data-hhfix="amax">Terapkan</button>`);
 else if(aN===best&&aN<aC)S.push(`Untuk hujan rencana, pakai GPM <b>tanpa koreksi</b> (hapus centang Langkah 3 di ${noJ(4,'Keputusan','2.4')}); MAE ${f(aN,4)} vs ${f(aC,4)}.`);
 else S.push(`Koreksi sekarang tetap terbaik rata-rata (MAE ${f(aC,4)} vs tanpa koreksi ${f(aN,4)}); kenaikan ini bisa diterima.`);
 if(ok.length)S.push(`${nm(ok)} membaik, jadi pilih stasiun acuan yang paling mewakili DAS.`);
 const sh=w.filter(s=>s.x.length<10);if(sh.length)S.push(`${sh.map(s=>esc(s.nm)+' hanya '+s.x.length+' tahun').join(', ')}; jangan jadi acuan tunggal.`);
 return `<div class="w" style="border-left-color:var(--c2)"><b>Kenapa oranye?</b> Koreksi memperburuk kecocokan HHMT di ${nm(w)}: ${why}. Sebabnya, faktor dicari dari hujan harian, bukan maksimum tahunan.<div style="margin-top:6px"><b>Saran</b><ul style="margin:4px 0 0 18px;padding:0">${S.map(x=>'<li>'+x+'</li>').join('')}</ul></div></div>`}
function hhHtml(){const d=hhData();if(!d)return '';const g=v=>f(v,4),sw=(c,da)=>`<svg width="30" height="10"><line x1="1" y1="5" x2="29" y2="5" stroke="${c}" stroke-width="${da?3:2}" ${da?'stroke-dasharray="7 4"':''}/></svg>`;
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Probabilitas terlampaui HHMT: stasiun dan GPM, sebelum dan sesudah koreksi</h2>
 <div class="sub">HHMT = hujan harian maksimum tahunan (tahun dengan data minimal 300 hari, ${YR[0]}–${YR[1]}). Probabilitas terlampaui dihitung pada batas hujan tiap ${d.step} mm. Garis putus tebal: stasiun. Garis tipis: titik GPM. Koreksi yang dipakai: ${methLbl()}.</div>
 <div class="hhg"><div class="hhc"><div class="hht">Sebelum koreksi</div>${hhSvg(d,false)}</div><div class="hhc"><div class="hht">Setelah koreksi</div>${hhSvg(d,true)}</div></div>
 <div class="hhl"><span class="hhk">Stasiun</span>${d.st.map((q,i)=>`<span>${sw(HHC[i%HHC.length],1)}${esc(q.nm)} (${q.x.length} th)</span>`).join('')}</div>
 <div class="hhl"><span class="hhk">Titik GPM</span>${d.gs.map((q,i)=>`<span>${sw(CDP[i%CDP.length],0)}${esc(q.nm)}</span>`).join('')}</div>
 <div class="sc mt"><table><tr><th>Stasiun</th><th>Tahun</th><th>MAE HHMT sebelum (rata-rata titik GPM)</th><th>MAE HHMT sesudah</th></tr>${d.st.map(s=>`<tr><td><b>${esc(s.nm)}</b></td><td>${s.x.length}</td><td>${g(s.mb)}</td><td style="color:var(${s.ma<s.mb?'--c3':'--c2'})"><b>${g(s.ma)}</b></td></tr>`).join('')}</table></div>
 
 <div class="sm">MAE HHMT = rata-rata |probabilitas terlampaui GPM − stasiun| pada semua batas hujan, dirata-rata untuk seluruh titik GPM (seperti sheet Koreksi HHMT di Excel). Hijau: turun setelah koreksi. Oranye: naik setelah koreksi. Stasiun dengan sedikit tahun data menghasilkan kurva bertangga kasar, jadi bandingkan polanya dengan hati-hati.</div></div>`}
// MAE kurva peluang terlampaui (sama dengan sheet Hujan Harian di Excel): 61 batas hujan 0-300 mm, langkah 5 mm
let EXST=5,EXL=0;const exSt=(...A)=>{if(EXL)return EXL;let m=0;A.forEach(a=>{for(let i=0;i<a.length;i++)if(a[i]>m)m=a[i]});const r=Math.max(m,50)/60;return [1,2,5,10,20,50,100].find(x=>x>=r-1e-9)||200};
const excv=v=>{const a=Float64Array.from(v).sort(),n=a.length;return n?Array.from({length:61},(_,i)=>1-cle(a,i*EXST)/n):null};
const exMae=(a,b)=>{let t=0;for(let i=0;i<a.length;i++)t+=Math.abs(a[i]-b[i]);return t/a.length};
function exData(){if(!CF||CF.err)return null;{let m=0;GPMALL.forEach(s=>s.pts.forEach(q=>{if(q[1]>m)m=q[1]}));GSALL.forEach(s=>s.pts.forEach(q=>{if(q[1]>m)m=q[1]}));EXL=0;EXST=exSt([m])}
 const [y0,y1]=YR,ser=pts=>{const r=[],c=[];pts.forEach(([t,v])=>{const y=yrOf(t);if(isNaN(v)||v<0||y<y0||y>y1)return;r.push(v);c.push(v*coefAt(t))});return{r:excv(r),c:excv(c)}};
 const gs=GPMALL.map(s=>({nm:s.name,...ser(s.pts)})),ar=ser([...getA()].map(([t,v])=>[t,v])),st=GSALL.filter(s=>!BC.off[s.name]).map(s=>({nm:s.name,n:stValid(s).length,e:excv(stValid(s).map(p=>p[1]))})).filter(s=>s.e);
 st.forEach(s=>{s.ab=exMae(s.e,ar.r);s.aa=exMae(s.e,ar.c);s.m=gs.map(g=>[exMae(s.e,g.r),exMae(s.e,g.c)]);s.pb=s.m.reduce((p,c)=>p+c[0],0)/s.m.length;s.pa=s.m.reduce((p,c)=>p+c[1],0)/s.m.length;s.imp=s.m.filter(c=>c[1]<c[0]).length});
 return{gs,st}}
function exHtml(){const d=exData();if(!d||!d.st.length||!d.gs.length)return '';const g=v=>isFinite(v)?f(v,4):'-';
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Perbandingan kurva peluang terlampaui: sebelum dan sesudah koreksi</h2>
 <div class="sub">MAE = rata-rata |peluang terlampaui GPM − peluang terlampaui stasiun| pada 61 batas hujan (0 sampai ${EXST*60} mm, langkah ${EXST} mm; rentang menyesuaikan hujan terbesar pada data). Memakai seluruh data tiap deret pada rentang ${YR[0]}–${YR[1]} (tidak dipasangkan per hari), sama dengan perhitungan di Excel. Makin kecil, makin mirip sebaran stasiun. Koreksi yang dipakai: ${methLbl()}.</div>
 <div class="sc"><table><tr><th>Stasiun</th><th>Hari</th><th>MAE areal sebelum</th><th>MAE areal sesudah</th><th>Rata-rata titik GPM sebelum</th><th>Rata-rata titik GPM sesudah</th><th>Titik GPM membaik</th></tr>${d.st.map(s=>`<tr><td><b>${esc(s.nm)}</b></td><td>${f(s.n,0)}</td><td>${g(s.ab)}</td><td style="color:var(${s.aa<s.ab?'--c3':'--c2'})"><b>${g(s.aa)}</b></td><td>${g(s.pb)}</td><td style="color:var(${s.pa<s.pb?'--c3':'--c2'})"><b>${g(s.pa)}</b></td><td>${s.imp} dari ${d.gs.length}</td></tr>`).join('')}</table></div>
 <details class="mt"><summary style="cursor:pointer;font-weight:700">Rincian per titik GPM (sebelum → sesudah)</summary><div class="sc"><table><tr><th>Titik GPM</th>${d.st.map(s=>`<th>${esc(s.nm)}</th>`).join('')}</tr>${d.gs.map((q,i)=>`<tr><td><b>${esc(q.nm)}</b></td>${d.st.map(s=>{const c=s.m[i];return `<td style="color:var(${c[1]<c[0]?'--c3':'--c2'})">${g(c[0])} → <b>${g(c[1])}</b></td>`}).join('')}</tr>`).join('')}</table></div></details>
 <div class="sm mt">Hijau: MAE turun setelah koreksi. Koreksi per interval memakai hujan areal pada hari yang sama untuk semua titik, sedangkan Excel memakai nilai tiap titik sendiri, sehingga angkanya dapat sedikit berbeda.</div></div>`}
function maeHtml(){const m=CF.mae;if(!m)return '<div class="w">Deret '+(BC.ser=='amax'?'maksimum tahunan kurang dari 5 tahun (butuh ≥250 hari berpasangan per tahun)':'terlalu pendek')+' untuk trial and error MAE'+(BC.meth=='mae'?'. Koefisien rasio dipakai sebagai gantinya.':'.')+'</div>';
 const mr=maeAt(serOf(pairs(GSALL.filter(s=>!BC.off[s.name]))),CF.ratio);
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Trial and error MAE (${m.nu=='hari'?'semua hari':'maksimum tahunan'}, n = ${f(m.n,0)} ${m.nu})</h2>
 <div class="k"><div><b>${f(m.k,2)}</b><span>k dengan MAE minimum</span></div><div><b>${f(CF.ratio,3)}</b><span>koefisien rasio total</span></div><div><b>${f(m.m1,4)}</b><span>MAE tanpa koreksi (k = 1)</span></div><div><b>${f(m.m,4)}</b><span>MAE pada k terbaik</span></div></div>
 ${chart({t:'MAE terhadap k',mode:'lin',xl:'Koefisien k',yl:'MAE probabilitas',y0:Math.max(0,Math.floor(Math.min(...m.ms)*80)/100),x:m.ks,xp:'k = ',u:'',td:4,s:[{type:'line',c:'c1',n:'MAE (k terbaik '+f(m.k,2)+')',y:m.ms,tn:'MAE'}]})}
 <div class="sm">Selisih probabilitas dihitung pada kedalaman hujan stasiun ≥ 1 mm (kejadian hujan); probabilitasnya sendiri dihitung dari seluruh sampel. MAE pada koefisien rasio (${f(CF.ratio,3)}): ${f(mr,4)}. ${m.m1>0?'Penurunan MAE dari k = 1 ke k terbaik: '+f((m.m1-m.m)/m.m1*100,1)+'%.':''}${m.edge?' <b style="color:var(--c2)">k terbaik berada di batas rentang pencarian (0,30 atau 3,00). Periksa data.</b>':''}${CF.mae&&m.nu=='tahun'&&m.n<20?' Sampel maksimum tahunan hanya '+m.n+' tahun, sehingga k kurang stabil.':''} Kurva yang landai berarti k sekitar optimum hampir sama baiknya.</div></div>`}
function valHtml(){const v=validity();if(!v)return '';
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">Validitas data GPM terkoreksi: <span style="color:${VC(v.st)}">${v.st}</span></h2>
 <div class="sc"><table><tr><th>Kriteria</th><th>Nilai</th><th>Ambang</th><th>Hasil</th></tr>${v.rows.map(x=>`<tr><td style="white-space:normal">${x[0]}</td><td>${typeof x[1]=='number'?(isFinite(x[1])?f(x[1],Number.isInteger(x[1])||x[1]>=100?0:x[1]<1?4:2):'-'):x[1]}</td><td>${x[2]}</td><td style="color:${x[3]===null?'var(--mu)':x[3]?'var(--c3)':'var(--c2)'}"><b>${x[3]===null?'tidak tersedia':x[3]?'Lulus':'Tidak lulus'}</b></td></tr>`).join('')}</table></div>
 <div class="sc mt"><table><tr><th>Stasiun</th><th>Hari</th><th>PBIAS setelah koreksi (%)</th><th>r</th><th>KGE</th><th>Status</th></tr>${v.sts.map(s=>s.pb===undefined?`<tr><td>${esc(s.nm)}</td><td>${f(s.n,0)}</td><td colspan="3">data berpasangan kurang dari 10 hari</td><td style="color:${VC(s.st)}"><b>${s.st}</b></td></tr>`:`<tr><td>${esc(s.nm)}</td><td>${f(s.n,0)}</td><td>${f(s.pb,1)}</td><td>${f(s.r,3)}</td><td>${f(s.kge,3)}</td><td style="color:${VC(s.st)}"><b>${s.st}</b></td></tr>`).join('')}</table></div>
 <div class="sm"><b>Cara membaca:</b> VALID = semua kriteria lulus; VALID BERSYARAT = 1–2 kriteria tidak lulus; TIDAK VALID = lebih dari 2. Stasiun VALID bila |PBIAS| ≤ ${VAL.pbcv}% dan KGE ≥ ${VAL.kge}. Korelasi r rendah berarti GPM kurang menangkap waktu kejadian hujan, dan ini tidak bisa diperbaiki dengan koreksi.<details class="nrc"><summary>Rincian kriteria</summary><div>Stasiun yang tidak valid dihitung sebagai satu kriteria. Stasiun VALID BERSYARAT bila hanya PBIAS yang lulus. Ambang memakai acuan umum (misalnya Moriasi dkk. 2007 untuk PBIAS dan KGE), bukan standar baku. Sesuaikan dengan ketentuan penelitian Anda.</div></details></div></div>`}
const KTB=[1.01,2,5,10,20,25,50,100,200,500,1000],GEVN=['GEV-Max','GEV-Max (L-Moments)','GEV-Max (kappa specified)','GEV-Max (kappa specified, L-Moments)'];
function cmpHtml(){const c=cmp();if(!c)return '';const {rw,cr}=c,ts=KTB.map(x=>rw.T.indexOf(x)).filter(i=>i>=0),gr=gevQs(rw.am,KAP),gc=gevQs(cr.am,KAP),fv=v=>isFinite(v)?f(v,1):'-';
 return `<div class="mt"><h2 style="font-size:16px;margin:14px 0 6px">GPM sebelum dan sesudah terkoreksi (${methLbl()}, ${YR[0]}–${YR[1]})</h2>
 ${chart({t:'Hujan harian maksimum tahunan areal',xl:'Tahun',yl:'Hujan harian maks. (mm)',x:rw.years,xp:'Tahun ',u:' mm',td:1,s:[{type:'bar',c:'c1',n:'GPM sebelum terkoreksi',y:rw.am,w:.74,td:1},{type:'bar',c:'c2',n:'GPM terkoreksi',y:cr.am,w:.4,td:1}]})}
 <div class="sc"><table><tr><th rowspan="2">Kala ulang (tahun)</th>${GEVN.map(n=>`<th colspan="2" style="text-align:center">${n}</th>`).join('')}</tr><tr>${GEVN.map(()=>'<th>Sebelum terkoreksi</th><th>Terkoreksi</th>').join('')}</tr>${ts.map(i=>`<tr><td>${rw.T[i]}</td>${GEVN.map((n,k)=>`<td>${fv(gr[k][i])}</td><td>${fv(gc[k][i])}</td>`).join('')}</tr>`).join('')}</table></div>
 <div class="sm">Satuan mm. Tanda “-” berarti metode kappa specified tidak dapat dihitung dengan κ yang dipilih. Hujan rencana di tab 4 dan 5 hanya memakai data terkoreksi bila kotak “Terapkan koefisien” dicentang.</div></div>`}
const PLAIN=['Data berpasangan terlalu pendek (kurang dari 3 tahun).','Setelah koreksi, total hujan GPM masih berbeda lebih dari 10% dari stasiun.','Pada data uji terpisah, selisih total hujan masih lebih dari 15%, artinya koefisien kurang stabil.','Kecocokan keseluruhan (KGE) di bawah 0,5.','Korelasi harian GPM dengan stasiun rendah (di bawah 0,5), sehingga waktu kejadian hujan kurang cocok.','Koefisien berubah banyak antara paruh awal dan paruh akhir data.','Kecocokan sebaran hujan (MAE) tidak membaik.'];
function simpleHtml(){const st=GSALL,on=st.filter(s=>!BC.off[s.name]);
 let h=`<div class="card"><h2>Koreksi bias GPM</h2><div class="sub">Tujuan: menyesuaikan hujan GPM satelit dengan hujan stasiun darat. Caranya, hujan GPM dikalikan satu angka (koefisien). Aplikasi mencarinya otomatis dengan trial and error MAE, Anda tinggal memeriksa hasilnya di 3 langkah berikut.</div>
 ${(()=>{let S;try{S=impStat('st')}catch(_){S={s:'none',t:''}}return `<div class="hubt ${S.s} mt" style="font-size:12.5px"><span class="hubi">${HICO[S.s]}</span><span class="hubx"><b>Data stasiun</b><small>${on.length} dari ${GSALL.length} dipakai (${on.map(s=>esc(s.name)).join(', ')||'-'}) · ${S.s==='ok'?esc((IMP.st&&IMP.st.f)||''):S.s==='def'?'data contoh':S.t}</small></span><button type="button" class="btn sg hubg" data-flow="0" title="Ubah di 1.1 Impor data">Ubah<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>`})()}${BCMSG}`;
 if(!CF)return h+'<div class="er mt">Pilih minimal satu stasiun di pengaturan lanjutan dan pastikan data GPM ada.</div></div>';
 if(CF.err)return h+'<div class="er mt">'+esc(CF.err)+'</div></div>';
 const m=CF.m,v=validity(),c=cmp(),e=effect(),pb=m.pb,col=VC(v.st);
 h+=`<h3 style="font-size:15px;margin:18px 0 4px">Langkah 1. Koefisien koreksi</h3>
 <div class="k"><div><b>× ${f(CF.glob,2)}</b><span>hujan GPM dikali angka ini</span></div><div><b>${f(Math.abs(pb),1)}%</b><span>rata-rata GPM ${pb<0?'lebih rendah':'lebih tinggi'} dari stasiun sebelum koreksi</span></div></div>
 <div class="sm">Dihitung dari ${f(CF.n,0)} hari data yang ada di GPM dan stasiun sekaligus (${YR[0]}–${YR[1]}).${BC.meth=='bin'?' Metode saat ini: tabel per interval hujan, koefisien yang tampil adalah rata-ratanya.':BC.meth=='rasio'?' Metode saat ini: rasio total.':''}</div>
 <div class="mt"><button class="btn" data-gen id="genbtn" type="button">Buat koreksi otomatis</button> <span class="sm">Menentukan metode dan faktor sendiri dari data Anda.</span><details class="sm mt"><summary>Cara kerja</summary>Aplikasi menentukan batas interval hujan dari sebaran GPM wilayah Anda, menentukan batas hujan ringan, mencari faktor, lalu membandingkan empat kandidat (tanpa koreksi, rasio, satu koefisien, per interval) dengan validasi silang: dikalibrasi pada separuh data dan diuji pada separuh lainnya, bergantian. Yang dipilih adalah yang galat sebarannya paling kecil pada data uji. Bila selisihnya dengan yang terbaik tidak lebih dari 10%, dipilih metode yang lebih sederhana. Hasil perbandingan kandidat tampil di 2.3.</details></div>${genSum()}
 <h3 style="font-size:15px;margin:18px 0 4px">Langkah 2. Apakah koefisien layak dipakai?</h3>
 <div class="k"><div style="grid-column:1/-1"><b style="color:${col}">${v.st}</b><span>${v.st=='VALID'?'Semua kriteria terpenuhi. Koefisien layak dipakai.':v.st=='VALID BERSYARAT'?'Boleh dipakai dengan catatan di bawah. Sebutkan keterbatasannya di laporan.':'Tidak disarankan dipakai. Periksa data stasiun atau coba pengaturan lanjutan.'}</span></div></div>
 ${(()=>{const bad=v.rows.map((x,i)=>x[3]===false?(i<PLAIN.length?PLAIN[i]:'Ada stasiun yang tidak cocok setelah koreksi: '+v.sts.filter(s=>s.st=='TIDAK VALID').map(s=>esc(s.nm)).join(', ')+'.'):null).filter(Boolean);return bad.length?'<div class="w">Yang perlu diperhatikan:<ul style="margin:6px 0 0 18px;padding:0">'+bad.map(x=>'<li>'+x+'</li>').join('')+'</ul></div>':''})()}
 <h3 style="font-size:15px;margin:18px 0 4px">Langkah 3. Pakai data terkoreksi?</h3>
 <label class="ck"><input type="checkbox" id="bcuse" ${BC.use?'checked':''}> <b>Ya, pakai GPM terkoreksi untuk tab Hujan rencana dan Hidrograf</b></label>
 <div class="k mt"><div><b>${f(e.raw,0)} → ${f(e.cor,0)} mm</b><span>hujan tahunan rata-rata, asli → terkoreksi</span></div>${c&&c.rw.T.indexOf(100)>=0?`<div><b>${f(c.rw.gumbel[c.rw.T.indexOf(100)],0)} → ${f(c.cr.gumbel[c.rw.T.indexOf(100)],0)} mm</b><span>hujan rencana 100 tahun (Gumbel), asli → terkoreksi</span></div>`:''}</div>
 <div class="sm">Hapus centang untuk kembali ke data GPM asli. Metode lain, geser hari, interval hujan, pilihan stasiun, dan tabel lengkap ada di bagian lanjutan di bawah.</div></div>`;return h}
const PRE_E=[2.5,5,10,15,20,40],PRE_K=[0,1,1.1,1.14,1.16,1.18,1.2];
const isPre=()=>BC.fix&&BC.edges.join()==PRE_E.join()&&BC.fk.join()==PRE_K.join();
function binPanel(){const md=isPre()?'preset':BC.fix?'manual':'auto',sg=(a,v,l,cur)=>`<button type="button" class="btn sg" ${a}="${v}" aria-pressed="${cur==v}">${l}</button>`;
 const D={auto:'Aplikasi mencari sendiri faktor tiap interval dari data stasiun Anda agar sebaran GPM sedekat mungkin dengan stasiun. Tidak perlu preset dari luar.',manual:'Anda mengisi faktor tiap interval sendiri, sesuai hasil kalibrasi untuk wilayah Anda.',preset:'Contoh dari Excel Way Apu: faktor 0 / 1 / 1,1 / 1,14 / 1,16 / 1,18 / 1,2 pada batas 2,5 / 5 / 10 / 15 / 20 / 40 mm. Disediakan sebagai contoh dan pembanding. Ini hasil kalibrasi satu wilayah, bukan patokan umum; untuk wilayah lain pakai Cari otomatis atau kalibrasi sendiri.'},
 C={mae:'Membandingkan peluang pada tiap data terurut (Weibull). Bawaan aplikasi.',ex:'Membandingkan peluang terlampaui pada 61 batas hujan yang rentangnya menyesuaikan hujan terbesar pada data (langkah 5 mm bila maksimum ≤ 300 mm), seperti Excel. Faktor dicari mulai dari 0.'};
 return `<div class="bcp"><div class="bct">Koreksi per interval hujan</div>
 <label>1. Cara menentukan faktor</label><div class="seg">${sg('data-bcm','auto','Cari otomatis (disarankan)',md)}${sg('data-bcm','manual','Isi sendiri',md)}${sg('data-bcm','preset','Contoh: Excel Way Apu',md)}</div><div class="sm">${D[md]}</div>
 <label style="margin-top:12px">2. Batas interval hujan GPM (mm/hari, pisahkan koma; gunakan titik untuk desimal)</label><input id="bcedge" value="${BC.edges.join(', ')}">
 ${BC.fix?`<label style="margin-top:12px">3. Faktor tiap interval (jumlah = jumlah batas + 1, pisahkan titik koma)</label><input id="bcfk" value="${BC.fk.join('; ')}">`:`<label style="margin-top:12px">3. Ukuran yang diminimumkan</label><div class="seg">${sg('data-bcc','mae','MAE Weibull',BC.crit)}${sg('data-bcc','ex','MAE peluang terlampaui (Excel)',BC.crit)}</div><div class="sm">${C[BC.crit]}</div>
 <label class="ck" style="margin-top:12px"><input type="checkbox" id="bcz0" ${BC.z0?'checked':''}> Hapus hujan ringan (faktor 0 pada interval pertama)</label>
 <label class="ck" style="margin-top:8px"><input type="checkbox" id="bcmono" ${BC.mono?'checked':''}> Faktor tidak boleh turun saat hujan makin deras (disarankan, hasil lebih halus dan wajar)</label>`}</div>`}
function renderBC(){setTimeout(hubRender,0);const st=stRows(),A=GPMALL.length;
 const fx=v=>isFinite(v)?f(v,2):'-',dm=x=>(x||'').replace(/<h2([^>]*)>/g,'<h3 style="font-size:15px;margin:4px 0 6px"$1>').replace(/<\/h2>/g,'</h3>'),dt=(t,x,id)=>x?`<details class="mt"${id?` id="${id}"`:''}><summary style="cursor:pointer;font-weight:600">${t}</summary><div class="mt">${dm(x)}</div></details>`:'';
 let S1=(()=>{let Sx;try{Sx=impStat('st')}catch(_){Sx={s:'none',t:''}}const on=GSALL.filter(x=>!BC.off[x.name]);return `<div class="hubt ${Sx.s}" style="font-size:12.5px"><span class="hubi">${HICO[Sx.s]}</span><span class="hubx"><b>Data stasiun</b><small>${on.length} dari ${GSALL.length} dipakai · ${Sx.s==='ok'?esc((IMP.st&&IMP.st.f)||''):Sx.s==='def'?'data contoh':Sx.t}</small></span><button type="button" class="btn sg hubg" data-flow="0" title="Ubah di 1.1 Impor data">Ubah<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>${BCMSG}`})();
 let h=`<div class="card"><h2>Data stasiun dan kecocokan awal</h2><div class="sub">Pilih stasiun pembanding, lalu periksa seberapa dekat hujan GPM areal (rata-rata ${GPMALL.length} titik) dengan stasiun pada hari yang sama, sebelum dikoreksi.</div>${S1}
 <div class="sc mt"><table><tr><th>Pakai</th><th>Stasiun</th><th>Periode</th><th>Hari data (dalam rentang ${YR[0]}–${YR[1]})</th><th>Tahun diragukan (data identik)</th></tr>
 ${st.map(r=>`<tr><td><input type="checkbox" data-st="${esc(r.nm)}" ${BC.off[r.nm]?'':'checked'}></td><td>${esc(r.nm)}</td><td>${r.a} s/d ${r.b}</td><td>${f(r.n,0)}</td><td style="white-space:normal">${r.dup.length?'<b style="color:var(--c2)">'+r.dup.join(', ')+'</b>':'-'}</td></tr>`).join('')||'<tr><td colspan="5">Belum ada data stasiun.</td></tr>'}</table></div>
 ${st.some(r=>r.dup.length)?'<div class="w">Terdeteksi tahun dengan data harian identik pada stasiun yang sama, kemungkinan salah salin (copy-paste). Tahun itu tidak dipakai untuk menghitung koefisien selama opsi di bawah aktif. Periksa data aslinya.</div>':''}
 <div class="g"><div><label>Lag GPM terhadap stasiun (hari)</label><select id="bclag">${[-1,0,1].map((l,i)=>`<option value="${l}"${BC.lag==l?' selected':''}>${l>0?'+':''}${l}${CF&&CF.lr&&isFinite(CF.lr[i])?' (r = '+f(CF.lr[i],3)+')':''}</option>`).join('')}</select><small>Pilih lag dengan r terbesar</small></div></div>
 <label class="ck mt"><input type="checkbox" id="bcdup" ${BC.skipdup?'checked':''}> Abaikan tahun stasiun yang datanya identik dengan tahun lain</label>`;
 if(!CF){h+='<div class="er mt">Pilih minimal satu stasiun dan pastikan data GPM ada.</div></div>';$('#p4').innerHTML=h;BCMSG='';return}
 if(CF.err){h+='<div class="er mt">'+esc(CF.err)+'</div></div>';$('#p4').innerHTML=h;BCMSG='';return}
 const e=effect(),m=CF.m,c=CF.cv,v=validity(),cc=cmp();
 h+=`<div class="k mt"><div><b>${f(CF.n,0)}</b><span>hari berpasangan</span></div><div><b>${f(m.pb,1)}%</b><span>PBIAS GPM sebelum koreksi</span></div><div><b>${f(m.r,3)}</b><span>korelasi r (harian)</span></div></div>
  <div class="sc"><table><tr><th>Stasiun</th><th>Hari</th><th>Σ stasiun (mm)</th><th>Σ GPM (mm)</th><th>Rasio Σst/ΣGPM</th><th>r</th><th>r bulanan (Modul 1: &gt; 0,6)</th><th>RMSE (mm)</th><th>PBIAS (%)</th><th>KGE</th><th>POD</th><th>CSI</th></tr>
  ${st.filter(r=>!BC.off[r.nm]).map(r=>r.m?`<tr><td>${esc(r.nm)}</td><td>${f(r.m.n,0)}</td><td>${f(r.m.so,0)}</td><td>${f(r.m.sg,0)}</td><td><b>${f(r.m.coef,3)}</b></td><td>${f(r.m.r,3)}</td><td>${isFinite(r.rb.r)?`<span class="${r.rb.r>0.6?'vok':'vng'}">${f(r.rb.r,3)} ${r.rb.r>0.6?'✓':'!'}</span>`:'-'}</td><td>${f(r.m.rmse,2)}</td><td>${f(r.m.pb,1)}</td><td>${f(r.m.kge,3)}</td><td>${f(r.m.pod,2)}</td><td>${f(r.m.csi,2)}</td></tr>`:`<tr><td>${esc(r.nm)}</td><td colspan="11">data berpasangan kurang dari 10 hari</td></tr>`).join('')}
  <tr style="font-weight:700"><td>Gabungan terpilih</td><td>${f(m.n,0)}</td><td>${f(m.so,0)}</td><td>${f(m.sg,0)}</td><td>${f(m.coef,3)}</td><td>${f(m.r,3)}</td><td>${(b=>isFinite(b.r)?f(b.r,3):'-')(rBul(pairs(GSALL.filter(x=>!BC.off[x.name]))))}</td><td>${f(m.rmse,2)}</td><td>${f(m.pb,1)}</td><td>${f(m.kge,3)}</td><td>${f(m.pod,2)}</td><td>${f(m.csi,2)}</td></tr></table></div>
  <div class="sm mt">PBIAS = (Σ GPM − Σ stasiun) ÷ Σ stasiun (negatif berarti GPM lebih rendah dari stasiun). POD dan CSI memakai ambang hujan 1 mm/hari. Korelasi harian rendah wajar karena membandingkan data titik dengan rata-rata area.</div><div class="sm"><span>r bulanan: korelasi jumlah hujan bulanan stasiun dan GPM (bulan dengan ≥ 90% hari berpasangan). Modul 1 BTB 2022 subbab 4.1 menyarankan stasiun dengan r ≤ 0,6 tidak dipakai sebagai acuan koreksi.</span>${st.some(r=>!BC.off[r.nm]&&isFinite(r.rb.r)&&r.rb.r<=0.6)?' <b style="color:var(--c2)">'+st.filter(r=>!BC.off[r.nm]&&isFinite(r.rb.r)&&r.rb.r<=0.6).map(r=>esc(r.nm)).join(', ')+'</b> <span>r bulanan ≤ 0,6: pertimbangkan untuk tidak dicentang.</span>':''}</div>${dt('Usulan batas hujan ringan',lightHtml())}</div>
 <div class="card"><h2>Metode dan koefisien koreksi</h2><div class="sub">Pilih metode, lalu bandingkan status validitasnya dengan metode lain pada tabel di bawah. Tombol "Pakai" langsung mengganti metode. MAE = rata-rata selisih peluang tak terlampaui (Weibull, i/(n + 1)) antara stasiun dan GPM terkoreksi pada kedalaman hujan yang sama.</div>
 <div class="g"><div><label>Metode koefisien</label><select id="bcmeth"><option value="rasio"${BC.meth=='rasio'?' selected':''}>Rasio total (Σ stasiun ÷ Σ GPM)</option><option value="mae"${BC.meth=='mae'?' selected':''}>Satu koefisien, trial and error MAE</option><option value="bin"${BC.meth=='bin'?' selected':''}>Per interval hujan</option><option value="qm"${BC.meth=='qm'?' selected':''}>Quantile mapping empiris (untuk ekstrem)</option></select></div>
  ${BC.meth=='mae'?`<div><label>Deret untuk trial and error MAE</label><select id="bcser"><option value="harian"${BC.ser=='harian'?' selected':''}>Semua hari (harian)</option><option value="amax"${BC.ser=='amax'?' selected':''}>Maksimum tahunan</option></select></div>`:''}
  ${BC.meth=='rasio'?`<div><label>Mode koefisien</label><select id="bcmode"><option value="global"${BC.mode=='global'?' selected':''}>Tunggal (seluruh tahun)</option><option value="monthly"${monthlyOn()?' selected':''}>Bulanan (12 koefisien)</option></select></div>`:''}
  ${monthlyOn()?`<div><label>Minimal hari per bulan</label><input id="bcn" type="number" min="5" step="5" value="${BC.nmin}"></div>`:''}</div>
 ${BC.meth=='bin'?binPanel():''}
 <div class="k mt">${(()=>{const vv=validity();return vv?`<div><b style="color:${VC(vv.st)}">${vv.st}</b><span>status validitas metode ini (${vv.rows.filter(x=>x[3]===false).length} dari ${vv.rows.length} kriteria belum terpenuhi; rincian di ${noJ(4,'Validitas','2.3')})</span></div>`:''})()}<div><b>${f(CF.glob,3)}</b><span>${BC.meth=='bin'?'koefisien efektif (tabel interval)':BC.meth=='qm'?'koefisien efektif (quantile mapping)':BC.meth=='mae'?'koefisien (trial and error MAE)':'koefisien tunggal (rasio)'}</span></div><div><b>${f(e.raw,0)} → ${f(e.cor,0)} mm</b><span>hujan tahunan GPM rata-rata, asli → terkoreksi</span></div></div>
 ${bcCmpHtml()}
 <div class="mt"><button class="btn" data-gen id="genbtn" type="button">Buat koreksi otomatis</button> <span class="sm">Aplikasi menentukan batas interval, batas hujan ringan, dan faktor dari data Anda, menguji 7 kandidat metode dengan uji silang, lalu memilih metode dengan jumlah peringkat terbaik dari 6 ukuran.</span></div>
 ${genHtml()}
 ${BC.meth=='bin'?dt('Tabel koefisien per interval hujan',binHtml()):''}${BC.meth=='qm'?dt('Fungsi quantile mapping',qmHtml(),'qmbox'):''}${BC.meth=='mae'?dt('Kurva trial and error MAE',maeHtml()):''}${BC.meth=='rasio'?dt('Koefisien bulanan',`${BC.meth=='rasio'?`<div class="sc mt"><table><tr><th>Bulan</th>${MONS.map(x=>`<th>${x}</th>`).join('')}</tr><tr><td>Hari berpasangan</td>${CF.mn.map(v=>`<td>${f(v,0)}</td>`).join('')}</tr><tr><td>Koefisien bulanan</td>${CF.month.map((v,i)=>`<td${CF.mn[i]<BC.nmin?' style="color:var(--mu)"':''}>${f(v,3)}</td>`).join('')}</tr></table></div>
  <div class="sm">${monthlyOn()?`Koefisien bulanan dipakai. Bulan dengan hari berpasangan kurang dari ${BC.nmin} (abu-abu) memakai koefisien tunggal.`:'Koefisien bulanan hanya informasi; mode tunggal yang dipakai. Pilih mode bulanan bila koefisien berbeda nyata antarbulan.'}</div>`:''}`):''}
 <div class="w">Koefisien dihitung dari periode tumpang tindih stasiun dan GPM, lalu dikalikan ke seluruh deret GPM pada rentang tahun yang dipilih, termasuk tahun sebelum stasiun beroperasi. Itu mengasumsikan bias GPM relatif stabil dari tahun ke tahun.</div></div>
 <div class="card">${valHtml()}${(()=>{const bad=v?v.rows.map((x,i)=>x[3]===false?(i<PLAIN.length?PLAIN[i]:'Ada stasiun yang tidak cocok setelah koreksi: '+v.sts.filter(q=>q.st=='TIDAK VALID').map(q=>esc(q.nm)).join(', ')+'.'):null).filter(Boolean):[];return bad.length?'<div class="w">Yang perlu diperhatikan:<ul style="margin:6px 0 0 18px;padding:0">'+bad.map(x=>'<li>'+x+'</li>').join('')+'</ul></div>':''})()}
 ${c?`<div class="sc mt"><table><tr><th>Validasi silang (kalibrasi ${f(c.n1,0)} hari pertama, uji ${f(c.n2,0)} hari berikutnya)</th><th>Tanpa koreksi</th><th>Koefisien tunggal</th><th>Koefisien bulanan</th></tr><tr><td>PBIAS (%)</td><td>${f(c.pbB,1)}</td><td>${f(c.pbG,1)}</td><td>${f(c.pbM,1)}</td></tr><tr><td>RMSE (mm)</td><td>${f(c.rB,2)}</td><td>${f(c.rG,2)}</td><td>${f(c.rM,2)}</td></tr></table></div>`:''}
 ${dt('Kurva peluang terlampaui hujan harian: sebelum dan sesudah koreksi',exHtml())}${dt('Peluang terlampaui hujan maksimum tahunan (HHMT): stasiun dan GPM',hhHtml(),'hhbox')}</div>
 <div class="card"><h2>Keputusan: pakai GPM terkoreksi</h2><div class="sub">Centang bila status validitas VALID atau VALID BERSYARAT dan catatan di atas dapat diterima. Hujan rencana (tab 4) dan hidrograf (tab 5) lalu memakai GPM terkoreksi.</div>
 <div class="k">${v?`<div><b style="color:${VC(v.st)}">${v.st}</b><span>status metode ${esc(methLbl())}</span></div>`:''}<div><b>× ${f(CF.glob,3)}</b><span>koefisien efektif</span></div></div>
 <label class="ck mt"><input type="checkbox" id="bcuse" ${BC.use?'checked':''}> <b>Ya, pakai GPM terkoreksi untuk tab 4 Hujan rencana dan tab 5 Hidrograf</b></label>
 <div class="k mt"><div><b>${f(e.raw,0)} → ${f(e.cor,0)} mm</b><span>hujan tahunan rata-rata, asli → terkoreksi</span></div>${cc&&cc.rw.T.indexOf(100)>=0?`<div><b>${f(cc.rw.gumbel[cc.rw.T.indexOf(100)],0)} → ${f(cc.cr.gumbel[cc.rw.T.indexOf(100)],0)} mm</b><span>hujan rencana 100 tahun (Gumbel), asli → terkoreksi</span></div>`:''}</div>
 ${(()=>{const i=cc?cc.rw.T.indexOf(100):-1;if(i<0)return '';const a=cc.rw.gumbel[i],b=cc.cr.gumbel[i];return b<a*0.99?`<div class="w mt"><b>Hujan rencana 100 tahun turun ${f((1-b/a)*100,1)}% sesudah koreksi.</b> Periksa apakah ekor atas terpotong oleh maks stasiun yang pendek${BC.meth==='qm'&&BC.qmEkor==='p100'?'; jalankan Uji batas ekor di '+noJ(4,'Metode dan koefisien','2.2'):''}.</div>`:''})()}
 ${dt('Rincian GPM sebelum dan sesudah koreksi per titik',cmpHtml())}</div>`;
 $('#p4').innerHTML=h;BCMSG=''}
// ----- impor -----

const nkey=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,''),nnum=t=>{const m=String(t||'').match(/(\d+)\s*$/);return m?m[1]:null};
function coordFromRow(a){const v=a.filter(x=>isFinite(x));if(v.length>=4){const [x1,y1,x2,y2]=v.slice(0,4),w=Math.min(x1,x2),e=Math.max(x1,x2),so=Math.min(y1,y2),no=Math.max(y1,y2);if(e>w&&no>so&&Math.abs(w)<=180&&Math.abs(so)<=90)return mkC(w,so,e,no)}
 if(v.length>=2){let lo=v[0],la=v[1];if(Math.abs(lo)<=11&&Math.abs(la)>=90){const t=lo;lo=la;la=t}if(Math.abs(lo)<=180&&Math.abs(la)<=90)return ctrC(lo,la,PG.cell/2)}return null}
function readCoords(S,crd){const found={},h=PG.cell/2;
 (crd||[]).forEach(r=>{if(!r||r[0]===null||r[0]===undefined||r[0]==='')return;const nm=String(r[0]).trim(),nums=r.slice(1).filter(x=>x!==null&&x!==''&&!isNaN(NUM(x))).map(NUM),c=coordFromRow(nums);if(c)found[nm]=c});
 const out={},keys=Object.keys(found);
 S.forEach(s=>{let c=null;const k=nkey(s.name);let hit=keys.find(q=>nkey(q)===k)||(nnum(s.name)&&keys.find(q=>nnum(q)===nnum(s.name)&&(/gpm/i.test(q)===/gpm/i.test(s.name)||/^\s*\d+\s*$/.test(q))));
  if(hit)c=found[hit];else{const m=String(s.name).match(/-?\d+[.,]\d+/g);if(m&&m.length>=2)c=coordFromRow(m.map(x=>parseFloat(x.replace(',','.'))))}
  if(c)out[s.name]=c});return out}
function applyGPM(S,fname){const isG=s=>/gpm/i.test(s.name);let G=S.filter(isG),O=S.filter(s=>!isG(s));if(!G.length){G=S;O=[]}if(!G.length)throw new Error('Tidak ditemukan kolom tanggal dan angka. Pastikan satu kolom berisi tanggal dan kolom lain berisi curah hujan.');
 const sv=[GPMALL,GSALL,SRC,YR,CF,{...BC}];try{GPMALL=G;if(O.length)GSALL=O;SRC=fname;YR=yearsOf(GPMALL);BC.use=false;bcCompute();const res=computeR();if(res.err)throw new Error(res.err);R=res}catch(er){[GPMALL,GSALL,SRC,YR,CF]=sv;Object.assign(BC,sv[5]);throw er}
 return{g:G.length,o:O.length}}
function applyStations(S){const O=S.filter(s=>!/gpm/i.test(s.name));if(!O.length)throw new Error('Tidak ada kolom stasiun (kolom bernama “GPM …” diabaikan).');GSALL=O;BC.off={};bcCompute();return O.length}
function readSeries(fl,done,fail){const rd=new FileReader();rd.onerror=()=>fail('File tidak bisa dibaca.');rd.onload=ev=>{try{if(typeof XLSX==='undefined')throw new Error('Pustaka pembaca Excel gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.');
 const wb=XLSX.read(ev.target.result,{type:'array'});let S=[],par=null;let crd=[];wb.SheetNames.forEach(nm=>{const rows=XLSX.utils.sheet_to_json(wb.Sheets[nm],{header:1,raw:true,defval:null}),k=nm.trim().toLowerCase();if(k==='das')par=rows;else if(/^(grid|batas|koordinat|coord|bounds|sel)/.test(k))crd=crd.concat(rows);else S=S.concat(parseTable(nm,rows))});S.forEach(s=>s.pts.sort((a,b)=>a[0]-b[0]));done(S,par,crd)}catch(er){fail(er.message)}};rd.readAsArrayBuffer(fl)}
