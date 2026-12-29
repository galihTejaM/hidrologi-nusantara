// ===== Penjelasan rumus Excel (kartu 11.3) =====
// Pengguna memilih satu sel berumus; aplikasi menampilkan rumus, arti tiap bagian, dan angkanya, lalu AI menjelaskannya dengan kalimat.
// AI tidak membuat atau mengubah rumus. Yang dikirim ke server Asisten AI hanya rumus, label, dan angka sel itu; nama Pekerjaan, DAS,
// sub-DAS, stasiun, dan titik GPM diganti kata umum. Penjelasan yang diterapkan tersimpan di isian tersembunyi #xrdata
// dan ditulis ke lembar "Penjelasan rumus" saat Excel diunduh.
(function(root){'use strict';
const LEMBAR='Penjelasan rumus',LEWATI=['Kode VB',LEMBAR],MAKS=30,PER_LEMBAR=60,JUDUL='FF2F5D9B';

// ---------- membaca rumus (tanpa DOM) ----------
const kolom=t=>{let n=0;for(const c of t)n=n*26+c.charCodeAt(0)-64;return n};
// urutan penting: teks berkutip, acuan sel, fungsi, angka, lalu nama sel
const POTONG=/"(?:[^"]|"")*"|(?:('(?:[^']|'')+'|[A-Za-z_]\w*)!)?(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?(?![\w.(])|(?:_xlfn\.)?[A-Z][A-Z0-9.]*(?=\()|\d+(?:\.\d+)?(?:E[+-]?\d+)?|[A-Za-z_]\w*/g;
const isiSel=c=>{const v=c.formula?c.result:c.value;return v&&typeof v==='object'?(v.error||(v.richText?v.richText.map(t=>t.text).join(''):null)):v};
const teksSel=c=>{const v=isiSel(c);return typeof v==='string'&&v.trim()?v.trim():''};
const kepala=c=>!!(c.fill&&c.fill.fgColor&&c.fill.fgColor.argb===JUDUL);
// rumus yang sama bila disalin ke sel lain: acuan relatif ditulis sebagai jarak, angka sebagai #
function pola(f,r,k){return f.replace(POTONG,(m,l,a)=>{if(m[0]==='"')return m;if(/^\d/.test(m))return'#';if(!a)return m;return m.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)(?!\d)/g,(x,p,q,s,t)=>(p?q:'k'+(kolom(q)-k))+(s?'$'+t:'b'+(t-r)))})}
// label sel: di dalam tabel = judul kolom + isi kolom pertama tabel itu; di daftar isian = teks tepat di kirinya
function label(ws,r,k){const kiri=k>1?ws.getCell(r,k-1):null,tk=kiri&&!kepala(kiri)&&!kiri.formula?teksSel(kiri):'';let y=r-1,sambung=true;
 for(;y>0;y--){const c=ws.getCell(y,k);if(kepala(c)&&teksSel(c))break;const v=isiSel(c);if(v==null||v===''){sambung=false;if(tk)break}}
 if(tk&&!(sambung&&y>0))return{dasar:tk,penuh:tk};
 if(y<1){const t=teksSel(ws.getCell(1,1))||ws.name;return{dasar:t,penuh:t}}
 let judul=teksSel(ws.getCell(y,k)),k0=k;while(k0>1&&kepala(ws.getCell(y,k0-1)))k0--;const v=k0<k?isiSel(ws.getCell(r,k0)):null;if(tk&&/^Nilai$/i.test(judul))return{dasar:tk,penuh:tk};// tabel isian: Nama sel | Keterangan | Nilai
 return{dasar:judul,penuh:v==null||v===''?judul:typeof v==='number'?`${judul} · ${teksSel(ws.getCell(y,k0))} ${angka(v)}`:`${judul} · ${v}`}}
