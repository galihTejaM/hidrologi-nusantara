// Plotting peta (tab 10): tata letak cetak A4 dan A3. Lembar digambar dalam satuan mm A4; A3 adalah lembar yang sama, diperbesar.
// Hanya deklarasi fungsi; dimuat sebelum inti.js sehingga sama dengan hoisting di inti.js. Status (let/const) dan
// perintah saat-buka tetap di inti.js dengan urutan asli.
function plFileName(){const P=PG.pl,das=fnSafe(P.das||'DAS'),v=PG.iv==='date'?'Hujan-harian_'+(PG.date||'tanggal'):PG.iv==='mean'?'Rata-rata-maks-tahunan':fnSafe(ML[pgDist()])+'_T'+String(PG.T);return HidroTemaPeta.berkas()?`${das}_${HidroTemaPeta.berkas()}`:`${das}_${v}_${YR[0]}-${YR[1]}`}function plDims(){const P=PG.pl,a=P.paper==='A3'?[420,297]:[297,210];return P.ori==='L'?{W:a[0],H:a[1]}:{W:a[1],H:a[0]}}
// Huruf SVG bersatuan mm dinaikkan 10x lalu dikecilkan dengan scale(.1): WebView Android memaksa font-size < 8 menjadi 8,
// sehingga huruf 2–3 mm membesar dan baris legenda bertumpuk.
function hurufAman(g){return g.replace(/<text ([^>]*?)>/g,(m,a)=>{const n=k=>{const q=a.match(new RegExp('(?:^| )'+k+'="([^"]*)"'));return q?q[1]:''},fs=+n('font-size');if(!fs||fs>=8)return m;
 const t=n('transform'),sw=n('stroke-width'),x=+n('x')||0,y=+n('y')||0;let b=a.replace(/(^| )(x|y|font-size|transform|stroke-width)="[^"]*"/g,'').trim();
 return `<text transform="${t?t+' ':''}translate(${+x.toFixed(2)},${+y.toFixed(2)}) scale(.1)" font-size="${+(fs*10).toFixed(2)}"${sw?` stroke-width="${+(sw*10).toFixed(2)}"`:''} ${b}>`})}
// lembar dalam mm A4: bingkai peta (fx, fy, fw, fh), panel keterangan (px, py, pw, ph), k = pembesaran ke kertas sebenarnya
function plGeom(){const L=PG.pl.ori==='L',W=L?297:210,H=L?210:297,m=7,k=plDims().W/W;
 if(L){const pw=79,px=W-m-pw;return{W,H,m,L,k,fx:m+9,fy:m+4.5,fw:px-2.5-(m+9),fh:159.5,px:px+3.5,py:m+3,pw:pw-7,ph:H-2*m-6,sx:m+9,sy:H-m-22,sw:px-2.5-(m+9)}}
 return{W,H,m,L,k,fx:m+9,fy:27,fw:W-2*m-13.5,fh:144,px:m+5,py:180,pw:W-2*m-10,ph:H-m-22-180,sx:m+5,sy:H-m-19,sw:W-2*m-10}}
// teks lembar diterjemahkan sebelum diukur dan dipotong per baris; huruf Mandarin dan Jepang dihitung selebar dua huruf Latin
const plTr=t=>window.HidroI18nDom&&HidroI18nDom.tr(String(t))||String(t),CJK=/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/g,plLebar=(t,fs)=>(t.length+(t.match(CJK)||[]).length)*fs*.5;
function wrapT(t,w,fs){const out=[];let cur='';(String(t).match(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]\s*|[^\s\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+\s*/g)||[]).forEach(x=>{if(cur&&plLebar((cur+x).trimEnd(),fs)>w){out.push(cur.trimEnd());cur=x}else cur+=x});if(cur.trim())out.push(cur.trimEnd());return out}
const plSub=()=>HidroTemaPeta.subjudul()||(PG.iv==='date'?plTr('Hujan harian')+' '+PG.date:PG.iv==='mean'?plTr('Rata-rata hujan maksimum tahunan'):plTr(`Hujan rencana ${PG.T} tahun`)+', '+plTr(ML[pgDist()]));
// nomor titik GPM di peta: angka di akhir namanya bila unik, selain itu nomor urut
function plNomor(P){const a=P.map(q=>(String(q.name).match(/(\d{1,3})\s*$/)||[])[1]);return a.every(Boolean)&&new Set(a).size===a.length?a.map(v=>String(+v)):P.map((_,i)=>String(i+1))}
// isi legenda: l = garis, d = titik, r = kotak, g = gradasi, h = judul kelompok, c = daftar kelas, u = kelas beserta luasnya; y = lapisannya
function plLegend(C){const it=[],H=PG.hide,pb=PG.plBase;
 if(!H.das&&PG.polys.length)it.push({k:'l',y:'das',c:'#111827',w:.9,t:'Batas DAS'});if(!H.sub&&PG.polys.length>1)it.push({k:'l',y:'sub',c:SBW,w:.5,t:`Batas sub-DAS (${PG.polys.length})`});
 if(PG.rivers.length&&!H.riv){it.push({k:'l',y:'riv',c:'#075985',w:.95,t:'Sungai utama'},{k:'l',y:'riv',c:'#0ea5e9',w:.45,t:'Anak sungai'},{k:'d',y:'riv',c:'#dc2626',t:'Outlet'},{k:'d',y:'riv',c:'#7c3aed',t:'Hulu sungai utama'},{k:'d',y:'riv',c:'#f59e0b',t:'½ panjang sungai'});if(PG.polys.length)it.push({k:'d',y:'riv',c:'#111827',t:'Titik berat DAS'})}
 if(C.P.length&&!H.gpm)it.push({k:'r',y:'gpm',c:CDP[0],o:.3,d:1,t:'Sel GPM IMERG'});if(PG.method=='thiessen'&&C.P.length&&!H.thi)it.push({k:'r',y:'thi',c:CDP[2],o:.38,d:1,t:'Poligon Thiessen'});
 if(PG.method=='grid'&&C.P.length&&PG.polys.length&&!H.pct)it.push({k:'t',y:'pct',t:'% luas sub-DAS di sel'});
 if(pb&&pb.jenis!=='polos'&&PG.luar!=='warna'&&PG.polys.length)it.push({k:'r',c:PG.luar==='putih'?'#ffffff':'#c4c7cb',o:1,t:'Di luar batas DAS'});
 if(pb&&isFinite(pb.zmn))it.push({k:'g',q:HidroPetaDasar.WARNA.map(v=>[v[0],`rgb(${v.slice(1).join(',')})`]),t:`Elevasi ${f(pb.zmn,0)} sampai ${f(pb.zmx,0)} m`});
 if(PG.dem&&PG.dem.url&&!H.dem)it.push({k:'g',y:'dem',q:[[0,'#2c7bb6'],[.4,'#ffffbf'],[.85,'#a6611a'],[1,'#f5f5f5']],t:`Elevasi DEM ${f(PG.dem.zmn,0)} sampai ${f(PG.dem.zmx,0)} m`});
 if(PG.method=='isohyet'&&PG.isoR&&!H.iso)it.push({k:'g',y:'iso',q:[0,.5,1].map(v=>[v,isoCol(v)]),t:`Hujan ${f(PG.isoR[0],0)} sampai ${f(PG.isoR[1],0)} mm`},{k:'l',y:'iso',garis:1,c:'#0d9488',w:.35,t:'Garis isohyet (mm)'});
 if(H.cn===false){const Q=cnRaster(900);if(Q)it.push({k:'g',y:'cn',q:CNST,t:`CN AMC II ${f(Q.mn,0)} sampai ${f(Q.mx,0)}${Q.slope?', terkoreksi lereng':''}`})}
 if(typeof cnLegend==='function')cnLegend().forEach(q=>it.push(q.k==='hd'?{k:'h',t:q.t}:{k:'c',y:q.y,L:q.L}));return HidroTemaPeta.legenda(it)}
