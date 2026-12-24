// ===== Excel analisa: banjir semua kala ulang dari model sub-DAS, seluruhnya rumus =====
// Rantai sama dengan sdRun (sensitivitas-subdas.js): hujan efektif SCS-CN tiap sub-DAS -> HSS tiap sub-DAS -> Muskingum -> titik tinjau.
// Muskingum linier (c0, c1, c2 tetap dan tidak negatif), jadi yang ditelusuri cukup HSS-nya; debit tiap kala ulang = hujan efektif × HSS
// yang sudah ditelusuri. Hasilnya identik dengan menelusuri hidrograf tiap kala ulang, dengan jumlah rumus jauh lebih sedikit.
// Rujukan: McCarthy (1938) dan Chow dkk. (1988) bab 8.4 untuk Muskingum; NRCS NEH-630 bab 10 untuk hujan efektif.
// Tanpa sub-DAS, DAS utuh dihitung sebagai satu baris dengan jarak alur 0.
(function(root){'use strict';
const KH=[['S','SCS'],['N','Snyder'],['I','ITB'],['K','Nakayasu']],MAKS_RUAS=12;// ruas per sub-DAS yang ditulis sebagai rumus

// ---------- data dari aplikasi (browser) ----------
function data(L){/* global qAll,sdBanjir,hyCalc,sbAlur,muskingum,arfK,SB,R */
 const Q=qAll(L);if(!Q||!Q.length)return null;const sd=L.sd,mc=!!sd&&SB.m==='mc',v=id=>{const e=document.getElementById(id);return e?e.value:''},TK=L.isPMF?'PMF':L.Tk,S0=SB.S0>0?SB.S0:L.S;
 const pecah=T=>hyCalc(100,L.Td,L.hy,75,T).H.map(h=>h.P/100),fr=Q.map(q=>pecah(q.T)),f0=pecah(TK),sama=f0.length<=24&&fr.every(a=>a.length===f0.length&&a.every((x,i)=>Math.abs(x-f0[i])<1e-12));
 const o={sub:sd?1:0,mc,v:SB.v,amcPmf:v('iPa')==='2'?'II':'III',fr:sama?null:fr,TK,
  T:Q.map(q=>({T:q.T,P:q.P,Pe:q.Pe,arf:q.T==='PMF'?null:arfK(0,q.T),iT:R.T.indexOf(q.T),Q:KH.map(k=>q[k[0]]),t:KH.map(k=>q['t'+k[0]])}))};
 o.rows=sd?sd.sub.map(s=>({nm:s.r.nm,A:s.r.A,L:s.r.L,Lc:s.r.Lc,S:s.r.S,CN:s.r.CN,Lr:s.r.Lr||0,X:+s.r.X||0,uN:s.p.shN==='hms'?Array.from(s.U.N):null})):[{nm:'DAS utuh',utuh:1,Lr:0,X:0,uN:L.uhN&&v('iSN')==='hms'?Array.from(L.uhN):null}];
 if(!sd&&(document.getElementById('iNH')||{}).checked)o.rows[0].uN=Array.from(L.uhN);
 o.nU=KH.map(([k])=>sd?Math.max(...sd.sub.map(s=>s.U[k].length)):({S:L.uhS,N:L.uhN,I:L.uhI,K:L.uhK})[k].length);
 const deret=(P,T)=>sdBanjir(L,P,T,KH.map(k=>k[0])).q;let nQ=0,ekor=0;o.T.forEach(t=>{const q=deret(t.P,t.T);KH.forEach(([k])=>{const a=q[k],b=Math.max(...a)*.01;for(let i=a.length-1;i>ekor;i--)if(a[i]-(L.Qb||0)>b)ekor=i});nQ=Math.max(nQ,...KH.map(([k])=>q[k].length));
  // Muskingum-Cunge: K dan X bergantung pada debit tiap kala ulang, jadi hanya kala ulang terpilih yang berumus
  if(mc&&t.T!==TK)t.seri=KH.map(([k])=>q[k])});o.nQ=nQ;o.maksX=Math.min(nQ,Math.ceil(ekor*1.3/6)*6)||nQ;
 if(sd)o.det=KH.map(([k])=>sd.q[k].det.map(d=>[d.qp,d.qpr]));
 if(mc)o.alur=KH.map(([k])=>sd.sub.map((s,i)=>{const a=sbAlur(s.r,sd.q[k].det[i].qp,L.Qb||0,S0);return{K:a.K,X:a.X,ns:a.ns}}));
 // sungai panjang dengan banyak ruas: HSS yang sudah ditelusuri diambil dari aplikasi agar berkas tetap ringan
 o.rute=KH.map(([k],h)=>sd?sd.sub.map((s,i)=>{const a=mc?o.alur[h][i]:{K:o.rows[i].Lr/(3.6*o.v),X:o.rows[i].X,ns:1},m=a.K>0?a.ns*Math.max(1,Math.ceil(2*a.K*a.X-1e-9)):1;if(m<=MAKS_RUAS)return null;
  let u=Array.from(s.U[k]);while(u.length<nQ*1.2+6)u.push(0);for(let j=0;j<a.ns;j++)u=muskingum(u,a.K,a.X,1);return u}):[null]);
 return o}

// ---------- lembar ----------
// c = alat bantu dari build() di excel-analisa.js. Hasil: nama sel yang dipakai lembar Ringkasan.
function isi(c,D){const M=D.sd;if(!M)return null;const{wb,set,head,title,sec,col,NM,graf,uji,ft,W4}=c,n=M.rows.length,nT=M.T.length,nh=M.fr?Math.max(24,...M.fr.map(a=>a.length)):24;
 const NT=Math.ceil(M.nQ*1.2)+6,a1=(k,b)=>'$'+k+'$'+b,sb=M.sub?'sub-DAS':'DAS';
 const lebar=(ws,L)=>L.forEach(([a,b,w])=>{for(let i=a;i<=b;i++)ws.getColumn(i+1).width=w});

 // --- parameter tiap sub-DAS ---
 const wp=wb.addWorksheet('Sub-DAS',{views:[{state:'frozen',xSplit:1,ySplit:10}]});title(wp,M.sub?'Parameter tiap sub-DAS':'Parameter DAS untuk semua kala ulang',M.sub?'Ubah sel kuning; HSS, penelusuran Muskingum, dan debit semua kala ulang ikut dihitung ulang.':'Batas sub-DAS belum ada, jadi DAS dihitung sebagai satu kesatuan.');
 lebar(wp,[[0,0,26],[1,17,13]]);
 set(wp,'A4','Kecepatan aliran sungai V (m/s)',{b:1});set(wp,'B4',M.v,{in:1,nf:'0.00'});NM(wp,'B4','V_alur');set(wp,'A5','Kondisi CN untuk PMF (AMC)',{b:1});set(wp,'B5',M.amcPmf,{in:1});wp.getCell('B5').dataValidation={type:'list',allowBlank:false,formulae:['"II,III"']};NM(wp,'B5','AMC_PMF');
 set(wp,'A6',M.mc?'Muskingum-Cunge: K, X, dan jumlah ruas dari aplikasi untuk kala ulang terpilih; kala ulang lain ditulis sebagai angka dari aplikasi.':'K = Lr/(3,6·V). Waktu tempuh sungai dari outlet sub-DAS ke titik tinjau.',{mu:1});
 const P0=11,P1=P0+n-1,H=['Nama','A (km²)','L (km)','Lc (km)','S (m/m)','CN (AMC II)','Lr (km)','X','CN untuk PMF','S retensi (mm)','Ia (mm)','S retensi PMF (mm)','Ia PMF (mm)','tc Kirpich (jam)','tc dipakai (jam)','K (jam)'];
 set(wp,'A8','Parameter fisik (kuning) dan turunannya (putih)',{bold:1});head(wp,P0-1,1,H,32);
 M.rows.forEach((r,i)=>{const z=P0+i,s=x=>x+z;set(wp,s('A'),r.nm,{b:1,bold:1});
  [['B','A','A_DAS','0.00'],['C','L','L_sungai','0.00'],['D','Lc','Lc_km','0.00'],['E','S','S_sungai','0.00000'],['F','CN','CN_II','0.0']].forEach(([k,p,nm,nf])=>set(wp,s(k),r.utuh?'='+nm:r[p],r.utuh?{b:1,nf}:{in:1,nf}));
  set(wp,s('G'),r.Lr,{in:1,nf:'0.00'});set(wp,s('H'),r.X,{in:1,nf:'0.00'});
  set(wp,s('I'),`=IF(AMC_PMF="III",23*F${z}/(10+0.13*F${z}),F${z})`,{b:1,nf:'0.00'});
  [['J','F'],['L','I']].forEach(([k,x])=>set(wp,s(k),`=IF(AWC_mm>0,MIN(25400/${x}${z}-254,AWC_mm),25400/${x}${z}-254)`,{b:1,nf:'0.00'}));set(wp,s('K'),`=Lambda_Ia*J${z}`,{b:1,nf:'0.00'});set(wp,s('M'),`=Lambda_Ia*L${z}`,{b:1,nf:'0.00'});
  set(wp,s('N'),`=0.0195*(C${z}*1000)^0.77*E${z}^-0.385/60`,{b:1,nf:'0.000'});const Y=`IF(Y_lahan>0,Y_lahan,E${z}*100)`,So=`(${Y}/100)`;
  set(wp,s('O'),`=CHOOSE(MATCH(Rumus_tc,Daftar_tc,0),N${z},58.5*C${z}/(B${z}^0.1*(E${z}*1000)^0.2)/60,(C${z}*3280.84)^0.8*(1000/F${z}-9)^0.7/(1900*SQRT(${Y}))/0.6,IF(tc_manual>0,tc_manual*N${z}/tc_Kirpich,N${z}),1.44*(Kerby_L*Kerby_N/SQRT(${So}))^0.467/60+N${z},0.0912*(Sheet_n*Sheet_L)^0.8/(P2_mm^0.5*${So}^0.4)+Shallow_L/(3600*4.918*SQRT(${So}))+C${z}*1000/(3600*Saluran_R^(2/3)*SQRT(E${z})/Saluran_n))`,{ok:1,nf:'0.000'});
  set(wp,s('P'),`=G${z}/(3.6*V_alur)`,{b:1,nf:'0.000'})});
 set(wp,'A'+(P1+1),'Jumlah luas',{b:1,bold:1});set(wp,'B'+(P1+1),`=SUM(B${P0}:B${P1})`,{ok:1,bold:1,nf:'0.00'});
 const q=(k,i)=>`'Sub-DAS'!$${k}$${P0+i}`;

 // --- hujan efektif tiap kala ulang dan sub-DAS; jam ditulis dari terakhir ke pertama agar konvolusi cukup satu SUMPRODUCT ---
 const we=wb.addWorksheet('Pe kala ulang',{views:[{state:'frozen',xSplit:3,ySplit:5}]});title(we,'Hujan efektif tiap jam untuk semua kala ulang (mm)','Pe = k·P + (1 − k)·(P − Ia)²/(P − Ia + S) dari hujan kumulatif, lalu selisih antarjam. Jam ditulis dari yang terakhir agar bisa dikalikan langsung dengan HSS.');
 const e0=3,ek=i=>col(e0+i),eA=ek(0),eZ=ek(n-1);lebar(we,[[0,0,14],[1,1,9],[2,2,14],[e0,e0+n-1,11]]);head(we,5,1,['Kala ulang (tahun)','Jam ke-','Hujan kumulatif (mm)',...M.rows.map(r=>r.nm)],32);
 set(we,'A6','Luas (km²)',{b:1});M.rows.forEach((r,i)=>set(we,ek(i)+'6','='+q('B',i),{b:1,nf:'0.00'}));
 const BR=nh+2,E0=j=>8+j*BR;// baris pertama blok kala ulang j
 M.T.forEach((t,j)=>{const z0=E0(j),pmf=t.T==='PMF',R24=`'Banjir kala ulang'!$D$${6+j}`;
  for(let b=0;b<nh;b++){const z=z0+b,jam=nh-b,frk=M.fr?M.fr[j].slice(0,jam).reduce((x,y)=>x+y,0):0;set(we,'A'+z,t.T,{b:1,ctr:1});set(we,'B'+z,jam,{b:1,ctr:1});
   set(we,'C'+z,M.fr?`=${R24}*${+frk.toPrecision(15)}`:`=${R24}*INDEX(Kumulatif_jam,B${z})/R24_mm`,{b:1,nf:'0.000'});
   M.rows.forEach((r,i)=>{const S=q(pmf?'L':'J',i),Ia=q(pmf?'M':'K',i),pe=x=>`IF(${x}>${Ia},(${x}-${Ia})^2/(${x}-${Ia}+${S}),0)`,a='$C'+z,d='$C'+(z+1);
    set(we,ek(i)+z,b<nh-1?`=Kedap_pct/100*(${a}-${d})+(1-Kedap_pct/100)*(${pe(a)}-${pe(d)})`:`=Kedap_pct/100*${a}+(1-Kedap_pct/100)*${pe(a)}`,{nf:'0.000'})})}
  const z=z0+nh;set(we,'A'+z,t.T,{b:1,ctr:1,bold:1});set(we,'B'+z,'Jumlah',{b:1,bold:1});set(we,'C'+z,'=C'+z0,{b:1,nf:'0.00'});M.rows.forEach((r,i)=>set(we,ek(i)+z,`=SUM(${ek(i)}${z0}:${ek(i)}${z0+nh-1})`,{ok:1,nf:'0.00'}))});

 // --- HSS tiap sub-DAS dan penelusurannya ---
 const TR=18,t0=TR+1,g1=1,g2=g1+n+1,g3=g2+n+1,W={};// TR = baris judul tabel ordinat, t0 = baris t = 0
 const segitiga=(E,Qp,Tp,Tb)=>`IF(OR(${E}<=0,${E}>=${Tb}),0,IF(${E}<=${Tp},${Qp}*${E}/${Tp},${Qp}*(${Tb}-${E})/(${Tb}-${Tp})))`;
 KH.forEach(([k,nm],h)=>{const ws=wb.addWorksheet('Sub '+nm,{views:[{state:'frozen',xSplit:1,ySplit:TR}]}),NK=Math.min(NT,Math.ceil(M.nU[h]*1.3)+4),e1=t0+NK-1,K=`$A$${t0}:$A$${e1}`,alur=i=>M.mc?M.alur[h][i]:{K:M.rows[i].Lr/(3.6*M.v),X:M.rows[i].X,ns:1};
  // jumlah penelusuran berurutan tiap sub-DAS: ruas × pembagian agar Δt ≥ 2KX
  const nl=M.rows.map((r,i)=>{const a=alur(i);return a.K>0?a.ns*Math.max(1,Math.ceil(2*a.K*a.X-1e-9)):1}),kol=[];let p=g3;nl.forEach((m,i)=>{kol[i]=[];if(m<=MAKS_RUAS)for(let s=1;s<m;s++)kol[i].push(p++)});const g4=p+(p>g3?1:0);
  W[k]={nm:ws.name,g2,g4,NK};title(ws,'HSS '+nm+(M.sub?' tiap sub-DAS dan penelusuran Muskingum':' DAS untuk semua kala ulang'),'Kiri: ordinat rumus. Tengah: dinormalkan agar volume 1 mm. Kanan: setelah ditelusuri ke titik tinjau, Q₂ = C0·I₂ + C1·I₁ + C2·Q₁.');
  lebar(ws,[[0,0,30],[g1,g4+n,11]]);[g2-1,g3-1,...(p>g3?[g4-1]:[])].forEach(i=>ws.getColumn(i+1).width=3);
  const jd=(g,t)=>set(ws,col(g)+'4',t,{bold:1}),brs=(b,ket)=>set(ws,'A'+b,ket,{b:1});jd(g1,'Parameter dan ordinat rumus (m³/s/mm)');jd(g2,'Ordinat bervolume 1 mm (m³/s/mm)');if(p>g3)jd(g3,'Penelusuran antara');jd(g4,'Di titik tinjau (m³/s/mm)');
  const ket={S:['Tp = 0,5 + 0,6·tc (jam)','Qp = 0,208·A/Tp (m³/s/mm)','Tb (jam)'],N:['tp waktu tunda (jam)','tpR = tp + 0,25(1 − tp/5,5) (jam)','Qp = 0,278·Cp·A/tpR (m³/s/mm)','Tp = tpR + 0,5 (jam)','Tb segitiga (jam)','a Alexeyev'],I:['TL = Ct·0,81225·L^0,6 (jam)','Tp = TL + 0,5 (jam)','Qp = A/(3,6·Tp·A_HSS) (m³/s/mm)','Tb (jam)'],K:['tg (jam)','Tp = tg + 0,8·tr (jam)','T0,3 = α·tg (jam)','Qp = A/(3,6(0,3Tp + T0,3)) (m³/s/mm)']}[k];
  ket.forEach((t,i)=>brs(5+i,t));brs(13,'Batas jam normalisasi');brs(14,'Faktor normalisasi');
  M.rows.forEach((r,i)=>{const c1=col(g1+i),c2=col(g2+i),x=b=>c1+'$'+b,A=q('B',i),L=q('C',i),tc=q('O',i),raw=`${c1}$${t0}:${c1}$${e1}`,Pp=(b,f,nf)=>set(ws,c1+b,f,{b:1,nf:nf||'0.000'});let bentuk,batas;
   const luruh=(Tp,Qp)=>`CEILING(${Tp},1)+COUNTIFS(${K},">="&CEILING(${Tp},1),${raw},">="&0.005*${Qp})`;// jam pertama sesudah puncak dengan q < 0,5% Qp
   if(k==='S'){Pp(5,`=0.5+0.6*${tc}`);Pp(6,`=0.208*${A}/${x(5)}`);Pp(7,`=IF(Bentuk_SCS="Segitiga",2.67,5)*${x(5)}`);batas=`=CEILING(${x(7)},1)+1`;
    bentuk=E=>{const zz=`(${E}/${x(5)})`,ip=(t,y)=>{const m=`MATCH(${zz},${t},1)`;return `${x(6)}*(INDEX(${y},${m})+(INDEX(${y},${m}+1)-INDEX(${y},${m}))*(${zz}-INDEX(${t},${m}))/(INDEX(${t},${m}+1)-INDEX(${t},${m})))`};return `IF(Bentuk_SCS="Segitiga",${segitiga(E,x(6),x(5),x(7))},IF(OR(${zz}<=0,${zz}>=5),0,IF(Bentuk_SCS="Kurvilinier HEC-HMS",${ip('SCSH_tTp','SCSH_QQp')},${ip('SCS_tTp','SCS_QQp')})))`}}
   else if(k==='N'){Pp(5,`=IF(Waktu_tunda_Snyder="Ct",F_Snyder*Ct_Snyder*(${L}*${q('D',i)})^n_Snyder,0.6*${tc})`);Pp(6,`=${x(5)}+0.25*(1-${x(5)}/5.5)`);Pp(7,`=0.278*Cp_Snyder*${A}/${x(6)}`);Pp(8,`=${x(6)}+0.5`);Pp(9,`=2000*${A}/(3600*${x(7)})`);Pp(10,`=1.32*(3.6*${x(7)}*${x(8)}/${A})^2+0.15*(3.6*${x(7)}*${x(8)}/${A})+0.045`);
    batas=r.uN?`=${r.uN.length-1}`:`=IF(Bentuk_Snyder="Segitiga",CEILING(${x(9)},1),${luruh(x(8),x(7))})+1`;const u=`(@/${x(8)})`;bentuk=E=>`IF(${E}<=0,0,IF(Bentuk_Snyder="Segitiga",${segitiga(E,x(7),x(8),x(9))},IF(Bentuk_Snyder="Alexeyev",${x(7)}*10^(0-${x(10)}*(1-${u})^2/${u}),${x(7)}*(${u}*EXP(1-${u}))^X_gamma)))`.replace(/@/g,E)}
   else if(k==='I'){Pp(5,`=ITB_Ct*0.81225*${L}^0.6`);Pp(6,`=${x(5)}+0.5`);Pp(7,`=${A}/(3.6*${x(6)}*AH_ITB)`);Pp(8,`='ITB luas'!$E$6*${x(6)}`);batas=`=CEILING(${x(8)},1)+1`;const u=`(@/${x(6)})`;bentuk=E=>`IF(${E}<=0,0,${x(7)}*IF(ITB_versi=1,EXP(2-${u}-1/${u})^(ITB_alfa*ITB_Cp),IF(${u}<=1,${u}^ITB_alfa,EXP(1-${u}^(ITB_beta*ITB_Cp)))))`.replace(/@/g,E)}
   else{Pp(5,`=IF(${L}<15,0.21*${L}^0.7,0.4+0.058*${L})`);Pp(6,`=${x(5)}+0.8*Nak_tr`);Pp(7,`=Nak_alfa*${x(5)}`);Pp(8,`=${A}/(3.6*(0.3*${x(6)}+${x(7)}))`);batas=`=${luruh(x(6),x(8))}+1`;const[T,T3,Q]=[x(6),x(7),x(8)];bentuk=E=>`IF(${E}<=0,0,IF(${E}<=${T},${Q}*(${E}/${T})^2.4,${Q}*0.3^IF(${E}<=${T}+${T3},(${E}-${T})/${T3},IF(${E}<=${T}+2.5*${T3},(${E}-${T}+0.5*${T3})/(1.5*${T3}),(${E}-${T}+1.5*${T3})/(2*${T3})))))`}
   Pp(13,batas,'0');Pp(14,`=1000*${A}/(3600*SUMIFS(${raw},${K},">=1",${K},"<="&${x(13)}))`,'0.0000');
   for(let t=0;t<NK;t++){const z=t0+t,E='$A'+z;if(k==='N'&&r.uN)set(ws,c1+z,r.uN[t]||0,{ap:1,nf:'0.0000'});else set(ws,c1+z,'='+bentuk(E),{nf:'0.0000'});set(ws,c2+z,`=IF(${E}<=${x(13)},${c1}${z}*${x(14)},0)`,{nf:'0.0000'})}
   // Muskingum
   const c4=col(g4+i),y=b=>'$'+c4+'$'+b,a=alur(i),lang=nl[i]<=MAKS_RUAS;
   const Rr=(b,f,o)=>set(ws,c4+b,f,Object.assign({b:1,nf:'0.0000'},o));Rr(5,M.mc?a.K:'='+q('P',i),M.mc?{ap:1}:{});Rr(6,M.mc?a.X:'='+q('H',i),M.mc?{ap:1}:{});Rr(7,`=MAX(1,CEILING(MAX(0,2*${y(5)}*${y(6)}-0.000000001),1))${M.mc?'*'+a.ns:''}`,{nf:'0'});
   const Ks=`(${y(5)}*${a.ns}/${y(7)})`;Rr(8,`=${Ks}`);Rr(9,`=IF(${y(8)}>0,IF(1>2*${y(8)}*(1-${y(6)}),MAX(0,1-1/(2*${y(8)})),${y(6)}),0)`);
   const Dn=`(2*${y(8)}*(1-${y(9)})+1)`;Rr(10,`=IF(${y(8)}>0,(1-2*${y(8)}*${y(9)})/${Dn},1)`);Rr(11,`=IF(${y(8)}>0,(1+2*${y(8)}*${y(9)})/${Dn},0)`);Rr(12,`=IF(${y(8)}>0,(2*${y(8)}*(1-${y(9)})-1)/${Dn},0)`);
   Rr(13,`=IF(${y(7)}>${nl[i]},"ekspor ulang","cukup")`,{nf:'@'});Rr(14,`=SUM(${c4}${t0}:${c4}${t0+NT-1})*3.6/${A}`,{nf:'0.0000'});
   const L4=[...kol[i],g4+i];let sbl=g2+i;L4.forEach((g,s)=>{const cg=col(g),cp=col(sbl),akhir=s===L4.length-1;if(!akhir){set(ws,cg+'14','ke-'+(s+1),{mu:1})}
    const asal=akhir&&!lang?M.rute[h][i]:null;
    for(let t=0;t<NT;t++){const z=t0+t,ada=sbl!==g2+i||t<NK,ada1=sbl!==g2+i||t-1<NK,I=ada?cp+z:'0',I1=ada1?cp+(z-1):'0';
     if(asal)set(ws,cg+z,asal[t]||0,{ap:1,nf:'0.0000'});else set(ws,cg+z,t?(ada1?`=IF(${y(7)}>=${s+1},${y(10)}*${I}+${y(11)}*${I1}+${y(12)}*${cg}${z-1},${I})`:`=IF(${y(7)}>=${s+1},${y(12)}*${cg}${z-1},0)`):'='+I,{nf:'0.0000'})}sbl=g})});
  const kr=g4-1;ws.getColumn(kr+1).width=Math.max(26,ws.getColumn(kr+1).width);['K (jam)','X','Jumlah penelusuran','K tiap penelusuran (jam)','X dipakai (Δt ≤ 2K(1 − X))','C0','C1','C2','Kolom penelusuran','Volume HSS (mm, harus 1)'].forEach((t,i)=>set(ws,col(kr)+(5+i),t,{b:1}));
  head(ws,TR,1,['t (jam)',...M.rows.map(r=>r.nm)],32);head(ws,TR,g2+1,M.rows.map(r=>r.nm));kol.forEach((L,i)=>L.forEach(g=>head(ws,TR,g+1,[M.rows[i].nm])));head(ws,TR,g4+1,M.rows.map(r=>r.nm));for(let t=0;t<NT;t++)set(ws,'A'+(t0+t),t,{b:1,ctr:1})});

 // --- debit semua kala ulang ---
 const wb0=wb.addWorksheet('Banjir kala ulang',{views:[{state:'frozen',xSplit:1,ySplit:3}]}),wl=wb.addWorksheet('Q sebelum ambang',{views:[{state:'frozen',xSplit:1,ySplit:9}]}),hidup=t=>!t.seri;
 title(wb0,'Banjir rencana semua kala ulang',(M.sub?`Jumlah hidrograf ${n} sub-DAS di titik tinjau`:'Hidrograf DAS utuh')+' untuk empat HSS. Semua angka putih dan hijau adalah rumus.');
 title(wl,'Debit sebelum batas surut (m³/s)','Aliran dasar + jumlah hujan efektif × HSS di titik tinjau. Baris atas mencari puncak dan jam mulai surut untuk aliran dasar Recession.');
 lebar(wb0,[[0,0,14],[1,60,12]]);lebar(wl,[[0,0,24],[1,60,11]]);
 head(wb0,5,1,['Kala ulang (tahun)','Hujan frekuensi (mm)','ARF','Hujan rencana R24 (mm)','Hujan efektif rerata (mm)',...KH.map(k=>'Qp '+k[1]+' (m³/s)'),...KH.map(k=>'Jam puncak '+k[1]),...KH.map(k=>'Aplikasi '+k[1]+' (m³/s)'),'Beda terbesar'],46);
 const TB=6+nT-1,B0=TB+76,b0=B0+1,kq=(h,j)=>col(1+h*(nT+1)+j),L0=10;// B0 = judul tabel hidrograf, sesudah tempat grafik
 KH.forEach((k,h)=>M.T.forEach((t,j)=>{wb0.getColumn(1+h*(nT+1)+nT+1).width=h<3?Math.max(3,12):12}));
 head(wl,9,1,['t (jam)'],32);['Debit puncak (m³/s)','Jam puncak','Ambang (m³/s)','Jam mulai surut'].forEach((t,i)=>set(wl,'A'+(5+i),t,{b:1}));set(wb0,'A'+(B0-2),'Hidrograf tiap jam (m³/s)',{bold:1});head(wb0,B0,1,['t (jam)'],32);
 for(let t=0;t<NT;t++){set(wl,'A'+(L0+t),t,{b:1,ctr:1});set(wb0,'A'+(b0+t),t,{b:1,ctr:1})}
 const adaARF=!!(D.hj&&D.hj.arf),adaPMP=adaARF&&!!(D.hj.pmp&&D.hj.pmp.app);
 M.T.forEach((t,j)=>{const z=6+j,pmf=t.T==='PMF';set(wb0,'A'+z,t.T,{b:1,bold:1,ctr:1});
  // hujan dan ARF dari lembar PMP Hershfield dan ARF; tanpa lembar itu dipakai angka aplikasi
  if(pmf){set(wb0,'B'+z,adaPMP?'=PMP_mm':t.P,{[adaPMP?'b':'ap']:1,nf:'0.0'});set(wb0,'C'+z,adaPMP?'=ARF_PMP':1,{[adaPMP?'b':'ap']:1,nf:'0.000'})}else{set(wb0,'B'+z,`=INDEX(Frek_tabel,MATCH(A${z},Frek_T,0),MATCH(Metode_hujan,Frek_judul,0))`,{b:1,nf:'0.0'});set(wb0,'C'+z,adaARF?`=INDEX(ARF_faktor,MATCH(A${z},ARF_kala_ulang,0))`:t.arf,{[adaARF?'b':'ap']:1,nf:'0.000'})}
  uji('Hujan rencana','Hujan rencana sesudah ARF, '+(pmf?'PMF':'T = '+t.T+' tahun'),wb0,'D'+z,t.P);
  set(wb0,'D'+z,`=B${z}*C${z}`,{ok:1,nf:'0.0'});const s=E0(j)+nh;set(wb0,'E'+z,`=SUMPRODUCT('Pe kala ulang'!$${eA}$${s}:$${eZ}$${s},'Pe kala ulang'!$${eA}$6:$${eZ}$6)/SUM('Pe kala ulang'!$${eA}$6:$${eZ}$6)`,{b:1,nf:'0.00'});
  const nmT=pmf?'PMF':'T = '+t.T+' tahun';uji('Hujan efektif dan HSS','Hujan efektif rerata, '+nmT,wb0,'E'+z,t.Pe);
  KH.forEach(([k,nm],h)=>{const c0=kq(h,j),w=W[k],a=col(w.g4),b=col(w.g4+n-1),Q=`${c0}${b0}:${c0}${b0+NT-1}`,lq=`${c0}$${L0}:${c0}$${L0+NT-1}`;head(wb0,B0,2+h*(nT+1)+j,[nm+' '+(pmf?'PMF':'T'+t.T)]);head(wl,9,2+h*(nT+1)+j,[nm+' '+(pmf?'PMF':'T'+t.T)]);
   set(wb0,col(5+h)+z,`=MAX(${Q})`,{ok:1,bold:1,nf:'#,##0.0'});set(wb0,col(9+h)+z,`=MATCH(${col(5+h)}${z},${Q},0)-1`,{b:1,nf:'0'});set(wb0,col(13+h)+z,t.Q[h],{ap:1,nf:'#,##0.0'});if(hidup(t))uji('Debit puncak','Debit puncak '+nm+' '+(M.sub?'model sub-DAS':'DAS utuh')+', '+nmT,wb0,col(5+h)+z,t.Q[h]);
   if(hidup(t)){set(wl,c0+'5',`=MAX(${lq})`,{b:1,nf:'0.00'});set(wl,c0+'6',`=MATCH(${c0}5,${lq},0)-1`,{b:1,nf:'0'});set(wl,c0+'7',`=Qb_rasio*${c0}5`,{b:1,nf:'0.00'});set(wl,c0+'8',`=IF(Qb_metode="Recession",IFERROR(MATCH(1,INDEX(($A$${L0}:$A$${L0+NT-1}>${c0}6)*(${lq}<=${c0}7),0),0)-1,1E+9),1E+9)`,{b:1,nf:'0'})}
   for(let x=0;x<NT;x++){const zl=L0+x,zb=b0+x;if(!hidup(t)){const v=t.seri[h][x];set(wl,c0+zl,v==null?0:v,{ap:1,nf:'0.00'});set(wb0,c0+zb,v==null?0:v,{ap:1,nf:'0.00'});continue}
    const lo=Math.max(0,x-nh+1),pz=E0(j)+nh-1;
    set(wl,c0+zl,`=SUMPRODUCT('${w.nm}'!$${a}$${t0+lo}:$${b}$${t0+x},'Pe kala ulang'!$${eA}$${pz-(x-lo)}:$${eZ}$${pz})+IF(Qb_metode="Recession",Qb_dasar*Qb_k^($A${zl}/24),Qb_dasar)`,{nf:'0.00'});
    set(wb0,c0+zb,`=IF($A${zb}<'Q sebelum ambang'!${c0}$8,'Q sebelum ambang'!${c0}${zl},MAX('Q sebelum ambang'!${c0}${zl},'Q sebelum ambang'!${c0}$7*Qb_k^(($A${zb}-'Q sebelum ambang'!${c0}$8)/24)))`,{nf:'0.00'})}});
  set(wb0,'R'+z,'=MAX('+[['F','N'],['G','O'],['H','P'],['I','Q']].map(([a,b])=>`ABS(${a}${z}-${b}${z})/MAX(${b}${z},0.000001)`).join(',')+')',{b:1,nf:'0.00%'})});
 set(wb0,'A'+(TB+1),(M.mc?'Muskingum-Cunge: K dan X berubah menurut debit, jadi hanya kala ulang terpilih yang berumus; kala ulang lain angka dari aplikasi. ':'')+'Hujan PMF dari lembar PMP Hershfield; ARF tiap kala ulang dari lembar ARF.',{mu:1});
 NM(wb0,`A6:A${TB}`,'Banjir_T');NM(wb0,`F6:I${TB}`,'Banjir_Qp');NM(wb0,`J6:M${TB}`,'Banjir_jam');
 // warna kala ulang: terang ke gelap menurut besar banjir; PMF digambar sendiri karena skalanya jauh berbeda
 const WT=['8CCFC2','5DB9AE','359F9F','26859A','286B94','2F5D9B','434A98','5B3D93','732F87','881F72','8C1650','6B0F2E'],JT=M.T.map((t,j)=>j).filter(j=>M.T[j].T!=='PMF'),jp=M.T.findIndex(t=>t.T==='PMF'),X=`A${b0}:A${b0+NT-1}`;
 set(wb0,'A4','Debit (m³/s)',{mu:1});
 KH.forEach(([k,nm],h)=>graf(wb0,h%2?9:0,TB+3+(h>>1)*24,760,430,'Hidrograf HSS '+nm+', semua kala ulang',{jenis:'garis',minX:0,maxX:M.maksX,sbX:'A'+B0,sbY:'A4',nfY:'#,##0',seri:JT.map((j,i)=>{const c0=kq(h,j);return[c0+B0,X,`${c0}${b0}:${c0}${b0+NT-1}`,WT[Math.min(WT.length-1,Math.round(i*10/Math.max(1,JT.length-1)))]]})}));
 if(jp>=0)graf(wb0,0,TB+51,760,430,'Hidrograf PMF, empat HSS',{jenis:'garis',minX:0,maxX:M.maksX,sbX:'A'+B0,sbY:'A4',nfY:'#,##0',seri:KH.map((k,h)=>{const c0=kq(h,jp);return[c0+B0,X,`${c0}${b0}:${c0}${b0+NT-1}`,W4[h]]})});
 graf(wb0,jp>=0?9:0,TB+51,760,430,'Debit puncak tiap kala ulang',{jenis:'batang',sbX:'A5',sbY:'A4',nfY:'#,##0',seri:KH.map((k,h)=>[col(5+h)+'5',`A6:A${6+JT.length-1}`,`${col(5+h)}6:${col(5+h)}${6+JT.length-1}`,W4[h]])});

 // --- rincian sumbangan tiap sub-DAS untuk satu HSS dan satu kala ulang ---
 if(M.sub){const wr=wb.addWorksheet('Rincian sub-DAS',{views:[{state:'frozen',xSplit:1,ySplit:3}]});title(wr,'Sumbangan tiap sub-DAS',"Pilih HSS dan kala ulang di sel kuning untuk melihat debit di outlet sub-DAS dan di titik tinjau.");lebar(wr,[[0,0,26],[1,2*n+4,12]]);
  const hu=Math.max(0,KH.findIndex(x=>x[0]===(D.hssUtama||'S')));set(wr,'A4','HSS',{b:1});set(wr,'B4',KH[hu][1],{in:1});wr.getCell('B4').dataValidation={type:'list',allowBlank:false,formulae:['"SCS,Snyder,ITB,Nakayasu"']};set(wr,'A5','Kala ulang (tahun)',{b:1});set(wr,'B5',M.TK,{in:1});wr.getCell('B5').dataValidation={type:'list',allowBlank:false,formulae:['Banjir_T']};
  set(wr,'C4','=MATCH(B4,{"SCS","Snyder","ITB","Nakayasu"},0)',{b:1,nf:'0'});set(wr,'C5','=MATCH(B5,Banjir_T,0)',{b:1,nf:'0'});if(M.mc)set(wr,'D5','Debit di titik tinjau hanya berlaku untuk kala ulang terpilih saat diekspor (Muskingum-Cunge).',{mu:1});
  head(wr,7,1,['Sub-DAS','A (km²)','Qp di outlet sub-DAS (m³/s)','Jam puncak','Qp di titik tinjau (m³/s)','Jam puncak di titik tinjau','Penurunan puncak'],46);
  const Z=8+n+28,pe0=Z+1,qh=pe0+nh+2,q0=qh+1,k1=i=>col(1+i),k2=i=>col(2+n+i),kP=`'Pe kala ulang'!`;
  set(wr,'A'+(Z-1),'Hujan efektif kala ulang yang dipilih (mm)',{bold:1});head(wr,Z,1,['Jam ke-',...M.rows.map(r=>r.nm)],32);
  for(let b=0;b<nh;b++){set(wr,'A'+(pe0+b),nh-b,{b:1,ctr:1});M.rows.forEach((r,i)=>set(wr,k1(i)+(pe0+b),`=INDEX(${kP}${ek(i)}$${E0(0)}:${ek(i)}$${E0(nT)-1},($C$5-1)*${BR}+${b+1})`,{nf:'0.000'}))}
  set(wr,'A'+(qh-1),'Kiri: debit di outlet sub-DAS. Kanan: debit di titik tinjau (m³/s, tanpa aliran dasar)',{bold:1});head(wr,qh,1,['t (jam)',...M.rows.map(r=>r.nm)],32);head(wr,qh,3+n,M.rows.map(r=>r.nm));wr.getColumn(n+2).width=3;if(n+2<=7)wr.getColumn(n+2).width=12;
  const pilih=(g,i,a,b)=>`CHOOSE($C$4,${KH.map(([k])=>{const c0=col(W[k][g]+i);return `'${W[k].nm}'!$${c0}$${a}:$${c0}$${b}`}).join(',')})`;
  for(let x=0;x<NT;x++){const lo=Math.max(0,x-nh+1),z=q0+x,pz=pe0+nh-1;set(wr,'A'+z,x,{b:1,ctr:1});M.rows.forEach((r,i)=>{const pp=`$${k1(i)}$${pz-(x-lo)}:$${k1(i)}$${pz}`;set(wr,k1(i)+z,`=SUMPRODUCT(${pp},${pilih('g2',i,t0+lo,t0+x)})`,{nf:'0.00'});set(wr,k2(i)+z,`=SUMPRODUCT(${pp},${pilih('g4',i,t0+lo,t0+x)})`,{nf:'0.00'})})}
  M.rows.forEach((r,i)=>{const z=8+i,a=`${k1(i)}$${q0}:${k1(i)}$${q0+NT-1}`,b=`${k2(i)}$${q0}:${k2(i)}$${q0+NT-1}`;set(wr,'A'+z,r.nm,{b:1,bold:1});set(wr,'B'+z,'='+q('B',i),{b:1,nf:'0.00'});set(wr,'C'+z,`=MAX(${a})`,{ok:1,nf:'0.00'});set(wr,'D'+z,`=MATCH(C${z},${a},0)-1`,{b:1,nf:'0'});set(wr,'E'+z,`=MAX(${b})`,{ok:1,nf:'0.00'});set(wr,'F'+z,`=MATCH(E${z},${b},0)-1`,{b:1,nf:'0'});set(wr,'G'+z,`=IF(C${z}>0,1-E${z}/C${z},0)`,{b:1,nf:'0.0%'});
   uji('Debit puncak',`Qp outlet ${r.nm}`,wr,'C'+z,M.det[hu][i][0]);uji('Debit puncak',`Qp di titik tinjau ${r.nm}`,wr,'E'+z,M.det[hu][i][1])});
  graf(wr,0,8+n+1,Math.max(700,n*52),440,'Debit puncak tiap sub-DAS',{jenis:'batang',sbX:'A7',sbY:'H7',nfY:'#,##0',seri:[['C7',`A8:A${7+n}`,`C8:C${7+n}`,W4[0]],['E7',`A8:A${7+n}`,`E8:E${7+n}`,W4[1]]]});set(wr,'H7','Debit puncak (m³/s)',{mu:1})}
 // letak tabel untuk lembar lain (excel-banjir.js, excel-waduk.js)
 return{M,W,n,nT,nh,NT,t0,b0,L0,kq,q,ek,E0,hidup,Qp:h=>`=INDEX(Banjir_Qp,MATCH(T_desain,Banjir_T,0),${h+1})`,jam:h=>`=INDEX(Banjir_jam,MATCH(T_desain,Banjir_T,0),${h+1})`}}
const api={data,isi};root.HidroExcelSubdas=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
