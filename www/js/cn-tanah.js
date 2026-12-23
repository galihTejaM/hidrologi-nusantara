// Pecahan dari inti.js (perapian tahap E langkah 2, isi tidak diubah): tutupan lahan, jenis tanah, shapefile, dan CN (fungsi).
// Hanya deklarasi fungsi; dimuat sebelum inti.js sehingga sama dengan hoisting di inti.js. Status (let/const) dan
// perintah saat-buka tetap di inti.js dengan urutan asli.
async function unzipAll(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
 if(e<0)throw new Error('Berkas ZIP rusak atau bukan ZIP.');const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out=[],td=new TextDecoder();
 for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const fl=dv.getUint16(p+8,true),meth=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=td.decode(u8.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
  if(/\/$/.test(name)||/(^|\/)__MACOSX\//.test(name))continue;if(fl&1)throw new Error('ZIP berkata sandi (terenkripsi) tidak dapat dibuka.');
  const a=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),d=u8.subarray(a,a+cs);let data;
  if(meth===0)data=d;else if(meth===8){if(typeof DecompressionStream==='undefined')throw new Error('Peramban ini belum dapat membuka ZIP.');data=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
  else throw new Error('Metode kompresi ZIP ('+meth+') belum didukung. Simpan ulang ZIP dengan metode standar (Deflate).');out.push({name,data})}return out}
function shpRead(u8){const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);if(u8.length<100||dv.getInt32(0,false)!==9994)throw new Error('Berkas .shp tidak valid.');const st=dv.getInt32(32,true);
 if(![5,15,25].includes(st))throw new Error('Shapefile bukan poligon (tipe '+st+'). Pakai lapisan poligon.');const end=Math.min(dv.getInt32(24,false)*2,u8.length),out=[];let p=100;
 while(p+8<=end){const cl=dv.getInt32(p+4,false)*2,c=p+8;p=c+cl;if(cl<44||dv.getInt32(c,true)===0){out.push([]);continue}const np=dv.getInt32(c+36,true),nv=dv.getInt32(c+40,true),pa=c+44,pt=pa+4*np,R=[];
  for(let k=0;k<np;k++){const s=dv.getInt32(pa+4*k,true),e=k+1<np?dv.getInt32(pa+4*k+4,true):nv,r=[];for(let j=s;j<e;j++){const o=pt+16*j;r.push([dv.getFloat64(o,true),dv.getFloat64(o+8,true)])}if(r.length>=3)R.push(r)}out.push(R)}return out}
function dbfRead(u8,cpg){const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),n=dv.getUint32(4,true),hl=dv.getUint16(8,true),rl=dv.getUint16(10,true),F=[];
 for(let o=32;o+32<=hl&&u8[o]!==0x0D;o+=32){let nm='';for(let k=0;k<11&&u8[o+k];k++)nm+=String.fromCharCode(u8[o+k]);F.push({n:nm.trim(),t:String.fromCharCode(u8[o+11]),l:u8[o+16]})}
 const lab=(cpg||'').trim().toLowerCase(),cp=/1252|latin|8859/.test(lab)?'windows-1252':'utf-8',d1=new TextDecoder(cp,{fatal:cp==='utf-8'}),d2=new TextDecoder('windows-1252'),td=b=>{try{return d1.decode(b)}catch(_){return d2.decode(b)}},R=[];
 for(let i=0;i<n;i++){const b=hl+i*rl;if(b+rl>u8.length)break;let o=b+1;const a={};F.forEach(fd=>{const v=td(u8.subarray(o,o+fd.l)).replace(/\0/g,'').trim();o+=fd.l;if(fd.t==='N'||fd.t==='F'){const x=parseFloat(v);a[fd.n]=isFinite(x)?x:v}else a[fd.n]=v});R.push(a)}return{fields:F.map(x=>x.n),recs:R}}
