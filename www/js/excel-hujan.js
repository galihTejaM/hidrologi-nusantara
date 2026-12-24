// ===== Excel analisa: tabel hujan pelengkap, seluruhnya rumus =====
// Lembar: Hujan wilayah (bobot titik), Uji homogenitas (Pettitt, SNHT), PMP Hershfield, ARF, IDF, Rasional.
// Rumus mengikuti pmpFull dan arfF (uji-data-arf.js), idfFit dan rsCard (idf-rasional.js), pettitt dan snhtT (sajian.js).
// Rujukan: Hershfield (1961) dan WMO-No. 1045 (2009) untuk PMP; Leclerc & Schaake (1972), SNI 2415:2016, ARR 2019, Bell (1976) untuk ARF;
// Sosrodarsono & Takeda (1977) untuk IDF; Pettitt (1979) dan Alexandersson (1986) untuk homogenitas.
(function(root){'use strict';
const CARA_ARF=[['none','Tidak dipakai'],['tp29','TP-29'],['pusair','Pusair'],['ioh','IOH (SNI 2415)'],['arr','ARR 2019'],['man','Satu nilai manual'],['mant','Manual per kala ulang'],['emp','Empiris dari data']];
const RUMUS_IDF=[['best','Terbaik'],['tal','Talbot'],['she','Sherman'],['ish','Ishiguro']];
const WT=['8CCFC2','5DB9AE','359F9F','26859A','286B94','2F5D9B','434A98','5B3D93','732F87','881F72','8C1650','6B0F2E'];// terang ke gelap menurut kala ulang

// ---------- data dari aplikasi (browser) ----------
function data(L){/* global R,GPMALL,GSALL,PG,PGM,AW,YR,BC,ARF,ARRK,IDF,IDFT,RS,pgCompute,okCF,coefAt,yrOf,stValid,annMaxY,computeR,pmpFull,pmpArea,arfK,arfMan,arfEmp,idfData,idfHrMax,idfFit,idfI,peCum,scsS,pq */
 const o={},coba=f=>{try{return f()}catch(_){return null}},met=L.met;
 o.wil=coba(()=>{const C=PG.apply?pgCompute():null,nm=GPMALL.map(s=>s.name),on=C?C.per.filter(e=>e.poly.on):[],geo=PG.method==='grid'||PG.method==='thiessen';
  const w={nm,cara:AW?PGM[PG.method]:'rata-rata aritmetik semua titik (bobot sama)',metode:AW?PG.method:'sama',xy:nm.map(n=>{const c=PG.coords[n];return c&&isFinite(c.lon)&&isFinite(c.lat)?[c.lon,c.lat]:null}),
   bobot:nm.map(n=>AW?AW[n]||0:1/nm.length),sub:AW?on.map(e=>({nm:e.poly.name||'sub-DAS',A:e.poly.area,v:nm.map(n=>{const i=C.P.findIndex(q=>q.name===n),b=i<0?0:e.w[i];return geo?b*(PG.method==='grid'?e.poly.cover*e.poly.area:e.poly.area):b})})):[]};
  // bobot yang dipakai dan bobot dari peta harus sama; bila peta sudah berubah, bobot yang dipakai ditulis apa adanya
  if(AW&&nm.some((n,j)=>{const i=C?C.P.findIndex(q=>q.name===n):-1;return Math.abs((i<0?0:C.tot[i])-w.bobot[j])>1e-9}))w.sub=[];
  // tanggal hujan wilayah terbesar tiap tahun beserta hujan tiap titik pada tanggal itu
  const G=getA(),mk={};G.forEach((v,t)=>{const y=yrOf(t);if(y<YR[0]||y>YR[1])return;const x=okCF()?v*coefAt(t):v;if(!mk[y]||x>mk[y].x)mk[y]={x,t,v}});
  const cari=GPMALL.map(s=>new Map(s.pts));w.maks=Object.keys(mk).map(Number).sort((a,b)=>a-b).map(y=>({y,t:mk[y].t,v:mk[y].v,p:cari.map(m=>{const v=m.get(mk[y].t);return isFinite(v)?v:null})}));return w});
 o.pmp=coba(()=>{const[y0,y1]=YR,cor=okCF(),S=[];
  const tambah=(jenis,nm,yv)=>{const x=yv.map(p=>p[1]).filter(isFinite),p=x.length>=3?pmpFull(x):null;S.push({jenis,nm,yv,app:p&&{pmp:p.pmp,Km:p.Km,Xc:p.Xc,Sc:p.Sc}})};
  GPMALL.forEach(s=>{const by={};s.pts.forEach(([t,v])=>{const y=yrOf(t);if(y<y0||y>y1)return;const w=cor?v*coefAt(t):v;if(!(y in by)||w>by[y])by[y]=w});tambah('Titik GPM',s.name,Object.keys(by).sort().map(y=>[+y,by[y]]))});
  if(cor){const r=computeR(false);if(r&&!r.err)tambah('GPM wilayah','Sebelum koreksi bias',r.years.map((y,i)=>[y,r.am[i]]))}
  GSALL.filter(s=>!BC.off[s.name]).forEach(s=>tambah('Stasiun',s.name,annMaxY(stValid(s))));
  const P=pmpFull(R.am);return{S,app:P?{pmp:P.pmp,Km:P.Km,Xc:P.Xc,Sc:P.Sc}:null}});
 o.arf=coba(()=>{const E=coba(()=>arfEmp(met));return{m:ARF.m,v:ARF.v>0&&ARF.v<=1?ARF.v:1,pmp:!!ARF.pmp,f113:!!ARF.f113,reg:ARF.reg,K:Object.entries(ARRK).map(([k,x])=>({k,n:x.n,c:x.c})),
  man:R.T.map(t=>arfMan(t)),manP:arfMan('pmp'),pt:R.T.map((_,i)=>E&&E.ok&&isFinite(E.pt[i])?E.pt[i]:null),src:ARF.src==='st'?'stasiun hujan':'sel GPM',app:R.T.map(t=>arfK(0,t)),appP:arfK(1)}});
 o.idf=coba(()=>{const I=idfData(),H=I.src==='hr'?idfHrMax():null,Tt=R.T.filter(t=>t>=2);return{src:I.src,eq:IDF.eq,T:Tt,Tapp:IDFT.slice(),dur:I.pts[IDFT[0]].map(p=>p[0]),hr:H&&{D:H.D,ys:H.ys,v:H.ys.map(y=>H.D.map(d=>H.by[y][d]))},pts:I.pts,fit:Object.fromEntries(IDFT.map(t=>{const F=idfFit(I.pts[t]);return[t,{tal:F.F.tal,she:F.F.she,ish:F.F.ish,best:F.best}]}))}});
 o.ras=coba(()=>{const Z=scsS(L.CN);return{cm:RS.cm,C:RS.C,rows:R.T.filter(t=>t>=2).map(T=>{const R24=pq(met,R.T.indexOf(T))*arfK(0,T),I=idfI(T,L.tc*60),C=RS.cm==='scs'?(R24>0?peCum(R24,Z)/R24:0):RS.C;return{T,I,C,Q:0.278*C*I*L.A}})}});
 o.hom=coba(()=>{const x=R.am,n=x.length,J=root.HidroSajian;if(n<10||!J)return null;return{P:J.pettitt(x),S:J.snhtT(x),kr:J.snhtKrit(n)}});
 return o}

// ---------- alat bantu bersama (juga dipakai excel-banjir.js dan excel-waduk.js) ----------
function alat({set,NM,ft}){
 const lebar=(ws,L)=>L.forEach(([a,b,w])=>{for(let i=a;i<=b;i++)ws.getColumn(i+1).width=w});
 // baris parameter: A keterangan, B nilai, C rumus atau catatan
 const par=(ws,z,nm,ket,f,nf,o={})=>{const F=typeof f==='string'&&f.startsWith('=');set(ws,'A'+z,ket,{b:1});set(ws,'B'+z,f,Object.assign({nf:nf||'0.000'},F?(o.ok?{ok:1}:{b:1}):o.ap?{ap:1}:{in:1}));set(ws,'C'+z,F?ft('B'+z):o.cat||'',{mu:1});if(nm)NM(ws,'B'+z,nm);if(o.list)ws.getCell('B'+z).dataValidation={type:'list',allowBlank:false,formulae:[o.list]}};
 return{lebar,par}}

// ---------- lembar ----------
// c = alat bantu dari build() di excel-analisa.js
function isi(c,D){const H=D.hj;if(!H)return;const{wb,set,head,title,sec,col,NM,graf,uji,ft,vb,W4}=c,bulat=v=>typeof v==='number'&&isFinite(v)?v:null;
 const{lebar,par}=alat(c);
 const RT=z=>`INDEX(Frek_tabel,MATCH(${z},Frek_T,0),MATCH(Metode_hujan,Frek_judul,0))`,nmT=t=>'T = '+t+' tahun';

 // --- Hujan wilayah ---
 if(H.wil&&H.wil.nm.length){const W=H.wil,n=W.nm.length,ws=wb.addWorksheet('Hujan wilayah',{views:[{state:'frozen',xSplit:1,ySplit:3}]}),cA=1,cZ=n,a=col(cA),b=col(cZ);title(ws,'Hujan wilayah dari hujan titik','Hujan wilayah = Σ(bobot × hujan titik) ÷ Σ bobot. Cara bobot: '+W.cara+'.');
  lebar(ws,[[0,0,34],[1,n,14],[n+1,n+3,16]]);head(ws,5,1,['Titik',...W.nm],30);
  ['Bujur (°)','Lintang (°)'].forEach((t,i)=>{set(ws,'A'+(6+i),t,{b:1});W.xy.forEach((p,j)=>set(ws,col(1+j)+(6+i),p?p[i]:'-',{in:1,nf:'0.000'}))});
  let z=9;const m=W.sub.length,geo=W.metode==='grid'||W.metode==='thiessen';
  if(m){sec(ws,z++,geo?'Luas irisan tiap sub-DAS dengan daerah pengaruh titik (km², diukur aplikasi di peta)':W.metode==='isohyet'?'Bobot titik tiap sub-DAS (interpolasi jarak terbalik, dihitung aplikasi di peta)':'Bobot titik tiap sub-DAS',n+3);
   head(ws,z,1,['Sub-DAS',...W.nm,'Luas (km²)',...(geo?['Jumlah irisan (km²)']:[])],30);const s0=z+1,s1=z+m,lu=col(n+1);
   W.sub.forEach((s,i)=>{const r=s0+i;set(ws,'A'+r,s.nm,{b:1});s.v.forEach((v,j)=>set(ws,col(1+j)+r,W.metode==='aritmetik'?`=1/COUNT($${a}$6:$${b}$6)`:v,{[W.metode==='aritmetik'?'b':'ap']:1,nf:geo?'#,##0.00':'0.0000'}));set(ws,lu+r,s.A,{ap:1,nf:'#,##0.00'});if(geo)set(ws,col(n+2)+r,`=SUM(${a}${r}:${b}${r})`,{b:1,nf:'#,##0.00'})});
   z=s1+2;head(ws,z,1,['Bobot terhadap luas DAS',...W.nm,'Jumlah'],30);z++;set(ws,'A'+z,'Bobot yang dipakai',{b:1,bold:1});
   // sel grid dinormalkan terhadap jumlah irisan, Thiessen terhadap luas sub-DAS (sama dengan pgCompute)
   for(let j=0;j<n;j++){const k=col(1+j),L=`$${lu}$${s0}:$${lu}$${s1}`,J=`$${col(n+2)}$${s0}:$${col(n+2)}$${s1}`,V=`${k}${s0}:${k}${s1}`;set(ws,k+z,W.metode==='grid'?`=SUMPRODUCT(${V}/${J},${L})/SUM(${L})`:W.metode==='thiessen'?`=SUM(${V})/SUM(${L})`:`=SUMPRODUCT(${V},${L})/SUM(${L})`,{ok:1,nf:'0.0000'})}
  }else{head(ws,z,1,['Bobot',...W.nm,'Jumlah'],30);z++;set(ws,'A'+z,'Bobot yang dipakai',{b:1,bold:1});for(let j=0;j<n;j++)set(ws,col(1+j)+z,W.metode==='sama'?`=1/${n}`:W.bobot[j],{[W.metode==='sama'?'ok':'ap']:1,nf:'0.0000'})}
  set(ws,col(n+1)+z,`=SUM(${a}${z}:${b}${z})`,{b:1,nf:'0.0000'});if(W.metode==='sama'||m)W.bobot.forEach((v,j)=>uji('Hujan wilayah','Bobot '+W.nm[j],ws,col(1+j)+z,v));NM(ws,`${a}${z}:${b}${z}`,'Bobot_titik');
  graf(ws,n+5,4,520,300,'Bobot tiap titik hujan',{jenis:'batang',sbX:'A5',nfY:'0.00',seri:[['A'+z,`${a}5:${b}5`,`${a}${z}:${b}${z}`,W4[0]]]});
  z+=2;sec(ws,z++,'Hujan wilayah pada hari hujan terbesar tiap tahun (mm, sebelum koreksi bias)',n+3);head(ws,z,1,['Tanggal',...W.nm,'Hujan wilayah','Lembar Hujan harian','Selisih'],30);
  const ada=!!(D.harian&&D.harian.t.length);W.maks.forEach((q,i)=>{const r=z+1+i,P=`${a}${r}:${b}${r}`,u=col(n+1)+r;set(ws,'A'+r,new Date(q.t),{b:1,nf:'yyyy-mm-dd'});ws.getCell('A'+r).alignment={horizontal:'left'};q.p.forEach((v,j)=>set(ws,col(1+j)+r,v,{in:1,nf:'0.0'}));
   set(ws,u,`=SUMPRODUCT(Bobot_titik,${P})/SUMPRODUCT(Bobot_titik*ISNUMBER(${P}))`,{ok:1,nf:'0.00'});uji('Hujan wilayah','Hujan wilayah terbesar '+q.y,ws,u,q.v);if(ada){set(ws,col(n+2)+r,`=INDEX(HH_gpm,MATCH(A${r},HH_tgl,0))`,{b:1,nf:'0.00'});set(ws,col(n+3)+r,`=${u}-${col(n+2)}${r}`,{b:1,nf:'0.00'})}})}

 // --- Uji homogenitas ---
 if(H.hom){const n=D.am.length,ws=wb.addWorksheet('Uji homogenitas',{views:[{state:'frozen',ySplit:3}]}),z0=5,z1=z0+n-1;title(ws,'Uji titik perubahan (homogenitas)','Mencari tahun ketika rata-rata hujan maksimum tahunan berubah, taraf nyata 5%.');
  ws.columns=[{width:46},{width:14},{width:62},{width:3},{width:8},{width:10},{width:12},{width:14},{width:12},{width:12},{width:12},{width:12},{width:12}];
  head(ws,4,5,['t','Tahun','R (mm)','Σ sgn(xt − xj)','Ut Pettitt','|Ut|','z baku','Σ z','Tk SNHT'],32);
  for(let i=0;i<n;i++){const z=z0+i,g=i<n-1;set(ws,'E'+z,i+1,{b:1});set(ws,'F'+z,`=INDEX('Data hujan'!$B$6:$B$${5+n},E${z})`,{b:1});set(ws,'G'+z,`=INDEX(R_maks,E${z})`,{b:1,nf:'0.0'});
   set(ws,'H'+z,`=SUMPRODUCT(SIGN(G${z}-R_maks))`,{b:1,nf:'0'});set(ws,'I'+z,i?`=I${z-1}+H${z}`:`=H${z}`,{b:1,nf:'0'});if(g)set(ws,'J'+z,`=ABS(I${z})`,{b:1,nf:'0'});
   set(ws,'K'+z,`=(G${z}-X_rerata)/X_sd`,{b:1,nf:'0.000'});set(ws,'L'+z,i?`=L${z-1}+K${z}`:`=K${z}`,{b:1,nf:'0.000'});if(g)set(ws,'M'+z,`=E${z}*(L${z}/E${z})^2+(n_data-E${z})*(L${z}/(n_data-E${z}))^2`,{b:1,nf:'0.00'})}
  const J=`$J$${z0}:$J$${z1-1}`,M=`$M$${z0}:$M$${z1-1}`;let z=4;const p=(nm,k,f,nf,o)=>par(ws,z++,nm,k,f,nf,o);
  sec(ws,z++,'Pettitt (1979)',3);p('Pettitt_K','K = maks |Ut|',`=MAX(${J})`,'0',{ok:1});p('Pettitt_t','Data terakhir sebelum perubahan (urutan ke-)',`=MATCH(Pettitt_K,${J},0)`,'0');p('','Tahun terakhir sebelum perubahan',`=INDEX($F$${z0}:$F$${z1},Pettitt_t)`,'0');
  p('Pettitt_p','p ≈ 2·exp(−6K²/(n³ + n²))','=MIN(1,2*EXP(0-6*Pettitt_K^2/(n_data^3+n_data^2)))','0.0000',{ok:1});const rata=t=>{set(ws,'A'+z,'Rata-rata sebelum (mm)',{b:1});set(ws,'B'+z,`=SUMPRODUCT(($E$${z0}:$E$${z1}<=${t})*$G$${z0}:$G$${z1})/${t}`,{b:1,nf:'0.0'});set(ws,'C'+z,ft('B'+z),{mu:1});z++;set(ws,'A'+z,'Rata-rata sesudah (mm)',{b:1});set(ws,'B'+z,`=SUMPRODUCT(($E$${z0}:$E$${z1}>${t})*$G$${z0}:$G$${z1})/(n_data-${t})`,{b:1,nf:'0.0'});set(ws,'C'+z,ft('B'+z),{mu:1});z++};rata('Pettitt_t');
  p('','Kesimpulan Pettitt','=IF(Pettitt_p>0.05,"Homogen","Ada perubahan")','@',{ok:1});z++;
  sec(ws,z++,'SNHT (Alexandersson, 1986)',3);p('SNHT_T0','T0 = maks Tk; Tk = k·z̄₁² + (n − k)·z̄₂²',`=MAX(${M})`,'0.00',{ok:1});p('SNHT_k','Data terakhir sebelum perubahan (urutan ke-)',`=MATCH(SNHT_T0,${M},0)`,'0');p('','Tahun terakhir sebelum perubahan',`=INDEX($F$${z0}:$F$${z1},SNHT_k)`,'0');
  p('SNHT_kr','T0 kritis 5%',H.hom.kr,'0.00',{ap:1});vb(ws,'C'+(z-1),'snht');rata('SNHT_k');p('','Kesimpulan SNHT','=IF(SNHT_T0<=SNHT_kr,"Homogen","Ada perubahan")','@',{ok:1});
  [['K Pettitt',5,H.hom.P.K],['Letak perubahan Pettitt',6,H.hom.P.k],['p Pettitt',8,H.hom.P.p],['T0 SNHT',14,H.hom.S.T],['Letak perubahan SNHT',15,H.hom.S.k]].forEach(([k,b,v])=>uji('Uji homogenitas',k,ws,'B'+b,v));
  graf(ws,0,z+2,640,300,'Pettitt: Ut tiap tahun',{jenis:'batang',sbX:'F4',sbY:'I4',nfY:'0',seri:[['I4',`F${z0}:F${z1}`,`I${z0}:I${z1}`,W4[0]]]});graf(ws,0,z+20,640,300,'SNHT: Tk tiap tahun',{jenis:'batang',sbX:'F4',sbY:'M4',nfY:'0.0',seri:[['M4',`F${z0}:F${z1-1}`,`M${z0}:M${z1-1}`,W4[2]]]})}

 // --- PMP Hershfield ---
 if(H.pmp){const S=H.pmp.S,m=S.length+1,ws=wb.addWorksheet('PMP Hershfield',{views:[{state:'frozen',xSplit:1,ySplit:5}]}),b=col(m);title(ws,'PMP Hershfield untuk hujan 24 jam','PMP = 1,13 × (Xn terkoreksi + Km × Sn terkoreksi). Kolom hijau pertama adalah hujan wilayah yang dipakai untuk PMF.');
  lebar(ws,[[0,0,58],[1,m,15],[m+1,m+1,3],[m+2,m+7,12]]);head(ws,4,1,['Jenis deret','Hujan wilayah',...S.map(s=>s.jenis)],18);head(ws,5,1,['Deret','Yang dipakai',...S.map(s=>s.nm)],34);
  const th=[...new Set([...D.years,...S.flatMap(s=>s.yv.map(p=>p[0]))])].sort((x,y)=>x-y),d0=32,d1=d0+th.length-1;
  // tetapan regresi koreksi pencilan dan panjang data
  const kT=col(m+2),k5=col(m+6);head(ws,5,m+3,['N mulai','a rerata','b rerata','a simpangan','b simpangan'],34);[[0,1.0286,.0144,1.1455,.0045],[25,1.0179,.0121,1.1077,.0123],[35,1.043,.0097,1.1,.005],[45,1.0107,.0073,1.0923,-.0023]].forEach((r,i)=>r.forEach((v,j)=>set(ws,col(m+2+j)+(6+i),v,{b:1,nf:j?'0.0000':'0'})));
  NM(ws,`${kT}6:${k5}9`,'PMP_tetapan');set(ws,kT+'10','Garis regresi kurva Hershfield (1961): faktor = a × rasio + b.',{mu:1});
  const B=[['Jumlah data N','0'],['Hujan terbesar (mm)','0.0'],['Rata-rata Xn (mm)','0.0'],['Simpangan baku Sn (mm)','0.0'],['Rata-rata tanpa data terbesar Xn−m (mm)','0.0'],['Simpangan baku tanpa data terbesar Sn−m (mm)','0.0'],['Xn−m / Xn','0.000'],['Sn−m / Sn','0.000'],['Baris tetapan menurut N','0'],['Faktor pencilan Xn','0.0000'],['Faktor pencilan Sn','0.0000'],['Faktor panjang data Xn = 10^((−0,00762N + 0,38887)^(1/0,3))','0.0000'],['Faktor panjang data Sn = 10^((−0,00886N + 0,454877)^(1/0,4))','0.0000'],['Xn terkoreksi (mm)','0.0'],['Sn terkoreksi (mm)','0.0'],['Km = 10^((−0,00038·Xn + 1,108443)^(1/0,4))','0.00'],['Xm = Xn + Km·Sn (mm)','0.0'],['PMP = 1,13·Xm (mm)','0.0'],['PMP / hujan terbesar','0.00']];
  B.forEach((x,i)=>set(ws,'A'+(6+i),x[0],{b:1,bold:i===17}));head(ws,d0-1,1,['Tahun',...Array.from({length:m},(_,j)=>j?S[j-1].nm:'Yang dipakai')],34);th.forEach((y,i)=>{set(ws,'A'+(d0+i),y,{b:1});ws.getCell('A'+(d0+i)).alignment={horizontal:'left'}});set(ws,'A'+(d0-3),'Hujan harian maksimum tahunan (mm)',{bold:1});
  for(let j=0;j<m;j++){const k=col(1+j),X=`${k}$${d0}:${k}$${d1}`,z=i=>k+(6+i),s=j?S[j-1]:null,by=s?new Map(s.yv):null;
   th.forEach((y,i)=>{if(!s){if(D.years.includes(y))set(ws,k+(d0+i),`=INDEX(R_maks,${D.years.indexOf(y)+1})`,{b:1,nf:'0.0'})}else{const v=bulat(by.get(y));if(v!=null)set(ws,k+(d0+i),v,{in:1,nf:'0.0'})}});
   const app=s?s.app:H.pmp.app,jm=`SUMPRODUCT(ISNUMBER(${X})*(${X}<${z(1)}))`;if(!app){B.forEach((_,i)=>set(ws,z(i),i?'data kurang':`=COUNT(${X})`,{b:1,nf:'0'}));continue}
   [`=COUNT(${X})`,`=MAX(${X})`,`=AVERAGE(${X})`,`=STDEV(${X})`,`=SUMPRODUCT((${X}<${z(1)})*ISNUMBER(${X}),${X})/${jm}`,`=SQRT(SUMPRODUCT(ISNUMBER(${X})*(${X}<${z(1)})*(${X}-${z(4)})^2)/(${jm}-1))`,`=${z(4)}/${z(2)}`,`=${z(5)}/${z(3)}`,`=MATCH(${z(0)},$${kT}$6:$${kT}$9,1)`,
    `=INDEX(PMP_tetapan,${z(8)},2)*${z(6)}+INDEX(PMP_tetapan,${z(8)},3)`,`=INDEX(PMP_tetapan,${z(8)},4)*${z(7)}+INDEX(PMP_tetapan,${z(8)},5)`,`=10^(MAX(0,0.38887-0.00762*${z(0)})^(1/0.3))`,`=10^(MAX(0,0.454877-0.00886*${z(0)})^(1/0.4))`,
    `=${z(2)}*${z(9)}*${z(11)}`,`=${z(3)}*${z(10)}*${z(12)}`,`=10^(MAX(0,1.108443-0.00038*${z(13)})^(1/0.4))`,`=${z(13)}+${z(15)}*${z(14)}`,`=1.13*${z(16)}`,`=${z(17)}/${z(1)}`].forEach((f,i)=>set(ws,z(i),f,{[i===17||!j&&i>12?'ok':'b']:1,nf:B[i][1],bold:i===17}));
   uji('PMP dan ARF','PMP '+(s?s.jenis+' '+s.nm:'hujan wilayah'),ws,z(17),app.pmp);uji('PMP dan ARF','Km '+(s?s.jenis+' '+s.nm:'hujan wilayah'),ws,z(15),app.Km)}
  if(H.pmp.app)NM(ws,'B23','PMP_mm');set(ws,'A26','Faktor 1,13 mengubah hujan harian jam tetap menjadi hujan 24 jam sesungguhnya (Weiss, 1964; WMO-No. 1045, 2009).',{mu:1});
  graf(ws,m+2,12,560,300,'PMP dan hujan terbesar tiap deret (mm)',{jenis:'batang',sbX:'A5',nfY:'0',seri:[['A23',`B5:${b}5`,`B23:${b}23`,W4[0]],['A7',`B5:${b}5`,`B7:${b}7`,W4[1]]]})}

 // --- ARF tiap kala ulang ---
 if(H.arf){const F=H.arf,ws=wb.addWorksheet('ARF',{views:[{state:'frozen',ySplit:3}]}),n=D.T.length,z0=19,z1=z0+n-1,zp=z1+1;title(ws,'Faktor reduksi luas (ARF) tiap kala ulang','Hujan rencana wilayah = hujan frekuensi × ARF × faktor jam tetap. Pilih cara di sel kuning; banjir semua kala ulang ikut dihitung ulang.');
  ws.columns=[{width:40},{width:22},{width:16},...Array.from({length:12},()=>({width:14}))];const nm=k=>(CARA_ARF.find(x=>x[0]===k)||CARA_ARF[0])[1];
  par(ws,4,'ARF_cara','Cara ARF',nm(F.m),'@',{list:'"'+CARA_ARF.map(x=>x[1]).join(',')+'"',cat:'Pilih dari daftar'});par(ws,5,'ARF_no','Nomor cara','=MATCH(ARF_cara,{"'+CARA_ARF.map(x=>x[1]).join('","')+'"},0)','0');
  par(ws,6,'ARF_satu','ARF manual (satu nilai)',F.v,'0.000',{cat:'Dipakai bila cara = Satu nilai manual'});par(ws,7,'ARF_jam_tetap','Faktor jam tetap 1,13 untuk hujan rencana',F.f113?'Ya':'Tidak','@',{list:'"Ya,Tidak"',cat:'Weiss (1964); PMP sudah memuat 1,13'});par(ws,8,'ARF_untuk_PMP','ARF juga untuk PMP',F.pmp?'Ya':'Tidak','@',{list:'"Ya,Tidak"'});
  par(ws,9,'ARR_wilayah','Wilayah koefisien ARR 2019',(F.K.find(x=>x.k===F.reg)||F.K[0]).n,'@',{list:'"'+F.K.map(x=>x.n).join(',')+'"',cat:'Tropis Australia utara, terdekat dengan iklim Indonesia'});
  head(ws,11,1,['Koefisien ARR 2019 (tabel 2.4.2)','a','b','c','d','e','f','g','h','i'],18);F.K.forEach((x,i)=>{set(ws,'A'+(12+i),x.n,{b:1});x.c.forEach((v,j)=>set(ws,col(1+j)+(12+i),v,{b:1,nf:'0.00000'}))});const kz=11+F.K.length;set(ws,'A'+(kz+1),'Koefisien yang dipakai',{b:1,bold:1});
  for(let j=0;j<9;j++)set(ws,col(1+j)+(kz+1),`=INDEX(${col(1+j)}12:${col(1+j)}${kz},MATCH(ARR_wilayah,$A$12:$A$${kz},0))`,{b:1,nf:'0.00000'});const k=j=>`$${col(1+j)}$${kz+1}`;
  head(ws,18,1,['Kala ulang (tahun)','Hujan frekuensi (mm)','Tidak dipakai','TP-29','Pusair','IOH (SNI 2415)','ARR 2019','Satu nilai manual','Manual per kala ulang','Rata-rata R_T titik (mm)','Empiris','AEP untuk ARR','ARF dipakai','Faktor total','Hujan rencana wilayah (mm)'],46);
  const E='EXP(0-1.1*24^0.25)',arr=z=>{const A='MIN(MAX(A_DAS,10),30000)',q=`(0.3+LOG10(L${z}))`,r=`MIN(1,1-${k(0)}*(${A}^${k(1)}-${k(2)}*LOG10(1440))*1440^(0-${k(3)})+${k(4)}*${A}^${k(5)}*1440^${k(6)}*${q}+${k(7)}*10^(${k(8)}*${A})*${q})`;return `=IF(A_DAS<=1,1,IF(A_DAS>=10,${r},1-0.6614*(1-${r})*(A_DAS^0.4-1)))`};
  for(let i=0;i<=n;i++){const z=z0+i,pm=i===n;if(pm&&!(H.pmp&&H.pmp.app))break;set(ws,'A'+z,pm?'PMP':D.T[i],{b:1,bold:1});ws.getCell('A'+z).alignment={horizontal:'left'};set(ws,'B'+z,pm?'=PMP_mm':'='+RT('A'+z),{b:1,nf:'0.0'});set(ws,'C'+z,1,{b:1,nf:'0.000'});
   set(ws,'D'+z,`=1-${E}+${E}*EXP(0-0.01*A_DAS/2.58999)`,{b:1,nf:'0.000'});set(ws,'E'+z,'=MIN(1,1.62*A_DAS^(0-0.128))',{b:1,nf:'0.000'});set(ws,'F'+z,'=IF(A_DAS<=10,0.99,IF(A_DAS<=30,0.97,MIN(1,1.152-0.1233*LOG10(A_DAS))))',{b:1,nf:'0.000'});set(ws,'G'+z,arr(z),{b:1,nf:'0.000'});set(ws,'H'+z,'=ARF_satu',{b:1,nf:'0.000'});
   set(ws,'I'+z,pm?F.manP:F.man[i],{in:1,nf:'0.000'});if(pm){set(ws,'J'+z,'-',{b:1});set(ws,'K'+z,`=K${z-1}`,{b:1,nf:'0.000'})}else{set(ws,'J'+z,F.pt[i]==null?'-':F.pt[i],{ap:1,nf:'0.0'});set(ws,'K'+z,`=IF(ISNUMBER(J${z}),IF(J${z}>0,MIN(1,B${z}/J${z}),1),1)`,{b:1,nf:'0.000'})}
   set(ws,'L'+z,pm?0.0005:`=MIN(0.5,MAX(0.0005,1-EXP(-1/A${z})))`,{b:1,nf:'0.0000'});set(ws,'M'+z,`=INDEX(C${z}:K${z},CHOOSE(ARF_no,1,2,3,4,5,6,7,9))`,{b:1,nf:'0.000'});set(ws,'N'+z,pm?`=IF(ARF_untuk_PMP="Ya",M${z},1)`:`=M${z}*IF(ARF_jam_tetap="Ya",1.13,1)`,{ok:1,nf:'0.000'});set(ws,'O'+z,`=B${z}*N${z}`,{ok:1,bold:1,nf:'0.0'});
   uji('PMP dan ARF','Faktor ARF '+(pm?'PMP':nmT(D.T[i])),ws,'N'+z,pm?F.appP:F.app[i])}
  NM(ws,`A${z0}:A${z1}`,'ARF_kala_ulang');NM(ws,`N${z0}:N${z1}`,'ARF_faktor');if(H.pmp&&H.pmp.app)NM(ws,'N'+zp,'ARF_PMP');
  set(ws,'A'+(zp+2),'Empiris: ARF = R_T hujan wilayah ÷ rata-rata R_T tiap '+F.src+' (Bell, 1976); rata-rata R_T titik dari aplikasi untuk distribusi terpilih. ARR 2019 berlaku untuk AEP 50% sampai 0,05%.',{mu:1});
  const X=`A${z0}:A${z1}`;graf(ws,0,zp+4,640,320,'ARF tiap kala ulang menurut cara',{jenis:'garis',log:1,minX:1,sbX:'A18',nfY:'0.00',seri:[['D18',X,`D${z0}:D${z1}`,W4[0]],['E18',X,`E${z0}:E${z1}`,W4[1]],['F18',X,`F${z0}:F${z1}`,W4[2]],['G18',X,`G${z0}:G${z1}`,W4[3]],['M18',X,`M${z0}:M${z1}`,'14213D',{titik:1,besar:6}]]})}

 // --- Kurva IDF ---
 const I=H.idf;
 if(I&&I.T.length){const ws=wb.addWorksheet('IDF',{views:[{state:'frozen',xSplit:1,ySplit:3}]}),n=I.T.length,nd=I.dur.length,hr=I.src==='hr',a=j=>col(1+j);title(ws,'Kurva intensitas, durasi, dan kala ulang hujan (IDF)',hr?'Intensitas dari distribusi Gumbel tiap durasi pada data hujan jam-jaman.':'Intensitas Mononobe dari hujan harian rencana: I = (R24/24)·(24/t)^(2/3).');
  lebar(ws,[[0,0,30],[1,Math.max(n,13),14]]);par(ws,4,'IDF_rumus','Rumus untuk metode Rasional',(RUMUS_IDF.find(x=>x[0]===I.eq)||RUMUS_IDF[0])[1],'@',{list:'"'+RUMUS_IDF.map(x=>x[1]).join(',')+'"',cat:'Terbaik = simpangan rata-rata terkecil'});
  let z=6;if(hr){head(ws,z,1,['Hujan maksimum (mm), durasi',...I.hr.D.map(d=>d+' jam')],30);const y0=z+1,y1=z+I.hr.ys.length;I.hr.ys.forEach((y,i)=>{set(ws,'A'+(y0+i),y,{b:1});ws.getCell('A'+(y0+i)).alignment={horizontal:'left'};I.hr.v[i].forEach((v,j)=>set(ws,a(j)+(y0+i),bulat(v),{in:1,nf:'0.0'}))});
   z=y1+1;[['Rata-rata (mm)',j=>`=AVERAGE(${a(j)}${y0}:${a(j)}${y1})`],['Simpangan baku (mm)',j=>`=STDEV(${a(j)}${y0}:${a(j)}${y1})`],['α = 0,78·S',j=>`=0.78*${a(j)}${y1+2}`],['u = rata-rata − 0,5772·α',j=>`=${a(j)}${y1+1}-0.5772*${a(j)}${y1+3}`]].forEach(([t,f],i)=>{set(ws,'A'+(z+i),t,{b:1});I.hr.D.forEach((_,j)=>set(ws,a(j)+(z+i),f(j),{b:1,nf:'0.00'}))});z+=5}
  const gz=z-2;// baris u; α satu baris di atasnya
  head(ws,z,1,['Intensitas (mm/jam)',...I.T.map(t=>'T = '+t+' tahun')],30);const hz=z;set(ws,'A'+(z+1),'Kala ulang (tahun)',{b:1});set(ws,'A'+(z+2),'R24 sesudah ARF (mm)',{b:1});
  const zT=z+1,zR=z+2,p0=z+3,p1=p0+nd-1,W=j=>`${a(j)}$${p0}:${a(j)}$${p1}`,t_=`$A$${p0}:$A$${p1}`;
  I.T.forEach((t,j)=>{set(ws,a(j)+zT,t,{b:1,nf:'General'});set(ws,a(j)+zR,`=${RT(a(j)+zT)}*INDEX(ARF_faktor,MATCH(${a(j)}${zT},ARF_kala_ulang,0))`,{b:1,nf:'0.0'})});
  I.dur.forEach((d,i)=>{const r=p0+i;set(ws,'A'+r,d,{b:1,nf:'0" menit"'});ws.getCell('A'+r).alignment={horizontal:'left'};I.T.forEach((t,j)=>{set(ws,a(j)+r,hr?`=(${a(i)}$${gz}-${a(i)}$${gz-1}*LN(0-LN(1-1/${a(j)}$${zT})))/($A${r}/60)`:`=${a(j)}$${zR}/24*(24/($A${r}/60))^(2/3)`,{b:1,nf:'0.0'});const v=I.pts[t]&&I.pts[t][i];if(v)uji('IDF dan Rasional','Intensitas '+d+' menit, '+nmT(t),ws,a(j)+r,v[1])})});
  // kuadrat terkecil untuk tiga rumus intensitas
  z=p1+2;const B=['Σ I','Σ I²','Σ I·t','Σ I²·t','Σ I·√t','Σ I²·√t','Σ log I','Σ log t·log I','Penyebut N·ΣI² − (ΣI)²','Talbot a','Talbot b','Sherman a','Sherman n','Ishiguro a','Ishiguro b','Simpangan Talbot (mm/jam)','Simpangan Sherman (mm/jam)','Simpangan Ishiguro (mm/jam)','Rumus terbaik','Rumus dipakai'];
  sec(ws,z++,'Parameter rumus intensitas (kuadrat terkecil): Talbot I = a/(t + b), Sherman I = a/t^n, Ishiguro I = a/(√t + b)',n+1);head(ws,z,1,['Besaran',...I.T.map(t=>'T = '+t+' tahun')],30);const q0=z+1;B.forEach((t,i)=>set(ws,'A'+(q0+i),t,{b:1,bold:i>17}));
  const LT=`SUMPRODUCT(LOG10(${t_}))`,LT2=`SUMPRODUCT(LOG10(${t_})^2)`,DL=`(${nd}*${LT2}-${LT}^2)`;
  I.T.forEach((t,j)=>{const V=W(j),s=i=>a(j)+(q0+i);
   [`=SUM(${V})`,`=SUMPRODUCT(${V}^2)`,`=SUMPRODUCT(${V},${t_})`,`=SUMPRODUCT(${V}^2,${t_})`,`=SUMPRODUCT(${V},SQRT(${t_}))`,`=SUMPRODUCT(${V}^2,SQRT(${t_}))`,`=SUMPRODUCT(LOG10(${V}))`,`=SUMPRODUCT(LOG10(${t_}),LOG10(${V}))`,`=${nd}*${s(1)}-${s(0)}^2`,
    `=(${s(2)}*${s(1)}-${s(3)}*${s(0)})/${s(8)}`,`=(${s(0)}*${s(2)}-${nd}*${s(3)})/${s(8)}`,`=10^((${s(6)}*${LT2}-${s(7)}*${LT})/${DL})`,`=(${s(6)}*${LT}-${nd}*${s(7)})/${DL}`,`=(${s(4)}*${s(1)}-${s(5)}*${s(0)})/${s(8)}`,`=(${s(0)}*${s(4)}-${nd}*${s(5)})/${s(8)}`,
    `=SUMPRODUCT(ABS(${s(9)}/(${t_}+${s(10)})-${V}))/${nd}`,`=SUMPRODUCT(ABS(${s(11)}/${t_}^${s(12)}-${V}))/${nd}`,`=SUMPRODUCT(ABS(${s(13)}/(SQRT(${t_})+${s(14)})-${V}))/${nd}`,`=INDEX({"Talbot","Sherman","Ishiguro"},MATCH(MIN(${s(15)}:${s(17)}),${s(15)}:${s(17)},0))`,`=IF(IDF_rumus="Terbaik",${s(18)},IDF_rumus)`]
    .forEach((f,i)=>set(ws,s(i),f,{[i>17?'ok':'b']:1,nf:i<9?'#,##0.000':i<15?'0.0000':'0.000'}));
   const F=I.fit[t];if(F)[['Talbot a',9,F.tal.a],['Talbot b',10,F.tal.b],['Sherman a',11,F.she.a],['Sherman n',12,F.she.b],['Ishiguro a',13,F.ish.a],['Ishiguro b',14,F.ish.b],['Simpangan Talbot',15,F.tal.dev],['Simpangan Sherman',16,F.she.dev],['Simpangan Ishiguro',17,F.ish.dev]].forEach(([k,i,v])=>{if(Math.abs(v)>1e-6)uji('IDF dan Rasional',k+', '+nmT(t),ws,s(i),v)})});
  NM(ws,`B${zT}:${a(n-1)}${zT}`,'IDF_T');NM(ws,`B${q0+9}:${a(n-1)}${q0+19}`,'IDF_param');
  const f0=q0+B.length+2;sec(ws,f0-1,'Kurva dari rumus yang dipakai (mm/jam)',n+1);head(ws,f0,1,['Durasi (menit)',...I.T.map(t=>'T'+t)],18);
  I.dur.forEach((d,i)=>{const r=f0+1+i;set(ws,'A'+r,`=A${p0+i}`,{b:1,nf:'0'});ws.getCell('A'+r).alignment={horizontal:'left'};I.T.forEach((t,j)=>{const s=k=>a(j)+'$'+(q0+k);set(ws,a(j)+r,`=IF(${s(19)}="Talbot",${s(9)}/($A${r}+${s(10)}),IF(${s(19)}="Sherman",${s(11)}/$A${r}^${s(12)},${s(13)}/(SQRT($A${r})+${s(14)})))`,{b:1,nf:'0.0'})})});
  set(ws,'A'+(f0+nd+2),'Rujukan: Sosrodarsono & Takeda (1977). Simpangan = rata-rata |rumus − data|. Untuk drainase, IDF dari data jam-jaman setempat lebih tepat.',{mu:1});set(ws,'A'+(f0+nd+3),'Intensitas (mm/jam)',{mu:1});
  graf(ws,0,f0+nd+5,760,380,'Kurva IDF',{jenis:'garis',log:1,minX:hr?60:1,sbX:'A'+f0,sbY:'A'+(f0+nd+3),nfY:'0',seri:I.T.map((t,j)=>[a(j)+f0,`A${f0+1}:A${f0+nd}`,`${a(j)}${f0+1}:${a(j)}${f0+nd}`,WT[Math.round(j*(WT.length-1)/Math.max(1,n-1))]])})}

 // --- Metode Rasional ---
 const Q=H.ras;
 if(Q&&I&&I.T.length){const ws=wb.addWorksheet('Rasional',{views:[{state:'frozen',ySplit:3}]}),n=Q.rows.length,z0=13,z1=z0+n-1;title(ws,'Debit puncak metode Rasional','Q = 0,278·C·I·A, dengan I dari kurva IDF pada durasi tc. Untuk DAS di atas 50 km² hasilnya hanya pembanding.');ws.columns=[{width:46},{width:18},{width:18},...Array.from({length:9},()=>({width:14}))];
  par(ws,4,'Ras_cara_C','Koefisien limpasan C',Q.cm==='man'?'Manual':'Dari SCS-CN','@',{list:'"Dari SCS-CN,Manual"',cat:'Dari SCS-CN: C = Pe/R24, berubah tiap kala ulang'});par(ws,5,'Ras_C_manual','C manual',Q.C,'0.00',{cat:'Dipakai bila cara = Manual'});
  par(ws,6,'Ras_S','S = 25400/CN − 254 (CN kondisi II, dibatasi AWC)','=IF(AWC_mm>0,MIN(25400/CN_II-254,AWC_mm),25400/CN_II-254)','0.00');par(ws,7,'Ras_Ia','Ia = λ·S (mm)','=Lambda_Ia*Ras_S','0.00');par(ws,8,'Ras_t','Durasi hujan = tc (menit)','=tc_jam*60','0.0');
  set(ws,'A10','Kala ulang 2, 5, 10, 25, 50, dan 100 tahun memakai rumus IDF; kala ulang lain memakai Mononobe langsung, sama dengan aplikasi.',{mu:1});
  head(ws,12,1,['Kala ulang (tahun)','R24 sesudah ARF (mm)','Cara I','I pada tc (mm/jam)','C','Q Rasional (m³/s)','Qp SCS','Qp Snyder','Qp ITB','Qp Nakayasu'],34);
  Q.rows.forEach((r,i)=>{const z=z0+i,m=`MATCH(A${z},IDF_T,0)`,p=k=>`INDEX(IDF_param,${k},${m})`,lang=`B${z}/24*(24/tc_jam)^(2/3)`;set(ws,'A'+z,r.T,{b:1,bold:1});ws.getCell('A'+z).alignment={horizontal:'left'};set(ws,'B'+z,`=${RT('A'+z)}*INDEX(ARF_faktor,MATCH(A${z},ARF_kala_ulang,0))`,{b:1,nf:'0.0'});
   set(ws,'C'+z,I.Tapp.includes(r.T)?'='+p(11):'Mononobe',{b:1,ctr:1});set(ws,'D'+z,`=IF(C${z}="Talbot",${p(1)}/(Ras_t+${p(2)}),IF(C${z}="Sherman",${p(3)}/Ras_t^${p(4)},IF(C${z}="Ishiguro",${p(5)}/(SQRT(Ras_t)+${p(6)}),${lang})))`,{b:1,nf:'0.00'});
   set(ws,'E'+z,`=IF(Ras_cara_C="Manual",Ras_C_manual,Kedap_pct/100+(1-Kedap_pct/100)*IF(B${z}>Ras_Ia,(B${z}-Ras_Ia)^2/(B${z}-Ras_Ia+Ras_S),0)/B${z})`,{b:1,nf:'0.000'});set(ws,'F'+z,`=0.278*E${z}*D${z}*A_DAS`,{ok:1,bold:1,nf:'#,##0.0'});
   if(D.sd)for(let h=0;h<4;h++)set(ws,col(6+h)+z,`=INDEX(Banjir_Qp,MATCH($A${z},Banjir_T,0),${h+1})`,{b:1,nf:'#,##0.0'});
   uji('IDF dan Rasional','Intensitas pada tc, '+nmT(r.T),ws,'D'+z,r.I);uji('IDF dan Rasional','Q Rasional, '+nmT(r.T),ws,'F'+z,r.Q)});
  set(ws,'A'+(z1+2),'Debit puncak (m³/s)',{mu:1});const X=`A${z0}:A${z1}`;graf(ws,0,z1+4,680,340,'Q Rasional terhadap empat HSS',{jenis:'garis',log:1,minX:1,sbX:'A12',sbY:'A'+(z1+2),nfY:'#,##0',seri:[['F12',X,`F${z0}:F${z1}`,'14213D',{titik:1,besar:6}],...(D.sd?W4.map((w,h)=>[col(6+h)+'12',X,`${col(6+h)}${z0}:${col(6+h)}${z1}`,w]):[])]})}}
const API={data,isi,alat};
root.HidroExcelHujan=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
