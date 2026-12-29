// Pecahan dari inti.js (perapian tahap E langkah 2, isi tidak diubah): peta DAS, poligon Thiessen, isohyet, tabel bobot titik GPM, grid teratur (fungsi).
// Hanya deklarasi fungsi; dimuat sebelum inti.js sehingga sama dengan hoisting di inti.js. Status (let/const) dan
// perintah saat-buka tetap di inti.js dengan urutan asli.
// Atribut Placemark dari ekspor GIS: ExtendedData (QGIS) atau tabel di description (ArcGIS)
function atributKml(pm){const a={},isi=(k,v)=>{k=String(k||'').trim();v=String(v||'').trim();if(k&&v&&!(k in a))a[k]=v};
 [...pm.getElementsByTagName('SimpleData')].forEach(d=>isi(d.getAttribute('name'),d.textContent));
 [...pm.getElementsByTagName('Data')].forEach(d=>{const v=d.getElementsByTagName('value')[0];isi(d.getAttribute('name'),v&&v.textContent)});
 const ds=pm.getElementsByTagName('description')[0],h=ds?ds.textContent:'';if(/<td/i.test(h))[...new DOMParser().parseFromString(h,'text/html').querySelectorAll('tr')].forEach(r=>{const c=r.children;if(c.length===2)isi(c[0].textContent,c[1].textContent)});
 return a}
// Semua poligon tanpa nama atau bernama sama: nama sub-DAS diambil dari kolom nama pada atributnya, agar tidak menyatu menjadi satu poligon
function namaAtribut(P){if(P.length>1&&(P.every(p=>!p._n)||new Set(P.map(p=>p.name)).size===1)){
  const K=[...new Set(P.flatMap(p=>Object.keys(p._a)))],urut=[/^(sub[ _-]?das|sub[ _-]?basin|sub[ _-]?catchment)$/i,/^(nama|name)([ _-]?(sub[ _-]?)?(das|basin))?$/i,/^(label|kode|code|hydro[ _-]?id)$/i];
  const ok=k=>P.every(p=>p._a[k])&&new Set(P.map(p=>p._a[k])).size>1;let k;for(const r of urut)if(k=K.find(x=>r.test(x)&&ok(x)))break;if(k)P.forEach(p=>p.name=p._a[k])}
 P.forEach(p=>{delete p._a;delete p._n})}
function parseKml(txt){const doc=new DOMParser().parseFromString(txt,'text/xml');if(doc.getElementsByTagName('parsererror').length)throw new Error('Berkas KML tidak dapat dibaca (format XML tidak valid).');
 const co=s=>s.trim().split(/\s+/).map(q=>q.split(',').map(Number)).filter(a=>a.length>=2&&isFinite(a[0])&&isFinite(a[1])).map(a=>[a[0],a[1]]);
 const polys=[],pts=[],lines=[];[...doc.getElementsByTagName('Placemark')].forEach((pm,i)=>{const nn=pm.getElementsByTagName('name')[0],name=((nn&&nn.textContent)||'').trim()||'Sub-DAS '+(i+1);
  const rings=[...pm.getElementsByTagName('Polygon')].map(pg=>{const ob=pg.getElementsByTagName('outerBoundaryIs')[0],c=ob&&ob.getElementsByTagName('coordinates')[0];return c?co(c.textContent):[]}).filter(r=>r.length>=3);
  const ls=[...pm.getElementsByTagName('LineString')].map(l=>{const c=l.getElementsByTagName('coordinates')[0];if(!c)return null;const zz=c.textContent.trim().split(/\s+/).map(q=>+q.split(',')[2]).filter(v=>isFinite(v)).sort((a,b)=>a-b);return{p:co(c.textContent),z:zz.length?zz[zz.length>>1]:null}}).filter(r=>r&&r.p.length>=2);
  if(rings.length)polys.push({name,rings,on:true,_a:atributKml(pm),_n:!!(nn&&nn.textContent.trim())});
  else if(ls.length)ls.forEach(q=>lines.push({name,pts:q.p,z:q.z}));
  else{const p=pm.getElementsByTagName('Point')[0],c=p&&p.getElementsByTagName('coordinates')[0];if(c){const a=co(c.textContent)[0];if(a)pts.push({name,lon:a[0],lat:a[1]})}}});
 namaAtribut(polys);return{polys:mergePolys(polys),pts,lines}}
function pctx(){const L=[];PG.polys.forEach(p=>p.rings.forEach(r=>r.forEach(v=>L.push(v))));Object.values(PG.coords).forEach(c=>{if(isFinite(c.lon)&&isFinite(c.lat))L.push([c.lon,c.lat])});
 if(!L.length)return null;const lon0=L.reduce((a,v)=>a+v[0],0)/L.length,lat0=L.reduce((a,v)=>a+v[1],0)/L.length,kx=111.32*Math.cos(lat0*Math.PI/180),ky=110.57;return{pr:v=>[(v[0]-lon0)*kx,(v[1]-lat0)*ky],inv:q=>[q[0]/kx+lon0,q[1]/ky+lat0],kx,ky}}