const plT=(x,y,fs,t,o={})=>`<text${o.n?' class="notr"':''} x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${fs}" font-weight="${o.b?700:400}" text-anchor="${o.a||'start'}" fill="${o.c||'#111827'}">${esc(o.n?t:plTr(t))}</text>`;
const plHd=(x,y,w,fs,t,kn)=>plT(x,y+fs+.4,fs+.6,t,{b:1})+(kn?plT(x+w,y+fs+.4,fs-.2,kn,{a:'end',c:'#4b5563'}):'')+`<path d="M${x},${(y+fs+1.9).toFixed(2)}h${w}" stroke="#111827" stroke-width=".25"/>`;
const plMuat=(t,w,fs)=>plLebar(plTr(t),fs)<=w;
function plBlocks(C){const P=PG.pl;return{
 judul:(x,y,w,fs,sejajar)=>{let g='',h=0;const F=sejajar?6:5.6;wrapT(P.title||plTr(HidroTemaPeta.awalan()),w,F*1.1).slice(0,3).forEach(t=>{g+=plT(x,y+h+5.4,F,t,{b:1,n:!!P.title});h+=6.4});wrapT(P.sub||plSub(),w,3.1).slice(0,3).forEach(t=>{g+=plT(x,y+h+3.6,3.1,t,{c:'#4b5563',n:!!P.sub});h+=4.2});return{g,h:h+3}},
 arah:(x,y)=>({g:`<g transform="translate(${x+4},${y+7.5})"><path d="M0,-7L3.6,4L0,2L-3.6,4Z" fill="#111827"/><path d="M0,-7L0,2L-3.6,4Z" fill="#fff" stroke="#111827" stroke-width=".3"/></g>${plT(x+4,y+15.6,3.2,'U',{b:1,a:'middle'})}<g id="plscale" transform="translate(${x+13},${y+3.6})"></g>`,h:20}),
 legenda:(x,y,w,fs)=>{let g=plHd(x,y,w,fs,'Legenda'),yy=y+fs+3.6,kol=0;const r=fs*1.72,sela=3,cw=(w-sela)/2,turun=()=>{if(kol){yy+=r;kol=0}};
  const pudar=(q,g)=>{const o=q.y?HidroTemaPeta.op(q.y,q.garis):1;return o<1?`<g opacity="${o}">${g}</g>`:g},simbol=(q,cx,cy)=>pudar(q,bentuk(q,cx,cy)),bentuk=(q,cx,cy)=>q.k=='l'?`<path d="M${cx},${cy}h6" stroke="${q.c}" stroke-width="${q.w}"/>`:q.k=='d'?`<circle cx="${cx+3}" cy="${cy}" r="1.4" fill="${q.c}" stroke="#fff" stroke-width=".3"/>`:q.k=='t'?`<rect x="${cx}" y="${cy-1.7}" width="6" height="3.4" rx=".6" fill="#fff" stroke="#9ca3af" stroke-width=".2"/>`+plT(cx+3,cy+.9,2.5,'%',{b:1,a:'middle',c:CDP[0]}):`<rect x="${cx}" y="${cy-1.5}" width="6" height="3" fill="${q.c}" fill-opacity="${q.o}" stroke="${q.d?q.c:'#9ca3af'}" stroke-width=".22"${q.d?' stroke-dasharray=".8 .5"':''}/>`;
  const kecil=(q,lebar)=>{const cx=x+(lebar?0:kol*(cw+sela)),cy=yy+r*.5;g+=simbol(q,cx,cy)+plT(cx+7.6,cy+fs*.35,fs,q.t);if(lebar)yy+=r;else if(kol){yy+=r;kol=0}else kol=1};
  plLegend(C).forEach(q=>{if(q.k=='h'){turun();g+=plT(x,yy+fs+.6,fs,q.t,{b:1});yy+=r;return}
   if(q.k=='c'){const dua=q.L.every(e=>plMuat(e.n,cw-7.6,fs));q.L.forEach(e=>{const t={k:'r',y:q.y,c:e.c,o:1,t:e.n};if(!dua)turun();kecil(t,!dua)});turun();return}
   if(q.k=='u'){turun();const luas=q.L.some(e=>isFinite(e.p)),kx=x+w-11,pas=(t,b)=>+Math.min(fs,fs*b/plLebar(plTr(t),fs)).toFixed(2),kf=fs-.3;g+=plT(x,yy+fs+.6,pas(q.t,luas?w-26:w),q.t,{b:1})+(luas?plT(kx,yy+fs+.6,kf,'km²',{a:'end',c:'#4b5563'})+plT(x+w,yy+fs+.6,kf,'%',{a:'end',c:'#4b5563'}):'');yy+=r;
    q.L.forEach(e=>{const cy=yy+r*.5,b=luas?w-7.6-11-plLebar(f(e.a,1),fs)-2:w-7.6;g+=simbol({k:'r',y:q.y,c:e.c,o:1},x,cy)+plT(x+7.6,cy+fs*.35,pas(e.n,b),e.n);if(luas)g+=plT(kx,cy+fs*.35,fs,f(e.a,1),{a:'end'})+plT(x+w,cy+fs*.35,fs,f(e.p,1),{b:1,a:'end'});yy+=r;if(luas&&e.dk>=.05){const t=`termasuk ${f(e.dk,1)} km² bermuka air tanah dangkal`;g+=plT(x+7.6,yy+fs*.75,+Math.min(kf,kf*(w-7.6)/plLebar(plTr(t),kf)).toFixed(2),t,{c:'#4b5563'});yy+=r*.85}});return}
   if(q.k=='g'){turun();const id='plg'+CHN++,cy=yy+r*.5;g+=`<defs><linearGradient id="${id}">${q.q.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`+pudar(q,`<rect x="${x}" y="${cy-1.5}" width="16" height="3" fill="url(#${id})" stroke="#9ca3af" stroke-width=".15"/>`)+plT(x+18,cy+fs*.35,fs,q.t);yy+=r;return}
   if(plMuat(q.t,cw-7.6,fs))kecil(q);else{turun();kecil(q,true)}});turun();return{g,h:yy-y+2.6}},
 gpm:(x,y,w,fs)=>{if(!C.P.length||PG.hide.pts)return{g:'',h:0};const v=isoVals(C),no=plNomor(C.P),kc=C.P.length>12?3:2,cw=(w-(kc-1)*3)/kc,r=fs*1.86,ada=v&&v.some(isFinite),max=30,L=C.P.slice(0,max);
  let g=plHd(x,y,w,fs,'Titik GPM',ada?(PG.iv==='date'?'hujan harian (mm)':PG.iv==='mean'?'rata-rata maksimum (mm)':'hujan rencana (mm)'):'');const y0=y+fs+3.8;
  L.forEach((q,i)=>{const cx=x+(i%kc)*(cw+3),cy=y0+Math.floor(i/kc)*r+r*.5;g+=`<circle cx="${(cx+2.1).toFixed(2)}" cy="${cy.toFixed(2)}" r="2.1" fill="${CDP[i%14]}"/>`+plT(cx+2.1,cy+.9,no[i].length>2?2:2.6,no[i],{b:1,a:'middle',c:'#fff'});if(plMuat(q.name,cw-(ada?18:6),fs))g+=plT(cx+5.6,cy+fs*.35,fs,q.name);if(ada)g+=plT(cx+cw,cy+fs*.35,fs,isFinite(v[i])?f(v[i],1):'–',{b:1,a:'end'})});
  let h=fs+3.8+Math.ceil(L.length/kc)*r;if(C.P.length>max){g+=plT(x,y+h+fs,fs-.3,`${C.P.length-max} titik lain ada di halaman 2`,{c:'#4b5563'});h+=r}return{g,h:h+3}},
 data:(x,y,w,fs)=>{const N=PG.rivers.length?(RIV||rivNet()):null,b=[];if(N){const S1=(N.zm-N.zo)/(N.L*500),S2=(N.zh-N.zm)/(N.L*500),Ste=S1>0&&S2>0?Math.pow(N.L*1000/(N.L*500/Math.sqrt(S1)+N.L*500/Math.sqrt(S2)),2):NaN;
   if(isFinite(N.A))b.push(['Luas DAS (A)',f(N.A,2)+' km²']);b.push(['Panjang sungai utama (L)',f(N.L,2)+' km']);if(isFinite(N.Lc))b.push(['Jarak ke titik berat (Lc)',f(N.Lc,2)+' km']);
   if([N.zh,N.zm,N.zo].every(isFinite))b.push(['Elevasi hulu / tengah / hilir',f(N.zh,0)+' / '+f(N.zm,0)+' / '+f(N.zo,0)+' m']);if(isFinite(Ste))b.push(['Kemiringan ekivalen (S)',f(Ste,5)])}else if(C.A>0)b.push(['Luas DAS (A)',f(C.A,2)+' km²']);
  if(!b.length)return{g:'',h:0};let g=plHd(x,y,w,fs,'Data DAS'),yy=y+fs+3.4;const r=fs*1.62;b.forEach(([a,c])=>{g+=plT(x,yy+fs,+Math.min(fs,fs*(w-plLebar(c,fs)*1.15-2)/plLebar(plTr(a),fs)).toFixed(2),a,{c:'#374151'})+plT(x+w,yy+fs,fs,c,{b:1,a:'end'});yy+=r});
  const src=N&&b.some(e=>e[0].startsWith('Elevasi'))?(N.zsrc==='dem'||N.zsrc==='del'?'DEM':N.zsrc==='kmz'?'Z KMZ, perkiraan':''):'';if(src){g+=plT(x,yy+fs,fs-.4,'Elevasi dari '+src,{c:'#6b7280'});yy+=r}return{g,h:yy-y+3}},
 tema:(x,y,w,fs)=>{const b=HidroTemaPeta.data();if(!b)return{g:'',h:0};let g=plHd(x,y,w,fs,'Data elevasi'),yy=y+fs+3.4;b.forEach(([a,c])=>{g+=plT(x,yy+fs,fs,a,{c:'#374151'})+plT(x+w,yy+fs,fs,c,{b:1,a:'end'});yy+=fs*1.62});return{g,h:yy-y+3}},
 profil:(x,y,w,h,fs)=>{const N=PG.rivers.length?(RIV||rivNet()):null;if(!N||!N.prof)return{g:'',h:0};const p=N.prof.filter(q=>isFinite(q[1]));if(p.length<2||h<24)return{g:'',h:0};
  const l=x+9,r=x+w-1,t=y+fs+5,b=y+h-7,xm=N.L,mn=Math.min(...p.map(q=>q[1])),mx=Math.max(...p.map(q=>q[1])),pd=(mx-mn)*.1+1,y0=mn-pd,y1=mx+pd,X=v=>l+v/xm*(r-l),Y=v=>t+(y1-v)/(y1-y0)*(b-t),tk=nice((y1-y0)/3),tx=nice(xm/4),pl=(a,c,w,d)=>`<polyline fill="none" stroke="${c}" stroke-width="${w}"${d||''} points="${a}"/>`,xy=a=>a.map(q=>X(q[0]).toFixed(2)+','+Y(q[1]).toFixed(2)).join(' ');
  let g=plHd(x,y,w,fs,'Profil sungai utama','elevasi (m)');
  for(let v=Math.ceil(y0/tk)*tk;v<=y1;v+=tk)g+=`<path d="M${l},${Y(v).toFixed(2)}H${r}" stroke="#e5e7eb" stroke-width=".2"/>`+plT(l-1,Y(v)+.9,2.4,f(Math.abs(v)<1e-9?0:v,0),{a:'end',c:'#6b7280'});
  for(let v=0;v<=xm+1e-9;v+=tx)g+=plT(X(v),b+3,2.4,f(v,0),{a:'middle',c:'#6b7280'});
  if(N.zsrc==='kmz'&&N.segZ)g+=pl(N.segZ.map(q=>X(q.d0).toFixed(2)+','+Y(q.z).toFixed(2)+' '+X(q.d1).toFixed(2)+','+Y(q.z).toFixed(2)).join(' '),'#9ca3af',.2,' stroke-dasharray=".8 .6"');
  g+=`<path d="M${l},${t.toFixed(2)}V${b.toFixed(2)}H${r}" fill="none" stroke="#9ca3af" stroke-width=".2"/>`+(N.zsrc==='kmz'?'':pl(xy(p),'#9ca3af',.2))+pl(xy(N.zsrc==='kmz'?p:(N.profH||HidroProfil.halus(p))),'#2563eb',.5);
  [[0,N.zo],[xm/2,N.zm],[xm,N.zh]].forEach(([a,z])=>{if(isFinite(z))g+=`<circle cx="${X(a).toFixed(2)}" cy="${Y(z).toFixed(2)}" r=".8" fill="#ea580c"/>`});
  return{g:g+plT((l+r)/2,b+6.4,2.5,'Jarak dari outlet (km)',{a:'middle',c:'#374151'}),h}}}}
