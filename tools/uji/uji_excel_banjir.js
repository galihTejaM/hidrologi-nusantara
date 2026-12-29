// Uji lembar banjir pembanding, waduk, kalibrasi, dan Kode VB di Excel berumus (excel-banjir.js, excel-waduk.js, excel-vb.js).
// Acuan: hitungan aplikasi (sudah diuji terpisah terhadap pustaka) dan hitungan tangan di bawah. Yang dijaga: lembar hanya dibuat bila isiannya ada,
// rumusnya hidup (isian diubah di Excel = isian diubah di aplikasi), dan angka hasil iterasi bertautan ke lembar Kode VB.
const {chromium}=require('playwright'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
const KASUS=()=>{const kv=(k,n)=>{let t='';for(let i=1;i<=n;i++)t+=[i,i<9?(k*(9-Math.abs(i-5)*1.7)).toFixed(1):0,(20+k*180*Math.exp(-(((i-14)/6)**2))).toFixed(1),(124+k*3*(1-Math.exp(-i/15))).toFixed(2)].join('\t')+'\n';return t};
 return{gSF:.6,gSN:.75,gJN:40,gD:1.4,gWF:.9,gRUA:.45,rvtab:'100\t0\n110\t5,2\n120\t18,6\n130\t45\n140\t90',rvc:125,rvb:30,rvcd:2.1,rve0:124,rvqo:2,rvtop:138,rvgz:115,rvgb:2,rvga:2,rvgn:2,sjh:38,sjk:'kecil',sjHw:.8,kv1:kv(1,48),kv2:kv(.7,40)}};
const HANYA_ISIAN=['Gama I','Waduk','Tabel waduk','Telusur waduk','Banjir fraksi PMP','Banjir desain','Kalibrasi','Validasi'],SELALU=['Creager','Green-Ampt','Kehilangan hujan','Pasangan metode','Kode VB'];
(async()=>{const br=await chromium.launch(),err=[],c=await br.newContext({viewport:{width:360,height:780}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await sleep(1500);await pg.addScriptTag({url:'lib/exceljs.min.js'});
 await pg.evaluate(()=>{window.SET=o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);if(!e)throw new Error('tidak ada #'+k);e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}};
  window.BUAT=async()=>{const D=HidroExcel.data(),wb=HidroExcel.build(ExcelJS,D),u=await HidroExcel.ujiExcel(wb);return{wb,u}};
  window.RING=u=>({l:u.lolos,m:u.maks,n:u.n,kel:Object.fromEntries(u.kel.map(k=>[k.nama,k.n])),g:u.galat.slice(0,4),b:u.kel.flatMap(k=>k.buruk).slice(0,5).map(x=>[x.nama,x.e,x.v])});
  window.SEL=(wb,nm)=>{const m=/^'?(.+?)'?!\$?([A-Z]+)\$?(\d+)$/.exec(wb.definedNames.getRanges(nm).ranges[0]);return wb.getWorksheet(m[1]).getCell(m[2]+m[3])}});

 // 1. tanpa isian Gama I, waduk, dan kejadian tercatat
 const A=await pg.evaluate(async()=>{const{wb,u}=await BUAT();return Object.assign(RING(u),{lb:wb.worksheets.map(w=>w.name),qp:LAST.mS})});
 cek(`data contoh: ${A.lb.length} lembar, ${A.n} rumus lolos, selisih terbesar ${A.m.toExponential(1)}; Qp T 2 SCS ${A.qp.toFixed(1)}`,A.l&&A.m<1e-5&&Math.abs(A.qp-518.9)<.05,A);
 cek('lembar yang isiannya belum ada tidak dibuat; lembar pembanding tetap ada',!HANYA_ISIAN.some(x=>A.lb.includes(x))&&SELALU.every(x=>A.lb.includes(x)),A.lb);

 // 2. semua isian lengkap
 const B=await pg.evaluate(async o=>{SET(o);KV.cn=70.25;KV.kt=1.35;kvShow();await new Promise(r=>setTimeout(r,1500));const{wb,u}=await BUAT(),w=wb.getWorksheet('Waduk'),d=wb.getWorksheet('Datum'),isi=new Set();d.eachRow(r=>r.eachCell(c=>{const m=c.formula&&/HYPERLINK\("#'(.+?)'!/.exec(c.formula);if(m)isi.add(m[1])}));
  const vb=[];wb.eachSheet(s=>s.eachRow(r=>r.eachCell(c=>{const m=c.formula&&/^HYPERLINK\("#'Kode VB'!A(\d+)","Data ini/.exec(c.formula);if(m)vb.push([s.name,wb.getWorksheet('Kode VB').getCell('A'+m[1]).value])})));
  window.WB=wb;return Object.assign(RING(u),{lb:wb.worksheets.map(x=>x.name),isi:[...isi],vb,Qb:SEL(wb,'Wd_Qbuka').result,cr:SEL(wb,'Cr_satuan').result,sim:SEL(wb,'Gm_SIM').result,A:SEL(wb,'A_DAS').value,kd:SEL(wb,'Bd_kode').result})},KASUS());
 cek(`isian lengkap: ${B.lb.length} lembar, ${B.n} rumus lolos, selisih terbesar ${B.m.toExponential(1)}`,B.l&&B.m<1e-5,B);
 cek('semua lembar baru ada dan tertaut dari daftar isi Datum',[...HANYA_ISIAN,...SELALU].every(x=>B.lb.includes(x)&&B.isi.includes(x)),[...HANYA_ISIAN,...SELALU].filter(x=>!B.lb.includes(x)||!B.isi.includes(x)));
 cek(`jumlah pembanding tiap kelompok cukup (HSS ${B.kel['HSS pembanding']}, kehilangan ${B.kel['Kehilangan hujan']}, waduk ${B.kel.Waduk}, kalibrasi ${B.kel.Kalibrasi})`,B.kel['HSS pembanding']>=25&&B.kel['Kehilangan hujan']>=40&&B.kel.Waduk>=42&&B.kel.Kalibrasi>=40,B.kel);
 // hitungan tangan: 2·0,6·2·2·√(2·9,81·1) ; 46·0,0283168·a^(0,894·a^−0,048) dengan a = A·0,386102 ; urukan baru 38 m konsekuensi kecil = 0,5 PMF
 const a=B.A*.386102;cek('hitungan tangan: debit pintu waduk, satuan Creager, SIM Gama I, dan banjir desain SNI 3432',Math.abs(B.Qb-4.8*Math.sqrt(19.62))<1e-9&&Math.abs(B.cr/(46*.0283168*Math.pow(a,.894*Math.pow(a,-.048)))-1)<1e-12&&Math.abs(B.sim-.405)<1e-12&&B.kd==='P50',B);
 cek('angka hasil iterasi dan simulasi bertautan ke bagian kode yang tepat',['Frekuensi','HSS','Uji homogenitas','Pasangan metode','Pemeriksaan'].every(x=>B.vb.some(v=>v[0]===x&&v[1])),B.vb);

 // 3. isian yang sama diubah di Excel dan di aplikasi: semua hasil harus sama
 const C=await pg.evaluate(async o=>{const wb=WB,H=wb.uji.daftar,lama=new Map(H.map(u=>[u.kel+u.nama,wb.getWorksheet(u.lembar).getCell(u.sel).result])),K=HidroKehilangan.ST,P=HidroPasangan.ST,TN=HidroKehilangan.TANAH,p=(nm,v)=>{SEL(wb,nm).value=v};
  Object.entries({Gm_JN:55,Gm_WF:.8,Wd_lebar:42,Wd_koef:1.9,Wd_awal:122.5,Wd_pintu_n:3,Wd_mercu:124,Bd_tinggi:55,Bd_Hw:1.2,Phi_mm:7.5,Hor_f0:65,Hor_fc:6,Hor_k:1.3}).forEach(([k,v])=>p(k,v));wb.getWorksheet('Waduk').getCell('F8').value=52;
  const kal=wb.getWorksheet('Kalibrasi');let z=0;kal.eachRow((r,i)=>{if(!z&&r.getCell(1).value==='Jam ke-')z=i+1});kal.getCell('B'+(z+4)).value=21.5;const t=o.kv1.split('\n').map((x,i)=>{const b=x.split('\t');if(i===4)b[1]='21.5';return b.join('\t')}).join('\n');
  SET({gJN:55,gWF:.8,rvb:42,rvcd:1.9,rve0:122.5,rvgn:3,rvc:124,sjh:55,sjHw:1.2,rvtab:o.rvtab.replace('130\t45','130\t52'),kv1:t});KV.cn=70.25;KV.kt=1.35;kvShow();Object.assign(K,{phi:7.5,f0:65,fc:6,k:1.3});
  K.se=.45;K.soil=TN[1][0];P.se=.45;P.auto=false;P.soil=TN[1][0];const tanah=TN[1][1];['GA_tanah','GK_tanah'].forEach(k=>p(k,tanah));['GA_Se','GK_Se'].forEach(k=>p(k,.45));calc();await new Promise(r=>setTimeout(r,1500));
  await HidroExcelHitung.hitung(wb);const{wb:w2,u}=await BUAT(),D2=new Map(w2.uji.daftar.map(x=>[x.kel+x.nama,x.v])),kel={},beda=[];
  H.forEach(x=>{if(!['HSS pembanding','Kehilangan hujan','Waduk','Kalibrasi'].includes(x.kel))return;const k=x.kel+x.nama,e=wb.getWorksheet(x.lembar).getCell(x.sel).result,v=D2.get(k);const g=kel[x.kel]=kel[x.kel]||{n:0,ubah:0};g.n++;if(Math.abs(e-lama.get(k))>1e-6*Math.abs(e))g.ubah++;if(!(Math.abs(e-v)<=1e-6*Math.max(1e-3,Math.abs(v))))beda.push([x.nama,e,v])});
  return Object.assign(RING(u),{ubah:kel,beda:beda.slice(0,10),nb:beda.length,kode:[SEL(wb,'Bd_kode').result,SEL(w2,'Bd_kode').result],qp:LAST.mS})},KASUS());
 cek('17 isian waduk, Gama I, kehilangan hujan, jagaan, dan kejadian diubah: Excel sama dengan aplikasi',C.l&&C.nb===0&&C.kode[0]==='P75'&&C.kode[1]==='P75',C);
 cek('perubahan itu benar-benar mengubah hasil tiap kelompok, dan Qp hasil utama tetap',['HSS pembanding','Kehilangan hujan','Waduk','Kalibrasi'].every(k=>C.ubah[k]&&C.ubah[k].ubah>=10)&&Math.abs(C.qp-518.9)<.05,C.ubah);

 // 4. HSS untuk debit masuk waduk diganti langsung di Excel
 const E=await pg.evaluate(async()=>{const{wb}=await BUAT(),w=wb.getWorksheet('Waduk');SEL(wb,'Wd_HSS').value='Nakayasu';await HidroExcelHitung.hitung(wb);rvSetup();const o=[];w.eachRow(r=>{const T=r.getCell(1).value,q=qAll(LAST).find(x=>x.T===T);if(q&&r.getCell(2).formula&&/Telusur/.test(r.getCell(2).formula)){const s=rvRoute(qbTot(sdBanjir(LAST,q.P,q.T,['K']).qd.K.concat(new Array(48).fill(0)),LAST.QB));o.push([T,r.getCell(3).result,Math.max(...s.O),r.getCell(5).result,Math.max(...s.E)])}});return o});
 cek(`HSS waduk diganti Nakayasu di Excel: debit keluar dan muka air ${E.length} kala ulang sama dengan aplikasi`,E.length===12&&E.every(x=>Math.abs(x[1]/x[2]-1)<1e-6&&Math.abs(x[3]-x[4])<1e-6),E);
 // 5. pintu radial dari kartu 8.1: rumusnya hidup di Excel, juga sesudah bukaan, tinggi engsel, dan jari-jarinya diubah di Excel
 const R=await pg.evaluate(async()=>{gbdata.value=JSON.stringify({jenis:'gaya',pelimpah:'as',pintu:'radial',rumusPintu:'radial',engsel:'118',jariPintu:'4'});gbdata.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,800));const o=[],banding=async(wb,k)=>{await HidroExcelHitung.hitung(wb);wb.getWorksheet('Waduk').eachRow(r=>{const T=r.getCell(1).value,q=qAll(LAST).find(x=>x.T===T);if(q&&r.getCell(2).formula&&/Telusur/.test(r.getCell(2).formula)){const s=rvRoute(qbTot(sdBanjir(LAST,q.P,q.T,[KV.rh]).qd[KV.rh].concat(new Array(48).fill(0)),LAST.QB));o.push([k,T,r.getCell(3).result,Math.max(...s.O),r.getCell(5).result,Math.max(...s.E)])}})};
  const{wb}=await BUAT();rvSetup();const T=RV.gT,qr=SEL(wb,'Wd_Qradial').result;await banding(wb,'awal');SEL(wb,'Wd_engsel').value=4;SEL(wb,'Wd_bukaan_a').value=2.5;SEL(wb,'Wd_jari').value=5.5;rvSetup();RV.gT=4;RV.ga=2.5;RV.gr=5.5;rvGrid();await banding(wb,'ubah');return{T,qr,o}});
 cek(`pintu radial: debit keluar dan muka air ${R.o.length} baris sama antara Excel dan aplikasi, juga sesudah diubah di Excel`,R.T===3&&R.qr>0&&R.o.length===24&&R.o.every(x=>Math.abs(x[2]/x[3]-1)<1e-6&&Math.abs(x[4]-x[5])<1e-6)&&R.o[0][2]!==R.o[12][2],R);
 cek('tidak ada galat halaman',!err.length,err);await br.close();console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.log('  ✗',e.message);process.exit(1)});