function prjCrs(w){const s=String(w||'');if(!s.trim())return null;if(/^\s*GEOGCS/i.test(s))return{geo:true,name:'geografis (lintang/bujur)'};
 const P=k=>{const m=s.match(new RegExp('PARAMETER\\["'+k+'"\\s*,\\s*([-\\d.eE+]+)','i'));return m?+m[1]:undefined},nm=(s.match(/PROJCS\["([^"]+)"/i)||[])[1]||'';
 if(/Transverse_Mercator/i.test(s))return{lon0:P('central_meridian')||0,lat0:P('latitude_of_origin')||0,k0:P('scale_factor')||1,fe:P('false_easting')||0,fn:P('false_northing')||0,name:nm.replace(/_/g,' ')||'Transverse Mercator'};
 throw new Error('Sistem koordinat shapefile belum didukung'+(nm?' ('+nm+')':'')+'. Simpan ulang dalam WGS84 geografis (EPSG:4326) atau UTM.')}
function kmlFeats(txt){const doc=new DOMParser().parseFromString(txt,'text/xml');if(doc.getElementsByTagName('parsererror').length)throw new Error('Berkas KML tidak valid.');
 const co=s=>s.trim().split(/\s+/).map(q=>q.split(',').map(Number)).filter(a=>a.length>=2&&isFinite(a[0])&&isFinite(a[1])).map(a=>[a[0],a[1]]),fs=new Set(['name']),out=[];
 [...doc.getElementsByTagName('Placemark')].forEach(pm=>{const r=[];[...pm.getElementsByTagName('Polygon')].forEach(pg=>[...pg.getElementsByTagName('coordinates')].forEach(c=>{const q=co(c.textContent);if(q.length>=3)r.push(q)}));if(!r.length)return;
  const a={},nn=pm.getElementsByTagName('name')[0];a.name=((nn&&nn.textContent)||'').trim();
  [...pm.getElementsByTagName('SimpleData')].forEach(d=>{const k=d.getAttribute('name');if(k){a[k]=d.textContent.trim();fs.add(k)}});
  [...pm.getElementsByTagName('Data')].forEach(d=>{const k=d.getAttribute('name'),v=d.getElementsByTagName('value')[0];if(k&&v){a[k]=v.textContent.trim();fs.add(k)}});
  const ds=pm.getElementsByTagName('description')[0];if(ds&&Object.keys(a).length<2)[...ds.textContent.matchAll(/<td[^>]*>([^<]*)<\/td>\s*<td[^>]*>([^<]*)<\/td>/gi)].forEach(x=>{const k=x[1].trim();if(k&&!(k in a)){a[k]=x[2].trim();fs.add(k)}});
  out.push({a,r})});return{fields:[...fs],feats:out}}
function dasBB(){const P=PG.polys.filter(p=>p.on).length?PG.polys.filter(p=>p.on):PG.polys;if(!P.length)return null;let w=1e9,s=1e9,e=-1e9,n=-1e9;P.forEach(p=>p.rings.forEach(r=>r.forEach(v=>{if(v[0]<w)w=v[0];if(v[0]>e)e=v[0];if(v[1]<s)s=v[1];if(v[1]>n)n=v[1]})));const m=Math.max(e-w,n-s)*.05;return[w-m,s-m,e+m,n+m]}
async function cnLoad(files){const pool=[],td=new TextDecoder();if(files.length===1&&/\.json$/i.test(files[0].name)&&typeof cnaLoadFile==='function')return cnaLoadFile(files[0]);for(const fl of files){const buf=await fl.arrayBuffer(),u8=new Uint8Array(buf);
  if(u8[0]===0x52&&u8[1]===0x61&&u8[2]===0x72&&u8[3]===0x21||/\.rar$/i.test(fl.name))throw new Error(RARMSG);
  if(u8[0]===0x50&&u8[1]===0x4b)(await unzipAll(buf)).forEach(e=>pool.push(e));else pool.push({name:fl.name,data:u8})}
 const lyrs=[],BB=dasBB(),base=n=>n.replace(/\.[^.\/]+$/,'').toLowerCase(),notes=[];
 pool.filter(e=>/\.kml$/i.test(e.name)).forEach(e=>{const K=kmlFeats(td.decode(e.data));if(K.feats.length)lyrs.push({name:e.name.split('/').pop(),fields:K.fields,feats:K.feats,crs:'geografis (KML)'})});
 pool.filter(e=>/\.shp$/i.test(e.name)).forEach(e=>{const b=base(e.name),g=x=>pool.find(q=>base(q.name)===b&&new RegExp('\\.'+x+'$','i').test(q.name)),dbf=g('dbf'),prj=g('prj'),cpg=g('cpg'),nm=e.name.split('/').pop();
  const geo=shpRead(e.data),D=dbf?dbfRead(dbf.data,cpg?td.decode(cpg.data):''):{fields:[],recs:[]};if(!dbf)notes.push(nm+': berkas .dbf tidak ada, atribut kelas tidak terbaca.');
  let P=prj?prjCrs(td.decode(prj.data)):null,crs=P?P.name:'';const xs=[];geo.slice(0,50).forEach(R=>R.forEach(r=>r.slice(0,5).forEach(v=>xs.push(v))));
  if(!P){if(xs.every(v=>Math.abs(v[0])<=180&&Math.abs(v[1])<=90)){P={geo:true};crs='geografis (tanpa .prj, ditebak)'}else if(BB&&xs.every(v=>v[0]>1e5&&v[0]<9e5)){P=utmGuess((BB[0]+BB[2])/2,(BB[1]+BB[3])/2);crs=P.name+' (tanpa .prj, ditebak dari lokasi DAS)'}else throw new Error(nm+': berkas .prj tidak ada dan sistem koordinat tidak dapat ditebak.')}
  const cv=P.geo?v=>v:v=>tmInv(P,v[0],v[1]);lyrs.push({name:nm,fields:D.fields,crs,feats:geo.map((R,i)=>({a:D.recs[i]||{},r:R.map(r=>r.map(cv))})).filter(q=>q.r.length)})});
 if(!lyrs.length)throw new Error('Tidak ditemukan lapisan poligon di dalam berkas (perlu .shp beserta .dbf dan .prj, atau .kml/.kmz).');
 let nAll=0,nIn=0;lyrs.forEach(L=>{nAll+=L.feats.length;L.feats.forEach(q=>{let w=1e9,s=1e9,e=-1e9,n=-1e9;q.r.forEach(r=>r.forEach(v=>{if(v[0]<w)w=v[0];if(v[0]>e)e=v[0];if(v[1]<s)s=v[1];if(v[1]>n)n=v[1]}));q.bb=[w,s,e,n]});
  if(BB)L.feats=L.feats.filter(q=>q.bb[2]>=BB[0]&&q.bb[0]<=BB[2]&&q.bb[3]>=BB[1]&&q.bb[1]<=BB[3]);nIn+=L.feats.length});
 if(BB&&!nIn)throw new Error('Poligon pada berkas tidak bertampalan dengan batas DAS. Periksa sistem koordinat (.prj) atau lokasi data.');
 return{file:[...files].map(f=>f.name).join(', '),lyrs:lyrs.filter(L=>L.feats.length),li:0,map:{},note:(BB&&nIn<nAll?`${nIn.toLocaleString(LOC)} dari ${nAll.toLocaleString(LOC)} poligon berada di sekitar DAS (sisanya dibuang agar ringan). `:'')+notes.join(' ')}}
function cnField(kind,L){const ly=L.lyrs[L.li],re=kind==='lc'?/penutup|tutupan|land.?use|land.?cover|pl\d|kelas|class|tutup|ket|remark|desk|nama|name/i:/jenis|tanah|soil|ordo|great|grup|tekstur|textur|hsg|kelompok|nama|name|ket/i;
 const ok=fd=>{const s=new Set();ly.feats.forEach(q=>s.add(cnVal(q,fd)));return s.size>=1&&s.size<=300&&ly.feats.some(q=>typeof q.a[fd]==='string'&&isNaN(+q.a[fd]))};
 return ly.fields.find(fd=>re.test(fd)&&ok(fd))||ly.fields.find(ok)||ly.fields[0]||'name'}
function lcGuessId(t){const I=l=>{const k=cnIdx('Indonesia: '+l);return k<0?null:k};
 if(/rawa|swamp|gambut/.test(t))return I('Rawa');if(/tubuh air|badan air|danau|waduk|sungai|tambak|embung|bendungan|water|laut/.test(t))return I('Air tawar');
 if(/hutan|forest|mangrove/.test(t))return I('Hutan');if(/campur|kebun|perkebunan|plantation|agroforest/.test(t))return I('Kebun');if(/semak|belukar|shrub/.test(t))return I('Semak belukar');
 if(/tadah hujan|rainfed/.test(t))return I('Sawah tadah hujan');if(/sawah|padi|paddy/.test(t))return I('Sawah irigasi');if(/tegal|ladang|lahan kering|pertanian|cropland|tanaman|crop/.test(t))return I('Tanah ladang');
 if(/pasir|dune|gumuk/.test(t))return I('Pasir darat');if(/permukiman|pemukiman|perumahan|kampung|desa|kota|terbangun|bangunan|settlement|urban|built|bandara|pelabuhan|industri|jalan/.test(t))return I('Permukiman');
 if(/terbuka|tambang|galian|gundul|bare|mining|savan|padang|rumput|alang|grass/.test(t))return I('Padang rumput / tanah kosong');return null}
function lcGuess(s){const t=s.toLowerCase(),I=l=>{const k=cnLab().indexOf(l);return k<0?null:k};if(/awan|tidak ada data|no ?data/.test(t))return -1;if(PG.cnRef==='id')return lcGuessId(t);
 if(/awan|tidak ada data|no ?data/.test(t))return -1;if(/hutan|forest|mangrove/.test(t))return I(/primer|primary/.test(t)?'Hutan, tutupan baik':'Hutan, tutupan sedang');
 if(/tubuh air|badan air|danau|waduk|sungai|tambak|embung|bendungan|water|laut|rawa|swamp/.test(t))return CNT.length;
 if(/campur|kebun|perkebunan|plantation|agroforest/.test(t))return I('Kebun / hutan-rumput, sedang');if(/semak|belukar|shrub/.test(t))return I('Semak belukar, sedang');
 if(/sawah|padi|paddy|tegal|ladang|lahan kering|pertanian|cropland|tanaman|crop/.test(t))return I('Tanaman semusim, baris lurus, baik');
 if(/bandara|pelabuhan|industri|airport|port/.test(t))return I('Industri (72% kedap)');if(/jalan|road/.test(t))return I('Jalan aspal (termasuk bahu)');
 if(/permukiman|pemukiman|perumahan|kampung|desa|kota|terbangun|bangunan|settlement|urban|built/.test(t))return I('Permukiman kavling 1/4 acre (38% kedap)');
 if(/terbuka|tambang|galian|gundul|bare|mining/.test(t))return I('Lahan baru dikupas / tanah gundul');if(/savan|padang|rumput|alang|grass/.test(t))return I('Padang penggembalaan, sedang');return null}
function hsgGuess(s){const t=s.toLowerCase().trim(),m=t.match(/^(?:hsg\s*|kelompok\s*)?([abcd])$/)||t.match(/\bhsg\s*([abcd])\b/);if(m)return m[1].toUpperCase();
 if(/lempung liat berpasir|sandy clay loam/.test(t))return'C';if(/liat|clay/.test(t))return'D';if(/pasir|sand/.test(t))return'A';if(/lempung|geluh|debu|loam|silt/.test(t))return'B';
 if(/regosol|entisol|psamment/.test(t))return'A';if(/andosol|andisol|latosol|oxisol|kambisol|cambisol|inceptisol|brunizem/.test(t))return'B';
 if(/podsolik|podzolik|ultisol|mediteran|alfisol|aluvial|alluvial|fluvent|rensina|renzina|nitosol/.test(t))return'C';if(/grumusol|vertisol|litosol|organosol|gambut|histosol|planosol|glei|gley/.test(t))return'D';return null}
function cnClasses(kind){return cnClassesOf(PG[kind])}
function cnClassesOf(L){if(!L)return[];if(L._cl&&L._cl.k===L.li+'|'+L.field)return L._cl.v;const ly=L.lyrs[L.li],s=new Set();ly.feats.forEach(q=>s.add(cnVal(q,L.field)));const v=[...s].sort((a,b)=>a.localeCompare(b,'id'));L._cl={k:L.li+'|'+L.field,v};return v}
function cnRemap(kind,L0){const L=L0||PG[kind];L.field=L.field||cnField(kind,L);L.guess={};const D=L.def?(L.def[PG.cnRef==='id'?'id':'tr55']||L.def.all):null;cnClassesOf(L).forEach(c=>{if(!(c in L.map)){const g=D?(c in D?D[c]:null):kind==='lc'?lcGuess(c):hsgGuess(c);L.map[c]=g;L.guess[c]=g!==null}})}
function demSlope(){const D=PG.dem;if(!D)return null;if(DSL&&DSL.d===D)return DSL;const nx=D.nx,ny=D.ny,z=D.z,S=new Float32Array(nx*ny).fill(NaN),lat=(D.n+D.s)/2,dx=(D.e-D.w)/nx*111320*Math.cos(lat*Math.PI/180),dy=(D.n-D.s)/ny*110574;
 for(let r=1;r<ny-1;r++)for(let c=1;c<nx-1;c++){const i=r*nx+c,a=z[i-1],b=z[i+1],u=z[i-nx],v=z[i+nx];if([a,b,u,v].every(isFinite))S[i]=Math.hypot((b-a)/(2*dx),(v-u)/(2*dy))}return DSL={d:D,S}}
function cnCompute(C,L0,S0){const pv=L0!==undefined,L=pv?L0:PG.lc,S=pv?S0:PG.soil;if((!L&&!S)||!C||!C.ctx)return null;
 const key=[CNVR,PG.cnRef||'',L&&[L.li,L.field,JSON.stringify(L.map)],S&&[S.li,S.field,JSON.stringify(S.map)],PG.polys.map(p=>p.on?1:0).join(''),PG.cnSlope?1:0,PG.dem?PG.dem.name+PG.dem.nx:'',pv?'pv'+(L&&L.uid)+'|'+(S&&S.uid):''].join('|');if(pv){if(cnCompute.pv&&cnCompute.pv.key===key)return cnCompute.pv}else if(CNC&&CNC.key===key)return CNC;
 const pr=C.ctx.pr,subs=PG.polys.filter(p=>p.on);if(!subs.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 const SP=subs.map(p=>p.rings.map(r=>r.map(v=>{const q=pr(v);if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];return q})));
 const d=Math.max(0.01,Math.sqrt((x1-x0)*(y1-y0)/2.5e6)),nx=Math.max(1,Math.ceil((x1-x0)/d)),ny=Math.max(1,Math.ceil((y1-y0)/d)),N=nx*ny,A1=d*d;
 const fill=(rings,ras,val)=>{let ym=1e9,yM=-1e9;const E=[];rings.forEach(r=>{for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[j],b=r[i];if(a[1]===b[1])continue;const lo=a[1]<b[1]?a:b,hi=a[1]<b[1]?b:a;E.push([lo[1],hi[1],lo[0],(hi[0]-lo[0])/(hi[1]-lo[1])]);if(lo[1]<ym)ym=lo[1];if(hi[1]>yM)yM=hi[1]}});
  if(!E.length)return;const r0=Math.max(0,Math.ceil((ym-y0)/d-.5)),r1=Math.min(ny-1,Math.floor((yM-y0)/d-.5));if(r0>r1)return;E.sort((a,b)=>a[0]-b[0]);let ei=0,act=[];const xs=[];
  for(let r=r0;r<=r1;r++){const y=y0+(r+.5)*d;while(ei<E.length&&E[ei][0]<=y)act.push(E[ei++]);act=act.filter(e=>e[1]>y);xs.length=0;for(const e of act)xs.push(e[2]+(y-e[0])*e[3]);xs.sort((a,b)=>a-b);
   const o=r*nx;for(let k=0;k+1<xs.length;k+=2){const c0=Math.max(0,Math.ceil((xs[k]-x0)/d-.5)),c1=Math.min(nx-1,Math.floor((xs[k+1]-x0)/d-.5));for(let c=c0;c<=c1;c++)ras[o+c]=val}}};
 const sub=new Int16Array(N);SP.forEach((R,k)=>fill(R,sub,k+1));
 const lay=K=>{if(!K)return null;const ly=K.lyrs[K.li],cl=cnClassesOf(K),ix=new Map(cl.map((c,i)=>[c,i])),ras=new Int16Array(N),bw=x0,bs=y0,be=x0+nx*d,bn=y0+ny*d;
  ly.feats.forEach(q=>{const a=pr([q.bb[0],q.bb[1]]),b=pr([q.bb[2],q.bb[3]]);if(b[0]<bw||a[0]>be||b[1]<bs||a[1]>bn)return;fill(q.r.map(r=>r.map(pr)),ras,ix.get(cnVal(q,K.field))+1)});return{cl,ras}};
 const RL=lay(L),RS=lay(S),nl=RL?RL.cl.length:0,ns=RS?RS.cl.length:0;
 const hs=RS?RS.cl.map(c=>{const h=S.map[c];return h?HSG.indexOf(h):-1}):[],lm=RL?RL.cl.map(c=>{const v=L.map[c];return v===null||v===undefined?-2:v}):[];
 const DS=PG.cnSlope?demSlope():null,D=PG.dem,inv=C.ctx.inv;
 const GR=pv?null:new Uint16Array(N),sb=subs.map(p=>({name:p.name,n:0,m:0,cn:0,cns:0,sl:0,ns:0})),aL=new Float64Array(nl+1),aS=new Float64Array(ns+1),cmb=new Map();
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const i=r*nx+c,s=sub[i];if(!s)continue;const B=sb[s-1];B.n++;const l=RL?RL.ras[i]:0,h=RS?RS.ras[i]:0;aL[l]++;aS[h]++;if(!l||!h)continue;
  const lk=lm[l-1],hk=hs[h-1];if(lk<0||hk<0)continue;const cn=cnRow(lk)[1+hk];let cns=cn,sl=NaN;
  if(DS){const g=inv([x0+(c+.5)*d,y0+(r+.5)*d]),dc=Math.floor((g[0]-D.w)/(D.e-D.w)*D.nx),dr=Math.floor((D.n-g[1])/(D.n-D.s)*D.ny);if(dc>=0&&dr>=0&&dc<D.nx&&dr<D.ny){sl=DS.S[dr*D.nx+dc];if(isFinite(sl)){const c3=cn*Math.exp(0.00673*(100-cn));cns=Math.min(100,(c3-cn)/3*(1-2*Math.exp(-13.86*sl))+cn);B.sl+=sl;B.ns++}}}
  B.m++;B.cn+=cn;B.cns+=cns;if(GR)GR[i]=Math.round(cns*10);const k=(l-1)*4096+(h-1);let o=cmb.get(k);if(!o){o={l:RL.cl[l-1],h:RS.cl[h-1],hsg:HSG[hk],lab:cnRow(lk)[0],cn,imp:cnImp(lk),n:0,cns:0,sl:0,ns:0};cmb.set(k,o)}o.n++;o.cns+=cns;if(isFinite(sl)){o.sl+=sl;o.ns++}}
 const out=sb.map(B=>({name:B.name,area:B.n*A1,cov:B.n?B.m/B.n*100:0,cn:B.m?B.cn/B.m:NaN,cns:B.m?B.cns/B.m:NaN,sl:B.ns?B.sl/B.ns:NaN})),T=sb.reduce((a,B)=>({n:a.n+B.n,m:a.m+B.m,cn:a.cn+B.cn,cns:a.cns+B.cns,sl:a.sl+B.sl,ns:a.ns+B.ns}),{n:0,m:0,cn:0,cns:0,sl:0,ns:0});
 const RES={key,d,A1,both:!!(RL&&RS),slope:!!DS,subs:out,grid:GR?{x0,y0,d,nx,ny,v:GR,inv:C.ctx.inv,pr:C.ctx.pr}:null,tot:{area:T.n*A1,cov:T.n?T.m/T.n*100:0,cn:T.m?T.cn/T.m:NaN,cns:T.m?T.cns/T.m:NaN,sl:T.ns?T.sl/T.ns:NaN},
  aL:RL?RL.cl.map((c,i)=>({c,a:aL[i+1]*A1})):[],aS:RS?RS.cl.map((c,i)=>({c,a:aS[i+1]*A1})):[],noL:aL[0]*A1,noS:aS[0]*A1,
  cmb:[...cmb.values()].map(o=>({...o,area:o.n*A1,cns:o.cns/o.n,sl:o.ns?o.sl/o.ns:NaN})).sort((a,b)=>b.area-a.area)};if(pv)return cnCompute.pv=RES;return CNC=RES}
