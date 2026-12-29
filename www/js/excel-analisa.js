// ===== Ekspor "Excel analisa": buku kerja dengan rumus hidup (bukan nilai mati) =====
// Rantai: hujan maks tahunan -> analisa frekuensi -> hujan jam-jaman -> hujan efektif SCS-CN
//         -> HSS SCS / Snyder / ITB / Nakayasu -> konvolusi -> hidrograf banjir.
// Dipakai di browser (window.HidroExcel) dan di Node untuk uji (module.exports).
(function(root){'use strict';
const SD=root.HidroExcelSubdas||(typeof require==='function'?require('./excel-subdas.js'):null);// lembar banjir semua kala ulang
const HJ=root.HidroExcelHujan||(typeof require==='function'?require('./excel-hujan.js'):null);// lembar PMP, ARF, IDF, Rasional, bobot hujan wilayah, homogenitas
const BJ=root.HidroExcelBanjir||(typeof require==='function'?require('./excel-banjir.js'):null);// lembar Gama I, GIUH, Creager, kehilangan hujan, pasangan metode
const BW=root.HidroExcelWaduk||(typeof require==='function'?require('./excel-waduk.js'):null);// lembar waduk, banjir desain, kalibrasi
const HB=root.HidroExcelHarian||(typeof require==='function'?require('./excel-harian.js'):null);// lembar skenario hujan 24, 48, 72 jam
const VB=root.HidroExcelVB||(typeof require==='function'?require('./excel-vb.js'):null);// lembar Kode VB
const MET=[['gumbel','Gumbel'],['gumbelS','Gumbel SNI (Yn, Sn)'],['logn','Log Normal'],['lp3','Log Pearson III'],['gev','GEV (momen)'],['gevL','GEV (L-momen)'],['gevK','GEV kappa (momen)'],['gevKL','GEV kappa (L-momen)'],['p3','Pearson III'],['ln3','Log Normal 3 parameter']];
const POLA=[['td','Mononobe + ABM (durasi Td)'],['m24','Mononobe kurva 24 jam + ABM'],['tani','Tanimoto (8 jam)'],['scs2','SCS Tipe II (24 jam)'],['unif','Seragam'],['emp','Empiris / pola lain (dari aplikasi)']];
const TCL=[['kir','Kirpich'],['bw','Bransby-Williams'],['nrcs','NRCS lag'],['man','Isi manual'],['kerby','Kerby–Kirpich'],['vel','NRCS kecepatan']];
const SCTH=[[0,0],[.1,.03],[.2,.1],[.3,.19],[.4,.31],[.5,.47],[.6,.66],[.7,.82],[.8,.93],[.9,.99],[1,1],[1.1,.99],[1.2,.93],[1.3,.86],[1.4,.78],[1.5,.68],[1.6,.56],[1.7,.46],[1.8,.39],[1.9,.33],[2,.28],[2.2,.207],[2.4,.147],[2.6,.107],[2.8,.077],[3,.055],[3.2,.04],[3.4,.029],[3.6,.021],[3.8,.015],[4,.011],[4.5,.005],[5,0]];
const SCT=[[0,0],[.1,.015],[.2,.075],[.3,.16],[.4,.28],[.5,.43],[.6,.6],[.7,.77],[.8,.89],[.9,.97],[1,1],[1.1,.98],[1.2,.92],[1.3,.84],[1.4,.75],[1.5,.66],[1.6,.56],[1.8,.42],[2,.32],[2.2,.24],[2.4,.18],[2.6,.13],[2.8,.098],[3,.075],[3.5,.036],[4,.018],[4.5,.009],[5,.004]];
const TANI=[26,24,17,13,7,5.5,4,3.5],SCS2=[0,.011,.022,.034,.048,.063,.080,.098,.120,.147,.181,.235,.663,.772,.820,.854,.880,.902,.921,.937,.952,.965,.977,.989,1];

// ---------- kumpulkan data dari aplikasi (browser) ----------
function data(){/* global R,LAST,KAP,HM,gevMaxP,arfK,tpPat,pq,$ */
 if(typeof R==='undefined'||!R||!R.am||!LAST)throw new Error('Hasil hidrograf belum ada. Lengkapi langkah 1–5 dulu.');
 const v=id=>{const e=document.getElementById(id);return e?e.value:''},n=id=>+v(id),iT=v('iT'),isPMF=iT==='pmf',m=HM.mean(R.am),s=HM.sd(R.am),g=HM.skew(R.am);
 let gk=NaN;try{gk=gevMaxP(m,s,g).k}catch(_){}
 const pj=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();
 const app={};MET.forEach(([k])=>{app[k]=R.T.map((_,i)=>{try{return pq(k,i)}catch(_){return NaN}})});
 const hy0=v('iHy'),Td0=Math.max(1,Math.min(24,Math.round(n('iTd')))),ZA=(/^psa/.test(hy0)||(typeof rdOn==='function'&&rdOn()&&Td0<24&&RDHY.test(hy0)))&&LAST&&LAST.ord&&LAST.P24>0?LAST.ord.map(p=>p/LAST.P24):null,hy=ZA?'emp':['td','m24','tani','scs2','unif','emp'].includes(hy0)?hy0:'emp',Td=ZA?ZA.length:['scs1','scs1a','scs3'].includes(hy0)?24:Td0,emp=ZA||(hy==='emp'?tpPat(hy0,Td).f:null);
 return{nama:pj&&pj.name?pj.name:(window.T?window.T('DAS Way Apu (contoh)'):'DAS Way Apu (contoh)'),sumber:R.src||'',years:R.years.slice(),am:R.am.slice(),T:R.T.slice(),KAP,gevK:gk,
  met:v('iM'),Tidx:isPMF?-1:+iT,isPMF,arf:arfK(isPMF?1:0,isPMF?undefined:R.T[+iT]),P24:LAST.P24,AMC:isPMF&&v('iPa')!=='2'?'III':'II',
  A:n('iA'),L:n('iL'),S:n('iS'),Lc:n('iLc'),CN:n('iCN'),LK:typeof lossK==='function'?lossK():{lam:.2,imp:0,awc:Infinity},Ct:n('iCt'),tpN:v('iTpN')==='tc'?'tc':'ct',Cp:n('iCp'),N:n('iN')||0.3,F:n('iF')||1,X:n('iX')||2.5,Td,Qb:Math.max(0,n('iQb')||0),QB:typeof qbPar==='function'?qbPar():{m:'k',k:0.5,r:0.1},
  hy,emp,zaNm:ZA?(/^psa/.test(hy0)?((tpPat(hy0,Td0)||{}).nm||'PSA-007'):'dengan reduksi durasi WMO'):'',shS:(document.getElementById('iSH')||{}).checked?'hms':v('iSS'),shN:(document.getElementById('iNH')||{}).checked?'hms':v('iSN'),clk:(()=>{try{const c=snyHms(n('iA'),LAST.tp,n('iCp'));return{Tc:c.Tc,R:c.R,n:c.n,ok:c.ok}}catch(_){return null}})(),tcm:v('iTc')||'kir',TQ:typeof tcPar==='function'?tcPar():null,tcman:n('iTcm')||0,TcY:n('iTcY')||0,
  itV:v('iIv')||'1',iCt:n('iIct')||1,iCp:n('iIcp')||1,iA:n('iIa')||(v('iIv')==='2'?2.5:1.5),iB:n('iIb')||1,kA:n('iKa')||2,ktr:n('iKtr')||1,
  app,L_:LAST,sd:SD?SD.data(LAST):null,hj:HJ?HJ.data(LAST):null,bj:BJ?BJ.data(LAST):null,bw:BW?BW.data(LAST):null,hb:HB?HB.data(LAST,MET):null,pj:root.HidroExcelRumus?root.HidroExcelRumus.daftar():[],hssUtama:window.HidroHss?HidroHss.utama():'S',versi:(window.HIDRO_VERSI||''),
  harian:(()=>{try{const G=getA(),[y0,y1]=YR,t=[],v=[],k=[];[...G.keys()].sort((x,y)=>x-y).forEach(d=>{const y=new Date(d).getUTCFullYear();if(y<y0||y>y1)return;t.push(d);v.push(G.get(d));k.push(okCF()?coefAt(d):1)});return{t,v,k}}catch(_){return null}})(),
  bias:(()=>{try{if(!CF||CF.err)return{cara:1};const sel=GSALL.filter(s=>!BC.off[s.name]),p=pairs(sel);const cara=!okCF()?1:BC.meth=='bin'&&CF.bins?4:BC.meth=='qm'&&CF.qm?5:monthlyOn()?3:2;
   return{cara,meth:BC.meth,glob:CF.glob,month:CF.month,bins:CF.bins?{edges:CF.bins.edges.slice(),ks:CF.bins.ks.slice()}:null,p:{t:p.t,o:p.o,g:p.g},sel:sel.map(x=>x.name)}}catch(_){return null}})(),
  da:(()=>{try{if(daKurang().length)return null;const M=daMock(),N=typeof daNreca==='function'?daNreca():[],MQ=DA.mod==='nreca'?N:M,ET=daET(),byM=DAM.map((_,mo)=>MQ.filter(r=>r.mo===mo).map(r=>r.Q));
   return{et:DA.et,T:DA.T.slice(),RH:DA.RH.slice(),u:DA.u.slice(),nN:DA.nN.slice(),dT:DA.dT.slice(),ETm:DA.ETm.slice(),lat:daLat(),z:daZ(),m:DA.m,i:DA.i,SMC:DA.SMC,k:DA.k,V0:DA.V0,PF:DA.PF,q:DA.q,
    mod:DA.mod||'mock',W0:DA.W0,G0:DA.G0,psub:DA.psub,gwf:DA.gwf,kc:DA.kc,rows:M.map((r,i)=>({y:r.y,mo:r.mo,Q:r.Q,P:r.P,n:r.n,Qn:N[i]?N[i].Q:null})),ET:ET.map(e=>e.et),Qd:byM.map(a=>daPct(a,DA.q/100)),Q90:byM.map(a=>daPct(a,0.9))}}catch(_){return null}})(),
  cek:(()=>{const o={},strip=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent.replace(/\s+/g,' ').trim()};
   try{const g=typeof GEN!=='undefined'?GEN:null;if(g&&!g.err&&g.key===genKey()&&g.rows)o.gen={uk:GENUK.map(u=>({k:u[0],t:u[1],arah:u[2],d:u[3]})),rows:g.rows.map(c=>({nm:c.nm,v:GENUK.map(u=>c[u[0]]),sc:c.sc})),best:g.none?'Tanpa koreksi':g.best.nm}}catch(_){}
   try{const U=window.HidroHW&&HidroHW.siap?HidroHW.siap():null,NM=U&&HidroHW.NM;if(U)o.hw={A:U.A.map(r=>({nm:NM[r.m],ref:r.m==='grid',mu:r.mu,r100:r.r100,bm:r.bm,br:r.br,rmse:r.rmse})),B:U.B.map(r=>({nm:NM[r.m],rmse:r.rmse,kge:r.kge,bam:r.bam,sc:r.sc})),pilih:NM[U.pilih],gridOk:U.gridOk,covMin:U.covMin,dipakai:NM[PG.method]||PG.method,bobot:!!AW}}catch(_){}
   try{const d=v('iM');if(typeof ciBoot==='function'&&R.am.length>=8){const S=ciBoot(d),a=(1-CI.lv/100)/2;o.ci={lv:CI.lv,dist:(typeof ML!=='undefined'&&ML[d])||d,T:R.T.slice(),est:R.T.map((_,i)=>{try{return pq(d,i)}catch(_){return NaN}}),lo:S.map(x=>ciPct(x,a)),hi:S.map(x=>ciPct(x,1-a)),B:CI.B}}}catch(_){}
   try{const U=window.HidroSL&&HidroSL.siap?HidroSL.siap():null;if(U&&!U.err){const j=U.T.indexOf(100)>=0?U.T.indexOf(100):U.T.length-1,K={gum:['xi','a'],gev:['xi','a','k'],p3:['mu','s','g'],lp3:['mu','s','g'],ln:['mu','s'],ln3:['c','mu','s']};
    o.sl={x:R.am.slice().sort((a,b)=>a-b),T:U.T[j],B:HidroSL.SLB,MC:HidroSL.MCN,rows:U.rows.map(r=>({d:r.d,e:r.e,nm:HidroSL.DN[r.d]+' ('+HidroSL.EN[r.e]+')',pil:U.per[r.d]===r,why:r.why,P:r.P&&isFinite(r.A2)?K[r.d].map(q=>r.P[q]):null,A2:r.A2,r:r.r,pA:r.pA,pR:r.pR,q:r.q?r.q[j]:null,ok:r.ok})),
     best:U.best?HidroSL.DN[U.best.d]+' ('+HidroSL.EN[U.best.e]+')':null,dipakai:(typeof ML!=='undefined'&&ML[v('iM')])||v('iM'),mg:U.mg?{yr:U.mg.rows.map(q=>q.yr),p:U.mg.rows.map(q=>q.p),m:U.mg.m,kout:U.mg.kout,kin:U.mg.kin}:null}}}catch(_){}
   try{if(window.HidroDaftarCek)o.dc=HidroDaftarCek.butir().map(b=>({s:b.s,t:b.t,v:strip(b.v)}))}catch(_){}
   try{const DR=window.HidroDelin&&HidroDelin.res;if(DR)o.del={A:DR.A,L:DR.L,zo:DR.zo,zmx:DR.zmx,zm:DR.zm,S:DR.S,n:DR.n,sel:DR.sel,uA:DR.uA,geser:DR.geser,lat:DR.outlet[1],lon:DR.outlet[0],src:DR.G.sumber==='web'?'DEM global SRTM (Terrain Tiles AWS), zoom '+DR.G.zoom:'DEM pekerjaan',Al:DR.cmp?DR.cmp.Al:null,iou:DR.cmp?DR.cmp.iou:null,mutu:HidroDelineasi.mutu(DR).map(b=>({s:b.s,t:b.t,v:strip(b.v)}))}}catch(_){}
   try{if(PG.lc&&PG.lc.src==='wc'&&CNC&&CNC.both)o.cn={src:PG.lc.meta.sumber,lis:PG.lc.meta.lisensi,soil:PG.soil&&PG.soil.src==='hysogs'?PG.soil.meta.sumber:'Jenis tanah unggahan pengguna',slope:CNC.slope,cn:CNC.tot.cn,cns:CNC.tot.cns,rows:CNC.cmb.map(o=>({l:o.l,lab:o.lab,h:o.h,hsg:o.hsg,a:o.area,cn:o.cn,cns:o.cns}))}}catch(_){}
   try{const P=window.HidroPembanding&&HidroPembanding.ringkas();if(P&&(P.rows.length||P.hid.length))o.pb=P}catch(_){}
   return o})(),
  uji:(()=>{const o={};try{o.gof=gof(R.am).out.map(r=>({nm:r.nm,dm:r.dm,chi:r.chi,df:r.df}))}catch(_){}try{o.ud=udTests(R.am,R.years).rows.map(r=>({u:r.u,v:r.v,c:r.c}))}catch(_){}try{const g=grubbs(R.years.map((y,i)=>[y,R.am[i]]));o.gb={Kn:g.Kn,hi:g.hi,lo:g.lo}}catch(_){}return o})()}}

// ---------- bangun buku kerja ----------
function build(ExcelJS,D){
 const wb=new ExcelJS.Workbook();wb.creator='Hidrologi Nusantara';wb.created=new Date();wb.calcProperties.fullCalcOnLoad=true;
 // satu warna satu arti: biru = judul, kuning = isian, putih = rumus, hijau = hasil utama, abu-abu = angka dari aplikasi
 const C={hd:'FF2F5D9B',in:'FFFFF6D6',ok:'FFE3F3E8',ap:'FFECEFF3',bd:'FFD3DAE4',mu:'FF5B6B82',sub:'FFE8EFF8',ink:'FF14213D'};
 const thin={style:'thin',color:{argb:C.bd}},box={top:thin,left:thin,bottom:thin,right:thin};
 const fill=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}});
 const NM=(ws,addr,nm)=>wb.definedNames.add(`'${ws.name}'!${addr.replace(/([A-Z]+)(\d+)/g,'$$$1$$$2')}`,nm);
 const set=(ws,a,val,o={})=>{const c=ws.getCell(a);if(typeof val==='string'&&val.startsWith('='))c.value={formula:val.slice(1)};else c.value=val;
  if(o.nf)c.numFmt=o.nf;if(o.in){c.fill=fill(C.in);c.border=box}else if(o.ok){c.fill=fill(C.ok);c.border=box}else if(o.ap){c.fill=fill(C.ap);c.border=box}else if(o.b)c.border=box;
  if(o.bold)c.font=Object.assign({name:'Calibri'},c.font||{},{bold:true});if(o.mu)c.font={name:'Calibri',color:{argb:C.mu},italic:true,size:10};if(o.wrap)c.alignment={wrapText:true,vertical:'top'};if(o.ctr)c.alignment={horizontal:'center',vertical:'middle',wrapText:true};return c};
 const head=(ws,r,c0,arr,h)=>{arr.forEach((t,i)=>{const c=ws.getCell(r,c0+i);c.value=t;c.fill=fill(C.hd);c.font={name:'Calibri',bold:true,color:{argb:'FFFFFFFF'}};c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.border=box});if(h)ws.getRow(r).height=h};
 const title=(ws,t,sub)=>{ws.getCell('A1').value=t;ws.getCell('A1').font={name:'Calibri',bold:true,size:15,color:{argb:'FF14213D'}};if(sub){ws.getCell('A2').value=sub;ws.getCell('A2').font={name:'Calibri',italic:true,color:{argb:C.mu}}}};
 const sec=(ws,r,t,w)=>{const c=ws.getCell(r,1);c.value=t;c.font={name:'Calibri',bold:true,color:{argb:C.hd},size:12};c.fill=fill(C.sub);for(let i=2;i<=(w||5);i++)ws.getCell(r,i).fill=fill(C.sub)};
 const col=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};// 0 -> A
 // grafik asli Excel (excel-grafik.js); judul, legenda, dan judul sumbu mengambil isi sel
 const GRAFIK=[],RJ=(ws,a)=>{const m=/^('.+'!)(.+)$/.exec(a);return(m?m[1]:`'${ws.name}'!`)+(m?m[2]:a).replace(/([A-Z]+)(\d+)/g,'$$$1$$$2')};
 const graf=(ws,kolom,baris,lebar,tinggi,jdl,o)=>{const a=col(kolom)+baris;ws.getCell(a).value=jdl;ws.getCell(a).font={name:'Calibri',size:9,color:{argb:C.mu}};
  GRAFIK.push(Object.assign({},o,{lembar:ws.name,kolom,baris,lebar,tinggi,alt:jdl,judul:RJ(ws,a),sbX:o.sbX&&RJ(ws,o.sbX),sbY:o.sbY&&RJ(ws,o.sbY),seri:o.seri.map(([nama,x,y,warna,l])=>Object.assign({nama:RJ(ws,nama),x:RJ(ws,x),y:RJ(ws,y),warna},l||{}))}))};
 const W4=['2563EB','EA580C','0D9488','7C3AED'],W6=[...W4,'F2A600','EE7FAC'];// SCS, Snyder, ITB, Nakayasu sama dengan warna di aplikasi
 const ft=a=>`=IFERROR(_xlfn.FORMULATEXT(${a}),"")`;
 const vb=VB.penampung();// tautan ke lembar Kode VB
 const G=x=>`EXP(GAMMALN(${x}))`;
 const koma=x=>x.toFixed(1).replace('.',',');
 const nJam=Math.max(24,D.emp?D.emp.length:0),jam=Array.from({length:nJam},(_,i)=>i+1);// pola PSA 48 dan 72 jam lebih panjang dari 24 jam
 const nY=D.am.length,NT=Math.max(72,(D.L_.ts?D.L_.ts.length:60)+30),NK=Math.max(NT+2,D.clk&&isFinite(D.clk.n)?D.clk.n+2:0);
 // pasangan sel rumus dan angka aplikasi, dibandingkan oleh ujiExcel sebelum berkas diunduh
 const UJI=[],uji=(kel,nama,ws,a,v)=>{if(typeof v==='number'&&isFinite(v))UJI.push({kel,nama,lembar:ws.name,sel:a,v})};
 const lbl=(L,k)=>(L.find(x=>x[0]===k)||L[0])[1];

 // ===== Tabel bantu =====
 const wt=wb.addWorksheet('Tabel');wt.columns=[{width:24},{width:12},{width:12},{width:4},{width:8},{width:14},{width:14},{width:14},{width:14},{width:4},{width:22},{width:34}];
 title(wt,'Tabel bantu');
 head(wt,3,1,['Metode hujan rencana']);MET.forEach((m,i)=>set(wt,'A'+(4+i),m[1],{b:1}));NM(wt,'A4:A'+(3+MET.length),'Daftar_metode');
 head(wt,13,1,['Pola hujan']);POLA.forEach((m,i)=>set(wt,'A'+(14+i),m[1],{b:1}));NM(wt,'A14:A'+(13+POLA.length),'Daftar_pola');
 head(wt,21,1,['Rumus tc']);TCL.forEach((m,i)=>set(wt,'A'+(22+i),m[1],{b:1}));NM(wt,'A22:A'+(21+TCL.length),'Daftar_tc');
 head(wt,3,2,['t/Tp','Q/Qp'],30);SCT.forEach((p,i)=>{set(wt,'B'+(4+i),p[0],{b:1});set(wt,'C'+(4+i),p[1],{b:1})});NM(wt,'B4:B'+(3+SCT.length),'SCS_tTp');NM(wt,'C4:C'+(3+SCT.length),'SCS_QQp');
 set(wt,'B33','Kurva tak berdimensi SCS (NEH-4, Chow dkk. 1988)',{mu:1});
 head(wt,3,14,['t/Tp','Q/Qp HEC-HMS'],30);SCTH.forEach((p,i)=>{set(wt,'N'+(4+i),p[0],{b:1});set(wt,'O'+(4+i),p[1],{b:1})});NM(wt,'N4:N'+(3+SCTH.length),'SCSH_tTp');NM(wt,'O4:O'+(3+SCTH.length),'SCSH_QQp');
 set(wt,'N38','Kurva SCS NEH-4 Tabel 16-1, dipakai HEC-HMS (Standard, PRF 484)',{mu:1});
 head(wt,3,5,['Jam','Tanimoto','SCS Tipe II','Seragam','Empiris'],30);
 for(const j of jam){const r=3+j;set(wt,'E'+r,j,{b:1});set(wt,'F'+r,j<=8?TANI[j-1]/100:0,{b:1,nf:'0.000'});set(wt,'G'+r,j<=24?SCS2[j]-SCS2[j-1]:0,{b:1,nf:'0.000'});set(wt,'H'+r,`=IF(E${r}<=Td_jam,1/Td_jam,0)`,{b:1,nf:'0.000'});set(wt,'I'+r,D.emp&&j<=D.emp.length?D.emp[j-1]:0,{in:1,nf:'0.000'})}
 ['F','G','H','I'].forEach((c,i)=>NM(wt,`${c}4:${c}${3+nJam}`,['Pola_tani','Pola_scs2','Pola_seragam','Pola_emp'][i]));
 set(wt,'E'+(5+nJam),'Fraksi hujan per jam. Tanimoto: Indonesia (Tanimoto); SCS Tipe II: NRCS TR-55. Kolom Empiris diisi dari data jam-jaman di aplikasi'+(D.zaNm?'; di berkas ini kolom Empiris berisi pola '+D.zaNm+' dari aplikasi':'')+'.',{mu:1});
 head(wt,24,11,['n (RAPS)','Q/√n 95%','R/√n 95%']);[[10,1.14,1.28],[20,1.22,1.43],[30,1.24,1.50],[40,1.26,1.53],[50,1.27,1.55],[100,1.29,1.62],[1e9,1.36,1.75]].forEach((x,i)=>{set(wt,'K'+(25+i),x[0],{b:1});set(wt,'L'+(25+i),x[1],{b:1});set(wt,'M'+(25+i),x[2],{b:1})});
 NM(wt,'K25:K31','RAPS_n');NM(wt,'L25:L31','RAPS_Q95');NM(wt,'M25:M31','RAPS_R95');set(wt,'K32','Buishand (1982), taraf 95%',{mu:1});
 head(wt,34,11,['n (SK)','Δ kritis 5%']);[[3,.708],[4,.624],[5,.56],[10,.41],[15,.34],[20,.29],[25,.27],[30,.24],[35,.23],[40,.21],[45,.20],[50,.19],[1e9,.19]].forEach((x,i)=>{set(wt,'K'+(35+i),x[0],{b:1});set(wt,'L'+(35+i),x[1],{b:1})});NM(wt,'K35:K47','SK_n');NM(wt,'L35:L47','SK_D');
 head(wt,49,11,['DK','χ² kritis 5%']);[3.841,5.991,7.815,9.488,11.07,12.592,14.067,15.507,16.919,18.307].forEach((v,i)=>{set(wt,'K'+(50+i),i+1,{b:1});set(wt,'L'+(50+i),v,{b:1})});NM(wt,'L50:L59','CHI_kr');
 head(wt,13,11,['Bentuk','Pilihan']);[['HSS SCS','Segitiga'],['HSS SCS','Kurvilinier'],['HSS SCS','Kurvilinier HEC-HMS'],['HSS Snyder','Segitiga'],['HSS Snyder','Alexeyev'],['HSS Snyder','Gamma'],['AMC','II'],['AMC','III']].forEach((r,i)=>{set(wt,'K'+(14+i),r[0],{b:1});set(wt,'L'+(14+i),r[1],{b:1})});

 // ===== 1. Datum: identitas, isian, pilihan metode; daftar isi, arti warna, dan catatan diisi di akhir =====
 const wp=wb.addWorksheet('Datum');wp.columns=[{width:21},{width:66},{width:22},{width:10},{width:58},{width:3},{width:18},{width:22},{width:96}];
 title(wp,'Datum: data dasar dan pilihan metode','Mulai dari lembar ini. Ubah sel kuning; semua tabel dan grafik di lembar lain ikut dihitung ulang.');
 sec(wp,4,'Identitas pekerjaan');
 [['Nama pekerjaan',D.nama],['Sumber data hujan',String(D.sumber||'-').replace(/^Sumber:\s*/,'')],['Rentang tahun',D.years.length?`${D.years[0]}–${D.years[D.years.length-1]} (${D.years.length} tahun)`:'[data perlu dilengkapi]'],['Tanggal ekspor',new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})],['Versi aplikasi',D.versi||'-']]
  .forEach(([k,v],i)=>{set(wp,'A'+(5+i),k,{b:1,bold:1});set(wp,'B'+(5+i),v,{b:1,wrap:1});for(const c of ['C','D','E'])wp.getCell(c+(5+i)).border=box;wp.mergeCells(`B${5+i}:E${5+i}`)});
 head(wp,11,1,['Nama sel','Keterangan','Nilai','Satuan','Rumus di sel / catatan'],24);
 let r=12;const P=(nm,ket,val,sat,o={})=>{set(wp,'A'+r,nm,{b:1,bold:1});set(wp,'B'+r,ket,{b:1});const isF=typeof val==='string'&&val.startsWith('=');set(wp,'C'+r,val,Object.assign({nf:o.nf||'0.000'},isF?(o.ok?{ok:1}:{b:1}):{in:1}));set(wp,'D'+r,sat||'',{b:1});
  wp.getCell('D'+r).alignment={horizontal:'center'};if(isF){set(wp,'E'+r,ft('C'+r),{b:1,mu:1});if(val.length>70)wp.getCell('E'+r).alignment={horizontal:'fill'}}else{set(wp,'E'+r,o.cat||'',{b:1,mu:1,wrap:1});if((o.cat||'').length>62)wp.getRow(r).height=15*Math.ceil(o.cat.length/58)}if(o.list)wp.getCell('C'+r).dataValidation={type:'list',allowBlank:false,formulae:[o.list]};NM(wp,'C'+r,nm);r++};
 const S_=t=>{sec(wp,r,t);r++};
 S_('Data DAS');
 P('A_DAS','Luas DAS',D.A,'km²',{nf:'0.00'});P('L_sungai','Panjang sungai utama',D.L,'km',{nf:'0.00'});P('S_sungai','Kemiringan sungai utama',D.S,'m/m',{nf:'0.00000'});P('Lc_km','Jarak outlet ke titik berat DAS',D.Lc,'km',{nf:'0.00'});
 P('CN_II','Curve Number kondisi normal (AMC II)',D.CN,'-',{nf:'0.0'});P('AMC_kondisi','Kondisi kelembapan awal (II normal, III basah)',D.AMC,'-',{list:'"II,III"',cat:'PMF memakai AMC III'});
 P('CN_pakai','CN yang dipakai',`=IF(AMC_kondisi="III",23*CN_II/(10+0.13*CN_II),CN_II)`,'-',{nf:'0.00'});P('Lambda_Ia','Rasio abstraksi awal λ (Ia = λ·S; Modul 2 BTB 0,1–0,3)',D.LK.lam,'-',{nf:'0.000'});P('AWC_mm','Batas S oleh AWC (0 = tanpa batas)',isFinite(D.LK.awc)?D.LK.awc:0,'mm',{nf:'0.0'});P('Kedap_pct','Luas kedap air (tanpa kehilangan)',D.LK.imp,'%',{nf:'0.0'});P('Qb_metode','Metode aliran dasar (Modul 2 BTB 2022 bab 5)',D.QB.m==='rec'?'Recession':'Konstan','-',{nf:'@',list:'"Konstan,Recession"',cat:'pilih'});P('Qb_dasar','Aliran dasar Qb / Q0 awal',D.Qb,'m³/s',{nf:'0.00'});P('Qb_k','Recession constant k (per hari; hanya Recession)',D.QB.k,'-',{nf:'0.000'});P('Qb_rasio','Ambang rasio terhadap puncak (hanya Recession)',D.QB.r,'-',{nf:'0.000'});
 S_('Hujan rencana');
 const Tdef=D.Tidx>=0?D.T[D.Tidx]:D.T[Math.min(7,D.T.length-1)];
 P('T_ulang','Kala ulang',Tdef,'tahun',{nf:'General',list:'"'+D.T.join(',')+'"',cat:'Pilih dari daftar kala ulang di lembar Frekuensi'});
 P('T_desain','Kala ulang banjir desain (dipakai lembar Ringkasan)',D.isPMF?'PMF':'=T_ulang','tahun',{nf:'General'});
 P('Metode_hujan','Distribusi frekuensi',lbl(MET,D.met),'',{nf:'@',list:'Daftar_metode'});
 P('Kappa','κ untuk GEV kappa specified (0,001–0,5)',D.KAP,'-',{nf:'0.000'});
 const adaARF=!!(D.hj&&D.hj.arf),adaPMP=adaARF&&!!(D.hj.pmp&&D.hj.pmp.app);
 P('Faktor_ARF','Faktor reduksi luas (ARF) × faktor 1,13 bila dipakai',adaARF?'=INDEX(ARF_faktor,MATCH(T_ulang,ARF_kala_ulang,0))':D.isPMF?1:D.arf,'-',{nf:'0.000',cat:'Dari aplikasi. 1 = tanpa reduksi'});
 P('P24_manual','Hujan rencana isian (0 = pakai hasil frekuensi)',D.isPMF?(adaPMP?'=PMP_mm*ARF_PMP':D.P24):0,'mm',{nf:'0.0',cat:D.isPMF?'Diisi PMP Hershfield × ARF dari aplikasi':'Isi bila ingin memakai angka sendiri, misalnya PMP'});
 P('P24_rencana','Hujan harian rencana R24',`=IF(P24_manual>0,P24_manual,INDEX(Frek_tabel,MATCH(T_ulang,Frek_T,0),MATCH(Metode_hujan,Frek_judul,0))*Faktor_ARF)`,'mm',{nf:'0.0',ok:1});
 S_('Distribusi hujan jam-jaman');
 P('Pola_hujan','Pola distribusi',lbl(POLA,D.hy),'',{nf:'@',list:'Daftar_pola'});P('Td_jam','Durasi hujan Td (1–'+nJam+')',D.Td,'jam',{nf:'0'});
 S_('Waktu konsentrasi (HSS SCS)');
 P('Rumus_tc','Rumus tc',lbl(TCL,D.tcm),'',{nf:'@',list:'Daftar_tc'});P('tc_manual','tc isian (untuk "Isi manual")',D.tcman,'jam',{nf:'0.00'});
 P('Y_lahan','Kemiringan lahan rata-rata untuk NRCS (0 = S × 100)',D.TcY,'%',{nf:'0.00'});
 P('tc_Kirpich','tc Kirpich',`=0.0195*(L_sungai*1000)^0.77*S_sungai^-0.385/60`,'jam',{nf:'0.00'});
 P('tc_BW','tc Bransby-Williams',`=58.5*L_sungai/(A_DAS^0.1*(S_sungai*1000)^0.2)/60`,'jam',{nf:'0.00'});
 P('tc_NRCS','tc NRCS lag (tlag/0,6)',`=(L_sungai*3280.84)^0.8*(1000/CN_II-10+1)^0.7/(1900*SQRT(IF(Y_lahan>0,Y_lahan,S_sungai*100)))/0.6`,'jam',{nf:'0.00'});
 const TQ=D.TQ||{KbN:.4,KbL:100,ShN:.4,ShL:30,ScL:300,ChN:.04,ChR:1,P2:100};
 P('So_lahan','Kemiringan lahan untuk Kerby/NRCS kecepatan (m/m)',`=IF(Y_lahan>0,Y_lahan,S_sungai*100)/100`,'m/m',{nf:'0.00000'});
 P('Kerby_L','Kerby: panjang aliran permukaan',TQ.KbL,'m',{nf:'0.0'});P('Kerby_N','Kerby: koefisien hambatan N',TQ.KbN,'-',{nf:'0.00'});
 P('tc_Kerby','tc Kerby–Kirpich (permukaan + alur)',`=1.44*(Kerby_L*Kerby_N/SQRT(So_lahan))^0.467/60+tc_Kirpich`,'jam',{nf:'0.00'});
 P('Sheet_L','NRCS kecepatan: panjang sheet flow',TQ.ShL,'m',{nf:'0.0'});P('Sheet_n','n Manning sheet flow',TQ.ShN,'-',{nf:'0.000'});P('P2_mm','Hujan 24 jam kala ulang 2 tahun (P2)',TQ.P2,'mm',{nf:'0.0'});
 P('Shallow_L','Panjang shallow flow',TQ.ScL,'m',{nf:'0.0'});P('Saluran_n','n Manning sungai',TQ.ChN,'-',{nf:'0.000'});P('Saluran_R','Jari-jari hidraulik sungai',TQ.ChR,'m',{nf:'0.00'});
 P('tc_Vel','tc NRCS kecepatan (sheet + shallow + alur)',`=0.0912*(Sheet_n*Sheet_L)^0.8/(P2_mm^0.5*So_lahan^0.4)+Shallow_L/(3600*4.918*SQRT(So_lahan))+L_sungai*1000/(3600*Saluran_R^(2/3)*SQRT(S_sungai)/Saluran_n)`,'jam',{nf:'0.00'});
 P('tc_jam','tc yang dipakai',`=CHOOSE(MATCH(Rumus_tc,Daftar_tc,0),tc_Kirpich,tc_BW,tc_NRCS,IF(tc_manual>0,tc_manual,tc_Kirpich),tc_Kerby,tc_Vel)`,'jam',{nf:'0.00',ok:1});
 P('Bentuk_SCS','Bentuk HSS SCS',D.shS==='hms'?'Kurvilinier HEC-HMS':D.shS==='curv'?'Kurvilinier':'Segitiga','',{nf:'@',list:'"Segitiga,Kurvilinier,Kurvilinier HEC-HMS"'});
 S_('HSS Snyder');
 P('Waktu_tunda_Snyder','Waktu tunda tp Snyder: 0,6·tc (sama dengan SCS) atau dari koefisien Ct',D.tpN==='tc'?'0.6 tc':'Ct','',{nf:'@',list:'"0.6 tc,Ct"'});P('Ct_Snyder','Koefisien Ct (dipakai bila waktu tunda = Ct)',D.Ct,'-',{nf:'0.00'});P('Cp_Snyder','Koefisien Cp',D.Cp,'-',{nf:'0.00'});P('n_Snyder','Pangkat n',D.N,'-',{nf:'0.00'});P('F_Snyder','Faktor F',D.F,'-',{nf:'0.00'});
 P('Bentuk_Snyder','Bentuk HSS Snyder',{tri:'Segitiga',alx:'Alexeyev',gam:'Gamma',hms:'HEC-HMS (Clark)'}[D.shN]||'Segitiga','',{nf:'@',list:'"Segitiga,Alexeyev,Gamma,HEC-HMS (Clark)"'});P('X_gamma','Faktor X (bentuk Gamma)',D.X,'-',{nf:'0.00'});
 S_('HSS ITB (Natakusumah dkk., 2011)');
 P('ITB_versi','Versi ITB (1 atau 2)',+D.itV,'-',{nf:'0',list:'"1,2"'});P('ITB_Ct','Koefisien Ct',D.iCt,'-',{nf:'0.00'});P('ITB_Cp','Koefisien Cp',D.iCp,'-',{nf:'0.00'});P('ITB_alfa','α',D.iA,'-',{nf:'0.00'});P('ITB_beta','β (ITB-2)',D.iB,'-',{nf:'0.00'});
 S_('HSS Nakayasu');
 P('Nak_alfa','α (T0,3 = α·tg)',D.kA,'-',{nf:'0.00'});P('Nak_tr','tr (satuan waktu hujan)',D.ktr,'jam',{nf:'0.00'});

 let q=0;
 // ===== 1b. Koreksi bias dan hujan harian =====
 const BI=D.bias||{cara:1},HH=D.harian;
 if(HH&&HH.t.length){
  const wk=wb.addWorksheet('Koreksi bias');wk.columns=[{width:42},{width:22},{width:74},{width:3},{width:12},{width:8},{width:13},{width:13},{width:3},{width:10},{width:12},{width:12},{width:12}];
  title(wk,'Koreksi bias hujan GPM terhadap stasiun','Pasangan hari yang ada di stasiun (rata-rata stasiun terpilih) dan GPM wilayah. Faktor koreksi dikalikan pada hujan GPM wilayah harian.');
  const P=BI.p||{t:[],o:[],g:[]},np=P.t.length,pr0=5,pr1=pr0+Math.max(np,1)-1,PO=`$G$${pr0}:$G$${pr1}`,PG=`$H$${pr0}:$H$${pr1}`,PB=`$F$${pr0}:$F$${pr1}`;
  head(wk,4,5,['Tanggal','Bulan','Stasiun (mm)','GPM wilayah (mm)'],32);
  P.t.forEach((t,i)=>{const z=pr0+i;set(wk,'E'+z,new Date(t),{nf:'yyyy-mm-dd'});set(wk,'F'+z,`=MONTH(E${z})`,{nf:'0'});set(wk,'G'+z,P.o[i],{in:1,nf:'0.0'});set(wk,'H'+z,P.g[i],{in:1,nf:'0.0'})});
  NM(wk,`G${pr0}:G${pr1}`,'KB_sta');NM(wk,`H${pr0}:H${pr1}`,'KB_gpm');
  q=4;const KP=(nm,ket,f,nf,o={})=>{set(wk,'A'+q,ket,{b:1});const isF=typeof f==='string'&&f.startsWith('=');set(wk,'B'+q,f,Object.assign({nf:nf||'0.000'},isF?(o.ok?{ok:1}:{b:1}):{in:1},o.list?{}:{}));if(o.list)wk.getCell('B'+q).dataValidation={type:'list',formulae:[o.list]};set(wk,'C'+q,isF?ft('B'+q):(o.cat||''),{mu:1});if(isF&&f.length>75)wk.getCell('C'+q).alignment={horizontal:'fill'};if(nm)NM(wk,'B'+q,nm);q++};
  const CARA=['Tanpa koreksi','Koefisien tunggal','Koefisien bulanan','Per interval hujan','Faktor harian (QM)'];
  KP('Cara_koreksi','Cara koreksi yang dipakai',CARA[(BI.cara||1)-1],'@',{list:'"'+CARA.join(',')+'"',cat:'Sama dengan pilihan di aplikasi'});KP('Cara_no','Nomor cara (1–5)','=MATCH(Cara_koreksi,{"'+CARA.join('","')+'"},0)','0');
  KP('KB_n','Jumlah hari berpasangan','=COUNT(KB_sta)','0');KP('KB_rasio','Rasio total Σ stasiun / Σ GPM','=SUM(KB_sta)/SUM(KB_gpm)','0.0000');
  KP('Koef_global','Koefisien tunggal yang dipakai',BI.meth==='rasio'?'=KB_rasio':(isFinite(BI.glob)?BI.glob:1),'0.0000',{ok:BI.meth==='rasio',cat:BI.meth==='mae'?'Trial and error MAE di aplikasi (kurva peluang paling mirip stasiun)':'Dari aplikasi'});
  KP('KB_r','Korelasi r (GPM mentah)','=CORREL(KB_sta,KB_gpm)','0.000');KP('KB_pbias0','PBIAS sebelum koreksi (%)','=(SUM(KB_gpm)-SUM(KB_sta))/SUM(KB_sta)*100','0.00');
  KP('KB_pbias1','PBIAS setelah koefisien tunggal (%)','=(Koef_global*SUM(KB_gpm)-SUM(KB_sta))/SUM(KB_sta)*100','0.00');KP('KB_rmse','RMSE sebelum koreksi (mm/hari)',`=SQRT(SUMXMY2(KB_gpm,KB_sta)/KB_n)`,'0.00');
  q++;head(wk,q,1,['Bulan','Rasio Σ sta/Σ GPM','Koefisien bulanan dipakai'],30);const mq=q+1;
  for(let m=1;m<=12;m++){const z=mq+m-1;set(wk,'A'+z,m,{b:1});set(wk,'B'+z,`=IFERROR(SUMIFS(KB_sta,${PB},A${z})/SUMIFS(KB_gpm,${PB},A${z}),"")`,{b:1,nf:'0.000'});set(wk,'C'+z,BI.month&&isFinite(BI.month[m-1])?BI.month[m-1]:`=B${z}`,{in:1,nf:'0.000'})}
  NM(wk,`C${mq}:C${mq+11}`,'Koef_bulanan');q=mq+13;
  head(wk,q,1,['Batas bawah interval GPM (mm)','Faktor interval']);const bz=q+1,BE=(BI.bins&&BI.bins.edges)||[2.5,5,10,15,20,40],BK2=(BI.bins&&BI.bins.ks)||Array(BE.length+1).fill(1);
  set(wk,'A'+bz,0,{b:1});set(wk,'B'+bz,BK2[0],{in:1,nf:'0.00'});BE.forEach((e,i)=>{set(wk,'A'+(bz+1+i),e,{in:1});set(wk,'B'+(bz+1+i),BK2[i+1],{in:1,nf:'0.00'})});
  NM(wk,`A${bz+1}:A${bz+BE.length}`,'Bin_batas');NM(wk,`B${bz}:B${bz+BE.length}`,'Bin_k');
  set(wk,'A'+(bz+BE.length+1),'Faktor interval dipilih dari hujan GPM wilayah harian: INDEX(Bin_k, COUNTIF(Bin_batas,"<="&GPM)+1).',{mu:1});set(wk,'A'+(bz+BE.length+2),'Koefisien MAE, interval, dan QM dicari aplikasi dengan trial and error; di Excel nilainya isian.',{mu:1});
  wk.views=[{state:'frozen',ySplit:4}];
  if(!np)set(wk,'E5','Belum ada data stasiun berpasangan',{mu:1});
  if(np)graf(wk,0,bz+BE.length+4,620,300,'Rasio hujan stasiun terhadap GPM dan koefisien tiap bulan',{jenis:'batang',sbX:'A'+(mq-1),nfY:'0.0',seri:[['B'+(mq-1),`A${mq}:A${mq+11}`,`B${mq}:B${mq+11}`,W4[0]],['C'+(mq-1),`A${mq}:A${mq+11}`,`C${mq}:C${mq+11}`,W4[1]]]});

  const wh2=wb.addWorksheet('Hujan harian',{views:[{state:'frozen',ySplit:4}]});wh2.columns=[{width:12},{width:8},{width:7},{width:14},{width:12},{width:14},{width:14}];
  title(wh2,'Hujan wilayah harian GPM dan koreksinya','Hujan wilayah = rata-rata berbobot titik GPM (langkah 3). Terkoreksi = GPM × faktor. Dipakai untuk hujan maksimum tahunan dan F.J. Mock.');
  head(wh2,4,1,['Tanggal','Tahun','Bulan','GPM wilayah (mm)','Faktor QM (isian)','Faktor koreksi','Terkoreksi (mm)'],32);
  const h0=5,h1=h0+HH.t.length-1;
  HH.t.forEach((t,i)=>{const z=h0+i;set(wh2,'A'+z,new Date(t),{nf:'yyyy-mm-dd'});set(wh2,'B'+z,`=YEAR(A${z})`,{nf:'0'});set(wh2,'C'+z,`=MONTH(A${z})`,{nf:'0'});set(wh2,'D'+z,HH.v[i],{in:1,nf:'0.00'});
   if(BI.cara===5)set(wh2,'E'+z,HH.k[i],{in:1,nf:'0.000'});
   set(wh2,'F'+z,`=CHOOSE(Cara_no,1,Koef_global,INDEX(Koef_bulanan,C${z}),INDEX(Bin_k,COUNTIF(Bin_batas,"<="&D${z})+1),IF(ISNUMBER(E${z}),E${z},1))`,{nf:'0.000'});set(wh2,'G'+z,`=D${z}*F${z}`,{nf:'0.00'})});
  NM(wh2,`A${h0}:A${h1}`,'HH_tgl');NM(wh2,`B${h0}:B${h1}`,'HH_tahun');NM(wh2,`C${h0}:C${h1}`,'HH_bulan');NM(wh2,`G${h0}:G${h1}`,'HH_kor');NM(wh2,`D${h0}:D${h1}`,'HH_gpm');
 }

 // ===== 2. Data hujan =====
 const wd=wb.addWorksheet('Data hujan',{views:[{state:'frozen',ySplit:5}]});
 wd.columns=[{width:6},{width:9},{width:13},{width:10},{width:10},{width:13},{width:6},{width:12},{width:12},{width:4},{width:40},{width:13},{width:30},{width:4},{width:7},{width:14}];
 title(wd,'Hujan harian maksimum tahunan',D.harian&&D.harian.t.length?'Kolom C = maksimum hujan wilayah terkoreksi tiap tahun dari lembar Hujan harian.':'Hujan wilayah maksimum tiap tahun dari aplikasi. Kolom C boleh diubah.');
 head(wd,5,1,['No','Tahun','R maks (mm)','ln R','log R','Urut naik x(i) (mm)','i','b1 suku','b2 suku'],42);
 const r0=6,r1=r0+nY-1,RG=c=>`$${c}$${r0}:$${c}$${r1}`;
 // aplikasi membulatkan nilai biner: maksimum tepat setengah (mis. 134,215) bisa turun, sedangkan ROUND Excel selalu naik; dikurangi 1E-9 agar sama
 const mk={},turun={};if(D.harian)D.harian.t.forEach((t,i)=>{const y=new Date(t).getUTCFullYear(),x=D.harian.v[i]*D.harian.k[i];if(!(mk[y]>=x))mk[y]=x});
 D.years.forEach((y,i)=>{const z=mk[y]*100;turun[y]=Math.abs(z-Math.floor(z)-.5)<1e-6&&D.am[i]*100<z});
 D.am.forEach((x,i)=>{const q=r0+i;uji('Hujan maksimum tahunan',String(D.years[i]),wd,'C'+q,x);set(wd,'A'+q,i+1,{b:1});set(wd,'B'+q,D.years[i],{b:1});set(wd,'C'+q,D.harian&&D.harian.t.length?`=ROUND(SUMPRODUCT(MAX((HH_tahun=B${q})*HH_kor))${turun[D.years[i]]?'-1E-09':''},2)`:x,D.harian&&D.harian.t.length?{b:1,nf:'0.00'}:{in:1,nf:'0.0'});
  set(wd,'D'+q,`=LN(C${q})`,{b:1,nf:'0.0000'});set(wd,'E'+q,`=LOG10(MAX(C${q},0.01))`,{b:1,nf:'0.0000'});set(wd,'F'+q,`=SMALL(R_maks,G${q})`,{b:1,nf:'0.0'});set(wd,'G'+q,i+1,{b:1});
  set(wd,'H'+q,`=(G${q}-1)/(n_data-1)*F${q}`,{b:1,nf:'0.000'});set(wd,'I'+q,`=(G${q}-1)*(G${q}-2)/((n_data-1)*(n_data-2))*F${q}`,{b:1,nf:'0.000'})});
 NM(wd,`C${r0}:C${r1}`,'R_maks');NM(wd,`D${r0}:D${r1}`,'Ln_R');NM(wd,`E${r0}:E${r1}`,'Log_R');
 head(wd,5,11,['Statistik','Nilai','Rumus di sel'],42);
 q=6;const ST=(nm,ket,f,nf)=>{set(wd,'K'+q,ket,{b:1});set(wd,'L'+q,f,{b:1,nf:nf||'0.0000'});set(wd,'M'+q,ft('L'+q),{b:1,mu:1});NM(wd,'L'+q,nm);q++};
 ST('n_data','Jumlah data n','=COUNT(R_maks)','0');ST('X_rerata','Rata-rata','=AVERAGE(R_maks)','0.00');ST('X_sd','Simpangan baku (sampel)','=STDEV(R_maks)','0.00');ST('X_cs','Koefisien kemencengan Cs','=SKEW(R_maks)');ST('X_ck','Koefisien kurtosis Ck','=KURT(R_maks)');ST('X_cv','Koefisien variasi Cv','=X_sd/X_rerata');
 ST('LnX_rerata','Rata-rata ln R','=AVERAGE(Ln_R)');ST('LnX_sd','Simpangan baku ln R','=STDEV(Ln_R)');ST('LnX_cs','Kemencengan ln R','=SKEW(Ln_R)');
 ST('LogX_rerata','Rata-rata log R','=AVERAGE(Log_R)');ST('LogX_sd','Simpangan baku log R','=STDEV(Log_R)');
 ST('b0_L','b0 (rata-rata)','=AVERAGE(R_maks)','0.000');ST('b1_L','b1 = Σ suku b1 / n',`=SUM(${RG('H')})/n_data`,'0.000');ST('b2_L','b2 = Σ suku b2 / n',`=SUM(${RG('I')})/n_data`,'0.000');
 ST('Lambda_1','L-moment λ1 = b0','=b0_L','0.000');ST('Lambda_2','λ2 = 2b1 − b0','=2*b1_L-b0_L','0.000');ST('Lambda_3','λ3 = 6b2 − 6b1 + b0','=6*b2_L-6*b1_L+b0_L','0.000');ST('Tau_3','τ3 = λ3/λ2','=Lambda_3/Lambda_2');
 ST('Yn_SNI','Yn rata-rata variat tereduksi (SNI 2415)',`=AVERAGE(Y_red)`);ST('Sn_SNI','Sn simpangan baku variat tereduksi',`=STDEVP(Y_red)`);
 head(wd,5,15,['m','y = −ln(−ln(m/(n+1)))'],42);const y0=6;for(let i=0;i<nY;i++){set(wd,'O'+(y0+i),i+1,{b:1});set(wd,'P'+(y0+i),`=-LN(-LN(O${y0+i}/(n_data+1)))`,{b:1,nf:'0.0000'})}NM(wd,`P${y0}:P${y0+nY-1}`,'Y_red');
 graf(wd,10,28,600,300,'Hujan harian maksimum tahunan',{jenis:'batang',sbX:'B5',sbY:'C5',nfY:'0',seri:[['C5',`B${r0}:B${r1}`,`C${r0}:C${r1}`,W4[0]]]});

 // ===== 3. Frekuensi =====
 const wf=wb.addWorksheet('Frekuensi');wf.columns=[{width:52},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13},{width:13}];
 title(wf,'Analisa frekuensi hujan harian maksimum','Parameter tiap distribusi, lalu hujan rencana R_T tiap kala ulang.');
 q=4;const FP=(nm,ket,f,nf,o={})=>{set(wf,'A'+q,ket,{b:1});set(wf,'B'+q,f,Object.assign({nf:nf||'0.0000'},typeof f==='string'&&f.startsWith('=')?{b:1}:{in:1}));set(wf,'C'+q,o.cat||ft('B'+q),{mu:1});NM(wf,'B'+q,nm);q++};
 sec(wf,q++,'Gumbel (metode momen)',12);FP('Gum_alfa','α = 0,78·S','=0.78*X_sd');FP('Gum_p','p = rerata/α − 0,5772','=X_rerata/Gum_alfa-0.5772');
 sec(wf,q++,'Log Pearson III (ln R, distribusi gamma)',12);FP('LP3_k','k = 4/Cs²','=IFERROR(4/LnX_cs^2,0)');FP('LP3_la','λ = √k / S','=IFERROR(SQRT(LP3_k)/LnX_sd,0)');
 sec(wf,q++,'Pearson III (R, distribusi gamma; Modul 1 BTB 2022 subbab 5.2.5)',12);FP('P3_k','k = 4/Cs²','=IFERROR(4/X_cs^2,0)');FP('P3_la','λ = √k / S','=IFERROR(SQRT(P3_k)/X_sd,0)');FP('P3_xi','ξ = x̄ − 2S/Cs','=IFERROR(X_rerata-2*X_sd/X_cs,0)');
 // syarat sama dengan ln3Par di frekuensi.js: kemencengan data harus positif
 const LN3x='"tidak berlaku (Cs ≤ 0)"';sec(wf,q++,'Log Normal 3 parameter (momen; Modul 1 BTB 2022 subbab 5.2.3)',12);FP('LN3_q','q = √(Cs²/4 + 1)','=SQRT(X_cs^2/4+1)');FP('LN3_phi','φ dari Cs = 3φ + φ³ (Cardano)','=(X_cs/2+LN3_q)^(1/3)+SIGN(X_cs/2-LN3_q)*ABS(X_cs/2-LN3_q)^(1/3)');FP('LN3_sy','σy = √ln(1 + φ²)','=SQRT(LN(1+LN3_phi^2))');FP('LN3_a','a = x̄ − S/φ (batas bawah)',`=IF(X_cs>0,X_rerata-X_sd/LN3_phi,${LN3x})`,'0.00');FP('LN3_my','μy = ln(S/φ) − σy²/2',`=IF(X_cs>0,LN(X_sd/LN3_phi)-LN3_sy^2/2,${LN3x})`);
 sec(wf,q++,'GEV (metode momen)',12);FP('GEVm_k','k (hasil iterasi agar kemencengan teoretis = Cs)',isFinite(D.gevK)?D.gevK:0,'0.000000',{});vb(wf,'C'+(q-1),'gev');
 FP('GEVm_cek','kemencengan teoretis dari k',`=SIGN(GEVm_k)*(${G('1-3*GEVm_k')}-3*${G('1-2*GEVm_k')}*${G('1-GEVm_k')}+2*${G('1-GEVm_k')}^3)/(${G('1-2*GEVm_k')}-${G('1-GEVm_k')}^2)^1.5`);
 FP('GEVm_selisih','selisih (harus mendekati 0)','=GEVm_cek-X_cs');
 FP('GEVm_l','α',`=IF(ABS(GEVm_k)>=0.001,ABS(GEVm_k)*X_sd/SQRT(${G('1-2*GEVm_k')}-${G('1-GEVm_k')}^2),0.78*X_sd)`);FP('GEVm_p','p',`=IF(ABS(GEVm_k)>=0.001,X_rerata/GEVm_l-(${G('1-GEVm_k')}-1)/GEVm_k,X_rerata/GEVm_l-0.5772)`);
 sec(wf,q++,'GEV (L-moment, Hosking)',12);FP('GEVl_c','c = ln2/ln3 − 2/(3 + τ3)','=LN(2)/LN(3)-2/(3+Tau_3)');FP('GEVl_k','k = 7,8c − 1,43c²','=7.8*GEVl_c-1.43*GEVl_c^2');
 FP('GEVl_l','α',`=IF(ABS(GEVl_k)>=0.001,GEVl_k*Lambda_2/(${G('1-GEVl_k')}*(2^GEVl_k-1)),Lambda_2/LN(2))`);FP('GEVl_p','p',`=IF(ABS(GEVl_k)>=0.001,Lambda_1/GEVl_l-(${G('1-GEVl_k')}-1)/GEVl_k,Lambda_1/GEVl_l-0.5772)`);
 sec(wf,q++,'GEV kappa specified (k = κ di lembar Datum)',12);const kok='AND(Kappa>=0.001,Kappa<=0.5)';
 FP('GEVkm_l','α (momen)',`=IF(${kok},Kappa*X_sd/SQRT(${G('1-2*Kappa')}-${G('1-Kappa')}^2),NA())`);FP('GEVkm_p','p (momen)',`=IF(${kok},X_rerata/GEVkm_l-(${G('1-Kappa')}-1)/Kappa,NA())`);
 FP('GEVkl_l','α (L-moment)',`=IF(${kok},Kappa*Lambda_2/(${G('1-Kappa')}*(2^Kappa-1)),NA())`);FP('GEVkl_p','p (L-moment)',`=IF(${kok},Lambda_1/GEVkl_l-(${G('1-Kappa')}-1)/Kappa,NA())`);
 q++;const fh=q;head(wf,fh,1,['Kala ulang T (tahun)','F = 1 − 1/T','z = Φ⁻¹(F)','y_T = −ln(−ln F)',...MET.map(m=>m[1])],44);
 const ginv=(l,p,k,F)=>`IF(ABS(${k})>=0.001,${l}*${p}+(${l}/${k})*((-LN(${F}))^(-${k})-1),${l}*${p}-${l}*LN(-LN(${F})))`;
 D.T.forEach((T,i)=>{const z=fh+1+i,F='B'+z;set(wf,'A'+z,T,{b:1,nf:'General',bold:1});set(wf,F,`=1-1/A${z}`,{b:1,nf:'0.0000'});set(wf,'C'+z,`=NORMSINV(${F})`,{b:1,nf:'0.0000'});set(wf,'D'+z,`=-LN(-LN(${F}))`,{b:1,nf:'0.0000'});
  const fx=[`=ROUND(Gum_alfa*Gum_p-Gum_alfa*LN(-LN(${F})),1)`,`=ROUND(X_rerata+(D${z}-Yn_SNI)/Sn_SNI*X_sd,1)`,`=ROUND(10^(LogX_rerata+LogX_sd*C${z}),1)`,
   `=ROUND(IF(ABS(LnX_cs)<0.0001,EXP(LnX_rerata+LnX_sd*C${z}),IF(ABS(LnX_cs)<0.05,EXP(LnX_rerata+LnX_sd*(2/LnX_cs)*((1+LnX_cs*C${z}/6-LnX_cs^2/36)^3-1)),IF(LnX_cs>0,EXP(LnX_rerata-LP3_k/LP3_la+GAMMAINV(${F},LP3_k,1)/LP3_la),EXP(LnX_rerata+LP3_k/LP3_la-GAMMAINV(1-${F},LP3_k,1)/LP3_la)))),1)`,
   '='+ginv('GEVm_l','GEVm_p','GEVm_k',F),'='+ginv('GEVl_l','GEVl_p','GEVl_k',F),`=IF(${kok},${ginv('GEVkm_l','GEVkm_p','Kappa',F)},NA())`,`=IF(${kok},${ginv('GEVkl_l','GEVkl_p','Kappa',F)},NA())`,
   `=ROUND(IF(ABS(X_cs)<0.0001,X_rerata+X_sd*C${z},IF(ABS(X_cs)<0.05,X_rerata+X_sd*(2/X_cs)*((1+X_cs*C${z}/6-X_cs^2/36)^3-1),IF(X_cs>0,X_rerata-P3_k/P3_la+GAMMAINV(${F},P3_k,1)/P3_la,X_rerata+P3_k/P3_la-GAMMAINV(1-${F},P3_k,1)/P3_la))),1)`,
   `=IF(X_cs>0,ROUND(LN3_a+EXP(LN3_my+LN3_sy*C${z}),1),NA())`];
  fx.forEach((f,j)=>set(wf,col(4+j)+z,f,{b:1,nf:'0.0'}))});
 const fe=fh+D.T.length;NM(wf,`A${fh+1}:A${fe}`,'Frek_T');NM(wf,`E${fh}:${col(3+MET.length)}${fh}`,'Frek_judul');NM(wf,`E${fh+1}:${col(3+MET.length)}${fe}`,'Frek_tabel');
 set(wf,'A'+(fe+2),'Gumbel, Gumbel SNI, Log Normal, Log Pearson III, Pearson III, dan Log Normal 3 parameter dibulatkan 0,1 mm seperti di aplikasi. Contoh rumus tiap kolom bisa dilihat dengan mengeklik selnya.',{mu:1});
 D.T.forEach((T,i)=>MET.forEach(([k,nm],j)=>uji('Hujan rencana',nm+', T = '+T+' tahun',wf,col(4+j)+(fh+1+i),(D.app[k]||[])[i])));
 // kolom distribusi terpilih dan titik data teramati (Weibull) untuk grafik
 head(wf,fh,16,['']);wf.getCell('P'+fh).value={formula:'Metode_hujan',result:lbl(MET,D.met)};D.T.forEach((T,i)=>set(wf,'P'+(fh+1+i),`=INDEX(Frek_tabel,${i+1},MATCH(Metode_hujan,Frek_judul,0))`,{ok:1,nf:'0.0'}));NM(wf,`P${fh+1}:P${fe}`,'RT_terpilih');
 head(wf,fh,18,['Peringkat m','Data teramati (Weibull)','T = (n + 1)/m (tahun)']);D.am.forEach((x,i)=>{const z=fh+1+i;set(wf,'R'+z,i+1,{b:1});set(wf,'S'+z,`=LARGE(R_maks,R${z})`,{b:1,nf:'0.0'});set(wf,'T'+z,`=(n_data+1)/R${z}`,{b:1,nf:'0.00'})});
 [16,18,19,20].forEach(c=>{wf.getColumn(c).width=15});
 {const tx=`A${fh+1}:A${fe}`,ty=c=>`${c}${fh+1}:${c}${fe}`,sb='A'+(fe+3),L=k=>col(4+MET.findIndex(m=>m[0]===k)),sr=(ks,W)=>ks.map((k,i)=>[L(k)+fh,tx,ty(L(k)),W[i]]),dt=['S'+fh,`T${fh+1}:T${fh+nY}`,`S${fh+1}:S${fh+nY}`,'14213D',{titik:1,besar:6}],o={jenis:'garis',log:1,minX:1,sbX:'A'+fh,sbY:sb,nfY:'0'};
  set(wf,sb,'Hujan harian maksimum (mm)',{mu:1});
  graf(wf,0,fe+5,640,340,'Kurva frekuensi distribusi terpilih dan data teramati',Object.assign({},o,{seri:[['P'+fh,tx,ty('P'),W4[0]],dt]}));
  graf(wf,7,fe+5,640,340,'Perbandingan distribusi: Gumbel, Log Normal, Pearson, GEV',Object.assign({},o,{seri:sr(['gumbel','logn','lp3','gev','p3','ln3'],W6)}));
  graf(wf,0,fe+24,640,340,'Perbandingan distribusi: Gumbel SNI dan ragam GEV',Object.assign({},o,{seri:sr(['gumbelS','gevL','gevK','gevKL'],W4)}))}
 wf.views=[{state:'frozen',ySplit:3,xSplit:1}];

 // ===== 3b. Uji data =====
 const RD=`'Data hujan'!$C$${r0}:$C$${r1}`,AP=(D.uji&&D.uji.ud)||[],apv=i=>AP[i]?AP[i].v:null;
 const wu=wb.addWorksheet('Uji data');wu.columns=[{width:68},{width:13},{width:13},{width:16},{width:3},{width:8},{width:10},{width:15},{width:11},{width:11},{width:10},{width:8},{width:10},{width:10},{width:10},{width:10},{width:10},{width:10}];
 title(wu,'Uji data hujan maksimum tahunan','Pencilan Grubbs-Beck (Bulletin 17B, taraf 10%) lalu konsistensi, trend, stasioner, dan persistensi pada taraf 5%.');
 q=4;const UP=(nm,ket,f,nf)=>{set(wu,'A'+q,ket,{b:1});set(wu,'B'+q,f,{b:1,nf:nf||'0.0000'});set(wu,'C'+q,ft('B'+q),{mu:1});if(f.length>30)wu.getCell('C'+q).alignment={horizontal:'fill'};NM(wu,'B'+q,nm);q++};
 sec(wu,q++,'Pencilan Grubbs-Beck (logaritma)',4);
 UP('GB_n','n (hujan > 0)',`=COUNTIF(${RD},">0")`,'0');UP('GB_m','Rata-rata log R','=AVERAGE(Log_R)');UP('GB_s','Simpangan baku log R','=STDEV(Log_R)');
 UP('GB_Kn','Kn = −3,62201 + 6,28446n^0,25 − 2,49835n^0,5 + 0,491436n^0,75 − 0,037911n','=-3.62201+6.28446*GB_n^0.25-2.49835*SQRT(GB_n)+0.491436*GB_n^0.75-0.037911*GB_n');
 UP('GB_atas','Batas atas 10^(ȳ + Kn·s) (mm)','=10^(GB_m+GB_Kn*GB_s)','0.0');UP('GB_bawah','Batas bawah 10^(ȳ − Kn·s) (mm)','=10^(GB_m-GB_Kn*GB_s)','0.0');
 UP('GB_jml','Jumlah pencilan (atas + bawah)',`=COUNTIF(${RD},">"&GB_atas)+COUNTIF(${RD},"<"&GB_bawah)`,'0');
 sec(wu,q++,'RAPS (Buishand, 1982)',4);UP('RAPS_Dy','Dy = √(Σ(Y − Ȳ)²/n)',`=STDEVP(${RD})`);
 UP('RAPS_Q','Q = maks |Sk**|','=MAX(MAX(RAPS_Sk2),-MIN(RAPS_Sk2),0)');UP('RAPS_R','R = maks Sk** − min Sk**','=MAX(MAX(RAPS_Sk2),0)-MIN(MIN(RAPS_Sk2),0)');
 const crit=(v)=>`IF(n_data<=10,INDEX(${v},1),IF(n_data>100,INDEX(${v},7)+(INDEX(${v},6)-INDEX(${v},7))*SQRT(100/n_data),INDEX(${v},MATCH(n_data,RAPS_n,1))+(INDEX(${v},MATCH(n_data,RAPS_n,1)+1)-INDEX(${v},MATCH(n_data,RAPS_n,1)))*(n_data-INDEX(RAPS_n,MATCH(n_data,RAPS_n,1)))/(INDEX(RAPS_n,MATCH(n_data,RAPS_n,1)+1)-INDEX(RAPS_n,MATCH(n_data,RAPS_n,1)))))`;
 UP('RAPS_Qkr','Q/√n kritis 95% (interpolasi tabel)','='+crit('RAPS_Q95'));UP('RAPS_Rkr','R/√n kritis 95%','='+crit('RAPS_R95'));
 sec(wu,q++,'Mann-Kendall',4);UP('MK_S','S = ΣΣ sgn(xj − xi)','=SUM(MK_si)','0');UP('MK_tv','Koreksi data kembar Σt(t−1)(2t+5)','=SUM(MK_tie)','0');
 UP('MK_V','Var(S) = [n(n−1)(2n+5) − Σt(t−1)(2t+5)]/18','=(n_data*(n_data-1)*(2*n_data+5)-MK_tv)/18','0.00');UP('MK_Z','Z = (S ∓ 1)/√Var(S)','=IF(MK_S>0,(MK_S-1)/SQRT(MK_V),IF(MK_S<0,(MK_S+1)/SQRT(MK_V),0))');
 UP('MK_p','p (dua sisi)','=2*(1-NORMSDIST(ABS(MK_Z)))');
 sec(wu,q++,'Spearman (trend) dan korelasi serial',4);UP('SP_KP','KP = 1 − 6Σd²/(n³ − n)','=1-6*SUM(SP_d2)/(n_data^3-n_data)');UP('SP_t','t = KP·√((n − 2)/(1 − KP²))','=IF(ABS(SP_KP)<1,SP_KP*SQRT((n_data-2)/(1-SP_KP^2)),1E+99)');
 UP('SP_tc','t kritis (5%, dua sisi, n − 2)','=TINV(0.05,n_data-2)');
 UP('KS_KS','KS serial = 1 − 6Σd²/(m³ − m), m = n − 1','=1-6*SUM(KS_d2)/((n_data-1)^3-(n_data-1))');UP('KS_t','t serial','=IF(ABS(KS_KS)<1,KS_KS*SQRT((n_data-3)/(1-KS_KS^2)),1E+99)');UP('KS_tc','t kritis (m − 2)','=TINV(0.05,n_data-3)');
 sec(wu,q++,'Stasioner: paruh pertama dan kedua',4);UP('ST_h','Jumlah data paruh pertama','=FLOOR(n_data/2,1)','0');
 const RA=`OFFSET('Data hujan'!$C$${r0},0,0,ST_h,1)`,RB=`OFFSET('Data hujan'!$C$${r0},ST_h,0,n_data-ST_h,1)`;
 UP('ST_va','Varian paruh 1',`=VAR(${RA})`,'0.00');UP('ST_vb','Varian paruh 2',`=VAR(${RB})`,'0.00');UP('ST_F','F = varian besar / varian kecil','=MAX(ST_va,ST_vb)/MIN(ST_va,ST_vb)');
 UP('ST_Fc','F kritis (2,5% ekor kanan)','=FINV(0.025,IF(ST_va>=ST_vb,ST_h,n_data-ST_h)-1,IF(ST_va>=ST_vb,n_data-ST_h,ST_h)-1)');
 UP('ST_sp','Simpangan baku gabungan','=SQRT(((ST_h-1)*ST_va+(n_data-ST_h-1)*ST_vb)/(n_data-2))');UP('ST_t','t = (x̄1 − x̄2)/(sp·√(1/n1 + 1/n2))',`=(AVERAGE(${RA})-AVERAGE(${RB}))/(ST_sp*SQRT(1/ST_h+1/(n_data-ST_h)))`);UP('ST_tc','t kritis (5%, n − 2)','=TINV(0.05,n_data-2)');
 sec(wu,q++,'Korelasi serial r1 (Box-Jenkins; Modul 1 BTB 2022 subbab 3.4)',4);UP('R1_serial','r1 = Σ(xᵢ − x̄)(xᵢ₊₁ − x̄)/Σ(xᵢ − x̄)²',`=SUMPRODUCT('Data hujan'!$C$${r0}:$C$${r1-1}-AVERAGE(${RD}),'Data hujan'!$C$${r0+1}:$C$${r1}-AVERAGE(${RD}))/DEVSQ(${RD})`);UP('R1_lo','Batas bawah (−1 − 1,96√(n − 2))/(n − 1)','=(-1-1.96*SQRT(n_data-2))/(n_data-1)');UP('R1_hi','Batas atas (−1 + 1,96√(n − 2))/(n − 1)','=(-1+1.96*SQRT(n_data-2))/(n_data-1)');
 q++;const uh=q;head(wu,uh,1,['Uji','Nilai hitung','Nilai kritis','Kesimpulan'],30);
 [['RAPS: Q/√n','=RAPS_Q/SQRT(n_data)','=RAPS_Qkr','Konsisten','Tidak konsisten',0],['RAPS: R/√n','=RAPS_R/SQRT(n_data)','=RAPS_Rkr','Konsisten','Tidak konsisten',1],['Mann-Kendall: |Z|','=ABS(MK_Z)',1.96,'Tidak ada trend','Ada trend',2],['Spearman: |t|','=ABS(SP_t)','=SP_tc','Tidak ada trend','Ada trend',3],
  ['Uji F varian','=ST_F','=ST_Fc','Stasioner','Tidak stasioner',4],['Uji t rata-rata','=ABS(ST_t)','=ST_tc','Stasioner','Tidak stasioner',5],['Korelasi serial Spearman: |t|','=ABS(KS_t)','=KS_tc','Acak (independen)','Tidak acak',6],['Korelasi serial r1 (batas bawah R1_lo)','=R1_serial','=R1_hi','Acak (independen)','Tidak acak',7]]
  .forEach((x,i)=>{const z=uh+1+i;set(wu,'A'+z,x[0],{b:1});set(wu,'B'+z,x[1],{ok:1,nf:'0.000'});set(wu,'C'+z,x[2],{b:1,nf:'0.000'});set(wu,'D'+z,i===7?`=IF(AND(B${z}>R1_lo,B${z}<C${z}),"${x[3]}","${x[4]}")`:`=IF(B${z}<C${z},"${x[3]}","${x[4]}")`,{b:1,bold:1});NM(wu,'B'+z,'UJ_'+i)});
 set(wu,'A'+(uh+9),'Pembanding aplikasi (nilai hitung)',{mu:1});AP.forEach((r,i)=>set(wu,'A'+(uh+10+i),`=A${uh+1+i}`,{b:1})&&set(wu,'B'+(uh+10+i),r.v,{nf:'0.000',ap:1}));
 // tabel per tahun
 head(wu,3,6,['No','Tahun','R (mm)','Grubbs-Beck','Sk** RAPS','MK: Σ sgn','t kembar','koreksi kembar','peringkat','d² trend','peringkat xᵢ','peringkat xᵢ₊₁','d² serial'],44);
 const X1=`'Data hujan'!$C$${r0}:$C$${r1-1}`,X2=`'Data hujan'!$C$${r0+1}:$C$${r1}`;
 for(let i=0;i<nY;i++){const z=4+i,dr=r0+i,F=`H${z}`;set(wu,'F'+z,i+1,{b:1});set(wu,'G'+z,`='Data hujan'!B${dr}`,{b:1});set(wu,'H'+z,`='Data hujan'!C${dr}`,{b:1,nf:'0.0'});
  set(wu,'I'+z,`=IF(${F}>GB_atas,"pencilan atas",IF(${F}<GB_bawah,"pencilan bawah","-"))`,{b:1});
  set(wu,'J'+z,(i?`=J${z-1}+`:'=')+`(${F}-X_rerata)/RAPS_Dy`,{b:1,nf:'0.000'});
  set(wu,'K'+z,i<nY-1?`=SUMPRODUCT(SIGN('Data hujan'!$C$${dr+1}:$C$${r1}-${F}))`:0,{b:1,nf:'0'});
  set(wu,'L'+z,`=COUNTIF(${RD},${F})`,{b:1,nf:'0'});set(wu,'M'+z,`=(L${z}-1)*(2*L${z}+5)`,{b:1,nf:'0'});
  set(wu,'N'+z,`=RANK(${F},${RD},1)+(COUNTIF(${RD},${F})-1)/2`,{b:1,nf:'0.0'});set(wu,'O'+z,`=(N${z}-F${z})^2`,{b:1,nf:'0.0'});
  if(i<nY-1){set(wu,'P'+z,`=RANK(${F},${X1},1)+(COUNTIF(${X1},${F})-1)/2`,{b:1,nf:'0.0'});set(wu,'Q'+z,`=RANK(H${z+1},${X2},1)+(COUNTIF(${X2},H${z+1})-1)/2`,{b:1,nf:'0.0'});set(wu,'R'+z,`=(P${z}-Q${z})^2`,{b:1,nf:'0.0'})}}
 const ue=3+nY;NM(wu,`J4:J${ue}`,'RAPS_Sk2');NM(wu,`K4:K${ue}`,'MK_si');NM(wu,`M4:M${ue}`,'MK_tie');NM(wu,`O4:O${ue}`,'SP_d2');NM(wu,`R4:R${ue-1}`,'KS_d2');
 graf(wu,5,ue+3,640,300,'RAPS: jumlah kumulatif simpangan hujan maksimum tahunan',{jenis:'batang',sbX:'G3',sbY:'J3',nfY:'0.0',seri:[['J3',`G4:G${ue}`,`J4:J${ue}`,W4[0]]]});
 wu.views=[{state:'frozen',ySplit:3}];

 // ===== 3c. Uji kecocokan =====
 const GOF=[['GEV-Max',3,'gm'],['GEV-Max (L-Moments)',3,'gl'],['GEV-Max (kappa specified)',2,'gkm'],['GEV-Max (kappa specified, L-Moments)',2,'gkl'],['Gumbel',2,'gu'],['Gumbel SNI 2415 (Yn, Sn)',2,'gs'],['Log Pearson III',3,'lp'],['Log Normal',2,'ln'],['Pearson III',3,'p3'],['Log Normal 3 parameter',3,'l3']];
 const GL={gm:'GEV (momen)',gl:'GEV (L-momen)',gkm:'GEV kappa (momen)',gkl:'GEV kappa (L-momen)',gu:'Gumbel',gs:'Gumbel SNI (Yn, Sn)',lp:'Log Pearson III',ln:'Log Normal',p3:'Pearson III',l3:'Log Normal 3 parameter'};
 const cdf=(c,X)=>{const gev=(l,p,k)=>`IF(ABS(${k})>=0.001,IF(1+${k}*(${X}/${l}-${p})<=0,IF(${k}>0,0,1),EXP(0-(1+${k}*(${X}/${l}-${p}))^(-1/${k}))),EXP(-EXP(-${X}/${l}+${p})))`;
  return{gm:gev('GEVm_l','GEVm_p','GEVm_k'),gl:gev('GEVl_l','GEVl_p','GEVl_k'),gkm:`IF(${kok},${gev('GEVkm_l','GEVkm_p','Kappa')},NA())`,gkl:`IF(${kok},${gev('GEVkl_l','GEVkl_p','Kappa')},NA())`,gu:`EXP(-EXP(-${X}/Gum_alfa+Gum_p))`,gs:`EXP(-EXP(-(Yn_SNI+Sn_SNI*(${X}-X_rerata)/X_sd)))`,
   lp:`IF(${X}<=0,0,IF(ABS(LnX_cs)<0.0001,NORMSDIST((LN(${X})-LnX_rerata)/LnX_sd),IF(LnX_cs>0,GAMMADIST(MAX(0,(LN(${X})-LP3_xi)*LP3_la),LP3_k,1,TRUE),1-GAMMADIST(MAX(0,(LP3_xi-LN(${X}))*LP3_la),LP3_k,1,TRUE))))`,ln:`IF(${X}<=0,0,NORMSDIST((LOG10(${X})-LogX_rerata)/LogX_sd))`,
   p3:`IF(ABS(X_cs)<0.0001,NORMSDIST((${X}-X_rerata)/X_sd),IF(X_cs>0,GAMMADIST(MAX(0,(${X}-P3_xi)*P3_la),P3_k,1,TRUE),1-GAMMADIST(MAX(0,(P3_xi-${X})*P3_la),P3_k,1,TRUE)))`,l3:`IF(X_cs>0,IF(${X}<=LN3_a,0,NORMSDIST((LN(${X}-LN3_a)-LN3_my)/LN3_sy)),NA())`}[c]};
 const inv=(c,P)=>{const gi=(l,p,k)=>ginv(l,p,k,P);return{gm:gi('GEVm_l','GEVm_p','GEVm_k'),gl:gi('GEVl_l','GEVl_p','GEVl_k'),gkm:`IF(${kok},${gi('GEVkm_l','GEVkm_p','Kappa')},NA())`,gkl:`IF(${kok},${gi('GEVkl_l','GEVkl_p','Kappa')},NA())`,gu:`Gum_alfa*Gum_p-Gum_alfa*LN(-LN(${P}))`,gs:`X_rerata+(-LN(-LN(${P}))-Yn_SNI)/Sn_SNI*X_sd`,
   lp:`IF(ABS(LnX_cs)<0.0001,EXP(LnX_rerata+LnX_sd*NORMSINV(${P})),IF(LnX_cs>0,EXP(LP3_xi+GAMMAINV(${P},LP3_k,1)/LP3_la),EXP(LP3_xi-GAMMAINV(1-${P},LP3_k,1)/LP3_la)))`,ln:`10^(LogX_rerata+LogX_sd*NORMSINV(${P}))`,
   p3:`IF(ABS(X_cs)<0.0001,X_rerata+X_sd*NORMSINV(${P}),IF(X_cs>0,P3_xi+GAMMAINV(${P},P3_k,1)/P3_la,P3_xi-GAMMAINV(1-${P},P3_k,1)/P3_la))`,l3:`IF(X_cs>0,LN3_a+EXP(LN3_my+LN3_sy*NORMSINV(${P})),NA())`}[c]};
 const wg=wb.addWorksheet('Uji kecocokan');wg.columns=[{width:48},...Array.from({length:24},()=>({width:13}))];
 title(wg,'Uji kecocokan distribusi (α = 5%)','Smirnov-Kolmogorov: Δ maks = maks|F(x) − m/(n+1)|. Chi-kuadrat: K kelas berpeluang sama, χ² = Σ(Of − Ef)²/Ef, DK = K − (P + 1).');
 q=4;const GP=(nm,ket,f,nf)=>{set(wg,'A'+q,ket,{b:1});set(wg,'B'+q,f,{b:1,nf:nf||'0.000'});set(wg,'C'+q,ft('B'+q),{mu:1});wg.mergeCells(`C${q}:J${q}`);if(f.length>80)wg.getCell('C'+q).alignment={horizontal:'fill'};NM(wg,'B'+q,nm);q++};
 GP('K_kelas','Jumlah kelas K = 1 + 3,322·log n (dibulatkan)','=ROUND(1+3.322*LOG10(n_data),0)','0');GP('Ef_kelas','Frekuensi harapan per kelas Ef = n/K','=n_data/K_kelas','0.00');
 GP('D_kritis','Δ kritis Smirnov-Kolmogorov (5%)','=IF(n_data>50,1.36/SQRT(n_data),INDEX(SK_D,MATCH(n_data,SK_n,1))+(INDEX(SK_D,MATCH(n_data,SK_n,1)+1)-INDEX(SK_D,MATCH(n_data,SK_n,1)))*(n_data-INDEX(SK_n,MATCH(n_data,SK_n,1)))/(INDEX(SK_n,MATCH(n_data,SK_n,1)+1)-INDEX(SK_n,MATCH(n_data,SK_n,1))))');
 GP('LP3_xi','Log Pearson III: ξ = ȳ − 2s/Cs (ln R)','=LnX_rerata-2*LnX_sd/LnX_cs','0.0000');
 const gh=q+1;head(wg,gh,1,['Distribusi','P (parameter)','Δ maks','Smirnov-Kolmogorov','χ² hitung','DK','χ² kritis','Chi-kuadrat','Δ maks aplikasi','χ² aplikasi'],44);
 const mt=gh+GOF.length+3;// matriks data terurut
 const ap=(nm)=>((D.uji&&D.uji.gof)||[]).find(r=>r.nm===nm)||{};
 const bh=mt+nY+3,ch=bh+GOF.length+3,sh=ch+GOF.length+3;// batas kelas, jumlah per kelas
 head(wg,mt,1,['m (urut naik)','x(m) mm','P = m/(n+1)',...GOF.map(g=>'F '+GL[g[2]]),...GOF.map(g=>'|Δ| '+GL[g[2]])],58);
 for(let i=0;i<nY;i++){const z=mt+1+i;set(wg,'A'+z,i+1,{b:1});set(wg,'B'+z,`=SMALL(R_maks,A${z})`,{b:1,nf:'0.0'});set(wg,'C'+z,`=A${z}/(n_data+1)`,{b:1,nf:'0.0000'});
  GOF.forEach((g,j)=>{const cF=col(3+j),cD=col(3+GOF.length+j);set(wg,cF+z,'='+cdf(g[2],'$B'+z),{b:1,nf:'0.0000'});set(wg,cD+z,`=ABS(${cF}${z}-$C${z})`,{b:1,nf:'0.0000'})})}
 head(wg,bh,1,['Batas kelas x pada F = j/K',...Array.from({length:11},(_,j)=>'j = '+(j+1))],30);
 head(wg,ch,1,['Jumlah data Of per kelas',...Array.from({length:12},(_,j)=>'kelas '+(j+1))],30);head(wg,sh,1,['Suku (Of − Ef)²/Ef',...Array.from({length:12},(_,j)=>'kelas '+(j+1))],30);
 GOF.forEach((g,i)=>{const zb=bh+1+i,zc=ch+1+i,zs=sh+1+i;set(wg,'A'+zb,GL[g[2]],{b:1});set(wg,'A'+zc,GL[g[2]],{b:1});set(wg,'A'+zs,GL[g[2]],{b:1});for(let j=1;j<=12;j++)set(wg,col(j)+zs,`=IF(${j}<=K_kelas,(${col(j)}${zc}-Ef_kelas)^2/Ef_kelas,0)`,{b:1,nf:'0.000'});
  for(let j=1;j<=11;j++)set(wg,col(j)+zb,`=IF(${j}<K_kelas,${inv(g[2],`${j}/K_kelas`)},"")`,{b:1,nf:'0.00'});
  for(let j=1;j<=12;j++){const lo=j===1?'-1E+99':`${col(j-1)}${zb}`,hi=`IF(${j}>=K_kelas,1E+99,${col(j)}${zb})`;set(wg,col(j)+zc,j===1?`=IF(${j}<=K_kelas,COUNTIFS(R_maks,"<="&${hi}),"")`:`=IF(${j}<=K_kelas,COUNTIFS(R_maks,">"&${lo},R_maks,"<="&${hi}),"")`,{b:1,nf:'0'})}
  const z=gh+1+i,cD=col(3+GOF.length+i),chi=`SUM(B${zs}:M${zs})`;
  set(wg,'A'+z,GL[g[2]],{b:1,bold:1});set(wg,'B'+z,g[1],{b:1});set(wg,'C'+z,`=MAX(${cD}${mt+1}:${cD}${mt+nY})`,{ok:1,nf:'0.0000'});set(wg,'D'+z,`=IF(ISNUMBER(C${z}),IF(C${z}<D_kritis,"Diterima","Ditolak"),"-")`,{b:1,bold:1});
  set(wg,'F'+z,`=K_kelas-B${z}-1`,{b:1,nf:'0'});set(wg,'E'+z,`=IF(F${z}>=1,${chi},"-")`,{b:1,nf:'0.00'});
  set(wg,'G'+z,`=IF(F${z}<1,"-",IF(F${z}<=10,INDEX(CHI_kr,F${z}),F${z}*(1-2/(9*F${z})+1.645*SQRT(2/(9*F${z})))^3))`,{b:1,nf:'0.00'});
  set(wg,'H'+z,`=IF(ISNUMBER(E${z}),IF(E${z}<G${z},"Diterima","Ditolak"),"tidak valid")`,{b:1,bold:1});
  const A=ap(g[0]);set(wg,'I'+z,isFinite(A.dm)?A.dm:null,{nf:'0.0000',ap:1});set(wg,'J'+z,A.chi!=null&&isFinite(A.chi)?A.chi:null,{nf:'0.00',ap:1})});
 // peluang terlampaui bawah: empiris dan teoretis distribusi terpilih
 {const c0=3+2*GOF.length+1,cX=col(c0),nmG=GOF.map(x=>GL[x[2]]);wg.getColumn(c0+1).width=16;head(wg,mt,c0+1,['']);wg.getCell(cX+mt).value={formula:'Metode_hujan',result:lbl(MET,D.met)};
  for(let i=1;i<=nY;i++)set(wg,cX+(mt+i),`=INDEX($D${mt+i}:$${col(2+GOF.length)}${mt+i},MATCH(Metode_hujan,{"${nmG.join('","')}"},0))`,{ok:1,nf:'0.0000'});
  const sy=col(11)+(mt-2);set(wg,sy,'Peluang F(x)',{mu:1});
  graf(wg,11,4,600,Math.min(340,(mt-7)*20),'Peluang empiris dan distribusi terpilih',{jenis:'garis',sbX:'B'+mt,sbY:sy,nfY:'0.0',seri:[[cX+mt,`B${mt+1}:B${mt+nY}`,`${cX}${mt+1}:${cX}${mt+nY}`,W4[0]],['C'+mt,`B${mt+1}:B${mt+nY}`,`C${mt+1}:C${mt+nY}`,'14213D',{titik:1,besar:6}]]})}
 wg.views=[{state:'frozen',ySplit:3}];

 // ===== 4. Hujan jam-jaman =====
 const wh=wb.addWorksheet('Hujan jam-jaman');wh.columns=[{width:8},{width:15},{width:15},{width:15},{width:12},{width:14},{width:13},{width:14},{width:15},{width:13},{width:13},{width:4},{width:52},{width:12},{width:72}];
 title(wh,'Hujan rencana jam-jaman dan hujan efektif (SCS-CN)','Mononobe: I_t = (R24/T)(T/t)^(2/3), kumulatif R_t = R24(t/T)^(1/3); blok disusun Alternating Block Method (terbesar di tengah).');
 q=4;const HP=(nm,ket,f,nf)=>{set(wh,'M'+q,ket,{b:1});set(wh,'N'+q,f,{b:1,nf:nf||'0.000'});set(wh,'O'+q,ft('N'+q),{b:1,mu:1});NM(wh,'N'+q,nm);q++};
 head(wh,3,13,['Besaran','Nilai','Rumus di sel']);
 HP('R24_mm','Hujan harian rencana R24 (mm)','=P24_rencana','0.0');HP('Pola_no','Nomor pola (1–6)','=MATCH(Pola_hujan,Daftar_pola,0)','0');
 HP('Durasi_hujan','Durasi hujan efektif (jam)','=CHOOSE(Pola_no,Td_jam,Td_jam,8,24,Td_jam,Td_jam)','0');HP('T_dasar','T dasar Mononobe (jam)','=IF(Pola_no=2,24,Td_jam)','0');
 HP('c_ABM','Posisi blok terbesar (indeks dari 0)','=FLOOR((Durasi_hujan-1)/2,1)','0');HP('S_retensi','S = 25400/CN − 254, dibatasi AWC bila diisi (mm)','=IF(AWC_mm>0,MIN(25400/CN_pakai-254,AWC_mm),25400/CN_pakai-254)','0.00');HP('Ia_awal','Ia = λ·S (mm)','=Lambda_Ia*S_retensi','0.00');
 HP('P_total','Total hujan (mm)','=SUM(Hujan_jam)','0.00');HP('Pe_total','Total hujan efektif (mm)','=SUM(Pe_jam)','0.00');
 head(wh,16,1,['Jam ke-','Intensitas Mononobe I_t (mm/jam)','Kumulatif R_t (mm)','Blok ΔR_t (mm)','Peringkat blok di jam ini','Hujan jam ke-j P (mm)','Persen (%)','Kumulatif P (mm)','Kumulatif Pe (mm)','Hujan efektif Pe (mm)','Kehilangan (mm)'],58);
 for(const j of jam){const z=16+j,pv=z-1,mono='Pola_no<=2';
  set(wh,'A'+z,j,{b:1,ctr:1});
  set(wh,'B'+z,`=IF(AND(${mono},A${z}<=Durasi_hujan),R24_mm/T_dasar*(T_dasar/A${z})^(2/3),0)`,{b:1,nf:'0.000'});
  set(wh,'C'+z,`=IF(AND(${mono},A${z}<=Durasi_hujan),R24_mm*(A${z}/T_dasar)^(1/3),0)`,{b:1,nf:'0.000'});
  set(wh,'D'+z,j===1?`=C${z}`:`=IF(AND(${mono},A${z}<=Durasi_hujan),C${z}-C${pv},0)`,{b:1,nf:'0.000'});
  set(wh,'E'+z,`=IF(A${z}>Durasi_hujan,"",IF(${mono},IF(A${z}-1=c_ABM,1,IF(A${z}-1<c_ABM,2*(c_ABM-(A${z}-1)),MIN(2*(A${z}-1-c_ABM),Durasi_hujan-1)+1)),A${z}))`,{b:1,nf:'0'});
  set(wh,'F'+z,`=IF(A${z}>Durasi_hujan,0,IF(${mono},INDEX(Blok_dR,E${z}),R24_mm*CHOOSE(Pola_no-2,INDEX(Pola_tani,A${z}),INDEX(Pola_scs2,A${z}),INDEX(Pola_seragam,A${z}),INDEX(Pola_emp,A${z}))))`,{ok:1,nf:'0.000'});
  set(wh,'G'+z,`=IF(P_total>0,F${z}/P_total*100,0)`,{b:1,nf:'0.00'});
  set(wh,'H'+z,j===1?`=F${z}`:`=H${pv}+F${z}`,{b:1,nf:'0.000'});
  set(wh,'I'+z,`=Kedap_pct/100*H${z}+(1-Kedap_pct/100)*IF(H${z}>Ia_awal,(H${z}-Ia_awal)^2/(H${z}-Ia_awal+S_retensi),0)`,{b:1,nf:'0.000'});
  set(wh,'J'+z,j===1?`=I${z}`:`=I${z}-I${pv}`,{ok:1,nf:'0.000'});set(wh,'K'+z,`=F${z}-J${z}`,{b:1,nf:'0.000'})}
 const zJ=16+nJam;[['D','Blok_dR'],['F','Hujan_jam'],['J','Pe_jam'],['H','Kumulatif_jam']].forEach(([c,n])=>NM(wh,`${c}17:${c}${zJ}`,n));
 set(wh,'A'+(zJ+2),'Peringkat 1 = blok terbesar. ABM: blok 1 di jam ke-(c+1), lalu blok genap ke kanan dan ganjil ke kiri. Hujan efektif SCS-CN: Pe = k·P + (1 − k)·(P − Ia)²/(P − Ia + S) untuk P kumulatif > Ia; k = kedap air.',{mu:1});
 set(wh,'B5','Hujan (mm)',{mu:1});graf(wh,0,4,900,235,'Hujan rencana dan hujan efektif tiap jam',{jenis:'batang',sbX:'A16',sbY:'B5',nfY:'0',seri:[['F16','A17:A'+zJ,'F17:F'+zJ,W4[0]],['J16','A17:A'+zJ,'J17:J'+zJ,W4[1]]]});
 wh.views=[{state:'frozen',ySplit:3}];

 // ===== 5. HSS =====
 const ws=wb.addWorksheet('HSS');ws.columns=[{width:52},{width:13},{width:52},{width:3},{width:7},{width:12},{width:12},{width:12},{width:9},{width:12},{width:12},{width:12},{width:12},{width:9},{width:12},{width:12},{width:12},{width:12},{width:12}];
 title(ws,'Hidrograf satuan sintetis (D = 1 jam)','Parameter di kiri, ordinat per jam di kanan. Kolom "mentah" = rumus bentuk HSS; kolom m³/s/mm = setelah dinormalkan agar volume 1 mm.');
 q=4;const SP=(nm,ket,f,nf,ok)=>{set(ws,'A'+q,ket,{b:1});set(ws,'B'+q,f,{nf:nf||'0.000',...(ok?{ap:1}:{b:1})});set(ws,'C'+q,ft('B'+q),{b:1,mu:1});if(String(f).length>58)ws.getCell('C'+q).alignment={horizontal:'fill'};NM(ws,'B'+q,nm);q++};
 const SS=t=>{sec(ws,q++,t,3)};
 const k0=4,kr0=k0+1,kr1=kr0+NK,K=`$E$${kr0}:$E$${kr1}`,RC=c=>`$${c}$${kr0}:$${c}$${kr1}`;
 SS('HSS SCS');SP('Tp_SCS','Tp = D/2 + 0,6·tc (jam)','=0.5+0.6*tc_jam');SP('Qp_SCS','Qp = 0,208·A/Tp (m³/s/mm)','=0.208*A_DAS/Tp_SCS');SP('Tb_SCS','Tb = 2,67·Tp (segitiga) atau 5·Tp (kurvilinier)','=IF(Bentuk_SCS="Segitiga",2.67*Tp_SCS,5*Tp_SCS)');
 SP('tmax_SCS','Batas jam untuk normalisasi','=CEILING(Tb_SCS,1)+1','0');SP('kN_SCS','Faktor normalisasi = 1000A/(3600·Σq)',`=1000*A_DAS/(3600*SUMIFS(${RC('F')},${K},">=1",${K},"<="&tmax_SCS))`,'0.0000');
 SS('HSS Snyder');SP('tplag_Sny','tp = 0,6·tc atau F·Ct·(L·Lc)^n (jam)','=IF(Waktu_tunda_Snyder="Ct",F_Snyder*Ct_Snyder*(L_sungai*Lc_km)^n_Snyder,0.6*tc_jam)');SP('tr_Sny','tr = tp/5,5 (jam)','=tplag_Sny/5.5');SP('tpR_Sny','tpR = tp + 0,25(1 − tr) (D = 1 jam)','=tplag_Sny+0.25*(1-tr_Sny)');
 SP('Qp_Sny','Qp = 0,278·Cp·A/tpR (m³/s/mm)','=0.278*Cp_Snyder*A_DAS/tpR_Sny');SP('Tp_Sny','Tp = tpR + 0,5 (jam)','=tpR_Sny+0.5');SP('Tb_Sny_seg','Tb segitiga = 2000·A/(3600·Qp) (jam)','=2000*A_DAS/(3600*Qp_Sny)');
 SP('Tc_Clark','Clark Tc (jam), dari aplikasi agar sesuai tp dan Cp',D.clk&&isFinite(D.clk.Tc)?D.clk.Tc:'','0.0000',1);vb(ws,'C'+(q-1),'clark');SP('R_Clark','Clark R (jam), dari aplikasi, minimum 0,5',D.clk&&isFinite(D.clk.R)?D.clk.R:'','0.0000',1);
 SP('CA_Clark','Koefisien penelusuran CA = Δt/(R + 0,5Δt)','=1/(R_Clark+0.5)','0.0000');SP('n_Clark','Panjang HSS Clark = Tc + 12R + 10 (jam)','=CEILING(Tc_Clark+12*R_Clark,1)+10','0');
 SP('QpT_Clark','Target puncak Clark = Cp·A/(3,6·tpR) (m³/s/mm)','=Cp_Snyder*A_DAS/(3.6*tpR_Sny)');SP('dQ_Clark','Selisih puncak Clark (%); Ct/Cp diubah: isi ulang Tc, R','=IF(Bentuk_Snyder="HEC-HMS (Clark)",(MAX(HSS_Snyder)/QpT_Clark-1)*100,"")','0.00');
 SP('lam_Sny','λ Alexeyev = 3,6·Qp·Tp/A','=3.6*Qp_Sny*Tp_Sny/A_DAS');SP('a_Sny','a = 1,32λ² + 0,15λ + 0,045','=1.32*lam_Sny^2+0.15*lam_Sny+0.045');
 SP('Tb_Sny','Tb dipakai (jam)',`=IF(Bentuk_Snyder="Segitiga",Tb_Sny_seg,IF(Bentuk_Snyder="HEC-HMS (Clark)",n_Clark,IF(COUNT(${RC('I')})=0,399,MIN(${RC('I')}))))`);SP('tmax_Sny','Batas jam untuk normalisasi','=IF(Bentuk_Snyder="Segitiga",CEILING(Tb_Sny,1)+1,IF(Bentuk_Snyder="HEC-HMS (Clark)",n_Clark,Tb_Sny+1))','0');
 SP('kN_Sny','Faktor normalisasi',`=1000*A_DAS/(3600*SUMIFS(${RC('H')},${K},">=1",${K},"<="&tmax_Sny))`,'0.0000');
 SS('HSS ITB');SP('TL_ITB','TL = Ct·0,81225·L^0,6 (jam)','=ITB_Ct*0.81225*L_sungai^0.6');SP('Tp_ITB','Tp = TL + 0,5 (jam)','=TL_ITB+0.5');SP('AH_ITB','Luas HSS tak berdimensi (lembar ITB luas)',"='ITB luas'!$E$4",'0.00000');
 SP('Qp_ITB','Qp = A/(3,6·Tp·A_HSS) (m³/s/mm)','=A_DAS/(3.6*Tp_ITB*AH_ITB)');SP('Tb_ITB','Tb = tb·Tp (jam)',"='ITB luas'!$E$6*Tp_ITB");SP('tmax_ITB','Batas jam untuk normalisasi','=CEILING(Tb_ITB,1)+1','0');
 SP('kN_ITB','Faktor normalisasi',`=1000*A_DAS/(3600*SUMIFS(${RC('K')},${K},">=1",${K},"<="&tmax_ITB))`,'0.0000');
 SS('HSS Nakayasu');SP('tg_Nak','tg = 0,21L^0,7 (L < 15 km) atau 0,4 + 0,058L','=IF(L_sungai<15,0.21*L_sungai^0.7,0.4+0.058*L_sungai)');SP('Tp_Nak','Tp = tg + 0,8·tr (jam)','=tg_Nak+0.8*Nak_tr');SP('T03_Nak','T0,3 = α·tg (jam)','=Nak_alfa*tg_Nak');
 SP('Qp_Nak','Qp = A/(3,6(0,3Tp + T0,3)) (m³/s/mm)','=A_DAS/(3.6*(0.3*Tp_Nak+T03_Nak))');SP('Tb_Nak','Tb: jam pertama setelah puncak dengan q < 0,5% Qp',`=IF(COUNT(${RC('N')})=0,599,MIN(${RC('N')}))`,'0');
 SP('kN_Nak','Faktor normalisasi',`=1000*A_DAS/(3600*SUMIFS(${RC('M')},${K},">=1",${K},"<="&(Tb_Nak+1)))`,'0.0000');
 head(ws,k0,5,['k (jam)','SCS mentah','SCS (m³/s/mm)','Snyder mentah','cek Tb Snyder','Snyder (m³/s/mm)','ITB mentah','ITB (m³/s/mm)','Nakayasu mentah','cek Tb Nak.','Nakayasu (m³/s/mm)','Clark: luas-waktu A(t)/A','Clark: aliran masuk I','Clark: keluaran O','Clark: HSS mentah'],44);
 // HSS berhenti di batas jam normalisasi seperti di aplikasi; tanpa itu ekor kurva menambah volume di atas 1 mm
 const tri=(k,Qp,Tp,Tb)=>`IF(OR(${k}<=0,${k}>=${Tb}),0,IF(${k}<=${Tp},${Qp}*${k}/${Tp},${Qp}*(${Tb}-${k})/(${Tb}-${Tp})))`;
 for(let k=0;k<=NK;k++){const z=kr0+k,E='E'+z;set(ws,E,k,{b:1,ctr:1});
  const zz=`(${E}/Tp_SCS)`,mi=`MATCH(${zz},SCS_tTp,1)`;
  const ip=(t,q)=>{const m=`MATCH(${zz},${t},1)`;return `Qp_SCS*(INDEX(${q},${m})+(INDEX(${q},${m}+1)-INDEX(${q},${m}))*(${zz}-INDEX(${t},${m}))/(INDEX(${t},${m}+1)-INDEX(${t},${m})))`};
  set(ws,'F'+z,`=IF(Bentuk_SCS="Segitiga",${tri(E,'Qp_SCS','Tp_SCS','Tb_SCS')},IF(OR(${zz}<=0,${zz}>=5),0,IF(Bentuk_SCS="Kurvilinier HEC-HMS",${ip('SCSH_tTp','SCSH_QQp')},${ip('SCS_tTp','SCS_QQp')})))`,{b:1,nf:'0.0000'});
  set(ws,'G'+z,`=F${z}*kN_SCS`,{ok:1,nf:'0.0000'});
  const x=`(${E}/Tp_Sny)`;
  const tc_=`(${E}/Tc_Clark)`;
  set(ws,'P'+z,`=IF(Tc_Clark="","",IF(${E}<=0,0,IF(${E}>=Tc_Clark,1,IF(${tc_}<=0.5,1.414*${tc_}^1.5,1-1.414*(1-${tc_})^1.5))))`,{b:1,nf:'0.00000'});
  set(ws,'Q'+z,k===0?0:`=IF(Tc_Clark="","",CA_Clark*(P${z}-P${z-1})*A_DAS*1000/3600)`,{b:1,nf:'0.0000'});
  set(ws,'R'+z,k===0?0:`=IF(Tc_Clark="","",Q${z}+(1-CA_Clark)*R${z-1})`,{b:1,nf:'0.0000'});
  set(ws,'S'+z,k===0?0:`=IF(Tc_Clark="","",0.5*(R${z}+R${z-1}))`,{b:1,nf:'0.0000'});
  set(ws,'H'+z,`=IF(Bentuk_Snyder="Segitiga",${tri(E,'Qp_Sny','Tp_Sny','Tb_Sny_seg')},IF(Bentuk_Snyder="HEC-HMS (Clark)",IF(${E}<=n_Clark,S${z},0),IF(${E}<=0,0,IF(Bentuk_Snyder="Alexeyev",Qp_Sny*10^(-a_Sny*(1-${x})^2/${x}),Qp_Sny*(${x}*EXP(1-${x}))^X_gamma))))`,{b:1,nf:'0.0000'});
  set(ws,'I'+z,`=IF(AND(${E}>=CEILING(Tp_Sny,1),${E}<400,H${z}<0.005*Qp_Sny),${E},"")`,{b:1,nf:'0'});
  set(ws,'J'+z,`=IF(${E}<=tmax_Sny,H${z}*kN_Sny,0)`,{ok:1,nf:'0.0000'});
  const t=`(${E}/Tp_ITB)`;
  set(ws,'K'+z,`=IF(${E}<=0,0,Qp_ITB*IF(ITB_versi=1,EXP(2-${t}-1/${t})^(ITB_alfa*ITB_Cp),IF(${t}<=1,${t}^ITB_alfa,EXP(1-${t}^(ITB_beta*ITB_Cp)))))`,{b:1,nf:'0.0000'});
  set(ws,'L'+z,`=IF(${E}<=tmax_ITB,K${z}*kN_ITB,0)`,{ok:1,nf:'0.0000'});
  set(ws,'M'+z,`=IF(${E}<=0,0,IF(${E}<=Tp_Nak,Qp_Nak*(${E}/Tp_Nak)^2.4,IF(${E}<=Tp_Nak+T03_Nak,Qp_Nak*0.3^((${E}-Tp_Nak)/T03_Nak),IF(${E}<=Tp_Nak+2.5*T03_Nak,Qp_Nak*0.3^((${E}-Tp_Nak+0.5*T03_Nak)/(1.5*T03_Nak)),Qp_Nak*0.3^((${E}-Tp_Nak+1.5*T03_Nak)/(2*T03_Nak))))))`,{b:1,nf:'0.0000'});
  set(ws,'N'+z,`=IF(AND(${E}>=CEILING(Tp_Nak,1),${E}<600,M${z}<0.005*Qp_Nak),${E},"")`,{b:1,nf:'0'});
  set(ws,'O'+z,`=IF(${E}<=Tb_Nak+1,M${z}*kN_Nak,0)`,{ok:1,nf:'0.0000'})}
 NM(ws,`G${kr0}:G${kr1}`,'HSS_SCS');NM(ws,`J${kr0}:J${kr1}`,'HSS_Snyder');NM(ws,`L${kr0}:L${kr1}`,'HSS_ITB');NM(ws,`O${kr0}:O${kr1}`,'HSS_Nakayasu');
 set(ws,'E3','Debit satuan (m³/s/mm)',{mu:1});graf(ws,0,q+1,800,360,'Hidrograf satuan sintetis 1 jam',{jenis:'garis',minX:0,sbY:'E3',sbX:'E'+k0,nfY:'0',seri:[['G',0],['J',1],['L',2],['O',3]].map(([c,i])=>[c+k0,`E${kr0}:E${kr1}`,`${c}${kr0}:${c}${kr1}`,W4[i]])});
 ws.views=[{state:'frozen',ySplit:k0}];

 // ===== ITB luas (integrasi numerik) =====
 const wi=wb.addWorksheet('ITB luas');wi.columns=[{width:10},{width:14},{width:10},{width:44},{width:14}];
 title(wi,'Luas HSS ITB tak berdimensi','Integrasi trapesium q(t) dari t = 0 sampai 30 dengan Δt = 0,01; tb = t pertama (> 1) dengan q < 0,001.');
 const dt=0.01,ni=3000,i0=4;head(wi,3,1,['t = jam/Tp','q(t)','cek tb']);
 for(let i=1;i<=ni;i++){const z=i0+i-1;set(wi,'A'+z,`=${i}*${dt}`,{nf:'0.00'});set(wi,'B'+z,`=IF(ITB_versi=1,EXP(2-A${z}-1/A${z})^(ITB_alfa*ITB_Cp),IF(A${z}<=1,A${z}^ITB_alfa,EXP(1-A${z}^(ITB_beta*ITB_Cp))))`,{nf:'0.000000'});set(wi,'C'+z,`=IF(AND(A${z}>1,B${z}<0.001),A${z},"")`,{nf:'0.00'})}
 const ie=i0+ni-1;
 set(wi,'D4','A_HSS = Δt·(Σq − q_akhir/2)',{b:1});set(wi,'E4',`=${dt}*(SUM(B${i0}:B${ie})-B${ie}/2)`,{ok:1,nf:'0.00000'});
 set(wi,'D5','tb (t/Tp saat q < 0,001)',{b:1});set(wi,'E5',`=IF(COUNT(C${i0}:C${ie})=0,30,MIN(C${i0}:C${ie}))`,{ok:1,nf:'0.00'});
 // aplikasi mencari tb dengan langkah 0,001; di antara dua baris tabel q dianggap turun eksponensial
 set(wi,'D6','tb teliti (langkah 0,001)',{b:1});{const q0=`INDEX(B${i0}:B${ie},ROUND(E5*100,0)-1)`,q1=`INDEX(B${i0}:B${ie},ROUND(E5*100,0))`;set(wi,'E6',`=IF(E5>=30,30,CEILING(E5-0.01+0.01*LN(${q0}/0.001)/LN(${q0}/${q1}),0.001))`,{ok:1,nf:'0.000'})}
 wi.views=[{state:'frozen',ySplit:3}];

 // ===== 6. Konvolusi =====
 const KV=[['SCS','HSS_SCS'],['Snyder','HSS_Snyder'],['ITB','HSS_ITB'],['Nakayasu','HSS_Nakayasu']];
 const[kZ,kA,kB,kC,kD,kF,kG]=[1,2,3,4,5,7,8].map(k=>col(nJam+k));// kolom sesudah tabel jam hujan (Z, AA, AB, … untuk 24 jam)
 KV.forEach(([nm,hss])=>{const wk=wb.addWorksheet('Konv '+nm,{views:[{state:'frozen',xSplit:2,ySplit:5}]});wk.getColumn(1).width=8;wk.getColumn(2).width=13;for(let i=3;i<=2+nJam;i++)wk.getColumn(i).width=9;
  title(wk,'Konvolusi HSS '+nm,'Sel (t, i) = Pe jam ke-i × ordinat HSS ke-(t − i + 1). Q awal (kolom '+kA+') = Qb + jumlah satu baris; Recession: Qb = Q0·k^(t/24), dan setelah puncak di bawah ambang Q = Q_ambang·k^((t − t_ambang)/24).');
  set(wk,'A3','Jam hujan i',{bold:1});set(wk,'A4','Pe_i (mm)',{bold:1});
  for(const i of jam){const c=col(1+i);set(wk,c+'3',i,{b:1,ctr:1,bold:1});set(wk,c+'4',`=INDEX(Pe_jam,${i})`,{b:1,nf:'0.000'})}
  head(wk,5,1,['t (jam)','Q (m³/s)',...Array.from({length:nJam},(_,i)=>'i = '+(i+1))],30);
  for(let t=0;t<NT;t++){const z=6+t;set(wk,'A'+z,t,{b:1,ctr:1});const e=5+NT;set(wk,kA+z,`=IF(Qb_metode="Recession",Qb_dasar*Qb_k^(A${z}/24),Qb_dasar)+SUM(C${z}:${kZ}${z})`,{b:1,nf:'0.00'});set(wk,kB+z,`=IF(AND(Qb_metode="Recession",A${z}>$${kD}$3,${kA}${z}<=$${kD}$4),1,0)`,{b:1,nf:'0'});set(wk,'B'+z,`=IF(A${z}>=$${kG}$3,$${kD}$4*Qb_k^((A${z}-$${kG}$3)/24),${kA}${z})`,{ok:1,nf:'0.00'});if(t===0){wk.getColumn(nJam+3).width=12;wk.getColumn(nJam+4).width=10;set(wk,kA+'5','Q sebelum ambang',{b:1,bold:1,wrap:1});set(wk,kB+'5','di bawah ambang',{b:1,bold:1,wrap:1});set(wk,kC+'3','jam puncak',{b:1});set(wk,kD+'3',`=MATCH(MAX(${kA}6:${kA}${e}),${kA}6:${kA}${e},0)-1`,{b:1,nf:'0'});set(wk,kC+'4','ambang (m³/s)',{b:1});set(wk,kD+'4',`=Qb_rasio*MAX(${kA}6:${kA}${e})`,{b:1,nf:'0.00'});set(wk,kF+'3','jam mulai surut',{b:1});set(wk,kG+'3',`=IFERROR(MATCH(1,${kB}6:${kB}${e},0)-1,1E+9)`,{b:1,nf:'0'})}
   for(const i of jam){const c=col(1+i);set(wk,c+z,t-i+1>=1?`=IF(${c}$4=0,0,${c}$4*INDEX(${hss},$A${z}-${c}$3+2))`:0,{nf:'0.00'})}}
  NM(wk,`B6:B${5+NT}`,'Q_'+nm)});

 // ===== 7. Hidrograf =====
 const wq=wb.addWorksheet('Hidrograf',{views:[{state:'frozen',ySplit:5}]});wq.columns=[{width:9},{width:14},{width:14},{width:14},{width:14},{width:3},{width:26},{width:12},{width:12},{width:12},{width:12}];
 title(wq,'Hidrograf banjir rencana','Debit per jam dari lembar konvolusi (DAS utuh). Grafik ikut berubah bila isian di Datum diubah.');
 head(wq,5,1,['t (jam)','Q SCS (m³/s)','Q Snyder (m³/s)','Q ITB (m³/s)','Q Nakayasu (m³/s)'],32);
 for(let t=0;t<NT;t++){const z=6+t;set(wq,'A'+z,t,{b:1,ctr:1});KV.forEach(([nm],j)=>set(wq,col(1+j)+z,`=INDEX(Q_${nm},${t+1})`,{b:1,nf:'0.00'}))}
 head(wq,5,7,['Hasil','SCS','Snyder','ITB','Nakayasu'],32);
 set(wq,'G6','Debit puncak Qp (m³/s)',{b:1,bold:1});set(wq,'G7','Jam puncak',{b:1,bold:1});
 KV.forEach(([nm],j)=>{const c=col(7+j);set(wq,c+'6',`=MAX(Q_${nm})`,{ok:1,bold:1,nf:'0.00'});set(wq,c+'7',`=MATCH(${c}6,Q_${nm},0)-1`,{b:1,nf:'0'});NM(wq,c+'6','Qpuncak_'+nm);NM(wq,c+'7','Tpuncak_'+nm)});

 set(wq,'A4','Debit (m³/s)',{mu:1});graf(wq,6,10,680,360,'Hidrograf banjir rencana',{jenis:'garis',minX:0,sbX:'A5',sbY:'A4',nfY:'#,##0',seri:KV.map((k,j)=>[col(1+j)+'5',`A6:A${5+NT}`,`${col(1+j)}6:${col(1+j)}${5+NT}`,W4[j]])});

 // ===== 7a. Semua kala ulang dari model sub-DAS =====
 const BK=SD?SD.isi({wb,set,head,title,sec,col,NM,graf,uji,ft,W4},D):null;

 const alat={wb,set,head,title,sec,col,NM,graf,uji,ft,vb,W4};if(HJ)HJ.isi(alat,D);if(BJ)BJ.isi(alat,D,BK);if(BW)BW.isi(alat,D,BK);if(HB)HB.isi(alat,D,BK);

 // ===== 7b. Debit andalan (F.J. Mock) =====
 const DA_=D.da;
 if(DA_&&HH&&HH.t.length&&DA_.rows.length){
  const wa=wb.addWorksheet('Debit andalan');wa.columns=[{width:46},...Array.from({length:12},()=>({width:9.5})),{width:10},...Array.from({length:23},()=>({width:10}))];
  title(wa,'Ketersediaan air: ET0, F.J. Mock, dan debit andalan','Neraca air bulanan F.J. Mock (Mock, 1973) atau NRECA (lembar NRECA). Data iklim kuning boleh diganti data stasiun BMKG terdekat.');
  q=4;const AP_=(nm,ket,v,nf,o={})=>{set(wa,'A'+q,ket,{b:1});const isF=typeof v==='string'&&v.startsWith('=');set(wa,'B'+q,v,Object.assign({nf:nf||'0.00'},isF?{b:1}:{in:1}));wa.mergeCells(`B${q}:C${q}`);if(o.list)wa.getCell('B'+q).dataValidation={type:'list',formulae:[o.list]};set(wa,'D'+q,o.cat||'',{mu:1});NM(wa,'B'+q,nm);q++};
  const ETL=['Penman-Monteith','Hargreaves','Isian manual'];
  AP_('ET_metode','Metode ET0',ETL[{pm:0,harg:1,man:2}[DA_.et]||0],'@',{list:'"'+ETL.join(',')+'"'});AP_('Lintang','Lintang (°, negatif = selatan)',DA_.lat,'0.000');AP_('Elevasi','Elevasi (m)',DA_.z,'0');
  AP_('Mock_m','Lahan terbuka m (%)',DA_.m,'0');AP_('Mock_i','Koefisien infiltrasi i',DA_.i,'0.00');AP_('Mock_SMC','Kapasitas lengas tanah SMC (mm)',DA_.SMC,'0');AP_('Mock_k','Faktor resesi aliran tanah k',DA_.k,'0.00');
  AP_('Mock_V0','Tampungan air tanah awal V0 (mm)',DA_.V0,'0');AP_('Mock_PF','Faktor limpasan badai PF (%)',DA_.PF,'0');AP_('Q_andal','Keandalan debit andalan (%)',DA_.q,'0');AP_('Model_debit','Model neraca air untuk debit andalan',DA_.mod==='nreca'?'NRECA':'F.J. Mock','@',{list:'"F.J. Mock,NRECA"',cat:'pilih; kolom Q dipakai ikut berubah'});
  const ch=q+1;head(wa,ch,1,['Bulan',...['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']],24);
  const RW=[['T','Suhu rata-rata T (°C)',DA_.T,1],['RH','Kelembapan relatif RH (%)',DA_.RH,1],['u2','Kecepatan angin u₂ (m/s)',DA_.u,1],['nN','Penyinaran n/N (%)',DA_.nN,1],['dT','Tmaks − Tmin (°C)',DA_.dT,1],['ETm','ET0 isian (mm/hari)',DA_.ETm,1],
   ['J','Hari ke-J (tengah bulan)',m=>`=ROUND(30.4*${m}+15,0)`],['phi','φ (radian)',()=>`=Lintang*PI()/180`],['dr','dr = 1 + 0,033cos(2πJ/365)',(m,c)=>`=1+0.033*COS(2*PI()*${c}_J/365)`],['de','δ = 0,409sin(2πJ/365 − 1,39)',(m,c)=>`=0.409*SIN(2*PI()*${c}_J/365-1.39)`],
   ['ws','ωs = acos(−tanφ·tanδ)',(m,c)=>`=ACOS(MAX(-1,MIN(1,-TAN(${c}_phi)*TAN(${c}_de))))`],['Ra','Ra (MJ/m²/hari)',(m,c)=>`=24*60/PI()*0.082*${c}_dr*(${c}_ws*SIN(${c}_phi)*SIN(${c}_de)+COS(${c}_phi)*COS(${c}_de)*SIN(${c}_ws))`],
   ['es','es (kPa)',(m,c)=>`=0.6108*EXP(17.27*${c}_T/(${c}_T+237.3))`],['ea','ea = es·RH/100',(m,c)=>`=${c}_es*${c}_RH/100`],['Dl','Δ (kPa/°C)',(m,c)=>`=4098*${c}_es/(${c}_T+237.3)^2`],['Pa','Tekanan udara P (kPa)',()=>`=101.3*((293-0.0065*Elevasi)/293)^5.26`],
   ['ga','γ = 0,000665P',(m,c)=>`=0.000665*${c}_Pa`],['Rs','Rs = (0,25 + 0,5n/N)Ra',(m,c)=>`=(0.25+0.5*${c}_nN/100)*${c}_Ra`],['Rso','Rso = (0,75 + 2·10⁻⁵z)Ra',(m,c)=>`=(0.75+0.00002*Elevasi)*${c}_Ra`],['Rns','Rns = 0,77Rs',(m,c)=>`=0.77*${c}_Rs`],
   ['Rnl','Rnl',(m,c)=>`=4.903E-09*(${c}_T+273.16)^4*(0.34-0.14*SQRT(${c}_ea))*(1.35*MIN(1,${c}_Rs/${c}_Rso)-0.35)`],['Rn','Rn = Rns − Rnl',(m,c)=>`=${c}_Rns-${c}_Rnl`],
   ['ETpm','ET0 Penman-Monteith (mm/hari)',(m,c)=>`=(0.408*${c}_Dl*${c}_Rn+${c}_ga*900/(${c}_T+273)*${c}_u2*(${c}_es-${c}_ea))/(${c}_Dl+${c}_ga*(1+0.34*${c}_u2))`],['EThg','ET0 Hargreaves (mm/hari)',(m,c)=>`=0.0023*0.408*${c}_Ra*(${c}_T+17.8)*SQRT(MAX(0,${c}_dT))`],
   ['ET0','ET0 dipakai (mm/hari)',(m,c)=>`=CHOOSE(MATCH(ET_metode,{"${ETL.join('","')}"},0),${c}_ETpm,${c}_EThg,${c}_ETm)`]];
  const rowOf={};RW.forEach((r,i)=>rowOf[r[0]]=ch+1+i);
  RW.forEach((r,i)=>{const z=ch+1+i;set(wa,'A'+z,r[1],{b:1,bold:r[0]==='ET0'});for(let m=0;m<12;m++){const c=col(1+m);let v;
    if(Array.isArray(r[2]))v=r[2][m];else{v=r[2](m,'@').replace(/@_([A-Za-z0-9]+)/g,(_,k)=>c+rowOf[k]).replace(/@/g,c)}
    set(wa,c+z,v,Array.isArray(r[2])?{in:1,nf:'0.0'}:(r[0]==='ET0'?{ok:1,nf:'0.00'}:{b:1,nf:'0.000'}))}});
  NM(wa,`B${rowOf.ET0}:M${rowOf.ET0}`,'ET0_bulan');
  // tabel Mock
  const mh=ch+RW.length+3;const MC=['Tahun','Bulan','Hari','P (mm)','n hujan ≥1 mm','ET0 (mm/hari)','Ep (mm)','ΔE (mm)','Ea (mm)','ΔS = P − Ea','SM awal','SM + ΔS','WS (surplus)','SM akhir','I = i·WS','V awal','V akhir','ΔV','BF = I − ΔV','DRO = WS − I','SRO','Ro (mm)','Q (m³/s)','Q dipakai (m³/s)'];
  head(wa,mh,1,MC,44);const m0=mh+1,m1=m0+DA_.rows.length-1;
  DA_.rows.forEach((r,i)=>{const z=m0+i,C=k=>col(MC.indexOf(k))+z,prev=k=>col(MC.indexOf(k))+(z-1);
   set(wa,C('Tahun'),r.y,{b:1});set(wa,C('Bulan'),r.mo+1,{b:1});set(wa,C('Hari'),`=DAY(DATE(${C('Tahun')},${C('Bulan')}+1,0))`,{b:1,nf:'0'});
   set(wa,C('P (mm)'),`=SUMIFS(HH_kor,HH_tahun,${C('Tahun')},HH_bulan,${C('Bulan')})`,{b:1,nf:'0.0'});set(wa,C('n hujan ≥1 mm'),`=COUNTIFS(HH_tahun,${C('Tahun')},HH_bulan,${C('Bulan')},HH_kor,">=1")`,{b:1,nf:'0'});
   set(wa,C('ET0 (mm/hari)'),`=INDEX(ET0_bulan,${C('Bulan')})`,{b:1,nf:'0.00'});set(wa,C('Ep (mm)'),`=${C('ET0 (mm/hari)')}*${C('Hari')}`,{b:1,nf:'0.0'});
   set(wa,C('ΔE (mm)'),`=MAX(0,${C('Ep (mm)')}*(Mock_m/20)*(18-${C('n hujan ≥1 mm')})/100)`,{b:1,nf:'0.0'});set(wa,C('Ea (mm)'),`=${C('Ep (mm)')}-${C('ΔE (mm)')}`,{b:1,nf:'0.0'});
   set(wa,C('ΔS = P − Ea'),`=${C('P (mm)')}-${C('Ea (mm)')}`,{b:1,nf:'0.0'});set(wa,C('SM awal'),i?`=${prev('SM akhir')}`:'=Mock_SMC',{b:1,nf:'0.0'});
   set(wa,C('SM + ΔS'),`=${C('SM awal')}+${C('ΔS = P − Ea')}`,{b:1,nf:'0.0'});set(wa,C('WS (surplus)'),`=MAX(0,${C('SM + ΔS')}-Mock_SMC)`,{b:1,nf:'0.0'});set(wa,C('SM akhir'),`=MIN(Mock_SMC,MAX(0,${C('SM + ΔS')}))`,{b:1,nf:'0.0'});
   set(wa,C('I = i·WS'),`=Mock_i*${C('WS (surplus)')}`,{b:1,nf:'0.0'});set(wa,C('V awal'),i?`=${prev('V akhir')}`:'=Mock_V0',{b:1,nf:'0.0'});set(wa,C('V akhir'),`=Mock_k*${C('V awal')}+0.5*(1+Mock_k)*${C('I = i·WS')}`,{b:1,nf:'0.0'});
   set(wa,C('ΔV'),`=${C('V akhir')}-${C('V awal')}`,{b:1,nf:'0.0'});set(wa,C('BF = I − ΔV'),`=${C('I = i·WS')}-${C('ΔV')}`,{b:1,nf:'0.0'});set(wa,C('DRO = WS − I'),`=${C('WS (surplus)')}-${C('I = i·WS')}`,{b:1,nf:'0.0'});
   set(wa,C('SRO'),`=Mock_PF/100*${C('P (mm)')}`,{b:1,nf:'0.0'});set(wa,C('Ro (mm)'),`=${C('BF = I − ΔV')}+${C('DRO = WS − I')}+${C('SRO')}`,{b:1,nf:'0.0'});
   set(wa,C('Q (m³/s)'),`=${C('Ro (mm)')}*A_DAS*1000/(${C('Hari')}*86400)`,{b:1,nf:'0.000'});set(wa,C('Q dipakai (m³/s)'),`=IF(Model_debit="NRECA",INDEX(NR_Q,${i+1}),${C('Q (m³/s)')})`,{ok:1,nf:'0.000'})});
  const cQ=col(MC.indexOf('Q (m³/s)')),cB=col(MC.indexOf('Bulan'));NM(wa,`${cQ}${m0}:${cQ}${m1}`,'Mock_Q');NM(wa,`${cB}${m0}:${cB}${m1}`,'Mock_bulan');{const cc=k=>col(MC.indexOf(k));NM(wa,`${cc('Q dipakai (m³/s)')}${m0}:${cc('Q dipakai (m³/s)')}${m1}`,'Q_dipakai');NM(wa,`${cc('P (mm)')}${m0}:${cc('P (mm)')}${m1}`,'Mock_P');NM(wa,`${cc('Tahun')}${m0}:${cc('Tahun')}${m1}`,'Mock_tahun');NM(wa,`${cc('Hari')}${m0}:${cc('Hari')}${m1}`,'Mock_hari');NM(wa,`${cc('ET0 (mm/hari)')}${m0}:${cc('ET0 (mm/hari)')}${m1}`,'Mock_ET0')}
  // debit andalan per bulan (Weibull, interpolasi seperti aplikasi)
  const sh2=ch+RW.length+1;// ringkasan di kanan tabel iklim
  const L0=15;head(wa,ch,L0,['Bulan','n tahun','Q rata-rata (m³/s)','Q andalan (m³/s)','Q90 (m³/s)','Q andalan aplikasi','Q90 aplikasi'],36);
  const pct=(p,mo)=>{const n=`COUNTIF(Mock_bulan,${mo})`,m=`(${p})*(${n}+1)`,L=k=>`_xlfn.AGGREGATE(14,6,Q_dipakai/(Mock_bulan=${mo}),${k})`;return `=IF(${m}<=1,${L(1)},IF(${m}>=${n},${L(n)},${L(`INT(${m})`)}+(${L(`INT(${m})+1`)}-${L(`INT(${m})`)})*(${m}-INT(${m}))))`};
  for(let m=1;m<=12;m++){const z=ch+m,c=k=>col(L0-1+k)+z;set(wa,c(0),m,{b:1});set(wa,c(1),`=COUNTIF(Mock_bulan,${m})`,{b:1,nf:'0'});set(wa,c(2),`=AVERAGEIF(Mock_bulan,${m},Q_dipakai)`,{b:1,nf:'0.000'});
   set(wa,c(3),pct('Q_andal/100',m),{ok:1,nf:'0.000'});uji('Debit andalan','bulan '+m,wa,c(3),DA_.Qd[m-1]);set(wa,c(4),pct('0.9',m),{b:1,nf:'0.000'});set(wa,c(5),isFinite(DA_.Qd[m-1])?DA_.Qd[m-1]:null,{ap:1,nf:'0.000'});set(wa,c(6),isFinite(DA_.Q90[m-1])?DA_.Q90[m-1]:null,{ap:1,nf:'0.000'})}
  NM(wa,`${col(L0+2)}${ch+1}:${col(L0+2)}${ch+12}`,'Q_andalan_bulan');
  set(wa,col(L0-1)+(ch+14),'Peluang Weibull: debit diurut menurun, m = p(n + 1), diinterpolasi linear antar urutan (sama dengan aplikasi).',{mu:1});
  graf(wa,L0+8,ch,620,320,'Debit bulanan rata-rata dan debit andalan',{jenis:'batang',sbX:col(L0-1)+ch,nfY:'0.0',seri:[1,2,3].map(k=>[col(L0+k)+ch,`${col(L0-1)}${ch+1}:${col(L0-1)}${ch+12}`,`${col(L0+k)}${ch+1}:${col(L0+k)}${ch+12}`,W4[k-1]])});
  wa.views=[{state:'frozen',xSplit:1}];
  // ----- NRECA -----
  const wn=wb.addWorksheet('NRECA');wn.columns=[{width:52},{width:12},{width:12},...Array.from({length:22},()=>({width:10.5}))];
  title(wn,'Neraca air NRECA (Crawford & Thurin, 1981)','Hujan P dan ET0 diambil dari lembar Debit andalan. Grafik AET/PET dan rasio kelebihan kelengasan didekati rumus tertutup (sama dengan aplikasi).');
  q=4;const NP=(nm,ket,v,nf,cat)=>{set(wn,'A'+q,ket,{b:1});const isF=typeof v==='string'&&v.startsWith('=');set(wn,'B'+q,v,Object.assign({nf:nf||'0.00'},isF?{b:1}:{in:1}));set(wn,'C'+q,cat||'',{mu:1});NM(wn,'B'+q,nm);q++};
  NP('NR_W0','Soil moisture storage W0 (mm)',DA_.W0,'0','lengas tanah awal; lazim dicoba 600 mm');NP('NR_G0','Tampungan air tanah awal (mm)',DA_.G0,'0');NP('NR_PSUB','PSUB (bagian kelebihan ke air tanah)',DA_.psub,'0.00','0,3 kedap – 0,9 porus');
  NP('NR_GWF','GWF (bagian tampungan air tanah yang mengalir)',DA_.gwf,'0.00','0,2 lulus air – 0,8 kedap');NP('NR_Kc','Koefisien reduksi PET (Kc)',DA_.kc,'0.00');
  NP('NR_Ra','Ra = hujan tahunan rata-rata (mm)','='+Array.from({length:12},(_,m)=>`IFERROR(AVERAGEIF(Mock_bulan,${m+1},Mock_P),0)`).join('+'),'0.0','jumlah rata-rata hujan tiap bulan');
  NP('NR_Nominal','Nominal = 100 + 0,2Ra (mm)','=100+0.2*NR_Ra','0.0');
  const NC=['Tahun','Bulan','Hari','P (mm)','PET = ET0·hari·Kc','W awal','Wi = W/Nominal','P/PET','AET/PET','AET (mm)','WB = P − AET','Rasio kelebihan','EM (mm)','ΔW = WB − EM','W akhir','Imbuhan = PSUB·EM','GW awal','GW akhir','Aliran air tanah','GW sisa','Aliran langsung','Total (mm)','Q (m³/s)','Q aplikasi','Selisih'];
  const nh=q+10;head(wn,nh,1,NC,44);const n0=nh+1,n1=n0+DA_.rows.length-1;
  DA_.rows.forEach((r,i)=>{const z=n0+i,C=k=>col(NC.indexOf(k))+z,prev=k=>col(NC.indexOf(k))+(z-1),k=i+1;
   set(wn,C('Tahun'),`=INDEX(Mock_tahun,${k})`,{b:1});set(wn,C('Bulan'),`=INDEX(Mock_bulan,${k})`,{b:1});set(wn,C('Hari'),`=INDEX(Mock_hari,${k})`,{b:1,nf:'0'});set(wn,C('P (mm)'),`=INDEX(Mock_P,${k})`,{b:1,nf:'0.0'});
   set(wn,C('PET = ET0·hari·Kc'),`=INDEX(Mock_ET0,${k})*${C('Hari')}*NR_Kc`,{b:1,nf:'0.0'});set(wn,C('W awal'),i?`=${prev('W akhir')}`:'=NR_W0',{b:1,nf:'0.0'});
   set(wn,C('Wi = W/Nominal'),`=${C('W awal')}/NR_Nominal`,{b:1,nf:'0.000'});set(wn,C('P/PET'),`=IF(${C('PET = ET0·hari·Kc')}>0,${C('P (mm)')}/${C('PET = ET0·hari·Kc')},99)`,{b:1,nf:'0.000'});
   set(wn,C('AET/PET'),`=IF(AND(${C('P/PET')}<1,${C('Wi = W/Nominal')}<2),${C('P/PET')}*(1-0.5*${C('Wi = W/Nominal')})+0.5*${C('Wi = W/Nominal')},1)`,{b:1,nf:'0.000'});
   set(wn,C('AET (mm)'),`=${C('AET/PET')}*${C('PET = ET0·hari·Kc')}`,{b:1,nf:'0.0'});set(wn,C('WB = P − AET'),`=${C('P (mm)')}-${C('AET (mm)')}`,{b:1,nf:'0.0'});
   set(wn,C('Rasio kelebihan'),`=IF(${C('WB = P − AET')}>0,0.5*(1+TANH((${C('Wi = W/Nominal')}-1)/0.52)),0)`,{b:1,nf:'0.000'});
   set(wn,C('EM (mm)'),`=${C('Rasio kelebihan')}*${C('WB = P − AET')}`,{b:1,nf:'0.0'});set(wn,C('ΔW = WB − EM'),`=${C('WB = P − AET')}-${C('EM (mm)')}`,{b:1,nf:'0.0'});
   set(wn,C('W akhir'),`=MAX(0,${C('W awal')}+${C('ΔW = WB − EM')})`,{b:1,nf:'0.0'});set(wn,C('Imbuhan = PSUB·EM'),`=NR_PSUB*${C('EM (mm)')}`,{b:1,nf:'0.0'});
   set(wn,C('GW awal'),i?`=${prev('GW sisa')}`:'=NR_G0',{b:1,nf:'0.0'});set(wn,C('GW akhir'),`=${C('GW awal')}+${C('Imbuhan = PSUB·EM')}`,{b:1,nf:'0.0'});
   set(wn,C('Aliran air tanah'),`=NR_GWF*${C('GW akhir')}`,{b:1,nf:'0.0'});set(wn,C('GW sisa'),`=${C('GW akhir')}-${C('Aliran air tanah')}`,{b:1,nf:'0.0'});
   set(wn,C('Aliran langsung'),`=${C('EM (mm)')}-${C('Imbuhan = PSUB·EM')}`,{b:1,nf:'0.0'});set(wn,C('Total (mm)'),`=${C('Aliran langsung')}+${C('Aliran air tanah')}`,{b:1,nf:'0.0'});
   set(wn,C('Q (m³/s)'),`=${C('Total (mm)')}*A_DAS*1000/(${C('Hari')}*86400)`,{ok:1,nf:'0.000'});set(wn,C('Q aplikasi'),isFinite(r.Qn)?r.Qn:null,{ap:1,nf:'0.000'});set(wn,C('Selisih'),`=IF(ISNUMBER(${C('Q aplikasi')}),${C('Q (m³/s)')}-${C('Q aplikasi')},"")`,{mu:1,nf:'0.0E+00'})});
  {const cq=col(NC.indexOf('Q (m³/s)'));NM(wn,`${cq}${n0}:${cq}${n1}`,'NR_Q')}
  {const cW=col(NC.indexOf('Q (m³/s)')),cM=col(NC.length),cN=col(NC.length+1);head(wn,nh,NC.length+1,['Urutan bulan','Q F.J. Mock (m³/s)']);DA_.rows.forEach((r,i)=>{set(wn,cM+(n0+i),i+1,{b:1});set(wn,cN+(n0+i),`=INDEX(Mock_Q,${i+1})`,{b:1,nf:'0.000'})});
   graf(wn,7,3,900,320,'Debit bulanan NRECA dan F.J. Mock',{jenis:'garis',minX:0,sbX:cM+nh,sbY:cW+nh,nfY:'0',seri:[[cW+nh,`${cM}${n0}:${cM}${n1}`,`${cW}${n0}:${cW}${n1}`,W4[0]],[cN+nh,`${cM}${n0}:${cM}${n1}`,`${cN}${n0}:${cN}${n1}`,W4[1]]]})}
  wn.views=[{state:'frozen',xSplit:1,ySplit:2}];
 }

 // ===== 8. Ringkasan =====
 const wr=wb.addWorksheet('Ringkasan');wr.columns=[{width:60},{width:16},{width:16},{width:12},{width:12}];
 title(wr,'Ringkasan hasil',`${D.nama} · ${lbl(MET,D.met)} · ${D.isPMF?'PMF':'T = '+Tdef+' tahun'}`);
 const L0=D.L_,D2=L0.lump?L0.sd:null,L=D2?Object.assign({},L0,L0.lump):L0,z0=D2?12:4;// rumus Excel = DAS utuh; bila model sub-DAS dipakai, pembandingnya hidrograf DAS utuh aplikasi
 // debit desain tab 5 ditulis paling atas agar tidak tertukar dengan debit DAS utuh dari rumus Excel
 if(D2){head(wr,4,1,['Debit puncak desain (tab 5)','Qp (rumus)','Satuan','Jam puncak','Aplikasi'],30);
  [['SCS',L0.mS,L0.tS],['Snyder',L0.mN,L0.tN],['ITB',L0.mI,L0.tI],['Nakayasu',L0.mK,L0.tK]].forEach((x,i)=>{const z=5+i;set(wr,'A'+z,'HSS '+x[0],{b:1,bold:1});set(wr,'B'+z,BK?BK.Qp(i):x[1],BK?{ok:1,bold:1,nf:'0.00'}:{ap:1,bold:1,nf:'0.00'});set(wr,'C'+z,'m³/s',{b:1});set(wr,'D'+z,BK?BK.jam(i):x[2],BK?{b:1}:{ap:1});set(wr,'E'+z,x[1],{ap:1,nf:'0.00'});if(BK)uji('Debit puncak','Debit desain HSS '+x[0],wr,'B'+z,x[1])});
  set(wr,'A9',`Model ${D2.n} sub-DAS (CN ${D2.cnMin===D2.cnMax?koma(D2.cnMin):koma(D2.cnMin)+'–'+koma(D2.cnMax)}, penelusuran Muskingum), dihitung dengan rumus di lembar Banjir kala ulang. Tabel di bawah dihitung dengan rumus untuk DAS utuh, hanya sebagai pembanding.`,{mu:1,wrap:1});wr.getRow(9).height=32;wr.mergeCells('A9:E9')}
 head(wr,z0,1,[D2?'Pembanding: DAS utuh':'Besaran','Excel (rumus)','Aplikasi','Satuan','Selisih'],30);
 // volume dijumlahkan sepanjang jam yang dihitung aplikasi
 const nV=L.qS?L.qS.length:0,vol=c=>`=SUM(Hidrograf!${c}6:${c}${5+nV})*3600/1000000`,vApp=q=>q?q.reduce((a,b)=>a+b,0)*3600/1e6:NaN;
 const rows=[['Hujan harian rencana R24','=P24_rencana',L.P24,'mm'],['Waktu konsentrasi tc','=tc_jam',L.tc,'jam'],['Abstraksi awal Ia','=Ia_awal',L.Ia,'mm'],['Total hujan efektif','=Pe_total',L.Pe,'mm'],
  ['HSS SCS: Tp','=Tp_SCS',L.TpS,'jam'],['HSS SCS: Qp HSS',`=IF(Bentuk_SCS="Segitiga",Qp_SCS,MAX(HSS_SCS))`,L.QpSe,'m³/s/mm'],['HSS Snyder: Tp','=Tp_Sny',L.TpN,'jam'],['HSS Snyder: Qp HSS',`=IF(Bentuk_Snyder="Segitiga",Qp_Sny,MAX(HSS_Snyder))`,L.QpNe,'m³/s/mm'],
  ['HSS ITB: Tp','=Tp_ITB',L.TpI,'jam'],['HSS ITB: Qp HSS','=MAX(HSS_ITB)',L.QpIe,'m³/s/mm'],['HSS Nakayasu: Tp','=Tp_Nak',L.TpK,'jam'],['HSS Nakayasu: Qp HSS','=MAX(HSS_Nakayasu)',L.QpKe,'m³/s/mm'],
  ['Debit puncak SCS','=Qpuncak_SCS',L.mS,'m³/s',1],['Debit puncak Snyder','=Qpuncak_Snyder',L.mN,'m³/s',1],['Debit puncak ITB','=Qpuncak_ITB',L.mI,'m³/s',1],['Debit puncak Nakayasu','=Qpuncak_Nakayasu',L.mK,'m³/s',1],
  ['Volume SCS',vol('B'),vApp(L.qS),'juta m³'],['Volume Snyder',vol('C'),vApp(L.qN),'juta m³'],['Volume ITB',vol('D'),vApp(L.qI),'juta m³'],['Volume Nakayasu',vol('E'),vApp(L.qK),'juta m³'],
  ['Jam puncak SCS','=Tpuncak_SCS',L.tS,'jam'],['Jam puncak Snyder','=Tpuncak_Snyder',L.tN,'jam'],['Jam puncak ITB','=Tpuncak_ITB',L.tI,'jam'],['Jam puncak Nakayasu','=Tpuncak_Nakayasu',L.tK,'jam']];
 rows.forEach((x,i)=>{const z=z0+1+i;set(wr,'A'+z,x[0],{b:1,bold:x[4]});set(wr,'B'+z,x[1],x[4]?{ok:1,bold:1,nf:'0.00'}:{b:1,nf:'0.000'});set(wr,'C'+z,isFinite(x[2])?x[2]:null,{ap:1,nf:x[4]?'0.00':'0.000'});set(wr,'D'+z,x[3],{b:1});if(!/^Jam/.test(x[0]))uji(/^Vol/.test(x[0])?'Volume hidrograf':/^Debit/.test(x[0])?'Debit puncak':'Hujan efektif dan HSS',x[0],wr,'B'+z,x[2]);
  set(wr,'E'+z,`=IF(ISNUMBER(C${z}),IF(C${z}=0,B${z}-C${z},(B${z}-C${z})/C${z}),"")`,{b:1,nf:'0.00%'})});
 set(wr,'A'+(z0+2+rows.length),'Kolom Aplikasi adalah nilai saat diekspor. Bila isian diubah, kolom Excel berubah sedangkan kolom Aplikasi tetap. Selisih sangat kecil (< 0,01%) bisa muncul karena luas HSS ITB diintegrasi dengan Δt = 0,01.',{mu:1,wrap:1});
 wr.getRow(z0+2+rows.length).height=44;wr.mergeCells(`A${z0+2+rows.length}:E${z0+2+rows.length}`);

 // hujan rencana final dan kesimpulan kualitas; kalimatnya ikut berubah sesuai hasil hitungan
 {let z=z0+rows.length+4;graf(wr,6,4,560,340,'Debit puncak tiap HSS (DAS utuh, rumus Excel dan aplikasi)',{jenis:'batang',nfY:'#,##0',seri:[['B'+z0,`A${z0+13}:A${z0+16}`,`B${z0+13}:B${z0+16}`,W4[0]],['C'+z0,`A${z0+13}:A${z0+16}`,`C${z0+13}:C${z0+16}`,'8A94A6']]});
  sec(wr,z++,'Distribusi terpilih dan hujan rencana (sebelum ARF)',5);set(wr,'A'+z,'Distribusi terpilih',{b:1,bold:1});set(wr,'B'+z,'=Metode_hujan',{ok:1});z++;
  head(wr,z++,1,['Kala ulang (tahun)','Hujan rencana (mm)']);D.T.forEach((T,i)=>{set(wr,'A'+z,`=INDEX(Frek_T,${i+1})`,{b:1,nf:'General'});set(wr,'B'+z,`=INDEX(RT_terpilih,${i+1})`,{ok:1,nf:'0.0'});z++});
  z++;sec(wr,z++,'Kesimpulan kualitas analisa',5);const K0=z,MG=(c)=>`=IFERROR(INDEX('Uji kecocokan'!$${c}$${gh+1}:$${c}$${gh+GOF.length},MATCH(Metode_hujan,'Uji kecocokan'!$A$${gh+1}:$A$${gh+GOF.length},0)),"-")`,UD=`'Uji data'!$D$${uh+1}:$D$${uh+8}`;
  [['Uji Smirnov-Kolmogorov distribusi terpilih',MG('D')],['Uji Chi-kuadrat distribusi terpilih',MG('H')],['Jumlah pencilan Grubbs-Beck','=GB_jml'],['Uji konsistensi, trend, stasioner, dan acak yang lolos (dari 8)',`=COUNTIF(${UD},"Konsisten")+COUNTIF(${UD},"Tidak ada trend")+COUNTIF(${UD},"Stasioner")+COUNTIF(${UD},"Acak (independen)")`],['Jumlah tahun data','=n_data']]
   .forEach(([a,b])=>{set(wr,'A'+z,a,{b:1,wrap:1});set(wr,'B'+z,b,{b:1});z++});
  set(wr,'A'+z,`="Kesimpulan: "&IF(B${K0}="Diterima","distribusi "&Metode_hujan&" dapat dipakai (lolos Smirnov-Kolmogorov"&IF(B${K0+1}="Diterima"," dan Chi-kuadrat)",IF(B${K0+1}="Ditolak",", tetapi ditolak Chi-kuadrat)","; Chi-kuadrat tidak valid)")),"distribusi "&Metode_hujan&" tidak lolos Smirnov-Kolmogorov, pertimbangkan distribusi lain")&". "&IF(AND(B${K0+2}=0,B${K0+3}=8),"Data hujan lolos semua uji.","Data hujan perlu dicermati: "&B${K0+2}&" pencilan, "&(8-B${K0+3})&" uji tidak lolos.")&IF(B${K0+4}<20," Panjang data kurang dari 20 tahun: [data perlu dilengkapi].","")`,{ok:1,bold:1,wrap:1});
  wr.mergeCells(`A${z}:E${z}`);wr.getRow(z).height=52}

 // ===== Pemeriksaan: koreksi otomatis, uji hujan wilayah, selang kepercayaan, daftar cek, batas DAS otomatis =====
 const CK=D.cek||{};{const wc=wb.addWorksheet('Pemeriksaan');wc.columns=[{width:44},...Array.from({length:17},()=>({width:12.5}))];
  title(wc,'Pemeriksaan analisa','Peringkat dihitung dengan rumus: 1 + banyaknya kandidat yang lebih baik pada ukuran itu (nilai sama berbagi peringkat), lalu dijumlahkan; jumlah terkecil dipilih.');let r=4;
  sec(wc,r,'Uji otomatis sebelum berkas diunduh',18);wb.uji={daftar:UJI,baris:r+1};r+=11;
  const rk=(c,r0,r1,arah,z)=>{const g=`${c}$${r0}:${c}$${r1}`;return `=IF(ISNUMBER(${c}${z}),1+SUMPRODUCT(ISNUMBER(${g})*(${g}${arah==='↑'?'>':'<'}${c}${z}${arah==='↑'?'+':'-'}0.000000000001)),${r1-r0+1})`};
  if(CK.gen){const G=CK.gen,n=G.rows.length,r0=r+2,r1=r0+n-1;sec(wc,r,'A. Pemilihan metode koreksi bias otomatis (uji silang dua lipatan, tab 2)',18);
   const ab=G.uk.map(u=>/\|·\|/.test(u.arah));
   head(wc,r+1,1,['Kandidat',...G.uk.map(u=>u.t),'|PBIAS| (%)','|Bias P99| (%)','|Bias maks. tahunan| (%)',...G.uk.map(u=>'Peringkat '+u.t.split(' (')[0]),'Jumlah peringkat','Aplikasi'],58);
   G.rows.forEach((c,i)=>{const z=r0+i;set(wc,'A'+z,c.nm,{b:1});c.v.forEach((x,j)=>set(wc,col(1+j)+z,isFinite(x)?x:null,{b:1,nf:j===0?'0.00000':j===2?'0.000':'0.00'}));
    [1,4,5].forEach((j,k)=>set(wc,col(7+k)+z,`=IF(ISNUMBER(${col(1+j)}${z}),ABS(${col(1+j)}${z}),"")`,{b:1,nf:'0.00'}));
    const src=[1,7,3,4,8,9];G.uk.forEach((u,j)=>set(wc,col(10+j)+z,rk(col(src[j]),r0,r1,u.arah.startsWith('↑')?'↑':'↓',z),{b:1,nf:'0'}));
    set(wc,col(16)+z,`=SUM(${col(10)}${z}:${col(15)}${z})`,{ok:1,nf:'0'});set(wc,col(17)+z,c.sc,{b:1,nf:'0'})});
   set(wc,'A'+(r1+1),'Metode terpilih (jumlah peringkat terkecil)',{bold:1});set(wc,'B'+(r1+1),`=INDEX(A${r0}:A${r1},MATCH(MIN(${col(16)}${r0}:${col(16)}${r1}),${col(16)}${r0}:${col(16)}${r1},0))`,{ok:1});set(wc,'F'+(r1+1),'Aplikasi:',{mu:1});set(wc,'G'+(r1+1),G.best,{b:1});
   set(wc,'A'+(r1+2),'Bila jumlah peringkat sama, aplikasi memilih galat sebaran (kolom B) terkecil. Ukuran yang tidak dapat dihitung diberi peringkat terburuk.',{mu:1});r=r1+4}
  if(CK.hw){const H=CK.hw;sec(wc,r,'B. Uji metode hujan wilayah (tab 3)',18);head(wc,r+1,1,['Metode','Rata-rata maks. tahunan (mm)','R100 (mm)','Selisih maks. tahunan (%)','Selisih R100 (%)','RMSE harian (mm)'],44);
   H.A.forEach((a,i)=>{const z=r+2+i;set(wc,'A'+z,a.nm+(a.ref?' (acuan)':''),{b:1});[a.mu,a.r100,a.ref?null:a.bm,a.ref?null:a.br,a.ref?null:a.rmse].forEach((x,j)=>set(wc,col(1+j)+z,isFinite(x)?x:null,{b:1,nf:'0.00'}))});
   r=r+3+H.A.length;const n=H.B.length,r0=r+1,r1=r0+n-1;head(wc,r,1,['Tinggalkan-satu-titik','RMSE harian (mm) ↓','KGE ↑','|Bias maks. tahunan| (%) ↓','Peringkat RMSE','Peringkat KGE','Peringkat bias','Jumlah peringkat','Aplikasi'],44);
   H.B.forEach((b,i)=>{const z=r0+i;set(wc,'A'+z,b.nm,{b:1});[b.rmse,b.kge,b.bam].forEach((x,j)=>set(wc,col(1+j)+z,isFinite(x)?x:null,{b:1,nf:j===1?'0.000':'0.00'}));
    ['↓','↑','↓'].forEach((a,j)=>set(wc,col(4+j)+z,rk(col(1+j),r0,r1,a,z),{b:1,nf:'0'}));set(wc,'H'+z,`=SUM(E${z}:G${z})`,{ok:1,nf:'0'});set(wc,'I'+z,b.sc,{b:1,nf:'0'})});
   const z=r1+1;set(wc,'A'+z,'Cakupan sel GPM terkecil di sub-DAS aktif',{b:1});set(wc,'B'+z,H.covMin,{in:1,nf:'0.0%'});
   set(wc,'A'+(z+1),'Metode terpilih',{bold:1});set(wc,'B'+(z+1),`=IF(B${z}>=0.95,"Sel grid GPM",INDEX(A${r0}:A${r1},MATCH(MIN(H${r0}:H${r1}),H${r0}:H${r1},0)))`,{ok:1});set(wc,'F'+(z+1),'Aplikasi:',{mu:1});set(wc,'G'+(z+1),H.pilih,{b:1});
   set(wc,'A'+(z+2),'Metode yang dipakai analisis',{b:1});set(wc,'B'+(z+2),H.bobot?H.dipakai:'Rata-rata aritmetik (bobot belum dipakai)',{b:1});
   set(wc,'A'+(z+3),'Aturan: sel grid bila cakupan ≥ 95% di setiap sub-DAS aktif (rata-rata luas eksak untuk data grid); bila tidak, metode titik dengan jumlah peringkat terkecil.',{mu:1});r=z+5}
  if(CK.ci){const C=CK.ci;sec(wc,r,`C. Selang kepercayaan ${C.lv}% hujan rencana (bootstrap ${C.B||''} sampel), ${C.dist}`,18);head(wc,r+1,1,['Kala ulang (tahun)','Hujan rencana (mm)','Batas bawah (mm)','Batas atas (mm)','Lebar relatif'],30);
   C.T.forEach((t,i)=>{const z=r+2+i;set(wc,'A'+z,t,{b:1});set(wc,'B'+z,isFinite(C.est[i])?C.est[i]:null,{b:1,nf:'0.0'});set(wc,'C'+z,isFinite(C.lo[i])?C.lo[i]:null,{b:1,nf:'0.0'});set(wc,'D'+z,isFinite(C.hi[i])?C.hi[i]:null,{b:1,nf:'0.0'});set(wc,'E'+z,`=IF(AND(ISNUMBER(B${z}),B${z}>0),(D${z}-C${z})/B${z},"")`,{ok:1,nf:'0.0%'})});
   set(wc,'A'+(r+2+C.T.length),'Batas dari persentil sampel bootstrap (nilai dari aplikasi, bukan rumus, karena pengambilan ulang acak). Pita yang sama tampil di Kurva frekuensi.',{mu:1});vb(wc,'A'+(r+3+C.T.length),'selang');r=r+5+C.T.length}
  if(CK.del){const L=CK.del;sec(wc,r,'D. Batas DAS otomatis dari titik outlet (tab 3)',18);
   [['Sumber DEM',L.src],['Outlet (lintang, bujur)',L.lat.toFixed(5)+', '+L.lon.toFixed(5)],['Ukuran sel (m)',L.sel],['Jumlah sel',L.n],['Luas DAS D8 (km²)',L.A],['Ketidakpastian luas akibat ukuran sel',L.uA],['Panjang aliran terpanjang (km)',L.L],['Elevasi outlet (m)',L.zo],['Elevasi tertinggi (m)',L.zmx],['Kemiringan aliran terpanjang (m/m)',L.S],['Luas batas DAS saat ini (km²)',L.Al],['Kesamaan bentuk (IoU)',L.iou]].forEach(([a,b],i)=>{const z=r+1+i;set(wc,'A'+z,a,{b:1});set(wc,'B'+z,b==null||(typeof b==='number'&&!isFinite(b))?'-':b,{b:1,nf:/Ketidakpastian/.test(a)?'0.0%':/IoU|Kemiringan/.test(a)?'0.0000':'0.00'})});
   const z=r+13;set(wc,'A'+z,'Selisih luas terhadap batas saat ini',{b:1});set(wc,'B'+z,`=IF(ISNUMBER(B${r+11}),B${r+5}/B${r+11}-1,"-")`,{ok:1,nf:'0.0%'});
   head(wc,z+2,1,['Pemeriksaan','Status','Hasil'],22);L.mutu.forEach((m,i)=>{const y=z+3+i;set(wc,'A'+y,m.t,{b:1});set(wc,'B'+y,({ok:'OK',periksa:'PERIKSA',salah:'SALAH'})[m.s]||m.s,{b:1});set(wc,'C'+y,m.v,{b:1});wc.mergeCells(`C${y}:R${y}`)});r=z+5+L.mutu.length}
  if(CK.cn){const K=CK.cn,n=K.rows.length,r0=r+3,r1=r0+n-1;sec(wc,r,'E. CN otomatis dari data global (tab 3)',18);
   set(wc,'A'+(r+1),'Tutupan lahan: '+K.src+' ('+K.lis+'). Kelompok tanah: '+K.soil+'.',{mu:1});
   head(wc,r+2,1,['Tutupan lahan (data)','Padanan tabel CN','Kelompok tanah (data)','HSG','Luas (km²)','CN AMC II','CN × luas'].concat(K.slope?['CN terkoreksi lereng','CN terkoreksi × luas']:[]),30);
   K.rows.forEach((o,i)=>{const z=r0+i;set(wc,'A'+z,o.l,{b:1});set(wc,'B'+z,o.lab,{b:1});set(wc,'C'+z,o.h,{b:1});set(wc,'D'+z,o.hsg,{b:1});set(wc,'E'+z,o.a,{in:1,nf:'0.0000'});set(wc,'F'+z,o.cn,{in:1,nf:'0'});set(wc,'G'+z,`=E${z}*F${z}`,{ok:1,nf:'0.00'});
    if(K.slope){set(wc,'H'+z,o.cns,{in:1,nf:'0.0'});set(wc,'I'+z,`=E${z}*H${z}`,{ok:1,nf:'0.00'})}});
   const z=r1+1;set(wc,'A'+z,'CN AMC II tertimbang luas = Σ(CN·A)/ΣA',{bold:1});set(wc,'B'+z,`=SUMPRODUCT(E${r0}:E${r1},F${r0}:F${r1})/SUM(E${r0}:E${r1})`,{ok:1,nf:'0.00'});set(wc,'F'+z,'Aplikasi:',{mu:1});set(wc,'G'+z,K.cn,{b:1,nf:'0.00'});
   let y=z+1;if(K.slope){set(wc,'A'+y,'CN AMC II terkoreksi lereng (tertimbang)',{bold:1});set(wc,'B'+y,`=SUMPRODUCT(E${r0}:E${r1},H${r0}:H${r1})/SUM(E${r0}:E${r1})`,{ok:1,nf:'0.00'});set(wc,'F'+y,'Aplikasi:',{mu:1});set(wc,'G'+y,K.cns,{b:1,nf:'0.00'});y++}
   const c2='B'+(K.slope?y-1:z);set(wc,'A'+y,'CN AMC I = 4,2·CN/(10 − 0,058·CN)',{b:1});set(wc,'B'+y,`=4.2*${c2}/(10-0.058*${c2})`,{ok:1,nf:'0.00'});
   set(wc,'A'+(y+1),'CN AMC III = 23·CN/(10 + 0,13·CN)',{b:1});set(wc,'B'+(y+1),`=MIN(100,23*${c2}/(10+0.13*${c2}))`,{ok:1,nf:'0.00'});
   set(wc,'A'+(y+2),'Luas dan CN tiap kombinasi dari aplikasi (tumpang susun raster); ubah sel kuning untuk mencoba padanan lain.',{mu:1});r=y+4}
  if(CK.sl){const S=CK.sl,x=S.x,n=x.length,N=S.rows.length;sec(wc,r,'F. Statistik lanjutan hujan rencana (tab 4): Anderson-Darling, PPCC, L-moment, ML, MGBT',18);
   set(wc,'A'+(r+1),'Parameter dari aplikasi (L-moment Hosking dan Wallis 1997; ML Nelder-Mead). A², r PPCC, dan R dihitung ulang dengan rumus dari parameter itu. Nilai p dari bootstrap parametrik '+S.B+' sampel (aplikasi, acak). Layak = p AD ≥ 0,05 dan p PPCC ≥ 0,05.',{mu:1});
   const s0=r+3,s1=s0+N-1,hr=s1+3,h0=hr+1,h1=h0+n-1,PL={gum:0.44,gev:0.44,ln:0.375,ln3:0.375,p3:0.40,lp3:0.40},AR={gum:'ξ; α',gev:'ξ; α; κ (Hosking)',p3:'μ; σ; γ',lp3:'μ; σ; γ (ln X)',ln:'μ; σ (ln X)',ln3:'c; μ; σ (ln(X − c))'};
   head(wc,r+2,1,['Distribusi (penaksiran)','Parameter 1','Parameter 2','Parameter 3','Arti parameter','A² (rumus)','A² aplikasi','r PPCC (rumus)','r aplikasi','p AD (aplikasi)','p PPCC (aplikasi)','R'+S.T+' (rumus, mm)','R'+S.T+' aplikasi (mm)','Layak'],44);
   const p3F=(X,a,b,c)=>`IF(ABS(${c})<0.0001,NORMSDIST((${X}-${a})/${b}),IF(${c}>0,IF(${X}<=${a}-2*${b}/${c},0,GAMMADIST((${X}-(${a}-2*${b}/${c}))/(${b}*${c}/2),4/${c}^2,1,TRUE)),IF(${X}>=${a}-2*${b}/${c},1,1-GAMMADIST(((${a}-2*${b}/${c})-${X})/(${b}*ABS(${c})/2),4/${c}^2,1,TRUE))))`;
   const p3Q=(q,a,b,c)=>`IF(ABS(${c})<0.0001,${a}+${b}*NORMSINV(${q}),IF(${c}>0,(${a}-2*${b}/${c})+(${b}*${c}/2)*GAMMAINV(${q},4/${c}^2,1),(${a}-2*${b}/${c})-(${b}*ABS(${c})/2)*GAMMAINV(1-${q},4/${c}^2,1)))`;
   const CDFX={gum:(X,a,b)=>`EXP(0-EXP(0-(${X}-${a})/${b}))`,gev:(X,a,b,c)=>`IF(ABS(${c})<0.0000001,EXP(0-EXP(0-(${X}-${a})/${b})),IF(1-${c}*(${X}-${a})/${b}<=0,IF(${c}>0,1,0),EXP(0-(1-${c}*(${X}-${a})/${b})^(1/${c}))))`,
    p3:p3F,lp3:(X,a,b,c)=>p3F(`LN(${X})`,a,b,c),ln:(X,a,b)=>`NORMSDIST((LN(${X})-${a})/${b})`,ln3:(X,a,b,c)=>`IF(${X}<=${a},0,NORMSDIST((LN(${X}-${a})-${b})/${c}))`};
   const QX={gum:(q,a,b)=>`${a}-${b}*LN(0-LN(${q}))`,gev:(q,a,b,c)=>`IF(ABS(${c})<0.0000001,${a}-${b}*LN(0-LN(${q})),${a}+${b}*(1-(0-LN(${q}))^${c})/${c})`,p3:p3Q,lp3:(q,a,b,c)=>`EXP(${p3Q(q,a,b,c)})`,ln:(q,a,b)=>`EXP(${a}+${b}*NORMSINV(${q}))`,ln3:(q,a,b,c)=>`${a}+EXP(${b}+${c}*NORMSINV(${q}))`};
   head(wc,hr,1,['i','x₍ᵢ₎ terurut (mm)'],44);
   for(let i=0;i<n;i++){set(wc,'A'+(h0+i),i+1,{b:1,nf:'0'});set(wc,'B'+(h0+i),x[i],{in:1,nf:'0.00'})}
   S.rows.forEach((o,k)=>{const z=s0+k,c0=2+3*k,cF=col(c0),cR=col(c0+1),cQ=col(c0+2),pr=['B','C','D'].map(c=>'$'+c+'$'+z);
    set(wc,'A'+z,o.nm+(o.pil?' (dipilih)':''),{b:1});
    if(!o.P){set(wc,'E'+z,o.why||'tidak dapat ditaksir',{b:1});set(wc,'N'+z,'Tidak',{b:1});return}
    o.P.forEach((v,i)=>set(wc,col(1+i)+z,v,{in:1,nf:'0.00000'}));set(wc,'E'+z,AR[o.d]+(o.why?' · '+o.why:''),{b:1});
    head(wc,hr,c0+1,['F(x₍ᵢ₎) '+o.nm,'F(x₍ₙ₊₁₋ᵢ₎)','Q(pᵢ) '+o.nm],44);
    for(let i=0;i<n;i++){const y=h0+i;set(wc,col(c0+1)+y,`=MIN(MAX(${CDFX[o.d](`$B${y}`,...pr)},1E-12),1-1E-12)`,{b:1,nf:'0.000000'});
     set(wc,col(c0+2)+y,`=INDEX($${col(c0+1)}$${h0}:$${col(c0+1)}$${h1},${n}+1-$A${y})`,{b:1,nf:'0.000000'});
     set(wc,col(c0+3)+y,`=${QX[o.d](`(($A${y}-${PL[o.d]})/(${n}+1-2*${PL[o.d]}))`,...pr)}`,{b:1,nf:'0.00'})}
    const F1=`${col(c0+1)}${h0}:${col(c0+1)}${h1}`,F2=`${col(c0+2)}${h0}:${col(c0+2)}${h1}`,Q1=`${col(c0+3)}${h0}:${col(c0+3)}${h1}`;
    set(wc,'F'+z,`=-${n}-SUMPRODUCT((2*A${h0}:A${h1}-1)*(LN(${F1})+LN(1-${F2})))/${n}`,{ok:1,nf:'0.000'});set(wc,'G'+z,isFinite(o.A2)?o.A2:null,{b:1,nf:'0.000'});
    set(wc,'H'+z,`=CORREL(B${h0}:B${h1},${Q1})`,{ok:1,nf:'0.0000'});set(wc,'I'+z,isFinite(o.r)?o.r:null,{b:1,nf:'0.0000'});
    set(wc,'J'+z,isFinite(o.pA)?o.pA:null,{b:1,nf:'0.000'});set(wc,'K'+z,isFinite(o.pR)?o.pR:null,{b:1,nf:'0.000'});
    set(wc,'L'+z,`=${QX[o.d](String(1-1/S.T),...pr)}`,{ok:1,nf:'0.0'});set(wc,'M'+z,isFinite(o.q)?o.q:null,{b:1,nf:'0.0'});
    set(wc,'N'+z,`=IF(AND(ISNUMBER(J${z}),ISNUMBER(K${z})),IF(AND(J${z}>=0.05,K${z}>=0.05),"Ya","Tidak"),"Tidak")`,{ok:1})});
   set(wc,'A'+(s1+1),'Jumlah peringkat A² dan PPCC terkecil (aplikasi): '+(S.best||'tidak ada yang layak')+'. Metode dipakai di tab 4: '+S.dipakai+'. Posisi plot PPCC: Gringorten (Gumbel, GEV), Blom (Log Normal, LN3), Cunnane (Pearson III, LP3).',{mu:1});
   r=h1+2;
   if(S.mg){const M=S.mg,K=M.p.length,m0=r+2,m1=m0+K-1,pos=x.every(v=>v>0);sec(wc,r,'MGBT: uji pencilan bawah berganda (Bulletin 17C)',18);
    head(wc,r+1,1,['k','Tahun','X₍ₖ₎ (mm)','log X₍ₖ₎','ω_k (rumus)','p (aplikasi, Monte Carlo)','Hasil'],44);
    for(let k=1;k<=K;k++){const z=m0+k-1;set(wc,'A'+z,k,{b:1,nf:'0'});set(wc,'B'+z,M.yr[k-1],{b:1,nf:'0'});set(wc,'C'+z,`=B${h0+k-1}`,{b:1,nf:'0.00'});
     if(pos){set(wc,'D'+z,`=LOG10(C${z})`,{b:1,nf:'0.0000'});set(wc,'E'+z,`=(D${z}-SUMPRODUCT(LOG10(B${h0+k}:B${h1}))/${n-k})/SQRT(SUMPRODUCT((LOG10(B${h0+k}:B${h1})-SUMPRODUCT(LOG10(B${h0+k}:B${h1}))/${n-k})^2)/${n-k-1})`,{ok:1,nf:'0.000'})}
     set(wc,'F'+z,M.p[k-1],{b:1,nf:'0.0000'});set(wc,'G'+z,`=IF(A${z}<=$B$${m1+3},"Pencilan bawah","Bukan pencilan")`,{ok:1})}
    set(wc,'A'+(m1+1),'Sapuan keluar: k terbesar dengan p < 0,005',{b:1});set(wc,'B'+(m1+1),`=SUMPRODUCT(MAX((F${m0}:F${m1}<0.005)*A${m0}:A${m1}))`,{ok:1,nf:'0'});
    set(wc,'A'+(m1+2),'Sapuan masuk: jumlah k berurutan dari 1 dengan p < 0,10',{b:1});set(wc,'B'+(m1+2),`=IF(COUNTIF(F${m0}:F${m1},">=0.1")=0,${K},MATCH(1,INDEX((F${m0}:F${m1}>=0.1)*1,0),0)-1)`,{ok:1,nf:'0'});
    set(wc,'A'+(m1+3),'Jumlah pencilan bawah = MAX(keluar, masuk)',{bold:1});set(wc,'B'+(m1+3),`=MAX(B${m1+1},B${m1+2})`,{ok:1,nf:'0'});set(wc,'F'+(m1+3),'Aplikasi:',{mu:1});set(wc,'G'+(m1+3),M.m,{b:1,nf:'0'});
    set(wc,'A'+(m1+4),'ω_k = (log X₍ₖ₎ − rata-rata log data di atasnya)/simpangan baku log data di atasnya (Cohn dkk., 2013). Nilai p dari simulasi Monte Carlo '+S.MC+' sampel normal baku (aplikasi). Semua data tetap dipakai di hujan rencana.',{mu:1});r=m1+6}}
  if(CK.pb){const P=CK.pb,t1=r+2,t2=r+3;sec(wc,r,'G. Pembanding software lain (tab 6)',18);
   set(wc,'A'+(r+1),'Selisih = pembanding / aplikasi − 1. Ubah sel kuning batas toleransi; kolom Hasil ikut berubah. Angka aplikasi tidak diubah.',{mu:1});
   set(wc,'A'+t1,'Batas Layak, |selisih| ≤',{b:1});set(wc,'B'+t1,P.tol.a/100,{in:1,nf:'0.0%'});set(wc,'A'+t2,'Batas Perlu dicek, |selisih| ≤',{b:1});set(wc,'B'+t2,P.tol.b/100,{in:1,nf:'0.0%'});
   let z=r+5;if(P.rows.length){head(wc,z,1,['Sumber dan besaran','Kala ulang','Aplikasi','Pembanding','Selisih','Hasil'],30);
    P.rows.forEach((o,i)=>{const y=z+1+i;set(wc,'A'+y,o.src,{b:1});set(wc,'B'+y,o.T,{b:1});set(wc,'C'+y,isFinite(o.a)?o.a:'-',{b:1,nf:'0.0'});set(wc,'D'+y,isFinite(o.b)?o.b:'-',{in:1,nf:'0.0'});
     set(wc,'E'+y,`=IF(AND(ISNUMBER(C${y}),ISNUMBER(D${y}),C${y}<>0),D${y}/C${y}-1,"-")`,{ok:1,nf:'0.0%'});set(wc,'F'+y,`=IF(ISNUMBER(E${y}),IF(ABS(E${y})<=$B$${t1},"Layak",IF(ABS(E${y})<=$B$${t2},"Perlu dicek","Tidak layak")),"-")`,{ok:1})});z+=P.rows.length+2}
   if(P.hid.length){head(wc,z,1,['Hidrograf','Qp aplikasi (m³/s)','Qp pembanding (m³/s)','Jam puncak aplikasi','Jam puncak pembanding','Volume aplikasi (juta m³)','Volume pembanding (juta m³)','NSE','PBIAS'],30);
    P.hid.forEach((o,i)=>{const y=z+1+i;set(wc,'A'+y,o.src,{b:1});[o.qa,o.qb,o.ta,o.tb,o.va,o.vb,o.nse,o.pb/100].forEach((v,j)=>set(wc,col(1+j)+y,isFinite(v)?v:'-',{b:1,nf:j===6?'0.000':j===7?'0.0%':j===2||j===3?'0.00':'0.0'}))});
    set(wc,'A'+(z+2+P.hid.length),'NSE dan PBIAS dihitung aplikasi pada jam bulat (Moriasi dkk., 2007: NSE > 0,75 dan |PBIAS| < 10% sangat baik).',{mu:1});z+=P.hid.length+4}
   r=z+1}
  if(CK.dc){sec(wc,r,'H. Daftar pemeriksaan analisis (tab Export)',18);head(wc,r+1,1,['Butir','Status','Hasil'],22);CK.dc.forEach((b,i)=>{const z=r+2+i;set(wc,'A'+z,b.t,{b:1});set(wc,'B'+z,({ok:'OK',periksa:'PERIKSA',salah:'SALAH',info:'INFO'})[b.s]||b.s,{b:1});set(wc,'C'+z,b.v,{b:1});wc.mergeCells(`C${z}:R${z}`)})}}
 // angka tanpa rumus di lembar Pemeriksaan berasal dari aplikasi: abu-abu
 {const w=wb.getWorksheet('Pemeriksaan');if(w)w.eachRow(r=>r.eachCell((c,k)=>{if(k>1&&typeof c.value==='number'&&!(c.fill&&c.fill.fgColor)&&c.border){c.fill=fill(C.ap)}}))}
 // lembar menurut langkah analisa; warna tab = kelompok langkah
 const KEL=[['Data dasar','2F5D9B',[['Datum','']]],
  ['Hujan','5B8DB8',[['Hujan wilayah','Bobot tiap titik hujan dan hujan wilayah terbesar tiap tahun.'],['Hujan harian','Hujan wilayah GPM harian, faktor koreksi, dan hujan terkoreksi.'],['Koreksi bias','Pasangan hujan stasiun dan GPM, rasio, koefisien bulanan, faktor per interval.'],['Data hujan','Hujan harian maksimum tahunan, statistik, dan L-moment.'],['Uji data','Pencilan Grubbs-Beck, RAPS, Mann-Kendall, Spearman, uji F, uji t, korelasi serial.'],['Uji homogenitas','Titik perubahan rata-rata menurut Pettitt dan SNHT.']]],
  ['Hujan rencana','2A8C82',[['Frekuensi','Hujan rencana tiap kala ulang untuk 10 distribusi, dengan kurva frekuensi.'],['Uji kecocokan','Smirnov-Kolmogorov dan Chi-kuadrat untuk tiap distribusi.'],['PMP Hershfield','PMP hujan wilayah, titik GPM, dan stasiun, lengkap dengan koreksi pencilan dan panjang data.'],['ARF','Faktor reduksi luas tiap kala ulang menurut tujuh cara.'],['IDF','Intensitas hujan tiap durasi dan kala ulang, dengan rumus Talbot, Sherman, dan Ishiguro.'],['Rasional','Debit puncak metode Rasional tiap kala ulang.'],['Hujan jam-jaman','Hujan rencana per jam (Mononobe + ABM atau pola) dan hujan efektif SCS-CN.']]],
  ['Banjir','7C6BB0',[['HSS','Hidrograf satuan sintetis 1 jam: SCS, Snyder, ITB, Nakayasu.'],['Konv SCS','Konvolusi: hujan efektif jam ke-i × ordinat HSS SCS, dijumlah per jam.'],['Konv Snyder','Konvolusi HSS Snyder.'],['Konv ITB','Konvolusi HSS ITB.'],['Konv Nakayasu','Konvolusi HSS Nakayasu.'],['Hidrograf','Debit banjir rencana per jam untuk keempat HSS, dengan grafik.']]],
  ['Semua kala ulang','B0713A',[['Banjir kala ulang','Debit puncak dan hidrograf semua kala ulang sampai PMF untuk keempat HSS, dengan grafik.'],['Rincian sub-DAS','Sumbangan debit tiap sub-DAS untuk HSS dan kala ulang yang dipilih.'],['Sub-DAS','Parameter tiap sub-DAS: luas, panjang, kemiringan, CN, tc, dan jarak alur.'],['Pe kala ulang','Hujan efektif tiap jam untuk semua kala ulang.'],['Sub SCS','HSS SCS tiap sub-DAS dan penelusuran Muskingum ke titik tinjau.'],['Sub Snyder','HSS Snyder tiap sub-DAS dan penelusuran Muskingum.'],['Sub ITB','HSS ITB tiap sub-DAS dan penelusuran Muskingum.'],['Sub Nakayasu','HSS Nakayasu tiap sub-DAS dan penelusuran Muskingum.'],['Q sebelum ambang','Debit sebelum batas surut aliran dasar.']]],
  ['Hujan 24, 48, 72 jam','A0522D',[['Skenario 24-72 jam','Hujan rencana, debit puncak, dan hidrograf hujan 24, 48, dan 72 jam untuk semua kala ulang.'],['Rincian 24-72 jam','Hujan dan resapan tiap hari, urutan hari, tiap kejadian tercatat, dan kepekaan untuk satu kala ulang.'],['Hujan maks 2 hari','Hujan maksimum tahunan 2 hari berturut-turut.'],['Frekuensi 2 hari','Hujan rencana 2 hari untuk 10 distribusi.'],['Hujan maks 3 hari','Hujan maksimum tahunan 3 hari berturut-turut.'],['Frekuensi 3 hari','Hujan rencana 3 hari untuk 10 distribusi.'],['PMP 48-72 jam','Taksiran PMP Hershfield untuk hujan 48 dan 72 jam.'],['Pe 48 jam','Hujan efektif tiap jam untuk hujan 48 jam.'],['Pe 72 jam','Hujan efektif tiap jam untuk hujan 72 jam.'],['Q 24-72 jam','Debit tiap jam untuk hujan 24, 48, dan 72 jam.']]],
  ['Pembanding banjir','9A5B87',[['Kehilangan hujan','Hujan efektif indeks φ, Horton, dan Green-Ampt terhadap SCS-CN, beserta debit puncaknya.'],['Pasangan metode','SCS-CN + HSS SCS terhadap Green-Ampt + HSS Snyder untuk semua kala ulang.'],['Green-Ampt','Infiltrasi Green-Ampt tiap menit untuk semua kala ulang.'],['Creager','Kewajaran debit puncak terhadap kurva Creager C20 sampai C150.'],['Gama I','HSS Gama I dan debit puncaknya untuk semua kala ulang.'],['GIUH','Ct dan Cp dari bentuk jaringan sungai.'],['Kalibrasi','Debit dan muka air hitungan terhadap kejadian tercatat, dengan NSE, RSR, KGE, dan PBIAS.'],['Validasi','Kejadian kedua diuji dengan parameter hasil kalibrasi.']]],
  ['Waduk','2F7F79',[['Waduk','Data waduk, debit masuk dan keluar, muka air, dan tinggi jagaan tiap kala ulang.'],['Banjir desain','Banjir desain dan tinggi jagaan menurut SNI 3432:2020.'],['Telusur waduk','Penelusuran waduk tiap jam untuk semua kala ulang.'],['Banjir fraksi PMP','Banjir dari 0,5 dan 0,75 hujan PMP.']]],
  ['Ketersediaan air','4A7F96',[['Debit andalan','ET0, neraca air F.J. Mock, dan debit andalan per bulan.'],['NRECA','Neraca air NRECA, pembanding F.J. Mock.']]],
  ['Hasil','3B8255',[['Pemeriksaan','Pemilihan koreksi dan hujan wilayah, selang kepercayaan, statistik lanjutan, pembanding, daftar cek.'],['Ringkasan','Hasil utama, hujan rencana final, pembanding dengan aplikasi, dan kesimpulan.']]],
  ['Lampiran','8A94A6',[['ITB luas','Integrasi numerik luas HSS ITB.'],['Tabel waduk','Tabel bantu muka air, tampungan, dan debit keluar waduk.'],['Tabel','Tabel bantu: kurva tak berdimensi SCS, pola hujan, dan nilai kritis.'],['Kode VB','Kode untuk angka hasil iterasi dan simulasi acak.'],['Penjelasan rumus','Penjelasan AI untuk rumus yang dipilih di aplikasi.']]]];
 VB.isi(alat,vb);if(root.HidroExcelRumus)root.HidroExcelRumus.isi({wb,set,head,title,ft},D.pj);// lembar Penjelasan rumus
 const kosong=[['Gama I','Gama I (SF, SN, JN, D, WF, RUA)'],['GIUH','GIUH (jaringan sungai)'],['Waduk','Waduk (lengkung kapasitas dan pelimpah)'],['Banjir desain','Banjir desain (tinggi bendungan)'],['Kalibrasi','Kalibrasi (kejadian tercatat)']].filter(x=>!wb.getWorksheet(x[0])).map(x=>x[1]);
 // sisi kanan Datum: daftar isi bertautan, arti warna, catatan
 const tautan=(ws,a,tuju,teks)=>{const c=ws.getCell(a);c.value={formula:`HYPERLINK("#'${tuju}'!A1","${teks}")`,result:teks};c.font={name:'Calibri',underline:true,color:{argb:C.hd}}},judulKanan=(r,t)=>{for(const k of ['G','H','I'])wp.getCell(k+r).fill=fill(C.sub);wp.getCell('G'+r).value=t;wp.getCell('G'+r).font={name:'Calibri',bold:true,color:{argb:C.hd},size:12}};
 {let z=4;judulKanan(z++,'Daftar isi');
  KEL.forEach(([kel,w,L])=>L.forEach(([nm,ket],i)=>{const x=wb.getWorksheet(nm);if(!x)return;x.properties.tabColor={argb:'FF'+w};if(nm==='Datum')return;set(wp,'G'+z,i?'':kel,{b:1,bold:1});tautan(wp,'H'+z,nm,nm);wp.getCell('H'+z).border=box;set(wp,'I'+z,ket,{b:1});z++}));
  z++;judulKanan(z++,'Arti warna sel');
  [[C.hd,'Biru','Judul tabel dan judul bagian.'],[C.in,'Kuning','Isian dan data mentah. Boleh diubah.'],[null,'Putih','Rumus. Klik selnya untuk melihat rumus, atau baca kolom "Rumus di sel".'],[C.ok,'Hijau','Hasil utama (rumus).'],[C.ap,'Abu-abu','Angka dari aplikasi saat diekspor, sebagai pembanding atau hasil simulasi. Tidak ikut berubah.']]
   .forEach(([w,a,b])=>{const c=wp.getCell('G'+z);c.value=a;c.border=box;c.font={name:'Calibri',bold:true,color:{argb:w===C.hd?'FFFFFFFF':C.ink}};if(w)c.fill=fill(w);set(wp,'H'+z,b);z++});
  z++;judulKanan(z++,'Catatan');
  ['Rumus memakai nama sel (misalnya A_DAS, CN_pakai, Tp_SCS) agar mudah dibaca. Daftarnya ada di menu Rumus > Pengelola Nama.','Bila angka masih kosong saat berkas dibuka, ketuk Aktifkan Pengeditan agar Excel menghitung.','Judul grafik, legenda, dan judul sumbu mengambil isi sel. Ubah selnya untuk mengganti teksnya.','Excel berbahasa Indonesia memakai titik koma (;) sebagai pemisah rumus; Excel menyesuaikannya sendiri.','Menambah tahun data: sisipkan baris di tengah tabel Data hujan (bukan di bawahnya) agar rentang rumus ikut melebar.','k GEV (momen) dicari dengan iterasi. Bila data berubah, pakai Data > Analisis Bagaimana-Jika > Pencarian Tujuan: buat sel "selisih" = 0 dengan mengubah k, atau pakai kode di lembar Kode VB.',...(kosong.length?['Tidak dibuat karena isiannya di aplikasi masih kosong: '+kosong.join(', ')+'.']:[]),'Langkah waktu 1 jam. HSS kurvilinier, Alexeyev, gamma, ITB, dan Nakayasu dinormalkan agar volumenya tepat 1 mm.']
   .forEach((t,i)=>{const a=wp.getCell('G'+z),b=wp.getCell('H'+z);a.value=i+1;a.alignment={horizontal:'right',vertical:'top'};b.value=t;z++});
  wp.getCell('A3').value={formula:`HYPERLINK("#'Datum'!G4","Daftar isi, arti warna, dan catatan →")`,result:'Daftar isi, arti warna, dan catatan →'};wp.getCell('A3').font={name:'Calibri',underline:true,color:{argb:C.hd}};wp.views=[{state:'frozen',ySplit:3}]}
 // tautan kembali, garis kisi, dan pengaturan cetak yang sama di semua lembar
 wb.worksheets.forEach(w=>{if(w.name!=='Datum'){const a=w.getCell('A3').value==null?'A3':'A2';if(a==='A2'&&w.getCell('A2').value){w.getCell('C2').value=w.getCell('A2').value;w.getCell('C2').font=w.getCell('A2').font}tautan(w,a,'Datum','← Datum')}
  w.views=(w.views&&w.views.length?w.views:[{}]).map(v=>Object.assign({},v,{showGridLines:false}));
  Object.assign(w.pageSetup,{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.4,right:.4,top:.5,bottom:.6,header:.3,footer:.3}});w.headerFooter={oddFooter:'&L&8 '+String(D.nama).replace(/&/g,'&&')+'&C&8&A&R&8Halaman &P dari &N'}});
 const urut=KEL.flatMap(k=>k[2].map(x=>x[0]));
 urut.forEach((n,i)=>{const w=wb.getWorksheet(n);if(w)w.orderNo=i});
 wb.grafik=GRAFIK;wb.gaya={set,head};return wb}