function pip(x,y,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function clipHP(poly,a,b,c){const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=a*p[0]+b*p[1]-c,fq=a*q[0]+b*q[1]-c;if(fp<=0)out.push(p);if((fp<0&&fq>0)||(fp>0&&fq<0)){const t=fp/(fp-fq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}}return out}
function cellOf(poly,i,P){let c=poly;for(let j=0;j<P.length&&c.length>2;j++){if(j==i)continue;const a=2*(P[j].x-P[i].x),b=2*(P[j].y-P[i].y);if(Math.abs(a)+Math.abs(b)<1e-12)continue;c=clipHP(c,a,b,P[j].x**2+P[j].y**2-P[i].x**2-P[i].y**2)}return c}
function idwW(rings,P,pw){const xs=[],ys=[];rings.forEach(r=>r.forEach(v=>{xs.push(v[0]);ys.push(v[1])}));const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),h=Math.max(.15,Math.sqrt((x1-x0)*(y1-y0)/60000)),acc=P.map(()=>0);let n=0;
 for(let x=x0+h/2;x<x1;x+=h)for(let y=y0+h/2;y<y1;y+=h){if(!rings.some(r=>pip(x,y,r)))continue;const d=P.map(p=>Math.hypot(p.x-x,p.y-y)),z=d.findIndex(v=>v<1e-6);let l;if(z>=0)l=d.map((v,k)=>k==z?1:0);else{const q=d.map(v=>1/Math.pow(v,pw)),s=q.reduce((a,b)=>a+b,0);l=q.map(v=>v/s)}l.forEach((v,k)=>acc[k]+=v);n++}
 return n?acc.map(v=>v/n):acc.map(()=>0)}
function pgCompute(){const ctx=pctx();if(!ctx||!PG.polys.length)return null;
 const P=GPMALL.map(s=>{const c=PG.coords[s.name];return c&&isFinite(c.lon)&&isFinite(c.lat)?{name:s.name,hx:(c.dx||PG.cell/2)*ctx.kx,hy:(c.dy||PG.cell/2)*ctx.ky,...(()=>{const q=ctx.pr([c.lon,c.lat]);return{x:q[0],y:q[1]}})()}:null}).filter(Boolean);
 PG.polys.forEach(p=>{p.pr=p.rings.map(r=>r.map(ctx.pr));p.area=p.pr.reduce((a,r)=>a+parea(r),0)});
 if(!P.length)return{P,per:[],ctx};
 const per=PG.polys.map(p=>{let w;if(PG.method=='aritmetik')w=P.map(()=>1/P.length);else if(PG.method=='grid'){const a=P.map(q=>{const hx=q.hx,hy=q.hy;let s=0;p.pr.forEach(r=>{let c=r;c=clipHP(c,1,0,q.x+hx);c=clipHP(c,-1,0,-(q.x-hx));c=clipHP(c,0,1,q.y+hy);c=clipHP(c,0,-1,-(q.y-hy));if(c.length>2)s+=parea(c)});return s}),sm=a.reduce((x,y)=>x+y,0);p.cover=p.area>0?sm/p.area:0;w=a.map(v=>sm>0?v/sm:0)}else if(PG.method=='isohyet')w=idwW(p.pr,P,PG.pw);else{const a=P.map(()=>0);p.pr.forEach(r=>P.forEach((q,i)=>{const c=cellOf(r,i,P);if(c.length>2)a[i]+=parea(c)}));w=a.map(v=>p.area>0?v/p.area:0)}return{poly:p,w}});
 const on=per.filter(e=>e.poly.on),A=on.reduce((a,e)=>a+e.poly.area,0),tot=P.map((q,i)=>A>0?on.reduce((a,e)=>a+e.w[i]*e.poly.area,0)/A:0);
 return{P,per,tot,A,ctx}}
function pgSeries(C){const cor=okCF(),[y0,y1]=YR,maps=C.P.map(q=>{const s=GPMALL.find(x=>x.name==q.name),m=new Map();s.pts.forEach(([t,v])=>{const y=yrOf(t);if(isNaN(v)||v<0||y<y0||y>y1)return;m.set(t,cor?v*coefAt(t):v)});return m});
 const days=new Set();maps.forEach(m=>m.forEach((v,t)=>days.add(t)));const ds=[...days].sort((a,b)=>a-b),res=C.per.map(()=>({by:{},cnt:{}})),nm=maps.length,vt=new Array(nm);
 const t0=PG.date?Date.parse(PG.date+'T00:00:00Z'):NaN;
 ds.forEach(t=>{const y=yrOf(t);for(let i=0;i<nm;i++)vt[i]=maps[i].get(t);C.per.forEach((e,k)=>{const w=e.w;let n=0,d=0;for(let i=0;i<nm;i++){const v=vt[i];if(v!==undefined&&w[i]>0){n+=w[i]*v;d+=w[i]}}if(d>0){const a=n/d,r=res[k];r.cnt[y]=(r.cnt[y]||0)+1;if(!(y in r.by)||a>r.by[y])r.by[y]=a;if(t===t0)r.at=a}})});
 return res.map(r=>{const x=Object.keys(r.by).filter(y=>r.cnt[y]>=300).sort().map(y=>r.by[y]);let q=null;try{q=qFor(x,pgDist())}catch(e){}const i=R.T.indexOf(PG.T);return{x,mean:x.length?HM.mean(x):NaN,qT:q&&i>=0?q[i]:NaN,at:r.at}})}