// baris sumber di bawah peta
function plSumber(x,y,w,fs){const pb=PG.plBase,a=[['Koordinat WGS 84 (lintang/bujur)',...(HidroTemaPeta.hujanTampil()?[`Hujan GPM IMERG harian ${YR[0]}–${YR[1]}`+(okCF()?' (terkoreksi)':''),plTr('Hujan wilayah')+': '+plTr(PGM[PG.method])]:[]),...HidroTemaPeta.sumber()],
  [PG.msg&&PG.msg.startsWith('Data bawaan')?'Batas DAS dan sungai: KMZ DTA Hulu Bendungan dan Sungai Way Apu':'Batas DAS dan sungai: KML/KMZ unggahan',PG.dem?'DEM: '+PG.dem.name:'',plTr('Dibuat')+' '+new Date().toLocaleDateString(LOC,{day:'numeric',month:'long',year:'numeric'})]];if(pb&&pb.a)a.push(pb.a.split('; '));
 let g=`<path d="M${x},${y}h${w}" stroke="#d1d5db" stroke-width=".25"/>`,yy=y+.8;const L=a.map(t=>wrapT(t.filter(Boolean).map(plTr).join(' · '),w,fs)),n=L.reduce((s,q)=>s+q.length,0),r=Math.min(fs*1.42,17/n);L.flat().forEach(t=>{yy+=r;g+=plT(x,yy,Math.min(fs,r*.86),t,{c:'#4b5563'})});return g}
