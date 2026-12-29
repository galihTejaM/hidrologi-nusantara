// ===== Template Excel data hujan GPM dan stasiun (kartu 1.1, Des 2026) =====
// Jumlah kolom mengikuti DAS: template GPM memuat semua sel IMERG yang menyentuh batas sub-DAS/DAS beserta koordinatnya, template stasiun
// memuat stasiun yang disebut pengguna. Berkas dikenali dari penanda di sheet Petunjuk; hanya berkas bertanda yang dibaca di sini
// (tanggal hh/bb/tttt, desimal koma, pemeriksaan isi). Berkas lain tetap memakai parseTable, sehingga pekerjaan lama tidak berubah.
(function(){'use strict';
const SEL=.1,MAKS={gpm:500,st:200},MIN_HARI=30,TAHUN0=1900;
const JENIS={gpm:{kode:'GPM',sheet:'GPM',awal:'GPM '},st:{kode:'STASIUN',sheet:'Stasiun',awal:'Stasiun '}};
const PENANDA=/^HN-TEMPLATE (GPM|STASIUN) 1$/;

// ---------- sel GPM ----------
// Kisi IMERG 0,1° × 0,1°, tepi sel di kelipatan 0,1° dan pusatnya di x,x5° (Huffman dkk., IMERG V07 Technical Documentation).
// Sel dipakai bila luas irisannya dengan salah satu poligon > 0; urut dari utara ke selatan, barat ke timur.
const tepi=i=>+(i*SEL).toFixed(1);
function sel(P){const M=new Map(),ix=v=>Math.floor(v/SEL+1e-9);
 P.forEach(p=>p.rings.forEach(r=>{const X=r.map(v=>v[0]),Y=r.map(v=>v[1]),mn=a=>a.reduce((s,v)=>Math.min(s,v),Infinity),mx=a=>a.reduce((s,v)=>Math.max(s,v),-Infinity);
  for(let i=ix(mn(X)),i1=ix(mx(X));i<=i1;i++){const lajur=clipHP(clipHP(r,-1,0,-i*SEL),1,0,(i+1)*SEL);if(lajur.length<3)continue;
   for(let j=ix(mn(Y)),j1=ix(mx(Y));j<=j1;j++){const c=clipHP(clipHP(lajur,0,-1,-j*SEL),0,1,(j+1)*SEL);
    const luas=c.length<3?0:parea(c);if(luas<1e-6*SEL*SEL)continue;const k=i+','+j;if(!M.has(k))M.set(k,{i,j,w:tepi(i),s:tepi(j),e:tepi(i+1),n:tepi(j+1),luas:0,sub:[]});const q=M.get(k);q.luas+=luas;if(!q.sub.includes(p.name))q.sub.push(p.name)}}}));
 return[...M.values()].sort(urut).map((c,n)=>({nama:'GPM '+(n+1),...c}))}
const urut=(a,b)=>b.j-a.j||a.i-b.i;
// Sel menurut kepentingannya: sel DAS dari irisan terluas, lalu sel tetangga di luar batas dari yang terdekat ke pusat DAS (bobotnya nol pada metode sel grid)
function peringkat(C,n){const A=C.slice().sort((a,b)=>b.luas-a.luas||urut(a,b));if(n<=A.length||!A.length)return A;
 const L=A.reduce((s,c)=>s+c.luas,0),x=A.reduce((s,c)=>s+c.i*c.luas,0)/L,y=A.reduce((s,c)=>s+c.j*c.luas,0)/L,ada=new Set(A.map(c=>c.i+','+c.j)),I=A.map(c=>c.i),J=A.map(c=>c.j),d=Math.ceil(Math.sqrt(n)),T=[];
 for(let i=Math.min(...I)-d;i<=Math.max(...I)+d;i++)for(let j=Math.min(...J)-d;j<=Math.max(...J)+d;j++)if(!ada.has(i+','+j))T.push({i,j,w:tepi(i),s:tepi(j),e:tepi(i+1),n:tepi(j+1),luas:0,sub:[]});
 return A.concat(T.sort((a,b)=>Math.hypot(a.i-x,a.j-y)-Math.hypot(b.i-x,b.j-y)||urut(a,b)).slice(0,n-A.length))}
const poligon=()=>PG.polys.filter(p=>p.on!==false&&p.rings.length);

// ---------- susun buku kerja ----------
const PETUNJUK={gpm:['Isi sheet GPM: satu kolom untuk tiap titik (sel) GPM, satu baris untuk tiap hari.',
  'Koordinat tiap titik diisi di sheet Koordinat: bujur dan lintang titik pusat sel dalam derajat desimal (lintang selatan bertanda minus).',
  'Satu berkas ini berlaku untuk semua sub-DAS. Aplikasi menghitung sendiri bobot tiap titik untuk setiap sub-DAS.'],
 st:['Isi sheet Stasiun: satu kolom untuk tiap stasiun, satu baris untuk tiap hari. Nama stasiun boleh diganti di baris pertama.',
  'Satu berkas ini berlaku untuk seluruh DAS. Kolom stasiun boleh ditambah atau dihapus.']};
const UMUM=['Satuan: hujan harian dalam mm/hari. Angka desimal boleh menggunakan koma atau titik.','Sel kosong berarti tidak ada data. Angka 0 berarti tidak hujan. Jangan mengisi 0 untuk hari tanpa data.',
 'Kolom Tanggal sudah terisi. Tempel data mulai dari baris dengan tanggal yang sama.','Simpan sebagai .xlsx, lalu impor di tab 1, kartu Impor data.'];
function susun(ExcelJS,jenis,o){const J=JENIS[jenis],wb=new ExcelJS.Workbook();wb.creator='Hidrologi Nusantara';
 const kepala=r=>{r.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D4ED8'}};c.alignment={horizontal:'center',vertical:'middle',wrapText:true}});r.height=30};
 const p=wb.addWorksheet('Petunjuk');p.getColumn(1).width=4;p.getColumn(2).width=95;p.getCell('A1').value=jenis==='gpm'?'Template data hujan GPM':'Template data stasiun hujan';p.getCell('A1').font={bold:true,size:14};
 [...PETUNJUK[jenis],...UMUM].forEach((t,i)=>{p.getCell(3+i,1).value=i+1;const c=p.getCell(3+i,2);c.value=t;c.alignment={wrapText:true,vertical:'top'}});
 const b=4+PETUNJUK[jenis].length+UMUM.length;p.getCell(b,2).value='HN-TEMPLATE '+J.kode+' 1';p.getCell(b+1,2).value='Baris di atas adalah tanda pengenal template; jangan dihapus.';[b,b+1].forEach(r=>p.getCell(r,2).font={color:{argb:'FF6B7280'},size:9});
 const d=wb.addWorksheet(J.sheet,{views:[{state:'frozen',xSplit:1,ySplit:1}]});d.getColumn(1).width=13;d.getColumn(1).numFmt='dd/mm/yyyy';
 kepala(d.addRow(['Tanggal',...o.kolom.map(k=>k.nama)]));o.kolom.forEach((k,i)=>d.getColumn(i+2).width=Math.min(24,Math.max(11,k.nama.length+3)));
 for(let t=Date.UTC(o.y0,0,1),t1=Date.UTC(o.y1,11,31);t<=t1;t+=864e5)d.addRow([new Date(t)]);
 // nama di sheet Koordinat mengikuti judul kolom di sheet GPM lewat rumus, sehingga cukup diganti di satu tempat
 if(jenis==='gpm'){const g=wb.addWorksheet('Koordinat',{views:[{state:'frozen',ySplit:1}]});kepala(g.addRow(['Nama titik','Bujur pusat (°)','Lintang pusat (°)','Sub-DAS']));
  o.kolom.forEach((k,i)=>g.addRow([{formula:`'GPM'!${d.getColumn(i+2).letter}1`,result:k.nama},...(k.w===undefined?[]:[+((k.w+k.e)/2).toFixed(4),+((k.s+k.n)/2).toFixed(4),k.sub.length?k.sub.join(', '):'di luar batas DAS'])]));
  [26,17,17,60].forEach((w,i)=>g.getColumn(i+1).width=w);[2,3].forEach(c=>g.getColumn(c).numFmt='0.00##')}
 return wb}
async function buat(jenis,o){return(await susun(await HidroExcel.lib(),jenis,o).xlsx.writeBuffer())}

// ---------- baca template yang sudah diisi ----------
const kosong=v=>v===null||v===undefined||(typeof v==='string'&&/^\s*[-–]?\s*$/.test(v));
// tanggal: nomor seri Excel, tttt-bb-hh, atau hh/bb/tttt (juga hh-bb-tttt dan hh.bb.tttt)
function tanggal(v){if(typeof v==='string'){const m=v.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?:\s|$)/);if(m){const t=Date.UTC(+m[3],m[2]-1,+m[1]),d=new Date(t);return d.getUTCMonth()===m[2]-1&&d.getUTCDate()===+m[1]?t:null}}return toD(v)}
function angka(v){if(typeof v!=='string')return typeof v==='number'?v:NaN;const s=v.trim();
 if(/^-?\d+,\d+$/.test(s))return+s.replace(',','.');if(/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s))return+s.replace(/\./g,'').replace(',','.');return isFinite(s)&&s!==''?+s:NaN}