// ---------- uji sebelum terbit ----------
// Semua rumus dihitung oleh excel-hitung.js, lalu dibandingkan dengan aplikasi. Batas 0,1% sama dengan tools/audit/cek_excel.js:
// di atasnya beda bisa mengubah keputusan. #N/A yang memang ditulis rumus (distribusi tidak berlaku) bukan galat.
const UJI_BARIS=20,BATAS=1e-3,KELOMPOK=['Hujan wilayah','Hujan maksimum tahunan','Uji homogenitas','Hujan rencana','PMP dan ARF','IDF dan Rasional','Hujan efektif dan HSS','Debit puncak','Skenario 48 dan 72 jam','Volume hidrograf','Kehilangan hujan','HSS pembanding','Waduk','Kalibrasi','Debit andalan'];
async function ujiExcel(wb,lapor){const h=await root.HidroExcelHitung.hitung(wb,lapor),{daftar,baris}=wb.uji,{set,head}=wb.gaya,wc=wb.getWorksheet('Pemeriksaan');
 const kel=KELOMPOK.map(nama=>{const L=daftar.filter(u=>u.kel===nama).map(u=>{const e=wb.getWorksheet(u.lembar).getCell(u.sel).result;return Object.assign({e},u,{beda:typeof e!=='number'?Infinity:Math.abs(e-u.v)<1e-9?0:Math.abs(e-u.v)/Math.max(Math.abs(u.v),1e-6)})});
  return{nama,n:L.length,maks:L.reduce((a,x)=>Math.max(a,x.beda),0),buruk:L.filter(x=>!(x.beda<=BATAS))}}).filter(k=>k.n);
 const H={n:h.n,galat:h.galat,kel,maks:kel.reduce((a,k)=>Math.max(a,k.maks),0),lolos:!h.galat.length&&kel.every(k=>!k.buruk.length)};
 head(wc,baris,1,['Yang diuji','Jumlah','Selisih terbesar','Hasil'],30);
 [['Rumus dihitung ulang tanpa galat',h.n,h.galat.length?h.galat.length+' galat':'0 galat',!h.galat.length],...kel.map(k=>[k.nama+' (Excel terhadap aplikasi)',k.n,k.maks,!k.buruk.length])]
  .forEach((x,i)=>{const z=baris+1+i;set(wc,'A'+z,x[0],{b:1});set(wc,'B'+z,x[1],{ap:1,nf:'#,##0'});set(wc,'C'+z,x[2],{ap:1,nf:'0.0000%'});set(wc,'D'+z,x[3]?'Lolos':'Tidak lolos',{ap:1,bold:1})});
 set(wc,'A'+(baris+UJI_BARIS-3),'Diuji aplikasi pada '+new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+'. Batas lolos: selisih paling besar 0,1%. Angka di tabel ini tidak ikut berubah bila isian diubah.',{mu:1});return H}