const id=()=>!root.HidroI18n||root.HidroI18n.lang==='id';
function angka(v){if(typeof v!=='number')return v===true?'TRUE':v===false?'FALSE':v==null||v===''?'-':String(v);const a=Math.abs(v),d=a===0||Number.isInteger(v)&&a<1e15?0:a>=1000?1:a>=10?2:a>=.1?3:Math.min(8,2-Math.floor(Math.log10(a)));return new Intl.NumberFormat(id()?'id-ID':'en-US',{maximumFractionDigits:d,useGrouping:a>=1000}).format(v)}
const kutip=l=>/^[A-Za-z_]\w*$/.test(l)?l:`'${l.replace(/'/g,"''")}'`;
function namaSel(wb){if(wb._nama)return wb._nama;const N={};wb.definedNames.model.forEach(d=>{const m=/^(?:'((?:[^']|'')+)'|([^'!]+))!\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(d.ranges[0]||'');if(m)N[d.name.toLowerCase()]=[(m[1]||m[2]).replace(/''/g,"'"),m[3]+m[4],m[5]?m[5]+m[6]:'']});Object.defineProperty(wb,'_nama',{value:N});return N}

// {lembar, sel, nama, rumus, hasil, bagian:[{t,arti,nilai}], nilai:[angka]} atau null bila sel tidak berumus
function uraikan(wb,lembar,sel){const ws=wb.getWorksheet(lembar);if(!ws||!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(sel))return null;const c=ws.getCell(sel);if(!c.formula)return null;
 const N=namaSel(wb),bagian=[],ada=new Set(),nilai=[],catat=v=>{if(typeof v==='number'&&isFinite(v))nilai.push(v)};catat(isiSel(c));
 const tambah=(t,l,a,b)=>{if(ada.has(t))return;ada.add(t);const w=wb.getWorksheet(l);if(!w)return;const x=w.getCell(a);
  if(!b){const v=isiSel(x);catat(v);bagian.push({t,arti:label(w,+x.row,+x.col).penuh,nilai:angka(v)});return}
  const p=w.getCell(b),n=(p.row-x.row+1)*(p.col-x.col+1),V=[];if(n<=6)for(let r=x.row;r<=p.row;r++)for(let k=x.col;k<=p.col;k++){const v=isiSel(w.getCell(+r,+k));catat(v);V.push(angka(v))}
  bagian.push({t,arti:label(w,+x.row,+x.col).dasar,nilai:V.length?V.join('; '):'',n})};
 for(const m of c.formula.matchAll(POTONG)){const t=m[0];if(t[0]==='"')continue;if(m[2])tambah(t,m[1]?m[1].replace(/^'|'$/g,'').replace(/''/g,"'"):lembar,m[2].replace(/\$/g,''),m[3]?m[3].replace(/\$/g,''):'');
  else if(/^\d/.test(t))nilai.push(+t);else{const x=N[t.toLowerCase()];if(x)tambah(t,...x)}}
 return{lembar,sel,nama:label(ws,+c.row,+c.col).penuh,rumus:c.formula,hasil:angka(isiSel(c)),bagian,nilai}}

