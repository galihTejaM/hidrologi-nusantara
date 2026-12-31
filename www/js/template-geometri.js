// ===== Template Excel geometri bangunan: unduh, isi, lalu unggah di kartu 1.1 (kartu 8.1) =====
// Berkas dikenali dari penanda di sheet Petunjuk; tiap baris dikenali dari kodenya, bukan dari letak atau tulisannya.
// Isian berkasnya tidak disimpan sebagai berkas pekerjaan (kotak berkas sengaja tanpa id): yang tersimpan hasilnya di kartu 8.1,
// supaya perubahan pengguna sesudah unggah tidak tertimpa saat pekerjaan dibuka lagi.
(function(){'use strict';
if(!window.HidroGeometri||!HidroGeometri.susunan)return;
const HG=HidroGeometri,PENANDA='HN-TEMPLATE GEOMETRI 1',tr=t=>plTr(t),kosong=v=>v===null||v===undefined||/^\s*[-–]?\s*$/.test(String(v));
const PETUNJUK=['Isi kolom Nilai di sheet Geometri. Untuk pilihan, klik selnya lalu pilih dari daftar.',
 'Yang wajib hanya jenis bangunan, elevasi dasar, elevasi puncak, dan tampungan. Isian lain boleh kosong.',
 'Isi sheet Tampungan dengan elevasi (m) dan tampungan (juta m³), dari yang terendah ke yang tertinggi.',
 'Kiri dan kanan menurut arah menghadap hilir. Lintang selatan bertanda minus.',
 'Lereng dan panjang bawah cukup diisi salah satu: panjang bawah = lereng × tinggi.',
 'Angka desimal boleh menggunakan koma atau titik. Jangan mengubah kolom Kode.',
 'Simpan sebagai .xlsx, lalu unggah di tab 1, kartu Impor data, baris Geometri bangunan.'];
const angka=v=>{if(typeof v==='number')return v;const s=String(v).trim().replace(/\s/g,'');return/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)?+s.replace(/\./g,'').replace(',','.'):/^-?\d+([.,]\d+)?$/.test(s)?+s.replace(',','.'):NaN};

function susun(X){const wb=new X.Workbook();wb.creator='Hidrologi Nusantara';
 const kepala=r=>{r.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D4ED8'}};c.alignment={vertical:'middle',wrapText:true}});r.height=24};
 const p=wb.addWorksheet('Petunjuk');p.getColumn(1).width=4;p.getColumn(2).width=95;p.getCell('A1').value='Template geometri bangunan';p.getCell('A1').font={bold:true,size:14};
 PETUNJUK.forEach((t,i)=>{p.getCell(3+i,1).value=i+1;p.getCell(3+i,2).value=t;p.getCell(3+i,2).alignment={wrapText:true,vertical:'top'}});
 const b=4+PETUNJUK.length;p.getCell(b,2).value=PENANDA;p.getCell(b+1,2).value='Baris di atas adalah tanda pengenal template; jangan dihapus.';[b,b+1].forEach(r=>p.getCell(r,2).font={color:{argb:'FF6B7280'},size:9});
 const d=wb.addWorksheet('Geometri',{views:[{state:'frozen',ySplit:1}]}),t=wb.addWorksheet('Tampungan',{views:[{state:'frozen',ySplit:1}]}),q=wb.addWorksheet('Pilihan');
 kepala(d.addRow(['Isian','Nilai','Keterangan','Kode']));[44,34,44,16].forEach((w,i)=>d.getColumn(i+1).width=w);let kol=0;
 HG.susunan().forEach(g=>{const r=d.addRow([g.nama]);r.getCell(1).font={bold:true,color:{argb:'FF1D4ED8'}};
  g.baris.forEach(o=>{const n=o.pilihan?(o.pilihan.find(x=>x[0]===o.nilai)||[])[1]:isFinite(o.nilai)?o.nilai:null,r=d.addRow([o.nama,n??null,o.wajib?'wajib':o.ket||'',o.k]),c=r.getCell(2);
   c.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.wajib?'FFFFF3C4':'FFF1F5FB'}};c.border={bottom:{style:'thin',color:{argb:'FFCBD5E1'}}};c.alignment={horizontal:'left'};r.getCell(3).alignment={wrapText:true};r.getCell(4).font={color:{argb:'FF9CA3AF'},size:9};
   if(o.pilihan){const L=q.getColumn(++kol).letter;q.getCell(1,kol).value=o.nama;o.pilihan.forEach((x,i)=>q.getCell(2+i,kol).value=x[1]);q.getColumn(kol).width=30;
    c.dataValidation={type:'list',allowBlank:true,formulae:[`Pilihan!$${L}$2:$${L}$${1+o.pilihan.length}`],showErrorMessage:true,errorTitle:'Pilihan',error:'Pilih dari daftar.'}}})});
 kepala(q.getRow(1));kepala(t.addRow(['Elevasi (m)','Tampungan (juta m³)']));[18,24].forEach((w,i)=>t.getColumn(i+1).width=w);const K=HG.baca();K.E.forEach((e,i)=>t.addRow([e,K.S[i]]));return wb}