function cnLyrHtml(kind,R){const L=PG[kind],t=kind==='lc'?'Tutupan lahan':'Jenis tanah';const inp=`<div class="fld"><label>${t}</label>${hubTag(kind)}</div>`;
 if(!L)return `<div class="cnly">${inp}</div>`;const ly=L.lyrs[L.li],A=R?(kind==='lc'?R.aL:R.aS):[],tot=A.reduce((a,o)=>a+o.a,0)+(R?(kind==='lc'?R.noL:R.noS):0)||1,ar=c=>{const o=A.find(q=>q.c===c);return o?o.a:0};
 const cls=cnClasses(kind).map(c=>({c,a:ar(c)})).sort((a,b)=>b.a-a.a),labs=cnLab();
 const sel=c=>{const v=L.map[c];return kind==='lc'?`<select data-cnm="lc" data-c="${esc(c)}"><option value=""${v===null||v===undefined?' selected':''}>(pilih)</option><option value="-1"${v===-1?' selected':''}>Abaikan (awan / tanpa data)</option>${labs.map((l,i)=>`<option value="${i}"${v===i?' selected':''}>${esc(l)}</option>`).join('')}</select>`:`<select data-cnm="soil" data-c="${esc(c)}"><option value=""${!v?' selected':''}>(pilih)</option>${HSG.map(h=>`<option${v===h?' selected':''}>${h}</option>`).join('')}</select>`};
 return `<div class="cnly">${inp}<div class="sm">${esc(L.file)} · ${ly.feats.length.toLocaleString(LOC)} poligon · ${esc(ly.crs||'')}. ${L.note||''}<button type="button" class="btn sg" data-cndel="${kind}" style="margin-left:6px">Hapus</button></div>
 <div class="g">${L.lyrs.length>1?`<div class="fld"><label>Lapisan</label><select data-cnly="${kind}">${L.lyrs.map((q,i)=>`<option value="${i}"${i==L.li?' selected':''}>${esc(q.name)}</option>`).join('')}</select></div>`:''}
 <div class="fld"><label>Kolom atribut kelas</label><select data-cnfd="${kind}">${ly.fields.map(fd=>`<option${fd===L.field?' selected':''}>${esc(fd)}</option>`).join('')}</select></div></div>
 <div class="sc"><table><tr><th>${kind==='lc'?'Kelas tutupan lahan':'Jenis tanah'}</th><th>Luas di DAS (km²)</th><th>%</th><th>${kind==='lc'?'Padanan tabel CN':'Kelompok hidrologi tanah'}</th></tr>
 ${cls.map(o=>`<tr${o.a>0?'':' style="opacity:.55"'}><td>${esc(o.c)}${L.guess&&L.guess[o.c]?' <span class="sm">(tebakan)</span>':''}</td><td>${R?f(o.a,2):'-'}</td><td>${R?f(o.a/tot*100,1):'-'}</td><td>${sel(o.c)}</td></tr>`).join('')}</table></div></div>`}