function plStatic(C,G){const {W,H,m,L,px,py,pw,ph}=G,B=plBlocks(C);let g=`<rect x="${m}" y="${m-1}" width="${W-2*m}" height="${H-2*m+2}" fill="none" stroke="#111827" stroke-width=".5"/>`;
 // huruf mengecil bertahap sampai semua kelompok muat di panel; profil sungai hanya bila masih ada ruang
 for(const fs of [2.9,2.7,2.5,2.3,2.1]){let a='',muat=true;const satu=(fn,x,y,w,...r)=>{const b=fn(x,y,w,fs,...r);a+=b.g;return y+b.h};
  if(L){let y=satu(B.judul,px,py,pw);y=satu(B.arah,px,y,pw);y=satu(B.legenda,px,y,pw);y=satu(B.gpm,px,y,pw);y=satu(B.tema,px,y,pw);y=satu(B.data,px,y,pw);muat=y<=py+ph;const s=py+ph-y;if(muat&&s>=30)a+=B.profil(px,y,pw,Math.min(46,s),fs).g;a+=`<path d="M${px-3.5},${m-1}V${H-m+1}" stroke="#111827" stroke-width=".3"/>`}
  else{const cw=(pw-8)/2,x2=px+cw+8;B.judul(px,m+1,pw,fs,1);satu(B.judul,px,m+1,pw,1);let y=satu(B.legenda,px,py,cw),z=satu(B.arah,x2,py,cw);z=satu(B.gpm,x2,z,cw);z=satu(B.tema,x2,z,cw);const pendek=y<z;if(pendek)y=satu(B.data,px,y,cw);else z=satu(B.data,x2,z,cw);muat=Math.max(y,z)<=py+ph;const kiri=y<z,s=py+ph-Math.min(y,z);if(muat&&s>=30)a+=B.profil(kiri?px:x2,Math.min(y,z),cw,Math.min(46,s),fs).g}
  if(muat||fs===2.1){g+=a;break}}
 return g+plSumber(G.sx,G.sy,G.sw,2.7)}