function namaBerkas(D){const t=new Date(),p=n=>String(n).padStart(2,'0'),tg=`${t.getFullYear()}-${p(t.getMonth()+1)}-${p(t.getDate())}`;
 const nm=String(D.nama||'Pekerjaan').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'Pekerjaan';return `excel_analisa-Hidrologi_${nm}_${tg}.xlsx`}

let muat=null;const lib=()=>muat||(muat=new Promise((ok,no)=>{if(root.ExcelJS)return ok(root.ExcelJS);const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=()=>root.ExcelJS?ok(root.ExcelJS):no(new Error('pustaka Excel tidak terbaca'));s.onerror=()=>{muat=null;no(new Error('pustaka Excel gagal dimuat'))};document.head.append(s)}));
// lapor(tahap, 0..1): tahap 'susun', 'hitung', 'tulis', 'padat'; bagian tiap tahap menurut waktu terukur di HP lambat (CPU 6x).
// Berkas yang tidak lolos uji tidak diserahkan ke simpan().
const TAHAP={susun:[0,.2],hitung:[.2,.55],tulis:[.55,.8],padat:[.8,1]};
// menyusun dan menguji buku kerja tanpa menulis berkas; dipakai ekspor() dan penjelasan rumus (excel-rumus.js)
async function siapkan(lapor){const maju=(t,x)=>{if(lapor)lapor(t,TAHAP[t][0]+(TAHAP[t][1]-TAHAP[t][0])*x)},jeda=()=>new Promise(r=>setTimeout(r,30));
 maju('susun',0);const X=await lib();await jeda();
 // uji statistik lanjutan dan uji hujan wilayah dihitung di sini bila kartunya belum pernah dibuka: bagian terlama di HP, jadi bertahap
 const SL=root.HidroSL,HW=root.HidroHW;if(SL&&!SL.get()){SL.siapTahap();for(let x;(x=SL.kemajuan())!=null;){maju('susun',x*.6);await jeda()}}
 maju('susun',.6);await jeda();if(HW)HW.siap();maju('susun',.85);await jeda();const D=data();const wb=build(X,D);maju('hitung',0);await jeda();
 const uji=await ujiExcel(wb,x=>maju('hitung',x));return{D,wb,uji}}
async function ekspor(simpan,lapor){const maju=(t,x)=>{if(lapor)lapor(t,TAHAP[t][0]+(TAHAP[t][1]-TAHAP[t][0])*x)},{D,wb,uji}=await siapkan(lapor);if(!uji.lolos)return{nama:null,uji};
 const buf=await root.HidroGrafikExcel.tulis(wb,wb.grafik,maju);await simpan(namaBerkas(D),new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));return{nama:namaBerkas(D),uji,lewat:wb.penjelasanLewat||0}}
const api={lib,data,build,ujiExcel,namaBerkas,siapkan,TAHAP,ekspor,MET,POLA};root.HidroExcel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