// daftar sel pilihan: satu wakil untuk tiap rumus yang berbeda, bukan ribuan salinannya
function katalog(wb){const o=[];wb.worksheets.forEach(ws=>{if(LEWATI.includes(ws.name))return;const P=new Set(),J={},L=[];
 ws.eachRow((row,r)=>{if(L.length>=PER_LEMBAR)return;row.eachCell((c,k)=>{const f=c.formula;if(!f||L.length>=PER_LEMBAR||/^HYPERLINK\(|FORMULATEXT\(/.test(f))return;const p=pola(f,r,k);if(P.has(p))return;P.add(p);
  const b=label(ws,r,k);if((J[b.dasar]=(J[b.dasar]||0)+1)>2)return;L.push({sel:c.address,nama:b.penuh})})});if(L.length)o.push({lembar:ws.name,isi:L})});return o}

// angka di tulisan AI yang tidak ada di rumus, label, atau nilai selnya. Pembulatan diterima sebanyak desimal yang ditulis;
// bilangan bulat sampai 12, tahun, dan nomor SNI bukan angka hasil.
function angkaAsing(teks,u){const boleh=[...u.nilai];u.bagian.forEach(b=>{if(b.n)boleh.push(b.n);if(/\d/.test(b.t))(b.t.match(/\d+/g)||[]).forEach(x=>boleh.push(+x))});// banyak sel dan nomor baris acuan
 [u.nama,...u.bagian.map(b=>b.arti+' '+b.nilai)].forEach(t=>(t.match(/\d+(?:[.,]\d+)*/g)||[]).forEach(x=>boleh.push(...tafsir(x).map(y=>y[0]))));
 const s=String(teks).replace(/\b(?:SNI|PSA|FAO)[\s-]*[\d:.\-]+/gi,' '),o=new Set();
 for(const m of s.matchAll(/(?<![\p{L}\d_$.,])\d+(?:[.,]\d+)*(?![\p{L}\d_])/gu)){const x=m[0];if(/^(19|20)\d\d$/.test(x))continue;if(!tafsir(x).some(([v,d])=>Number.isInteger(v)&&v<=12||boleh.some(b=>[Math.abs(b),Math.abs(b)*100].some(z=>Math.abs(z-v)<=.5*10**-d*(1+1e-9)))))o.add(x)}
 return[...o]}
// tulisan "1.031,2" dan "1,031.2" → [nilai, banyak desimal]; yang bisa dibaca dua cara dikembalikan keduanya
function tafsir(x){const o=[];if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(x))o.push([+x.replace(/\./g,'').replace(',','.'),(x.split(',')[1]||'').length]);if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(x))o.push([+x.replace(/,/g,''),(x.split('.')[1]||'').length]);if(/^\d+([.,]\d+)?$/.test(x))o.push([+x.replace(',','.'),(x.split(/[.,]/)[1]||'').length]);return o}