// Kartu "Nilai CN" (3.2). Isi manual, pilihan sumber dan pemakaian, serta ringkasan dipasang cn-kartu.js ke #cnl1 dan #cnl2.
const CNLIP={};// lipatan rincian impor yang dibuka/ditutup pengguna (selama sesi)
document.addEventListener('toggle',e=>{const d=e.target;if(d.id==='cnrinci')CNLIP.o=d.open},true);
function cnHtml(C){const kep=`<div class="card" id="sdcn"><h2>Nilai CN</h2><div class="sub kk">CN menunjukkan seberapa besar hujan menjadi aliran permukaan.</div><div id="cnl1"></div>`,kaki='<div id="cnl2"></div>'+rinci('<b>Rumus:</b> CN = Σ(CNᵢ·Aᵢ)/ΣAᵢ, rata-rata tertimbang luas dari tumpang susun sub-DAS, tutupan lahan, dan kelompok hidrologi tanah (kondisi kelembapan AMC II).','<b>Rujukan:</b> USDA-NRCS (1986) TR-55, Tabel 2-2a–2-2c; NEH-630 Bab 7 (kelompok hidrologi tanah); Williams (1995), koreksi lereng.','<b>Catatan:</b> padanan kelas bertanda “tebakan” diisi otomatis dari nama kelas; periksa dan ubah bila perlu.')+'</div>';
 if(!PG.polys.length)return kep+'<div class="cnimp"><div class="nt">Batas DAS belum ada. Impor KML/KMZ di 1.1 agar CN dapat dihitung dari peta.</div></div>'+kaki;
 const R=cnCompute(C),g=(v,d)=>isFinite(v)?f(v,d):'-';
 let h=kep+`<div class="cnimp">${typeof cnaHtml==='function'?cnaHtml(C):''}<details class="nrc mt" id="cnrinci"${(CNLIP.o===undefined?!(R&&R.both)&&!!(PG.lc||PG.soil):CNLIP.o)?' open':''}><summary>Berkas tutupan lahan dan jenis tanah</summary><div>
 <div class="g"><div class="fld"><label for="cnref">Acuan tebakan padanan CN</label><select id="cnref"><option value="tr55"${PG.cnRef!=='id'?' selected':''}>TR-55 (USDA)</option><option value="id"${PG.cnRef==='id'?' selected':''}>Indonesia (Modul 2 BTB 2022)</option></select><small>Indonesia: tabel 3.2 Ramadan dkk. (2018) dan % kedap air tabel 3.3</small></div></div>
 <div class="cn2">${cnLyrHtml('lc',R)}${cnLyrHtml('soil',R)}</div></div></details>`;
 if(R&&R.both){const sl=R.slope;h+=`${PG.dem?`<label class="ck mt"><input type="checkbox" id="cnslope"${PG.cnSlope?' checked':''}> Koreksi CN terhadap kemiringan lereng dari DEM (Sharpley–Williams); tabel TR-55 berlaku untuk lereng sekitar 5%</label>`:'<div class="sm mt">Impor DEM di 1.1 bila ingin mengoreksi CN terhadap kemiringan lereng.</div>'}
 <details class="nrc mt"><summary>CN tiap sub-DAS dari peta</summary><div><div class="sc"><table><tr><th>Sub-DAS</th><th>Luas (km²)</th><th>Tercakup (%)</th><th>CN II</th>${sl?'<th>Lereng rata-rata (%)</th><th>CN II terkoreksi lereng</th>':''}</tr>
 ${R.subs.map(o=>`<tr><td>${esc(o.name)}</td><td>${f(o.area,2)}</td><td>${f(o.cov,1)}</td><td><b>${g(o.cn,1)}</b></td>${sl?`<td>${g(o.sl*100,1)}</td><td><b>${g(o.cns,1)}</b></td>`:''}</tr>`).join('')}
 <tr style="font-weight:700"><td>Seluruh DAS</td><td>${f(R.tot.area,2)}</td><td>${f(R.tot.cov,1)}</td><td>${g(R.tot.cn,1)}</td>${sl?`<td>${g(R.tot.sl*100,1)}</td><td>${g(R.tot.cns,1)}</td>`:''}</tr></table></div></div></details>
 ${R.tot.cov<99?`<div class="w">${f(100-R.tot.cov,1)}% luas DAS belum ikut dihitung: tidak tertutup poligon tutupan lahan/jenis tanah, atau kelasnya belum dipilih padanannya. CN dihitung dari bagian yang tercakup saja.</div>`:''}
 <details class="mt"><summary>Rincian kombinasi tutupan lahan × jenis tanah (seluruh DAS, ${R.cmb.length} kombinasi)</summary><div class="sc"><table><tr><th>Tutupan lahan</th><th>Padanan tabel CN</th><th>Jenis tanah</th><th>HSG</th><th>Luas (km²)</th><th>%</th><th>CN</th>${sl?'<th>CN terkoreksi</th>':''}</tr>
 ${R.cmb.map(o=>`<tr><td>${esc(o.l)}</td><td>${esc(o.lab)}</td><td>${esc(o.h)}</td><td>${o.hsg}</td><td>${f(o.area,3)}</td><td>${f(o.area/R.tot.area*100,2)}</td><td>${o.cn}</td>${sl?`<td>${g(o.cns,1)}</td>`:''}</tr>`).join('')}</table></div></details>
 <div class="mt"><button type="button" class="btn" id="cnsend">Pakai CN rata-rata DAS (${g(sl?R.tot.cns:R.tot.cn,1)})</button> <span class="sm" id="cnmsg"></span></div>
 ${(()=>{const ac=R.cmb.reduce((a,o)=>a+o.area,0),ki=ac>0?R.cmb.reduce((a,o)=>a+(o.imp||0)*o.area,0)/ac:0;return R.cmb.some(o=>o.imp>0)?`<div class="mt"><button type="button" class="btn sg" id="impsend">Pakai kedap air tertimbang ${g(ki,1)}%</button> <span class="sm">Modul 2 BTB 2022 tabel 3.3, hanya dari padanan Indonesia (CN TR-55 permukiman sudah memuat bagian kedap).</span></div>`:''})()}
 <div class="sm mt">Resolusi hitung ±${f(R.d*1000,0)} m.</div>`}
 else if(R)h+=`<div class="sm mt">Unggah ${PG.lc?'jenis tanah':'tutupan lahan'} agar CN dapat dihitung.</div>`;return h+'</div>'+kaki}