async function buat(){return susun(await HidroExcel.lib()).xlsx.writeBuffer()}

// hasil: {nilai: {kode: teks}, catatan: [...], kurva: teks}; null bila bukan template geometri
function baca(wb){const isi=n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null}),cari=n=>wb.SheetNames.find(x=>x.trim().toLowerCase()===n);
 const pt=cari('petunjuk');if(!pt||!isi(pt).some(r=>r.some(v=>typeof v==='string'&&v.trim()===PENANDA)))return null;const d=cari('geometri');if(!d)throw new Error('Sheet Geometri tidak ditemukan di template.');
 const T=new Map(HG.susunan().flatMap(g=>g.baris.map(b=>[b.k,b]))),nilai={},catatan=[];
 isi(d).forEach(r=>{const o=T.get(String(r[3]??'').trim());if(!o||kosong(r[1]))return;const v=String(r[1]).trim();
  if(o.pilihan){const p=o.pilihan.find(x=>x[1].toLowerCase()===v.toLowerCase()||x[3]&&x[3].toLowerCase()===v.toLowerCase()||x[0]===v);if(p)nilai[o.k]=p[0];else catatan.push([o.nama,v])}
  else{const a=angka(r[1]);if(isFinite(a))nilai[o.k]=String(a);else catatan.push([o.nama,v])}});
 const s=cari('tampungan'),K=[];if(s)isi(s).slice(1).forEach((r,i)=>{if(kosong(r[0])&&kosong(r[1]))return;const e=angka(r[0]),v=angka(r[1]);if(isFinite(e)&&isFinite(v))K.push([e,v]);else catatan.push(['Tampungan','baris '+(i+2)])});
 if(!Object.keys(nilai).length&&!K.length)throw new Error('Template geometri belum berisi data.');return{nilai,catatan,kurva:K.map(x=>x.join('\t')).join('\n')}}

let G={};// keadaan unggah selama halaman terbuka: sibuk, galat, catatan
function status(){if(G.sibuk)return{s:'busy',t:'Membaca berkas…'};if(G.galat)return{s:'bad',t:esc(G.galat)};const r=HG.ringkas();if(!r)return{s:'none',t:'Belum ada'};
 const c=G.catatan&&G.catatan.length?`<br><span>Tidak terbaca:</span> <span class="notr">${G.catatan.slice(0,6).map(x=>esc(tr(x[0])+' = '+x[1])).join('; ')}</span>`:'';return r.berkas?{s:'ok',t:esc(r.berkas)+' · '+`<span>${r.jenis}</span>${c}`}:{s:'ok',t:'Diisi di kartu 8.1'}}
async function unggah(f){if(!f)return;G={sibuk:1};hubRender();try{await HidroXlsx();if(typeof XLSX==='undefined')throw new Error('Pustaka pembaca Excel gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.');
  let wb;try{wb=XLSX.read(await f.arrayBuffer(),{type:'array'})}catch(_){throw new Error('Berkas Excel tidak dapat dibaca.')}const r=baca(wb);if(!r)throw new Error('Ini bukan template geometri. Unduh templatenya terlebih dahulu.');
  if(HG.terisi()&&!await HidroDialog.tanya(tr('Ganti semua isian geometri dengan isi berkas?'),{ok:tr('Ganti')}))G={};else{HG.terapkan(r.nilai,r.kurva,f.name);G={catatan:r.catatan}}}
 catch(e){G={galat:e.message}}hubRender()}
async function unduh(b){b.disabled=true;try{const p=window.HidroProyek&&HidroProyek.current&&HidroProyek.current(),n=String(p&&p.name||'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);await HidroSimpan.save({filename:['template_GEOMETRI',n].filter(Boolean).join('_')+'.xlsx',data:await buat()})}
 catch(e){if(!/cancel/i.test(e.message)&&e.code!=='declined')HidroDialog.kabar(tr('Berkas belum tersimpan. Coba lagi.'))}finally{b.disabled=false}}
HUB.push({k:'gb',t:'Geometri bangunan',n:'opsional, untuk waduk dan 2D',f:'Excel',u:'tab 8, 10',inp:'<input type="file" name="gbberkas" aria-label="Berkas geometri bangunan" accept=".xlsx,.xls">',x:'<button type="button" class="btn sg" name="gbtemplat">Unduh template</button>'});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[name=gbtemplat]');if(b)unduh(b)});
document.addEventListener('change',e=>{if(e.target.name==='gbberkas')unggah(e.target.files[0]);else if(e.target.id==='gbdata')hubRender()});
window.HidroTemplateGeometri={angka,buat,baca,status};hubRender();
})();