function pgValuesAt(C){const t0=Date.parse(PG.date+'T00:00:00Z'),cor=okCF();return C.P.map(q=>{const s=GPMALL.find(x=>x.name==q.name),e=s.pts.find(p=>p[0]===t0);return e&&!isNaN(e[1])&&e[1]>=0?(cor?e[1]*coefAt(t0):e[1]):NaN})}
function pgContours(C,vals,bb,pw){const nx=70,ny=70,F=[],pts=C.P.map((q,i)=>({x:q.x,y:q.y,v:vals[i]})).filter(p=>isFinite(p.v));if(!pts.length)return null;
 const X=i=>bb[0]+(bb[2]-bb[0])*i/nx,Y=j=>bb[1]+(bb[3]-bb[1])*j/ny;let mn=Infinity,mx=-Infinity;
 for(let j=0;j<=ny;j++){F[j]=[];for(let i=0;i<=nx;i++){const x=X(i),y=Y(j);let v,s=0,num=0,hit=null;pts.forEach(p=>{const d=Math.hypot(p.x-x,p.y-y);if(d<1e-6)hit=p.v;else{const w=1/Math.pow(d,pw);s+=w;num+=w*p.v}});v=hit!==null?hit:num/s;F[j][i]=v;mn=Math.min(mn,v);mx=Math.max(mx,v)}}
 const step=nice((mx-mn)/6||1),segs=[];for(let L=Math.ceil(mn/step)*step;L<=mx;L+=step){const S=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=F[j][i],b=F[j][i+1],c=F[j+1][i+1],d=F[j+1][i],cs=(a>L?1:0)|(b>L?2:0)|(c>L?4:0)|(d>L?8:0);if(cs==0||cs==15)continue;
   const I=(v1,v2,p1,p2)=>{const t=(L-v1)/(v2-v1);return[p1[0]+t*(p2[0]-p1[0]),p1[1]+t*(p2[1]-p1[1])]},pa=[X(i),Y(j)],pb=[X(i+1),Y(j)],pc=[X(i+1),Y(j+1)],pd=[X(i),Y(j+1)],E=[()=>I(a,b,pa,pb),()=>I(b,c,pb,pc),()=>I(d,c,pd,pc),()=>I(a,d,pa,pd)],
   T={1:[[3,0]],14:[[3,0]],2:[[0,1]],13:[[0,1]],3:[[3,1]],12:[[3,1]],4:[[1,2]],11:[[1,2]],5:[[3,0],[1,2]],10:[[0,1],[2,3]],6:[[0,2]],9:[[0,2]],7:[[3,2]],8:[[3,2]]}[cs];T.forEach(([e1,e2])=>S.push([E[e1](),E[e2]()]))}
  segs.push({L,S})}
 return{segs,mn,mx,step,F,nx,ny,X,Y}}
function isoVals(C){if(!C||!C.P.length)return null;if(PG.iv==='date')return PG.date?pgValuesAt(C):null;const cor=okCF(),[y0,y1]=YR,i=R.T.indexOf(PG.T);
 return C.P.map(q=>{const s=GPMALL.find(x=>x.name==q.name),by={},cn={};s.pts.forEach(([t,v])=>{const y=yrOf(t);if(isNaN(v)||v<0||y<y0||y>y1)return;const w=cor?v*coefAt(t):v;cn[y]=(cn[y]||0)+1;if(!(y in by)||w>by[y])by[y]=w});
  const x=Object.keys(by).filter(y=>cn[y]>=300).map(y=>by[y]);if(x.length<3)return NaN;if(PG.iv==='mean')return HM.mean(x);let q2=null;try{q2=qFor(x,pgDist())}catch(e){}return q2&&i>=0?q2[i]:NaN})}
function isoCol(t){const a=[[239,246,255],[147,197,253],[37,99,235],[30,58,138]],k=Math.min(2.999,Math.max(0,t*3)),j=Math.floor(k),u=k-j;return `rgb(${a[j].map((v,n)=>Math.round(v+(a[j+1][n]-v)*u)).join(',')})`}
function dasLuar(){const ps=HidroBatas.poligon();if(DLC&&DLC.ps===ps&&DLC.n===ps.length)return DLC.L;const K=v=>(+v[0]).toFixed(7)+','+(+v[1]).toFixed(7),E=new Map();
 ps.forEach(p=>(p.rings||[]).forEach(r=>{const n=r.length-(r.length>1&&K(r[0])===K(r[r.length-1])?1:0);for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],ka=K(a),kb=K(b);if(ka===kb)continue;const k=ka<kb?ka+'|'+kb:kb+'|'+ka,e=E.get(k);if(e)e.n++;else E.set(k,{n:1,s:[a,b]})}}));
 const seg=[...E.values()].filter(e=>e.n===1).map(e=>e.s),by=new Map();seg.forEach((q,i)=>[0,1].forEach(j=>{const k=K(q[j]);if(!by.has(k))by.set(k,[]);by.get(k).push(i)}));
 const used=new Set(),L=[];seg.forEach((q,i)=>{if(used.has(i))return;used.add(i);const l=[q[0],q[1]];for(const d of [1,0])for(;;){const end=d?l[l.length-1]:l[0],nx=(by.get(K(end))||[]).find(j=>!used.has(j));if(nx==null)break;used.add(nx);const t=seg[nx],o=K(t[0])===K(end)?t[1]:t[0];d?l.push(o):l.unshift(o)}L.push(l)});
 const luar=dasTepi(L,ps);DLC={ps,n:ps.length,L:luar};return luar}
