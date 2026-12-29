// ===== Kartu Banjir kejadian nyata (tab 6, sesudah Skenario otomatis; urutan di FORD, kartu-ringkas.js) =====
// Tampilan untuk mesin banjir-kejadian.js. Hanya membaca hasil tab 5 (LAST); isian dan hasil banjir rencana tidak diubah.
// Kejadian (paling banyak 4) beserta hujannya disimpan di #bkdata (JSON) sehingga tetap terbuka tanpa internet.
// Dihitung saat kartu dibuka. Kelas norc: tidak masuk laporan, kecuali saat laporan disusun dan kejadiannya ada (kartu.lapor).
(function(){
'use strict';
const K=HidroKejadian,$=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',NZ={7:'WIB',8:'WITA',9:'WIT'},HURUF='ABCD',HARI=864e5;
let D={v:1,pil:0,e:[]},sibuk=false,digambar=null,lapor=false;
const L5=()=>typeof LAST!=='undefined'?LAST:null,simpan=()=>{const e=$('bkdata');if(e)e.value=JSON.stringify(D)};
// zona waktu: dari pekerjaan; bila belum dicatat, dari bujur titik GPM
function zona(){const p=window.HidroProyek&&HidroProyek.current&&HidroProyek.current(),z={WIB:7,WITA:8,WIT:9}[p&&p.meta&&p.meta.tz];if(z)return z;const c=Object.values(PG.coords),b=c.length?c.reduce((a,x)=>a+x.lon,0)/c.length:110;return b<114.5?7:b<125?8:9}
const waktu=(t,o)=>new Intl.DateTimeFormat(LOC,Object.assign({timeZone:'UTC',day:'numeric',month:'short',year:'numeric'},o)).format(t),jamKe=(e,i)=>waktu(K.tgl(e.m)+i*36e5,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' '+NZ[e.z];
const rentang=e=>waktu(K.tgl(e.m))+(e.s===e.m?'':' – '+waktu(K.tgl(e.s)));
const berkasAda=()=>typeof HR!=='undefined'&&!!HR.ser;
// hari hujan DAS paling langka pada rentang yang dipilih (kosong = seluruh data GPM harian), jarak antar kejadian minimal 3 hari.
// Kala ulangnya = letak hujan itu di antara hujan rencana tab 4 (distribusi terpilih, hujan asli tanpa koreksi bias).
let SR=null;
function saran(){if(window.HidroKosong&&HidroKosong.blok())return{S:[]};const A=getA(),m=($('iM')||{}).value,k=[$('bkm').value,$('bks').value,m,KAP,YR,AWm,SRC].join('|');if(SR&&SR.A===A&&SR.k===k)return SR;
 let a=Infinity,b=-Infinity;for(const t of A.keys()){if(t<a)a=t;if(t>b)b=t}const d0=K.tgl($('bkm').value),d1=K.tgl($('bks').value),r0=isFinite(d0)?d0:a,r1=isFinite(d1)?d1:b;
 let q=null,T=null;try{const r=computeR(false),j=GM.indexOf(m);if(!r.err){T=r.T;q=j<0?r[m]:gevQs(r.am,KAP)[j]}}catch(_){}
 return SR={A,k,a,b,S:K.langka([...A],r0,r1,6).map(([t,v])=>[t,v,q&&T?K.kalaUlang(v,q,T):''])}}
const kerangka=()=>`<h2>Banjir kejadian nyata</h2><div class="sub kk">Hitung hidrograf banjir dari hujan yang benar-benar terjadi.</div>
 <div class="g norc"><div class="fld"><label for="bksrc">Sumber hujan</label><select id="bksrc"><option value="gpm">GPM IMERG 30 menit, otomatis</option><option value="berkas">Berkas hujan jam-jaman dari 1.1</option></select><small id="bksk"></small></div>
 <div class="fld" id="bkjf"><label for="bkjam">Jam di berkas</label><select id="bkjam"><option value="lokal">Waktu setempat</option><option value="utc">UTC (bawaan GPM)</option></select></div>
 <div class="fld"><label for="bkm">Tanggal mulai</label><input id="bkm" type="date" min="1998-01-01"></div><div class="fld"><label for="bks">Tanggal selesai</label><input id="bks" type="date" min="1998-01-01"></div></div>
 <div id="bksr"></div><p class="bkaksi"><button type="button" class="btn" id="bkadd">Ambil hujan dan hitung</button></p><div id="bkst" role="status" aria-live="polite"></div>
 <div class="g"><div class="fld"><label for="bkah">Tanah sebelum hujan</label><select id="bkah"><option value="kering">Kering (AMC I)</option><option value="normal" selected>Normal (AMC II)</option><option value="basah">Basah (AMC III)</option></select></div>
 <label class="ck"><input type="checkbox" id="bkbias"><span>Gunakan koreksi bias tab 2 (hanya untuk hujan GPM)</span></label></div>
 <input type="hidden" id="bkdata" value=""><div id="bkres"></div>`;
const kabar=(t,k)=>{const e=$('bkst');if(e)e.innerHTML=t?`<div class="${k||'nt'} mt">${t}</div>`:''};
// kemajuan pengambilan: ikon berputar, tahap, persen titik yang sudah terbaca; sebelum titik pertama terbaca tampil waktu tunggu
let jam=0;const henti=()=>{clearInterval(jam);jam=0};
function mulai(){const e=$('bkst'),t0=Date.now();henti();e.innerHTML='<div class="bkmj"><i class="bkptr" aria-hidden="true"></i><span class="bkth">Menghubungi server hujan GPM…</span><b class="bkpc notr">0:00</b><div class="bkbar jalan" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Kemajuan pengambilan hujan"><i></i></div><div class="sm bkbk">Biarkan aplikasi tetap terbuka sampai selesai.</div></div>';
 jam=setInterval(()=>{const b=e.querySelector('.bkbar.jalan'),d=Math.floor((Date.now()-t0)/1000);if(b)e.querySelector('.bkpc').textContent=Math.floor(d/60)+':'+String(d%60).padStart(2,'0')},1000)}
function maju(i,n){const e=$('bkst'),b=e&&e.querySelector('.bkbar');if(!b||!i)return;const p=Math.round(100*i/n);b.classList.remove('jalan');b.firstChild.style.width=p+'%';b.setAttribute('aria-valuenow',p);e.querySelector('.bkpc').textContent=p+'%';e.querySelector('.bkth').textContent=i<n?`Mengambil hujan titik ${i} dari ${n}…`:'Menghitung hidrograf…'}
const tulis=(id,h)=>{const e=$(id);if(e.__h!==h){e.__h=h;e.innerHTML=h}};// tidak menulis ulang isi yang sama agar pengamat halaman tidak berputar
function isian(){const s=$('bksrc');if(!s)return;const berkas=s.value==='berkas',ada=berkas?berkasAda():HidroImerg.aktif();$('bkjf').hidden=!berkas;
 tulis('bksk',berkas?(ada?`<span class="notr">${esc(HR.file)}: ${waktu(HR.t0)} – ${waktu(HR.t1)}</span>`:'Impor terlebih dahulu berkas hujan jam-jaman di kartu 1.1.'):ada?'Tersedia sejak 1998 untuk seluruh Indonesia.':'Pengambilan otomatis belum aktif. Gunakan berkas hujan jam-jaman.');
 // rentang lebih dari satu kejadian (atau kosong) = daerah pencarian hujan langka; rentang ≤ 10 hari diambil langsung
 const cari=!berkas&&panjang(),r=cari?saran():{S:[]},b=$('bkadd');b.disabled=sibuk||!ada||D.e.length>=K.MAKS||(cari&&!r.S.length);const t=berkas?'Tambah kejadian':cari?'Ambil yang paling langka':'Ambil hujan dan hitung';if(b.dataset.t!==t){b.dataset.t=t;b.textContent=t}
 tulis('bksr',!cari?'':r.S.length?`<div class="sm mt">Hujan paling langka di rentang ini (T = kala ulang, tahun):</div><div class="bkpil notr">${r.S.map(([t,v,T])=>`<button type="button" class="btn" data-bktgl="${K.iso(t)}" aria-pressed="${D.e.some(e=>e.src!=='berkas'&&e.m===K.iso(t-HARI)&&e.s===K.iso(t+HARI))}"${ada?'':' disabled'}>${waktu(t)} · ${g(v,0)} mm${T?' · T '+T:''}</button>`).join('')}</div>`
  :isFinite(r.a)?`<div class="nt mt"><span>Tidak ada data hujan GPM harian di rentang ini. Data tersedia:</span> <span class="notr">${waktu(r.a)} – ${waktu(r.b)}</span></div>`:'')}
const panjang=()=>{const a=K.tgl($('bkm').value),b=K.tgl($('bks').value);return !(b>=a)?!isFinite(a)&&!isFinite(b):(b-a)/HARI+1>K.MAKS_HARI};
function dariBerkas(m,s){const z=zona(),e={m,s,z,src:'berkas'},n=K.banyakJam(e),a=K.tgl(m)-($('bkjam').value==='utc'?z*36e5:0),i0=Math.round(a/36e5)-HR.h0;e.p={'*':Array.from({length:n},(_,i)=>{const v=HR.ser[i0+i];return v===undefined?null:+v.toFixed(3)})};
 return e.p['*'].every(v=>v==null)?null:e}
async function dariGpm(m,s,segar){const z=zona(),e={m,s,z},n=K.banyakJam(e),T=GPMALL.filter(x=>wOf(x.name)>0&&PG.coords[x.name]).map(x=>({nm:x.name,lat:+PG.coords[x.name].lat.toFixed(4),lon:+PG.coords[x.name].lon.toFixed(4)}));
 if(!T.length)throw new Error('Koordinat titik GPM belum ada. Impor berkas GPM yang memuat koordinat di kartu 1.1.');
 const a=K.utc(e,0),r=await HidroImerg.ambil(T,a,a+n*36e5,maju,segar);e.src=r.versi;e.p={};T.forEach(t=>e.p[t.nm]=K.perJam(r.p[t.nm]||[],n));
 if(Object.values(e.p).every(v=>v.every(x=>x==null)))throw new Error('Data hujan GPM untuk tanggal ini belum tersedia.');return e}
// t0 = hari hujan langka yang diketuk: diambil sehari sebelum sampai sehari sesudahnya; isian rentang tidak diubah
async function tambah(t0){const berkas=$('bksrc').value==='berkas';if(sibuk)return;if(!berkas&&!t0&&panjang())t0=(saran().S[0]||[])[0];
 const m=t0?K.iso(t0-HARI):$('bkm').value,s=t0?K.iso(t0+HARI):$('bks').value,salah=K.periksa(m,s);if(salah)return kabar(salah,'er');
 const ada=berkas?-1:D.e.findIndex(e=>e.src!=='berkas'&&e.m===m&&e.s===s);if(ada>=0){D.pil=ada;simpan();kabar('Kejadian ini sudah ada. Gunakan Ambil ulang hujan untuk memperbaruinya.');return segarkan()}
 if(D.e.length>=K.MAKS)return kabar('Paling banyak empat kejadian. Hapus salah satu terlebih dahulu.','er');
 if(!berkas&&K.tgl(s)>=Math.floor(Date.now()/HARI)*HARI)return kabar('Data GPM tersedia sekitar sehari sesudah hujan. Pilih tanggal sebelum hari ini.','er');
 const p0=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();sibuk=true;isian();if(berkas)kabar('');else mulai();
 try{const e=berkas?dariBerkas(m,s):await dariGpm(m,s);if(!e)throw new Error('Berkas tidak memuat hujan pada tanggal ini.');
  const p1=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();if((p0&&p0.id)!==(p1&&p1.id))return;// pekerjaan sudah berganti saat menunggu
  D.e.push(e);D.pil=D.e.length-1;simpan();$('bkdata').dispatchEvent(new Event('change',{bubbles:true}));kabar('');digambar=null}
 catch(err){henti();kabar(esc(err.message),'er')}
 finally{henti();sibuk=false;isian();segarkan()}}
// ambil ulang hujan kejadian yang dipilih; hujan lama baru diganti sesudah yang baru lengkap terbaca
async function ulang(){const e0=D.e[D.pil];if(sibuk||!e0||e0.src==='berkas')return;const p0=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();sibuk=true;isian();mulai();$('bkst').scrollIntoView({block:'center'});
 try{const e=await dariGpm(e0.m,e0.s,true),p1=window.HidroProyek&&HidroProyek.current&&HidroProyek.current(),i=D.e.indexOf(e0);if((p0&&p0.id)!==(p1&&p1.id)||i<0)return kabar('');
  D.e[i]=e;simpan();$('bkdata').dispatchEvent(new Event('change',{bubbles:true}));digambar=null;kabar('Hujan sudah diambil ulang.')}
 catch(err){henti();kabar(`<span>${esc(err.message)}</span> <span>Hujan yang lama tetap digunakan.</span>`,'er')}
 finally{henti();sibuk=false;isian();segarkan()}}
// ---------- hasil ----------
const kBias=(t,v)=>{if(getA().has(t)||!/^(bin|qm)$/.test(BC.meth))return coefAt(t);return BC.meth==='bin'?kBin(v):qmK(v)};
const biasSiap=()=>typeof CF!=='undefined'&&!!CF&&!CF.err;
function hitungSemua(L,k){const bias=$('bkbias').checked&&biasSiap(),tanah=$('bkah').value;return D.e.map(e=>{const W=K.wilayah(e,wOf),P=bias?K.koreksi(e,W.P,kBias):W.P,h=K.hitung(L,k,P,tanah);return h&&Object.assign(h,{e,hilang:W.hilang})})}
const JP=['','satu','dua','tiga','empat'];
function kalimat(H){const b=H.length>1&&K.berlawanan(H);if(b)return `<b><span>Hujan kejadian ${HURUF[b.i]} lebih sedikit ${g(b.dP,0)}% daripada kejadian ${HURUF[b.j]}, tetapi puncaknya lebih tinggi ${g(b.dQ,0)}%.</span></b> <span>Debit puncak ditentukan oleh lebatnya hujan, tidak hanya jumlahnya.</span>`;
 const i=H.reduce((a,x,j)=>x.qp>H[a].qp?j:a,0),x=H[i],n=x.pk.length;return `<b><span>Debit puncak ${H.length>1?'terbesar terjadi pada':'kejadian'} ${H.length>1?'kejadian ':''}${HURUF[i]}: ${g(x.qp)} m³/s.</span></b> <span>${n>1?`Hidrografnya berpuncak ${JP[n]||'banyak'} karena hujannya turun dalam beberapa kelompok.`:'Hidrografnya berpuncak satu.'}</span>`}
const NH={S:'SCS',N:'Snyder',I:'ITB',K:'Nakayasu'};
function grafik(x,k){const e=x.e,n0=x.P.length,am=Math.min(...x.q)+.01*(x.qp-Math.min(...x.q));let n=x.q.length-1;while(n>n0&&x.q[n]<=am)n--;n=Math.min(n+2,x.q.length);const t=[...Array(n).keys()],P=t.map(i=>x.P[i]||0),ls=n>144?48:n>60?24:n>30?12:6;
 const lab=i=>{const d=new Date(K.tgl(e.m)+i*36e5),h=d.getUTCHours();return h?String(h).padStart(2,'0')+'.00':d.getUTCDate()+'/'+(d.getUTCMonth()+1)},tip=i=>jamKe(e,i);
 return `<h3 class="bkh">Hujan per jam</h3>`+chart({t:'Hujan per jam kejadian nyata',k:'bkhujan',mode:'lin',xl:'Tanggal dan jam',yl:'Hujan (mm/jam)',x:t,xst:ls,xtl:lab,xf:tip,xp:'',u:' mm',nolog:1,s:[{type:'line',c:'c1',n:'Hujan rata-rata DAS',y:P,area:1}]})
 +`<h3 class="bkh"><span>Debit banjir</span> <span class="notr">· HSS ${NH[k]||k}</span></h3>`+chart({t:'Hidrograf kejadian nyata',k:'bkdebit',mode:'lin',xl:'Tanggal dan jam',yl:'Debit Q (m³/s)',x:t,xst:ls,xtl:lab,xf:tip,xp:'',u:' m³/s',s:[{type:'line',c:'c2',n:'Debit banjir',y:x.q.slice(0,n),smooth:1,area:1,pk:1}]})}
const batang=H=>`<div class="bk2"><div><h3 class="bkh">Jumlah hujan (mm)</h3>${chart({t:'Jumlah hujan tiap kejadian',k:'bktp',x:H.map((_,i)=>HURUF[i]),yl:'Hujan (mm)',xp:'',u:' mm',nolog:1,s:[{type:'bar',c:'c1',n:'Jumlah hujan',y:H.map(x=>x.hujan),lab:1,d:0}]})}</div>
 <div><h3 class="bkh">Debit puncak (m³/s)</h3>${chart({t:'Debit puncak tiap kejadian',k:'bktq',x:H.map((_,i)=>HURUF[i]),yl:'Debit Q (m³/s)',xp:'',u:' m³/s',nolog:1,s:[{type:'bar',c:'c2',n:'Debit puncak',y:H.map(x=>x.qp),lab:1,d:0}]})}</div></div>`;
const SRC_={final:'GPM IMERG Final',late:'GPM IMERG Late',berkas:'Berkas'};
function hasil(L,k){if(!D.e.length)return '<div class="nt mt">Belum ada kejadian. Pilih tanggal hujan lebat, lalu ambil hujannya.</div>';
 const H=L&&hitungSemua(L,k);if(!H||H.some(x=>!x))return '<div class="nt mt">Hidrograf tab 5 belum dapat dihitung.</div>';
 const p=Math.min(D.pil||0,H.length-1),x=H[p],late=H.some(x=>x.e.src==='late'),hil=H.map((x,i)=>x.hilang?`<span>Kejadian ${HURUF[i]}: ${x.hilang} jam tanpa data hujan, dianggap 0.</span>`:'').filter(Boolean);
 return `<p class="bkinti">${kalimat(H)}</p>
 ${H.length>1?`<div class="bkpil" role="group" aria-label="Pilih kejadian">${H.map((y,i)=>`<button type="button" class="btn" data-bkpil="${i}" aria-pressed="${i===p}"><span>Kejadian ${HURUF[i]}</span></button>`).join('')}</div>`:''}
 <h3 class="bkh"><span>Kejadian ${HURUF[p]}</span> <span class="notr">· ${rentang(x.e)}</span></h3>
 <div class="bkpil">${x.e.src==='berkas'||!HidroImerg.aktif()?'':'<button type="button" class="btn" data-bkulang>Ambil ulang hujan</button>'}<button type="button" class="btn" data-bkreset>Hapus semua kejadian</button></div>
 <div class="k"><div class="kmx"><b>${g(x.qp)} m³/s</b><span>debit puncak</span></div><div><b class="notr">${jamKe(x.e,x.tp)}</b><span>waktu puncak</span></div><div><b>${g(x.hujan,0)} mm</b><span>jumlah hujan</span></div><div><b>${g(x.lebat)} mm/jam</b><span>hujan terlebat</span></div></div>
 ${grafik(x,k)}${H.length>1?batang(H):''}
 <div class="sc mt" data-tc="1"><table class="bktb"><tr><th style="text-align:left">Kejadian</th><th>Tanggal</th><th>Hujan (mm)</th><th>Hujan terlebat (mm/jam)</th><th>Hujan efektif (mm)</th><th>Debit puncak (m³/s)</th><th>Volume (juta m³)</th><th>Sumber hujan</th><th></th></tr>
 ${H.map((y,i)=>`<tr><td style="text-align:left">${HURUF[i]}</td><td class="notr">${rentang(y.e)}</td><td>${g(y.hujan)}</td><td>${g(y.lebat)}</td><td>${g(y.Pe)}</td><td><b>${g(y.qp)}</b></td><td>${g(y.vol,2)}</td><td>${SRC_[y.e.src]||'-'}</td><td><button type="button" class="btn" data-bkdel="${i}" aria-label="Hapus kejadian ${HURUF[i]}">Hapus</button></td></tr>`).join('')}</table></div>
 ${hil.length?`<div class="w mt">${hil.join(' ')}</div>`:''}${late?'<div class="nt mt">GPM IMERG Late adalah versi cepat yang belum disesuaikan dengan stasiun hujan; angkanya dapat berubah pada versi Final.</div>':''}
 ${$('bkbias').checked&&!biasSiap()?'<div class="w mt">Koreksi bias tab 2 belum tersedia, sehingga hujan asli yang digunakan.</div>':''}
 ${KV.pakai?'<div class="nt mt">Parameter menggunakan hasil kalibrasi tab 7.</div>':'<div class="nt mt"><span>Hasil ini simulasi yang belum dicocokkan dengan debit terukur.</span> <b>[data perlu dilengkapi]</b> '+HidroLokasi.isi('kalib','kv1')+'</div>'}
 ${rinci('<b>Cara:</b> hujan per jam dikurangi resapan (SCS-CN), lalu diubah menjadi debit dengan HSS, model sub-DAS, dan aliran dasar yang sama dengan hidrograf banjir rencana.','<b>Batas:</b> hujan 30 menit dijumlahkan per jam; metode SCS-CN tidak memulihkan daya resap tanah selama jeda kering; pisahkan hujan yang berjarak beberapa hari.','<b>Rujukan:</b> NRCS NEH-630 bab 10 dan 16; Huffman dkk. (2023), IMERG V07. Hujan IMERG per jam di Indonesia berkorelasi rendah dengan pos hujan (0,03–0,28; Ramadhan dkk., 2022), sehingga jam puncaknya adalah perkiraan.')}`}
const tampak=()=>{if(lapor)return true;const b=$('bkbox'),p=b&&b.closest('section');return !!(p&&!p.classList.contains('hid')&&!b.closest('.min'))};
const kunci=L=>JSON.stringify([HidroHss.utama(),$('bkah').value,$('bkbias').checked,D.pil,BC.meth,AWm]);
function segarkan(){const b=$('bkbox'),e=$('bkres');if(!b||!e)return;const nl=D.e.length?D.e.length+' kejadian':'belum ada kejadian';if(b.dataset.nilai!==nl){b.dataset.nilai=nl;if(b.classList.contains('min')&&typeof ccApply==='function')ccApply(11)}
 if(!tampak()){if(digambar){digambar=null;e.innerHTML=''}return}
 isian();const L=L5(),s=kunci(L);if(digambar&&digambar.L===L&&digambar.s===s&&digambar.e===D.e.length&&digambar.CF===CF)return;digambar={L,s,e:D.e.length,CF};
 try{e.innerHTML=hasil(L,HidroHss.utama())}catch(err){console.error(err);e.innerHTML='<div class="er mt">Perhitungan gagal. Periksa isian.</div>'}}
let tm=0;const nanti=()=>{if(!tm)tm=setTimeout(()=>{tm=0;segarkan()},120)};
// isi #bkdata dari pekerjaan tersimpan; bentuk yang tidak dikenal diabaikan
function baca(){let o=null;try{o=JSON.parse($('bkdata').value||'null')}catch(_){}
 const e=(o&&Array.isArray(o.e)?o.e:[]).filter(x=>x&&!K.periksa(x.m,x.s)&&NZ[x.z]&&x.p&&typeof x.p==='object'&&Object.values(x.p).length&&Object.values(x.p).every(Array.isArray)).slice(0,K.MAKS);
 D={v:1,pil:o&&o.pil>=0&&o.pil<e.length?o.pil|0:0,e};digambar=null;nanti()}
(function pasang(){const p=$('p11'),o=$('out');if(!p||!o||$('bkbox'))return;const c=document.createElement('div');c.className='card norc';c.id='bkbox';c.innerHTML=kerangka();p.appendChild(c);if(typeof flowFix==='function')flowFix(11);
 c.lapor=ya=>{lapor=ya&&D.e.length>0;c.classList.toggle('norc',!lapor);segarkan()};
 c.addEventListener('input',e=>e.stopPropagation());// isian kartu ini tidak perlu menghitung ulang banjir rencana
 c.addEventListener('change',e=>{const id=e.target.id;if(id==='bkdata'){if(e.isTrusted||e.target.value!==JSON.stringify(D))baca()}else{if(id==='bkm'&&$('bkm').value&&(!$('bks').value||$('bks').value<$('bkm').value))$('bks').value=$('bkm').value;if(/^bk(src|m|s)$/.test(id))kabar('');isian();nanti()}});
 c.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='bkadd')tambah();
  else if(d.bkulang!==undefined)ulang();
  else if(d.bkreset!==undefined){if(!sibuk)HidroDialog.tanya(window.T?T('Hapus semua kejadian dan hujannya?'):'Hapus semua kejadian dan hujannya?',{ok:window.T?T('Hapus'):'Hapus',bahaya:true}).then(ya=>{if(!ya||sibuk)return;D={v:1,pil:0,e:[]};simpan();$('bkdata').dispatchEvent(new Event('change',{bubbles:true}));kabar('');digambar=null;isian();segarkan()})}
  else if(d.bktgl)tambah(K.tgl(d.bktgl));
  else if(d.bkpil!==undefined){D.pil=+d.bkpil;simpan();segarkan()}
  else if(d.bkdel!==undefined&&!sibuk){const i=+d.bkdel,ev=D.e[i];HidroDialog.tanya(window.T?T('Hapus kejadian ini?'):'Hapus kejadian ini?',{ok:window.T?T('Hapus'):'Hapus',bahaya:true}).then(ya=>{const j=D.e.indexOf(ev);if(!ya||sibuk||j<0)return;D.e.splice(j,1);D.pil=0;simpan();$('bkdata').dispatchEvent(new Event('change',{bubbles:true}));digambar=null;isian();segarkan()})}});
 new MutationObserver(nanti).observe(o,{childList:true});[c.closest('section'),c].forEach(x=>new MutationObserver(nanti).observe(x,{attributes:true,attributeFilter:['class']}));isian();nanti()})();
})();
