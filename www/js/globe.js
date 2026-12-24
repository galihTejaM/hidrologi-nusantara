// ===== Peta DAS layar penuh: 2D/3D dan globe (MapLibre GL JS) =====
// Ruang kerja peta bersih dengan konsep tata letak modul peta alat rekayasa: lapisan berkelompok
// (centang, warna, label, transparansi, zoom ke lapisan, unduh lapisan), peta dasar Tanpa/Jalan/Satelit/Hibrida/Topografi,
// tombol 3D di bawah kompas dengan pembesaran tinggi, info objek saat diklik, legenda yang hanya memuat lapisan tampil,
// koordinat dan elevasi di bilah bawah, pencarian nama, dan simpan gambar tampilan. Hanya konsep yang diambil: kode dan
// tampilannya dibuat sendiri.
// Semua sumber gratis tanpa kunci API:
//  - pustaka MapLibre GL JS v5 (BSD-3), disimpan di lib/maplibre, dimuat MALAS hanya saat peta dibuka;
//  - peta dasar: Sentinel-2 cloudless (EOX, non-komersial), OpenStreetMap, OpenTopoMap, citra/topografi/label Esri;
//  - medan 3D: Terrain Tiles di AWS Open Data (format Terrarium, SRTM dkk.).
// Data lapisan dibaca dari pekerjaan yang dibuka (PG di inti-dasar.js, GPMALL di koreksi-bias.js, CNC di inti.js), tidak disalin ke penyimpanan.
(function(){
'use strict';
if(window.HidroI18n&&HidroI18n.add)HidroI18n.add({
'Globe 3D':['3D Globe','3D 地球','3D 地球儀'],
'Peta DAS':['Catchment map','流域地图','流域マップ'],
'Peta DAS 2D/3D':['Catchment map 2D/3D','流域地图 2D/3D','流域マップ 2D/3D'],
'Peta layar penuh: lapisan, info objek, legenda, 3D, dan simpan gambar':['Full-screen map: layers, feature info, legend, 3D and save picture','全屏地图：图层、要素信息、图例、3D 和保存图片','全画面マップ：レイヤー、地物情報、凡例、3D、画像保存'],
'Lihat batas DAS, sungai, dan titik GPM di bumi 3D':['View catchment boundary, rivers and GPM points on a 3D earth','在 3D 地球上查看流域边界、河流和 GPM 点','流域界・河川・GPM 地点を 3D 地球で表示'],
'Buka globe 3D':['Open 3D globe','打开 3D 地球','3D 地球儀を開く'],
'Buka peta layar penuh':['Open full-screen map','打开全屏地图','全画面マップを開く'],
'Batas DAS':['Catchment boundary','流域边界','流域界'],
'Sub-DAS':['Sub-catchments','子流域','小流域'],
'Sungai':['Rivers','河流','河川'],
'Sungai utama':['Main river','干流','本川'],
'Sungai utama, outlet, hulu':['Main river, outlet, upstream','干流、出口、上游','本川・流出口・上流端'],
'Hulu':['Upstream','上游','上流端'],
'Titik berat':['Centroid','重心','重心'],
'Titik GPM / stasiun':['GPM points / stations','GPM 点 / 站点','GPM 地点 / 観測所'],
'Sel grid GPM':['GPM grid cells','GPM 网格单元','GPM グリッドセル'],
'Poligon Thiessen':['Thiessen polygons','泰森多边形','ティーセン多角形'],
'Isohyet':['Isohyets','等雨量线','等雨量線'],
'Tutupan lahan':['Land cover','土地覆盖','土地被覆'],
'Jenis tanah':['Soil type','土壤类型','土壌種別'],
'CN (AMC II)':['CN (AMC II)','CN（AMC II）','CN（AMC II）'],
'CN di titik ini':['CN at this point','此处 CN','この地点の CN'],
'terkoreksi lereng':['slope-corrected','经坡度修正','勾配補正済み'],
'DEM pekerjaan':['Project DEM','项目 DEM','プロジェクト DEM'],
'Bayangan bukit':['Hillshade','山体阴影','陰影起伏'],
'DAS dan sungai':['Catchment and rivers','流域与河流','流域と河川'],
'Hujan GPM':['GPM rainfall','GPM 降雨','GPM 降雨'],
'Lahan dan tanah':['Land and soil','土地与土壤','土地と土壌'],
'Medan':['Terrain','地形','地形'],
'Lapisan pekerjaan':['Project layers','项目图层','プロジェクトのレイヤー'],
'Daftar lapisan':['Layers','图层列表','レイヤー一覧'],
'Lapisan':['Layers','图层','レイヤー'],
'Buka/tutup daftar lapisan':['Show/hide layer list','显示/隐藏图层列表','レイヤー一覧の表示/非表示'],
'{n} objek':['{n} features','{n} 个要素','{n} 件'],
'Zoom ke lapisan':['Zoom to layer','缩放至图层','レイヤーにズーム'],
'Zoom':['Zoom','缩放','ズーム'],
'Zoom DAS':['Zoom catchment','缩放流域','流域にズーム'],
'Zoom ke seluruh DAS':['Zoom to whole catchment','缩放至整个流域','流域全体にズーム'],
'Lihat seluruh bumi':['View whole earth','查看整个地球','地球全体を表示'],
'Pengaturan lapisan':['Layer settings','图层设置','レイヤー設定'],
'Transparansi':['Transparency','透明度','透過率'],
'Tampilkan label':['Show labels','显示标注','ラベルを表示'],
'Unduh lapisan':['Download layer','下载图层','レイヤーをダウンロード'],
'Peta dasar':['Base map','底图','背景地図'],
'Tanpa':['None','无','なし'],
'Jalan':['Streets','街道','道路'],
'Satelit':['Satellite','卫星','衛星'],
'Hibrida':['Hybrid','混合','ハイブリッド'],
'Topografi':['Topographic','地形图','地形図'],
'Citra Esri':['Esri imagery','Esri 影像','Esri 画像'],
'Topografi Esri':['Esri topographic','Esri 地形图','Esri 地形図'],
'Tampilan 3D':['3D view','3D 视图','3D 表示'],
'Pembesaran tinggi':['Height exaggeration','高程夸大','高さ強調'],
'Miringkan peta dengan dua jari (HP) atau klik kanan + geser (komputer)':['Tilt with two fingers (phone) or right-click + drag (computer)','双指倾斜（手机）或右键拖动（电脑）','2 本指（スマホ）または右クリック＋ドラッグ（PC）で傾ける'],
'Peta dan medan dari sumber terbuka gratis. Perlu internet.':['Maps and terrain from free open sources. Internet required.','地图和地形来自免费开放数据源，需要联网。','地図と地形は無料のオープンデータです。インターネット接続が必要です。'],
'Memuat peta…':['Loading map…','正在加载地图…','地図を読み込み中…'],
'Pustaka globe tidak dapat dimuat.':['The map library could not be loaded.','无法加载地图组件。','地図ライブラリを読み込めません。'],
'Perangkat ini tidak mendukung peta 3D (WebGL).':['This device does not support 3D maps (WebGL).','此设备不支持 3D 地图（WebGL）。','この端末は 3D 地図（WebGL）に対応していません。'],
'Ubin peta dasar tidak dapat dimuat. Periksa internet.':['Base map tiles could not be loaded. Check your internet.','无法加载底图瓦片，请检查网络。','背景地図タイルを読み込めません。接続を確認してください。'],
'Pekerjaan ini belum punya batas DAS. Impor batas DAS di tab 3.':['This project has no catchment boundary yet. Import it in tab 3.','此项目尚无流域边界，请在第 3 步导入。','このプロジェクトには流域界がありません。タブ 3 で読み込んでください。'],
'Cari sub-DAS, titik GPM, sungai':['Search sub-catchment, GPM point, river','搜索子流域、GPM 点、河流','小流域・GPM 地点・河川を検索'],
'Cari':['Search','搜索','検索'],
'Tidak ditemukan':['Not found','未找到','見つかりません'],
'Legenda':['Legend','图例','凡例'],
'Simpan gambar':['Save picture','保存图片','画像を保存'],
'Gambar tersimpan: {n}':['Picture saved: {n}','图片已保存：{n}','画像を保存しました：{n}'],
'Gambar tidak dapat dibuat.':['The picture could not be made.','无法生成图片。','画像を作成できません。'],
'Tersimpan: {n}':['Saved: {n}','已保存：{n}','保存しました：{n}'],
'Penyimpanan dibatalkan.':['Saving cancelled.','已取消保存。','保存を取り消しました。'],
'Ketuk objek di peta untuk melihat nilainya':['Tap a feature on the map to see its values','点击地图上的要素查看数值','地図上の地物をタップすると値を表示'],
'Lintang':['Latitude','纬度','緯度'],
'Bujur':['Longitude','经度','経度'],
'Elevasi':['Elevation','高程','標高'],
'Luas':['Area','面积','面積'],
'Panjang':['Length','长度','長さ'],
'Ikut hitung':['Included','参与计算','計算に含む'],
'Ya':['Yes','是','はい'],
'Tidak':['No','否','いいえ'],
'Ukuran sel':['Cell size','网格大小','セルサイズ'],
'Panjang ke titik berat Lc':['Length to centroid Lc','至重心长度 Lc','重心までの長さ Lc'],
'Kemiringan ekuivalen S':['Equivalent slope S','等效坡度 S','等価勾配 S'],
'Elevasi hulu / outlet':['Upstream / outlet elevation','上游 / 出口高程','上流端 / 流出口標高'],
'Kelas':['Class','类别','クラス'],
'Hujan':['Rainfall','降雨','降雨'],
'Lokasi diklik':['Clicked location','点击位置','クリック地点'],
'Tutup':['Close','关闭','閉じる']
});
const T_=(s,v)=>window.T?T(s,v):s.replace(/\{(\w+)\}/g,(m,k)=>v&&k in v?v[k]:m);
const ES=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SV=(p,s)=>`<svg viewBox="0 0 24 24" width="${s||20}" height="${s||20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IK={globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
 back:'<path d="M15 18l-6-6 6-6"/>',zoom:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
 das:'<path d="M4 9l5-5 6 2 5 5-3 8-8 1-5-5z"/><path d="M9 4l1 6 7 1M10 10l-2 9"/>',lyr:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',up:'<path d="M6 15l6-6 6 6"/>',cari:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
 cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',leg:'<path d="M9 6h11M9 12h11M9 18h11"/><rect x="3.5" y="4.5" width="3" height="3" rx=".6"/><rect x="3.5" y="10.5" width="3" height="3" rx=".6"/><rect x="3.5" y="16.5" width="3" height="3" rx=".6"/>',
 more:'<circle cx="12" cy="6" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="18" r="1.3"/>',dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
 none:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 20L20 4"/>',jalan:'<path d="M9 4L5 20M15 4l4 16M12 6v2M12 11v2M12 16v2"/>',
 sat:'<path d="M5 13l6 6M8 10l6 6M13 5l6 6-3 3-6-6z"/><path d="M4 20c0-2 1-3 3-3"/>',hyb:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 15l5-5 4 4 3-3 4 4"/><path d="M8 7h4"/>',
 topo:'<path d="M3 19l6-10 4 6 3-4 5 8z"/><path d="M7 15c2-1 4 1 6 0"/>'};
const PAL=['#2563eb','#ea580c','#0d9488','#a855f7','#ca8a04','#db2777','#16a34a','#0891b2','#7c3aed','#dc2626','#65a30d','#475569','#f59e0b','#14b8a6'];
// Sentinel-2 cloudless 2024 (EOX): gratis untuk pemakaian NON-KOMERSIAL dengan atribusi (aplikasi ini gratis/non-komersial,
// keputusan pengguna 2026-12-14). Pemakaian komersial butuh lisensi EOX; versi 2016 (s2cloudless_3857) bebas komersial.
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/';
const BASE={none:null,
 osm:['https://tile.openstreetmap.org/{z}/{x}/{y}.png','© kontributor OpenStreetMap',19],
 s2:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg','Sentinel-2 cloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)',14],
 hyb:[ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}','Citra dan label © Esri, Maxar, Earthstar Geographics, HERE, Garmin',19],
 topo:['https://tile.opentopomap.org/{z}/{x}/{y}.png','© opentopomap.org (CC-BY-SA), © kontributor OpenStreetMap',17],
 sat:[ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}','Citra © Esri, Maxar, Earthstar Geographics',19],
 etopo:[ESRI+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}','Peta © Esri dan penyedia datanya (HERE, Garmin, USGS, NGA, OpenStreetMap, dll.)',19]};
const REF=ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const BTN=[['none','Tanpa','none'],['osm','Jalan','jalan'],['s2','Satelit','sat'],['hyb','Hibrida','hyb'],['topo','Topografi','topo'],['sat','Citra Esri','sat'],['etopo','Topografi Esri','topo']];
const DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(_){return d}},LSS=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
const ST={base:LS('hidro-globe-base','s2'),d3:LS('hidro-globe-relief','1')!=='0',ex:+LS('hidro-globe-ex','1.5')||1.5,
 hide:{lc:true,soil:true,cn:true},op:{},lbl:{sub:true,gpm:true,utama:true},buka:'',leg:LS('hidro-peta-leg','')};
if(!(ST.base in BASE))ST.base='s2';
let map=null,mk=[],D=null,loading=null,pilih=null,siap=false,pop=null;

// ---------- pemuat malas ----------
function muat(){if(window.maplibregl)return Promise.resolve();if(loading)return loading;
 loading=new Promise((ok,no)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='lib/maplibre/maplibre-gl.css';document.head.appendChild(c);
  const s=document.createElement('script');s.src='lib/maplibre/maplibre-gl.js';s.onload=()=>ok();s.onerror=()=>{loading=null;no(new Error('lib'))};document.head.appendChild(s)});
 return loading}

// ---------- data lapisan dari pekerjaan yang dibuka ----------
// PG, GPMALL, CDP, RIV, CNC, rivNet, pgCompute dkk.: let/const/fungsi global di inti-dasar.js, koreksi-bias.js, peta-das.js, peta-gis.js, dan inti.js (bukan properti window)
const G=n=>{try{switch(n){case 'PG':return typeof PG!=='undefined'?PG:null;case 'GPMALL':return typeof GPMALL!=='undefined'?GPMALL:null;case 'CDP':return typeof CDP!=='undefined'?CDP:null;case 'RIV':return typeof RIV!=='undefined'?RIV:null;case 'NET':return typeof rivNet==='function'?rivNet():null;case 'CNC':return typeof CNC!=='undefined'?CNC:null}}catch(_){}return null};
const ok=v=>Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])&&Math.abs(v[1])<=90&&Math.abs(v[0])<=360;
const fc=f=>({type:'FeatureCollection',features:f});
const tutupCincin=r=>{const c=r.slice();if(c.length&&(c[0][0]!==c[c.length-1][0]||c[0][1]!==c[c.length-1][1]))c.push(c[0]);return c};
const fmt=(v,d)=>!isFinite(v)?'–':typeof f==='function'?f(v,d):(+v).toFixed(d);
function bbox(feats){let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;const w=x=>{if(typeof x[0]==='number'){if(x[0]<a)a=x[0];if(x[0]>c)c=x[0];if(x[1]<b)b=x[1];if(x[1]>d)d=x[1]}else x.forEach(w)};
 feats.forEach(f=>f&&f.geometry&&w(f.geometry.coordinates));return isFinite(a)?[[a,b],[c,d]]:null}
const hav=(p,q)=>{const R=6371.0088,r=Math.PI/180,dl=(q[1]-p[1])*r,dn=(q[0]-p[0])*r,a=Math.sin(dl/2)**2+Math.cos(p[1]*r)*Math.cos(q[1]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(a)))};
const panjang=pts=>pts.reduce((s,v,i)=>i?s+hav(pts[i-1],v):0,0);
function dalam(pt,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>pt[1])!==(b[1]>pt[1])&&pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
// batas luar DAS = tepi sub-DAS yang tidak dipakai bersama (tepi bersama saling meniadakan)
function batasLuar(rings){const K=v=>v[0].toFixed(6)+','+v[1].toFixed(6),E=new Map();
 rings.forEach(r=>{const n=r.length-(K(r[0])===K(r[r.length-1])?1:0);for(let i=0;i<n;i++){const p=r[i],q=r[(i+1)%n],a=K(p),b=K(q);if(a===b)continue;const k=a<b?a+'|'+b:b+'|'+a;const e=E.get(k);if(e)e.n++;else E.set(k,{n:1,s:[p,q]})}});
 const seg=[...E.values()].filter(e=>e.n===1).map(e=>e.s);
 const by=new Map();seg.forEach((s,i)=>[0,1].forEach(j=>{const k=K(s[j]);if(!by.has(k))by.set(k,[]);by.get(k).push(i)}));
 const used=new Set(),lines=[];seg.forEach((s,i)=>{if(used.has(i))return;used.add(i);const L=[s[0],s[1]];
  for(const dir of [1,0]){for(;;){const end=dir?L[L.length-1]:L[0],nx=(by.get(K(end))||[]).find(j=>!used.has(j));if(nx==null)break;used.add(nx);const t=seg[nx],o=K(t[0])===K(end)?t[1]:t[0];dir?L.push(o):L.unshift(o)}}
  lines.push(L)});return lines}
const ft=(geom,props)=>({type:'Feature',properties:props||{},geometry:geom});
function kumpul(){const PG=G('PG')||{},GP=G('GPMALL')||[],CD=G('CDP')||PAL,CN=G('CNC'),o={};
 const polys=(PG.polys||[]).map((p,i)=>({p,i,rings:(p.rings||[]).map(r=>r.filter(ok)).filter(r=>r.length>2)})).filter(x=>x.rings.length);
 const cnSub=n=>{const s=CN&&CN.both&&CN.subs&&CN.subs.find(q=>q.name===n);return s&&isFinite(s.cn)?s.cn:NaN};
 o.sub=[];polys.forEach(x=>x.rings.forEach(r=>o.sub.push(ft({type:'Polygon',coordinates:[tutupCincin(r)]},{nama:x.p.name||'',warna:CD[x.i%CD.length],on:x.p.on===false?0:1,luas:isFinite(x.p.area)?x.p.area:NaN,cn:cnSub(x.p.name)}))));
 const aktif=polys.filter(x=>x.p.on!==false),pakai=aktif.length?aktif:polys;
 o.das=pakai.length?batasLuar(window.HidroBatas&&HidroBatas.poligon()!==PG.polys?HidroBatas.poligon().flatMap(p=>p.rings.map(r=>r.filter(ok))):pakai.flatMap(x=>x.rings)).map(l=>ft({type:'LineString',coordinates:l},{nama:T_('Batas DAS'),luas:pakai.reduce((s,x)=>s+(isFinite(x.p.area)?x.p.area:0),0)})):[];
 o.riv=(PG.rivers||[]).map(r=>{const c=(r.pts||[]).filter(ok).map(v=>[v[0],v[1]]);return ft({type:'LineString',coordinates:c},{nama:r.name||'',pj:panjang(c)})}).filter(x=>x.geometry.coordinates.length>1);
 let N=null;try{N=(PG.rivers&&PG.rivers.length)?(G('RIV')||G('NET')):null}catch(_){N=null}
 o.N=N;o.utama=N&&N.path&&N.path.length>1?[ft({type:'LineString',coordinates:N.path.filter(ok)},{nama:T_('Sungai utama'),utama:1})]:[];
 o.titikU=N&&N.path?[[N.path[0],'#dc2626','Outlet'],[N.path[N.path.length-1],'#7c3aed',T_('Hulu')],[N.mid,'#f59e0b','½ L']].concat(N.ctr?[[N.ctr,'#111827',T_('Titik berat')]]:[]).filter(q=>ok(q[0])):[];
 o.gpm=[];o.sel=[];GP.forEach((s,i)=>{const c=(PG.coords||{})[s.name];if(!c||!isFinite(c.lon)||!isFinite(c.lat))return;const w=CD[i%CD.length];
  o.gpm.push(ft({type:'Point',coordinates:[c.lon,c.lat]},{nama:s.name,warna:w,dx:c.dx,dy:c.dy}));
  if(isFinite(c.dx)&&isFinite(c.dy))o.sel.push(ft({type:'Polygon',coordinates:[[[c.lon-c.dx,c.lat-c.dy],[c.lon+c.dx,c.lat-c.dy],[c.lon+c.dx,c.lat+c.dy],[c.lon-c.dx,c.lat+c.dy],[c.lon-c.dx,c.lat-c.dy]]]},{nama:s.name,warna:w,w:c.lon-c.dx,s:c.lat-c.dy,e:c.lon+c.dx,n:c.lat+c.dy}))});
 o.dem=PG.dem&&PG.dem.url&&[PG.dem.w,PG.dem.s,PG.dem.e,PG.dem.n].every(isFinite)?PG.dem:null;
 o.thi=[];o.iso=null;o.isoL=[];hujanWil(o,PG,CD);
 o.lc=lahan('lc',PG);o.soil=lahan('soil',PG);
 try{o.cn=typeof cnRaster==='function'?cnRaster(700):null}catch(_){o.cn=null}
 Object.keys(o).forEach(k=>Array.isArray(o[k])&&o[k].forEach((x,j)=>{if(x&&x.properties){x.properties.fid=j;x.properties.k=k}}));
 return o}
// Thiessen dan isohyet: sama dengan peta Leaflet di tab 3 (hanya tampil bila metode hujan wilayah memakainya)
function hujanWil(o,PG,CD){try{if(typeof pgCompute!=='function')return;const LC=pgCompute();if(!LC||!LC.P||!LC.P.length)return;const ctx=LC.ctx,ll=v=>{const g=ctx.inv(v);return[g[0],g[1]]};
 if(PG.method==='thiessen'&&typeof cellOf==='function'){const xs=[],ys=[];LC.per.forEach(e=>e.poly.pr.forEach(r=>r.forEach(v=>{xs.push(v[0]);ys.push(v[1])})));LC.P.forEach(q=>{xs.push(q.x);ys.push(q.y)});
  const a=Math.min(...xs),b=Math.min(...ys),c=Math.max(...xs),d=Math.max(...ys),big=[[a-5,b-5],[c+5,b-5],[c+5,d+5],[a-5,d+5]];
  LC.P.forEach((q,i)=>{const cc=cellOf(big,i,LC.P);if(cc.length>2)o.thi.push(ft({type:'Polygon',coordinates:[tutupCincin(cc.map(ll))]},{nama:'Thiessen '+q.name,warna:CD[i%CD.length]}))})}
 if(PG.method==='isohyet'&&typeof isoVals==='function'&&typeof pgContours==='function'){const vals=isoVals(LC);if(!vals)return;const on=LC.per.filter(e=>e.poly.on),xs=[],ys=[];on.forEach(e=>e.poly.pr.forEach(r=>r.forEach(v=>{xs.push(v[0]);ys.push(v[1])})));if(!xs.length)return;
  const bb=[Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)+1,Math.max(...ys)+1],K=pgContours(LC,vals,bb,PG.pw);if(!K)return;
  const cv=document.createElement('canvas');cv.width=K.nx*6;cv.height=K.ny*6;const g=cv.getContext('2d'),px=x=>(x-bb[0])/(bb[2]-bb[0])*cv.width,py=y=>(bb[3]-y)/(bb[3]-bb[1])*cv.height;
  g.beginPath();on.forEach(e=>e.poly.pr.forEach(r=>{r.forEach((v,i)=>i?g.lineTo(px(v[0]),py(v[1])):g.moveTo(px(v[0]),py(v[1])));g.closePath()}));g.clip();
  for(let j=0;j<K.ny;j++)for(let i=0;i<K.nx;i++){const v=(K.F[j][i]+K.F[j][i+1]+K.F[j+1][i]+K.F[j+1][i+1])/4;g.fillStyle=isoCol(K.mx>K.mn?(v-K.mn)/(K.mx-K.mn):.5);const x0=px(K.X(i)),y0=py(K.Y(j+1));g.fillRect(x0,y0,px(K.X(i+1))-x0+.6,py(K.Y(j))-y0+.6)}
  const sw=ll([bb[0],bb[1]]),ne=ll([bb[2],bb[3]]);o.iso={url:cv.toDataURL(),w:sw[0],s:sw[1],e:ne[0],n:ne[1],mn:K.mn,mx:K.mx};
  K.segs.forEach(sg=>{if(sg.S.length)o.isoL.push(ft({type:'MultiLineString',coordinates:sg.S.map(q=>q.map(ll))},{nama:fmt(sg.L,0)+' mm',mm:sg.L}))})}}catch(_){}}
// tutupan lahan / jenis tanah (poligon dari berkas yang diimpor di 3.2)
function lahan(kind,PG){try{const L=PG[kind];if(!L||!L.lyrs||typeof cnVal==='undefined')return[];const ly=L.lyrs[L.li];if(!ly||!ly.feats)return[];
 const cl=typeof cnClasses==='function'?cnClasses(kind):[],col=new Map(cl.map((c,i)=>[c,typeof cnColor==='function'?cnColor(kind,c,i):PAL[i%PAL.length]])),out=[];
 ly.feats.forEach(q=>{const c=cnVal(q,L.field),rs=(q.r||[]).map(r=>r.filter(ok)).filter(r=>r.length>2);if(!rs.length)return;const polys=[];
  rs.forEach(r=>{const p=polys.find(P=>dalam(r[0],P[0]));if(p)p.push(tutupCincin(r));else polys.push([tutupCincin(r)])});
  polys.forEach(P=>out.push(ft({type:'Polygon',coordinates:P},{nama:String(c==null?'':c),warna:col.get(c)||'#9ca3af'})))});return out}catch(_){return[]}}

// ---------- definisi lapisan: kelompok, simbol, lapisan MapLibre, transparansi ----------
const GRP=[['das','DAS dan sungai'],['hujan','Hujan GPM'],['lahan','Lahan dan tanah'],['medan','Medan']];
const sw=(c,k)=>k==='l'?`<i class="glsw ln" style="--c:${c}"></i>`:k==='d'?`<i class="glsw dt" style="--c:${c}"></i>`:k==='p'?`<i class="glsw pl"></i>`:`<i class="glsw ar" style="--c:${c}"></i>`;
const RAMP={dem:'linear-gradient(90deg,#2c7bb6,#ffffbf,#a6611a,#f5f5f5)',iso:'linear-gradient(90deg,#eff6ff,#93c5fd,#2563eb,#1e3a8a)',cn:'linear-gradient(90deg,#1a9850,#a6d96a,#fee08b,#fdae61,#d73027)',shade:'linear-gradient(90deg,#1f2937,#9ca3af,#f9fafb)'};
function daftar(){if(!D)return[];const geo=x=>x.length?x:[],dem=D.dem;
 return [
  {k:'das',g:'das',t:T_('Batas DAS'),s:sw('#f59e0b','l'),f:D.das,n:0,ex:1,op:[['das','line-opacity',1]]},
  {k:'sub',g:'das',t:T_('Sub-DAS'),s:sw('#2563eb'),f:D.sub,n:1,ex:1,lb:1,op:[['sub','fill-opacity',null],['sub-g','line-opacity',.9]]},
  {k:'riv',g:'das',t:T_('Sungai'),s:sw('#38bdf8','l'),f:D.riv,n:1,ex:1,op:[['riv','line-opacity',1]]},
  {k:'utama',g:'das',t:T_('Sungai utama, outlet, hulu'),s:sw('#1d4ed8','l'),f:D.utama.concat(D.titikU.map(q=>ft({type:'Point',coordinates:q[0]},{nama:q[2]}))),n:0,ex:1,lb:1,op:[['utama','line-opacity',1]]},
  {k:'gpm',g:'hujan',t:T_('Titik GPM / stasiun'),s:sw('#ea580c','d'),f:D.gpm,n:1,ex:1,lb:1,op:[['gpm','circle-opacity',1],['gpm','circle-stroke-opacity',1]]},
  {k:'sel',g:'hujan',t:T_('Sel grid GPM'),s:sw('#0d9488'),f:D.sel,n:1,ex:1,op:[['sel','fill-opacity',.12],['sel-g','line-opacity',1]]},
  {k:'thi',g:'hujan',t:T_('Poligon Thiessen'),s:sw('#10b981'),f:D.thi,n:1,ex:1,op:[['thi','fill-opacity',.28],['thi-g','line-opacity',.8]]},
  {k:'iso',g:'hujan',t:T_('Isohyet'),s:`<i class="glsw rp" style="background:${RAMP.iso}"></i>`,f:D.iso?D.isoL.concat([ft({type:'LineString',coordinates:[[D.iso.w,D.iso.s],[D.iso.e,D.iso.n]]})]):[],n:0,ex:D.isoL.length?1:0,lb:0,op:[['iso','raster-opacity',.75],['iso-l','line-opacity',1]],exf:D.isoL},
  {k:'lc',g:'lahan',t:T_('Tutupan lahan'),s:sw('#2f8f46','p'),f:geo(D.lc),n:1,ex:1,op:[['lc','fill-opacity',.6]]},
  {k:'soil',g:'lahan',t:T_('Jenis tanah'),s:sw('#b8733a','p'),f:geo(D.soil),n:1,ex:1,op:[['soil','fill-opacity',.6]]},
  {k:'cn',g:'lahan',t:T_('CN (AMC II)'),s:`<i class="glsw rp" style="background:${RAMP.cn}"></i>`,f:D.cn?[ft({type:'LineString',coordinates:[[D.cn.w,D.cn.s],[D.cn.e,D.cn.n]]})]:[],n:0,ex:0,op:[['cn','raster-opacity',.8]]},
  {k:'dem',g:'medan',t:T_('DEM pekerjaan'),s:`<i class="glsw rp" style="background:${RAMP.dem}"></i>`,f:dem?[ft({type:'LineString',coordinates:[[dem.w,dem.s],[dem.e,dem.n]]})]:[],n:0,op:[['dem','raster-opacity',.7]]},
  {k:'shade',g:'medan',t:T_('Bayangan bukit'),s:`<i class="glsw rp" style="background:${RAMP.shade}"></i>`,f:[],n:0,always:1,op:[['bayang','hillshade-exaggeration',.35]]}
 ].filter(x=>x.f.length||x.always)}
const LID={das:['das','das-h'],sub:['sub','sub-g'],riv:['riv'],utama:['utama'],gpm:['gpm'],sel:['sel','sel-g'],thi:['thi','thi-g'],iso:['iso','iso-l'],lc:['lc'],soil:['soil'],cn:['cn'],dem:['dem'],shade:['bayang']};
const opv=k=>k in ST.op?ST.op[k]:1;

// ---------- gaya peta ----------
const gelap=()=>{const b=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();const m=b.match(/^#([0-9a-f]{6})$/i);if(!m)return false;const n=parseInt(m[1],16);return((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)<110};
function gaya(){const dk=gelap();
 return{version:8,projection:{type:'globe'},
  sky:{'sky-color':dk?'#0b1526':'#9ec5ff','horizon-color':dk?'#1e3a5f':'#e6f0ff','fog-color':dk?'#0b1526':'#ffffff','sky-horizon-blend':.6,'horizon-fog-blend':.7,'fog-ground-blend':.4,'atmosphere-blend':['interpolate',['linear'],['zoom'],0,1,5,1,7,0]},
  sources:{dem:{type:'raster-dem',tiles:[DEM],tileSize:256,maxzoom:14,encoding:'terrarium',attribution:'Medan: Terrain Tiles (AWS Open Data, SRTM dkk.)'}},
  layers:[{id:'latar',type:'background',paint:{'background-color':dk?'#0b1220':'#e5ebf2'}}]}}
// urutan dari bawah ke atas: kelompok di atas pada daftar menutupi kelompok di bawahnya (seperti SOCA)
const URUT=['base','ref','dem','bayang','lc','soil','cn','iso','iso-l','thi','thi-g','sel','sel-g','sub','sub-g','das-h','das','riv','utama','gpm','pilih-f','pilih-l','pilih-p'];
const sebelum=id=>{const i=URUT.indexOf(id);for(let j=i+1;j<URUT.length;j++)if(map.getLayer(URUT[j]))return URUT[j];return undefined};
function pasangBase(){const m=map;['ref','base'].forEach(id=>{if(m.getLayer(id))m.removeLayer(id);if(m.getSource(id))m.removeSource(id)});
 const b=BASE[ST.base];if(!b)return;m.addSource('base',{type:'raster',tiles:[b[0]],tileSize:256,maxzoom:b[2],attribution:b[1]});m.addLayer({id:'base',type:'raster',source:'base'},sebelum('base'));
 if(ST.base==='hyb'){m.addSource('ref',{type:'raster',tiles:[REF],tileSize:256,maxzoom:19});m.addLayer({id:'ref',type:'raster',source:'ref'},sebelum('ref'))}}
function lapisan(){const m=map,add=(src,data)=>{if(!m.getSource(src))m.addSource(src,{type:'geojson',data:fc(data)})};
 pasangBase();
 if(D.dem){m.addSource('demp',{type:'image',url:D.dem.url,coordinates:[[D.dem.w,D.dem.n],[D.dem.e,D.dem.n],[D.dem.e,D.dem.s],[D.dem.w,D.dem.s]]});m.addLayer({id:'dem',type:'raster',source:'demp',paint:{'raster-opacity':.7}})}
 m.addLayer({id:'bayang',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.35,'hillshade-shadow-color':'#1f2937'}});
 ['lc','soil'].forEach(k=>{if(!D[k].length)return;add(k,D[k]);m.addLayer({id:k,type:'fill',source:k,paint:{'fill-color':['get','warna'],'fill-opacity':.6,'fill-outline-color':'rgba(255,255,255,.35)'}})});
 if(D.cn){m.addSource('cnp',{type:'image',url:D.cn.url,coordinates:[[D.cn.w,D.cn.n],[D.cn.e,D.cn.n],[D.cn.e,D.cn.s],[D.cn.w,D.cn.s]]});m.addLayer({id:'cn',type:'raster',source:'cnp',paint:{'raster-opacity':.8,'raster-resampling':'nearest'}})}
 if(D.iso){m.addSource('isop',{type:'image',url:D.iso.url,coordinates:[[D.iso.w,D.iso.n],[D.iso.e,D.iso.n],[D.iso.e,D.iso.s],[D.iso.w,D.iso.s]]});m.addLayer({id:'iso',type:'raster',source:'isop',paint:{'raster-opacity':.75}});
  add('iso-l',D.isoL);m.addLayer({id:'iso-l',type:'line',source:'iso-l',paint:{'line-color':'#0d9488','line-width':1.5}})}
 if(D.thi.length){add('thi',D.thi);m.addLayer({id:'thi',type:'fill',source:'thi',paint:{'fill-color':['get','warna'],'fill-opacity':.28}});m.addLayer({id:'thi-g',type:'line',source:'thi',paint:{'line-color':['get','warna'],'line-width':1.2,'line-opacity':.8}})}
 add('sel',D.sel);m.addLayer({id:'sel',type:'fill',source:'sel',paint:{'fill-color':['get','warna'],'fill-opacity':.12}});m.addLayer({id:'sel-g',type:'line',source:'sel',paint:{'line-color':['get','warna'],'line-width':1.5,'line-dasharray':[3,2]}});
 add('sub',D.sub);m.addLayer({id:'sub',type:'fill',source:'sub',paint:{'fill-color':['get','warna'],'fill-opacity':['case',['==',['get','on'],1],.22,.08]}});
 m.addLayer({id:'sub-g',type:'line',source:'sub',paint:{'line-color':'#ffffff','line-width':1.4,'line-opacity':.9}});
 add('das',D.das);m.addLayer({id:'das-h',type:'line',source:'das',paint:{'line-color':'#111827','line-width':6,'line-opacity':.35,'line-blur':2}});
 m.addLayer({id:'das',type:'line',source:'das',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#f59e0b','line-width':3.2}});
 add('riv',D.riv);m.addLayer({id:'riv',type:'line',source:'riv',layout:{'line-join':'round'},paint:{'line-color':'#38bdf8','line-width':1.8}});
 add('utama',D.utama);m.addLayer({id:'utama',type:'line',source:'utama',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#1d4ed8','line-width':4}});
 add('gpm',D.gpm);m.addLayer({id:'gpm',type:'circle',source:'gpm',paint:{'circle-radius':6.5,'circle-color':['get','warna'],'circle-stroke-color':'#ffffff','circle-stroke-width':2}});
 // sorotan objek terpilih
 add('pilih',[]);m.addLayer({id:'pilih-f',type:'fill',source:'pilih',filter:['==',['geometry-type'],'Polygon'],paint:{'fill-color':'#facc15','fill-opacity':.25}});
 m.addLayer({id:'pilih-l',type:'line',source:'pilih',filter:['!=',['geometry-type'],'Point'],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#facc15','line-width':4}});
 m.addLayer({id:'pilih-p',type:'circle',source:'pilih',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':11,'circle-color':'rgba(250,204,21,.35)','circle-stroke-color':'#facc15','circle-stroke-width':3}});
 label();
 pop=new maplibregl.Popup({closeButton:false,closeOnClick:false,className:'glpop'});
 ['sub','sel','riv','utama','thi','iso-l','lc','soil','gpm'].forEach(id=>{if(!m.getLayer(id))return;m.on('mousemove',id,e=>{const f=e.features&&e.features[0];if(!f||!hover())return;m.getCanvas().style.cursor='pointer';pop.setLngLat(e.lngLat).setHTML(ES(f.properties.nama||'')).addTo(m)});m.on('mouseleave',id,()=>{m.getCanvas().style.cursor='';pop.remove()})});
 m.on('click',klik);m.on('mousemove',e=>status(e.lngLat));m.on('moveend',()=>{if(!hover())status(m.getCenter())});
 m.on('zoomend',terapkan);medan(true);Object.keys(ST.op).forEach(k=>opasitas(k));terapkan();status(m.getCenter())}
// label sebagai penanda HTML (tanpa server huruf/glyph)
function label(){const m=map;mk.forEach(x=>x.m.remove());mk=[];const lb=(k,ll,t,c,cls)=>{const e=document.createElement('div');e.className='gllb '+(cls||'');e.innerHTML=(c?`<i style="background:${c}"></i>`:'')+ES(t);mk.push({k,m:new maplibregl.Marker({element:e,anchor:cls==='sbl'?'center':'left',offset:cls==='sbl'?[0,0]:[8,0]}).setLngLat(ll).addTo(m)})};
 D.gpm.forEach(f=>lb('gpm',f.geometry.coordinates,f.properties.nama,'',''));
 D.titikU.forEach(q=>lb('utama',q[0],q[2],q[1],'tu'));
 const seen=new Set();if(D.sub.length<=40)D.sub.forEach(f=>{if(seen.has(f.properties.nama))return;seen.add(f.properties.nama);const b=bbox([f]);if(b)lb('sub',[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],f.properties.nama,'','sbl')})}
function terapkan(){if(!map)return;Object.keys(LID).forEach(k=>LID[k].forEach(id=>{if(map.getLayer(id))map.setLayoutProperty(id,'visibility',ST.hide[k]?'none':'visible')}));
 if(map.getLayer('das-h'))map.setLayoutProperty('das-h','visibility',ST.hide.das?'none':'visible');
 const zs=map.getZoom()>=(sm()?11.8:10.3);mk.forEach(x=>{x.m.getElement().style.display=ST.hide[x.k]||!ST.lbl[x.k]||(x.k==='sub'&&!zs)?'none':''});legenda()}
function opasitas(k){if(!map)return;const L=daftar().find(x=>x.k===k);if(!L)return;const o=opv(k);
 L.op.forEach(([id,p,b])=>{if(!map.getLayer(id))return;try{if(id==='sub'&&p==='fill-opacity')map.setPaintProperty(id,p,['case',['==',['get','on'],1],.22*o,.08*o]);else map.setPaintProperty(id,p,b*o)}catch(_){}});
 if(k==='das'&&map.getLayer('das-h'))map.setPaintProperty('das-h','line-opacity',.35*o)}
// tampilan 3D: medan + kamera miring; 2D: datar (seperti tombol 3D di bawah kompas pada SOCA)
function medan(awal){if(!map)return;try{map.setTerrain(ST.d3?{source:'dem',exaggeration:ST.ex}:null)}catch(_){}
 const b=document.querySelector('#globe [data-glr]');if(b){b.setAttribute('aria-pressed',ST.d3);b.classList.toggle('on',ST.d3)}
 const r=document.querySelector('#globe .glexr');if(r)r.hidden=!ST.d3;
 if(!awal)map.easeTo({pitch:ST.d3?Math.max(map.getPitch(),50):0,bearing:ST.d3?map.getBearing():0,duration:900})}

// ---------- zoom ----------
function zoomKe(feats,opt){if(!map||!feats||!feats.length)return false;const b=bbox(feats);if(!b)return false;
 const s=sm(),tp=document.querySelector('#globe .glp.tutup'),pad=s?{top:60,bottom:tp?110:Math.round(window.innerHeight*.45),left:28,right:28}:{top:80,bottom:60,left:60,right:380};
 const pit=ST.d3?((opt&&opt.pitch)||45):0,one=Math.abs(b[1][0]-b[0][0])<1e-6&&Math.abs(b[1][1]-b[0][1])<1e-6;
 if(one)map.flyTo({center:b[0],zoom:12,pitch:pit,duration:1600,essential:true,padding:pad});
 else map.fitBounds(b,Object.assign({padding:pad,maxZoom:13.5,duration:1800,essential:true,bearing:0},opt||{},{pitch:pit}));return true}
function zoomDas(){const f=D.das.length?D.das:D.sub.length?D.sub:D.riv.length?D.riv:D.gpm;if(!zoomKe(f,{pitch:50}))pesan(T_('Pekerjaan ini belum punya batas DAS. Impor batas DAS di tab 3.'))}
const zoomBumi=()=>map&&map.flyTo({center:[118,-2.5],zoom:sm()?1.6:2.4,pitch:0,bearing:0,duration:1600});
const sm=()=>window.innerWidth<700;
const hover=()=>window.matchMedia&&matchMedia('(hover:hover)').matches&&!sm();

// ---------- info objek (klik), bilah status, cari ----------
const ddm=v=>(v<0?'−':'')+fmt(Math.abs(v),5)+'°';
function elev(ll){if(!map||!ST.d3||!map.getTerrain())return NaN;try{const z=map.queryTerrainElevation(ll);return z==null||z===0?NaN:z/(ST.ex||1)}catch(_){return NaN}}
function status(ll){const e=document.querySelector('#globe .glst span');if(!e||!ll)return;const z=elev(ll);
 e.textContent=`${T_('Lintang')} ${ddm(ll.lat,1)} · ${T_('Bujur')} ${ddm(ll.lng,0)}${isFinite(z)?` · ${T_('Elevasi')} ± ${fmt(z,0)} m`:''}`}
const PRI=['gpm','utama','riv','iso-l','sub','sel','thi','lc','soil'];
function klik(e){if(pop)pop.remove();const ids=PRI.filter(id=>map.getLayer(id)&&map.getLayoutProperty(id,'visibility')!=='none'),p=e.point;
 const fs=ids.length?map.queryRenderedFeatures([[p.x-6,p.y-6],[p.x+6,p.y+6]],{layers:ids}):[];
 if(!hover())status(e.lngLat);
 if(!fs.length){if(cnAda()){pilih=null;const s=map.getSource('pilih');if(s)s.setData(fc([]));info('cn',{properties:{}},e.lngLat);return}bersih();return}
 fs.sort((a,b)=>PRI.indexOf(a.layer.id)-PRI.indexOf(b.layer.id));const q=fs[0],k=q.properties.k,i=q.properties.fid;tandai(k,i,e.lngLat)}
const cnAda=()=>D&&D.cn&&map&&map.getLayer('cn')&&map.getLayoutProperty('cn','visibility')!=='none';
function tandai(k,i,ll){const src=D[k];const x=src&&src[i];if(!x)return;pilih={k,i};
 const s=map.getSource('pilih');if(s)s.setData(fc([x]));info(k,x,ll)}
function bersih(){pilih=null;const s=map&&map.getSource('pilih');if(s)s.setData(fc([]));const c=document.querySelector('#globe .glinfo');if(c)c.hidden=true}
function info(k,x,ll){const c=document.querySelector('#globe .glinfo');if(!c)return;const p=x.properties,R=[],N=D.N;
 const row=(a,b)=>R.push(`<tr><th>${ES(a)}</th><td>${b}</td></tr>`);let jd='',ik='';
 if(k==='sub'){jd=T_('Sub-DAS');ik=p.nama;row(T_('Luas'),fmt(p.luas,2)+' km²');row(T_('Ikut hitung'),p.on?T_('Ya'):T_('Tidak'));if(isFinite(p.cn))row('CN II',fmt(p.cn,1))}
 else if(k==='gpm'){jd=T_('Titik GPM / stasiun');ik=p.nama;const c=x.geometry.coordinates;row(T_('Lintang'),ddm(c[1],1));row(T_('Bujur'),ddm(c[0],0));if(isFinite(p.dx))row(T_('Ukuran sel'),fmt(2*p.dx,3)+'° × '+fmt(2*p.dy,3)+'°')}
 else if(k==='sel'){jd=T_('Sel grid GPM');ik=p.nama;row('B / S',fmt(p.w,4)+'° / '+fmt(p.s,4)+'°');row('T / U',fmt(p.e,4)+'° / '+fmt(p.n,4)+'°')}
 else if(k==='riv'){jd=T_('Sungai');ik=p.nama;row(T_('Panjang'),fmt(p.pj,2)+' km')}
 else if(k==='utama'){jd=T_('Sungai utama');ik='';if(N){row('L',fmt(N.L,2)+' km');if(isFinite(N.Lc))row(T_('Panjang ke titik berat Lc'),fmt(N.Lc,2)+' km');if(isFinite(N.Seq))row(T_('Kemiringan ekuivalen S'),fmt(N.Seq,5));if(isFinite(N.zh)&&isFinite(N.zo))row(T_('Elevasi hulu / outlet'),fmt(N.zh,0)+' / '+fmt(N.zo,0)+' m')}}
 else if(k==='thi'){jd=T_('Poligon Thiessen');ik=p.nama}
 else if(k==='isoL'){jd=T_('Isohyet');ik=p.nama;row(T_('Hujan'),fmt(p.mm,0)+' mm')}
 else if(k==='lc'||k==='soil'){jd=k==='lc'?T_('Tutupan lahan'):T_('Jenis tanah');ik='';row(T_('Kelas'),ES(p.nama))}
 if(k==='cn'){jd=T_('CN (AMC II)');ik=''}
 if(ll&&cnAda()){const v=D.cn.at(ll.lng,ll.lat);if(isFinite(v))row(T_('CN di titik ini'),fmt(v,1)+(D.cn.slope?' ('+T_('terkoreksi lereng')+')':''))}
 if(ll){const z=elev(ll);row(T_('Lokasi diklik'),ddm(ll.lat)+', '+ddm(ll.lng)+(isFinite(z)?`<br>${T_('Elevasi')} ± ${fmt(z,0)} m`:''))}
 c.innerHTML=`<div class="glih"><div><small>${ES(jd)}</small><b>${ES(ik||jd)}</b></div><button type="button" class="glib" data-glzx aria-label="${ES(T_('Zoom ke lapisan'))}" title="${ES(T_('Zoom ke lapisan'))}">${SV(IK.zoom,18)}</button><button type="button" class="glib" data-glic aria-label="${ES(T_('Tutup'))}">${SV(IK.x,18)}</button></div><table>${R.join('')}</table>`;
 c.hidden=false;if(sm()){const pn=document.querySelector('#globe .glp');if(pn)pn.classList.add('tutup')}}
function cariIsi(q){const box=document.querySelector('#globe .glsr');if(!box)return;q=(q||'').trim().toLowerCase();if(!q){box.hidden=true;box.innerHTML='';return}
 const out=[],seen=new Set();[['sub',T_('Sub-DAS')],['gpm',T_('Titik GPM / stasiun')],['riv',T_('Sungai')]].forEach(([k,t])=>(D[k]||[]).forEach((x,i)=>{const n=x.properties.nama||'';if(!n||n.toLowerCase().indexOf(q)<0||seen.has(k+n))return;seen.add(k+n);out.push([k,i,n,t])}));
 box.innerHTML=out.length?out.slice(0,8).map(([k,i,n,t])=>`<button type="button" data-glgo="${k}|${i}"><b>${ES(n)}</b><small>${ES(t)}</small></button>`).join(''):`<p>${T_('Tidak ditemukan')}</p>`;box.hidden=false}
function cariKe(k,i){const x=D[k]&&D[k][i];if(!x)return;if(ST.hide[k]){ST.hide[k]=false;terapkan();panel()}
 const all=k==='sub'?D.sub.filter(y=>y.properties.nama===x.properties.nama):[x];zoomKe(all);tandai(k,i,null);
 const inp=document.querySelector('#globe [data-glq]'),box=document.querySelector('#globe .glsr');if(box)box.hidden=true;if(inp){inp.value='';inp.blur()}
 if(sm())document.getElementById('globe').classList.remove('cari')}

// ---------- legenda: hanya lapisan yang tampil ----------
function legenda(){const e=document.querySelector('#globe .glleg .glb2');if(!e||!D)return;const L=daftar().filter(x=>!ST.hide[x.k]&&x.k!=='shade'),it=[];
 L.forEach(x=>{if(x.k==='dem'&&D.dem)it.push(`<li>${x.s}<span>${ES(x.t)}${isFinite(D.dem.zmn)?` <small>${fmt(D.dem.zmn,0)}–${fmt(D.dem.zmx,0)} m</small>`:''}</span></li>`);
  else if(x.k==='cn'&&D.cn)it.push(`<li>${x.s}<span>${ES(x.t)} <small>${fmt(D.cn.mn,0)}–${fmt(D.cn.mx,0)}</small></span></li>`);
  else if(x.k==='iso'&&D.iso)it.push(`<li>${x.s}<span>${ES(x.t)} <small>${fmt(D.iso.mn,0)}–${fmt(D.iso.mx,0)} mm</small></span></li>`);
  else if(x.k==='lc'||x.k==='soil'){const m=new Map();D[x.k].forEach(y=>{if(!m.has(y.properties.nama))m.set(y.properties.nama,y.properties.warna)});it.push(`<li class="glh2">${ES(x.t)}</li>`);[...m].slice(0,10).forEach(([n,c])=>it.push(`<li>${sw(c)}<span>${ES(n)}</span></li>`))}
  else if(x.k==='utama'){it.push(`<li>${x.s}<span>${T_('Sungai utama')}</span></li>`);D.titikU.forEach(q=>it.push(`<li>${sw(q[1],'d')}<span>${ES(q[2])}</span></li>`))}
  else it.push(`<li>${x.s}<span>${ES(x.t)}</span></li>`)});
 e.innerHTML=it.length?`<ul>${it.join('')}</ul>`:''}

// ---------- unduh lapisan dan simpan gambar ----------
function namaBerkas(){const pj=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();return String(pj?pj.name:'DAS-Way-Apu').replace(/[^\w\-]+/g,'-').replace(/-{2,}/g,'-').replace(/^-|-$/g,'')||'peta'}
async function simpan(nama,data,ok){try{const d=window.claude&&await claude.use('downloads');if(!d)throw new Error('x');await d.save({filename:nama,data});pesan(ok||T_('Tersimpan: {n}',{n:nama}))}
 catch(e){pesan(e&&e.code==='declined'?T_('Penyimpanan dibatalkan.'):T_('Gambar tidak dapat dibuat.'))}}
const bersihProp=p=>{const o={};Object.keys(p||{}).forEach(k=>{if(!['fid','k','warna','on'].includes(k)&&p[k]!=null&&p[k]!==''&&!(typeof p[k]==='number'&&!isFinite(p[k])))o[k]=typeof p[k]==='number'?+p[k].toFixed(6):p[k]});return o};
function kml(fs,nm){const c=a=>a.map(v=>v[0].toFixed(6)+','+v[1].toFixed(6)).join(' '),g=x=>{const t=x.type,q=x.coordinates;
  if(t==='Point')return`<Point><coordinates>${c([q])}</coordinates></Point>`;if(t==='LineString')return`<LineString><coordinates>${c(q)}</coordinates></LineString>`;
  if(t==='MultiLineString')return`<MultiGeometry>${q.map(l=>`<LineString><coordinates>${c(l)}</coordinates></LineString>`).join('')}</MultiGeometry>`;
  if(t==='Polygon')return`<Polygon>${q.map((r,i)=>`<${i?'innerBoundaryIs':'outerBoundaryIs'}><LinearRing><coordinates>${c(r)}</coordinates></LinearRing></${i?'innerBoundaryIs':'outerBoundaryIs'}>`).join('')}</Polygon>`;return''};
 return`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${ES(nm)}</name>${fs.map(x=>{const p=bersihProp(x.properties);return`<Placemark><name>${ES(p.nama||'')}</name><ExtendedData>${Object.keys(p).map(k=>`<Data name="${ES(k)}"><value>${ES(p[k])}</value></Data>`).join('')}</ExtendedData>${g(x.geometry)}</Placemark>`}).join('')}</Document></kml>`}
function unduhLapisan(k,jenis){const L=daftar().find(x=>x.k===k);if(!L||!L.ex)return;const fs=(L.exf||L.f).filter(x=>x.geometry&&x.geometry.coordinates&&x.geometry.coordinates.length),nm=namaBerkas()+'_'+k;
 if(jenis==='kml')simpan(nm+'.kml',new Blob([kml(fs,nm)],{type:'application/vnd.google-earth.kml+xml'}));
 else simpan(nm+'.geojson',new Blob([JSON.stringify(fc(fs.map(x=>({type:'Feature',properties:bersihProp(x.properties),geometry:x.geometry}))))],{type:'application/geo+json'}))}
function gambar(){if(!map)return;const g=document.getElementById('globe');map.once('render',()=>{try{
  const cv=map.getCanvas(),W=cv.width,H=cv.height,r=W/cv.clientWidth,o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d');x.drawImage(cv,0,0);
  const box=cv.getBoundingClientRect(),font=(s,b)=>`${b?'600 ':''}${Math.round(s*r)}px system-ui,sans-serif`;
  const kotak=(tx,X,Y,bg,fg,s)=>{x.font=font(s||12,1);const w=x.measureText(tx).width+12*r,h=(s||12)*1.7*r;x.fillStyle=bg;x.beginPath();x.roundRect?x.roundRect(X,Y-h/2,w,h,6*r):x.rect(X,Y-h/2,w,h);x.fill();x.fillStyle=fg;x.textBaseline='middle';x.fillText(tx,X+6*r,Y)};
  mk.forEach(q=>{const el=q.m.getElement();if(el.style.display==='none')return;const b=el.getBoundingClientRect();if(b.right<box.left||b.left>box.right||b.bottom<box.top||b.top>box.bottom)return;
   const sb=el.classList.contains('sbl');kotak(el.textContent,(b.left-box.left)*r,(b.top-box.top+b.height/2)*r,sb?'rgba(17,24,39,.6)':'rgba(255,255,255,.9)',sb?'#fff':'#111827',sb?11:12)});
  // judul, panah utara, skala, sumber
  kotak(document.querySelector('#globe .glt small').textContent,12*r,22*r,'rgba(255,255,255,.92)','#111827',14);
  x.save();x.translate(W-34*r,40*r);x.rotate(-map.getBearing()*Math.PI/180);x.fillStyle='#111827';x.beginPath();x.moveTo(0,-16*r);x.lineTo(9*r,12*r);x.lineTo(0,6*r);x.lineTo(-9*r,12*r);x.closePath();x.fill();x.fillStyle='#fff';x.font=font(11,1);x.textAlign='center';x.fillText('U',0,26*r);x.restore();
  const sc=g.querySelector('.maplibregl-ctrl-scale');if(sc){const sw2=sc.offsetWidth*r,X=12*r,Y=H-28*r;x.fillStyle='rgba(255,255,255,.9)';x.fillRect(X-4*r,Y-16*r,sw2+8*r,24*r);x.strokeStyle='#111827';x.lineWidth=2*r;x.beginPath();x.moveTo(X,Y-6*r);x.lineTo(X,Y+2*r);x.lineTo(X+sw2,Y+2*r);x.lineTo(X+sw2,Y-6*r);x.stroke();x.fillStyle='#111827';x.font=font(11,1);x.textAlign='left';x.textBaseline='alphabetic';x.fillText(sc.textContent,X+4*r,Y-3*r)}
  const at=(BASE[ST.base]?BASE[ST.base][1]+' · ':'')+'Hidrologi Nusantara';x.font=font(10);const aw=x.measureText(at).width;x.fillStyle='rgba(255,255,255,.85)';x.fillRect(W-aw-14*r,H-18*r,aw+14*r,18*r);x.fillStyle='#374151';x.textBaseline='middle';x.fillText(at,W-aw-7*r,H-9*r);
  o.toBlob(b=>{if(!b){pesan(T_('Gambar tidak dapat dibuat.'));return}const nm=namaBerkas()+'_peta.png';simpan(nm,b,T_('Gambar tersimpan: {n}',{n:nm}))},'image/png')}
 catch(_){pesan(T_('Gambar tidak dapat dibuat.'))}});map.triggerRepaint()}

// ---------- tampilan ----------
const CSS=`#globe{position:fixed;inset:0;z-index:9000;background:var(--bg);display:flex;flex-direction:column;color:var(--tx)}
#globe .glh{display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 8px;background:var(--sf);border-bottom:1px solid var(--bd);box-shadow:0 2px 10px rgba(0,0,0,.06);position:relative;z-index:4}
#globe .glh b{font-size:16px;display:block;line-height:1.2}#globe .glh small{color:var(--mu);font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#globe .glt{flex:1;min-width:0}#globe .glib{width:40px;height:40px;flex:none;border-radius:12px;border:0;background:transparent;color:var(--tx);display:grid;place-items:center;cursor:pointer}#globe .glib:hover{background:var(--ac)}
#globe .glzd{display:flex;flex:none;align-items:center;gap:6px;border:0;border-radius:999px;padding:9px 14px;background:var(--c1);color:#fff;font:600 14px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px rgba(37,99,235,.3)}
#globe .glq{position:relative;flex:0 1 280px;min-width:0}#globe .glq input{width:100%;box-sizing:border-box;height:40px;border:1px solid var(--bd);border-radius:999px;background:var(--bg);color:var(--tx);padding:0 14px 0 38px;font:14px system-ui,sans-serif}
#globe .glq>svg{position:absolute;left:12px;top:10px;color:var(--mu);pointer-events:none}
#globe .glsr{position:absolute;left:0;right:0;top:46px;background:var(--sf);border:1px solid var(--bd);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:6px;z-index:6;max-height:60vh;overflow:auto}
#globe .glsr button{display:block;width:100%;text-align:left;border:0;background:transparent;color:var(--tx);border-radius:10px;padding:9px 10px;cursor:pointer;font:14px system-ui,sans-serif}#globe .glsr button:hover,#globe .glsr button:focus{background:var(--ac)}
#globe .glsr small{display:block;color:var(--mu);font-size:12px}#globe .glsr p{margin:8px 10px;color:var(--mu);font-size:13.5px}
#globe .glm{flex:1;position:relative;min-height:0}#glmap{position:absolute;inset:0}
#globe .glst{flex:none;display:flex;align-items:center;gap:10px;min-height:26px;padding:3px 12px calc(env(safe-area-inset-bottom,0px) + 3px);background:var(--sf);border-top:1px solid var(--bd);color:var(--mu);font:12px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums}
#globe .glst span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#globe .glp,#globe .glinfo,#globe .glleg{position:absolute;z-index:2;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:0 8px 28px rgba(0,0,0,.16)}
#globe .glp{display:flex;flex-direction:column}
@media(min-width:700px){#globe .glp{top:12px;right:12px;width:340px;max-height:calc(100% - 24px);border-radius:16px}#globe .glinfo{top:12px;left:58px;width:290px;border-radius:14px}#globe .glleg{left:12px;bottom:40px;max-width:260px;border-radius:14px}#globe .glfab{display:none}}
@media(max-width:699px){#globe .glp{left:0;right:0;bottom:0;max-height:52%;border-radius:18px 18px 0 0}#globe .glp.tutup .glb{display:none}
 #globe .glinfo{left:8px;right:8px;bottom:64px;border-radius:16px;max-height:45%;overflow:auto}#globe .glleg{left:8px;bottom:64px;max-width:70%;border-radius:14px;max-height:45%;overflow:auto}
 #globe .glinfo:not([hidden])~.glleg{display:none}#globe .glq{display:none;position:absolute;left:10px;right:10px;top:100%;margin-top:6px;flex:none}#globe.cari .glq{display:block}#globe .glq input{background:var(--sf);box-shadow:0 6px 20px rgba(0,0,0,.18)}
 #globe .glhd{display:none}#globe .glfab{position:absolute;right:10px;top:10px;z-index:2;display:flex;flex-direction:column;gap:8px}
 #globe .glfab .glib{background:var(--sf);border:1px solid var(--bd);box-shadow:0 4px 14px rgba(0,0,0,.16);border-radius:50%;width:44px;height:44px}
 #globe .glfab .glib[aria-pressed="true"]{background:var(--c1);color:#fff;border-color:var(--c1)}}
@media(min-width:700px){#globe .glcm{display:none}}
#globe .glph{display:flex;align-items:center;gap:8px;padding:12px 14px 8px;font-weight:700;font-size:15px}#globe .glph span{flex:1}#globe .glph .glib{width:34px;height:34px}
#globe .glp.tutup .glph .glib svg{transform:rotate(0)}#globe .glph .glib svg{transform:rotate(180deg);transition:transform .2s}
#globe .glb{overflow:auto;padding:0 10px 12px}
#globe .gll{display:flex;align-items:center;gap:2px;padding:2px 2px 2px 8px;border-radius:12px;min-height:44px}#globe .gll:hover{background:var(--ac)}
#globe .gll label{flex:1;display:flex;align-items:center;gap:10px;cursor:pointer;font-size:14.5px;min-width:0}#globe .gll label span{min-width:0}#globe .gll small{color:var(--mu);font-size:12px;display:block}
#globe .gll input{width:20px;height:20px;accent-color:var(--c1);flex:none;margin:0}
#globe .glzl,#globe .glmo{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;background:transparent;color:var(--mu);border-radius:10px;cursor:pointer}#globe .glzl:hover,#globe .glmo:hover{background:var(--sf);color:var(--c1)}
#globe .glmo[aria-expanded="true"]{color:var(--c1);background:var(--sf)}
#globe .glset{margin:0 6px 6px 38px;padding:8px 10px;border-radius:12px;background:var(--ac);display:grid;gap:8px;font-size:13px}
#globe .glset label{display:flex;align-items:center;gap:8px}#globe .glset input[type=range]{flex:1;accent-color:var(--c1)}#globe .glset .gldl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#globe .glset .gldl button{border:1px solid var(--bd);background:var(--sf);color:var(--tx);border-radius:999px;padding:6px 12px;font:600 12.5px system-ui,sans-serif;cursor:pointer;display:inline-flex;gap:5px;align-items:center}
#globe .glsw{flex:none;width:22px;height:14px;border-radius:4px;background:color-mix(in srgb,var(--c) 30%,transparent);border:2px solid var(--c);box-sizing:border-box}#globe .glsw.ln{height:0;border-width:2px 0 0;border-radius:0;background:none;border-top:4px solid var(--c)}#globe .glsw.dt{width:14px;height:14px;border-radius:50%;background:var(--c);border:2px solid #fff;box-shadow:0 0 0 1px var(--bd)}#globe .glsw.rp{border:0}#globe .glsw.pl{border:0;background:linear-gradient(90deg,#2f8f46 33%,#f1d24c 33% 66%,#e06c57 66%)}
#globe .glsec{font-size:12px;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.04em;margin:12px 8px 4px}
#globe .glbs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 4px}#globe .glbs button{border:1px solid var(--bd);background:var(--sf);color:var(--tx);border-radius:12px;padding:8px 2px 7px;font:500 11.5px/1.15 system-ui,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:58px}
#globe .glbs button.on{background:color-mix(in srgb,var(--c1) 12%,var(--sf));border-color:var(--c1);color:var(--c1);font-weight:700}
#globe .glexr{display:flex;align-items:center;gap:10px;padding:8px 8px 0;font-size:13.5px}#globe .glexr input{flex:1;accent-color:var(--c1)}#globe .glexr[hidden]{display:none}
#globe .glmsg{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:5;background:rgba(17,24,39,.88);color:#fff;padding:9px 14px;border-radius:12px;font-size:13.5px;max-width:88%;text-align:center;pointer-events:none;transition:opacity .3s}
#globe .glload{position:absolute;inset:0;display:grid;place-items:center;font-size:14px;color:var(--mu);z-index:1}
#globe .glnote{color:var(--mu);font-size:12px;padding:6px 8px 0;line-height:1.45}
#globe .glinfo[hidden],#globe .glleg[hidden]{display:none}
#globe .glih{display:flex;align-items:center;gap:4px;padding:10px 6px 4px 14px}#globe .glih>div{flex:1;min-width:0}#globe .glih small{display:block;color:var(--mu);font-size:12px}#globe .glih b{display:block;font-size:15.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#globe .glih .glib{width:34px;height:34px}
#globe .glinfo table{width:100%;border-collapse:collapse;font-size:13.5px;margin:0 0 8px}#globe .glinfo th{text-align:left;font-weight:500;color:var(--mu);padding:5px 8px 5px 14px;vertical-align:top;width:45%}#globe .glinfo td{padding:5px 14px 5px 0;font-variant-numeric:tabular-nums;font-weight:600}
#globe .glinfo th,#globe .glinfo td{background:none!important}#globe .glinfo tr+tr th,#globe .glinfo tr+tr td{border-top:1px solid var(--bd)}
#globe .glleg .glph{padding:9px 8px 4px 12px;font-size:13.5px}#globe .glleg ul{list-style:none;margin:0;padding:0 12px 10px;display:grid;gap:5px;font-size:12.5px}#globe .glleg li{display:flex;align-items:center;gap:8px}#globe .glleg li small{color:var(--mu)}#globe .glleg li.glh2{font-weight:700;color:var(--mu);margin-top:4px}
#globe .glleg.tutup ul{display:none}#globe .glleg.tutup .glph{padding-bottom:9px}
.gllb{font:600 12px/1.2 system-ui,sans-serif;color:#111827;background:rgba(255,255,255,.9);padding:3px 7px;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.25);white-space:nowrap;display:flex;align-items:center;gap:5px;pointer-events:none}
.gllb i{width:9px;height:9px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.2)}.gllb.sbl{background:rgba(17,24,39,.6);color:#fff;font-weight:500;font-size:11px}
.glpop .maplibregl-popup-content{padding:5px 9px;border-radius:8px;font:600 12.5px system-ui,sans-serif;color:#111827}
#globe .maplibregl-ctrl-group{border-radius:12px}#globe .maplibregl-ctrl-attrib{font-size:10.5px}
#globe .gl3d button{width:auto!important;min-width:29px;padding:0 6px!important;font:700 12px/29px system-ui,sans-serif;color:#111827}#globe .gl3d button.on{background:var(--c1);color:#fff}
@media(max-width:699px){#globe .maplibregl-ctrl-bottom-right,#globe .maplibregl-ctrl-bottom-left{bottom:56px}#globe .glzd .gll1{display:none}#globe .glzd{padding:10px 12px}}
@media(min-width:700px){#globe .glzd .gll2{display:none}}`;
let msgT=0;function pesan(t){const e=document.querySelector('#globe .glmsg');if(!e)return;e.textContent=t;e.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>{e.style.opacity=0},3500)}
function panel(){const p=document.querySelector('#globe .glp');if(!p||!D)return;const L=daftar();
 const baris=x=>{const bk=ST.buka===x.k,set=bk?`<div class="glset" id="glset-${x.k}">
   ${x.op&&x.op.length?`<label>${T_('Transparansi')}<input type="range" min="0" max="100" step="5" value="${Math.round((1-opv(x.k))*100)}" data-glop="${x.k}" aria-label="${ES(T_('Transparansi')+': '+x.t)}"><b>${Math.round((1-opv(x.k))*100)}%</b></label>`:''}
   ${x.lb?`<label><input type="checkbox" data-gllb="${x.k}"${ST.lbl[x.k]?' checked':''}>${T_('Tampilkan label')}</label>`:''}
   ${x.ex?`<div class="gldl">${SV(IK.dl,16)}<span>${T_('Unduh lapisan')}</span><button type="button" data-glex="${x.k}|geojson">GeoJSON</button><button type="button" data-glex="${x.k}|kml">KML</button></div>`:''}</div>`:'';
  return `<div class="gll"><label><input type="checkbox" data-gl="${x.k}"${ST.hide[x.k]?'':' checked'}>${x.s}<span>${ES(x.t)}${x.n?`<small>${T_('{n} objek',{n:x.f.length})}</small>`:''}</span></label>${x.f.length?`<button type="button" class="glzl" data-glz="${x.k}" aria-label="${ES(T_('Zoom ke lapisan'))}: ${ES(x.t)}" title="${ES(T_('Zoom ke lapisan'))}">${SV(IK.zoom,18)}</button>`:''}<button type="button" class="glmo" data-glmo="${x.k}" aria-expanded="${bk}" aria-label="${ES(T_('Pengaturan lapisan'))}: ${ES(x.t)}" title="${ES(T_('Pengaturan lapisan'))}">${SV(IK.more,18)}</button></div>${set}`};
 const grp=GRP.map(([g,t])=>{const r=L.filter(x=>x.g===g);if(!r.length)return'';return `<div class="glsec">${T_(t)}</div>${r.map(baris).join('')}${g==='medan'?`<div class="glexr"${ST.d3?'':' hidden'}><span>${T_('Pembesaran tinggi')}</span><input type="range" min="1" max="3" step="0.25" value="${ST.ex}" data-glex2 aria-label="${ES(T_('Pembesaran tinggi'))}"><b>${fmt(ST.ex,2)}×</b></div>`:''}`}).join('');
 p.querySelector('.glb').innerHTML=(L.some(x=>x.f.length)?grp:`<p class="glnote">${T_('Pekerjaan ini belum punya batas DAS. Impor batas DAS di tab 3.')}</p>${grp}`)+
 `<div class="glsec">${T_('Peta dasar')}</div><div class="glbs">${BTN.map(([k,t,ic])=>`<button type="button" data-glb="${k}" class="${ST.base===k?'on':''}" aria-pressed="${ST.base===k}">${SV(IK[ic],20)}<span>${T_(t)}</span></button>`).join('')}</div>
 <p class="glnote">${T_('Miringkan peta dengan dua jari (HP) atau klik kanan + geser (komputer)')}. ${T_('Peta dan medan dari sumber terbuka gratis. Perlu internet.')}</p>`}
// tombol 3D di bawah kompas
class Ctl3D{onAdd(){const d=document.createElement('div');d.className='maplibregl-ctrl maplibregl-ctrl-group gl3d';d.innerHTML=`<button type="button" data-glr aria-pressed="${ST.d3}" class="${ST.d3?'on':''}" title="${ES(T_('Tampilan 3D'))}" aria-label="${ES(T_('Tampilan 3D'))}">3D</button>`;return d}onRemove(){}}
function buka(){if(document.getElementById('globe'))return;
 if(!document.getElementById('glcss')){const s=document.createElement('style');s.id='glcss';s.textContent=CSS;document.head.appendChild(s)}
 const pj=window.HidroProyek&&HidroProyek.current&&HidroProyek.current(),nm=pj?pj.name:T_('DAS Way Apu (contoh)');
 const g=document.createElement('div');g.id='globe';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-label',T_('Peta DAS'));
 g.innerHTML=`<div class="glh"><button type="button" class="glib" data-glx aria-label="${ES(T_('Tutup'))}">${SV(IK.back,22)}</button><div class="glt"><b>${T_('Peta DAS')}</b><small>${ES(nm)}</small></div>
  <div class="glq">${SV(IK.cari,18)}<input type="search" data-glq placeholder="${ES(T_('Cari sub-DAS, titik GPM, sungai'))}" aria-label="${ES(T_('Cari'))}" autocomplete="off"><div class="glsr" hidden></div></div>
  <button type="button" class="glib glcm" data-glcari aria-label="${ES(T_('Cari'))}" title="${ES(T_('Cari'))}">${SV(IK.cari,20)}</button>
  <button type="button" class="glib glhd" data-glcam aria-label="${ES(T_('Simpan gambar'))}" title="${ES(T_('Simpan gambar'))}">${SV(IK.cam,20)}</button>
  <button type="button" class="glib glhd" data-glhome aria-label="${ES(T_('Lihat seluruh bumi'))}" title="${ES(T_('Lihat seluruh bumi'))}">${SV(IK.globe,20)}</button>
  <button type="button" class="glzd" data-gldas>${SV(IK.das,18)}<span class="gll1">${T_('Zoom ke seluruh DAS')}</span><span class="gll2">${T_('Zoom DAS')}</span></button></div>
  <div class="glm"><div id="glmap"></div><div class="glload">${T_('Memuat peta…')}</div><div class="glmsg" style="opacity:0"></div>
  <div class="glfab"><button type="button" class="glib" data-glhome aria-label="${ES(T_('Lihat seluruh bumi'))}">${SV(IK.globe,20)}</button><button type="button" class="glib" data-glcam aria-label="${ES(T_('Simpan gambar'))}">${SV(IK.cam,20)}</button><button type="button" class="glib" data-glleg aria-pressed="false" aria-label="${ES(T_('Legenda'))}">${SV(IK.leg,20)}</button></div>
  <div class="glinfo" hidden aria-live="polite"></div>
  <div class="glleg${ST.leg==='0'?' tutup':''}"${sm()?' hidden':''}><div class="glph">${SV(IK.leg,16)}<span>${T_('Legenda')}</span><button type="button" class="glib" data-gllg aria-label="${ES(T_('Legenda'))}">${SV(IK.up,18)}</button></div><div class="glb2"></div></div>
  <div class="glp${sm()?' tutup':''}"><div class="glph">${SV(IK.lyr,18)}<span>${T_('Lapisan')}</span><button type="button" class="glib" data-glp aria-label="${ES(T_('Buka/tutup daftar lapisan'))}">${SV(IK.up,20)}</button></div><div class="glb"></div></div></div>
  <div class="glst"><span>${T_('Ketuk objek di peta untuk melihat nilainya')}</span></div>`;
 document.body.appendChild(g);document.documentElement.classList.add('globe-on');
 try{history.pushState({globe:1},'')}catch(_){}
 D=kumpul();panel();legenda();
 muat().then(()=>{if(!document.getElementById('globe'))return;const ld=g.querySelector('.glload');
  try{map=new maplibregl.Map({container:'glmap',style:gaya(),center:[118,-2.5],zoom:sm()?1.3:2,maxPitch:80,attributionControl:{compact:true}})}
  catch(e){ld.textContent=T_('Perangkat ini tidak mendukung peta 3D (WebGL).');return}
  map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-left');map.addControl(new Ctl3D(),'top-left');
  map.addControl(new maplibregl.ScaleControl({unit:'metric'}),'bottom-left');
  let te=0;map.on('error',e=>{if(e&&e.sourceId==='base'&&++te===4)pesan(T_('Ubin peta dasar tidak dapat dimuat. Periksa internet.'))});
  map.on('load',()=>{ld.remove();siap=true;const lipat=()=>{const at=g.querySelector('.maplibregl-ctrl-attrib');if(at)at.classList.remove('maplibregl-compact-show')};lipat();map.once('idle',lipat);lapisan();setTimeout(()=>{if(D.das.length||D.sub.length||D.gpm.length)zoomDas()},500)})})
 .catch(()=>{const ld=g.querySelector('.glload');if(ld)ld.textContent=T_('Pustaka globe tidak dapat dimuat.')})}
function tutup(fromPop){const g=document.getElementById('globe');if(!g)return;siap=false;if(map){try{map.remove()}catch(_){}map=null}mk=[];pilih=null;g.remove();document.documentElement.classList.remove('globe-on');
 if(!fromPop&&history.state&&history.state.globe)try{history.back()}catch(_){}}
window.addEventListener('popstate',()=>{if(document.getElementById('globe'))tutup(true)});
document.addEventListener('keydown',e=>{const g=document.getElementById('globe');if(!g||document.getElementById('pkunci'))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();g.classList.add('cari');const i=g.querySelector('[data-glq]');if(i)i.focus();return}
 if(e.key!=='Escape')return;const box=g.querySelector('.glsr');
 const qi=g.querySelector('[data-glq]');if((box&&!box.hidden)||document.activeElement===qi||g.classList.contains('cari')){if(box)box.hidden=true;if(qi){qi.value='';qi.blur()}g.classList.remove('cari');return}
 if(pilih){bersih();return}tutup()});
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#globe'))return;
 if('glq' in t.dataset)return cariIsi(t.value);
 if(t.dataset.glop){const k=t.dataset.glop;ST.op[k]=1-(+t.value)/100;const b=t.parentNode.querySelector('b');if(b)b.textContent=t.value+'%';opasitas(k);return}
 if('glex2' in t.dataset){ST.ex=+t.value;LSS('hidro-globe-ex',ST.ex);const b=t.parentNode.querySelector('b');if(b)b.textContent=fmt(ST.ex,2)+'×';if(map&&ST.d3)try{map.setTerrain({source:'dem',exaggeration:ST.ex})}catch(_){}}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ui="globe"],[data-glx],[data-gldas],[data-glhome],[data-glz],[data-glb],[data-glp],[data-glr],[data-glmo],[data-glex],[data-glgo],[data-glcam],[data-glleg],[data-gllg],[data-glic],[data-glzx],[data-glcari]');if(!t)return;
 if(t.dataset.ui==='globe'){e.preventDefault();const s=document.getElementById('sheet');if(s)s.classList.remove('on');buka();return}
 const g=document.getElementById('globe');if(!g)return;
 if('glx' in t.dataset)return tutup();if('gldas' in t.dataset)return zoomDas();if('glhome' in t.dataset)return zoomBumi();if('glcam' in t.dataset)return gambar();
 if('glp' in t.dataset){t.closest('.glp').classList.toggle('tutup');if(sm()&&!t.closest('.glp').classList.contains('tutup'))bersih();return}
 if('glr' in t.dataset){ST.d3=!ST.d3;LSS('hidro-globe-relief',ST.d3?'1':'0');medan();return}
 if('glic' in t.dataset)return bersih();
 if('glzx' in t.dataset){if(pilih){const x=D[pilih.k][pilih.i];zoomKe(pilih.k==='sub'?D.sub.filter(y=>y.properties.nama===x.properties.nama):[x])}return}
 if('glcari' in t.dataset){g.classList.toggle('cari');const i=g.querySelector('[data-glq]');if(g.classList.contains('cari')&&i)i.focus();return}
 if('glleg' in t.dataset){const l=g.querySelector('.glleg'),on=l.hidden;l.hidden=!on;l.classList.remove('tutup');t.setAttribute('aria-pressed',on);if(on)bersih();return}
 if('gllg' in t.dataset){const l=t.closest('.glleg');l.classList.toggle('tutup');ST.leg=l.classList.contains('tutup')?'0':'';LSS('hidro-peta-leg',ST.leg);return}
 if(t.dataset.glgo){const [k,i]=t.dataset.glgo.split('|');return cariKe(k,+i)}
 if(t.dataset.glmo){ST.buka=ST.buka===t.dataset.glmo?'':t.dataset.glmo;panel();const b=g.querySelector(`[data-glmo="${ST.buka||t.dataset.glmo}"]`);if(b)b.focus();return}
 if(t.dataset.glex){const [k,j]=t.dataset.glex.split('|');return unduhLapisan(k,j)}
 if(t.dataset.glz){const k=t.dataset.glz,L=daftar().find(x=>x.k===k);if(!L)return;if(ST.hide[k]){ST.hide[k]=false;terapkan();panel()}zoomKe(L.f);if(sm())g.querySelector('.glp').classList.add('tutup');return}
 if(t.dataset.glb){ST.base=t.dataset.glb;LSS('hidro-globe-base',ST.base);if(map&&siap)pasangBase();panel()}});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#globe'))return;
 if(t.dataset.gl){ST.hide[t.dataset.gl]=!t.checked;terapkan();if(ST.hide[t.dataset.gl]&&pilih&&pilih.k===t.dataset.gl)bersih()}
 if(t.dataset.gllb){ST.lbl[t.dataset.gllb]=t.checked;terapkan()}});
window.HidroGlobe={buka,tutup,_data:()=>kumpul(),_map:()=>map,_st:ST};
})();