// Rantai pendek yang kedua sisinya berada di dalam sub-DAS adalah tepi bersama yang simpulnya sedikit berbeda, bukan batas luar
function dasTepi(L,ps){const pj=l=>l.reduce((s,v,i)=>i?s+Math.hypot(v[0]-l[i-1][0],v[1]-l[i-1][1]):0,0),P=L.map(pj),mx=Math.max(...P);let bb=[Infinity,Infinity,-Infinity,-Infinity];L.forEach(l=>l.forEach(v=>{bb=[Math.min(bb[0],v[0]),Math.min(bb[1],v[1]),Math.max(bb[2],v[0]),Math.max(bb[3],v[1])]}));
 const e=Math.max(bb[2]-bb[0],bb[3]-bb[1])/1000,di=(x,y)=>ps.some(p=>(p.rings||[]).some(r=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}));
 return L.filter((l,i)=>{if(P[i]>mx*.1||l.length<2)return true;let n=0,k=0;for(const t of [.25,.5,.75]){const j=Math.min(l.length-2,Math.floor(t*(l.length-1))),a=l[j],b=l[j+1],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,u=-(b[1]-a[1])/d*e,v=(b[0]-a[0])/d*e;n++;if(di(x+u,y+v)&&di(x-u,y-v))k++}return k<n})}
function lyrBB(k,C){const bb=a=>{if(!a.length)return null;let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;a.forEach(v=>{w=Math.min(w,v[0]);e=Math.max(e,v[0]);s=Math.min(s,v[1]);n=Math.max(n,v[1])});return[w,s,e,n]};
 const das=()=>{const a=[];PG.polys.filter(p=>p.on).forEach(p=>p.rings.forEach(r=>r.forEach(v=>a.push(v))));return a},cells=()=>{const a=[];GPMALL.forEach(s=>{const c=PG.coords[s.name];if(c&&isFinite(c.lon))a.push([c.lon-c.dx,c.lat-c.dy],[c.lon+c.dx,c.lat+c.dy])});return a};
 if(k==='dem'&&PG.dem)return[PG.dem.w,PG.dem.s,PG.dem.e,PG.dem.n];if(k==='das'&&PG.das)return bb(PG.das.rings.flat());if(k==='das'||k==='sub'||k==='iso'||k==='pct'||k==='lc'||k==='soil'||k==='cn')return bb(das());if(k==='riv'){const a=[];PG.rivers.forEach(r=>r.pts.forEach(v=>a.push(v)));return bb(a)}if(k==='gpm'||k==='pts'||k==='thi')return bb(cells());
 if(k==='all')return bb([...das(),...cells()]);return null}
function lyrPanel(C){if(PG.hide.cn===undefined)PG.hide.cn=true;if(PG.hide.pct===undefined)PG.hide.pct=true;const L=[['dem','DEM (elevasi)',!!PG.dem,'<span style="display:inline-block;width:18px;height:10px;border-radius:2px;background:linear-gradient(90deg,#2c7bb6,#ffffbf,#a6611a)"></span>'],
 ['das','Batas DAS',PG.polys.length>0,'<svg width="18" height="10"><line x1="0" y1="5" x2="18" y2="5" stroke="#fff" stroke-width="4.4"/><line x1="0" y1="5" x2="18" y2="5" stroke="#111827" stroke-width="2.4"/></svg>'],
 ['sub','Batas sub-DAS',PG.polys.length>1,'<svg width="18" height="10"><line x1="0" y1="5" x2="18" y2="5" stroke="#fff" stroke-width="3.4"/><line x1="0" y1="5" x2="18" y2="5" stroke="'+SBW+'" stroke-width="1.5"/></svg>'],
 ['lc','Tutupan lahan',!!PG.lc,'<svg width="18" height="10" style="flex:none"><rect x="0" y="1" width="6" height="8" fill="#2f8f46"/><rect x="6" y="1" width="6" height="8" fill="#f1d24c"/><rect x="12" y="1" width="6" height="8" fill="#e06c57"/></svg>'],
 ['soil','Jenis tanah',!!PG.soil,'<svg width="18" height="10" style="flex:none"><rect x="0" y="1" width="6" height="8" fill="#f3e2a4"/><rect x="6" y="1" width="6" height="8" fill="#b8733a"/><rect x="12" y="1" width="6" height="8" fill="#7a4a2a"/></svg>'],
 ['cn','CN (AMC II)',!!(typeof CNC!=='undefined'&&CNC&&CNC.both&&CNC.grid),'<span style="display:inline-block;width:18px;height:10px;border-radius:2px;background:linear-gradient(90deg,#1a9850,#fee08b,#d73027)"></span>'],
 ['riv','Sungai',PG.rivers.length>0,'<svg width="18" height="10"><path d="M0 7 Q5 1 9 5 T18 3" fill="none" stroke="#0369a1" stroke-width="2"/></svg>'],
 ['gpm','Sel GPM',C&&C.P.length>0,'<svg width="18" height="10"><rect x="1" y="1" width="16" height="8" fill="#93c5fd" fill-opacity=".5" stroke="#2563eb" stroke-dasharray="2 1.5"/></svg>'],
 ['pts','Titik GPM',C&&C.P.length>0,'<svg width="18" height="10"><circle cx="9" cy="5" r="4" fill="#2563eb" stroke="#fff"/></svg>'],
 ['thi','Poligon Thiessen',PG.method==='thiessen'&&C&&C.P.length>0,'<svg width="18" height="10"><path d="M1 1h8v8H1z" fill="#f59e0b" fill-opacity=".45" stroke="#f59e0b"/><path d="M9 1h8v8H9z" fill="#10b981" fill-opacity=".45" stroke="#10b981"/></svg>'],
 ['pct','% luas sub-DAS per sel GPM',PG.method==='grid'&&C&&C.P.length>0&&PG.polys.length>0,'<svg width="20" height="11" style="flex:none"><rect x=".5" y=".5" width="19" height="10" rx="2" fill="#fff" stroke="#d1d5db"/><text x="4" y="8.5" font-size="7" font-weight="700" text-anchor="middle" fill="#2563eb">%</text><text x="10" y="8.5" font-size="7" font-weight="700" text-anchor="middle" fill="#0d9488">%</text><text x="16" y="8.5" font-size="7" font-weight="700" text-anchor="middle" fill="#16a34a">%</text></svg>'],
 ['iso','Isohyet',PG.method==='isohyet'&&C&&C.P.length>0,'<span style="display:inline-block;width:18px;height:10px;border-radius:2px;background:linear-gradient(90deg,#eff6ff,#2563eb,#1e3a8a)"></span>']].filter(q=>q[2]);
 return `<div class="lyrbar"><div class="lyrtl"><b>Lapisan</b><span class="sm">centang untuk tampil, geser untuk opacity · ${ico('zoom')} zoom ke lapisan</span></div><div class="lyrls">${L.map(([k,t,,sym])=>`<div class="lyr"><label class="ck"><input type="checkbox" data-ly="${k}" ${PG.hide[k]?'':'checked'}> ${sym} ${t}</label><button type="button" class="btn ib" data-zl="${k}" title="Zoom ke ${t}" aria-label="Zoom ke ${t}">${ico('zoom')}</button>${HidroTemaPeta.geser(k,t)}</div>`).join('')}</div></div>`}
