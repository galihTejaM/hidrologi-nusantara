// Uji lembar Excel skenario hujan 24, 48, dan 72 jam (excel-harian.js): rumus sama dengan aplikasi untuk beberapa pilihan metode, dan benar-benar
// hidup (isian yang sama diubah di Excel dan di aplikasi memberi debit yang sama).
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_excel_harian.js
const {chromium}=require('playwright'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const LEMBAR=['Skenario 24-72 jam','Rincian 24-72 jam','Hujan maks 2 hari','Frekuensi 2 hari','Hujan maks 3 hari','Frekuensi 3 hari','Pe 48 jam','Pe 72 jam','Q 24-72 jam'];
// tiap kelompok berjalan di halaman sendiri agar bisa bersamaan: [nama, isian, [ubahan ARF, SB], banyak angka yang dibandingkan sedikitnya]
const VARIAN=[['Snyder, Log Pearson III, aliran dasar surut',{hssp:'N',iM:'lp3',iQbM:'rec',iQb:20,iQbK:.8,iQbR:.1},{},300],['Nakayasu, SCS Tipe II, kedap air 10%, ARR 2019 dan faktor jam tetap',{hssp:'K',iHy:'scs2',iImp:10},{arf:'arr',f113:true},300],
 ['PMF, ITB, laju resapan 3 mm/jam',{hssp:'I',iT:'pmf',hdfc:3},{},300],['Muskingum-Cunge, SCS',{iT:7},{mc:true},300]];
(async()=>{const br=await chromium.launch();
 const buka=async()=>{const c=await br.newContext({viewport:{width:360,height:780}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.isian=async(o,x={})=>{if(x.arf)ARF.m=x.arf;if(x.f113!=null)ARF.f113=x.f113;if(x.arf||x.f113!=null)arfRe();if(x.mc){SB.m='mc';sdUlang()}for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=String(v);['input','change'].forEach(t=>e.dispatchEvent(new Event(t,{bubbles:true})))}await new Promise(r=>setTimeout(r,1300))}});
  const pg=await c.newPage();pg.err=[];pg.on('pageerror',e=>pg.err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await sleep(1500);return pg};
 const utama=(async()=>{const pg=await buka();
  const a=await pg.evaluate(async lembar=>{await isian({iT:7});const q0=LAST.mS,{wb,uji,D}=await HidroExcel.siapkan(),k=uji.kel.find(x=>x.nama==='Skenario 48 dan 72 jam'),w=wb.getWorksheet('Skenario 24-72 jam'),nD=D.hb.skn.length,z=g=>9+g*(nD+4)+1,j=D.hb.skn.findIndex(s=>s.T===100),j2=D.hb.skn.findIndex(s=>s.T===2),K=(g,i)=>w.getCell('K'+(z(g)+i)).result;
   const o={ada:lembar.filter(n=>!wb.getWorksheet(n)),lolos:uji.lolos,n:k.n,maks:k.maks,nD,q100:[0,1,2].map(g=>K(g,j)),q2:[0,1,2].map(g=>K(g,j2)),graf:wb.grafik.filter(g=>/24-72/.test(g.lembar)).map(g=>[g.alt,g.seri.length]),tetap:0,rumus:0};
   for(const n of lembar)wb.getWorksheet(n).eachRow(r=>r.eachCell(c=>{if(c.formula)o.rumus++}));
   // rumus hidup: laju resapan, HSS, ARF, dan CN diubah di kedua tempat; tahun kejadian di Excel tetap, jadi dibandingkan dengan kejadian yang sama
   w.getCell('B4').value='Snyder';w.getCell('B5').value=2;w.getCell('B6').value=25;wb.getWorksheet('ARF').getCell('B4').value='ARR 2019';wb.getWorksheet('ARF').getCell('B7').value='Ya';await HidroExcelHitung.hitung(wb);await isian({},{arf:'arr',f113:true});
   const A=HidroBerurutan.semuaKala(HidroBerurutan.bahan(LAST,'N',2));o.beda=[];A.forEach((s,i)=>s.r.forEach((x,g)=>{const thn=w.getCell('B'+(z(g)+i)).value,q=g?x.semua.find(u=>u.thn===thn).qp:x.qp;o.beda.push(Math.abs(K(g,i)/q-1))}));o.geser=Math.abs(K(1,j)/o.q100[1]-1);
   const r=wb.getWorksheet('Rincian 24-72 jam'),i25=A.findIndex(s=>s.T===25),s25=A[i25].r[1].semua.find(u=>u.thn===w.getCell('B'+(z(1)+i25)).value);o.rinci=[r.getCell('D21').result,s25.qp];o.q0=q0;return o},LEMBAR);
  cek('sembilan lembar skenario ada; semua angka uji lolos',!a.ada.length&&a.lolos&&a.n>350&&a.maks<1e-6,a);
  cek('T100: 1.567,0 / 1.925,9 / 1.947,6 dan T2: 518,9 / 747,0 / 778,9 m³/s',[1567.031,1925.944,1947.579].every((v,i)=>Math.abs(a.q100[i]-v)<.01)&&[518.937,746.981,778.921].every((v,i)=>Math.abs(a.q2[i]-v)<.01),[a.q100,a.q2]);
  cek(`tiga grafik semua kala ulang (${a.nD} garis) dan grafik rincian; ${a.rumus} rumus`,[24,48,72].every(n=>a.graf.some(g=>g[0]===`Hidrograf hujan ${n} jam, semua kala ulang`&&g[1]===a.nD))&&a.graf.length===14&&a.rumus>30000,a.graf);
  cek('laju resapan, HSS, dan ARF diubah di Excel: debit sama dengan aplikasi',Math.max(...a.beda)<1e-6&&a.geser>.01,[Math.max(...a.beda),a.geser]);
  cek('lembar rincian mengikuti kala ulang yang dipilih di Excel',Math.abs(a.rinci[0]/a.rinci[1]-1)<1e-6,a.rinci);
  const b=await pg.evaluate(async()=>{await isian({},{arf:'none',f113:false});const D=HidroExcel.data();D.harian=null;const wb=HidroExcel.build(ExcelJS,D);return{ada:!!wb.getWorksheet('Skenario 24-72 jam'),q:LAST.mS}});cek('tanpa hujan harian lembar tidak dibuat; debit aplikasi tetap',!b.ada&&b.q===a.q0,b);
  cek('tanpa galat halaman',!pg.err.length,pg.err);await pg.context().close()})();
 const lain=VARIAN.map(async([nm,o,x,min])=>{const pg=await buka();const r=await pg.evaluate(async([o,x])=>{await isian(o,x);const{uji}=await HidroExcel.siapkan(),k=uji.kel.find(x=>x.nama==='Skenario 48 dan 72 jam');return{l:uji.lolos,n:k&&k.n,m:k&&k.maks,b:k&&k.buruk.slice(0,3).map(b=>[b.nama,b.e,b.v]),g:uji.galat.slice(0,3)}},[o,x]);
  cek(`${nm}: lolos, ${r.n} angka, selisih terbesar ${Number(r.m).toExponential(1)}`,r.l&&r.n>=min&&r.m<1e-6&&!pg.err.length,[r,pg.err]);await pg.context().close()});
 // pola PSA 48 dan 72 jam (kartu 5.1): lembar hujan dan konvolusi memuat semua jam; mengganti CN di Excel dan di aplikasi memberi debit yang sama
 const panjang=[['psa48',48],['psa72',72]].map(async([hy,nJ])=>{const pg=await buka();const r=await pg.evaluate(async([hy,nJ])=>{await isian({iHy:hy});const{wb,uji}=await HidroExcel.siapkan(),h=wb.getWorksheet('Hujan jam-jaman'),k=wb.getWorksheet('Konv SCS'),R=x=>wb.getWorksheet('Ringkasan').getCell(x).result,z=16+nJ;
   const o={l:uji.lolos,m:Math.max(...uji.kel.map(x=>x.maks)),g:uji.galat.slice(0,3),jam:[h.getCell('A'+z).value,h.getCell('A'+(z+1)).value],P:h.getCell('H'+z).result/LAST.ord.reduce((a,b)=>a+b,0)-1,i:k.getRow(5).getCell(2+nJ).value,n:LAST.ord.length,beda:[],q0:LAST.lump.mS};
   const[lb,sl]=wb.definedNames.getRanges('CN_II').ranges[0].split('!');wb.getWorksheet(lb.replace(/'/g,'')).getCell(sl.replace(/\$/g,'')).value=85;await HidroExcelHitung.hitung(wb);await isian({iCN:85});o.q1=LAST.lump.mS;o.beda=Math.abs(wb.getWorksheet('Hidrograf').getCell('H6').result/LAST.lump.mS-1);return o},[hy,nJ]);
  cek(`pola ${nJ} jam: lolos uji, ${r.n} jam hujan lengkap di lembar hujan dan konvolusi`,r.l&&r.m<1e-5&&!r.g.length&&r.n===nJ&&r.jam[0]===nJ&&r.jam[1]==null&&Math.abs(r.P)<1e-9&&r.i==='i = '+nJ&&!pg.err.length,[r,pg.err]);
  cek(`pola ${nJ} jam: CN diganti di Excel, debit DAS utuh sama dengan aplikasi (${Number(r.q0).toFixed(1)} menjadi ${Number(r.q1).toFixed(1)} m³/s)`,r.beda<1e-6&&Math.abs(r.q1/r.q0-1)>.01,r);await pg.context().close()});
 await Promise.all([utama,...lain,...panjang].map(p=>p.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