// 8888 dan 9999 = kode BMKG untuk tidak terukur dan tidak ada data; angka negatif juga bukan tinggi hujan
const kodeKosong=v=>v===8888||v===9999||v<0;
function baca(wb){const isi=n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null});let kode='';const pt=wb.SheetNames.find(n=>/^petunjuk$/i.test(n.trim()));
 if(pt)isi(pt).forEach(r=>r.forEach(v=>{const m=typeof v==='string'&&v.trim().match(PENANDA);if(m)kode=m[1]}));if(!kode)return null;
 const jenis=kode==='GPM'?'gpm':'st',J=JENIS[jenis],nd=wb.SheetNames.find(n=>n.trim().toLowerCase()===J.sheet.toLowerCase());if(!nd)throw new Error('Sheet '+J.sheet+' tidak ditemukan di template.');
 const R=isi(nd),h=R.slice(0,20).findIndex(r=>/^\s*tanggal\s*$/i.test(String(r[0]===null?'':r[0])));if(h<0)throw new Error('Kolom Tanggal tidak ditemukan di sheet '+J.sheet+'.');
 // nama tanpa kata GPM diberi awalan agar tidak dianggap stasiun hujan
 const namai=v=>{const n=kosong(v)?'':String(v).trim();return n&&jenis==='gpm'&&!/gpm/i.test(n)?'GPM '+n:n};
 const cek=[],lapor=(t,n)=>cek.push({t,n}),W=R.reduce((a,r)=>Math.max(a,r.length),0),B=[],ada=new Set(),salah=[],ganda=[],tg=t=>new Date(t).toISOString().slice(0,10).split('-').reverse().join('/');
 for(let i=h+1;i<R.length;i++){const r=R[i],t=tanggal(r[0]),berisi=r.some((v,c)=>c&&!kosong(v));if(t===null){if(berisi)salah.push('baris '+(i+1));continue}if(ada.has(t)){if(berisi)ganda.push(tg(t));continue}ada.add(t);B.push([t,r])}
 B.sort((a,b)=>a[0]-b[0]);const S=[],nama=new Map(),hampa=[],pendek=[],aneh=[],kodeNol=[],sama=[];
 for(let c=1;c<W;c++){const hd=R[h][c];let nm=namai(hd),n=0,x=0,k=0,contoh='';const pts=B.map(([t,r])=>{const v=r[c];if(kosong(v))return[t,NaN];const a=angka(v);if(isNaN(a)){if(!x++)contoh=tg(t);return[t,NaN]}if(kodeKosong(a)){k++;return[t,NaN]}n++;return[t,a]});
  if(!nm){if(!n&&!x)continue;nm=J.awal+'kolom '+XLSX.utils.encode_col(c)}
  if(nama.has(nm)){nama.set(nm,nama.get(nm)+1);sama.push(nm);nm+=' ('+nama.get(nm)+')'}else nama.set(nm,1);
  if(x)aneh.push(nm+' ('+x+', '+contoh+')');if(k)kodeNol.push(nm+' ('+k+')');if(!n){if(!x&&!k)hampa.push(nm);else pendek.push(nm);continue}if(n<MIN_HARI){pendek.push(nm);continue}
  let a=0,b=pts.length-1;while(isNaN(pts[a][1]))a++;while(isNaN(pts[b][1]))b--;S.push({name:nm,pts:pts.slice(a,b+1)})}
 if(!S.length)throw new Error('Template belum berisi data hujan. Isi sheet '+J.sheet+' minimal '+MIN_HARI+' hari, lalu impor lagi.');
 if(hampa.length)lapor(hampa.length+' kolom kosong tidak dibaca:',hampa);if(pendek.length)lapor(pendek.length+' kolom berisi kurang dari '+MIN_HARI+' hari dan tidak dibaca:',pendek);
 if(aneh.length)lapor('Isi yang bukan angka dianggap tidak ada data (jumlah, tanggal pertama):',aneh);if(kodeNol.length)lapor('Angka negatif, 8888, atau 9999 dianggap tidak ada data (jumlah hari):',kodeNol);
 if(ganda.length)lapor(ganda.length+' tanggal ganda; hanya baris pertama yang digunakan:',ganda);if(salah.length)lapor(salah.length+' baris tanpa tanggal yang benar tidak dibaca:',salah);if(sama.length)lapor('Nama kolom yang sama diberi nomor:',sama);
 if(jenis==='st'){const g=S.filter(s=>/gpm/i.test(s.name)).map(s=>s.name);if(g.length)lapor('Kolom bernama GPM di template stasiun diabaikan:',g)}
 return{jenis,S,koor:jenis==='gpm'?koordinat(wb,isi,namai,S,lapor):{},cek}}
