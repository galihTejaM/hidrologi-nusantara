// Ekspor Excel berumus cocok dengan aplikasi: berkas diekspor lewat tombol yang sama dengan pengguna (HidroExcel.ekspor), semua rumus
// dihitung ulang oleh LibreOffice, lalu lembar Ringkasan (Excel, aplikasi, selisih) diperiksa dan sel galat dicari. Tiga pilihan metode.
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync,spawnSync}=require('child_process');
const {chromium,pencatat,buka,isi,tab}=require('./bantu'),{cek,info,selesai}=pencatat(),ExcelJS=require('../../www/lib/exceljs.min.js');
const VARIAN=[['bawaan',{}],['Log Pearson III, SCS lengkung, Snyder Alexejev dari Ct 1,8, Td 12',{iM:'lp3',iSS:'curv',iSN:'alx',iTd:12,iTpN:'ct',iCt:1.8}],['Gumbel T 100, Bransby-Williams, CN 85',{iM:'gumbel',iT:7,iTc:'bw',iCN:85}]];
const TOL=1e-5,BESAR=1e-3; // relatif; beda di atas BESAR mengubah keputusan (Kritis), di bawahnya hanya pembulatan (Rendah)
(async()=>{if(spawnSync('soffice',['--version']).status!==0){cek('LibreOffice (soffice) terpasang untuk menghitung ulang rumus',false);process.exit(selesai())}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'xl-')),br=await chromium.launch(),{pg,galat}=await buka(br);await tab(pg,4);
 for(const[i,[nm,o]]of VARIAN.entries()){await isi(pg,o);if(i===0)await pg.addScriptTag({url:'js/excel-analisa.js'});
  const b64=await pg.evaluate(async()=>{let b;await HidroExcel.ekspor(async(_,x)=>{b=x});return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})});
  // hasil yang disimpan aplikasi dibuang dulu agar LibreOffice benar-benar menghitung sendiri, lalu dibandingkan sel demi sel
  const f=path.join(dir,`v${i}.xlsx`),asal=new ExcelJS.Workbook(),simpan=[];await asal.xlsx.load(Buffer.from(b64,'base64'));
  asal.eachSheet(w=>w.eachRow(r=>r.eachCell(c=>{if(c.formula){if(!/FORMULATEXT|HYPERLINK/.test(c.formula))simpan.push([w.name,c.address,c.result]);c.value={formula:c.formula}}})));fs.writeFileSync(f,Buffer.from(await asal.xlsx.writeBuffer()));
  execFileSync('soffice',['--headless',`-env:UserInstallation=file://${dir}/profil`,'--calc','--convert-to','xlsx','--outdir',path.join(dir,'hitung'),f],{stdio:'ignore',timeout:180000});
  const wb=new ExcelJS.Workbook();await wb.xlsx.load(fs.readFileSync(path.join(dir,'hitung',`v${i}.xlsx`)));const nilai=c=>{const v=c.value;return v&&typeof v==='object'?(v.error||(v.result&&v.result.error)||v.result):v};
  const beda=[],rusak=[];let n=0,maks=0;wb.getWorksheet('Ringkasan').eachRow(r=>{const e=nilai(r.getCell(2)),a=nilai(r.getCell(3));if(typeof e!=='number'||typeof a!=='number')return;n++;const d=Math.abs(e-a)/Math.max(1e-9,Math.abs(a));maks=Math.max(maks,d);if(d>TOL)beda.push(`${nilai(r.getCell(1))}: Excel ${e}, aplikasi ${a}`)});
  wb.eachSheet(w=>w.eachRow(r=>r.eachCell(c=>{const v=nilai(c);if(typeof v==='string'&&/^(#(REF|N\/A|VALUE|NAME|DIV|NUM|NULL)|Err:)/.test(v))rusak.push(`${w.name}!${c.address} ${v}`)})));
  const lain=[];simpan.forEach(([l,a,x])=>{const c=wb.getWorksheet(l).getCell(a),y=c.formula?c.result:c.value,nl=v=>v instanceof Date?v/864e5+25569:v&&v.error||v,X=nl(x),Y=nl(y);/* sel tanggal dibaca ExcelJS sebagai Date */if(typeof X==='number'&&typeof Y==='number'?Math.abs(X-Y)>1e-9*Math.max(1,Math.abs(Y)):(X||'')!==(Y||''))lain.push(`${l}!${a}: aplikasi ${X}, LibreOffice ${Y}`)});
  cek(`${nm}: ${simpan.length} sel hasil penghitung aplikasi sama dengan LibreOffice`,simpan.length>50000&&!lain.length,[lain.length+' sel beda',...lain],'Tinggi');
  cek(`${nm}: ${n} besaran Ringkasan sama dengan aplikasi (beda maks ${maks.toExponential(1)})`,n>=10&&!beda.length,beda,n>=10&&maks<BESAR?'Rendah':'Kritis');cek(`${nm}: tidak ada sel galat`,!rusak.length,rusak)}
 cek('tidak ada galat halaman',!galat.length,[...new Set(galat)]);await br.close();fs.rmSync(dir,{recursive:true,force:true});process.exit(selesai())})().catch(e=>{console.log('  ✗ '+e.message.slice(0,300));process.exit(1)});