function cnCol(v){const t=Math.max(0,Math.min(1,(v-CNR0)/(CNR1-CNR0)));let k=1;while(k<CNST.length-1&&CNST[k][0]<t)k++;const a=CNST[k-1],b=CNST[k],u=(t-a[0])/(b[0]-a[0]||1),h=x=>parseInt(x,16),c0=a[1],c1=b[1];
 return [1,3,5].map(j=>Math.round(h(c0.substr(j,2))+(h(c1.substr(j,2))-h(c0.substr(j,2)))*u))}
function cnRaster(maxPx){const R=typeof CNC!=='undefined'?CNC:null,G=R&&R.both&&R.grid;if(!G)return null;maxPx=maxPx||700;if(CNRC&&CNRC.g===G&&CNRC.m===maxPx)return CNRC.o;
 const k=Math.max(1,Math.ceil(Math.max(G.nx,G.ny)/maxPx)),W=Math.ceil(G.nx/k),H=Math.ceil(G.ny/k),cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),im=cx.createImageData(W,H);let mn=1e9,mx=-1e9;
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){let s=0,n=0;for(let i=r*k;i<Math.min(G.ny,r*k+k);i++)for(let j=c*k;j<Math.min(G.nx,c*k+k);j++){const v=G.v[i*G.nx+j];if(v){s+=v;n++}}if(!n)continue;const v=s/n/10;if(v<mn)mn=v;if(v>mx)mx=v;
  const q=cnCol(v),o=((H-1-r)*W+c)*4;im.data[o]=q[0];im.data[o+1]=q[1];im.data[o+2]=q[2];im.data[o+3]=255}
 cx.putImageData(im,0,0);const sw=G.inv([G.x0,G.y0]),ne=G.inv([G.x0+G.nx*G.d,G.y0+G.ny*G.d]);
 const at=(lon,lat)=>{const q=G.pr([lon,lat]),c=Math.floor((q[0]-G.x0)/G.d),r=Math.floor((q[1]-G.y0)/G.d);if(c<0||r<0||c>=G.nx||r>=G.ny)return NaN;const v=G.v[r*G.nx+c];return v?v/10:NaN};
 const o={url:cv.toDataURL(),w:sw[0],s:sw[1],e:ne[0],n:ne[1],x0:G.x0,y0:G.y0,x1:G.x0+G.nx*G.d,y1:G.y0+G.ny*G.d,mn,mx,at,slope:R.slope};CNRC={g:G,m:maxPx,o};return o}function cnColor(kind,c,i){const L=PG[kind];if(kind==='soil'){const h=L.map[c];return h?{A:'#f3e2a4',B:'#d9ad62',C:'#b8733a',D:'#7a4a2a'}[h]:'#bdbdbd'}if(L.src==='wc'){const w=HidroPetaLahan.warna(c);if(w)return w}const v=L.map[c];if(typeof v==='number'&&v>=0){const lab=cnRow(v)[0],m=LCC.find(q=>q[0].test(lab));if(m)return m[1]}return PALX[i%PALX.length]}