// Sheet Koordinat (titik pusat sel) atau Grid (batas sel, template 0.6.30). Nama dicocokkan persis, tidak ditebak dari nomornya.
function koordinat(wb,isi,namai,S,lapor){const o={},n=wb.SheetNames.find(x=>/^(koordinat|grid)$/i.test(x.trim()));if(!n)return o;
 const R=isi(n),M=new Map(S.map(s=>[nkey(s.name),s.name])),salah=[],kembar=[],K=new Map(),t=v=>+v.toFixed(4),h=SEL/2,batas=/^grid$/i.test(n.trim());
 R.slice(1).forEach(r=>{const nm=M.get(nkey(namai(r[0]))),V=r.slice(1,batas?5:3);if(!nm||V.every(kosong))return;const v=V.map(angka);let c=null;
  if(batas){const[w,b,e,u]=v;if(e>w&&u>b&&Math.abs(w)<=180&&Math.abs(e)<=180&&Math.abs(b)<=90&&Math.abs(u)<=90)c=mkC(w,b,e,u)}
  else if(Math.abs(v[0])<=180&&Math.abs(v[1])<=90)c=mkC(t(v[0]-h),t(v[1]-h),t(v[0]+h),t(v[1]+h));
  if(!c){salah.push(nm);return}const k=c.lon.toFixed(4)+','+c.lat.toFixed(4);if(K.has(k))kembar.push(K.get(k)+' = '+nm);else K.set(k,nm);o[nm]=c});
 if(salah.length)lapor('Koordinat yang belum benar tidak dibaca:',salah);if(kembar.length)lapor('Titik dengan koordinat yang sama:',kembar);return o}

