// Uji tata letak dan grafik Excel berumus (excel-analisa.js, excel-grafik.js) dari berkas yang benar-benar diekspor.
// Angka rumus terhadap aplikasi diperiksa terpisah oleh tools/audit/cek_excel.js (LibreOffice).
const {chromium}=require('playwright'),ExcelJS=require('../../www/lib/exceljs.min.js'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,700))}};
const nilai=c=>{const v=c.value;return v&&typeof v==='object'&&'formula'in v?v.result:v};
// berkas baru di dalam zip ditulis tanpa kompresi, jadi XML grafik bisa dibaca langsung
const bagian=(teks,pola)=>[...teks.matchAll(pola)].map(m=>m[0]);
async function periksa(nm,buf,minGrafik){const wb=new ExcelJS.Workbook();await wb.xlsx.load(buf);const t=buf.toString('utf8'),W=wb.worksheets;
 cek(`${nm}: lembar pertama Datum, Ringkasan sesudah semua hitungan`,W[0].name==='Datum'&&W.findIndex(w=>w.name==='Ringkasan')>W.findIndex(w=>w.name==='Hidrograf'),W.map(w=>w.name));
 const G=bagian(t,/<c:chartSpace[\s\S]*?<\/c:chartSpace>/g);cek(`${nm}: ${G.length} grafik asli Excel`,G.length>=minGrafik,G.length);
 cek(`${nm}: judul dan legenda tiap grafik berupa acuan sel berisi teks, tanpa teks mati`,G.every(g=>!/<c:rich>/.test(g)&&/<c:title><c:tx><c:strRef>/.test(g)&&bagian(g,/<c:strRef>[\s\S]*?<\/c:strRef>/g).every(s=>/<c:v>[^<]+<\/c:v>/.test(s))));
 const salah=[];G.forEach(g=>bagian(g,/<c:f>[^<]+<\/c:f>/g).forEach(f=>{const m=/>'(.+)'!\$([A-Z]+)\$(\d+)(?::\$([A-Z]+)\$(\d+))?</.exec(f.replace(/&amp;/g,'&')),w=m&&wb.getWorksheet(m[1]);if(!w)return salah.push(f);
  for(let r=+m[3];r<=+(m[5]||m[3]);r++)if(w.getCell(m[2]+r).value==null){salah.push(f+' baris '+r);break}}));
 cek(`${nm}: semua titik data grafik menunjuk sel yang berisi`,!salah.length,salah.slice(0,4));
 // letak grafik terhadap tabel di lembar yang sama
 const D=bagian(t,/<xdr:wsDr[\s\S]*?<\/xdr:wsDr>/g),L=W.filter(w=>G.some(g=>g.includes(`<c:chart><c:title><c:tx><c:strRef><c:f>'${w.name}'!`)))/* lembar tempat grafik = lembar sel judulnya; datanya boleh dari lembar lain */;cek(`${nm}: tiap lembar bergrafik punya satu gambar kerja`,D.length===L.length,[D.length,L.length]);
 const tutup=[];D.forEach((d,i)=>{const w=L[i],lebar=k=>{const x=w.getColumn(k).width;return x?x*7+5:64},tinggi=r=>(w.getRow(r).height||15)*4/3,kotak=[];
  for(const m of d.matchAll(/<xdr:col>(\d+)<\/xdr:col>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>[\s\S]*?cx="(\d+)" cy="(\d+)"/g)){let[k,r,x,y]=[+m[1]+1,+m[2]+1,m[3]/9525,m[4]/9525],k1=k,r1=r;while(x>0)x-=lebar(k1++);while(y>0)y-=tinggi(r1++);
   for(let a=r;a<r1;a++)for(let b=k;b<k1;b++){const c=w.getRow(a).getCell(b);if(c.border&&c.border.top&&c.value!=null)tutup.push(w.name+'!'+c.address)}
   kotak.forEach(q=>{if(k<q[1]&&q[0]<k1&&r<q[3]&&q[2]<r1)tutup.push(w.name+': grafik bertumpuk')});kotak.push([k,k1,r,r1])}});
 cek(`${nm}: grafik tidak menutupi tabel dan tidak saling menutupi`,!tutup.length,tutup.slice(0,6));
 const putus=[],kembali=[];W.forEach(w=>{let ada=false;w.eachRow((r,n)=>{if(w.name!=='Datum'&&n>3)return;r.eachCell(c=>{const m=c.formula&&/HYPERLINK\("#'([^']+)'!/.exec(c.formula);if(m){if(!wb.getWorksheet(m[1]))putus.push(m[1]);if(m[1]==='Datum')ada=true}})});if(!ada)kembali.push(w.name)});
 cek(`${nm}: semua tautan menuju lembar yang ada, tiap lembar punya tautan ke Datum`,!putus.length&&!kembali.length,[putus,kembali]);
 const isiD=[];W[0].eachRow(r=>{const v=nilai(r.getCell(8));if(r.getCell(8).formula)isiD.push(v)});cek(`${nm}: daftar isi memuat semua lembar`,isiD.length===W.length-1,[isiD.length,W.length]);
 // nama sel yang mirip alamat (Lm1, tau3, R1) ditolak Excel: berkas diminta diperbaiki dan rumusnya membaca sel kosong
 const kol=t=>[...t.toUpperCase()].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0),mirip=wb.definedNames.model.map(d=>d.name).filter(n=>{const m=/^([A-Z]{1,3})(\d+)$/i.exec(n);return m?kol(m[1])<=16384&&+m[2]>0&&+m[2]<=1048576:/^(R\d*)?(C\d*)?$/i.test(n)});
 cek(`${nm}: tidak ada nama sel yang mirip alamat sel`,!mirip.length,mirip);
 cek(`${nm}: tidak ada "PMF tahun"`,!/PMF tahun/.test(JSON.stringify(wb.getWorksheet('Ringkasan').getCell('A2').value)));return wb}
(async()=>{const br=await chromium.launch(),err=[],c=await br.newContext({viewport:{width:360,height:780}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&!document.getElementById('boot'),null,{timeout:90000});await sleep(1500);
 const ekspor=ubah=>pg.evaluate(async u=>{const X=HidroExcel,b64=async b=>{const f=new FileReader();return new Promise(r=>{f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob([b]))})};
  if(!u){let b;await X.ekspor(async(_,x)=>{b=x});return b64(b)}const D=X.data();Object.assign(D,u);const wb=X.build(ExcelJS,D);return b64(await HidroGrafikExcel.tulis(wb,wb.grafik))},ubah||null).then(s=>Buffer.from(s,'base64'));
 const wb=await periksa('Contoh Way Apu',await ekspor(),19);
 const warna=(l,a)=>{const x=wb.getWorksheet(l).getCell(a).fill;return x&&x.fgColor&&x.fgColor.argb};
 cek('debit desain dan debit rumus hijau, angka aplikasi abu-abu, isian DAS kuning',warna('Ringkasan','B5')==='FFE3F3E8'&&warna('Ringkasan','E5')==='FFECEFF3'&&warna('Datum','C13')==='FFFFF6D6'&&warna('Hidrograf','H6')==='FFE3F3E8',[warna('Ringkasan','B5'),warna('Datum','C13'),warna('Hidrograf','H6')]);
 await periksa('Tanpa hujan harian dan debit andalan',await ekspor({harian:null,da:null}),8);
 await pg.evaluate(()=>{const e=document.getElementById('iT');e.value='pmf';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);await periksa('PMF',await ekspor(),12);
 cek('tidak ada galat halaman',!err.length,err);await br.close();console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.log('  ✗',e.message);process.exit(1)});