// warna tiap kelas di peta; pada tema jenis tanah atau tutupan lahan, kelas yang warnanya kembar diberi warna sendiri (kelas terluas didahulukan)
function cnWarna(kind){const cl=cnClasses(kind),W=new Map(cl.map((c,i)=>[c,cnColor(kind,c,i)]));if(HidroTemaPeta.tema()!==kind)return W;const A=new Map(((CNC&&(kind==='lc'?CNC.aL:CNC.aS))||[]).map(q=>[q.c,q.a])),awal=new Set(W.values()),
  sisa=[...PALX,'#e78ac3','#a6d854','#66c2a5','#fc8d62','#8da0cb','#e5c494','#ffd92f','#b3b3b3'].filter(v=>!awal.has(v)),pakai=new Set();[...cl].sort((a,b)=>(A.get(b)||0)-(A.get(a)||0)).forEach(c=>{if(pakai.has(W.get(c))&&sisa.length)W.set(c,sisa.shift());pakai.add(W.get(c))});return W}
// citra PNG dari raster kelas; sel kosong (0) tembus pandang
function rasterUrl(R,nama,W){const cv=document.createElement('canvas');cv.width=R.nx;cv.height=R.ny;const g=cv.getContext('2d'),I=g.createImageData(R.nx,R.ny),D=new Uint32Array(I.data.buffer),P=new Uint32Array(256);
 nama.forEach((c,k)=>{const h=c&&W.get(c);if(h)P[k]=(255<<24|parseInt(h.slice(5,7),16)<<16|parseInt(h.slice(3,5),16)<<8|parseInt(h.slice(1,3),16))>>>0});for(let i=0;i<R.a.length;i++)D[i]=P[R.a[i]];g.putImageData(I,0,0);return cv.toDataURL()}