// ---------- hasil pemeriksaan di kartu 1.1 ----------
const CAT={gpm:null,st:null};
const catat=(k,t)=>{CAT[k]=t&&t.cek.length?t.cek:null};
const daftar=a=>`<span class="notr">${a.slice(0,6).map(esc).join(', ')}</span>`+(a.length>6?` <span>dan ${a.length-6} lainnya</span>`:'');
const pesan=()=>['gpm','st'].map(k=>CAT[k]?`<div class="w mt tpcek"><b>${k==='gpm'?'Periksa template GPM':'Periksa template stasiun'}</b>${CAT[k].map(c=>`<div><span>${c.t}</span> ${daftar(c.n)}</div>`).join('')}</div>`:'').join('');
const tombol=k=>`<button type="button" class="btn sg" data-tpl="${k}">Unduh template</button>`;

// ---------- jendela unduh ----------
// D.baris = nama tiap titik GPM atau stasiun; panjangnya mengikuti isian jumlah. Koordinat titik ditulis di sheet Koordinat, bukan di sini
let D=null;const q=s=>D.querySelector(s),JM=()=>{const n=Math.round(+q('#tpn').value);return n>=1&&n<=MAKS[D.jenis]?n:0},TAMPIL={gpm:5,st:4};// baris yang tampil sebelum daftar bergulir
function gambar(){const n=JM(),k=D.jenis,el=q('#tpls'),kt=q('#tpket');el.hidden=!n;if(!n){kt.innerHTML='';return}while(D.baris.length<n)D.baris.push('');
 el.className=k+(n>TAMPIL[k]?' gulir':'');el.innerHTML=D.baris.slice(0,n).map((b,i)=>`<label class="tpbr"><span>${k==='st'?'Stasiun':'GPM'} ${i+1}</span><input data-tpi="${i}" value="${esc(b)}" maxlength="60" placeholder="${k==='st'?'Nama stasiun':'Boleh kosong'}" autocomplete="off" enterkeyhint="next"></label>`).join('');
 const c=D.sel.length;kt.innerHTML=(k==='st'?(n>TAMPIL.st?`<span>Gulir daftar untuk mengisi ${n} nama.</span>`:'<span>Nama boleh dikosongkan.</span>'):!c?'<span>Batas DAS belum diimpor, sehingga koordinat diisi di sheet Koordinat pada Excel.</span>':
  `<span>Batas DAS menyentuh ${c} titik GPM; koordinatnya terisi di sheet Koordinat.</span> `+(n<c?`<span>${c-n} titik dengan luas terkecil tidak ikut.</span>`:n>c?`<span>${n-c} titik tambahan berada di luar batas DAS.</span>`:''))}
