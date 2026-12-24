// ===== Excel analisa: pembanding banjir, seluruhnya rumus =====
// Lembar: Gama I, GIUH, Creager, Kehilangan hujan, Green-Ampt, Pasangan metode.
// Rumus mengikuti gama.js, giuh.js, bendungan.js (Creager), kehilangan.js, dan pasangan.js.
// Rujukan: Sri Harto (1993) untuk Gama I; Rodríguez-Iturbe & Valdés (1979) untuk GIUH; Creager dkk. (1945) dan Modul 2 BTB 2022 subbab 6.3
// untuk kurva Creager; Horton (1940); Chow dkk. (1988) §4.3–4.4 dan Rawls dkk. (1983) untuk Green-Ampt.
(function(root){'use strict';
const KH=[['S','SCS'],['N','Snyder'],['I','ITB'],['K','Nakayasu']],CARA=[['phi','Indeks φ'],['horton','Horton'],['ga','Green-Ampt']],CRV=[20,30,40,50,60,100,150];
const alat=()=>(root.HidroExcelHujan||require('./excel-hujan.js')).alat;
const DASAR=t=>`IF(Qb_metode="Recession",Qb_dasar*Qb_k^(${t}/24),Qb_dasar)`;// aliran dasar jam ke-t; ambang surut tidak mengubah puncak

// ---------- data dari aplikasi (browser) ----------
function data(L){/* global qAll,sdBanjir,SB */
 const o={},coba=f=>{try{return f()}catch(_){return null}},KB=KH.map(k=>k[0]),mc=!!L.sd&&SB.m==='mc',maks=a=>Math.max(...a);
 o.gama=coba(()=>{const J=root.HidroGama,p=J.par(),G=J.hitung(p);return G&&{p,G:{TR:G.TR,QP:G.QP,TB:G.TB,K:G.K,vol:G.vol,QPn:G.QPn},Q:J.banjir(L,G).map(x=>({T:x.q.T,m:x.m,tm:x.tm}))}});
 o.giuh=coba(()=>{const J=root.HidroGiuh,X=J.data();if(!X||!X.H)return null;const H=X.H,v=J.VS.map(x=>x[0]);if(X.vu>0&&!v.includes(X.vu))v.push(X.vu);
  return{per:H.per,RB:H.RB,RL:H.RL,RA:H.RA,cara:H.cara,nE:X.N.nE,par:X.par,rows:v.map(q=>J.hitung(H,q,X.par))}});
 o.cr=coba(()=>{const C=root.HidroBendungan,Q=qAll(L),a=T=>{const q=Q.find(x=>x.T===T);return q?KB.map(k=>C.crC(q[k],L.A)):null};return{pmf:a('PMF'),q1:a(1000)}});
 // tiga metode kehilangan dihitung sekaligus dengan isian kartu Metode hujan efektif
 o.kh=coba(()=>{const J=root.HidroKehilangan,S=J.ST,P=Array.from(L.ord),nm=k=>J.TANAH.find(t=>t[0]===k)[1],D=L.sd,scs=D?D.Pe:L.pe.reduce((a,b)=>a+b,0),r={P,phi:S.phi,f0:S.f0,fc:S.fc,k:S.k,tanah:nm(S.soil),se:S.se,scs,Q0:KB.map(k=>L['m'+k]),phiS:J.phiSetara(P,scs),mc};
  r.cara=CARA.map(([m])=>{const pe=J.peMetode(P,{m,phi:S.phi,f0:S.f0,fc:S.fc,k:S.k,soil:S.soil,se:S.se}),q=sdBanjir(L,L.P24,undefined,KB,{pe:()=>pe}).q;return{pe:pe.reduce((a,b)=>a+b,0),Q:KB.map(k=>maks(q[k]))}});return r});
 o.tanah=coba(()=>root.HidroKehilangan.TANAH.map(t=>[t[1],t[2],t[3],t[4]]));
 o.pm=coba(()=>{const J=root.HidroPasangan,H=J.hitung(),S=J.ST;if(!H)return null;return{tanah:H.s[1],se:S.se,sep:H.amc3?S.sep:S.se,imp:S.imp,tp:H.tp,cp:H.cp,sub:H.sub?H.sub.length:0,mc,u:Array.from(J.satuan(L)),rows:H.rows.map(r=>({T:r.T,Pe2:r.Pe2,Q2:r.Q2,t2:r.t2}))}});
 return o}

// ---------- lembar ----------
// c = alat bantu dari build(), BK = letak tabel banjir semua kala ulang dari excel-subdas.js
function isi(c,D,BK){const H=D.bj;if(!H||!BK)return;const{wb,set,head,title,sec,col,NM,graf,uji,vb,W4}=c,{lebar,par}=alat()(c),{M,W,nh,NT,t0,n}=BK,nT=M.T.length,nmT=t=>t==='PMF'?'PMF':'T = '+t+' tahun',kT=t=>t==='PMF'?'PMF':'T'+t,PEK="'Pe kala ulang'!";
 const teksKiri=(ws,a)=>{ws.getCell(a).alignment={horizontal:'left'}},KH2=KH.map(k=>'Qp '+k[1]+' (m³/s)'),qpK=(a,h)=>`=INDEX(Banjir_Qp,MATCH(${a},Banjir_T,0),${h+1})`;

 // --- Gama I ---
 if(H.gama){const G=H.gama,p=G.p,ws=wb.addWorksheet('Gama I',{views:[{state:'frozen',ySplit:3}]}),NG=Math.ceil(G.G.TB*1.3)+4,NQ=NG+nh;title(ws,'HSS Gama I (Sri Harto, 1993)','Pembanding dari 30 DAS di Pulau Jawa. Hujan efektif DAS utuh sama dengan lembar Pe kala ulang; aliran dasar sama dengan HSS lain.');
  lebar(ws,[[0,0,44],[1,1,14],[2,2,16],[3,2+nT,13]]);let z=4;const P=(...a)=>par(ws,z++,...a);sec(ws,z++,'Sifat jaringan sungai dan bentuk DAS',9);
  [['Gm_SF','SF = panjang sungai orde 1 ÷ panjang semua orde',p.SF],['Gm_SN','SN = jumlah sungai orde 1 ÷ jumlah semua sungai',p.SN],['Gm_JN','JN = jumlah pertemuan sungai',p.JN],['Gm_D','D = kerapatan jaringan (km/km²)',p.D],['Gm_WF','WF = lebar DAS di 0,75 L ÷ lebar di 0,25 L',p.WF],['Gm_RUA','RUA = luas hulu ÷ A',p.RUA]].forEach(([nm,k,v])=>P(nm,k,v,'0.000'));
  P('Gm_SIM','SIM = WF × RUA','=Gm_WF*Gm_RUA','0.000');P('Gm_norm','Volume dijaga tepat 1 mm',p.norm?'Ya':'Tidak','@',{list:'"Ya,Tidak"'});sec(ws,z++,'Parameter hidrograf satuan',9);
  const zp=z;P('Gm_TR','TR waktu naik (jam)','=0.43*(L_sungai/(100*Gm_SF))^3+1.0665*Gm_SIM+1.2775','0.000',{ok:1});P('Gm_QP','QP debit puncak (m³/s per mm)','=0.1836*A_DAS^0.5886*Gm_TR^(0-0.4008)*Gm_JN^0.2381','0.0000',{ok:1});
  P('Gm_TB','TB waktu dasar (jam)','=27.4132*Gm_TR^0.1457*S_sungai^(0-0.0986)*Gm_SN^0.7344*Gm_RUA^0.2574','0.00',{ok:1});P('Gm_KT','K koefisien tampungan (jam)','=0.5617*A_DAS^0.1798*S_sungai^(0-0.1446)*Gm_SF^(0-1.0897)*Gm_D^0.0452','0.000',{ok:1});
  const zr=z+4,a0=zr+nT+24,pe0=a0+1,u0=pe0+nh+3,U=x=>`$${x}$${u0}:$${x}$${u0+NG-1}`;
  P('Gm_vol','Volume dari rumus (mm)',`=SUM(${U('B')})*3.6/A_DAS`,'0.000');P('Gm_kali','Faktor normalisasi','=IF(Gm_norm="Ya",1/Gm_vol,1)','0.0000');[['TR',G.G.TR],['QP',G.G.QP],['TB',G.G.TB],['K tampungan',G.G.K],['volume rumus',G.G.vol]].forEach(([k,v],i)=>uji('HSS pembanding','Gama I '+k,ws,'B'+(zp+i),v));
  head(ws,zr-1,1,['Kala ulang (tahun)','R24 (mm)','Qp Gama I (m³/s)','Jam puncak',...KH2],32);
  set(ws,'A'+(a0-1),'Hujan efektif tiap jam (mm), jam terakhir di atas agar bisa dikalikan langsung dengan HSS',{bold:1});head(ws,a0,1,['Jam ke-','','',...M.T.map(t=>kT(t.T))],18);
  set(ws,'A'+(u0-2),'Hidrograf satuan dan hidrograf banjir sebelum batas surut',{bold:1});head(ws,u0-1,1,['t (jam)','U rumus (m³/s/mm)','U dipakai (m³/s/mm)',...M.T.map(t=>'Q '+kT(t.T)+' (m³/s)')],32);
  for(let t=0;t<NQ;t++){const r=u0+t;set(ws,'A'+r,t,{b:1,ctr:1});if(t<NG){set(ws,'B'+r,`=IF(OR(A${r}<=0,A${r}>Gm_TB),0,IF(A${r}<=Gm_TR,Gm_QP*A${r}/Gm_TR,Gm_QP*EXP(0-(A${r}-Gm_TR)/Gm_KT)))`,{nf:'0.0000'});set(ws,'C'+r,`=B${r}*Gm_kali`,{nf:'0.0000'})}}
  for(let b=0;b<nh;b++)set(ws,'A'+(pe0+b),nh-b,{b:1,ctr:1});
  M.T.forEach((t,j)=>{const k=col(3+j),r=zr+j,pmf=t.T==='PMF',cn=pmf?'IF(AMC_PMF="III",23*CN_II/(10+0.13*CN_II),CN_II)':'CN_II',S=`${k}$${a0-2}`,Ia=`(Lambda_Ia*${S})`;
   set(ws,k+(a0-2),`=IF(AWC_mm>0,MIN(25400/${cn}-254,AWC_mm),25400/${cn}-254)`,{b:1,nf:'0.00'});const pe=x=>`IF(${x}>${Ia},(${x}-${Ia})^2/(${x}-${Ia}+${S}),0)`;
   for(let b=0;b<nh;b++){const a=`${PEK}$C${BK.E0(j)+b}`,d=`${PEK}$C${BK.E0(j)+b+1}`;set(ws,k+(pe0+b),b<nh-1?`=Kedap_pct/100*(${a}-${d})+(1-Kedap_pct/100)*(${pe(a)}-${pe(d)})`:`=Kedap_pct/100*${a}+(1-Kedap_pct/100)*${pe(a)}`,{nf:'0.000'})}
   for(let x=0;x<NQ;x++){const lo=Math.max(0,x-nh+1),hi=Math.min(x,NG-1),z1=pe0+nh-1;set(ws,k+(u0+x),`=SUMPRODUCT($C$${u0+lo}:$C$${u0+hi},${k}$${z1-(x-lo)}:${k}$${z1-(x-hi)})+${DASAR('$A'+(u0+x))}`,{nf:'0.00'})}
   const q=`${k}${u0}:${k}${u0+NQ-1}`;set(ws,'A'+r,t.T,{b:1,bold:1});teksKiri(ws,'A'+r);set(ws,'B'+r,`='Banjir kala ulang'!D${6+j}`,{b:1,nf:'0.0'});set(ws,'C'+r,`=MAX(${q})`,{ok:1,bold:1,nf:'#,##0.0'});set(ws,'D'+r,`=MATCH(C${r},${q},0)-1`,{b:1,nf:'0'});KH.forEach((_,h)=>set(ws,col(4+h)+r,qpK('$A'+r,h),{b:1,nf:'#,##0.0'}));
   const g=G.Q.find(x=>x.T===t.T);if(g)uji('HSS pembanding','Qp Gama I, '+nmT(t.T),ws,'C'+r,g.m)});
  set(ws,'A'+(a0-2),'S retensi DAS utuh (mm)',{b:1});const jT=M.T.filter(t=>t.T!=='PMF').length;set(ws,'A'+(zr+nT),'Debit puncak (m³/s)',{mu:1});set(ws,'B'+(zr+nT),'U (m³/s per mm)',{mu:1});
  graf(ws,0,zr+nT+2,620,360,'Debit puncak Gama I terhadap empat HSS',{jenis:'batang',sbX:'A'+(zr-1),sbY:'A'+(zr+nT),nfY:'#,##0',seri:[[`C${zr-1}`,`A${zr}:A${zr+jT-1}`,`C${zr}:C${zr+jT-1}`,'14213D'],...KH.map((_,h)=>[col(4+h)+(zr-1),`A${zr}:A${zr+jT-1}`,`${col(4+h)}${zr}:${col(4+h)}${zr+jT-1}`,W4[h]])]});
  graf(ws,6,zr+nT+2,560,360,'Hidrograf satuan Gama I',{jenis:'garis',minX:0,sbX:'A'+(u0-1),sbY:'B'+(zr+nT),nfY:'0.0',seri:[['C'+(u0-1),`A${u0}:A${u0+NG-1}`,`C${u0}:C${u0+NG-1}`,W4[0]]]})}

 // --- GIUH ---
 if(H.giuh){const G=H.giuh,O=G.per.length,ws=wb.addWorksheet('GIUH',{views:[{state:'frozen',ySplit:3}]}),z0=6,z1=z0+O-1;title(ws,'Ct dan Cp tanpa data debit dari jaringan sungai (GIUH)','Rodríguez-Iturbe & Valdés (1979): qp = 1,31·RL^0,43·v/LΩ dan tp = 0,44·(LΩ/v)·(RB/RA)^0,55·RL^−0,38.');lebar(ws,[[0,0,46],[1,7,16]]);
  head(ws,5,1,['Orde sungai (Strahler)','Jumlah sungai','Panjang rata-rata (km)','Luas rata-rata (km²)'],30);G.per.forEach((p,i)=>{const r=z0+i;set(ws,'A'+r,p.w,{b:1});teksKiri(ws,'A'+r);set(ws,'B'+r,p.n,{in:1,nf:'0'});set(ws,'C'+r,p.L,{in:1,nf:'0.000'});set(ws,'D'+r,p.A,{in:1,nf:'0.000'})});
  set(ws,'A'+(z1+1),`Diukur aplikasi dari ${G.nE} ruas sungai; luas tiap sungai dari `+({dem:'arah aliran DEM (D8)',poly:'poligon sub-DAS',pjg:'panjang alur di hulunya'})[G.cara]+'.',{mu:1});
  let z=z1+3;const w=`$A$${z0}:$A$${z1}`,reg=k=>`SUMPRODUCT((${w}-AVERAGE(${w}))*LN($${k}$${z0}:$${k}$${z1}))/DEVSQ(${w})`;sec(ws,z++,'Rasio Horton (kemiringan regresi ln terhadap orde)',8);
  [['Gi_RB','RB rasio jumlah, wajar 3–5',`=EXP(0-${reg('B')})`,G.RB],['Gi_RL','RL rasio panjang, wajar 1,5–3,5',`=EXP(${reg('C')})`,G.RL],['Gi_RA','RA rasio luas, wajar 3–6',`=EXP(${reg('D')})`,G.RA]].forEach(([nm,k,f,v])=>{uji('HSS pembanding','GIUH '+nm.slice(3),ws,'B'+z,v);par(ws,z++,nm,k,f,'0.000',{ok:1})});par(ws,z++,'Gi_LO','LΩ panjang sungai orde tertinggi (km)',`=C${z1}`,'0.000');
  z++;head(ws,z,1,['Kecepatan aliran saat banjir v (m/s)','tp (jam)','qp (1/jam)','Qp (m³/s per mm)','Ct','Cp'],30);G.rows.forEach((r,i)=>{const y=z+1+i;set(ws,'A'+y,r.v,{in:1,nf:'0.0'});teksKiri(ws,'A'+y);set(ws,'B'+y,`=0.44*Gi_LO/A${y}*(Gi_RB/Gi_RA)^0.55*Gi_RL^(0-0.38)`,{b:1,nf:'0.000'});set(ws,'C'+y,`=1.31*Gi_RL^0.43*A${y}/Gi_LO`,{b:1,nf:'0.0000'});set(ws,'D'+y,`=C${y}*A_DAS/3.6`,{b:1,nf:'0.000'});
   set(ws,'E'+y,`=B${y}/(F_Snyder*(L_sungai*Lc_km)^n_Snyder)`,{ok:1,bold:1,nf:'0.000'});set(ws,'F'+y,`=D${y}*B${y}/(0.278*A_DAS)`,{ok:1,bold:1,nf:'0.000'});if(G.par.A===D.A&&G.par.L===D.L&&G.par.Lc===D.Lc&&G.par.n===D.N){uji('HSS pembanding',`GIUH Ct, v ${r.v} m/s`,ws,'E'+y,r.Ct);uji('HSS pembanding',`GIUH Cp, v ${r.v} m/s`,ws,'F'+y,r.Cp)}});
  set(ws,'A'+(z+G.rows.length+2),'Cp sama untuk semua v. Makin besar v, makin kecil Ct dan makin cepat banjir datang.',{mu:1});
  graf(ws,0,z+G.rows.length+4,560,320,'Ct menurut kecepatan aliran',{jenis:'batang',sbX:'A'+z,nfY:'0.0',seri:[['E'+z,`A${z+1}:A${z+G.rows.length}`,`E${z+1}:E${z+G.rows.length}`,W4[1]]]})}

 // --- Creager ---
 if(H.cr&&(H.cr.pmf||H.cr.q1)){const C=H.cr,ws=wb.addWorksheet('Creager',{views:[{state:'frozen',ySplit:3}]}),z0=7,k0=37,nK=41,kz=k0+nK-1,cr=(k,A)=>`0.0283168*46*${k}*(0.386102*${A})^(0.894*(0.386102*${A})^(0-0.048))`;title(ws,'Kewajaran debit puncak: kurva Creager','Q = 46·C·A^(0,894·A^−0,048) dalam ft³/s dan mi², diubah ke m³/s dan km². PMF wajar bila C antara 20 dan 150.');
  lebar(ws,[[0,0,34],[1,8,15]]);par(ws,4,'Cr_satuan','Q pada C = 1 (m³/s)','='+cr('1','A_DAS'),'0.000');head(ws,z0-1,1,['HSS','Qp PMF (m³/s)','C Creager PMF','Penilaian PMF','Qp Q1000 (m³/s)','C Creager Q1000','Luas DAS (km²)'],32);
  KH.forEach(([k,nm],h)=>{const r=z0+h;set(ws,'A'+r,nm,{b:1,bold:1});set(ws,'G'+r,'=A_DAS',{b:1,nf:'#,##0.00'});[['B','C','"PMF"',C.pmf],['E','F','1000',C.q1]].forEach(([a,b,T,v])=>{if(!v){set(ws,a+r,'-',{b:1,ctr:1});set(ws,b+r,'-',{b:1,ctr:1});return}set(ws,a+r,qpK(T,h),{b:1,nf:'#,##0.0'});set(ws,b+r,`=${a}${r}/Cr_satuan`,{ok:1,bold:1,nf:'0.0'});uji('HSS pembanding',`C Creager ${T==='1000'?'Q1000':'PMF'} ${nm}`,ws,b+r,v[h])});
   set(ws,'D'+r,`=IF(ISNUMBER(C${r}),IF(C${r}>150,"di atas C150: terlalu besar",IF(C${r}<20,"di bawah C20: terlalu kecil","wajar (C20–C150)")),"-")`,{b:1})});
  ws.getColumn(4).width=30;set(ws,'A5','Debit puncak (m³/s, skala log)',{mu:1});head(ws,k0-1,1,['Luas DAS (km², skala log)',...CRV.map(x=>'C'+x)],20);set(ws,'A'+(k0-2),'Kurva Creager: debit (m³/s) tiap luas DAS',{bold:1});
  for(let i=0;i<nK;i++){const r=k0+i;set(ws,'A'+r,`=10^(${i}/10)`,{b:1,nf:'#,##0.0'});teksKiri(ws,'A'+r);CRV.forEach((x,j)=>set(ws,col(1+j)+r,'='+cr(x,'$A'+r),{nf:'#,##0'}))}
  const WC=['94A3B8','CBD5E1','CBD5E1','94A3B8','CBD5E1','94A3B8','475569'],sr=[];CRV.forEach((x,j)=>sr.push([col(1+j)+(k0-1),`A${k0}:A${kz}`,`${col(1+j)}${k0}:${col(1+j)}${kz}`,x===20||x===150?'B45309':WC[j],{putus:x!==20&&x!==150}]));
  if(C.pmf)KH.forEach(([k],h)=>sr.push([`A${z0+h}`,`G${z0+h}:G${z0+h}`,`B${z0+h}:B${z0+h}`,W4[h],{titik:1,besar:8}]));graf(ws,0,z0+5,820,440,'Debit puncak PMF terhadap kurva Creager',{jenis:'garis',log:1,logY:1,minX:1,maxX:10000,minY:10,maxY:100000,sbX:'A'+(k0-1),sbY:'A5',nfX:'#,##0',nfY:'#,##0',seri:sr})}

 // --- Green-Ampt tiap menit untuk semua kala ulang ---
 const KJ=H.kh,PM=H.pm;if(!H.tanah||!KJ)return;
 const ada=PM&&PM.rows.length===nT&&PM.rows.every((r,j)=>r.T===M.T[j].T),nJ=Math.max(nh,KJ.P.length),jK=ada?nT:0,nk=jK+1,k=j=>col(2+j),wg=wb.addWorksheet('Green-Ampt',{views:[{state:'frozen',xSplit:2,ySplit:3}]}),j0=22,e0=j0+nJ+3,f0=e0+nJ+4;
 title(wg,'Kehilangan hujan Green-Ampt','Kapasitas infiltrasi f = K·(1 + ψ·Δθ/F), Δθ = (1 − Se)·θe, dihitung tiap 1 menit; F = infiltrasi kumulatif. Infiltrasi tiap menit = yang terkecil antara hujan dan f.');lebar(wg,[[0,0,40],[1,1,18],[2,Math.max(9,2+nk),14]]);
 const TN=H.tanah,s0=5,s1=s0+TN.length-1,cari=(x,i)=>`INDEX($${'FGHI'[i]}$${s0}:$${'FGHI'[i]}$${s1},MATCH(${x},Tanah_nama,0))`;head(wg,s0-1,6,['Jenis tanah','θe','ψ (cm)','K (cm/jam)'],18);wg.getColumn(6).width=24;TN.forEach((t,i)=>t.forEach((v,j)=>set(wg,col(5+j)+(s0+i),v,{b:1,nf:j===1?'0.000':'0.00'})));NM(wg,`F${s0}:F${s1}`,'Tanah_nama');set(wg,'F'+(s1+1),'Rawls dkk. (1983) dalam Chow dkk. (1988) tabel 4.3.1',{mu:1});
 let z=4;const G=(...a)=>par(wg,z++,...a);
 if(ada){sec(wg,z++,'Pasangan metode (semua kala ulang)',3);G('GA_tanah','Jenis tanah',PM.tanah,'@',{list:'Tanah_nama'});G('GA_Se','Kejenuhan awal Se',PM.se,'0.00');G('GA_Se_PMF','Se untuk PMF',PM.sep,'0.00');G('GA_kedap','Kedap air (%)',PM.imp,'0.0');G('GA_Khid','K (mm/jam)','='+cari('GA_tanah',3)+'*10','0.00');G('GA_psi','ψ (mm)','='+cari('GA_tanah',2)+'*10','0.0');G('GA_theta','θe','='+cari('GA_tanah',1),'0.000')}
 sec(wg,z++,'Lembar Kehilangan hujan (kala ulang terpilih)',3);G('GK_tanah','Jenis tanah',KJ.tanah,'@',{list:'Tanah_nama'});G('GK_Se','Kejenuhan awal Se',KJ.se,'0.00');G('GK_Khid','K (mm/jam)','='+cari('GK_tanah',3)+'*10','0.00');G('GK_psi','ψ (mm)','='+cari('GK_tanah',2)+'*10','0.0');G('GK_theta','θe','='+cari('GK_tanah',1),'0.000');
 const JD=[...(ada?M.T.map(t=>kT(t.T)):[]),'Kala ulang terpilih'],KP=ada?["GA_Khid","GA_psi*(1-MIN(1,MAX(0,GA_Se)))*GA_theta","GA_psi*(1-MIN(1,MAX(0,GA_Se_PMF)))*GA_theta"]:[],KK=['GK_Khid','GK_psi*(1-MIN(1,MAX(0,GK_Se)))*GK_theta'];
 [[j0,'Hujan tiap jam (mm)',['Jam ke-','']],[e0,'Hujan efektif tiap jam (mm)',['Jam ke-','']],[f0,'Infiltrasi kumulatif F di akhir tiap menit (mm)',['Menit ke-','Jam ke-']]].forEach(([r,t,a])=>{set(wg,'A'+(r-1),t,{bold:1});head(wg,r,1,[...a,...JD],32)});
 set(wg,'A'+(f0-2),'ψ·Δθ (mm)',{b:1});const nM=nJ*60;
 for(let i=0;i<nJ;i++){set(wg,'A'+(j0+1+i),i+1,{b:1,ctr:1});set(wg,'A'+(e0+1+i),i+1,{b:1,ctr:1})}for(let m=0;m<nM;m++){set(wg,'A'+(f0+1+m),m+1,{ctr:1});set(wg,'B'+(f0+1+m),(m/60|0)+1,{ctr:1})}
 const biasa=KJ.P.length<=24&&!M.fr;
 for(let j=0;j<nk;j++){const kj=k(j),kh=j===jK,pmf=!kh&&M.T[j].T==='PMF',Kh=kh?KK[0]:KP[0],pt=`${kj}$${f0-2}`;set(wg,kj+(f0-2),'='+(kh?KK[1]:pmf?KP[2]:KP[1]),{b:1,nf:'0.00'});
  for(let i=0;i<nJ;i++){const r=j0+1+i,b=BK.E0(j)+nh-1-i;if(kh)set(wg,kj+r,biasa&&i<24?`=INDEX(Hujan_jam,${i+1})`:KJ.P[i]||0,biasa&&i<24?{b:1,nf:'0.000'}:{in:1,nf:'0.000'});else set(wg,kj+r,i>=nh?0:i?`=${PEK}$C${b}-${PEK}$C${b+1}`:`=${PEK}$C${b}`,{nf:'0.000'})}
  for(let m=0;m<nM;m++){const r=f0+1+m,p=`${kj}$${j0+1+(m/60|0)}/60`,F=kj+(r-1);set(wg,kj+r,m?`=${F}+MIN(${p},IF(${F}>0,${Kh}*(1+${pt}/${F})/60,1E+99))`:'='+p,{nf:'0.000'})}
  for(let i=0;i<nJ;i++){const r=e0+1+i,P=kj+(j0+1+i),a=f0+(i+1)*60,F=i?`(${kj}${a}-${kj}${a-60})`:kj+a,e=`IF(${P}-${F}>0.000000001,${P}-${F},0)`;set(wg,kj+r,kh?'='+e:`=GA_kedap/100*${P}+(1-GA_kedap/100)*${e}`,{ok:1,nf:'0.000'})}}
 set(wg,'A'+(e0+nJ+1),'Jumlah',{b:1,bold:1});for(let j=0;j<nk;j++)set(wg,k(j)+(e0+nJ+1),`=SUM(${k(j)}${e0+1}:${k(j)}${e0+nJ})`,{ok:1,bold:1,nf:'0.00'});

 // konvolusi hujan efektif (jam 1 di atas) dengan HSS yang ditulis dari jam terakhir ke jam 0
 const konv=(ws,x,kP,p0,nP,kU,ur,nU)=>{const a=Math.max(0,x-nU+1),b=Math.min(nP-1,x);return a>b?'0':`SUMPRODUCT(${kP}$${p0+a}:${kP}$${p0+b},${kU}$${ur+nU-1-(x-a)}:${kU}$${ur+nU-1-(x-b)})`};

 // --- Kehilangan hujan ---
 {const ws=wb.addWorksheet('Kehilangan hujan',{views:[{state:'frozen',ySplit:3}]}),K=KJ,z0=25,z1=z0+nJ-1,u0=z1+30,r0=14;title(ws,'Pembanding hujan efektif: indeks φ, Horton, Green-Ampt','Hujan jam-jaman dan HSS sama dengan hasil utama; hanya cara menghitung kehilangan air yang berbeda.');lebar(ws,[[0,0,46],[1,1,16],[2,20,15]]);
  let y=4;const P=(...a)=>par(ws,y++,...a);P('Phi_mm','Indeks φ (mm/jam)',K.phi,'0.00');P('Hor_f0','Horton f0 kapasitas awal (mm/jam)',K.f0,'0.00');P('Hor_fc','Horton fc kapasitas akhir (mm/jam)',K.fc,'0.00');P('Hor_k','Horton k peluruhan (1/jam)',K.k,'0.00');P('Pe_acuan','Hujan efektif SCS-CN, hasil utama (mm)',"=INDEX('Banjir kala ulang'!$E$6:$E$"+(5+nT)+',MATCH(T_desain,Banjir_T,0))','0.00');P('Phi_setara','φ yang memberi hujan efektif sama dengan SCS-CN (mm/jam)',`=MAX(0,MAX(H${z0}:H${z1}))`,'0.000',{ok:1});set(ws,'A'+y,'Jenis tanah dan Se Green-Ampt diisi di lembar Green-Ampt.',{mu:1});
  head(ws,r0-1,1,['Metode','Hujan efektif (mm)','Beda terhadap SCS-CN',...KH2],32);head(ws,z0-1,1,['Jam ke-','Hujan (mm)','Efektif indeks φ (mm)','Kapasitas Horton (mm)','Efektif Horton (mm)','Efektif Green-Ampt (mm)','Hujan urut besar (mm)','φ uji (mm/jam)'],34);
  for(let i=0;i<nJ;i++){const r=z0+i;set(ws,'A'+r,i+1,{b:1,ctr:1});set(ws,'B'+r,`='Green-Ampt'!${k(jK)}${j0+1+i}`,{b:1,nf:'0.000'});set(ws,'C'+r,`=MAX(0,B${r}-Phi_mm)`,{b:1,nf:'0.000'});set(ws,'D'+r,`=Hor_fc+(Hor_f0-Hor_fc)/Hor_k*(EXP(0-Hor_k*(A${r}-1))-EXP(0-Hor_k*A${r}))`,{b:1,nf:'0.000'});set(ws,'E'+r,`=MAX(0,B${r}-D${r})`,{b:1,nf:'0.000'});set(ws,'F'+r,`='Green-Ampt'!${k(jK)}${e0+1+i}`,{b:1,nf:'0.000'});
   set(ws,'G'+r,`=LARGE($B$${z0}:$B$${z1},A${r})`,{b:1,nf:'0.000'});set(ws,'H'+r,`=(SUM(G$${z0}:G${r})-Pe_acuan)/A${r}`,{b:1,nf:'0.000'})}
  const KP=['C','E','F'],q0=u0+1,kU=h=>col(1+h),kQ=(m,h)=>col(6+m*5+h);
  set(ws,'A'+r0,'SCS-CN (hasil utama)',{b:1,bold:1});set(ws,'B'+r0,'=Pe_acuan',{ok:1,nf:'0.00'});set(ws,'C'+r0,'-',{b:1,ctr:1});KH.forEach((_,h)=>{set(ws,col(3+h)+r0,qpK('T_desain',h),{ok:1,nf:'#,##0.0'});uji('Kehilangan hujan','Qp SCS-CN '+KH[h][1],ws,col(3+h)+r0,K.Q0[h])});uji('Kehilangan hujan','Hujan efektif SCS-CN',ws,'B'+r0,K.scs);if(K.phiS>1e-6)uji('Kehilangan hujan','φ setara SCS-CN',ws,'B9',K.phiS);
  if(!K.mc){set(ws,'A'+(u0-1),'Kiri: jumlah HSS semua sub-DAS di titik tinjau (m³/s/mm), jam terakhir di atas. Kanan: hidrograf tiap metode (m³/s)',{bold:1});head(ws,u0,1,['Jam HSS',...KH.map(x=>'HSS '+x[1])],32);for(let i=0;i<NT;i++){const t=NT-1-i,r=q0+i;set(ws,'A'+r,t,{b:1,ctr:1});KH.forEach(([kk],h)=>{const w=W[kk];set(ws,kU(h)+r,`=SUM('${w.nm}'!$${col(w.g4)}$${t0+t}:$${col(w.g4+n-1)}$${t0+t})`,{nf:'0.0000'})})}
   head(ws,u0,6,['t (jam)']);CARA.forEach(([,nm],m)=>{head(ws,u0,7+m*5,KH.map(x=>nm+' '+x[1]));if(m<2)ws.getColumn(11+m*5).width=3});
   for(let x=0;x<NT;x++){const r=q0+x;set(ws,'F'+r,x,{b:1,ctr:1});CARA.forEach((_,m)=>KH.forEach((__,h)=>set(ws,kQ(m,h)+r,`=${konv(ws,x,'$'+KP[m],z0,nJ,'$'+kU(h),q0,NT)}+${DASAR('$F'+r)}`,{nf:'0.00'})))}}
  CARA.forEach(([,nm],m)=>{const r=r0+1+m,A=K.cara[m];set(ws,'A'+r,nm,{b:1,bold:1});set(ws,'B'+r,`=SUM(${KP[m]}${z0}:${KP[m]}${z1})`,{ok:1,nf:'0.00'});set(ws,'C'+r,`=IF(Pe_acuan>0,B${r}/Pe_acuan-1,"-")`,{b:1,nf:'+0.0%;-0.0%;0.0%'});uji('Kehilangan hujan','Hujan efektif '+nm,ws,'B'+r,A.pe);
   KH.forEach((_,h)=>{if(K.mc)set(ws,col(3+h)+r,A.Q[h],{ap:1,nf:'#,##0.0'});else{const q=kQ(m,h);set(ws,col(3+h)+r,`=MAX(${q}${q0}:${q}${q0+NT-1})`,{ok:1,nf:'#,##0.0'});uji('Kehilangan hujan',`Qp ${nm} ${KH[h][1]}`,ws,col(3+h)+r,A.Q[h])}})});
  if(K.mc)set(ws,'A'+(r0+4),'Muskingum-Cunge: debit bergantung pada besar banjir, jadi Qp tiga metode ini angka dari aplikasi.',{mu:1});
  set(ws,'A'+(r0+6),'Hujan (mm)',{mu:1});set(ws,'B'+(r0+6),'Debit puncak (m³/s)',{mu:1});const X=`A${z0}:A${z1}`;graf(ws,0,z1+3,640,400,'Hujan dan hujan efektif tiap metode',{jenis:'batang',sbX:'A'+(z0-1),sbY:'A'+(r0+6),nfY:'0',seri:[['B'+(z0-1),X,`B${z0}:B${z1}`,W4[0]],...KP.map((a,m)=>[a+(z0-1),X,`${a}${z0}:${a}${z1}`,W4[m+1]])]});
  graf(ws,7,z1+3,620,400,'Debit puncak tiap metode',{jenis:'batang',sbX:'A'+(r0-1),sbY:'B'+(r0+6),nfY:'#,##0',seri:KH.map((_,h)=>[col(3+h)+(r0-1),`A${r0}:A${r0+3}`,`${col(3+h)}${r0}:${col(3+h)}${r0+3}`,W4[h]])})}

 // --- Pasangan metode ---
 if(ada){const ws=wb.addWorksheet('Pasangan metode',{views:[{state:'frozen',ySplit:3}]}),r0=11,r1=r0+nT-1,nU=PM.u.length,pk=PM.u.indexOf(Math.max(...PM.u)),NQ=Math.min(nU+nh,Math.ceil(1.5*(pk+nh))+6),q0=r1+30,kQ=j=>col(3+j);title(ws,'Dua pasangan metode (Modul 2 BTB 2022)','Pasangan 1 = SCS-CN + HSS SCS (hasil utama). Pasangan 2 = Green-Ampt + HSS Snyder setara HEC-HMS (Clark).');lebar(ws,[[0,0,34],[1,1,18],[2,2,18],[3,2+Math.max(nT,5),15]]);
  set(ws,'A4','Waktu tunda Snyder tp DAS utuh (jam)',{b:1});set(ws,'B4',PM.tp,{ap:1,nf:'0.00'});set(ws,'A5','Cp Snyder',{b:1});set(ws,'B5',PM.cp,{ap:1,nf:'0.00'});set(ws,'A6','Tanah, Se, dan kedap air diisi di lembar Green-Ampt. HSS Snyder dibentuk dari iterasi Clark'+(PM.sub?` untuk ${PM.sub} sub-DAS lalu ditelusuri ke titik tinjau`:'')+'.',{mu:1});vb(ws,'A7','clark');
  head(ws,r0-1,1,['Kala ulang (tahun)','Hujan rencana (mm)','Efektif pasangan 1 (mm)','Efektif pasangan 2 (mm)','Qp pasangan 1 (m³/s)','Qp pasangan 2 (m³/s)','Beda pasangan 2'],34);
  if(!PM.mc){set(ws,'A'+(q0-2),'HSS Snyder di titik tinjau (jam terakhir di atas) dan hidrograf pasangan 2 (m³/s)',{bold:1});head(ws,q0-1,1,['Jam HSS','HSS (m³/s/mm)','t (jam)',...M.T.map(t=>'Q '+kT(t.T))],32);for(let i=0;i<nU;i++){set(ws,'A'+(q0+i),nU-1-i,{b:1,ctr:1});set(ws,'B'+(q0+i),PM.u[nU-1-i],{ap:1,nf:'0.0000'})}for(let x=0;x<NQ;x++)set(ws,'C'+(q0+x),x,{b:1,ctr:1})}
  M.T.forEach((t,j)=>{const r=r0+j,A=PM.rows[j];set(ws,'A'+r,t.T,{b:1,bold:1});teksKiri(ws,'A'+r);set(ws,'B'+r,`='Banjir kala ulang'!D${6+j}`,{b:1,nf:'0.0'});set(ws,'C'+r,`='Banjir kala ulang'!E${6+j}`,{b:1,nf:'0.0'});set(ws,'D'+r,`='Green-Ampt'!${k(j)}${e0+nJ+1}`,{b:1,nf:'0.0'});set(ws,'E'+r,`='Banjir kala ulang'!F${6+j}`,{ok:1,nf:'#,##0.0'});uji('Kehilangan hujan','Hujan efektif pasangan 2, '+nmT(t.T),ws,'D'+r,A.Pe2);
   if(PM.mc)set(ws,'F'+r,A.Q2,{ap:1,nf:'#,##0.0'});else{for(let x=0;x<NQ;x++)set(ws,kQ(j)+(q0+x),`=${konv(ws,x,`'Green-Ampt'!${k(j)}`,e0+1,nJ,'$B',q0,nU).replace(/:'Green-Ampt'!/g,':')}+${DASAR('$C'+(q0+x))}`,{nf:'0.00'});set(ws,'F'+r,`=MAX(${kQ(j)}${q0}:${kQ(j)}${q0+NQ-1})`,{ok:1,bold:1,nf:'#,##0.0'});uji('Kehilangan hujan','Qp pasangan 2, '+nmT(t.T),ws,'F'+r,A.Q2)}
   set(ws,'G'+r,`=IF(E${r}>0,F${r}/E${r}-1,"-")`,{b:1,nf:'+0%;-0%;0%'})});
  set(ws,'A'+(r1+2),'Debit puncak (m³/s)',{mu:1});const e=r1-(M.T[nT-1].T==='PMF'?1:0),X=`A${r0}:A${e}`;graf(ws,0,r1+4,720,420,'Qp kedua pasangan tiap kala ulang',{jenis:'batang',sbX:'A'+(r0-1),sbY:'A'+(r1+2),nfY:'#,##0',seri:[['E'+(r0-1),X,`E${r0}:E${e}`,W4[0]],['F'+(r0-1),X,`F${r0}:F${e}`,W4[1]]]})}}
const API={data,isi,DASAR};root.HidroExcelBanjir=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
