// ===== Grafik asli Excel untuk buku kerja ExcelJS (ExcelJS sendiri tidak bisa membuat grafik) =====
// Semua isi grafik berupa acuan sel: titik data, nama seri (legenda), judul grafik, dan judul sumbu, jadi ikut berubah saat sel diubah.
// Cara kerja: tiap lembar bergrafik diberi satu gambar bantu agar ExcelJS menyiapkan bagian "drawing"; setelah berkas ditulis,
// isi drawing diganti grafik (ECMA-376 bagian 1, DrawingML Chart). Berkas lain di dalam zip disalin apa adanya tanpa dibuka.
(function(root){'use strict';
const TITIK='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const NS='http://schemas.openxmlformats.org/',XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',EMU=9525;
const amp=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const INK='14213D',MUTED='5B6B82',GARIS='E1E8F2',SUMBU='B8C4D6';

// ---------- XML grafik ----------
const isi=c=>`<a:solidFill><a:srgbClr val="${c}"/></a:solidFill>`;
const huruf=(sz,c,b)=>`<a:defRPr sz="${sz}" b="${b?1:0}">${isi(c)}</a:defRPr>`;
// teks sel ikut disimpan sebagai cadangan (strCache) untuk aplikasi yang tidak membaca ulang sel saat berkas dibuka
let BACA=()=>'',ISI=()=>[];
const teksSel=ref=>{const t=BACA(ref);return `<c:strRef><c:f>${amp(ref)}</c:f>${t?`<c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${amp(t)}</c:v></c:pt></c:strCache>`:''}</c:strRef>`};
const judul=(ref,sz,c,b,putar)=>ref?`<c:title><c:tx>${teksSel(ref)}</c:tx><c:overlay val="0"/><c:txPr><a:bodyPr${putar?' rot="-5400000" vert="horz"':''}/><a:p><a:pPr>${huruf(sz,c,b)}</a:pPr><a:endParaRPr lang="id-ID"/></a:p></c:txPr></c:title>`:'';
const teks=(sz,c)=>`<c:txPr><a:bodyPr/><a:p><a:pPr>${huruf(sz,c)}</a:pPr><a:endParaRPr lang="id-ID"/></a:p></c:txPr>`;
const angka=ref=>{const v=ISI(ref);return `<c:numRef><c:f>${amp(ref)}</c:f>${v.some(x=>typeof x==='number')?`<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${v.length}"/>${v.map((x,i)=>typeof x==='number'?`<c:pt idx="${i}"><c:v>${x}</c:v></c:pt>`:'').join('')}</c:numCache>`:''}</c:numRef>`};
function seri(s,i,batang){
 const gaya=batang?`<c:spPr>${isi(s.warna)}</c:spPr><c:invertIfNegative val="0"/>`
  :s.titik?`<c:spPr><a:ln w="19050"><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="${s.besar||7}"/><c:spPr>${isi(s.warna)}<a:ln w="9525">${isi('FFFFFF')}</a:ln></c:spPr></c:marker>`
  :`<c:spPr><a:ln w="${s.tipis?9525:25400}" cap="rnd">${isi(s.warna)}${s.putus?'<a:prstDash val="dash"/>':''}<a:round/></a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker>`;
 return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${teksSel(s.nama)}</c:tx>${gaya}`
  +(batang?`<c:cat>${angka(s.x)}</c:cat><c:val>${angka(s.y)}</c:val>`:`<c:xVal>${angka(s.x)}</c:xVal><c:yVal>${angka(s.y)}</c:yVal><c:smooth val="0"/>`)+'</c:ser>'}
const sumbu=(jenis,id,silang,pos,o)=>`<c:${jenis}><c:axId val="${id}"/><c:scaling>${o.log?'<c:logBase val="10"/>':''}<c:orientation val="minMax"/>${o.max!=null?`<c:max val="${o.max}"/>`:''}${o.min!=null?`<c:min val="${o.min}"/>`:''}</c:scaling><c:delete val="0"/><c:axPos val="${pos}"/>`
 +(o.kisi?`<c:majorGridlines><c:spPr><a:ln w="6350">${isi(GARIS)}</a:ln></c:spPr></c:majorGridlines>`:'')+judul(o.judul,1000,MUTED,false,pos==='l')
 +`<c:numFmt formatCode="${o.nf||'General'}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr><a:ln w="9525">${pos==='l'?'<a:noFill/>':isi(SUMBU)}</a:ln></c:spPr>${teks(900,MUTED)}<c:crossAx val="${silang}"/><c:crosses val="${o.log||o.min!=null||o.silangMin?'min':'autoZero'}"/>`
 +(jenis==='valAx'?`<c:crossBetween val="${o.batang?'between':'midCat'}"/>`:'')+(jenis==='catAx'?'<c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/>'+(o.lewat?`<c:tickLblSkip val="${o.lewat}"/>`:''):'')+`</c:${jenis}>`;
// o: {jenis:'garis'|'batang', judul, sbX, sbY, seri:[{nama,x,y,warna,titik,putus,tipis}], tumpuk (batang bertumpuk), tanpaLegenda, lewat (label sumbu batang tiap n), log, logY, minX, maxX, minY, maxY, nfX, nfY}; semua acuan berbentuk 'Lembar'!$A$1:$A$9
function xmlGrafik(o){const batang=o.jenis==='batang',S=o.seri.map((s,i)=>seri(s,i,batang)).join('');
 const plot=batang?`<c:barChart><c:barDir val="col"/><c:grouping val="${o.tumpuk?'stacked':'clustered'}"/><c:varyColors val="0"/>${S}<c:gapWidth val="60"/><c:overlap val="${o.tumpuk?100:-5}"/><c:axId val="101"/><c:axId val="102"/></c:barChart>`
  :`<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>${S}<c:axId val="101"/><c:axId val="102"/></c:scatterChart>`;
 return XML+`<c:chartSpace xmlns:c="${NS}drawingml/2006/chart" xmlns:a="${NS}drawingml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart>${judul(o.judul,1200,INK,true)}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}`
  +sumbu(batang?'catAx':'valAx',101,102,'b',{judul:o.sbX,log:o.log,min:o.minX,max:o.maxX,nf:o.nfX,lewat:o.lewat,silangMin:o.logY})+sumbu('valAx',102,101,'l',{judul:o.sbY,kisi:true,log:o.logY,min:o.minY,max:o.maxY,nf:o.nfY,batang})
  +`</c:plotArea>${o.seri.length>1&&!o.tanpaLegenda?`<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${teks(1000,INK)}</c:legend>`:''}<c:plotVisOnly val="0"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>${isi('FFFFFF')}<a:ln w="9525">${isi('D3DAE4')}</a:ln></c:spPr></c:chartSpace>`}
const jangkar=(o,i)=>`<xdr:oneCellAnchor><xdr:from><xdr:col>${o.kolom}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${o.baris-1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${o.lebar*EMU}" cy="${o.tinggi*EMU}"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i+2}" name="Grafik ${i+1}" descr="${amp(o.alt||'Grafik')}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${NS}drawingml/2006/chart"><c:chart xmlns:c="${NS}drawingml/2006/chart" r:id="rId${i+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>`;

// ---------- zip: ganti atau tambah berkas tanpa membuka berkas lain ----------
let TB=null;
const crc=u=>{if(!TB){TB=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;TB[n]=c>>>0}}let x=0xFFFFFFFF;for(let i=0;i<u.length;i++)x=TB[(x^u[i])&255]^(x>>>8);return(x^0xFFFFFFFF)>>>0};
// ganti: {nama: teks | null}; null = dibuang
function gantiZip(buf,ganti){const u=new Uint8Array(buf),d=new DataView(u.buffer,u.byteOffset,u.length),enc=new TextEncoder(),dec=new TextDecoder();
 let e=u.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('berkas Excel tidak terbaca');
 const n=d.getUint16(e+10,true),bagian=[],daftar=[];let p=d.getUint32(e+16,true),off=0,jml=0;
 const catat=(kepala,isi,cd)=>{new DataView(cd.buffer).setUint32(42,off,true);bagian.push(kepala,isi);daftar.push(cd);off+=kepala.length+isi.length;jml++};
 for(let i=0;i<n;i++){const pn=d.getUint16(p+28,true),px=d.getUint16(p+30,true),pk=d.getUint16(p+32,true),nm=dec.decode(u.subarray(p+46,p+46+pn)),uk=d.getUint32(p+20,true),lo=d.getUint32(p+42,true);
  if(!(nm in ganti)){// kepala lokal ditulis ulang dari direktori pusat agar ukuran dan CRC pasti terisi
   const cd=u.slice(p,p+46+pn+px+pk),lh=new Uint8Array(30+pn),l=new DataView(lh.buffer),a=lo+30+d.getUint16(lo+26,true)+d.getUint16(lo+28,true),flag=d.getUint16(p+8,true)&~8;
   new DataView(cd.buffer).setUint16(8,flag,true);l.setUint32(0,0x04034b50,true);lh.set(u.subarray(p+6,p+28),4);l.setUint16(6,flag,true);l.setUint16(26,pn,true);lh.set(u.subarray(p+46,p+46+pn),30);catat(lh,u.subarray(a,a+uk),cd)}
  p+=46+pn+px+pk}
 for(const[nm,t]of Object.entries(ganti)){if(t==null)continue;const b=enc.encode(t),N=enc.encode(nm),lh=new Uint8Array(30+N.length),l=new DataView(lh.buffer),cd=new Uint8Array(46+N.length),c=new DataView(cd.buffer),h=crc(b);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,33,true);l.setUint32(14,h,true);l.setUint32(18,b.length,true);l.setUint32(22,b.length,true);l.setUint16(26,N.length,true);lh.set(N,30);
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);cd.set(lh.subarray(4,30),6);c.setUint16(32,0,true);cd.set(N,46);catat(lh,b,cd)}
 const uc=daftar.reduce((a,b)=>a+b.length,0),ak=new Uint8Array(22),k=new DataView(ak.buffer);k.setUint32(0,0x06054b50,true);k.setUint16(8,jml,true);k.setUint16(10,jml,true);k.setUint32(12,uc,true);k.setUint32(16,off,true);
 const hasil=new Uint8Array(off+uc+22);let q=0;for(const b of [...bagian,...daftar,ak]){hasil.set(b,q);q+=b.length}return hasil}

// ---------- tulis buku kerja beserta grafiknya ----------
// grafik: [{lembar, kolom (0 = A), baris, lebar, tinggi (px), ...isi xmlGrafik}]
// ExcelJS menulis semua lembar sekaligus dan membuat layar diam beberapa detik di HP; di sini lembar ditulis satu per satu dengan jeda.
function perLembar(wb,maju){const x=wb.xlsx,asli=x.addWorksheets;x.addWorksheets=async function(zip,model){const L=model.worksheets,B=L.map(w=>w.rows.reduce((a,r)=>a+r.cells.length,1)),tot=B.reduce((a,b)=>a+b,0);let n=0;
  for(const[i,w]of L.entries()){maju('tulis',n/tot);await new Promise(r=>setTimeout(r,20));await asli.call(x,zip,Object.assign({},model,{worksheets:[w]}));n+=B[i]}
  const z=zip.zip,buat=z.generateAsync;maju('padat',0);z.generateAsync=o=>buat.call(z,o,m=>maju('padat',m.percent/100))}}
async function tulis(wb,grafik,maju){if(maju)perLembar(wb,maju);const L=wb.worksheets.filter(w=>grafik.some(g=>g.lembar===w.name));
 if(!L.length)return new Uint8Array(await wb.xlsx.writeBuffer());
 BACA=ref=>{const m=/^'(.+)'!(.+)$/.exec(ref),w=m&&wb.getWorksheet(m[1]),v=w&&w.getCell(m[2].replace(/\$/g,'')).value;return v==null?'':String(v.formula?v.result||'':v)};
 ISI=ref=>{const m=/^'(.+)'!\$?([A-Z]+)\$?(\d+):\$?[A-Z]+\$?(\d+)$/.exec(ref),w=m&&wb.getWorksheet(m[1]),h=[];if(w)for(let r=+m[3];r<=+m[4];r++){const c=w.getCell(m[2]+r);h.push(c.formula?c.result:c.value)}return h};
 const id=wb.addImage({base64:TITIK,extension:'png'});L.forEach(w=>w.addImage(id,{tl:{col:0,row:0},ext:{width:1,height:1}}));
 const buf=await wb.xlsx.writeBuffer(),ganti={};let no=0;const tipe=[];
 L.forEach((w,i)=>{const G=grafik.filter(g=>g.lembar===w.name),rel=[];
  G.forEach((g,j)=>{no++;ganti[`xl/charts/chart${no}.xml`]=xmlGrafik(g);rel.push(`<Relationship Id="rId${j+1}" Type="${NS}officeDocument/2006/relationships/chart" Target="../charts/chart${no}.xml"/>`);tipe.push(`<Override PartName="/xl/charts/chart${no}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`)});
  ganti[`xl/drawings/drawing${i+1}.xml`]=XML+`<xdr:wsDr xmlns:xdr="${NS}drawingml/2006/spreadsheetDrawing" xmlns:a="${NS}drawingml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships">${G.map(jangkar).join('')}</xdr:wsDr>`;
  ganti[`xl/drawings/_rels/drawing${i+1}.xml.rels`]=XML+`<Relationships xmlns="${NS}package/2006/relationships">${rel.join('')}</Relationships>`});
 // daftar jenis berkas disusun ulang dari isi buku kerja (pola tetap ExcelJS 4.4.0)
 const O=(p,t)=>`<Override PartName="/${p}" ContentType="application/vnd.openxmlformats-${t}+xml"/>`,SM='officedocument.spreadsheetml.';
 ganti['[Content_Types].xml']=XML+`<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
  +O('xl/workbook.xml',SM+'sheet.main')+wb.worksheets.map(w=>O(`xl/worksheets/sheet${w.id}.xml`,SM+'worksheet')).join('')+O('xl/theme/theme1.xml','officedocument.theme')+O('xl/styles.xml',SM+'styles')+O('xl/sharedStrings.xml',SM+'sharedStrings')
  +L.map((w,i)=>O(`xl/drawings/drawing${i+1}.xml`,'officedocument.drawing')).join('')+tipe.join('')+O('docProps/core.xml','package.core-properties')+O('docProps/app.xml','officedocument.extended-properties')+'</Types>';
 ganti['xl/media/image1.png']=null;return gantiZip(buf,ganti)}
const api={tulis,xmlGrafik,gantiZip};root.HidroGrafikExcel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
