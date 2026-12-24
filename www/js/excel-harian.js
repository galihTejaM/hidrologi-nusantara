// ===== Excel analisa: skenario hujan 24, 48, dan 72 jam untuk semua kala ulang, dengan rumus =====
// Rantai sama dengan hujan-berurutan.js: maksimum tahunan 2 dan 3 hari -> analisis frekuensi (salinan lembar Data hujan dan Frekuensi untuk seri itu)
// -> pecahan hari dari kejadian tercatat -> SCS-CN menerus dengan laju resapan minimum -> HSS tiap sub-DAS yang sudah ditelusuri (excel-subdas.js).
// Angka dari aplikasi (abu-abu): tahun kejadian tengah, hidrograf tiap kejadian tercatat, dan tabel kepekaan, karena masing-masing memerlukan
// puluhan sampai ribuan hitungan ulang.
(function(root){'use strict';
const KH=[['S','SCS'],['N','Snyder'],['I','ITB'],['K','Nakayasu']],KEL='Skenario 48 dan 72 jam';

// ---------- data dari aplikasi (browser) ----------
function data(L,MET){/* global R,HidroBerurutan,arfQ,gevMaxP,HM,SB */
 const B0=root.HidroBerurutan,kartu=root.HidroSkenarioHarian;if(!B0||!kartu||!L)return null;const k=root.HidroHss.utama(),F=kartu.laju(),B=B0.bahan(L,k,F.v);if(B.kurang)return null;
 const A=[...B0.semuaKala(B),B0.pmf(B)].filter(Boolean);if(!A.length)return null;const Tk=B0.kalaRinci(L,A.map(a=>a.T)),H=A.find(a=>a.T===Tk),seri=[0,1,2,3].map(n=>n>1?B.E[n].map(e=>({thn:e.thn,x:Math.round(e.tot*100)/100,mm:e.mm,turun:Math.abs(e.tot*100%1-.5)<1e-6&&Math.round(e.tot*100)<e.tot*100})):null);
 const ks=root.HidroGrafikHarian.kepekaanTeks(B0.kepekaan(B,H.r[1],H.r[0],Tk,1000)),kosong=x=>x.map(v=>isFinite(v)?v:null);
 return{k,fc:F.v,sumber:F.isi?'Diisi pengguna di aplikasi':F.t?'Dari kelompok tanah hidrologi':'[data perlu dilengkapi] Jenis tanah belum diimpor',Tk,tetap:B.tetap,mc:!!L.sd&&SB.m==='mc',seri,T:R.T.slice(),
  app:[0,1,2,3].map(n=>n>1?MET.map(([m])=>{try{return kosong(arfQ(m,seri[n].map(e=>e.x)))}catch(_){return[]}}):null),gevK:[0,1,2,3].map(n=>{if(n<2)return 0;const x=seri[n].map(e=>e.x);try{return gevMaxP(HM.mean(x),HM.sd(x),HM.skew(x)).k}catch(_){return 0}}),
  skn:A.map(a=>({T:a.T,r:a.r.map(x=>({R:x.R,arf:B.arf(x.n,a.T),P:x.P,Pe:x.Pe,qp:x.qp,tp:x.tp,vol:x.vol,thn:x.thn,q:B.tetap||(L.sd&&SB.m==='mc')?x.q:null}))})),jam:A.map(a=>B.jam(a.T)),pmp:A.some(a=>a.T==='PMF')?B.pmp.map((x,n)=>x&&n>1?{Xc:x.Xc,Sc:x.Sc,Km:x.Km,hujan:B.hujan(n,'PMF'),jam:B0.JAM_TETAP[n]}:null):null,
  jam1:{P:H.r[0].jamP,Pe:H.r[0].jamPe},susut:L.QB.m==='rec'?Math.pow(L.QB.k,1/24):1,hari:H.r.map(x=>x.hari),kering:B0.keringLagi(B,H.r[1],Tk),urut:[1,2].map(j=>{const u=B0.urutan(B,H.r[j],Tk);return[u.kecil,u.besar].map(x=>({qp:x.qp,q:x.q}))}),
  kejadian:[1,2].map(j=>({pakai:H.r[j].thn,d:[...H.r[j].semua].sort((a,b)=>a.thn-b.thn).map(u=>({thn:u.thn,qp:u.qp,q:u.q}))})),peka:ks}}

// ---------- lembar ----------
// c = alat bantu dari build(); BK = letak tabel dari excel-subdas.js
function isi(c,D,BK){const H=D.hb;if(!H||!BK||!(D.harian&&D.harian.t.length))return;const{wb,set,head,title,sec,col,NM,graf,uji,W4}=c,{W,n:nS,NT,t0,b0,q,ek}=BK,nD=H.skn.length,nU=H.skn.filter(x=>x.T!=='PMF').length,iP=nU<nD?nU:-1,nmT=T=>T==='PMF'?'PMF':`T = ${T} tahun`,lbT=T=>T==='PMF'?'PMF':'T'+T,WT=['2F9488','26859A','2B7596','2F669B','35579B','434A98','533F95','633890','732F87','821F72','8C1650','6B0F2E'],wt=i=>WT[nU>1?Math.round(i*11/(nU-1)):0];
 const lebar=(ws,L)=>L.forEach(([a,b,w])=>{for(let i=a;i<=b;i++)ws.getColumn(i+1).width=w}),kiri=(ws,a)=>{ws.getCell(a).alignment={horizontal:'left',vertical:'middle'}},NH=NT+48,sama=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 // --- seri maksimum tahunan dan frekuensi 2 dan 3 hari: rumus lembar Data hujan dan Frekuensi disalin dengan nama sel sendiri ---
 const DH=wb.getWorksheet('Data hujan'),FR=wb.getWorksheet('Frekuensi'),letak=nm=>{const m=wb.definedNames.model.find(d=>d.name===nm);return m&&m.ranges[0].split('!')[1].replace(/\$/g,'')};
 const nama=wb.definedNames.model.filter(d=>/^'?(Data hujan|Frekuensi)'?!/.test(d.ranges[0]||'')).map(d=>[d.name,d.ranges[0]]),NMR=new RegExp('\\b('+nama.map(x=>x[0]).sort((a,b)=>b.length-a.length).join('|')+')\\b','g'),nY=D.am.length,h0=5,hh=letak('HH_kor').match(/\d+/g).map(Number);
 const RF={},EV={};
 for(const n of [2,3]){const sD=`Hujan maks ${n} hari`,sF=`Frekuensi ${n} hari`,ak=`_${n}hari`,ubah=f=>f.replace(NMR,'$1'+ak).replace(/'Data hujan'!/g,`'${sD}'!`).replace(/\bFrekuensi!/g,`'${sF}'!`);
  const salin=(asal,nm)=>{const ws=wb.addWorksheet(nm,{views:[Object.assign({},asal.views[0])]});asal.columns.forEach((k,i)=>{if(k.width)ws.getColumn(i+1).width=k.width});
   asal.eachRow((r,z)=>{if(r.height)ws.getRow(z).height=r.height;r.eachCell((s,k)=>{const t=ws.getCell(z,k),v=s.value;t.value=v&&v.formula?{formula:ubah(v.formula),result:typeof v.result==='string'?v.result:undefined}:v;t.style=Object.assign({},s.style)})});return ws};
  const wd=salin(DH,sD),wf=salin(FR,sF);nama.forEach(([x,ref])=>{const m=ref.split('!');NM(/Data hujan/.test(m[0])?wd:wf,m[1].replace(/\$/g,''),x+ak)});
  title(wd,`Hujan maksimum tahunan ${n} hari berturut-turut`,'Jumlah terbesar hujan wilayah terkoreksi pada hari yang berurutan, dari lembar Hujan harian. Tahun mengikuti hari terakhir.');title(wf,`Analisa frekuensi hujan ${n} hari`,'Rumus sama dengan lembar Frekuensi, tetapi memakai hujan maksimum tahunan '+n+' hari.');
  const S=H.seri[n],cocok=sama(S.map(e=>e.thn),D.years);wd.getCell('C'+h0).value=`R maks ${n} hari (mm)`;
  const K=[17,18,...Array.from({length:n},(_,j)=>19+j)];head(wd,h0,K[0]+1,[`Jumlah ${n} hari (mm)`,'Hari terakhir',...Array.from({length:n},(_,j)=>'Hujan hari '+(j+1)+' (mm)')],42);K.forEach(k=>{wd.getColumn(k+1).width=14});
  const G=j=>`'Hujan harian'!$G$${hh[0]+n-1-j}:$G$${hh[1]-j}`,Tg=j=>`'Hujan harian'!$A$${hh[0]+n-1-j}:$A$${hh[1]-j}`,Th=`'Hujan harian'!$B$${hh[0]+n-1}:$B$${hh[1]}`,jm='('+Array.from({length:n},(_,j)=>G(j)).join('+')+')',urut=`(${Tg(0)}-${Tg(n-1)}=${n-1})`,cT=col(K[0]),cH=col(K[1]);
  S.forEach((e,i)=>{const z=h0+1+i;wd.getCell('B'+z).value=e.thn;if(cocok){set(wd,cT+z,`=SUMPRODUCT(MAX((${Th}=B${z})*${urut}*${jm}))`,{b:1,nf:'0.00'});set(wd,cH+z,`=SUMPRODUCT(MAX((${Th}=B${z})*${urut}*(ABS(${jm}-${cT}${z})<0.000001)*${Tg(0)}))`,{b:1,nf:'yyyy-mm-dd'});
    for(let j=0;j<n;j++)set(wd,col(K[2]+j)+z,`=INDEX(HH_kor,MATCH(${cH}${z},HH_tgl,0)-${n-1-j})`,{b:1,nf:'0.00'});set(wd,'C'+z,`=ROUND(${cT}${z}${e.turun?'-1E-09':''},2)`,{b:1,nf:'0.00'})}
   else{e.mm.forEach((v,j)=>set(wd,col(K[2]+j)+z,v,{ap:1,nf:'0.00'}));set(wd,'C'+z,e.x,{ap:1,nf:'0.00'})}
   uji(KEL,`Hujan maksimum ${n} hari ${e.thn}`,wd,'C'+z,e.x)});
  EV[n]={thn:`'${sD}'!$B$${h0+1}:$B$${h0+nY}`,h:j=>`'${sD}'!$${col(K[2]+j)}$${h0+1}:$${col(K[2]+j)}$${h0+nY}`};
  graf(wd,10,28,600,300,`Hujan maksimum tahunan ${n} hari`,{jenis:'batang',sbX:'B5',sbY:'C5',nfY:'0',seri:[['C5',`B${h0+1}:B${h0+nY}`,`C${h0+1}:C${h0+nY}`,W4[0]]]});
  // k GEV momen hasil iterasi untuk seri ini; tabel hujan rencana diuji terhadap aplikasi
  set(wf,letak('GEVm_k'),H.gevK[n],{in:1,nf:'0.000000'});const tb=letak('Frek_tabel').match(/([A-Z]+)(\d+):([A-Z]+)(\d+)/),f0=+tb[2],fz=+tb[4];
  // teks di bawah tabel (judul grafik lembar asal) dikosongkan, lalu grafik seri ini dibuat
  wf.eachRow((r,z)=>{if(z>fz+2)r.eachCell((s,k)=>{if(k<18&&!s.formula)s.value=null})});
  H.app[n].forEach((a,m)=>H.T.forEach((T,i)=>{if(a[i]!=null)uji(KEL,`Hujan rencana ${n} hari, kolom ${m+1}, T = ${T}`,wf,col(4+m)+(f0+i),a[i])}));
  const sb='A'+(fz+3);set(wf,sb,`Hujan ${n} hari (mm)`,{mu:1});graf(wf,0,fz+5,640,340,`Kurva frekuensi hujan ${n} hari dan data teramati`,{jenis:'garis',log:1,minX:1,sbX:'A'+(f0-1),sbY:sb,nfY:'0',seri:[['P'+(f0-1),`A${f0}:A${fz}`,`P${f0}:P${fz}`,W4[0]],['S'+(f0-1),`T${f0}:T${f0+nY-1}`,`S${f0}:S${f0+nY-1}`,'14213D',{titik:1,besar:6}]]});
  RF[n]=z=>`INDEX(RT_terpilih${ak},MATCH(A${z},Frek_T${ak},0))`}

 // --- PMP 48 dan 72 jam: rumus sama dengan lembar PMP Hershfield, memakai hujan maksimum 2 dan 3 hari ---
 const adaPMP=H.pmp&&wb.definedNames.model.some(d=>d.name==='PMP_tetapan'),kP=n=>col(n-1),zPMP=24;
 if(H.pmp){const wp=wb.addWorksheet('PMP 48-72 jam',{views:[{state:'frozen',xSplit:1,ySplit:5}]});title(wp,'PMP Hershfield untuk hujan 48 dan 72 jam','PMP = faktor jam tetap × (Xn terkoreksi + Km × Sn terkoreksi), dari hujan maksimum tahunan 2 dan 3 hari berturut-turut.');lebar(wp,[[0,0,58],[1,2,16]]);head(wp,5,1,['Besaran','Hujan 2 hari','Hujan 3 hari'],24);
  for(const n of [2,3]){const k=kP(n),X='R_maks_'+n+'hari',z=i=>k+(6+i),P=H.pmp[n],jm=`SUMPRODUCT(--(${X}<${z(1)}))`,t=(i,j)=>`INDEX(PMP_tetapan,${z(8)},${i})*${z(j)}+INDEX(PMP_tetapan,${z(8)},${i+1})`;
   [['Jumlah data N',`=COUNT(${X})`,'0'],['Hujan terbesar (mm)',`=MAX(${X})`,'0.0'],['Rata-rata Xn (mm)',`=AVERAGE(${X})`,'0.0'],['Simpangan baku Sn (mm)',`=STDEV(${X})`,'0.0'],['Rata-rata tanpa data terbesar Xn−m (mm)',`=SUMPRODUCT((${X}<${z(1)})*${X})/${jm}`,'0.0'],['Simpangan baku tanpa data terbesar Sn−m (mm)',`=SQRT(SUMPRODUCT((${X}<${z(1)})*(${X}-${z(4)})^2)/(${jm}-1))`,'0.0'],['Xn−m / Xn',`=${z(4)}/${z(2)}`,'0.000'],['Sn−m / Sn',`=${z(5)}/${z(3)}`,'0.000'],
    ['Baris tetapan menurut N',`=MATCH(${z(0)},INDEX(PMP_tetapan,0,1),1)`,'0'],['Faktor pencilan Xn','='+t(2,6),'0.0000'],['Faktor pencilan Sn','='+t(4,7),'0.0000'],['Faktor panjang data Xn',`=10^(MAX(0,0.38887-0.00762*${z(0)})^(1/0.3))`,'0.0000'],['Faktor panjang data Sn',`=10^(MAX(0,0.454877-0.00886*${z(0)})^(1/0.4))`,'0.0000'],['Xn terkoreksi (mm)',`=${z(2)}*${z(9)}*${z(11)}`,'0.0'],['Sn terkoreksi (mm)',`=${z(3)}*${z(10)}*${z(12)}`,'0.0'],
    ['Km = 10^((−0,00038·Xn + 1,108443)^(1/0,4))',`=10^(MAX(0,1.108443-0.00038*${z(13)})^(1/0.4))`,'0.00'],['Xm = Xn + Km·Sn (mm)',`=${z(13)}+${z(15)}*${z(14)}`,'0.0'],['Faktor jam tetap (NOAA Atlas 14 Vol. 6)',P.jam,'0.00'],['PMP (mm)',`=${z(17)}*${z(16)}`,'0.0']]
    .forEach(([nm,fm,nf],i)=>{set(wp,'A'+(6+i),nm,{b:1,bold:i===18});const v=typeof fm==='string'&&!adaPMP?[13,14,15,18].includes(i)?{13:P.Xc,14:P.Sc,15:P.Km,18:P.hujan}[i]:'-':fm;set(wp,z(i),v,{[v===fm?(i===17?'in':i===18?'ok':'b'):'ap']:1,nf,bold:i===18})});
   if(adaPMP){uji(KEL,`Km hujan ${n} hari`,wp,z(15),P.Km);uji(KEL,`PMP ${n*24} jam`,wp,k+zPMP,P.hujan)}}
  set(wp,'A26','Taksiran: faktor Km dibuat untuk hujan 24 jam. Desain akhir memerlukan PMP resmi [data perlu dilengkapi].',{mu:1})}

 // --- lembar utama ---
 const ws=wb.addWorksheet('Skenario 24-72 jam',{views:[{state:'frozen',xSplit:1,ySplit:3}]});title(ws,'Skenario hujan 24, 48, dan 72 jam untuk semua kala ulang','Pembanding untuk DAS lebih dari 5000 ha. PMP 48 dan 72 jam adalah taksiran. Debit desain tetap dari lembar Banjir kala ulang (hujan 1 hari).');lebar(ws,[[0,0,34],[1,16,14]]);
 const hu=Math.max(0,KH.findIndex(x=>x[0]===H.k)),SK="'Skenario 24-72 jam'!";
 set(ws,'A4','HSS yang dipakai',{b:1});set(ws,'B4',KH[hu][1],{in:1});ws.getCell('B4').dataValidation={type:'list',allowBlank:false,formulae:['"SCS,Snyder,ITB,Nakayasu"']};set(ws,'C4','=MATCH(B4,{"SCS","Snyder","ITB","Nakayasu"},0)',{b:1,nf:'0'});NM(ws,'C4','Harian_HSS');set(ws,'D4','Tahun kejadian di bawah dipilih aplikasi untuk HSS '+KH[hu][1]+'.',{mu:1});
 set(ws,'A5','Laju resapan minimum (mm/jam)',{b:1});set(ws,'B5',H.fc,{in:1,nf:'0.00'});NM(ws,'B5','Harian_fc');set(ws,'D5',H.sumber+'. Rujukan: Musgrave (1955) dalam TR-55: A 7,6–11,4; B 3,8–7,6; C 1,3–3,8; D 0–1,3.',{mu:1});
 set(ws,'A6','Kala ulang untuk lembar Rincian (tahun)',{b:1});set(ws,'B6',H.Tk,{in:1,nf:'General'});ws.getCell('B6').dataValidation={type:'list',allowBlank:false,formulae:['Harian_T']};NM(ws,'B6','Harian_T_rinci');
 const Z=[9,9+nD+4,9+2*(nD+4)],zE=Z[2]+nD+4,gR=zE,PK=zE+52,pk0=PK+1,luas=`'Pe kala ulang'!$${ek(0)}$6:$${ek(nS-1)}$6`,Qn="'Q 24-72 jam'!",hd=n=>n>1||!H.tetap;
 // kolom lembar debit: [n hari][skenario] sebelum batas surut dan akhir; dua skenario tambahan = urutan hari
 const nK=n=>n>1?nD+2:nD,mulai={1:1,2:1+nD+1,3:1+nD+1+nD+3},akhirK=mulai[3]+nD+3,kA=(n,j)=>col(mulai[n]+j),kB=(n,j)=>col(akhirK+mulai[n]-mulai[2]+j),bebas=n=>n>1&&!H.mc,L0=10;
  [1,2,3].forEach((n,g)=>{const z0=Z[g],hdr=['Kala ulang (tahun)','Tahun kejadian','Hujan frekuensi (mm)','ARF dan faktor jam tetap','Hujan rencana (mm)','Bagian hari 1','Bagian hari 2','Bagian hari 3','Hujan efektif (mm)','Meresap (mm)','Debit puncak (m³/s)','Jam puncak','Volume banjir (juta m³)','Aplikasi (m³/s)','Beda'];sec(ws,z0-1,`Hujan ${n*24} jam (${n} hari)`,15);head(ws,z0,1,hdr,34);
  H.skn.forEach((s,j)=>{const z=z0+1+j,x=s.r[g],Qk=`${Qn}$${kA(n,j)}$${L0}:$${kA(n,j)}$${L0+NH-1}`,B=k=>`INDEX('Banjir kala ulang'!$${k}$6:$${k}$${5+BK.nT},MATCH(A${z},Banjir_T,0))`,nm=`${n*24} jam, ${nmT(s.T)}`,pm=s.T==='PMF';set(ws,'A'+z,s.T,{b:1,bold:1,nf:'General'});kiri(ws,'A'+z);
   if(n===1){set(ws,'B'+z,'-',{b:1});if(hd(1)){set(ws,'C'+z,'='+B('B'),{b:1,nf:'0.0'});set(ws,'D'+z,'='+B('C'),{b:1,nf:'0.000'});set(ws,'I'+z,'='+B('E'),{b:1,nf:'0.0'})}else{set(ws,'C'+z,'-',{b:1});set(ws,'D'+z,'-',{b:1});set(ws,'I'+z,x.Pe,{ap:1,nf:'0.0'})}set(ws,'E'+z,hd(1)?'='+B('D'):x.P,{[hd(1)?'b':'ap']:1,nf:'0.0'});set(ws,'F'+z,1,{b:1,nf:'0.000'})}
   else{set(ws,'B'+z,x.thn,{in:1,nf:'0'});set(ws,'C'+z,pm?`='PMP 48-72 jam'!${kP(n)}${zPMP}`:'='+RF[n](z),{b:1,nf:'0.0'});
    // ARR 2019 memakai durasi 1440·n menit; faktor jam tetap 1,05 dan 1,04 (NOAA Atlas 14 Vol. 6, tabel 4.5.1)
    const wa=wb.getWorksheet('ARF'),fa=letak('ARF_faktor');if(wa&&fa&&(!pm||letak('ARF_PMP'))){const za=+fa.match(/\d+/)[0]+(pm?H.T.length:H.T.indexOf(s.T)),ar=wa.getCell('G'+za).formula.replace(/1440/g,`${1440*n}`).replace(/10\^\(/g,`10^(${n}*`).replace(/(^|[^A-Z$'!0-9.])(\$?[A-Z]{1,2}\$?\d+)\b(?!\()/g,'$1ARF!$2');
     set(ws,'D'+z,pm?`=IF(ARF_untuk_PMP="Ya",IF(ARF_no=5,${ar},ARF!M${za}),1)`:`=IF(ARF_no=5,${ar},ARF!M${za})*IF(ARF_jam_tetap="Ya",${n===2?1.05:1.04},1)`,{b:1,nf:'0.000'})}else set(ws,'D'+z,x.arf,{ap:1,nf:'0.000'});
    set(ws,'E'+z,`=C${z}*D${z}`,{ok:1,nf:'0.0'});const pj=Array.from({length:n},(_,d)=>`INDEX(${EV[n].h(d)},MATCH(B${z},${EV[n].thn},0))`);pj.forEach((p,d)=>set(ws,'FGH'[d]+z,`=${p}/(${pj.join('+')})`,{b:1,nf:'0.000'}));
    uji(KEL,'Hujan rencana '+nm,ws,'E'+z,x.R);
    const pz=E1(n,j);set(ws,'I'+z,`=SUM('Pe ${n*24} jam'!$${ek(nS)}$${pz}:$${ek(nS)}$${pz+n*24-1})`,{b:1,nf:'0.0'})}
   if(hd(n))uji(KEL,'Hujan efektif '+nm,ws,'I'+z,x.Pe);set(ws,'J'+z,`=${n===1&&!hd(1)?'E'+z:pjm(n,j)}-I${z}`,{b:1,nf:'0.0'});set(ws,'K'+z,`=MAX(${Qk})`,{ok:1,bold:1,nf:'#,##0.0'});set(ws,'L'+z,`=MATCH(K${z},${Qk},0)-1`,{b:1,nf:'0'});set(ws,'M'+z,`=I${z}*SUM(${luas})/1000`,{b:1,nf:'0.00'});set(ws,'N'+z,x.qp,{ap:1,nf:'#,##0.0'});set(ws,'O'+z,`=IF(N${z}=0,0,K${z}/N${z}-1)`,{b:1,nf:'0.00%'});
   uji(KEL,'Debit puncak '+nm,ws,'K'+z,x.qp)})});
 NM(ws,`A${Z[0]+1}:A${Z[0]+nD}`,'Harian_T');
 // jumlah hujan sesudah pola jam (sama dengan hujan rencana, kecuali bila reduksi durasi WMO dipakai)
 function pjm(n,j){return n===1?`E${Z[0]+1+j}`:`'Pe ${n*24} jam'!$C$${E1(n,j)}`}
 function E1(n,j){return 8+j*(n*24+2)}

 // --- pola hujan kumulatif tiap jam (bagian dari hujan harian) ---
 set(ws,'A'+(PK-1),'Pola hujan kumulatif dalam satu hari (bagian dari hujan harian)',{bold:1});head(ws,PK,1,['Jam ke-',...H.skn.map(s=>lbT(s.T))]);const pola=!(H.tetap||BK.M.fr);
 for(let h=0;h<=24;h++){const z=pk0+h;set(ws,'A'+z,h,{b:1});kiri(ws,'A'+z);H.skn.forEach((s,j)=>set(ws,col(1+j)+z,!h?0:pola?`=INDEX(Kumulatif_jam,${h})/R24_mm`:+H.jam[j].slice(0,h).reduce((a,b)=>a+b,0).toPrecision(15),{[pola||!h?'b':'ap']:1,nf:'0.0000'}))}
 const Kp=(j,h)=>`${SK}$${col(1+j)}$${pk0+h}`,Kr=h=>`INDEX(${SK}$B$${pk0+h}:$${col(nD)}$${pk0+h},MATCH(Harian_T_rinci,Harian_T,0))`;

 // --- hujan efektif tiap jam, SCS-CN menerus; jam ditulis dari yang terakhir seperti lembar Pe kala ulang ---
 for(const n of [2,3]){const nh=n*24,we=wb.addWorksheet(`Pe ${nh} jam`,{views:[{state:'frozen',xSplit:3,ySplit:5}]}),g=n-1;title(we,`Hujan efektif tiap jam, hujan ${nh} jam (mm)`,'SCS-CN menerus sepanjang kejadian. Pada bagian yang tidak kedap air, air tetap meresap paling sedikit sebesar laju resapan minimum: Pe = maks(0, min(ΔPe, P − min(P, fc))).');
  lebar(we,[[0,0,16],[1,1,9],[2,2,14],[3,3+nS,11]]);head(we,5,1,['Kala ulang (tahun)','Jam ke-','Hujan kumulatif (mm)',...BK.M.rows.map(r=>r.nm),'Rata-rata DAS'],32);set(we,'A6','Luas (km²)',{b:1});for(let i=0;i<nS;i++)set(we,ek(i)+'6','='+q('B',i),{b:1,nf:'0.00'});
  const blok=[...H.skn.map((s,j)=>({t:s.T,pm:s.T==='PMF',R:`${SK}$E$${Z[g]+1+j}`,f:d=>`${SK}$${'FGH'[d]}$${Z[g]+1+j}`,K:h=>Kp(j,h)}))],Rr=`INDEX(${SK}$E$${Z[g]+1}:$E$${Z[g]+nD},MATCH(Harian_T_rinci,Harian_T,0))`,bg=d=>`INDEX(${SK}$${'FGH'[d]}$${Z[g]+1}:$${'FGH'[d]}$${Z[g]+nD},MATCH(Harian_T_rinci,Harian_T,0))`,sm=(fn,d)=>n===2?(fn==='SMALL'?(d?'MAX':'MIN'):(d?'MIN':'MAX'))+`(${bg(0)},${bg(1)})`:d===0?`${fn==='SMALL'?'MIN':'MAX'}(${bg(0)},${bg(1)},${bg(2)})`:d===2?`${fn==='SMALL'?'MAX':'MIN'}(${bg(0)},${bg(1)},${bg(2)})`:`(1-MIN(${bg(0)},${bg(1)},${bg(2)})-MAX(${bg(0)},${bg(1)},${bg(2)}))`;
  blok.push({t:'Kecil dulu',pilih:iP>=0,R:Rr,f:d=>sm('SMALL',d),K:Kr},{t:'Besar dulu',pilih:iP>=0,R:Rr,f:d=>sm('LARGE',d),K:Kr});if(n===2)blok.push({t:'Hari 2, tanah kering',pilih:iP>=0,R:Rr,f:d=>d?bg(1):'0',K:Kr});
  blok.forEach((b,j)=>{const z0=E1(n,j),fz=z0+nh;// baris bantu di bawah blok: hujan rencana dan bagian tiap hari
   set(we,'A'+fz,b.t,{b:1,bold:1});kiri(we,'A'+fz);set(we,'B'+fz,'Hujan, bagian hari',{mu:1});set(we,'C'+fz,'='+b.R,{b:1,nf:'0.00'});for(let d=0;d<n;d++)set(we,ek(d)+fz,'='+b.f(d),{b:1,nf:'0.000'});
   for(let i=0;i<nh;i++){const z=z0+i,jam=nh-i,d=Math.floor((jam-1)/24),h=jam-24*d,lalu=Array.from({length:d},(_,e)=>`$${ek(e)}$${fz}`).join('+');set(we,'A'+z,b.t,{b:1,nf:'General'});kiri(we,'A'+z);set(we,'B'+z,jam,{b:1,ctr:1});
    set(we,'C'+z,`=$C$${fz}*(${d?`(${lalu})*${b.K(24)}+`:''}$${ek(d)}$${fz}*${b.K(h)})`,{b:1,nf:'0.000'});
    const a='$C'+z,e=i<nh-1?'$C'+(z+1):'0';for(let s=0;s<nS;s++){const nl=(k,m)=>b.pm?q(m,s):b.pilih?`IF(Harian_T_rinci="PMF",${q(m,s)},${q(k,s)})`:q(k,s),S=nl('J','L'),Ia=nl('K','M'),pe=x=>`IF(${x}>${Ia},(${x}-${Ia})^2/(${x}-${Ia}+${S}),0)`,dP=`(${a}-${e})`;set(we,ek(s)+z,`=Kedap_pct/100*${dP}+(1-Kedap_pct/100)*MAX(0,MIN(${pe(a)}-${e==='0'?'0':pe(e)},${dP}-MIN(${dP},Harian_fc)))`,{nf:'0.000'})}
    set(we,ek(nS)+z,`=SUMPRODUCT(${ek(0)}${z}:${ek(nS-1)}${z},$${ek(0)}$6:$${ek(nS-1)}$6)/SUM($${ek(0)}$6:$${ek(nS-1)}$6)`,{b:1,nf:'0.000'})}})}

 // --- debit tiap jam ---
 const wq=wb.addWorksheet('Q 24-72 jam',{views:[{state:'frozen',xSplit:1,ySplit:9}]});title(wq,'Debit tiap jam untuk hujan 24, 48, dan 72 jam (m³/s)','Kiri: debit akhir. Kanan: debit sebelum batas surut aliran dasar. Debit = aliran dasar + jumlah hujan efektif × HSS sub-DAS di titik tinjau.');
 lebar(wq,[[0,0,24],[1,akhirK+mulai[3]-mulai[2]+nD+2,11]]);head(wq,9,1,['t (jam)'],32);['Debit puncak (m³/s)','Jam puncak','Ambang (m³/s)','Jam mulai surut'].forEach((t,i)=>set(wq,'A'+(5+i),t,{b:1}));for(let t=0;t<NH;t++)set(wq,'A'+(L0+t),t,{b:1,ctr:1});
 const jd=(n,j)=>n*24+' jam '+(j<nD?lbT(H.skn[j].T):j===nD?'kecil dulu':'besar dulu');
 for(const n of [1,2,3])for(let j=0;j<nK(n);j++){const a=kA(n,j),x=j<nD?H.skn[j].r[n-1]:null,seri=x?x.q:H.urut[n-2]&&H.urut[n-2][j-nD].q;head(wq,9,mulai[n]+j+1,[j<nD?lbT(H.skn[j].T):jd(n,j)]);set(wq,a+'4',jd(n,j),{mu:1});
  if(n===1&&hd(1)&&!H.mc){for(let t=0;t<NH;t++)set(wq,a+(L0+t),t<NT?`=CHOOSE(Harian_HSS,${KH.map((_,h)=>`'Banjir kala ulang'!${BK.kq(h,BK.M.T.findIndex(y=>y.T===H.skn[j].T))}${b0+t}`).join(',')})`:`=IF(Qb_metode="Recession",${a}${L0+t-1}*Qb_k^(1/24),Qb_dasar)`,{nf:'0.00'});continue}
  if(!bebas(n)){for(let t=0;t<NH;t++)set(wq,a+(L0+t),t<seri.length?seri[t]:seri[seri.length-1]*H.susut**(t-seri.length+1),{ap:1,nf:'0.00'});continue}
  const b=kB(n,j),lq=`${b}$${L0}:${b}$${L0+NH-1}`,nh=n*24,pz=E1(n,j)+nh-1,we=`'Pe ${nh} jam'!`;head(wq,9,akhirK+mulai[n]-mulai[2]+j+1,[jd(n,j)]);
  set(wq,b+'5',`=MAX(${lq})`,{b:1,nf:'0.00'});set(wq,b+'6',`=MATCH(${b}5,${lq},0)-1`,{b:1,nf:'0'});set(wq,b+'7',`=Qb_rasio*${b}5`,{b:1,nf:'0.00'});set(wq,b+'8',`=IF(Qb_metode="Recession",IFERROR(MATCH(1,INDEX(($A$${L0}:$A$${L0+NH-1}>${b}6)*(${lq}<=${b}7),0),0)-1,1E+9),1E+9)`,{b:1,nf:'0'});
  for(let t=0;t<NH;t++){const z=L0+t,lo=Math.max(0,t-nh+1),hi=Math.min(t,NT-1);
   set(wq,b+z,`=${lo<=hi?`SUMPRODUCT(CHOOSE(Harian_HSS,${KH.map(([k])=>`'${W[k].nm}'!$${col(W[k].g4)}$${t0+lo}:$${col(W[k].g4+nS-1)}$${t0+hi}`).join(',')}),${we}$${ek(0)}$${pz-(t-lo)}:$${ek(nS-1)}$${pz-(t-hi)})+`:''}IF(Qb_metode="Recession",Qb_dasar*Qb_k^($A${z}/24),Qb_dasar)`,{nf:'0.00'});
   set(wq,a+z,`=IF($A${z}<${b}$8,${b}${z},MAX(${b}${z},${b}$7*Qb_k^(($A${z}-${b}$8)/24)))`,{nf:'0.00'})}}
 // grafik semua kala ulang di lembar utama
 set(ws,'A7','Debit (m³/s)',{mu:1});const wqA=(n,j)=>`${kA(n,j)}${L0}:${kA(n,j)}${L0+NH-1}`,mx=n=>Math.min(NH-1,n*24+36),LQ="'Q 24-72 jam'!";
 [1,2,3].forEach((n,g)=>graf(ws,g%2?7:0,gR+(g>>1)*24,760,430,`Hidrograf hujan ${n*24} jam, semua kala ulang`,{jenis:'garis',minX:0,maxX:mx(n),sbX:LQ+'A9',sbY:'A7',nfY:'#,##0',seri:H.skn.slice(0,nU).map((s,j)=>[`${LQ}${kA(n,j)}9`,`${LQ}A${L0}:A${L0+NH-1}`,LQ+wqA(n,j),wt(j)])}));
 graf(ws,7,gR+24,760,430,'Debit puncak hujan 24, 48, dan 72 jam',{jenis:'batang',sbX:'A9',sbY:'A7',nfY:'#,##0',seri:[1,2,3].map((n,g)=>[`A${Z[g]-1}`,`A${Z[g]+1}:A${Z[g]+nU}`,`K${Z[g]+1}:K${Z[g]+nU}`,W4[g]])});
 if(iP>=0)graf(ws,15,gR,760,430,'Hidrograf PMF hujan 24, 48, dan 72 jam',{jenis:'garis',minX:0,maxX:mx(3),sbX:LQ+'A9',sbY:'A7',nfY:'#,##0',seri:[1,2,3].map((n,g)=>[`${LQ}${kA(n,iP)}4`,`${LQ}A${L0}:A${L0+NH-1}`,LQ+wqA(n,iP),W4[g]])});

 // --- rincian untuk satu kala ulang ---
 const wr=wb.addWorksheet('Rincian 24-72 jam',{views:[{state:'frozen',xSplit:1,ySplit:3}]});title(wr,'Rincian satu kala ulang: hujan, resapan, hidrograf, urutan hari, dan kepekaan','Kala ulang dipilih di lembar Skenario 24-72 jam, sel B6.');lebar(wr,[[0,0,30],[1,20,14],[21,90,11]]);
 set(wr,'A4','Kala ulang (tahun)',{b:1});set(wr,'B4','=Harian_T_rinci',{ok:1,nf:'General'});set(wr,'C4',`Angka abu-abu dihitung aplikasi untuk ${nmT(H.Tk)} dan HSS ${KH[hu][1]}.`,{mu:1});set(wr,'D5','Hujan (mm)',{mu:1});set(wr,'E5','Debit (m³/s)',{mu:1});const jT='MATCH(Harian_T_rinci,Harian_T,0)';
 sec(wr,6,'Hujan dan resapan tiap hari',7);head(wr,7,1,['Skenario dan hari','Hujan (mm)','Meresap (mm)','Menjadi aliran (mm)','Meresap (%)','Aplikasi: menjadi aliran (mm)'],32);
 const JP=(n,d,k,lb)=>`SUMIFS('Pe ${n*24} jam'!$${k}$8:$${k}$${E1(n,nD+(n===2?3:2))-1},'Pe ${n*24} jam'!$A$8:$A$${E1(n,nD+(n===2?3:2))-1},${lb},'Pe ${n*24} jam'!$B$8:$B$${E1(n,nD+(n===2?3:2))-1},">${d*24}",'Pe ${n*24} jam'!$B$8:$B$${E1(n,nD+(n===2?3:2))-1},"<=${d*24+24}")`;
 const cum=(n,jam,lb)=>jam?`SUMIFS('Pe ${n*24} jam'!$C$8:$C$${E1(n,nD+(n===2?3:2))-1},'Pe ${n*24} jam'!$A$8:$A$${E1(n,nD+(n===2?3:2))-1},${lb},'Pe ${n*24} jam'!$B$8:$B$${E1(n,nD+(n===2?3:2))-1},${jam})`:'0',sat=k=>`INDEX(${SK}$${k}$${Z[0]+1}:$${k}$${Z[0]+nD},${jT})`,rT='Harian_T_rinci';
 const HR=[['1 hari, hari 1','='+sat('I')+'+'+sat('J'),'='+sat('I'),H.hari[0][0]],...[2,3].flatMap(n=>H.hari[n-1].map((h,d)=>[`${n} hari, hari ${d+1}`,`=${cum(n,d*24+24,rT)}-${cum(n,d*24,rT)}`,'='+JP(n,d,ek(nS),rT),h])),['2 hari, tanah kering lagi, hari 1',`=${cum(2,24,rT)}`,'='+JP(2,0,ek(nS),rT),H.kering[0]],['2 hari, tanah kering lagi, hari 2',`=${cum(2,48,rT)}-${cum(2,24,rT)}`,'='+JP(2,1,ek(nS),'"Hari 2, tanah kering"'),H.kering[1]]];
 HR.forEach((x,i)=>{const z=8+i;set(wr,'A'+z,x[0],{b:1});set(wr,'B'+z,x[1],{b:1,nf:'0.0'});set(wr,'D'+z,x[2],{ok:1,nf:'0.0'});set(wr,'C'+z,`=B${z}-D${z}`,{ok:1,nf:'0.0'});set(wr,'E'+z,`=IF(B${z}>0,C${z}/B${z},0)`,{b:1,nf:'0%'});set(wr,'F'+z,x[3].Pe,{ap:1,nf:'0.0'});uji(KEL,'Hujan efektif '+x[0],wr,'D'+z,x[3].Pe)});
 const u0=19;sec(wr,u0,'Pengaruh urutan hari terhadap debit puncak',7);head(wr,u0+1,1,['Skenario','Kecil dulu (m³/s)','Besar dulu (m³/s)','Dipakai (m³/s)','Aplikasi: kecil dulu','Aplikasi: besar dulu'],32);
 [2,3].forEach((n,i)=>{const z=u0+2+i;set(wr,'A'+z,n+' hari',{b:1});[0,1].forEach(e=>{const a='BC'[e]+z;set(wr,a,`=MAX(${Qn}${wqA(n,nD+e)})`,{ok:1,nf:'#,##0.0'});set(wr,'EF'[e]+z,H.urut[i][e].qp,{ap:1,nf:'#,##0.0'});uji(KEL,`Urutan hari ${n} hari ${e?'besar':'kecil'} dulu`,wr,a,H.urut[i][e].qp)});set(wr,'D'+z,`=INDEX(${SK}$K$${Z[n-1]+1}:$K$${Z[n-1]+nD},${jT})`,{b:1,nf:'#,##0.0'})});
 const p0=25;sec(wr,p0,'Parameter yang memengaruhi debit puncak hujan 2 hari (dari aplikasi)',7);head(wr,p0+1,1,['Parameter','Nilai pertama','Debit puncak (m³/s)','Selisih nilai pertama','Nilai kedua','Debit puncak (m³/s)','Selisih nilai kedua'],32);H.peka.baris.forEach((b,i)=>{const z=p0+2+i;set(wr,'A'+z,b.nm,{b:1});set(wr,'B'+z,b.a,{b:1});set(wr,'C'+z,b.qa,{ap:1,nf:'#,##0.0'});set(wr,'D'+z,`=C${z}/$C$${p0+2+H.peka.baris.length}-1`,{b:1,nf:'0.0%'});set(wr,'E'+z,b.b,{b:1});set(wr,'F'+z,b.qb,{ap:1,nf:'#,##0.0'});set(wr,'G'+z,`=F${z}/$C$${p0+2+H.peka.baris.length}-1`,{b:1,nf:'0.0%'})});
 const pz=p0+2+H.peka.baris.length;set(wr,'A'+pz,'Tanpa perubahan',{b:1,bold:1});set(wr,'C'+pz,H.peka.dasar,{ap:1,bold:1,nf:'#,##0.0'});
 // tabel jam-jaman di bawah grafik
 const gr=pz+3,j0=gr+102,jr=j0+1,kj=Math.max(...H.kejadian.flatMap(k=>k.d.map(d=>d.q.length)));sec(wr,j0-2,'Hujan dan debit tiap jam',10);
 head(wr,j0,1,['t (jam)','Meresap 1 hari (mm)','Menjadi aliran 1 hari (mm)','Meresap 2 hari (mm)','Menjadi aliran 2 hari (mm)','Meresap 3 hari (mm)','Menjadi aliran 3 hari (mm)','Debit 1 hari (m³/s)','Debit 2 hari (m³/s)','Debit 3 hari (m³/s)','2 hari, kecil dulu','2 hari, besar dulu','3 hari, kecil dulu','3 hari, besar dulu'],46);
 const PA="'Pe kala ulang'!",eA=BK.E0(0),eB=BK.E0(BK.nT)-1,pe1=h=>`SUMPRODUCT((${PA}$A$${eA}:$A$${eB}=Harian_T_rinci)*(${PA}$B$${eA}:$B$${eB}=${h})*${PA}$${ek(0)}$${eA}:$${ek(nS-1)}$${eB}*${luas})/SUM(${luas})`;
 for(let t=0;t<NH;t++){const z=jr+t,h=t+1;set(wr,'A'+z,t,{b:1,ctr:1});
  [1,2,3].forEach((n,g)=>{const e=col(2+2*g),m=col(1+2*g);if(h<=n*24){const e1=n===1?(hd(1)?'='+pe1(h):null):'='+JP(n,0,ek(nS),rT).replace(/">0"/,`">${h-1}"`).replace(/"<=24"/,`"<=${h}"`),p=n===1?`${sat('E')}*(${Kr(h)}-${Kr(h-1)})`:`(${cum(n,h,rT)}-${cum(n,h-1,rT)})`;if(e1){set(wr,e+z,e1,{nf:'0.00'});set(wr,m+z,`=${p}-${e}${z}`,{nf:'0.00'})}else{set(wr,e+z,H.jam1.Pe[t]||0,{ap:1,nf:'0.00'});set(wr,m+z,(H.jam1.P[t]||0)-(H.jam1.Pe[t]||0),{ap:1,nf:'0.00'})}}
   set(wr,col(7+g)+z,`=INDEX(${Qn}$${kA(n,0)}${L0+t}:$${kA(n,nD-1)}${L0+t},${jT})`,{nf:'0.00'})});
  [2,3].forEach((n,i)=>[0,1].forEach(e=>set(wr,col(10+2*i+e)+z,`=${Qn}${kA(n,nD+e)}${L0+t}`,{nf:'0.00'})))}
 const X=`A${jr}:A${jr+NH-1}`,Y=k=>`${k}${jr}:${k}${jr+NH-1}`,sbA={sbX:'A'+j0,nfY:'#,##0'};
 graf(wr,0,gr,700,360,'Hidrograf hujan 1, 2, dan 3 hari',Object.assign({jenis:'garis',minX:0,maxX:mx(3),sbY:'E5',seri:[0,2,1].map(g=>[col(7+g)+j0,X,Y(col(7+g)),W4[g],{putus:g===1}])},sbA));
 graf(wr,6,gr,700,360,'Hujan yang meresap dan menjadi aliran tiap hari',{jenis:'batang',tumpuk:1,sbX:'A7',sbY:'D5',nfY:'0',seri:[['C7','A8:A15','C8:C15',W4[2]],['D7','A8:A15','D8:D15',W4[0]]]});
 [1,2,3].forEach((n,g)=>graf(wr,g%2?6:0,gr+20+(g>>1)*20,700,360,`Hujan tiap jam, ${n} hari`,{jenis:'batang',tumpuk:1,lewat:n>1?12:6,sbX:'A'+j0,sbY:'D5',nfY:'0',seri:[[col(1+2*g)+j0,`A${jr}:A${jr+n*24-1}`,`${col(1+2*g)}${jr}:${col(1+2*g)}${jr+n*24-1}`,W4[2]],[col(2+2*g)+j0,`A${jr}:A${jr+n*24-1}`,`${col(2+2*g)}${jr}:${col(2+2*g)}${jr+n*24-1}`,W4[0]]]}));
 [2,3].forEach((n,i)=>graf(wr,i?0:6,gr+(i?60:40),700,360,`Pengaruh urutan hari, hujan ${n} hari`,Object.assign({jenis:'garis',minX:0,maxX:mx(n),sbY:'E5',seri:[[col(10+2*i)+j0,X,Y(col(10+2*i)),W4[1]],[col(11+2*i)+j0,X,Y(col(11+2*i)),W4[0],{putus:1}]]},sbA)));
 // tiap kejadian tercatat (hasil aplikasi)
 const ck={0:15,1:15+H.kejadian[0].d.length+1};set(wr,col(15)+(j0-1),`Hidrograf tiap kejadian tercatat untuk ${nmT(H.Tk)}, dari aplikasi (m³/s)`,{mu:1});
 H.kejadian.forEach((K,i)=>{head(wr,j0,ck[i]+1,K.d.map(d=>`${i+2} hari, ${d.thn}`),46);K.d.forEach((d,m)=>{for(let t=0;t<kj;t++)set(wr,col(ck[i]+m)+(jr+t),d.q[t]==null?0:+d.q[t].toFixed(2),{ap:1,nf:'0.0'})});
  const s=(d,m,w,l)=>[col(ck[i]+m)+j0,`A${jr}:A${jr+kj-1}`,`${col(ck[i]+m)}${jr}:${col(ck[i]+m)}${jr+kj-1}`,w,l],p=K.d.findIndex(d=>d.thn===K.pakai);
  graf(wr,i?0:6,gr+(i?80:60),700,360,`Hidrograf ${K.d.length} kejadian tercatat, hujan ${i+2} hari (berwarna: tahun ${K.pakai}, dipakai)`,Object.assign({jenis:'garis',tanpaLegenda:1,minX:0,maxX:mx(i+2),sbY:'E5',seri:[...K.d.map((d,m)=>s(d,m,'B8C1CE',{tipis:1})),s(null,p,W4[1+i])]},sbA))});
 graf(wr,6,gr+80,700,360,'Selisih debit puncak hujan 2 hari bila satu parameter diubah',{jenis:'batang',sbX:'A'+(p0+1),nfY:'0%',seri:[['D'+(p0+1),`A${p0+2}:A${pz-1}`,`D${p0+2}:D${pz-1}`,W4[0]],['G'+(p0+1),`A${p0+2}:A${pz-1}`,`G${p0+2}:G${pz-1}`,W4[1]]]});
}
const api={data,isi,KEL};root.HidroExcelHarian=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
