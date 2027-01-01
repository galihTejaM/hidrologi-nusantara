// ===== Kartu 10.4: penampang sungai dan tanggul isian pengguna (tabel, gambar potongan, template Excel) =====
// Yang tersimpan hanya #gnpen: [[km, lebar, kedalaman, elevasi tebing, n Manning, tanggul kiri, tanggul kanan], …]; kotak isian dan berkasnya sengaja tanpa id. Rumusnya di penampang-sungai.js.
(function(){'use strict';
const PS=HidroPenampang,$=id=>document.getElementById(id),tr=t=>plTr(t),KOSONG='[data perlu dilengkapi]',ada=v=>typeof v==='number'&&isFinite(v),m=(v,d=2)=>f(v,d);
const ISI=[['km','Jarak dari bendungan (km)'],['b','Lebar sungai (m)'],['d','Kedalaman dari tebing (m)'],['e','Elevasi tebing (m)'],['n','Kekasaran Manning'],['ki','Tinggi tanggul kiri (m)'],['ka','Tinggi tanggul kanan (m)']],PENDEK=['Jarak (km)','Lebar (m)','Kedalaman (m)','El. tebing (m)','Manning','Tanggul kiri (m)','Tanggul kanan (m)'],DES=[2,1,2,2,3,2,2];
const html=`<details class="lip" id="gnpn"><summary><span>Penampang sungai dan tanggul (opsional)</span></summary><div class="sm">Isi ukuran sungai di beberapa jarak. Yang kosong menggunakan data elevasi.</div>
 <p class="gnaksi"><button type="button" class="btn" data-gnp="taksir">Isi dari perkiraan</button></p><div class="gnpts" role="status"></div>
 <div class="gnpc" role="group" aria-label="Penampang sungai"></div><div class="gnpf" hidden><div class="g">${ISI.map(([k,t])=>`<div class="fld"><label>${t}</label><input name="gnp_${k}" aria-label="${t}" type="number" step="any" inputmode="decimal"></div>`).join('')}</div>
 <button type="button" class="btn" data-gnp="hapus">Hapus penampang ini</button></div><div class="gnps" role="status"></div><div class="gnpg"></div><div class="gnpt"></div>
 <details class="lip"><summary>Cara mengisi</summary><div class="sm"><span>Kiri dan kanan menurut arah menghadap hilir. Tinggi tanggul diukur dari tebing.</span> <span>Di antara dua penampang ukurannya diinterpolasi. Tanggul hanya ada di antara dua penampang yang sama-sama bertanggul.</span> <span>Elevasi tebing harus menggunakan nol yang sama dengan data elevasi.</span></div></details>
 <p class="gnaksi"><button type="button" class="btn" name="gnptemplat">Unduh template Excel</button></p><div class="sm">Template yang sudah diisi diunggah di kartu 1.1, bagian Data tambahan.</div></details><input type="hidden" id="gnpen" value=""><input type="hidden" id="gnpkr" value="">`;
const st=document.createElement('style');st.textContent=`.gnpc{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.gnpc .btn{margin:0;min-height:44px}.gnpc .btn[aria-pressed=true]{border-color:var(--c1);background:var(--ac);font-weight:600}.gnpc .btn.salah{border-color:#dc2626}.gnpf .g{align-items:end}.gnpf .btn{margin-top:10px;min-height:44px}.gnpg svg{display:block;border:1px solid var(--bd);border-radius:10px}.gnpg{margin-top:12px}@media (max-width:599px){.gnpf .g{grid-template-columns:repeat(2,minmax(0,1fr))}}`;document.head.appendChild(st);
let box=null,aktif=0,C={},O=null;
function mentah(){const s=$('gnpen')?$('gnpen').value:'';if(C.s!==s){let T=[];try{const v=JSON.parse(s||'[]');if(Array.isArray(v))T=v.filter(Array.isArray).map(r=>ISI.map((_,q)=>ada(r[q])?r[q]:null))}catch(_){}C={s,T,...PS.periksa(T)}}return C}
// baris yang masih sama persis dengan perkiraan dari data elevasi (#gnpkr); begitu diubah, baris itu milik pengguna
const taksiran=()=>{try{return new Set(JSON.parse($('gnpkr').value||'[]').map(r=>JSON.stringify(r)))}catch(_){return new Set()}},kira=()=>{const K=taksiran();return K.size?mentah().baris.filter(r=>K.has(JSON.stringify(r))).length:0};
const punya=q=>mentah().baris.some(r=>ada(r[q]));
function tulis(T){const e=$('gnpen');e.value=T.length?JSON.stringify(T):'';for(const n of['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}));gambar()}
// ---------- gambar potongan melintang, menghadap hilir ----------
// H = [km, dasar, tebing, muka air tertinggi] dari hitungan yang masih berlaku, bila ada
function potongan(r,T,H){const GB=window.HidroGambarBangunan,nil=q=>ada(r[q])?r[q]:PS.nilai(T,q,r[0]),b=nil(1),e=H?H[2]:nil(3),d=H?H[2]-H[1]:nil(2);if(!GB||!(b>0)||!(d>0))return null;
 const z=ada(e)?e:0,ki=r[5]>0?r[5]:0,ka=r[6]>0?r[6]:0,t=Math.max(ki,ka),x=b/2,tp=Math.max(2,b*.03),lr=h=>h?Math.max(tp+h*2,b*.12):0,tepi=x+Math.max(b*.35,lr(ki)*1.7,lr(ka)*1.7),fd=(d+t)*.16,g=GB.lembar('melintang','Potongan melintang sungai');
 g.isi([[-tepi,z],[-x,z],[-x,z-d],[x,z-d],[x,z],[tepi,z],[tepi,z-d-fd],[-tepi,z-d-fd]],'tanah',{tepi:0});g.garis([[-tepi,z],[-x,z],[-x,z-d],[x,z-d],[x,z],[tepi,z]],'tanah',{w:2.4});
 if(H){const w=H[3],P=[[-x,z-d]];if(w>z){const a=ki>0?(w>z+ki?-tepi:-x):-tepi,c=ka>0?(w>z+ka?tepi:x):tepi;P.push([-x,z],...(a<-x?[[a,z]]:[]),[a,w],[c,w],...(c>x?[[c,z]]:[]),[x,z])}else P.push([-x,w],[x,w]);P.push([x,z-d]);g.isi(P,'air');g.elev(0,w,`${tr('Muka air tertinggi')} ${m(w)}`,'air',{dy:-2})}
 [[ki,-1],[ka,1]].forEach(([h,s])=>{if(!h)return;const w=lr(h);g.isi([[s*x,z],[s*x,z+h],[s*(x+tp),z+h],[s*(x+w),z]],'tubuh',{alas:1});g.tegak(z,z+h,s*(x+w*1.35),m(h));g.teks(s*(x+tp),z+h,tr(s<0?'Tanggul kiri':'Tanggul kanan'),'tubuh',{dy:-14})});
 g.datar(-x,x,z-d,`${tr('Lebar')} ${m(b,1)}`,{py:24});g.tegak(z-d,z,-x*.55,m(d));g.elev(-tepi*.93,z,ada(e)?`${tr('Tebing')} ${m(z)}`:tr('Tebing'),'tanah',{dx:4});
 const atas=Math.max(z+t,H?H[3]:z),tinggi=atas-(z-d-fd);g.vx=[1,2,3,5,10,20,50].find(v=>tinggi*v>=tepi*2*.3)||50;g.box=[-tepi,z-d-fd,tepi,atas];return g}
const hitungan=km=>O&&O.pn&&O.pn.ma&&O.pn.ma.find(v=>v[0]===km);
const isiHtml=(e,h)=>{if(e.__h!==h){e.__h=h;e.innerHTML=h}};
function gambar(){if(!box||!box.isConnected)return;const{T,baris,salah}=mentah();aktif=Math.max(0,Math.min(aktif,T.length-1));const r=T[aktif],urut=T.map((v,i)=>[v[0],i]).sort((a,b)=>(a[0]??Infinity)-(b[0]??Infinity));
 isiHtml(box.querySelector('.gnpc'),urut.map(([km,i])=>`<button type="button" class="btn${salah.some(s=>s.i===i)?' salah':''}" data-gnp="${i}" aria-pressed="${i===aktif}"><span class="notr">km ${ada(km)?m(km,km%1?2:0):'?'}</span></button>`).join('')+'<button type="button" class="btn" data-gnp="tambah">+ Tambah penampang</button>');
 box.querySelector('.gnpf').hidden=!r;if(r)ISI.forEach(([k],q)=>{const e=box.querySelector(`[name=gnp_${k}]`),v=r[q]===null?'':String(r[q]);if(e!==document.activeElement&&e.value!==v)e.value=v});
 const l=box.querySelector('[name=gnp_km]').closest('.fld').querySelector('label'),t=O&&O.titik?'Jarak dari titik awal (km)':ISI[0][1];if(l.dataset.t!==t){l.dataset.t=t;l.textContent=t;box.querySelector('[name=gnp_km]').setAttribute('aria-label',t)}
 const P=[];if(salah.length){const s=salah.find(s=>s.i===aktif)||salah[0],q=ISI.findIndex(v=>v[0]===s.k),v=T[s.i][q],B=PS.BATAS[s.k];P.push(['er',s.k==='km'?(ada(v)&&v>=B[0]&&v<=B[1]?'<span>Ada dua penampang di jarak yang sama.</span>':'<span>Isi jarak penampangnya, 0 sampai 500 km.</span>'):`<span>${PENDEK[q]}</span>: <span>isi antara ${m(B[0],B[0]%1?2:0)} dan ${m(B[1],B[1]%1?1:0)}.</span>`])}
 const putus=[5,6].some(q=>baris.some((v,i)=>v[q]>0&&!((baris[i-1]||[])[q]>0||(baris[i+1]||[])[q]>0)));if(putus)P.push(['w','<span>Isi tanggul di dua penampang berurutan; tanggul di satu penampang saja tidak digunakan.</span>']);
 if(O&&baris.some(v=>v[0]>O.km))P.push(['nt',`<span>Penampang yang lebih jauh dari ${m(O.km,0)} km tidak digunakan. Pilih jarak sungai yang lebih panjang.</span>`]);
 const kr=kira();if(kr)P.push(['nt',`<span>${kr} penampang masih perkiraan dari data elevasi. Ganti dengan hasil ukur bila ada.</span>`]);
 isiHtml(box.querySelector('.gnps'),P.map(([k,t])=>`<div class="${k} mt">${t}</div>`).join(''));
 const gb=box.querySelector('.gnpg'),g=r&&!salah.some(s=>s.i===aktif)&&ada(r[0])?potongan(r,baris,hitungan(r[0])):null;
 if(g){const W=Math.max(280,Math.round(gb.clientWidth||320));isiHtml(gb,HidroGambarBangunan.svg(g,{W,awal:'gnarsir',judul:tr(g.judul),nama:x=>x,huruf:W>560?12:11,tinggi:W>560?320:undefined,kelas:'gnpsvg'}).s+`<div class="sm"><span>Dilihat menghadap hilir.</span>${g.vx>1?` <span>Skala tegak ${m(g.vx,1)} kali skala mendatar.</span>`:''}</div>`)}
 else isiHtml(gb,r&&r.slice(1).some(ada)?'<div class="sm">Isi lebar dan kedalaman untuk melihat gambarnya.</div>':'');
 isiHtml(box.querySelector('.gnpt'),baris.length>1?`<div class="sc"><table><tr>${PENDEK.map(t=>`<th>${t}</th>`).join('')}</tr>${baris.map(r=>`<tr>${r.map((v,q)=>`<td>${ada(v)?m(v,DES[q]):'-'}</td>`).join('')}</tr>`).join('')}</table></div>`:'')}
// ---------- isi dari perkiraan ----------
const pesan=(t,k)=>{box.querySelector('.gnpts').innerHTML=t?`<div class="${k||'nt'} mt">${t}</div>`:''};
async function isiPerkiraan(b){if(b.disabled)return;if(mentah().T.length&&!await HidroDialog.tanya(tr('Ganti semua penampang sungai dengan perkiraan?'),{ok:tr('Ganti')}))return;b.disabled=true;
 try{const h=await LUAR.taksir((t,p)=>HidroGenanganKartu.alat.maju(t,p,box.querySelector('.gnpts')));if(h.salah)return pesan(...h.salah);const e=$('gnpkr');e.value=JSON.stringify(h.T);for(const n of['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}));aktif=0;U={};tulis(h.T);
  pesan(h.q2?`<span>Kedalaman ditaksir dari debit 2 tahun, ${m(h.q2,0)} m³/s. Tanggul tidak terbaca dari data elevasi, sehingga dikosongkan.</span>`:'<span>Kedalaman hanya sampai muka air di data elevasi. Tanggul tidak terbaca dari data elevasi, sehingga dikosongkan.</span>')}
 catch(e){pesan(`<span>${e.jelas?esc(e.message):'Perkiraan belum berhasil. Periksa sambungan internet lalu coba lagi.'}</span>`,'er')}finally{b.disabled=false}}
// ---------- template Excel ----------
const PETUNJUK=['Isi sheet Penampang, satu baris satu penampang, urut dari hulu ke hilir.','Kolom jarak wajib diisi. Kolom lain boleh kosong; yang kosong menggunakan data elevasi.','Kiri dan kanan menurut arah menghadap hilir. Tinggi tanggul diukur dari tebing; kosong berarti tanpa tanggul.','Angka desimal boleh menggunakan koma atau titik.','Simpan sebagai .xlsx, lalu unggah di tab 1, kartu Impor data, baris Penampang sungai.'];
async function buat(){const X=await HidroExcel.lib(),wb=new X.Workbook(),d=wb.addWorksheet('Penampang',{views:[{state:'frozen',ySplit:1}]}),p=wb.addWorksheet('Petunjuk');wb.creator='Hidrologi Nusantara';
 const k=d.addRow(ISI.map((v,q)=>q?v[1]:'Jarak dari bendungan atau titik awal (km)'));k.height=34;k.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D4ED8'}};c.alignment={vertical:'middle',wrapText:true}});ISI.forEach((_,q)=>{d.getColumn(q+1).width=q?17:24});
 const T=mentah().baris;for(let i=0;i<Math.max(20,T.length+5);i++){const r=d.addRow(T[i]||[]);for(let q=1;q<=7;q++){const c=r.getCell(q);c.fill={type:'pattern',pattern:'solid',fgColor:{argb:q===1?'FFFFF3C4':'FFF1F5FB'}};c.border={bottom:{style:'thin',color:{argb:'FFCBD5E1'}}}}}
 p.getColumn(1).width=4;p.getColumn(2).width=95;p.getCell('A1').value='Template penampang sungai';p.getCell('A1').font={bold:true,size:14};PETUNJUK.forEach((t,i)=>{p.getCell(3+i,1).value=i+1;p.getCell(3+i,2).value=t;p.getCell(3+i,2).alignment={wrapText:true}});return wb.xlsx.writeBuffer()}
// lembar → baris penampang; angka yang tidak terbaca disebut selnya
function baca(A){const T=[],salah=[];A.forEach((r,i)=>{const V=ISI.map((_,q)=>{const v=r[q];return v===null||v===undefined||/^\s*[-–]?\s*$/.test(String(v))?null:HidroTemplateGeometri.angka(v)});if(V.every(v=>v===null))return;if(!ada(V[0])&&!V.some(ada))return;V.forEach((v,q)=>{if(v!==null&&!ada(v)){salah.push('ABCDEFG'[q]+(i+1));V[q]=null}});T.push(V)});return{T,salah}}
let U={};
function status(){if(U.sibuk)return{s:'busy',t:'Membaca berkas…'};if(U.galat)return{s:'bad',t:esc(U.galat)};const{T,baris,salah}=mentah();if(!T.length)return{s:'none',t:'Belum ada'};if(salah.length)return{s:'bad',t:'Ada penampang yang perlu diperbaiki di kartu 10.4.'};return{s:'ok',t:`${U.nama?`<span class="notr">${esc(U.nama)}</span> · `:''}<span>${baris.length} penampang</span>${U.salah&&U.salah.length?`<br><span>Tidak terbaca:</span> <span class="notr">${U.salah.slice(0,8).join(', ')}</span>`:''}`}}
async function unggah(b){if(!b)return;U={sibuk:1};hubRender();try{await HidroXlsx();if(typeof XLSX==='undefined')throw new Error('Pustaka pembaca Excel gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.');let A;
  if(/\.(csv|txt)$/i.test(b.name)){const t=(await b.text()).replace(/^\uFEFF/,''),s=t.includes('\t')?'\t':t.includes(';')?';':',';A=t.split(/\r?\n/).map(l=>l.split(s))}
  else{let w;try{w=XLSX.read(await b.arrayBuffer(),{type:'array'})}catch(_){throw new Error('Berkas Excel tidak dapat dibaca.')}A=XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames.find(n=>n.trim().toLowerCase()==='penampang')||w.SheetNames[0]],{header:1,raw:true,defval:null})}
  const r=baca(A);if(!r.T.some(v=>ada(v[0])&&v.slice(1).some(ada)))throw new Error('Penampang belum terbaca. Isi jarak dan paling sedikit satu ukuran di tiap baris.');if(r.T.length>500)throw new Error('Penampang terlalu banyak. Gunakan paling banyak 500 baris.');
  if(mentah().T.length&&!await HidroDialog.tanya(tr('Ganti semua penampang sungai dengan isi berkas?'),{ok:tr('Ganti')}))U={};else{U={nama:b.name,salah:r.salah};aktif=0;tulis(r.T)}}
 catch(e){U={galat:e.message}}hubRender()}
async function unduh(b){b.disabled=true;try{const p=window.HidroProyek&&HidroProyek.current&&HidroProyek.current(),n=String(p&&p.name||'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);await HidroSimpan.save({filename:['template_PENAMPANG',n].filter(Boolean).join('_')+'.xlsx',data:await buat()})}
 catch(e){if(!/cancel/i.test(e.message)&&e.code!=='declined')HidroDialog.kabar(tr('Berkas belum tersimpan. Coba lagi.'))}finally{b.disabled=false}}
HUB.push({k:'ps',t:'Penampang sungai',n:'opsional, untuk 2D',f:'Excel/CSV',u:'tab 10',inp:'<input type="file" name="gnpberkas" aria-label="Berkas penampang sungai" accept=".xlsx,.xls,.csv,.txt">',x:'<button type="button" class="btn sg" name="gnptemplat">Unduh template</button>'});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[name=gnptemplat]');if(b)unduh(b)});
document.addEventListener('change',e=>{if(e.target.name==='gnpberkas')unggah(e.target.files[0]);else if(e.target.id==='gnpen')hubRender()});
let LUAR={};function pasang(b,o){box=b;LUAR=o||{};const d=box.querySelector('#gnpn');d.addEventListener('toggle',()=>gambar());
 d.addEventListener('input',e=>{const q=ISI.findIndex(v=>'gnp_'+v[0]===e.target.name);if(q<0)return;const T=mentah().T.map(r=>[...r]),v=e.target.value;if(!T[aktif])return;T[aktif][q]=v===''||!isFinite(+v)?null:+v;tulis(T)});
 d.addEventListener('click',e=>{const t=e.target.closest('[data-gnp]');if(!t)return;const k=t.dataset.gnp,T=mentah().T.map(r=>[...r]);
  if(k==='taksir')return isiPerkiraan(t);if(k==='tambah'){const a=T.map(r=>r[0]).filter(ada);T.push([a.length?Math.max(...a)+5:0,null,null,null,null,null,null]);aktif=T.length-1;tulis(T)}else if(k==='hapus'){T.splice(aktif,1);tulis(T)}else{aktif=+k;gambar()}});hubRender()}
// o = {km: jarak sungai yang dihitung, titik: dihitung dari titik awal banjir, pn: hasil penampang dari hitungan yang masih berlaku}
const tampil=o=>{O=o;gambar()};
window.HidroPenampangKartu={html,pasang,tampil,status,baris:()=>mentah().baris,salah:()=>mentah().salah.length>0,kira,punya,buat,baca};
})();