function lyrZoom(bb){if(!bb)return;PG.zoomBB=bb;PG.pl.lv=null;pgRender();if(LF.map)try{LF.map.fitBounds([[bb[1],bb[0]],[bb[3],bb[2]]],{padding:[20,20]})}catch(_){}}
// Tabel bobot dipakai kartu Bobot titik GPM dan lampiran peta dalam satu kali gambar (C yang sama): dihitung sekali
const WTS=new WeakMap();
function wTab(C){if(!C||!C.P.length||!(C.A>0))return null;const k=JSON.stringify([PG.T,pgKunci(),PG.iv,AWm]),s=WTS.get(C);if(s&&s.k===k&&s.R===R)return s.v;const v=wTabHit(C);WTS.set(C,{k,R,v});return v}
function wTabHit(C){const T=PG.T,dist=pgDist(),i=R.T.indexOf(T),cor=okCF(),[y0,y1]=YR;
 const ser=s=>{const by={},cn={},m=new Map();s.pts.forEach(([t,v])=>{const y=yrOf(t);if(isNaN(v)||v<0||y<y0||y>y1)return;const w=cor?v*coefAt(t):v;m.set(t,w);cn[y]=(cn[y]||0)+1;if(!(y in by)||w>by[y])by[y]=w});return{m,x:Object.keys(by).filter(y=>cn[y]>=300).map(y=>by[y])}};
 const S=C.P.map(q=>ser(GPMALL.find(x=>x.name==q.name))),qd=x=>{try{const q=qFor(x,dist);return q&&i>=0?q[i]:NaN}catch(e){return NaN}};
 const rows=C.P.map((q,k)=>{const c=PG.coords[q.name],x=S[k].x;return{name:q.name,lon:c.lon,lat:c.lat,w:C.tot[k],a:C.tot[k]*C.A,pm:x.length>=3?HM.mean(x):NaN,pd:x.length>=5?qd(x):NaN}});
 const days=new Set();S.forEach(s=>s.m.forEach((v,t)=>days.add(t)));const by={},cn={};[...days].forEach(t=>{let n=0,d=0;S.forEach((s,k)=>{const v=s.m.get(t);if(v!==undefined&&C.tot[k]>0){n+=C.tot[k]*v;d+=C.tot[k]}});if(d>0){const y=yrOf(t),a=n/d;cn[y]=(cn[y]||0)+1;if(!(y in by)||a>by[y])by[y]=a}});
 const xa=Object.keys(by).filter(y=>cn[y]>=300).map(y=>by[y]),sw=rows.reduce((a,r)=>a+r.w,0),ok=v=>rows.every(r=>r.w<=0||isFinite(r[v]));
 let ref=NaN;try{const q=qFor(R.am,dist);ref=q&&i>=0?q[i]:NaN}catch(e){}
 return{ref,refM:R.mean,refL:AW?'hujan areal berbobot ('+AWm+')':'rata-rata aritmetik '+GPMALL.length+' titik GPM',ap:!!AW,des:PG.iv==='design',rows,A:C.A,sw,aM:ok('pm')?rows.reduce((a,r)=>a+r.w*(r.pm||0),0)/sw:NaN,aD:ok('pd')?rows.reduce((a,r)=>a+r.w*(r.pd||0),0)/sw:NaN,bM:xa.length>=3?HM.mean(xa):NaN,bD:xa.length>=5?qd(xa):NaN,nY:xa.length,T,dist,cor}}
function wTabHtml(C){const W=wTab(C);if(!W)return '';const g=(v,d)=>isFinite(v)?f(v,d):'-',sd=PG.iv!=='date';
 return `
 <div class="sc"><table><tr><th>Titik</th><th>Pusat sel (BT; LS)</th><th>Luas pengaruh Aᵢ (km²)</th><th>Bobot Wᵢ (%)</th><th>Rata-rata maks. tahunan Pᵢ (mm)</th><th>Wᵢ·Pᵢ (mm)</th>${W.des?`<th>R${f(W.T,W.T%1?2:0)} ${ML[W.dist]} Pᵢ (mm)</th><th>Wᵢ·Pᵢ (mm)</th>`:''}</tr>
 ${W.rows.map(r=>`<tr${r.w>0?'':' style="opacity:.55"'}><td><b>${esc(r.name)}</b></td><td>${f(r.lon,3)}; ${f(Math.abs(r.lat),3)}</td><td>${f(r.a,2)}</td><td>${f(r.w*100,2)}</td><td>${g(r.pm,1)}</td><td>${g(r.w*r.pm,2)}</td>${W.des?`<td>${g(r.pd,1)}</td><td>${g(r.w*r.pd,2)}</td>`:''}</tr>`).join('')}
 <tr style="font-weight:700"><td>Jumlah</td><td></td><td>${f(W.A*W.sw,2)}</td><td>${f(W.sw*100,2)}</td><td></td><td>${g(W.aM,1)}</td>${W.des?`<td></td><td>${g(W.aD,1)}</td>`:''}</tr></table></div>`}