function cnMapLayers(C,X,Y,sc,cid){let g='';['soil','lc'].forEach(kind=>{const L=PG[kind];if(!L||PG.hide[kind])return;const ly=L.lyrs[L.li],col=cnWarna(kind),pr=C.ctx.pr,eps=0.7/sc,by=new Map();
  // lapisan raster (CN otomatis) digambar sebagai citra; sebagai persegi, tepi tiap baris sel tampak seperti garis putih
  if(L.ras){const R=L.ras,HL=HidroPetaLahan,wc=kind==='lc'&&HL.layak(L),jadi=wc&&HL.ambil(L,col),p=pr([R.w,R.n]),q=pr([R.w+R.nx*R.d,R.n-R.ny*R.d]);g+=`<g clip-path="url(#${cid})"><image href="${jadi?jadi.url:rasterUrl(R,L.nama,col)}"${wc?` data-lahan="${HL.kunci(L,col)}"`:''} x="${X(p[0]).toFixed(1)}" y="${Y(p[1]).toFixed(1)}" width="${(X(q[0])-X(p[0])).toFixed(1)}" height="${(Y(q[1])-Y(p[1])).toFixed(1)}" preserveAspectRatio="none" ${HidroTemaPeta.atr(kind)} style="image-rendering:${jadi?'auto':'pixelated'}"><title>${kind==='lc'?'Tutupan lahan':'Jenis tanah'}</title></image></g>`;return}
  ly.feats.forEach(q=>{const c=cnVal(q,L.field);let s='';q.r.forEach(r=>{let lx=1e9,ly2=1e9,t='';r.forEach((v,j)=>{const p=pr(v);if(j&&Math.abs(p[0]-lx)<eps&&Math.abs(p[1]-ly2)<eps)return;lx=p[0];ly2=p[1];t+=(t?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)});if(t)s+=t+'Z'});by.set(c,(by.get(c)||'')+s)});
  g+=`<g clip-path="url(#${cid})" ${HidroTemaPeta.atr(kind)}>`;by.forEach((d,c)=>g+=`<path d="${d}" fill="${col.get(c)}" fill-rule="evenodd" stroke="#fff" stroke-opacity=".35" stroke-width=".4"><title>${esc((kind==='lc'?'Tutupan lahan: ':'Jenis tanah: ')+c)}</title></path>`);g+='</g>'});return g}
function cnLegend(){const it=[],R=CNC;['lc','soil'].forEach(kind=>{const L=PG[kind];if(!L||PG.hide[kind]||HidroTemaPeta.tema()===kind)return;const cl=cnClasses(kind),A=R?(kind==='lc'?R.aL:R.aS):[],ar=c=>{const o=A.find(q=>q.c===c);return o?o.a:0};
  let E=cl.map((c,i)=>({c,a:ar(c),col:cnColor(kind,c,i)})).filter(o=>!R||o.a>0).sort((a,b)=>b.a-a.a);const more=E.length>8;E=E.slice(0,more?7:8);
  it.push({k:'hd',t:kind==='lc'?'Tutupan lahan':'Jenis tanah (kelompok hidrologi)'});it.push({k:'gpm',y:kind,L:E.map(o=>({c:o.col,n:o.c+(kind==='soil'&&L.map[o.c]?' ('+L.map[o.c]+')':''),v:''})).concat(more?[{c:'#ffffff',n:'kelas lain…',v:''}]:[])})});return it}