// ---------- lembar "Penjelasan rumus" ----------
const polos=t=>String(t).replace(/^#{1,6}\s*/gm,'').replace(/\*\*|__|`/g,'').replace(/^\s*[-*]\s+/gm,'• ').replace(/\n{3,}/g,'\n\n').trim();
// penjelasan ikut hanya bila rumus yang dijelaskan masih ada: di sel yang sama, atau di satu sel lain pada lembar yang sama
function cari(wb,p){const ws=wb.getWorksheet(p.l);if(!ws)return null;if(ws.getCell(p.s).formula===p.r)return p.s;const L=[];ws.eachRow(row=>row.eachCell(c=>{if(L.length<2&&c.formula===p.r)L.push(c.address)}));return L.length===1?L[0]:null}
function isi({wb,set,head,title,ft},daftar){wb.penjelasanLewat=0;if(!daftar||!daftar.length)return;const A=daftar.map(p=>[p,cari(wb,p)]),L=A.filter(x=>x[1]);wb.penjelasanLewat=A.length-L.length;if(!L.length)return;
 const ws=wb.addWorksheet(LEMBAR,{views:[{state:'frozen',ySplit:5}]});ws.columns=[{width:26},{width:34},{width:50},{width:16},{width:90}];title(ws,'Penjelasan rumus','Kalimat penjelasan ditulis AI dan perlu dibaca ulang. Rumus dan angka tetap hitungan aplikasi.');
 head(ws,5,1,['Lembar dan sel','Yang dihitung','Rumus di sel','Hasil','Penjelasan AI'],22);
 L.forEach(([p,s],i)=>{const r=6+i,a=`${kutip(p.l)}!${s}`,t=polos(p.t);const c=set(ws,'A'+r,`=HYPERLINK("#${a.replace(/"/g,'""')}","${p.l} ${s}")`,{b:1,wrap:1});c.font={name:'Calibri',underline:true,color:{argb:JUDUL}};
  set(ws,'B'+r,p.n.replace(/^=+/,''),{b:1,wrap:1});set(ws,'C'+r,ft(a),{b:1,wrap:1});set(ws,'D'+r,`=IFERROR(${a},"-")`,{b:1,wrap:1,nf:wb.getWorksheet(p.l).getCell(s).numFmt||'General'});set(ws,'E'+r,'',{ap:1,wrap:1}).value=t+(p.m?`\n\nDitulis oleh ${p.m}`:'');
  ws.getRow(r).height=Math.min(400,Math.max(30,15*(2+t.split('\n').reduce((n,x)=>n+Math.max(1,Math.ceil(x.length/95)),0)+(p.m?1:0))))});
 if(wb.penjelasanLewat)set(ws,'A3',`${wb.penjelasanLewat} penjelasan tidak ikut karena rumusnya sudah berubah.`,{mu:1})}

// ---------- kartu ----------
const API={uraikan,katalog,pola,angkaAsing,isi,LEMBAR};if(typeof document==='undefined'){if(typeof module!=='undefined'&&module.exports)module.exports=API;return}
let BUKU=null,KAT=null,U=null,HASIL=null,P=[],sibuk='',galat='',sel='',henti=null; // HASIL = {t,m,asing}; P = penjelasan yang diterapkan
const kotak=()=>document.getElementById('xrbox'),lama=()=>!BUKU||BUKU.L!==LAST;
const sama=(a,u)=>a.l===u.lembar&&a.s===u.sel;
const tombol=(k,t,p,x)=>`<button type="button" class="btn${p?' pri':''}" data-xr="${k}"${x!=null?` data-i="${x}"`:''}${sibuk?' disabled':''}>${t}</button>`;
function lihat(){if(!U)return'';const sudah=P.find(a=>sama(a,U)&&HASIL&&a.t===HASIL.t);
 return `<div class="xrk"><b class="notr">${esc(U.lembar)} ${U.sel}</b><div class="notr">${esc(U.nama)}</div><code class="notr" tabindex="0" aria-label="Rumus">=${esc(U.rumus)}</code><div><span>Hasil:</span> <b class="notr">${esc(U.hasil)}</b></div></div>
 ${U.bagian.length?lip('xrbag','Arti tiap bagian rumus',`<div class="sc"><table><tr><th>Bagian</th><th>Arti</th><th>Nilai</th></tr>${U.bagian.map(b=>`<tr><td class="notr"><code>${esc(b.t)}</code></td><td class="notr">${esc(b.arti)}</td><td>${b.nilai?`<span class="notr">${esc(b.nilai)}</span>`:`${b.n} sel`}</td></tr>`).join('')}</table></div>`,1):''}
 <div class="xrh">${tombol('ai',HASIL?'Tulis ulang dengan AI':'Jelaskan dengan AI',!HASIL)}</div>
 ${HASIL?`<div class="xrt ais-md notr">${root.HidroAsisten.md(HASIL.t)}</div><div class="sm"><span>Ditulis oleh</span> <span class="notr">${esc(HASIL.m)}</span></div>${HASIL.asing.length?`<div class="w mt"><span>Periksa lagi, angka ini tidak ada di rumus atau nilainya:</span> <b class="notr">${HASIL.asing.slice(0,6).map(esc).join('; ')}</b></div>`:''}
 <div class="xrh">${sudah?'<span class="xrok">Sudah diterapkan ke Excel.</span> <span class="sm">Penjelasan akan ada di lembar Penjelasan rumus saat Excel diunduh.</span>':tombol('terap','Terapkan AI ke Excel',1)}</div>`:'<div class="sm">Yang dikirim ke AI hanya rumus dan angkanya, tanpa nama Pekerjaan dan DAS.</div>'}`}
function badan(){const siap=LAST&&KAT&&!lama(),L=siap&&KAT.find(x=>x.lembar===(U?U.lembar:BUKU.lembar))||siap&&KAT[0];
 return `<b class="xrj">Penjelasan rumus</b><div class="sm">Pilih satu sel, baca rumusnya, lalu minta AI menjelaskannya.</div>
 ${siap?`<div class="xrg"><div class="fld"><label>Lembar<select class="xrl notr" aria-label="Lembar">${KAT.map(x=>`<option${x===L?' selected':''}>${esc(x.lembar)}</option>`).join('')}</select></label></div>
  <div class="fld"><label>Sel berumus<select class="xrs notr" aria-label="Sel berumus">${U&&!L.isi.some(x=>x.sel===U.sel)?`<option value="${U.sel}" selected>${U.sel} · ${esc(U.nama)}</option>`:''}${L.isi.map(x=>`<option value="${x.sel}"${U&&U.sel===x.sel?' selected':''}>${x.sel} · ${esc(x.nama)}</option>`).join('')}</select></label></div>
  <div class="fld"><label>Atau ketik alamat sel<input class="xra notr" aria-label="Atau ketik alamat sel" autocapitalize="characters" autocomplete="off" maxlength="10" placeholder="C12" value="${esc(sel)}"></label></div></div>`
 :`<div class="xrh">${tombol('buka','Pilih rumus').replace('>',LAST?'>':' disabled>')}</div>`}
 <div class="xrm"></div>${galat?`<div class="er mt" role="alert">${esc(galat)}</div>`:''}${lihat()}
 ${P.length?lip('xrlist',`Ikut ke Excel: ${P.length} penjelasan`,`<ul class="xrp">${P.map((a,i)=>`<li><span class="notr"><b>${esc(a.l)} ${a.s}</b> ${esc(a.n)}</span>${tombol('hapus','Hapus',0,i)}</li>`).join('')}</ul>`):''}`}
function gambar(){const b=kotak();if(!b)return;const d=b.querySelector('.xri');isiUlang(d,badan())}
function kartu(){if(BUKU&&lama()){lepas()}return `<div id="xrbox"><input type="hidden" id="xrdata" value="${esc(P.length?JSON.stringify(P):'')}"><div class="xri">${badan()}</div></div>`}
function lepas(){BUKU=KAT=null;if(!HASIL)U=null}
function pilih(l,s){const u=uraikan(BUKU.wb,l,s);if(!u)return false;U=u;BUKU.lembar=l;const a=P.find(x=>sama(x,u)&&x.r===u.rumus);HASIL=a?{t:a.t,m:a.m,asing:angkaAsing(a.t,u)}:null;return true}
async function buka(){if(sibuk||!LAST||!root.HidroExcel)return;sibuk='buka';galat='';gambar();const L=LAST;
 try{const maju=xlMaju(kotak().querySelector('.xrm')),h=await HidroExcel.siapkan((t,x)=>maju(t,x/HidroExcel.TAHAP.hitung[1]));if(!h.uji.lolos)throw new Error('Excel tidak lolos uji. Tekan tombol Excel analisis untuk melihat sel yang bermasalah.');
  if(LAST!==L)throw new Error('Hasil analisa berubah saat rumus disiapkan. Coba sekali lagi.');BUKU={wb:h.wb,L};KAT=katalog(h.wb);const w=KAT.find(x=>x.lembar==='Banjir kala ulang')||KAT[0];sel='';pilih(w.lembar,(w.isi.find(x=>/^Qp SCS/.test(x.nama))||w.isi[0]).sel)}
 catch(e){lepas();galat=e.message||String(e)}finally{sibuk='';gambar()}}

// ---------- permintaan ke server Asisten AI ----------
function samar(){const N=new Map(),tambah=(a,k)=>{a=String(a||'').trim();if(a.length>1&&!/^\d{1,3}$/.test(a))N.set(a,k)};
 try{(SB.rows||[]).forEach(r=>tambah(r.nm,'sub-DAS'));GSALL.forEach(s=>tambah(s.name,'stasiun'));GPMALL.forEach(s=>tambah(s.name,'titik GPM'));tambah(PG.pl&&PG.pl.das,'DAS');const c=root.HidroProyek&&HidroProyek.current&&HidroProyek.current();if(c)tambah(c.name,'Pekerjaan')}catch(_){}
 const K=[...N.keys()].sort((a,b)=>b.length-a.length);if(!K.length)return t=>t;const re=new RegExp(`(?<![\\p{L}\\d])(?:${K.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')})(?![\\p{L}\\d])`,'gu');return t=>String(t).replace(re,m=>N.get(m))}
function kiriman(u){const s=samar(),k={lembar:u.lembar,sel:u.sel,yang_dihitung:s(u.nama),rumus:'='+u.rumus.slice(0,900),hasil:s(u.hasil),bagian:[]};let n=0;
 for(const b of u.bagian){const t=`${b.t} = ${s(b.arti)}${b.nilai?', nilai '+s(b.nilai):`, ${b.n} sel`}`.slice(0,160);if((n+=t.length)>1500)break;k.bagian.push(t)}return{rumus_excel:k}}
const TANYA='Jelaskan rumus Excel pada data (rumus_excel) untuk mahasiswa. Tulis tiga bagian, judul tiap bagian diawali ###: kegunaan rumus; arti tiap bagian rumus; cara angka hasilnya diperoleh. Sebut rumus hidrologi atau acuannya bila yakin. Pakai hanya angka yang ada di data, jangan menulis hasil antara, dan jangan mengusulkan rumus lain.';
// persen mengikuti tulisan yang sudah diterima: tiga bagian, tiap bagian kira-kira 450 huruf
const persen=t=>{const b=t.split(/^###/m),n=b.length-1;return n?Math.min(.99,(Math.min(n,3)-1+Math.min(.95,b[n].length/450))/3):Math.min(.3,t.length/1500)};
async function minta(u,saat){const A=root.HidroAsisten,C=root.HidroCloud,w=C&&C.user&&C.user();if(!A||!A.aktif())throw new Error('AI belum tersedia.');if(!w)throw new Error('Masuk ke akun dulu untuk memakai AI.');
 henti=new AbortController();let t=0;const jaga=()=>{clearTimeout(t);t=setTimeout(()=>henti&&henti.abort(),60000)};jaga();
 try{const res=await fetch(A.server()+'/tanya',{method:'POST',signal:henti.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+await w.getIdToken()},body:JSON.stringify({alir:true,bahasa:(root.HidroI18n&&HidroI18n.lang)||'id',konteks:kiriman(u),pesan:[{role:'user',content:TANYA}]})});
  if(res.status===429)throw new Error('Kuota harian Anda sudah habis. Coba lagi besok.');if(res.status===403)throw new Error('Akun Anda diblokir');if(!res.ok||!res.body||!/event-stream/.test(res.headers.get('Content-Type')||''))throw new Error('AI sedang tidak bisa dihubungi. Coba lagi sebentar.');
  const rd=res.body.getReader(),dek=new TextDecoder();let sisa='',teks='';
  for(;;){const{value,done}=await rd.read();jaga();sisa+=done?dek.decode():dek.decode(value,{stream:true});const blok=sisa.split('\n\n');sisa=done?'':blok.pop();
   for(const b of blok){const m=b.match(/^data:\s?(.*)$/m);let d=null;if(m)try{d=JSON.parse(m[1])}catch(_){}if(!d)continue;if(d.t){teks+=d.t;saat(persen(teks))}if(d.galat)throw new Error('AI sedang tidak bisa dihubungi. Coba lagi sebentar.');if(d.selesai){if(!teks.trim())throw new Error('AI berhenti sebelum selesai. Coba lagi.');return{t:teks.trim().slice(0,4000),m:String(d.model||'AI').slice(0,120)}}}
   if(done)throw new Error('AI berhenti sebelum selesai. Coba lagi.')}}
 catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw new Error('AI sedang tidak bisa dihubungi. Coba lagi sebentar.');throw e}
 finally{clearTimeout(t);henti=null}}
async function jelaskan(){if(sibuk||!U)return;sibuk='ai';galat='';const u=U;gambar();const m=xlMaju(kotak().querySelector('.xrm'));m('baca',0);
 try{const h=await minta(u,x=>{if(kotak().querySelector('.xrm .mjbox'))m('jelas',x)});if(U===u)HASIL=Object.assign(h,{asing:angkaAsing(h.t,u)})}catch(e){galat=e.message}finally{sibuk='';gambar();const t=kotak().querySelector('.xrt');if(t&&!galat)t.scrollIntoView({block:'nearest'})}}

// ---------- simpan dan pulihkan ----------
function simpan(){const h=document.getElementById('xrdata');if(h){h.value=P.length?JSON.stringify(P):'';h.dispatchEvent(new Event('input',{bubbles:true}))}}
// simpanan bisa berasal dari pekerjaan bersama: hanya bentuk yang dikenal yang dibaca
function baca(s){try{const o=JSON.parse(s||'[]');return(Array.isArray(o)?o:[]).filter(a=>a&&['l','s','n','r','t'].every(k=>typeof a[k]==='string'&&a[k])&&/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(a.s)&&a.l.length<=31&&!/["[\]*?:/\\]/.test(a.l)).slice(0,MAKS).map(a=>({l:a.l,s:a.s,n:a.n.slice(0,200),r:a.r.slice(0,8000),t:a.t.slice(0,4000),m:String(a.m||'AI').slice(0,120)}))}catch(_){return[]}}
function terapkan(){if(!U||!HASIL)return;const i=P.findIndex(a=>sama(a,U));if(i<0&&P.length>=MAKS){galat=`Paling banyak ${MAKS} penjelasan. Hapus salah satu dulu.`;return gambar()}
 const a={l:U.lembar,s:U.sel,n:U.nama.slice(0,200),r:U.rumus,t:HASIL.t,m:HASIL.m};if(i<0)P.push(a);else P[i]=a;galat='';simpan();gambar()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#xrbox [data-xr]');if(!b||sibuk)return;const k=b.dataset.xr;
 if(k==='buka')buka();else if(k==='ai')jelaskan();else if(k==='terap')terapkan();else if(k==='hapus'){P.splice(+b.dataset.i,1);simpan();gambar()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='xrdata'){P=baca(t.value);gambar();return}if(!t.closest||!t.closest('#xrbox')||sibuk||!BUKU)return;galat='';
 if(t.classList.contains('xrl')){sel='';pilih(t.value,KAT.find(x=>x.lembar===t.value).isi[0].sel)}else if(t.classList.contains('xrs')){sel='';pilih(kotak().querySelector('.xrl').value,t.value)}
 else if(t.classList.contains('xra')){sel=t.value.trim().toUpperCase().replace(/\$/g,'');if(sel&&!pilih(kotak().querySelector('.xrl').value,sel))galat='Sel ini tidak berisi rumus.'}else return;gambar()});
// buku kerja besar: dilepas dari memori saat tab 11 ditutup atau Excel sedang dibuat
(function(){const p=document.getElementById('p3');if(!p)return;new MutationObserver(()=>{if(p.classList.contains('hid')&&BUKU&&!sibuk){lepas();gambar()}}).observe(p,{attributes:true,attributeFilter:['class']});
 const st=document.createElement('style');st.textContent=`#xrbox{margin-top:14px;padding-top:12px;border-top:1px solid var(--bd)}.xrj{display:block}.xrh{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.xrh .btn,.xrp .btn{min-height:44px}.xrg{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-top:10px}#xrbox .fld{margin:0}#xrbox select,#xrbox .xra{width:100%;box-sizing:border-box;min-height:44px}
.xrk{margin:12px 0}.xrk code{display:block;max-height:8em;overflow:auto;padding:10px 12px;margin:8px 0;border:1px solid var(--bd);border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}#xrbag code{overflow-wrap:anywhere}#xrbag td{white-space:normal}#xrbag :is(td,th):nth-child(2){text-align:left}.xrt{margin:12px 0;line-height:1.55;overflow-wrap:anywhere}.xrt p{margin:0 0 8px}.xrok{font-weight:600}
.xrp{list-style:none;margin:0;padding:0}.xrp li{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 0;border-top:1px solid var(--bd)}.xrp li>span{min-width:0;overflow-wrap:anywhere}`;document.head.appendChild(st)})();
Object.assign(API,{kartu,daftar:()=>P.map(a=>Object.assign({},a)),lepas:()=>{if(!sibuk&&BUKU){lepas();gambar()}}});root.HidroExcelRumus=API;
if(document.querySelector('#p3 [data-x="xlsf"]')&&typeof renderExp==='function')renderExp();
})(typeof window!=='undefined'?window:globalThis);