function buka(k){if(!D){D=document.createElement('dialog');D.id='tpdlg';document.body.appendChild(D);D.addEventListener('click',e=>{if(e.target===D||e.target.closest('[data-tptutup]'))D.close()});D.addEventListener('submit',e=>{e.preventDefault();unduh()});
  D.addEventListener('input',e=>{const t=e.target;if(t.id==='tpn')gambar();else if(t.dataset.tpi)D.baris[+t.dataset.tpi]=t.value});
  // Enter pindah ke kotak nama berikutnya; daftar ikut bergulir
  D.addEventListener('keydown',e=>{const i=e.target.dataset.tpi;if(e.key!=='Enter'||e.isComposing||!i)return;e.preventDefault();(q(`[data-tpi="${+i+1}"]`)||q('#tpy0')).focus()});
  // daftar nama yang ditempel (satu nama per baris) dibagi ke kotak berikutnya
  D.addEventListener('paste',e=>{const i=+(e.target.dataset.tpi||-1);if(i<0)return;const L=e.clipboardData.getData('text').split(/[\r\n\t]+/).map(s=>s.trim()).filter(Boolean);if(L.length<2)return;e.preventDefault();
   const n=Math.min(MAKS[D.jenis],Math.max(JM(),i+L.length));while(D.baris.length<n)D.baris.push('');L.slice(0,n-i).forEach((v,j)=>D.baris[i+j]=v.slice(0,60));q('#tpn').value=n;gambar()})}
 // batas contoh tidak dipakai: koordinatnya milik DAS Way Apu, bukan DAS pengguna
 const P=k==='gpm'&&PG.polyAsal?poligon():[],C=P.length?sel(P):[],y=new Date().getFullYear()-1,milik=GPMALL.length&&!/\(bawaan\)/.test(SRC),[a,b]=milik?YR:[y-19,y];Object.assign(D,{jenis:k,sel:C,baris:[]});
 const isian=(id,l,v,x)=>`<div class="fld"><label for="${id}">${l}</label><input id="${id}" type="number" inputmode="numeric" value="${v}" ${x} required></div>`;
 D.innerHTML=`<form><h2>${k==='gpm'?'Template data hujan GPM':'Template data stasiun hujan'}</h2>${isian('tpn',k==='gpm'?'Jumlah titik GPM':'Jumlah stasiun',k==='gpm'?Math.min(C.length,MAKS.gpm)||4:3,`min="1" max="${MAKS[k]}"`)}<p id="tpket" class="sm" aria-live="polite"></p><div id="tpls"></div>
 <div class="tp2">${isian('tpy0','Tahun awal',a,`min="${TAHUN0}" max="2100"`)}${isian('tpy1','Tahun akhir',b,`min="${TAHUN0}" max="2100"`)}</div><div class="er" id="tper" role="alert" hidden></div><div class="tpak"><button type="button" class="btn sg" data-tptutup>Tutup</button><button type="submit" class="btn pri" id="tpok">Unduh Excel</button></div></form>`;
 gambar();if(!D.open)D.showModal()}