// ---------- isi peta dalam mm: garis, titik, dan nama yang tidak saling menimpa ----------
function plPeta(C,G,PX,PY){const ctx=PG.plM.ctx,H=PG.hide,xy=v=>{const q=ctx.pr(v);return[PX(q[0]),PY(q[1])]},{fx,fy,fw,fh}=G,on=(x,y,t=0)=>x>=fx+t&&x<=fx+fw-t&&y>=fy+t&&y<=fy+fh-t;
 // titik yang lebih rapat dari 0,15 mm dilewati: tidak terlihat di kertas, tetapi memperberat gambar
 const garis=(pts,tutup)=>{let d='',p=null;pts.forEach((v,i)=>{const q=xy(v);if(p&&i<pts.length-1&&Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])<.15)return;d+=(p?'L':'M')+q[0].toFixed(2)+','+q[1].toFixed(2);p=q});return d+(tutup?'Z':'')};
 const jalur=(d,c,w,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${x}/>`;let g='',kotak=[],lewat=0;
 const nama=(x,y,t,fs,c,coba)=>{t=plTr(t);const w=plLebar(t,fs)*1.12,h=fs;for(const [dx,dy,a] of coba){const cx=x+dx+(a==='s'?w/2:a==='e'?-w/2:0),b=[cx-w/2-.4,y+dy-h*.85,cx+w/2+.4,y+dy+h*.25];if(!on(b[0],b[1])||!on(b[2],b[3])||kotak.some(k=>b[0]<k[2]&&b[2]>k[0]&&b[1]<k[3]&&b[3]>k[1]))continue;kotak.push(b);
   g+=`<text x="${cx.toFixed(2)}" y="${(y+dy).toFixed(2)}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width=".9" stroke-linejoin="round" paint-order="stroke">${esc(t)}</text>`;return true}return false};
 // gambar satu lapisan dalam satu kelompok agar opacity-nya berlaku untuk seluruh lapisan, bukan per garis yang bertumpuk
 const lapis=(k,isi)=>{const a=g;g='';isi();g=a+HidroTemaPeta.bungkus(k,g)};
 if(!H.gpm)lapis('gpm',()=>C.P.forEach((q,i)=>{const x=PX(q.x-q.hx),y=PY(q.y+q.hy),pb=PG.plBase&&PG.plBase.jenis!=='polos';g+=`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(PX(q.x+q.hx)-x).toFixed(2)}" height="${(PY(q.y-q.hy)-y).toFixed(2)}" fill="${CDP[i%14]}" fill-opacity="${pb||PG.method=='isohyet'?0:PG.alpha}" stroke="${CDP[i%14]}" stroke-width=".35" stroke-dasharray="1.2 .8"/>`}));
 const satu=PG.polys.length<2;
 if(!H.sub&&!satu)lapis('sub',()=>PG.polys.forEach(p=>{const d=p.rings.map(r=>garis(r,1)).join('');g+=jalur(d,'#fff',1,' stroke-opacity=".7"')+jalur(d,SBW,p.on?.45:.3,p.on?'':' stroke-opacity=".6" stroke-dasharray="1 .8"')}));
 const N=PG.rivers.length&&!H.riv?(RIV||rivNet()):null;if(PG.rivers.length&&!H.riv)lapis('riv',()=>{PG.rivers.forEach(r=>{g+=jalur(garis(r.pts),'#0ea5e9',.45)});if(N){const d=garis(N.path);g+=jalur(d,'#fff',1.5,' stroke-opacity=".6"')+jalur(d,'#075985',.95)}});
 if(!H.das&&PG.polys.length)lapis('das',()=>{const d=dasLuar().map(l=>garis(l)).join('');g+=jalur(d,'#fff',1.6,' stroke-opacity=".7"')+jalur(d,'#111827',.9)});
 const titik=N?[[N.path[0],'#dc2626','Outlet'],[N.path[N.path.length-1],'#7c3aed','Hulu'],[N.mid,'#f59e0b','½ L']].concat(N.ctr?[[N.ctr,'#111827','Titik berat']]:[]).map(([v,c,t])=>[...xy(v),c,t]).filter(q=>on(q[0],q[1])):[];
 lapis('riv',()=>titik.forEach(([x,y,c])=>{kotak.push([x-1.7,y-1.7,x+1.7,y+1.7]);g+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.5" fill="${c}" stroke="#fff" stroke-width=".45"/>`}));
 if(!H.pts){const no=plNomor(C.P);lapis('pts',()=>C.P.forEach((q,i)=>{const x=PX(q.x),y=PY(q.y);if(!on(x,y,1))return;kotak.push([x-2.9,y-2.9,x+2.9,y+2.9]);g+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.6" fill="${CDP[i%14]}" stroke="#fff" stroke-width=".5"/>`+plT(x,y+1.1,no[i].length>2?2.3:3.1,no[i],{b:1,a:'middle',c:'#fff'})}))}
 const sekitar=[[0,-2.4],[0,4.6],[2.4,1,'s'],[-2.4,1,'e'],[2.4,-1.6,'s'],[-2.4,-1.6,'e'],[2.4,4,'s'],[-2.4,4,'e'],[0,-5.4],[0,7.6]];lapis('riv',()=>titik.forEach(([x,y,,t])=>nama(x,y,t,2.9,'#111827',sekitar)));
 if(satu?!H.das:!H.sub)lapis(satu?'das':'sub',()=>PG.polys.slice().sort((a,b)=>b.area-a.area).forEach(p=>{const r=p.pr[0];let A=0,cx=0,cy=0;r.forEach((a,i)=>{const b=r[(i+1)%r.length],k=a[0]*b[1]-b[0]*a[1];A+=k;cx+=(a[0]+b[0])*k;cy+=(a[1]+b[1])*k});if(!A)return;const x=PX(cx/3/A),y=PY(cy/3/A);if(!on(x,y))return;const c=satu?'#111827':'#9f1239',s=[[0,1],[0,-2.4],[0,4.4],[4,1],[-4,1],[4,-2.4],[-4,-2.4],[4,4.4],[-4,4.4],[0,-5.6],[0,7.6]];if(!nama(x,y,p.name,2.8,c,s)&&!nama(x,y,p.name,2.2,c,s))lewat++}));
 if(PG.method=='grid'&&!H.pct&&C.P.length)lapis('pct',()=>C.per.filter(e=>e.poly.on&&e.poly.area>0).forEach(e=>C.P.forEach((q,i)=>{let b=null,ba=0,sa=0;e.poly.pr.forEach(r=>{let c=clipHP(r,1,0,q.x+q.hx);c=clipHP(c,-1,0,-(q.x-q.hx));c=clipHP(c,0,1,q.y+q.hy);c=clipHP(c,0,-1,-(q.y-q.hy));if(c.length>2){const a=parea(c);sa+=a;if(a>ba){ba=a;b=c}}});const v=sa/e.poly.area*100;if(!b||v<1)return;
  const x=b.reduce((s,k)=>s+k[0],0)/b.length,y=b.reduce((s,k)=>s+k[1],0)/b.length;nama(PX(x),PY(y),f(v,v<10?1:0)+'%',2.3,CDP[i%14],[[0,.8],[0,4],[0,-2.6],[3,.8],[-3,.8]])})));
 return{g,lewat}}
function plDyn(){const G=PG.plG,P=PG.pl,lv=P.lv,M=PG.plM,C=PG.plC;if(!G||!lv||!M||!document.getElementById('plsvg'))return;const {fx,fy,fw,fh}=G,sc=M.sc,bb=M.bb,ctx=M.ctx;
 const U=x=>8+(x-bb[0])*sc,V=y=>8+(bb[3]-y)*sc,PX=x=>fx+(U(x)-lv[0])/lv[2]*fw,PY=y=>fy+(V(y)-lv[1])/lv[3]*fh,lon=u=>ctx.inv([(u-8)/sc+bb[0],0])[0],lat=v=>ctx.inv([0,bb[3]-(v-8)/sc])[1];
 const l0=lon(lv[0]),l1=lon(lv[0]+lv[2]),a1=lat(lv[1]),a0=lat(lv[1]+lv[3]),st=[.005,.01,.02,.025,.05,.1,.2,.25,.5,1,2,5],pilih=d=>st.find(s=>d/s<=5)||10;let g='';
 {const s=pilih(l1-l0);for(let v=Math.ceil(l0/s)*s;v<=l1+1e-9;v+=s){const x=PX(ctx.pr([v,0])[0]).toFixed(2);g+=`<path d="M${x},${fy}v1.4M${x},${fy+fh}v1.5" stroke="#111827" stroke-width=".25"/>`+plT(+x,fy+fh+4.7,2.7,dms(v,0),{a:'middle',c:'#374151'})}}
 {const s=pilih(a1-a0);for(let v=Math.ceil(a0/s)*s;v<=a1+1e-9;v+=s){const y=PY(ctx.pr([0,v])[1]).toFixed(2);g+=`<path d="M${fx-1.5},${y}h1.5M${fx+fw-1.4},${y}h1.4" stroke="#111827" stroke-width=".25"/><text transform="translate(${fx-2.4},${y}) rotate(-90)" font-size="2.7" text-anchor="middle" fill="#374151">${dms(v,1)}</text>`}}
 const isi=(id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=hurufAman(h)},v=plPeta(C,G,PX,PY);isi('plgrat',g);isi('plvek',v.g);['plvek','pldasar'].forEach(i=>document.getElementById(i).removeAttribute('transform'));
 {const e=document.getElementById('pllewat');if(e){e.hidden=!v.lewat;e.textContent=`${v.lewat} nama sub-DAS tidak muat; perbesar peta untuk melihatnya.`}}
 const kmW=lv[2]/sc,N=kmW*1e6/(fw*G.k),kmMm=kmW/fw,bar=[.1,.2,.25,.5,1,2,2.5,5,10,20,25,50,100,200].filter(k=>k/kmMm<=44).pop()||.1,bl=bar/kmMm;let s='';
 for(let i=0;i<4;i++)s+=`<rect x="${(i*bl/4).toFixed(2)}" y="0" width="${(bl/4).toFixed(2)}" height="1.7" fill="${i%2?'#fff':'#111827'}" stroke="#111827" stroke-width=".2"/>`;
 s+=plT(0,5.3,2.7,'0',{a:'middle'})+plT(bl/2,5.3,2.7,f(bar/2,bar/2%1?(bar/2*10%1?2:1):0),{a:'middle'})+plT(bl,5.3,2.7,f(bar,bar%1?1:0)+' km',{a:'middle'})+plT(0,10.6,2.9,`Skala 1 : ${Math.round(N).toLocaleString(LOC)} (${P.paper})`);isi('plscale',s);
 const m=document.getElementById('plmap');if(m)m.setAttribute('viewBox',lv.join(' '));PG.plBB=[l0,a0,l1,a1]}
// ---------- peta dasar: dimuat hanya saat lembar terlihat atau akan diunduh ----------
const PLD={n:0,t:0};
function plKet(t){const e=document.getElementById('plbst');if(e){e.textContent=t;e.hidden=!t}}
// halus = ukuran penuh untuk unduhan; pratinjau di layar kecil cukup 1000 piksel agar HP tidak berat
async function plDasar(halus){const P=PG.pl,bb=PG.plBB,G=PG.plG,im=document.getElementById('pldasar');if(!im||!bb||!G)return;const jenis=P.base||'polos',n=++PLD.n,lama=PG.plBase;
 const pasang=(url,o)=>{const e=document.getElementById('pldasar');if(!e||n!==PLD.n)return;if(url){e.setAttribute('href',url);e.setAttribute('display','inline')}else{e.removeAttribute('href');e.setAttribute('display','none')}PG.plBase=o;const s=document.getElementById('plstat');if(s&&JSON.stringify(lama||0)!==JSON.stringify(o||0))s.innerHTML=hurufAman(plStatic(PG.plC,G));plDyn()};
 if(jenis==='polos'){plKet('');pasang('',null);return}
 plKet('Memuat peta dasar…');const w=halus||innerWidth>=700?1600:1000,h=Math.round(w*G.fh/G.fw);
 try{const r=await HidroPetaDasar.susun({bb,w,h,jenis,luar:PG.luar,cincin:HidroBatas.poligon().flatMap(p=>p.rings),kunci:HidroBatas.poligon().map(p=>p.name+p.rings.map(q=>q.length)).join()});if(n!==PLD.n)return;plKet('');pasang(r.url,{jenis,zmn:r.zmn,zmx:r.zmx,a:r.a})}
 catch(_){if(n!==PLD.n)return;plKet('Peta dasar tidak dapat dimuat. Periksa sambungan internet; peta tetap dapat diunduh tanpa peta dasar.');pasang('',null)}}
function plMinta(ms=500){clearTimeout(PLD.t);PLD.t=setTimeout(()=>{const e=document.getElementById('plsvg');if(e&&e.getClientRects().length)PLD.p=plDasar()},ms)}
// dipanggil sebelum lembar diubah menjadi gambar; paling lama 15 detik, setelah itu peta dipakai tanpa peta dasar
async function plSiap(){clearTimeout(PLD.t);await Promise.race([Promise.all([plDasar(true),HidroPetaLahan.siap()]),new Promise(r=>setTimeout(r,15000))]).catch(()=>{})}
function plSetDasar(k,v){if(k==='base')PG.pl.base=v;else PG.luar=v;const e=document.getElementById('plset');if(e)e.dataset.nilai=plNilai();document.querySelectorAll('#plluar,#lfluar').forEach(s=>{s.value=PG.luar});plMinta(0)}
const plNilai=()=>HidroPetaDasar.JENIS[PG.pl.base||'polos'].t;
const plLuar=id=>`<div class="fld"><label for="${id}">Di luar batas DAS</label><select id="${id}">${Object.entries(HidroPetaDasar.LUAR).map(([k,t])=>`<option value="${k}"${PG.luar===k?' selected':''}>${t}</option>`).join('')}</select></div>`;
function plotHtml(C,M){const p2=HidroTemaPeta.tema()==='hujan'?hurufAman(plPage2(C)):'',G=plGeom(),P=PG.pl,a=G.fw/G.fh;PG.plG=G;PG.plM=M;PG.plC=C;
 if(!P.lv){let w=M.WW,h=M.HH,x=0,y=0;if(w/h>a){const nh=w/a;y=-(nh-h)/2;h=nh}else{const nw=h*a;x=-(nw-w)/2;w=nw}P.lv=[x,y,w,h]}
 const D=plDims(),svg=`<svg id="plsvg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${G.W} ${G.H}" width="${D.W}mm" height="${D.H}mm" font-family="Arial, Helvetica, sans-serif" style="width:100%;height:auto;display:block;background:#fff;border:1px solid var(--bd);border-radius:4px" role="img" aria-label="Tata letak peta siap cetak">
 <defs><clipPath id="plclip"><rect x="${G.fx}" y="${G.fy}" width="${G.fw}" height="${G.fh}"/></clipPath></defs><rect x="0" y="0" width="${G.W}" height="${G.H}" fill="#fff"/><g clip-path="url(#plclip)"><image id="pldasar" x="${G.fx}" y="${G.fy}" width="${G.fw}" height="${G.fh}" preserveAspectRatio="none" display="none"/>
 <svg id="plmap" x="${G.fx}" y="${G.fy}" width="${G.fw}" height="${G.fh}" viewBox="${P.lv.join(' ')}" preserveAspectRatio="none"><defs>${palFix(M.defs)}</defs>${palFix(M.inner)}</svg><g id="plvek"></g></g><rect id="plhit" x="${G.fx}" y="${G.fy}" width="${G.fw}" height="${G.fh}" fill="#fff" fill-opacity="0" style="cursor:grab;touch-action:none"/>
 <g id="plgrat"></g><rect x="${G.fx}" y="${G.fy}" width="${G.fw}" height="${G.fh}" fill="none" stroke="#111827" stroke-width=".4"/><g id="plstat">${hurufAman(plStatic(C,G))}</g>${p2?hurufAman(plT(G.W-G.m,G.H-1.8,2.3,'Halaman 1 dari 2',{a:'end',c:'#6b7280'})):''}</svg>`;
 const tb=(k,t,i)=>`<button type="button" class="btn ib" data-zt="${k}" title="${t}" aria-label="${t}">${ico(i)}</button>`;
 return `<div class="card" id="plbox" data-nilai="${esc(HidroTemaPeta.nama())}"><h2>Pratinjau dan unduh</h2><div class="sub kk">Peta siap cetak lengkap dengan legenda, skala, dan koordinat.</div>
 ${HidroTemaPeta.opsi()}${HidroTemaPeta.kurang()}
 <div class="sc" id="plsc">${svg}</div><div class="sm" id="plbst" role="status" hidden></div><div class="sm" id="pllewat" hidden></div>
 <div class="lyrtb">${tb('in','Perbesar','plus')}${tb('out','Perkecil','minus')}${tb('full','Kembali ke tampilan awal','awal')}<button type="button" class="btn sg" data-pllebar aria-pressed="false">Perbesar pratinjau</button><button type="button" class="btn sg" data-ptl="buka">Layar penuh</button></div>
 <div class="lyrtb"><button type="button" class="btn" data-plx="pdf">Unduh PDF ${P.paper}</button><button type="button" class="btn" data-plx="png">Unduh PNG</button><button type="button" class="btn" data-plx="svg">Unduh SVG</button><span class="sm" id="plst"></span></div>
 ${p2?`<details class="lip" id="plhal2"${PG.pl2?' open':''}><summary>Halaman 2: persentase luas dan bobot titik GPM</summary><div><div class="sc">${p2}</div></div></details>`:''}
 ${rinci('<b>Geser peta:</b> seret peta di dalam bingkai; skala dan koordinat tepi ikut menyesuaikan.','<b>Halaman 2</b> ikut diunduh bersama halaman 1.',`<b>Nama berkas:</b> <span id="plfn" class="notr">${esc(plFileName())}</span>`)}</div>
 <div class="card" id="plset" data-nilai="${esc(plNilai())}"><h2>Lapisan dan peta dasar</h2><div class="sub kk">Pilih peta dasar dan lapisan yang tampil di peta.</div>
 <div class="g"><div class="fld"><label for="plbase">Peta dasar</label><select id="plbase">${Object.entries(HidroPetaDasar.JENIS).map(([k,q])=>`<option value="${k}"${(P.base||'polos')===k?' selected':''}>${q.t}</option>`).join('')}</select></div>${plLuar('plluar')}</div>${lyrPanel(C)}
 ${rinci('<b>Satelit + relief:</b> citra Sentinel-2 tahun 2024 dengan ketelitian sekitar 10 m, diberi bayangan relief.','<b>Lisensi:</b> boleh digunakan untuk keperluan nonkomersial; sumbernya selalu tercantum di bawah peta.','<b>Internet:</b> peta dasar hanya dapat dimuat dengan koneksi internet.')}</div>
 <div class="card" id="plktr" data-nilai="${esc(P.paper)} · ${P.dpi} dpi"><h2>Kertas dan judul</h2><div class="sub kk">Atur ukuran kertas, judul, dan ketajaman unduhan.</div>
 <div class="g"><div class="fld"><label for="plpap">Ukuran kertas</label><select id="plpap"><option${P.paper==='A4'?' selected':''}>A4</option><option${P.paper==='A3'?' selected':''}>A3</option></select></div>
 <div class="fld"><label for="plori">Orientasi</label><select id="plori"><option value="L"${P.ori==='L'?' selected':''}>Lanskap</option><option value="P"${P.ori==='P'?' selected':''}>Potret</option></select></div>
 <div class="fld"><label for="pltit">Judul peta</label><input id="pltit" value="${esc(P.title)}"></div><div class="fld"><label for="plsub">Subjudul (kosong = otomatis)</label><input id="plsub" value="${esc(P.sub)}" placeholder="${esc(plSub())}"></div>
 <div class="fld"><label for="plnm">Nama DAS (untuk nama berkas)</label><input id="plnm" value="${esc(P.das||'')}"></div>
 <div class="fld"><label for="pldpi">Resolusi unduhan</label><select id="pldpi">${[150,200,300].map(v=>`<option value="${v}"${P.dpi==v?' selected':''}>${v} dpi${v==300?' (cetak tajam)':''}</option>`).join('')}</select></div></div></div>`}
function plBind(){window.HidroPetaLayar&&HidroPetaLayar.segar();const sv=document.getElementById('plhit');if(!sv)return;PG.plBase=null;PLD.n++;plDyn();plMinta();const P=PG.pl;let drag=null,geser=[0,0];
 if('IntersectionObserver' in window){PLD.io&&PLD.io.disconnect();PLD.io=new IntersectionObserver(e=>{if(e.some(q=>q.isIntersecting))HidroPetaLahan.siap();if(e.some(q=>q.isIntersecting)&&!PG.plBase&&(P.base||'polos')!=='polos')plMinta(100)});PLD.io.observe(document.getElementById('plsvg'))}
 const scl=()=>{const r=sv.getBoundingClientRect();return[P.lv[2]/r.width,P.lv[3]/r.height,r]};
 const lepas=()=>{if(!drag)return;drag=null;geser=[0,0];sv.style.cursor='grab';plDyn();plMinta()};
 sv.onpointerdown=e=>{drag=[e.clientX,e.clientY];sv.setPointerCapture(e.pointerId);sv.style.cursor='grabbing'};sv.onpointerup=lepas;sv.onpointercancel=lepas;
 // selama digeser hanya posisi gambar yang berubah; garis dan nama disusun ulang saat dilepas
 sv.onpointermove=e=>{if(!drag)return;const [kx,ky,r]=scl(),dx=e.clientX-drag[0],dy=e.clientY-drag[1],G=PG.plG;P.lv[0]-=dx*kx;P.lv[1]-=dy*ky;drag=[e.clientX,e.clientY];geser=[geser[0]+dx*G.fw/r.width,geser[1]+dy*G.fh/r.height];
  ['plvek','pldasar'].forEach(i=>document.getElementById(i).setAttribute('transform',`translate(${geser.map(v=>v.toFixed(2)).join(' ')})`));document.getElementById('plmap').setAttribute('viewBox',P.lv.join(' '))};
 sv.onwheel=e=>{e.preventDefault();const [kx,ky,r]=scl(),k=e.deltaY<0?.85:1.18,mx=P.lv[0]+(e.clientX-r.left)*kx,my=P.lv[1]+(e.clientY-r.top)*ky;P.lv=[mx-(mx-P.lv[0])*k,my-(my-P.lv[1])*k,P.lv[2]*k,P.lv[3]*k];plUlang()}}
// gambar lama tidak cocok lagi dengan bingkai baru: disembunyikan sampai yang baru siap
function plUlang(){const e=document.getElementById('pldasar');if(e)e.setAttribute('display','none');plDyn();plMinta()}
function plZoom(k){const P=PG.pl;if(!P.lv)return;const cx=P.lv[0]+P.lv[2]/2,cy=P.lv[1]+P.lv[3]/2;P.lv=[cx-P.lv[2]*k/2,cy-P.lv[3]*k/2,P.lv[2]*k,P.lv[3]*k];plUlang()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pllebar]');if(!b)return;const s=document.getElementById('plsc'),l=s.classList.toggle('lebar');b.setAttribute('aria-pressed',l);b.textContent=l?'Kecilkan pratinjau':'Perbesar pratinjau'});
document.addEventListener('toggle',e=>{if(e.target.id==='plhal2')PG.pl2=e.target.open},true);
async function plSave(name,data){const st=document.getElementById('plst'),say=t=>{if(st)st.textContent=t};try{const d=typeof claude!=='undefined'?await claude.use('downloads'):null;if(!d){say('Unduhan tidak tersedia di tampilan ini. Buka halaman di browser atau komputer.');return}await d.save({filename:name,data});say('Tersimpan: '+name)}catch(e){say(e&&e.code=='declined'?'Penyimpanan dibatalkan.':'Gagal menyimpan'+(e&&e.message?': '+e.message:'.'))}}
function plSvgText(id){const el=document.getElementById(id||'plsvg');if(!el)return null;const c=el.cloneNode(true);HidroPetaLahan.isiData(c);c.removeAttribute('style');c.setAttribute('style','background:#fff');const m=c.querySelector('#plmap');if(m)m.removeAttribute('style');return '<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(c)}
async function plRaster(dpi,type,id){if(!id||id==='plsvg')await plSiap();const t=plSvgText(id),{W,H}=plDims(),w=Math.round(W/25.4*dpi),h=Math.round(H/25.4*dpi);const img=new Image();const url=URL.createObjectURL(new Blob([t],{type:'image/svg+xml'}));
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(new Error('Gagal merender peta.'));img.src=url});const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);URL.revokeObjectURL(url);
 return await new Promise(ok=>cv.toBlob(b=>ok({blob:b,w,h}),type,.92))}
async function plPdf(dpi){const ids=['plsvg','plsvg2'].filter(i=>document.getElementById(i)),imgs=[];for(const i of ids){const r=await plRaster(dpi,'image/jpeg',i);imgs.push({...r,jp:new Uint8Array(await r.blob.arrayBuffer())})}
 const {W,H}=plDims(),pw=(W/25.4*72).toFixed(2),ph=(H/25.4*72).toFixed(2),enc=new TextEncoder(),parts=[],off=[];let len=0;
 const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};const obj=(n,body,stream)=>{off[n]=len;add(`${n} 0 obj\n${body}\n`);if(stream){add('stream\n');add(stream);add('\nendstream\n')}add('endobj\n')};
 add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');const cs=`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`,n=imgs.length,kids=imgs.map((_,k)=>`${3+k*3} 0 R`).join(' ');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
 imgs.forEach((im,k)=>{const p=3+k*3;obj(p,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${p+1} 0 R >> >> /Contents ${p+2} 0 R >>`);obj(p+1,`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jp.length} >>`,im.jp);obj(p+2,`<< /Length ${cs.length} >>`,enc.encode(cs))});
 const N=3+n*3,xr=len;add(`xref\n0 ${N}\n0000000000 65535 f \n${Array.from({length:N-1},(_,k)=>String(off[k+1]).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
 const out=new Uint8Array(len);let q=0;parts.forEach(b=>{out.set(b,q);q+=b.length});return new Blob([out],{type:'application/pdf'})}
