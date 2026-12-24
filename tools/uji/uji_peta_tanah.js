// Uji peta jenis tanah di tab 10 (js/tema-peta.js, cn-tanah.js): HSG ganda (D/D, C/D) memakai warna dan baris legenda kelompok yang dipakai
// hitungan CN, luas muka air tanah dangkal tertulis, luas, CN, dan debit tetap, padanan diubah, data tanah unggahan, 4 bahasa, HP 360 px.
// Luas acuan dihitung ulang dari ubin cn-data/ dengan titik contoh, terpisah dari hitungan aplikasi.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_peta_tanah.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),zlib=require('zlib');const URL_=process.env.URL_UJI||'http://127.0.0.1:8790/index.html',DIR=path.join(__dirname,'..','..','cn-data');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs='id',hp=false)=>{const c=await br.newContext(hp?{viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1300,height:900}});
  await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route(/\/cn-data\//,r=>{const p=path.join(DIR,decodeURIComponent(new URL(r.request().url()).pathname.split('/cn-data/')[1]));return fs.existsSync(p)?r.fulfill({headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(p)}):r.fulfill({status:404,body:''})});
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t));
   window.angka=()=>JSON.stringify([LAST.mS,document.getElementById('iCN').value,CNC.tot.cn,CNC.aS]);window.teks=()=>[...document.querySelectorAll('#plstat text')].map(t=>t.textContent);
   // warna berbeda pada citra tanah
   window.warna=async()=>{const i=new Image();i.src=document.querySelector('#plsvg image[data-op="soil"]').getAttribute('href');await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data,s=new Set();for(let k=0;k<d.length;k+=4)if(d[k+3])s.add('#'+[d[k],d[k+1],d[k+2]].map(v=>v.toString(16).padStart(2,'0')).join(''));return[...s].sort()};
   window.tumpuk=()=>{const T=[...document.querySelectorAll('#plstat text')].filter(t=>t.textContent.trim()).map(t=>{const r=t.getBoundingClientRect(),h=r.height*.24;return{t:t.textContent,a:r.left,b:r.top+h,c:r.right,d:r.bottom-h}}),o=[];T.forEach((p,i)=>T.slice(i+1).forEach(q=>{if(p.a<q.c-.5&&q.a<p.c-.5&&p.b<q.d-.3&&q.b<p.d-.3)o.push([p.t,q.t])}));return o}},bhs);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(URL_);await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroCNA&&PG.polys.length&&!document.documentElement.classList.contains('booting'),null,{timeout:90000});await p.waitForTimeout(1500);p.qp=await p.evaluate(()=>LAST.mS);
  await p.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click());await p.waitForTimeout(700);await p.evaluate(()=>document.getElementById('cnaget').click());await p.waitForFunction(()=>CNA.st==='siap'||CNA.st==='gagal',null,{timeout:60000});
  await p.evaluate(()=>document.getElementById('cnause').click());await p.waitForFunction(()=>PG.lc&&PG.soil&&CNC,null,{timeout:60000});await p.waitForTimeout(2500);p.a0=await p.evaluate(()=>angka());
  await p.evaluate(()=>{PG.pl.base='polos';document.querySelector('#nv button[data-i="7"]').click()});await p.waitForTimeout(900);await p.evaluate(()=>document.querySelector('[data-pltema="soil"]').click());await p.waitForTimeout(1200);return p};
 const angka=s=>parseFloat(s.replace(/\./g,'').replace(',','.'));

 const utama=(async()=>{const p=await buka(),A=await p.evaluate(async()=>({t:teks(),w:await warna(),k:HidroTemaPeta.kelas('soil'),tp:tumpuk(),polys:PG.polys.filter(q=>q.on!==false).map(q=>q.rings),aS:CNC.aS,A:CNC.tot.area,a:angka()}));
  // acuan: titik contoh di dalam batas DAS dibaca langsung dari ubin
  const n=480,ub={},baca=(x,y)=>{const lo=Math.floor(x),la=Math.floor(y),k=(la<0?'S'+String(-la).padStart(2,'0'):'N'+String(la).padStart(2,'0'))+'E'+lo;ub[k]=ub[k]||zlib.inflateSync(fs.readFileSync(path.join(DIR,'hsg',k+'.bin')));return ub[k][Math.floor((la+1-y)*n)*n+Math.floor((x-lo)*n)]};
  const di=(x,y)=>A.polys.some(R=>{let d=false;R.forEach(r=>{for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])d=!d});return d});
  const P=A.polys.flat(2),X=P.map(v=>v[0]),Y=P.map(v=>v[1]),mm=a=>a.reduce((q,v)=>[Math.min(q[0],v),Math.max(q[1],v)],[1e9,-1e9]),[x0,x1]=mm(X),[y0,y1]=mm(Y),N=600,h={};let tot=0;for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=x0+(i+.5)/N*(x1-x0),y=y0+(j+.5)/N*(y1-y0);if(di(x,y)){tot++;const v=baca(x,y);h[v]=(h[v]||0)+1}}
  const ps=(...k)=>k.reduce((s,v)=>s+(h[v]||0),0)/tot*100,i=A.t.indexOf('HSG D'),j=A.t.indexOf('HSG C');
  cek('legenda: hanya HSG D dan HSG C, tanpa baris D/D atau C/D',i>0&&j>i&&!A.t.some(t=>/[A-D]\/D/.test(t))&&A.t.some(t=>t==='2 kelas di dalam DAS'),A.t);
  cek('persen tiap kelompok = titik contoh dari ubin asli (selisih ≤ 0,3)',Math.abs(angka(A.t[i+2])-ps(4,13,14))<=.3&&Math.abs(angka(A.t[j+2])-ps(3))<=.3,[A.t[i+2],A.t[j+2],h]);
  const ct=A.t.find(t=>/dangkal/.test(t))||'';cek('luas bermuka air tanah dangkal tertulis dan sesuai ubin asli',/^termasuk [\d,]+ km² bermuka air tanah dangkal$/.test(ct)&&Math.abs(angka(ct.split(' ')[1])/A.A*100-ps(13,14))<=.3,[ct,ps(13,14)]);
  cek('jumlah luas kelompok = jumlah luas kelas asli; kelas asli tetap empat',Math.abs(A.k.reduce((s,q)=>s+q.a,0)-A.aS.reduce((s,q)=>s+q.a,0))<1e-9&&A.aS.filter(q=>q.a>0).length===4,[A.k,A.aS]);
  cek('peta hanya dua warna, sama dengan legenda',A.w.length===2&&A.w.join()===A.k.map(q=>q.c).sort().join(),[A.w,A.k]);cek('teks tidak bertumpuk',!A.tp.length,A.tp);
  cek('CN, luas kelas, dan debit tetap; data contoh awal T2 518,9 m³/s',A.a===p.a0&&Math.abs(p.qp-518.9)<.05&&Math.abs(JSON.parse(A.a)[2]-80.18)<.01,[A.a,p.a0,p.qp]);
  const B=await p.evaluate(async()=>{const o={};for(const v of ['P','L']){PG.pl.ori=v;pgRender();await jeda(700);o[v]=tumpuk()}
   PG.pl.tema='hujan';PG.hide.soil=false;pgRender();await jeda(700);o.biasa=teks().filter(t=>/^HSG/.test(t));PG.pl.tema='soil';const nm=cnClasses('soil').find(c=>/D\/D/.test(c));
   PG.soil.map[nm]='C';CNC=null;CNVR++;pgRender();await jeda(700);o.ubah=HidroTemaPeta.kelas('soil').map(q=>[q.n,q.a,q.dk]);PG.soil.map[nm]=null;CNC=null;CNVR++;pgRender();await jeda(700);o.kosong=HidroTemaPeta.kelas('soil').map(q=>q.n);
   const F=(k,x)=>({a:{kelas:k},r:[[[x,-3.8],[x+.1,-3.8],[x+.1,-3.3],[x,-3.3],[x,-3.8]]],bb:[x,-3.8,x+.1,-3.3]});PG.soil={file:'t.shp',lyrs:[{name:'t',fields:['kelas'],feats:['Acrisols','Cambisols','Gleysols'].map((k,i)=>F(k,126.6+i*.1)),crs:'geografis'}],li:0,map:{Acrisols:'D',Cambisols:'D',Gleysols:'D'},field:'kelas',note:''};CNC=null;CNVR++;pgRender();await jeda(700);o.ung=HidroTemaPeta.kelas('soil').map(q=>[q.n,q.c,q.dk]);return o});
  cek('lembar tegak dan mendatar tidak bertumpuk',!B.P.length&&!B.L.length,[B.P,B.L]);cek('tema lain dengan lapisan tanah menyala: legenda juga digabung',B.biasa.join()==='HSG D,HSG C',B.biasa);
  const u=Object.fromEntries(B.ubah.map(q=>[q[0],q]));cek('padanan D/D diganti ke C: luasnya pindah ke HSG C',B.ubah.length===2&&Math.abs(u['HSG C'][1]-59.14)<.1&&Math.abs(u['HSG C'][2]-57.63)<.1,B.ubah);
  cek('padanan belum dipilih: D/D tetap tampil dengan namanya sendiri',B.kosong.some(n=>/D\/D/.test(n)),B.kosong);
  cek('data tanah unggahan: tiap jenis tanah tetap berwarna dan bernama sendiri',B.ung.length===3&&new Set(B.ung.map(q=>q[1])).size===3&&B.ung.every(q=>/ \(D\)$/.test(q[0])&&!q[2]),B.ung);await p.context().close()})();
 const bahasa=['en','zh','ja'].map(async b=>{const p=await buka(b),s=await p.evaluate(()=>({t:teks(),tp:tumpuk()}));const ct=s.t.find(t=>/shallow water table|地下水位/.test(t));cek(b.toUpperCase()+': keterangan diterjemahkan dan tidak bertumpuk',ct&&!s.t.some(t=>/dangkal|termasuk/.test(t))&&!s.tp.length,[ct,s.tp]);await p.context().close()});
 const layar=(async()=>{const p=await buka('id',true),s=await p.evaluate(async()=>{const o=[];for(const t of ['cerah','gelap']){HidroTema.set(t);await jeda(500);o.push([document.documentElement.scrollWidth,teks().includes('HSG D')])}HidroTema.set('cerah');return o});cek('HP 360 px, tema cerah dan gelap: tidak melebar, legenda tampil',s.every(q=>q[0]<=360&&q[1]),s);
  await p.waitForTimeout(500);await p.locator('#plbox').screenshot({path:path.join(process.env.UJI_TMP||'/tmp','peta_tanah_hp.png')});await p.context().close()})();
 await Promise.all([utama,layar,...bahasa].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