// Judul kolom GPM = "GPM n" ditambah nama bila diisi; titik diambil dari peringkat() lalu diurutkan utara ke selatan
function kolom(){const k=D.jenis,n=JM(),ada=new Map();if(!n)throw new Error('Jumlah kolom harus antara 1 dan '+MAKS[k]+'.');const C=k==='gpm'?peringkat(D.sel,n).slice(0,n).sort(urut):[];
 return D.baris.slice(0,n).map((b,i)=>{const v=b.trim(),nama=k==='st'?v||'Stasiun '+(i+1):('GPM '+(i+1)+' '+v).trim(),s=nama.toLowerCase();if(ada.has(s))throw new Error(`Nama stasiun ${ada.get(s)+1} dan ${i+1} sama.`);ada.set(s,i);return{...C[i],nama}})}
async function unduh(){const k=D.jenis,er=q('#tper'),ok=q('#tpok');er.hidden=true;
 try{const K=kolom(),y0=Math.round(+q('#tpy0').value),y1=Math.round(+q('#tpy1').value);
  if(!(y0>=TAHUN0&&y1<=2100&&y1>=y0))throw new Error('Tahun akhir harus sama dengan atau sesudah tahun awal.');if(y1-y0>=100)throw new Error('Rentang paling panjang 100 tahun.');
  ok.disabled=true;ok.textContent='Menyusun…';await new Promise(r=>setTimeout(r,30));const buf=await buat(k,{kolom:K,y0,y1}),pr=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();
  const nm=String(pr&&pr.name||'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
  await HidroSimpan.save({filename:['template',JENIS[k].kode,nm,y0+'-'+y1].filter(Boolean).join('_')+'.xlsx',data:buf});D.close()}
 catch(e){if(/cancel/i.test(e.message)){D.close();return}er.textContent=e.message;er.hidden=false}finally{ok.disabled=false;ok.textContent='Unduh Excel'}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tpl]');if(b)buka(b.dataset.tpl)});
window.HidroTemplate={sel,peringkat,buat,baca,catat,pesan,tombol};
})();
