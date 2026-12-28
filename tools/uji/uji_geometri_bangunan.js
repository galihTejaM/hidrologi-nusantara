// Uji kartu 8.1 Geometri bangunan: rumus lengkung as, ukuran tubuh, dan keadaan saat runtuh vs hitungan tangan dan penjumlahan titik;
// daftar kelengkapan; DXF; isian ikut kartu lain; pekerjaan lama dan kosong; simpan-pulihkan; geser titik; laporan; HP, laptop, kontras, 4 bahasa.
// Jalankan: node tools/uji/jalankan_uji.js uji_geometri_bangunan
const path=require('path'),{chromium}=require('playwright'),JS=path.join(__dirname,'..','..','www','js'),HG=require(path.join(JS,'geometri-bangunan.js')),GB=require(path.join(JS,'geometri-gambar.js'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const dekat=(a,b,t=1e-6)=>Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),F=(v,d)=>v.toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
const contoh=(k,o)=>{const g=Object.assign({arah:'sungai',cembung:'hulu',as:'lurus',E:[],S:[]},HG.CONTOH[k],o);g.kurva.split('\n').forEach(l=>{const[e,s]=l.split('\t').map(Number);g.E.push(e);g.S.push(s)});return g};

function rumus(){
 console.log('1. Rumus');
 // hitungan tangan: L = 300 m, f = 40 m → R = 300²/(8·40) + 40/2 = 281,25 + 20 = 301,25 m
 const B=HG.lengkung(300,'f',40);cek('as melengkung L 300 m, f 40 m: R = 301,25 m',dekat(B.R,301.25),B);
 // Heron memberi sudut keliling; sudut pusat = 4·atan(2f/L), cara lain tanpa arcsin
 cek('sudut pusat = 4·atan(2f/L) = 59,73°',dekat(B.sudut,4*Math.atan(80/300)*180/Math.PI),B);
 cek('isi R atau sudut memberi lengkung yang sama',['R','t'].every(k=>{const b=HG.lengkung(300,k,k==='R'?B.R:B.sudut);return dekat(b.f,40)&&dekat(b.S,B.S)}));
 let s=0,p=null;for(let i=0;i<=20000;i++){const q=HG.titikAs(300,B,'hulu',B.S*i/20000,0);if(p)s+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q}
 cek(`panjang puncak ${B.S.toFixed(3)} m = jumlah 20.000 ruas titik as`,dekat(s,B.S,1e-7),s);
 const t=(a,x)=>HG.titikAs(300,B,a,x,0);cek('kedua ujung as tepat di sandaran; cembung ke hulu dan ke hilir berlawanan',[['hulu',-40],['hilir',40]].every(([a,f])=>dekat(t(a,0)[0],0)&&dekat(t(a,0)[1],0)&&dekat(t(a,B.S)[1],-300)&&dekat(t(a,B.S/2)[0],f)),[t('hulu',0),t('hulu',B.S/2)]);
 cek('ukuran lengkung yang mustahil ditolak',HG.lengkung(300,'R',149)===null&&HG.lengkung(300,'f',151)===null&&HG.lengkung(300,'t',360)===null);
 // 1° bujur di khatulistiwa pada bola R 6.371.008,8 m = 111.195,08 m
 cek('jarak sandaran 1° bujur di khatulistiwa = 111.195 m',dekat(HG.jarak([127,0],[128,0]),111195.08,1e-6),HG.jarak([127,0],[128,0]));
 const G=contoh('urugan'),U=HG.ukuran(G);cek('urugan H 50 m: lebar bawah = 10 + (3 + 2,5)·50 = 285 m',U.H===50&&U.lb===285,U.lb);
 const K=HG.ukuran(contoh('urugan',{bt:NaN}));cek('lebar atas kosong: taksiran 3,6·50^(1/3) − 3 = 10,26 m dan ditandai',dekat(K.bt,3.6*Math.pow(50,1/3)-3)&&K.kira.includes('bt'),K.bt);
 // lengkung tampungan 10/60/140 juta m³ pada 100/110/120 m; puncak 118 m: S = 60 + 80·0,8 = 124; luas = 80/10 = 8 km²
 const W={...G,dasar:100,puncak:118,mercu:112,E:[100,110,120],S:[10,60,140]},r=HG.saatRuntuh({...W,runtuh:'limpas'}),q=HG.saatRuntuh({...W,runtuh:'bawah'});
 cek('limpas: hw 18 m, Vw 124 − 10 = 114 juta m³, 8 km²',r.hw===18&&dekat(r.V,114)&&dekat(r.A,8),r);cek('rembesan: memakai muka air mercu 112 m, hw 12 m, Vw 66 juta m³',q.hw===12&&dekat(q.V,66),q);
 cek('dasar rekahan 110 m: hw 8 m dan volume di atasnya 64 juta m³',(x=>x.hw===8&&dekat(x.V,64))(HG.saatRuntuh({...W,runtuh:'limpas',dasarRekahan:110})));

 console.log('2. Kelengkapan dan gambar');
 const id=(g,k)=>HG.periksa(g).filter(x=>x.k===k).map(x=>x.id).join();
 cek('contoh setiap kelompok lengkap dan wajar',Object.keys(HG.CONTOH).every(k=>!id(contoh(k),'wajib')&&!id(contoh(k),'salah')),Object.keys(HG.CONTOH).map(k=>id(contoh(k),'wajib')+'|'+id(contoh(k),'salah')));
 const kos={jenis:'zonal',E:[],S:[],pelimpah:'tidak',pintu:'tidak',runtuh:'tidak'};cek('yang wajib hanya elevasi dasar, puncak, dan tampungan',id(kos,'wajib')==='dasar,puncak,kurva',id(kos,'wajib'));
 for(const[nm,o,ha]of[['puncak di bawah dasar',{puncak:40},'puncak'],['mercu di atas puncak',{mercu:101},'mercu'],['pintu melewati puncak',{ambang:98},'bukaan'],['lereng 0,5',{mh:.5},'mh'],['spillway lebih lebar dari puncak',{pelimpah:'as',lebar:390},'lebar'],['muka air di atas puncak',{air:101},'air'],['lengkung tidak cocok',{as:'lengkung',ukur:'R',nilaiLengkung:100},'nilaiLengkung']])cek(`${nm} ditandai tidak wajar`,id(contoh('urugan',o),'salah').split(',').includes(ha),id(contoh('urugan',o),'salah'));
 cek('beton yang runtuh wajib mengisi lebar rekahan dan waktu',id(contoh('beton',{runtuh:'limpas'}),'wajib')==='lebarRekahan,waktuRekahan');
 let n=0,buruk=[],kelompok={urugan:'urugan',beton:'beton',checkdam:'checkdam',sabo:'sabo'};
 for(const j in HG.JENIS)for(const as of['lurus','lengkung'])for(const pelimpah of['tidak','as','samping'])for(const pintu of['tidak','sorong','radial'])for(const sisi of['kiri','tengah','kanan'])for(const runtuh of['tidak','limpas','atas','tengah','bawah']){
  const g=contoh(kelompok[HG.kel(j)],{jenis:j,as,ukur:j==='busur'?'t':'f',nilaiLengkung:j==='busur'?90:8,pelimpah,pintu,sisiPelimpah:sisi,sisiPintu:sisi,runtuh,lebarRekahan:20,waktuRekahan:1});if(pintu!=='tidak'&&!g.ambang)Object.assign(g,{jumlahPintu:1,lebarPintu:2,bukaan:1.5,ambang:g.dasar+2});
  const V=GB.buat(g,HG.ukuran(g),F,x=>x),d=GB.dxf(V),sv=V.map(v=>GB.svg(v,{W:320,tema:'gelap',awal:'u',judul:v.judul}).s).join('');n++;if(/NaN|undefined|Infinity/.test(d+sv)||V.length<3)buruk.push([j,as,pelimpah,pintu,sisi,runtuh])}
 cek(`${n} susunan bangunan tergambar tanpa angka rusak`,!buruk.length,buruk.slice(0,4));
 const V=GB.buat(G,U,F,x=>x),L=GB.dxf(V).split(/\r?\n/),P=[];for(let i=0;i+1<L.length;i+=2)P.push([+L[i],L[i+1]]);const tabel=new Set(),pakai=new Set();let mode='';P.forEach(([k,v])=>{if(k===0)mode=v;if(k===2&&mode==='LAYER')tabel.add(v);if(k===8)pakai.add(v)});
 cek('DXF: pasangan kode sah, seksi tertutup, semua lapisan terdaftar',P.every(([k,v])=>Number.isInteger(k)&&(k>=39||k<10||isFinite(+v)))&&P.filter(x=>x[0]===0&&x[1]==='SECTION').length===P.filter(x=>x[0]===0&&x[1]==='ENDSEC').length&&P[P.length-1][1]==='EOF'&&[...pakai].every(x=>tabel.has(x)||x==='0'),[...pakai].filter(x=>!tabel.has(x)));
 const X=[];let lap='';P.forEach(([k,v])=>{if(k===0)lap='';if(k===8)lap=v;if((k===10||k===11)&&lap)X.push(+v)});cek('DXF memakai satuan meter: lebar gambar melebihi lebar bawah 285 m',Math.max(...X)-Math.min(...X)>285)}

(async()=>{rumus();const br=await chromium.launch();
 const buat=async(bhs='id',w=360,tema='light')=>{const c=await br.newContext(Object.assign({viewport:{width:w,height:w<500?780:900}},w<500?{isMobile:true,hasTouch:true}:{}));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(([b,t])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-tema',t);sessionStorage.setItem('hidro-contoh','1')},[bhs,tema]);
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await siap(pg);return pg};
 const siap=async(pg,kosong)=>{await pg.waitForFunction(k=>{const c=document.documentElement.classList,s=!window.HidroProyek||!window.gbbox||typeof LAST==='undefined'||(!k&&!LAST)||c.contains('booting')||c.contains('restoring')||document.getElementById('skel');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>1500},!!kosong,{timeout:90000})};
 const ke8=async pg=>{await pg.evaluate(()=>{document.querySelector('#nv button[data-i="9"]').click()});await sleep(700);await pg.evaluate(()=>{for(const b of['krbox','sjbox','rvbox','gbbox']){const h=document.querySelector(`#${b}.min>h2`);if(h)h.click()}});await sleep(300)};
 const tulis=(pg,o)=>pg.evaluate(async o=>{for(const k in o){const e=document.getElementById(k)||document.querySelector(`[name="gb_${k}"]`);e.value=o[k];for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}await new Promise(r=>setTimeout(r,700))},o);
 const tekan=(pg,s)=>pg.evaluate(async s=>{document.querySelector(s).click();await new Promise(r=>setTimeout(r,700))},s);
 const IK=pg=>pg.evaluate(()=>['sjh','krbhw','krbv','krbas'].map(i=>document.getElementById(i).value).join());
 const baru=async(pg,data)=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(d=>{HidroProyek.create({name:'Uji geometri',meta:d?{data:d}:{}})},data)]);await sleep(1200);await siap(pg,!data)};

 const utama=(async()=>{const pg=await buat();await baru(pg,'contoh');await ke8(pg);const kunci=()=>pg.evaluate(()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump.mS])),K0=await kunci();
  const a=await pg.evaluate(()=>({h:[...document.querySelectorAll('#p9 .cd>h2,#p9 h2')].map(x=>x.textContent.trim()).filter(x=>/^8\.\d/.test(x)),svg:!!document.querySelector('#gbkv svg'),t:gbbox.textContent,g:gbdata.value}));
  cek('kartu 8.1 sampai 8.4; tanpa isian tidak ada gambar karangan',/^8\.1.*Geometri bangunan/.test(a.h[0])&&a.h.length===4&&!a.svg&&/data perlu dilengkapi/.test(a.t)&&a.g==='',a.h);
  await tulis(pg,{gndas:'100',rvtop:'118',rvtab:'100\t10\n110\t60\n120\t140',rvc:'112',rvb:'40'});cek('jenis belum dipilih: kartu lain tidak diisi otomatis',(await IK(pg))===',,,',await IK(pg));
  await tekan(pg,'[value="kelompok:urugan"]');cek('jenis dipilih: tinggi, hw, Vw, dan luas ikut',(await IK(pg))==='18,18,114,8',await IK(pg));
  await tulis(pg,{rvtop:'116'});cek('puncak diubah: semuanya ikut (h 16 m, 98 juta m³)',(await IK(pg))==='16,16,98,8',await IK(pg));
  cek('gambar jadi: tampak atas, melintang, sepanjang as, spillway',(await pg.evaluate(()=>[!!document.querySelector('#gbkv svg'),...[...document.querySelectorAll('#gbbox [name=gblihat]')].map(b=>b.value)].join()))==='true,atas,melintang,sepanjang,spillway',await pg.evaluate(()=>[...document.querySelectorAll('#gbbox [name=gblihat]')].map(b=>b.value)+gbkv.textContent.slice(0,80)));
  // tinggi 16 m: panjang bawah hulu 48 m → lereng 48/16 = 3; hilir 40 m → 2,5; lebar atas 8 m → lebar bawah 48 + 8 + 40 = 96 m
  await tulis(pg,{bt:'8'});await pg.evaluate(async()=>{for(const[k,v]of[['mh','48'],['ml','40']]){const e=document.querySelector(`[name=gbj_${k}]`);e.value=v;for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}await new Promise(r=>setTimeout(r,500));document.querySelector('#gbbox [name=gblihat][value=melintang]').click()});await sleep(300);
  const pb=await pg.evaluate(()=>({l:['mh','ml'].map(k=>document.querySelector(`[name=gb_${k}]`).value).join(),b:gblb.textContent,g:gbkv.textContent}));cek('panjang bawah hulu 48 m dan hilir 40 m: lereng 3 dan 2,5, lebar bawah 96 m, tampil di gambar',pb.l==='3,2.5'&&/96,00/.test(pb.b)&&/HULU 48,00/.test(pb.g)&&/HILIR 40,00/.test(pb.g)&&/96,00/.test(pb.g),pb);
  await tulis(pg,{panjang:'300'});await tekan(pg,'[value="as:lengkung"]');await tulis(pg,{nilaiLengkung:'40'});cek('as melengkung: panjang puncak 314,03 m tampil',await pg.evaluate(()=>/314,03/.test(gblb.textContent)),await pg.evaluate(()=>gblb.textContent));
  await tekan(pg,'[value="runtuh:tidak"]');cek('tidak runtuh: kartu keruntuhan tidak menghitung',await pg.evaluate(()=>/tidak runtuh/.test(krbres.textContent)));
  await tekan(pg,'[value="runtuh:limpas"]');cek('limpas: debit bobol = Froehlich 0,607·V^0,295·hw^1,24',await pg.evaluate(()=>{const q=.607*Math.pow(98e6,.295)*Math.pow(16,1.24),t=krbres.textContent.replace(/\./g,'');return t.includes(String(Math.round(q)))}));
  await pg.evaluate(()=>HidroProyek.save());const g0=await pg.evaluate(()=>gbdata.value);await pg.reload();await sleep(800);await siap(pg);await ke8(pg);
  cek('simpan-pulihkan: geometri dan isian ikut sama',(await pg.evaluate(()=>gbdata.value))===g0&&(await IK(pg))==='16,16,98,8'&&await pg.evaluate(()=>gblb.textContent.includes('314,03')&&document.querySelector('[name=gb_nilaiLengkung]').value==='40'),await IK(pg));
  await pg.evaluate(()=>document.querySelector('#krbox>h2').click());await tulis(pg,{panjang:'310'});const gt=await pg.evaluate(()=>gbkv.clientWidth);await pg.evaluate(()=>document.querySelector('#gbbox>h2').click());await sleep(500);
  cek('isian berubah saat kartu tertutup: gambar baru saat dibuka lagi',gt===0&&await pg.evaluate(()=>/310,00/.test(gbkv.textContent)),[gt,await pg.evaluate(()=>gbkv.textContent.slice(0,200))]);
  await tulis(pg,{panjang:'300'});await tekan(pg,'#gbbox [name=gblihat][value=melintang]');await tekan(pg,'#gbbox [name=gbaksi][value=geser]');
  const ge=await pg.evaluate(()=>{const e=[...document.querySelectorAll('#gbkv [data-gbp]')];if(!e.length)return null;const l=rvtop.value;e[0].focus();e[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));return[l,rvtop.value]});await sleep(600);cek('titik puncak digeser ke atas: elevasi puncak naik',ge&&+ge[1]>+ge[0],ge);
  const lap=await pg.evaluate(async()=>{const I=await rcIR(),i=I.findIndex(b=>b.t==='h2c'&&/Geometri bangunan/.test(b.x));const o=I.slice(i+1),j=o.findIndex(b=>b.t==='h2c');return i<0?null:{im:o.slice(0,j).filter(b=>b.t==='img').length,sisa:gblap.children.length,x:JSON.stringify(o.slice(0,j).map(b=>b.t))}});cek('laporan 11.2 memuat gambar geometri dan tidak menyisakan gambar di kartu',lap&&lap.im>=4&&!lap.sisa,lap);
  cek('angka banjir rencana tidak berubah',(await kunci())===K0);cek('utama: tanpa galat',!pg.err.length,pg.err);await pg.context().close()})();

 const lama=(async()=>{const pg=await buat();await baru(pg,'contoh');await pg.evaluate(async()=>{await HidroProyek.save();const p=await HidroProyek.get(HidroProyek.current().id);Object.assign(p.fields,{'#krbhw':'20','#krbv':'5','#sjh':'25','#rvtop':'118','#gndas':'','#gnatas':'','#gnvol':''});delete p.fields['#gbdata'];HidroProyek.current().fields=p.fields;await HidroProyek.put(p)});await pg.reload();await sleep(800);await siap(pg);await ke8(pg);
  cek('pekerjaan lama: angka keruntuhan dan tinggi tetap',(await IK(pg))==='25,20,5,',await IK(pg));await tekan(pg,'[value="kelompok:urugan"]');await tulis(pg,{gndas:'100'});
  const b=await pg.evaluate(()=>({t:gbbox.textContent,b:[...document.querySelectorAll('#gbbox button')].filter(x=>/Samakan/.test(x.textContent)).length}));cek('nilai lama yang berbeda tetap dipakai dan ditawarkan Samakan',(await IK(pg))==='25,20,5,'&&b.b===1&&/masih dipakai/.test(b.t),[await IK(pg),b.b]);
  await pg.evaluate(async()=>{[...document.querySelectorAll('#gbbox button')].find(x=>/Samakan/.test(x.textContent)).click();await new Promise(r=>setTimeout(r,800))});cek('Samakan: memakai geometri (h 18 m, hw 18 m, 5 juta m³)',(await IK(pg))==='18,18,5,',await IK(pg));cek('lama: tanpa galat',!pg.err.length,pg.err);await pg.context().close()})();

 const kosong=(async()=>{const pg=await buat();await baru(pg,'');const k=await pg.evaluate(()=>({g:gbdata.value,v:[...document.querySelectorAll('#gbbox input:not([type=hidden]):not([type=radio]),#gbbox textarea')].filter(e=>e.value).map(e=>[e.id||e.name,e.value]),b:[...document.querySelectorAll('#gbbox input,#gbbox textarea')].filter(e=>e.defaultValue).map(e=>[e.id,e.defaultValue])}));
  cek('pekerjaan kosong: geometri kosong (hanya koefisien bawaan)',k.g===''&&k.v.every(([i])=>['rvcd','rvgc','rvgn'].includes(i)),k);cek('kosong: tanpa galat',!pg.err.length,pg.err);await pg.context().close()})();

 const SISA=/(^|[^\p{L}])(yang|dan|dengan|untuk|dari|tidak|belum|atau|lebar|tinggi|elevasi|isi|pilih|puncak|dasar|sandaran|rekahan|rembesan|taksiran|bangunan|bendungan|panjang|kiri|kanan|sungai|waduk|lereng)(?!\p{L})/iu;
 const layar=async(bhs,w,tema)=>{const pg=await buat(bhs,w,tema);await ke8(pg);await tekan(pg,'#gbbox [value=contoh]');await pg.evaluate(()=>document.querySelectorAll('#gbbox details').forEach(d=>d.open=true));await sleep(500);
  const r=await pg.evaluate(async()=>{const jeda=ms=>new Promise(r=>setTimeout(r,ms)),teks=()=>{const w=document.createTreeWalker(gbbox,NodeFilter.SHOW_TEXT),o=[];let n;while(n=w.nextNode()){const p=n.parentElement;if(p.closest('script,style,[hidden]')||!n.textContent.trim())continue;if(!p.closest('option')&&!p.getClientRects().length)continue;o.push(n.textContent.trim())}return o};const T=new Set(teks());
   const e=document.querySelector('#gbkv svg'),skala=e.getScreenCTM().a,huruf=Math.min(...[...e.querySelectorAll('text')].map(t=>+t.getAttribute('font-size')*skala));
   for(const v of[...document.querySelectorAll('#gbbox [name=gblihat]')].map(b=>b.value)){document.querySelector(`#gbbox [name=gblihat][value=${v}]`).click();await jeda(250);teks().forEach(t=>T.add(t))}
   const L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
   const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),warna=s=>{cv.clearRect(0,0,1,1);cv.fillStyle=s;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};let min=99,di='';
   gbbox.querySelectorAll('button,label,span,small,summary,b,p,input,select').forEach(e=>{if(!e.getClientRects().length||e.closest('svg')||(!['INPUT','SELECT'].includes(e.tagName)&&![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())))return;let b=[255,255,255],q=e,lapis=[];while(q){const c=warna(getComputedStyle(q).backgroundColor);if(c[3]>0)lapis.unshift(c);q=q.parentElement}lapis.forEach(c=>b=b.map((v,i)=>v*(1-c[3])+c[i]*c[3]));const c=warna(getComputedStyle(e).color),t=b.map((v,i)=>v*(1-c[3])+c[i]*c[3]),x=L(t),y=L(b),k=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(k<min){min=k;di=e.textContent.trim().slice(0,30)||e.name}});
   return{T:[...T],min,di,huruf,g:document.documentElement.scrollWidth-document.documentElement.clientWidth,kecil:[...gbbox.querySelectorAll('button[name^=gb]')].filter(b=>b.getClientRects().length&&b.offsetHeight<40).map(b=>b.textContent.trim())}});
  cek(`${bhs} ${w}px: huruf gambar ${r.huruf.toFixed(1)} px ≥ 10`,r.huruf>=10);
  if(bhs!=='id'){const m=r.T.filter(t=>SISA.test(t));cek(`${bhs}: tidak ada sisa teks Indonesia`,!m.length,m)}
  cek(`${bhs} ${w}px ${tema}: kontras terkecil ${r.min.toFixed(2)} ≥ 4,5; tanpa geser samping; tombol ≥ 40 px`,r.min>=4.5&&r.g<=0&&!r.kecil.length,[r.di,r.g,r.kecil]);cek(`${bhs} ${w}px: tanpa galat`,!pg.err.length,pg.err);await pg.context().close()};
 await Promise.all([utama,lama,kosong]);console.log('3. Bahasa dan layar');await Promise.all([layar('id',360,'light'),layar('en',1366,'dark')]);await Promise.all([layar('zh',360,'dark'),layar('ja',1366,'light')]);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