// perbandingan cara (a) dan (b) menghitung hujan wilayah, dilipat di kartu yang sama
function wBanding(C){const W=wTab(C);if(!W)return '';const g=(v,d)=>isFinite(v)?f(v,d):'-';
 return `<details class="lip" id="wbbox"${PG.wbOpen?' open':''}><summary>Perbandingan dua cara menghitung hujan wilayah</summary><div>
 <div class="sc"><table><tr><th>Cara</th><th>Rata-rata maks. tahunan (mm)</th>${W.des?`<th>R${f(W.T,W.T%1?2:0)} ${ML[W.dist]} (mm)</th>`:''}</tr>
 <tr><td>(a) Bobot dikalikan nilai tiap titik (jumlah baris tabel di atas)</td><td>${g(W.aM,1)}</td>${W.des?`<td>${g(W.aD,1)}</td>`:''}</tr>
 <tr><td><b>(b) Bobot dikalikan hujan harian, lalu maksimum tahunan hujan wilayah, lalu analisis frekuensi</b></td><td><b>${g(W.bM,1)}</b></td>${W.des?`<td><b>${g(W.bD,1)}</b></td>`:''}</tr>
 <tr><td>Selisih (a) terhadap (b)</td><td>${isFinite(W.aM/W.bM)?f((W.aM/W.bM-1)*100,1)+'%':'-'}</td>${W.des?`<td>${isFinite(W.aD/W.bD)?f((W.aD/W.bD-1)*100,1)+'%':'-'}</td>`:''}</tr>
 <tr style="background:var(--sf2,rgba(127,127,127,.08))"><td>Digunakan tab Analisis frekuensi &amp; hidrograf saat ini: ${esc(W.refL)}</td><td>${g(W.refM,1)}</td>${W.des?`<td>${g(W.ref,1)}</td>`:''}</tr></table></div>
 <div class="sm mt">Cara (b) lebih tepat, karena hujan maksimum di tiap titik tidak terjadi pada hari yang sama, sehingga cara (a) cenderung menaksir terlalu besar.</div></div></details>`}
function gridRegular(){const c=GPMALL.map(s=>PG.coords[s.name]).filter(c=>c&&isFinite(c.lon)&&isFinite(c.lat));if(c.length<3)return false;
 const chk=a=>{const u=[...new Set(a.map(v=>+v.toFixed(6)))].sort((x,y)=>x-y);if(u.length<2)return true;const d=[];for(let i=1;i<u.length;i++)d.push(u[i]-u[i-1]);const m=Math.min(...d);return d.every(x=>Math.abs(x/m-Math.round(x/m))<0.02)};
 const dx=c.map(q=>q.dx).filter(isFinite),dy=c.map(q=>q.dy).filter(isFinite),same=a=>!a.length||a.every(v=>Math.abs(v-a[0])<1e-6);return chk(c.map(q=>q.lon))&&chk(c.map(q=>q.lat))&&same(dx)&&same(dy)}
function gridIx(C){if(!C||!C.P.length)return null;const rows=PG.polys.filter(p=>p.on&&p.pr).map(p=>{const a=C.P.map(q=>{let s=0;p.pr.forEach(r=>{let c=r;c=clipHP(c,1,0,q.x+q.hx);c=clipHP(c,-1,0,-(q.x-q.hx));c=clipHP(c,0,1,q.y+q.hy);c=clipHP(c,0,-1,-(q.y-q.hy));if(c.length>2)s+=parea(c)});return s}),sa=a.reduce((x,y)=>x+y,0);return{name:p.name,area:p.area,a,pct:a.map(v=>p.area>0?v/p.area*100:0),cover:p.area>0?sa/p.area*100:0}});
 const A=rows.reduce((x,r)=>x+r.area,0),ta=C.P.map((_,k)=>rows.reduce((x,r)=>x+r.a[k],0)),st=ta.reduce((x,y)=>x+y,0);return{rows,P:C.P.map(q=>q.name),A,ta,tp:ta.map(v=>A>0?v/A*100:0),cover:A>0?st/A*100:0}}
function gridIxHtml(C){const G=gridIx(C);if(!G||!G.rows.length)return '';const z=v=>v>0.005?f(v,2):'–';
 return `<details class="lip" id="irisbox"${PG.irOpen?' open':''}><summary>Persentase luas sub-DAS terhadap sel GPM</summary><div>
 <div class="sc"><table><tr><th>Sub-DAS</th><th>Luas (km²)</th>${G.P.map(n=>`<th>${esc(n)}</th>`).join('')}<th>Tertutup sel (%)</th></tr>
 ${G.rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${f(r.area,2)}</td>${r.pct.map((v,k)=>`<td>${v>0.005?`<b>${f(v,1)}%</b><br><span class="sm">${z(r.a[k])} km²</span>`:'–'}</td>`).join('')}<td>${f(r.cover,1)}</td></tr>`).join('')}
 <tr style="font-weight:700"><td>Seluruh DAS</td><td>${f(G.A,2)}</td>${G.tp.map((v,k)=>`<td>${v>0.005?`${f(v,1)}%<br><span class="sm">${z(G.ta[k])} km²</span>`:'–'}</td>`).join('')}<td>${f(G.cover,1)}</td></tr></table></div>
 <div class="sm mt">Persentase = luas irisan ÷ luas sub-DAS. Kolom "Tertutup sel" kurang dari 100% berarti sebagian sub-DAS berada di luar sel GPM yang berkoordinat.</div></div></details>`}
function plPage2(C){const G=gridIx(C),W2=wTab(C);if(!G||!G.rows.length)return '';const {W,H}=plDims(),m=10,P=PG.pl,L=P.ori==='L';let g=`<rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/><rect x="${m}" y="${m}" width="${W-2*m}" height="${H-2*m}" fill="none" stroke="#111827" stroke-width=".5"/>`;
 const x0=m+5,w=W-2*m-10;let y=m+9;g+=`<text x="${x0}" y="${y}" font-size="5" font-weight="700" fill="#111827" class="notr">${esc(P.title||plTr(HidroTemaPeta.awalan()))} — ${plTr('Lampiran data sekunder')}</text>`;y+=5;
 g+=`<text x="${x0}" y="${y}" font-size="2.8" fill="#4b5563" class="notr">${[PGM.grid,`Hujan GPM IMERG harian ${YR[0]}–${YR[1]}`+(okCF()?' (terkoreksi)':''),`Luas DAS ${f(G.A,2)} km²`].map(plTr).join(' · ')}</text>`;y+=6;
 const n=G.P.length,cw0=Math.min(30,w*.13),cw1=16,cwE=16,cw=(w-cw0-cw1-cwE)/n,lr=3.8,l2h=W2?(11+(W2.rows.length+3)*lr+5):0,rh=Math.max(3.6,Math.min(6.4,(H-m-10-y-20-l2h)/(G.rows.length+1))),two=rh>=5;
 const cell=(cx,cy,wd,t,opt={})=>`<text x="${cx+(opt.l?1:wd-1)}" y="${cy}" font-size="${opt.fs||2.4}" ${opt.l?'':'text-anchor="end"'} ${opt.b?'font-weight="700"':''} fill="${opt.c||'#111827'}">${t}</text>`;
 g+=`<text x="${x0}" y="${y+3}" font-size="3.2" font-weight="700" fill="#111827">Tabel L1. Persentase luas sub-DAS terhadap sel GPM${two?' (% dan luas irisan km²)':' (%)'}</text>`;y+=6;
 const hx=[x0,x0+cw0,x0+cw0+cw1,...G.P.map((_,k)=>x0+cw0+cw1+(k+1)*cw)];g+=`<rect x="${x0}" y="${y}" width="${w}" height="6" fill="#e5e7eb"/>`;g+=cell(x0,y+4,cw0,'Sub-DAS',{l:1,b:1})+cell(x0+cw0,y+4,cw1,'Luas (km²)',{b:1});G.P.forEach((nm,k)=>g+=cell(x0+cw0+cw1+k*cw,y+4,cw,esc(nm),{b:1}));g+=cell(x0+cw0+cw1+n*cw,y+4,cwE,'Tertutup (%)',{b:1});y+=6;
 const row=(r,bold,shade)=>{if(shade)g+=`<rect x="${x0}" y="${y}" width="${w}" height="${rh}" fill="#f9fafb"/>`;const ty=y+(two?rh*.45:rh*.72);g+=cell(x0,ty,cw0,esc(r.name),{l:1,b:bold})+cell(x0+cw0,ty,cw1,f(r.area,2),{b:bold});
  r.pct.forEach((v,k)=>{const cx=x0+cw0+cw1+k*cw;if(v>0.005){g+=cell(cx,ty,cw,f(v,1)+'%',{b:bold});if(two)g+=cell(cx,y+rh*.88,cw,f(r.a[k],2)+' km²',{fs:1.9,c:'#6b7280'})}else g+=cell(cx,ty,cw,'–',{c:'#9ca3af'})});g+=cell(x0+cw0+cw1+n*cw,ty,cwE,f(r.cover,1),{b:bold});g+=`<line x1="${x0}" x2="${x0+w}" y1="${y+rh}" y2="${y+rh}" stroke="#e5e7eb" stroke-width=".2"/>`;y+=rh};
 G.rows.forEach((r,i)=>row(r,0,i%2));row({name:'Seluruh DAS',area:G.A,pct:G.tp,a:G.ta,cover:G.cover},1,0);g+=`<rect x="${x0}" y="${y-rh*(G.rows.length+1)-6}" width="${w}" height="${rh*(G.rows.length+1)+6}" fill="none" stroke="#9ca3af" stroke-width=".25"/>`;y+=8;
 if(W2&&y+l2h<=H-m-9){const tw=w,fr=W2.des?[.1,.2,.12,.1,.14,.1,.14,.1]:[.12,.24,.16,.14,.2,.14],cwz=fr.map(v=>v*tw),c=cwz.map((_,k)=>x0+cwz.slice(0,k).reduce((a,b)=>a+b,0)),hd=['Titik','Pusat sel (BT; LS)','Luas Aᵢ (km²)','Bobot Wᵢ (%)','Rata-rata maks. (mm)','Wᵢ·Pᵢ',`R${f(W2.T,W2.T%1?2:0)} ${ML[W2.dist]}`,'Wᵢ·Pᵢ'].slice(0,fr.length);
  g+=`<text x="${x0}" y="${y+3}" font-size="3.2" font-weight="700" fill="#111827">Tabel L2. Bobot titik GPM untuk seluruh DAS<tspan> (</tspan><tspan>${PGM[PG.method]}</tspan><tspan>)</tspan></text>`;y+=6;g+=`<rect x="${x0}" y="${y}" width="${tw}" height="5" fill="#e5e7eb"/>`;hd.forEach((t,k)=>g+=cell(c[k],y+3.5,cwz[k],esc(t),{b:1,l:k<2,fs:2.3}));y+=5;
  const vv=(v,d)=>isFinite(v)?f(v,d):'-';W2.rows.forEach((r,i)=>{if(i%2)g+=`<rect x="${x0}" y="${y}" width="${tw}" height="${lr}" fill="#f9fafb"/>`;[[r.name,1],[f(r.lon,3)+'; '+f(Math.abs(r.lat),3),1],[f(r.a,2)],[f(r.w*100,2)],[vv(r.pm,1)],[vv(r.w*r.pm,2)],[vv(r.pd,1)],[vv(r.w*r.pd,2)]].slice(0,fr.length).forEach(([t,l],k)=>g+=cell(c[k],y+3,cwz[k],t,{l,fs:2.3}));y+=lr});
  [['Jumlah — cara (a)',f(W2.A*W2.sw,2),f(W2.sw*100,2),vv(W2.aM,1),vv(W2.aD,1)],['Cara (b) seri harian wilayah','','',vv(W2.bM,1),vv(W2.bD,1)],['Digunakan analisis & hidrograf: '+(W2.ap?'hujan areal berbobot':W2.refL),'','',vv(W2.refM,1),vv(W2.ref,1)]].forEach(r=>{g+=cell(c[0],y+3,cwz[0]+cwz[1]+cwz[2]*.4,r[0],{l:1,b:1,fs:2.3})+cell(c[2],y+3,cwz[2],r[1],{b:1,fs:2.3})+cell(c[3],y+3,cwz[3],r[2],{b:1,fs:2.3})+cell(c[5],y+3,cwz[5],r[3],{b:1,fs:2.3})+(W2.des?cell(c[7],y+3,cwz[7],r[4],{b:1,fs:2.3}):'');y+=lr});
  g+=`<text x="${x0}" y="${y+3.5}" font-size="2.2" fill="#6b7280"><tspan>${W2.ap?'Bobot sudah digunakan di semua analisis.':'Bobot belum digunakan analisis (hidrograf masih menggunakan rata-rata aritmetik).'}</tspan><tspan> </tspan><tspan>Cara (b) lebih tepat: hujan maksimum di tiap titik tidak terjadi pada hari yang sama.</tspan><tspan> Rujukan: Thiessen (1911); NPTEL Hydrology Modul 3; NWS Basic Hydrology Unit 3.</tspan></text>`}
 else if(W2)g+=`<text x="${x0}" y="${y+3}" font-size="2.6" fill="#6b7280">Tabel bobot titik GPM tidak muat di halaman ini; lihat ekspor Excel (sheet Bobot_Titik_GPM).</text>`;
 g+=`<text x="${x0}" y="${H-m-3}" font-size="2.4" fill="#6b7280" class="notr">${[PG.msg&&PG.msg.startsWith('Data bawaan')?'Batas DAS dan sungai: KMZ DTA Hulu Bendungan dan Sungai Way Apu':'Batas DAS dan sungai: KML/KMZ unggahan',plTr('Dibuat')+' '+new Date().toLocaleDateString(LOC,{day:'numeric',month:'long',year:'numeric'})].map(plTr).join(' · ')}</text><text x="${W-m-5}" y="${H-m-3}" font-size="2.4" text-anchor="end" fill="#6b7280">Halaman 2 dari 2</text>`;
 return `<svg id="plsvg2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" font-family="Arial, Helvetica, sans-serif" style="width:100%;height:auto;display:block;background:#fff;border:1px solid var(--bd);border-radius:4px;margin-top:10px" role="img" aria-label="Halaman 2: lampiran data sekunder">${g}</svg>`}
// peta tab 3 selalu memakai distribusi Pemilihan metode tab 4 (#iM), satu sumber (Des 2026)
function pgDist(){const e=document.getElementById('iM');return e&&ML[e.value]?e.value:'gev'}
// PGR = hasil hujan (R) saat tab 3 dan Plotting peta terakhir digambar; hujan berganti (rentang tahun, koreksi bias) = digambar ulang
let PGR=null,PGT=0;
const pgKunci=()=>{const m=pgDist();return /^gevK/.test(m)?m+KAP:m};// kappa hanya berpengaruh pada GEV kappa
function pgIkut(){const d=pgKunci(),hujan=PGR!==R;if(PG._d===d&&!hujan)return;PG._d=d;
 // hanya warna hujan di peta yang berganti; data sub-DAS tetap, jadi hidrograf tab 5 tidak dihitung ulang (sensitivitas-subdas.js)
 if((hujan||PG.iv==='design')&&document.getElementById('p6'))try{PG.hanyaHujan=true;pgRender()}catch(_){}finally{PG.hanyaHujan=false}}
function pgIkutHujan(){clearTimeout(PGT);PGT=setTimeout(()=>{if(PGR!==R)pgIkut()},120)}
