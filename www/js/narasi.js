// ===== Narasi AI untuk naskah artikel (11.1) dan laporan perhitungan (11.2) =====
// Satu tombol di kartu Naskah artikel. Yang dikirim ke server Asisten AI hanya ringkasan angka hasil dan daftar pustaka;
// nama Pekerjaan, nama DAS, nama stasiun, koordinat, dan hujan harian tidak dikirim (nama DAS ditulis AI sebagai {das}, diisi di sini).
// Angka diisi aplikasi dan setiap kalimat diperiksa (narasi-periksa.js). Draf tersimpan di isian tersembunyi #nrdata.
// Tanpa draf, tanpa akun, atau tanpa server, kedua laporan memakai kalimat pola yang sudah ada.
(function(){
'use strict';
const P=HidroNarasiPeriksa,JUDUL=Object.fromEntries(P.BAB),URUT=P.BAB.map(b=>b[0]);
const $i=id=>document.getElementById(id);
let D=null,LAMA=null,sibuk=false,kabarTeks='',galat=false,henti=null,maju=null,rinci=''; // D = {v,bab,tolak,model,penyedia,sig,pakai}

// ---------- fakta: angka hasil analisa, format Indonesia tetap (laporan selalu berbahasa Indonesia) ----------
const NF={},n=(v,d=0)=>(NF[d]||(NF[d]=new Intl.NumberFormat('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d}))).format(+v);
const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const HSS=[['S','SCS'],['N','Snyder'],['I','ITB'],['K','Nakayasu']];
const kosong=()=>!!(window.HidroKosong&&HidroKosong.blok&&HidroKosong.blok());
const acara=()=>typeof kvGetEv==='function'?kvGetEv('kv1'):null;
const coba=fn=>{try{return fn()}catch(e){console.warn('narasi',e);return null}};

function fakta(){const F=[],bab=['pendahuluan'],pus=new Set(['huff19','sni2415','chow']),L=LAST,met=($i('iM')||{}).value;
 // k kunci penanda, l arti, v nilai (angka) atau teks, d desimal, u satuan, b benda yang dihitung; nilai yang tidak ada dilewati
 const A=(k,l,v,d,u,b)=>{if(typeof v==='number'){if(!isFinite(v))return;v=n(v,d)}if(v==null||v==='')return;F.push({k,l,v,u:u||'',...(b?{b}:{})})},K=(l,v)=>F.push({l,v}),R_=(...x)=>x.forEach(k=>pus.add(k));
 const nst=GSALL.filter(s=>!BC.off[s.name]).length,koreksi=!!(CF&&!CF.err&&nst);
 coba(()=>{A('tahun_awal','tahun pertama data hujan',String(YR[0]));A('tahun_akhir','tahun terakhir data hujan',String(YR[1]));A('titik_gpm','jumlah titik grid GPM IMERG',GPMALL.length,0,'','titik');A('stasiun','jumlah stasiun hujan pembanding',nst,0,'','stasiun');
  const an=Object.values(R.pts||{}).map(p=>p.annual).filter(isFinite),mo=R.monthly||[];if(an.length)A('hujan_tahunan','hujan tahunan rata-rata wilayah',an.reduce((a,b)=>a+b,0)/an.length,0,'mm');
  if(mo.length)K('Bulan terbasah dan terkering',BLN[mo.indexOf(Math.max(...mo))]+' dan '+BLN[mo.indexOf(Math.min(...mo))])});
 if(koreksi)coba(()=>{const v=validity(),on=okCF();bab.push('koreksi');R_('gud','gupta');
  A('selisih_gpm',`besar selisih hujan GPM asli terhadap stasiun; GPM ${CF.m.pb<0?'lebih kecil':'lebih besar'} daripada stasiun`,Math.abs(CF.m.pb),1,'%');A('korelasi','koefisien korelasi hujan harian GPM dan stasiun (skala dari nol sampai satu)',CF.m.r,3);A('angka_koreksi','angka koreksi GPM',CF.glob,3);
  K('Metode koreksi',methLbl());K('Status koreksi',v?v.st:'belum dinilai');K('Data yang dipakai untuk langkah berikutnya',on?'GPM terkoreksi':'GPM asli tanpa koreksi')});
 if(L&&L.A>0)coba(()=>{bab.push('wilayah');R_('thiessen','nrcs04');if((L.tcm||'kir')==='kir')R_('kirpich');
  A('luas','luas DAS',L.A,2,'km²');A('panjang_sungai','panjang sungai utama',L.L,2,'km');A('kemiringan','kemiringan sungai utama',L.S,5,'m/m');A('cn','Curve Number rata-rata DAS kondisi normal',+($i('iCN')||{}).value,1);A('tc','waktu konsentrasi',L.tc,2,'jam');
  K('Hujan wilayah',typeof AW!=='undefined'&&AW?'dihitung dengan bobot luas pengaruh tiap titik GPM':'rata-rata biasa semua titik GPM, belum berbobot');if(L.sd)A('jumlah_subdas','jumlah sub-DAS pada model hidrograf',L.sd.n,0,'','subdas')});
 if(R.am&&R.am.length>=5)coba(()=>{bab.push('hujan');R_('iacwd','buishand','mann','soewarno','wmo','efron','triat');
  const gb=grubbs(R.years.map((y,i)=>[y,R.am[i]])),U=udTests(R.am,R.years),M=mrData(),pm=pmpFull(R.am);
  A('n_tahun','panjang seri hujan maksimum tahunan',R.am.length,0,'tahun');A('hujan_terbesar','hujan harian terbesar yang tercatat dalam seri',Math.max(...R.am),1,'mm');
  if(gb)K('Uji pencilan Grubbs-Beck',gb.up.length+gb.dn.length?'ada data di luar batas wajar':'tidak ada pencilan');
  if(U)K('Uji konsistensi, kecenderungan, stasioner, dan persistensi',U.okAll?'semua lolos':'tidak semua lolos; yang tidak lolos: '+U.rows.filter(r=>!r.ok).map(r=>r.u).join(', '));
  A('distribusi','distribusi terpilih untuk hujan rencana',ML[met]||met);
  if(M){const me=M.rows.find(r=>r.k===met);if(me)K('Distribusi terpilih pada uji Smirnov-Kolmogorov dan Chi-kuadrat',(me.uji?'lolos':'tidak lolos')+(me.sy.ok?'; syarat parameter statistik terpenuhi':'; syarat parameter statistik tidak terpenuhi'));
   if(M.rec.k===met)K('Alasan pemilihan',M.lv===2?'tidak ada distribusi yang lolos kedua uji; yang terpilih selisih peluang terbesarnya paling kecil':'selisih peluang terbesarnya paling kecil DI ANTARA distribusi yang lolos uji; distribusi yang tidak lolos bisa lebih dekat dengan data');else A('distribusi_saran','distribusi lain yang disarankan hasil pemilihan metode',M.rec.nm)}
  [2,10,25,50,100,1000].forEach(t=>{const i=R.T.indexOf(t);if(i>=0)A('hujan_'+t,`hujan harian rencana kala ulang ${n(t)} tahun`,pq(met,i),1,'mm')});
  if(pm)A('pmp','hujan maksimum boleh jadi (PMP) cara Hershfield',pm.pmp,1,'mm')});
 if(L&&L.uhS)coba(()=>{const Q=qAll(L)||[];if(!Q.length)return;bab.push('banjir');R_('nrcs04','nrcs07','snyder','nata','soemarto');if(document.querySelector('#crbox table'))R_('creager','btb22');
  // nama pola PSA-007 memuat kala ulang yang sedang ditampilkan ("T 100", "PMP"): dibuang agar draf tidak dianggap basi
  K('Pola hujan jam-jaman',((typeof tpPat==='function'&&tpPat(L.hy,L.Td)||{}).nm||'Mononobe dengan susunan Alternating Block').replace(/\((?:T [\d.,]+|PMP), /,'('));A('durasi','durasi hujan rencana yang dipakai',L.Td,0,'jam');
  // durasi kritis tidak dikirim: nilainya mengikuti kala ulang yang sedang ditampilkan, sehingga draf dianggap basi padahal hasil tetap
  K('Kehilangan air','metode SCS-CN');[['S','TpS'],['N','TpN'],['I','TpI'],['K','TpK']].forEach(([k,t])=>A('tp_'+nama(k),`waktu puncak HSS ${lab(k)}`,L[t],1,'jam'));
  Q.filter(q=>[2,25,100,1000,'PMF'].includes(q.T)).forEach(q=>HSS.forEach(([k])=>A((q.T==='PMF'?'pmf_':'q'+q.T+'_')+nama(k),q.T==='PMF'?`debit banjir maksimum boleh jadi (PMF) HSS ${lab(k)}`:`debit puncak kala ulang ${n(q.T)} tahun HSS ${lab(k)}`,q[k],q[k]<10?1:0,'m³/s')));
  const s=Q.find(q=>q.T===100);if(s){const u=HSS.map(([k])=>[k,s[k]]).filter(x=>isFinite(x[1])).sort((a,b)=>b[1]-a[1]);if(u.length>1){K('Urutan debit puncak antar-HSS dari terbesar ke terkecil',u.map(x=>lab(x[0])).join(', '));
   const t=u.map(x=>L[{S:'TpS',N:'TpN',I:'TpI',K:'TpK'}[x[0]]]);if(t.every(isFinite))K('Penyebab beda debit antar-HSS',t.every((v,i)=>!i||v>=t[i-1])?'HSS dengan waktu puncak lebih pendek memberi debit puncak lebih tinggi':'BUKAN waktu puncak (HSS yang lebih cepat memuncak tidak memberi debit lebih tinggi); perbedaan juga dipengaruhi bentuk kurva masing-masing HSS')}}
  K('Perhitungan hidrograf',L.sd?'per sub-DAS, lalu ditelusuri ke titik tinjau dengan metode Muskingum':'DAS utuh')});
 const e1=acara(),kal=!!(e1&&!e1.err&&e1.Q&&L&&L.uhS);
 if(kal)coba(()=>{const m=kvEval(e1,KV.cn??L.CN,KV.kt).mq;if(!m)return;bab.push('kalibrasi');R_('nash','moriasi');A('nse','NSE kejadian kalibrasi (satu berarti sempurna)',m.nse,3);A('pbias','PBIAS kejadian kalibrasi',m.pb,1,'%');K('HSS yang dikalibrasi',KVN[KV.hss]);K('Parameter',KV.cn!=null?'hasil kalibrasi':'masih parameter awal')});
 if(!bab.includes('kalibrasi'))K('Kalibrasi','belum ada debit atau muka air banjir tercatat, sehingga hidrograf belum dikalibrasi');
 if(typeof DA!=='undefined'&&DA.rep)coba(()=>{const M=daQ();if(!M.length)return;bab.push('andalan');R_(DA.mod==='nreca'?'sni6738':'mock','sni6738');
  K('Model neraca air',DA.mod==='nreca'?'NRECA':'F.J. Mock');K('Data iklim','perlu dicocokkan dengan stasiun klimatologi terdekat');A('keandalan','tingkat keandalan debit andalan (terlampaui dari waktu)',DA.q,0,'%');
  const q=BLN.map((_,i)=>daPct(M.filter(r=>r.mo===i).map(r=>r.Q),DA.q/100)),j=q.indexOf(Math.min(...q));A('andalan_terkecil',`debit andalan bulan terkecil, yaitu bulan ${BLN[j]}`,q[j],2,'m³/s')});
 bab.push('kesimpulan','abstrak','abstract');
 // butir daftar cek hanya konteks untuk AI; tidak ikut sidik karena bergantung pada kala ulang yang sedang ditampilkan
 const cek=coba(()=>window.HidroDaftarCek?HidroDaftarCek.butir().filter(b=>(b.s==='periksa'||b.s==='salah')&&!/^Statistik lanjutan/.test(b.t)).map(b=>b.t):[])||[];
 // hasil uji lanjutan ditulis lengkap agar tidak terlewat di pembahasan; tersedia bila sudah dihitung (jalan() menghitungnya dulu)
 coba(()=>{const U=window.HidroSL&&HidroSL.get(),mp=U&&!U.err&&HidroSL.IMAP[met],r=mp&&U.rows.find(x=>x.d===mp[0]&&x.e===mp[1]);if(U&&!U.err&&U.mg&&U.mg.m)cek.push('uji pencilan bawah berganda (MGBT) menandai beberapa hujan maksimum tahunan yang rendah; datanya tetap dipakai');if(r&&!r.ok)cek.unshift('distribusi terpilih TIDAK lolos uji lanjutan Anderson-Darling atau PPCC (kecocokan ekor sebaran), sehingga pilihan distribusi perlu ditinjau; wajib disebut di bab hujan, kesimpulan, dan abstrak')});
 return{F,bab:URUT.filter(k=>bab.includes(k)),pus:[...pus].filter(k=>RPREF[k]),cek}}
const lab=k=>k==='I'&&LAST?'ITB-'+LAST.itV:Object.fromEntries(HSS)[k],nama=k=>Object.fromEntries(HSS)[k].toLowerCase();
const das=()=>(PG.pl&&PG.pl.das)||'';
const sidik=X=>P.sidik(P.teksFakta(X.F)+'|'+das());
const PUS=()=>Object.fromEntries(Object.keys(RPREF).map(k=>[k,P.sitasi(RPREF[k])]).filter(x=>x[1]));
const pemeriksa=X=>({fakta:X.F,pustaka:PUS(),pustakaPenuh:RPREF,das:das()});

// ---------- dipakai laporan ----------
// null = laporan memakai kalimat pola; draf yang dibuat dari hasil lama tidak dipakai
function siap(){if(!D||D.pakai===0||!Object.values(D.bab).some(t=>t.trim())||kosong())return null;const X=coba(fakta);if(!X||sidik(X)!==D.sig)return null;
 const S=PUS(),balik=Object.fromEntries(Object.entries(S).map(([k,c])=>[c,k])),pakai=new Set();
 // "(Chow dkk., 1988; WMO, 2009)" → fn([kunci,…]); kurung lain dibiarkan
 const sit=(t,fn)=>t.replace(/\(([^()]*\d{4}[a-z]?)\)/g,(m,x)=>{const k=x.split(';').map(y=>balik[y.trim()]);return k.every(Boolean)?fn(k,m):m});
 const par=k=>String(D.bab[k]||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
 URUT.forEach(k=>par(k).forEach(t=>sit(t,(a,m)=>{a.forEach(x=>pakai.add(x));return m})));
 const nilai=k=>{const x=X.F.find(y=>y.k===k);return x?x.v:null};
 return{jurnal:k=>par(k).map(t=>sit(t,a=>a.map(x=>'⟦'+x+'⟧').join('')).replace(/m³\/s/g,k==='abstract'?'m³/s':'m³/dt')),laporan:par,rujukan:[...pakai],model:D.model,
  // kesimpulan AI dianggap lengkap bila memuat distribusi, hujan 100 tahun, PMP, debit 100 tahun keempat HSS, dan PMF
  lengkap:(()=>{const t=par('kesimpulan').join(' ');return['distribusi','hujan_100','pmp',...HSS.flatMap(([k])=>['q100_'+nama(k),'pmf_'+nama(k)])].every(k=>{const v=nilai(k);return v==null||t.includes(v)})})(),
  pernyataan:`Kalimat pendahuluan, pembahasan, dan kesimpulan disusun dengan bantuan AI (${String(D.model).replace(/ · .*/,'')}); semua angka berasal dari hasil perhitungan, bukan dari AI.`}}

// bab yang belum punya tulisan AI: naskahnya masih memakai kalimat bawaan
const kurang=X=>X.bab.filter(k=>!String(D.bab[k]||'').trim());
const daftarBab=a=>a.map(k=>`<span>${JUDUL[k]}</span>`).join(', ');
// keterangan di layar pratinjau, supaya jelas naskah yang dibuka memakai AI atau tidak
function keterangan(T){if(!D)return T('Naskah ini belum memakai narasi AI.');if(D.pakai===0)return T('Narasi AI tidak dipakai di laporan.');if(!siap())return T('Narasi AI belum ikut karena hasil analisa berubah. Ketuk Susun ulang di kartu Naskah artikel.');
 const X=fakta(),n=kurang(X).length;return T('Narasi AI dipakai di {n} dari {m} bab.',{n:X.bab.length-n,m:X.bab.length})}

// ---------- pilihan model ----------
// '' = otomatis (urutan server, pindah ke cadangan bila gagal); selain itu hanya model tersebut yang dipakai
const MODEL={'':'Otomatis',gemini:'Gemini',hostlinku:'DeepSeek','workers-ai':'Gemma',claude:'Haiku'},KUNCI_MODEL='hn-narasi-model';
let pilih='';try{const x=localStorage.getItem(KUNCI_MODEL);if(x&&MODEL[x])pilih=x}catch(_){}
function sebabGagal(p,r){const m=MODEL[p];if(p==='claude'&&/kunci kosong|\b40[123]\b/.test(r))return/402/.test(r)?'Saldo Haiku sedang habis. Pilih model lain.':'Haiku belum diaktifkan. Pilih model lain.';return p!=='claude'&&/\b(402|429)\b|quota|neuron|3036/i.test(r)?`Jatah gratis ${m} sedang habis. Coba lagi nanti atau pilih model lain.`:/\b(429|5\d\d)\b|batas tunggu/.test(r)?`${m} sedang sibuk atau tidak menjawab. Coba lagi sebentar atau pilih model lain.`:`${m} tidak bisa dipakai saat ini. Pilih model lain.`}

// ---------- panggilan server ----------
async function minta(X,sesudah,saatTeks,saatPindah){const A=window.HidroAsisten,C=window.HidroCloud,u=C&&C.user&&C.user();
 if(!A||!A.aktif())throw new Error('AI belum tersedia. Laporan tetap memakai kalimat yang ada.');if(!u)throw new Error('Masuk ke akun dulu untuk memakai AI.');
 henti=new AbortController();
 // server mengirim tanda hidup tiap 5 detik: diam 30 detik = sambungan putus; keseluruhan paling lama 6 menit
 let t=0,putus=false,ke=0;const jaga=ms=>{clearTimeout(t);t=setTimeout(()=>{putus=true;if(henti)henti.abort()},ms)},habis=setTimeout(()=>henti&&henti.abort(),360000);jaga(45000);
 try{const tok=await u.getIdToken();
  const pustaka=X.pus.map(k=>k+': '+P.sitasi(RPREF[k])+', '+(String(RPREF[k]).split(/\(\d{4}[a-z]?\)\.\s*/)[1]||'').replace(/\*/g,'').split('. ')[0].slice(0,90)).join('\n');
  const f=P.teksFakta(X.F)+(X.cek.length?'\n- Butir pemeriksaan mutu yang masih perlu perhatian: '+X.cek.join('; '):'\n- Pemeriksaan mutu: tidak ada butir yang perlu perhatian');
  const res=await fetch(A.server()+'/narasi',{method:'POST',signal:henti.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({bab:X.bab,fakta:f,pustaka,...(pilih?{penyedia:pilih}:{sesudah})})});
  if(res.status===429)throw new Error('Kuota harian Anda sudah habis. Coba lagi besok.');
  if(!res.ok||!res.body||!/event-stream/.test(res.headers.get('Content-Type')||''))throw new Error('AI sedang tidak bisa dihubungi. Laporan tetap memakai kalimat yang ada.');
  const rd=res.body.getReader(),dek=new TextDecoder();let sisa='',teks='',akhir=null;
  for(;;){const {value,done}=await rd.read();jaga(30000);sisa+=done?dek.decode():dek.decode(value,{stream:true});const blok=sisa.split('\n\n');sisa=done?'':blok.pop();
   for(const b of blok){const m=b.match(/^data:\s?(.*)$/m);let d=null;if(m)try{d=JSON.parse(m[1])}catch(_){}if(!d)continue;
    if(d.ulang)teks='';if(d.proses&&ke++)saatPindah();if(d.t)teks+=d.t;if(d.galat){const r=Array.isArray(d.rinci)?d.rinci.join('; ').slice(0,300):'';throw Object.assign(new Error(pilih?sebabGagal(pilih,r):d.galat),{rinci:r})};if(d.selesai)akhir=d;if(d.t||d.ulang)saatTeks(teks)}
   if(done||akhir)break}
  if(!akhir)throw new Error('AI berhenti sebelum selesai. Coba lagi.');
  if(pilih&&akhir.penyedia!==pilih)throw new Error(sebabGagal(pilih,''));
  return{teks,model:akhir.model||'AI',penyedia:akhir.penyedia||''}}
 catch(e){if(e&&e.name==='AbortError')throw new Error(putus?'Sambungan internet terputus saat AI bekerja. Coba lagi, dan biarkan aplikasi tetap terbuka.':'AI terlalu lama menjawab. Coba lagi sebentar.');if(e instanceof TypeError)throw new Error('AI sedang tidak bisa dihubungi. Laporan tetap memakai kalimat yang ada.');throw e}
 finally{clearTimeout(t);clearTimeout(habis);henti=null}}

// lengkapi = true: hanya bab yang belum berisi yang diminta, tulisan yang sudah ada tetap
async function jalan(lengkapi){if(sibuk)return;if(kosong()){kabar('Impor data hujan dulu di tab 1.',1);return}
 sibuk=true;maju={p:null,t0:Date.now()};kabar('AI sedang membaca ringkasan hasil…');gambar();const jam=setInterval(putar,1000),s0=$i('nrpr');
 // tombol "Tulis ulang" ada di bawah draf: bawa kemajuan ke layar
 if(s0){const r=s0.getBoundingClientRect();if(r.top<90||r.bottom>innerHeight-130)s0.scrollIntoView({block:'center'})}
 try{if(window.HidroSL)await HidroSL.siapTahap();const X=fakta(),sig=sidik(X),dasar=lengkapi&&D&&D.sig===sig?D:null,bab={...(dasar&&dasar.bab)},tolak=[...(dasar?dasar.tolak:[])],model=dasar?[dasar.model]:[];let penyedia=dasar?dasar.penyedia:'';
  const sisa=()=>X.bab.filter(k=>!String(bab[k]||'').trim());
  const tulis=async(minta_,sesudah)=>{const Y={...X,bab:minta_},n=X.bab.length-minta_.length;
   const J=await minta(Y,sesudah,t=>{const m=P.kemajuan(t,Y.bab);maju.p=m.ke?Math.min(99,Math.round((100*n+m.persen*minta_.length)/X.bab.length)):n?Math.round(100*n/X.bab.length):null;kabar(m.ke?`AI sedang menulis bab ${n+m.ke} dari ${X.bab.length}…`:'AI sedang membaca ringkasan hasil…');putar()},()=>{if(!n)maju.p=null;kabar('Model pertama tidak menjawab, mencoba model lain…');putar()});
   const H=P.susun(J.teks,Y.bab,pemeriksa(X));Object.assign(bab,H.bab);tolak.push(...H.tolak);if(Object.keys(H.bab).length&&!model.includes(J.model))model.push(J.model);penyedia=J.penyedia};
  await tulis(sisa(),lengkapi||!D?undefined:D.penyedia);
  // jawaban bisa berhenti di tengah atau satu bab ditolak seluruhnya: bab itu diminta sekali lagi, gagal pun tulisan pertama tetap dipakai
  if(!lengkapi&&Object.keys(bab).length&&sisa().length)try{await tulis(sisa())}catch(e){console.warn('narasi',e)}
  if(!Object.keys(bab).some(k=>!dasar||!dasar.bab[k]))throw new Error('Tulisan AI tidak lolos pemeriksaan. Coba lagi, atau pakai kalimat yang ada.');
  if(sidik(fakta())!==sig)throw new Error('Hasil analisa berubah saat AI menulis. Susun sekali lagi.');
  LAMA=D;D={v:1,bab,tolak:tolak.slice(-20).map(x=>({bab:x.bab,kal:x.kal.slice(0,400),sebab:x.sebab.slice(0,4)})),model:model.join(' + '),penyedia,sig,pakai:1};simpan();kabar('')}
 catch(e){kabar(e.message,1,e.rinci)}
 finally{clearInterval(jam);sibuk=false;maju=null;gambar()}}

// ---------- simpan ----------
function simpan(){const h=$i('nrdata');if(h){h.value=D?JSON.stringify(D):'';h.dispatchEvent(new Event('input',{bubbles:true}))}RC.dirty=true}
// isi simpanan bisa berasal dari pekerjaan bersama: hanya bentuk yang dikenal yang dibaca
function baca(s){try{const o=JSON.parse(s||'null');if(!o||typeof o!=='object'||!o.bab)return null;const bab={};URUT.forEach(k=>{if(typeof o.bab[k]==='string')bab[k]=o.bab[k].slice(0,8000)});
  const tolak=(Array.isArray(o.tolak)?o.tolak:[]).slice(0,20).filter(x=>x&&JUDUL[x.bab]&&typeof x.kal==='string'&&Array.isArray(x.sebab)).map(x=>({bab:x.bab,kal:x.kal.slice(0,400),sebab:x.sebab.filter(Array.isArray).slice(0,4).map(y=>[String(y[0]),String(y[1])])}));
  return{v:1,bab,tolak,model:String(o.model||'AI').slice(0,120),penyedia:String(o.penyedia||'').slice(0,20),sig:String(o.sig||''),pakai:o.pakai===0?0:1}}catch(_){return null}}

// ---------- tampilan ----------
const SEBAB={angka:'angka di luar hasil',rujukan:'rujukan di luar daftar pustaka',tempat:'nama tempat tidak dikenal',penanda:'penanda tidak dikenal',terpotong:'kalimat terpotong',ganda:'nilai yang sama ditulis dua kali'};
const sebab=a=>a.map(([k,v])=>`<span>${SEBAB[k]||SEBAB.angka}</span>${k==='terpotong'?'':`: <b class="notr">${esc(v)}</b>`}`).join('; ');
function tandai(k,X){const e=document.querySelector(`#nrbox .nrt[name="nr-${k}"]`),w=e&&e.parentElement.querySelector('.nrw');if(!w)return;const m=new Map(P.tinjau(D.bab[k],{...pemeriksa(X),en:k==='abstract'}).map(x=>[x.join('|'),x])),a=[...m.values()].slice(0,5);
 w.hidden=!a.length;w.innerHTML=a.length?`<span>Periksa lagi:</span> ${sebab(a)}`:''}
// belum ada tulisan: waktu tunggu (m:dd) dan garis berjalan; sesudahnya persentase bab yang sudah ditulis
function putar(){const b=$i('nrpr');if(!b||!maju)return;const p=maju.p,d=Math.floor((Date.now()-maju.t0)/1000),g=b.querySelector('.nrbar');
 b.querySelector('.nrpc').textContent=p==null?`${Math.floor(d/60)}:${String(d%60).padStart(2,'0')}`:p+'%';g.classList.toggle('nrtg',p==null);g.firstChild.style.width=p==null?'':p+'%';
 if(p==null)g.removeAttribute('aria-valuenow');else g.setAttribute('aria-valuenow',p)}
function kabar(t,g,r){kabarTeks=t;galat=!!g;rinci=r||'';const s=$i('nrst');if(s){s.textContent=t;s.className='sm mt'+(g?' nrg':'')}}
const TOMBOL=(k,t,p)=>`<button type="button" class="btn${p?' pri':''}" data-nr="${k}"${sibuk?' disabled':''}>${t}</button>`;
const pilihan=()=>`<div class="nrm" role="group" aria-label="Model AI"><span class="sm">Model AI</span>${Object.keys(MODEL).map(k=>`<button type="button" class="btn${k?' notr':''}" data-nrm="${k}" aria-pressed="${k===pilih}"${sibuk?' disabled':''}>${MODEL[k]}</button>`).join('')}</div>`;
function isiBox(){const nB=D?Object.keys(D.bab).length:0;
 return `${D?'':pilihan()}<div class="nrh">${D?'':TOMBOL('susun','Susun narasi dengan AI')}</div><div id="nrpr"${sibuk?' class="nrjl"':''}>${sibuk?'<i class="nrsp" aria-hidden="true"></i>':''}<div class="sm mt${galat?' nrg':''}" id="nrst" aria-live="polite">${esc(kabarTeks)}</div>${sibuk?'<b class="nrpc notr"></b><div class="nrbar nrtg" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Kemajuan penulisan AI"><i></i></div><div class="sm nrbk">Biarkan aplikasi tetap terbuka sampai selesai.</div>':''}</div>${rinci?`<div class="sm notr">${esc(rinci)}</div>`:''}
 ${D?`<div id="nrbasi"></div>
 ${lip('nrdraf','Baca atau ubah narasi',`${URUT.filter(k=>D.bab[k]!=null).map(k=>`<div class="fld nrf"><label>${JUDUL[k]}</label><textarea class="nrt notr" aria-label="${JUDUL[k]}" name="nr-${k}" rows="7">${esc(D.bab[k])}</textarea><div class="w nrw" hidden></div></div>`).join('')}
 ${D.tolak.length?`<details class="nrc nrtol"><summary>Kalimat yang ditolak: ${D.tolak.length}</summary><div><ul>${D.tolak.map(x=>`<li><span class="notr">${esc(x.kal)}</span><br><small>${sebab(x.sebab)}</small></li>`).join('')}</ul></div></details>`:''}
 <label class="ck mt"><input type="checkbox" class="nrpakai"${D.pakai===0?'':' checked'}> <span>Pakai narasi AI di naskah artikel dan laporan</span></label>
 <div class="nrh mt">${LAMA?TOMBOL('lama','Kembalikan draf sebelumnya'):''}${TOMBOL('hapus','Hapus draf')}</div><div class="sm mt"><span>Ditulis oleh</span> <span class="notr">${esc(D.model)}</span></div>`)}
 <div class="mt">${pilihan()}<div class="nrh">${TOMBOL('susun',pilih?'Tulis ulang':'Tulis ulang dengan model lain')}</div></div>`
 :'<div class="sm">Yang dikirim ke AI hanya ringkasan angka hasil, tanpa nama Pekerjaan, nama DAS, dan data harian.</div>'}`}
// tab 11 digambar ulang tiap hasil berubah (renderExp), jadi kotak ini bagian dari rpCard() dan isinya diambil dari D
function kartu(){setTimeout(segar,0);return `<div id="nrbox"><input type="hidden" id="nrdata" value="${esc(D?JSON.stringify(D):'')}"><div id="nrisi">${isiBox()}</div></div>`}
function gambar(){const b=$i('nrisi');if(!b)return;isiUlang(b,isiBox());putar();segar()}
// status terhadap hasil terbaru: dijalankan saat tab 11 dibuka
function segar(){const X=D&&!kosong()?coba(fakta):null,basi=!!(D&&(!X||sidik(X)!==D.sig)),b=$i('nrbasi'),kr=X&&!basi?kurang(X):[];
 if(b)b.innerHTML=basi?`<div class="w mt"><span>Hasil analisa berubah sejak draf ini disusun, jadi draf tidak dipakai di laporan.</span><div class="nrh mt">${TOMBOL('susun','Susun ulang')}${X?TOMBOL('tetap','Tetap pakai draf ini'):''}</div></div>`
  :D.pakai===0?`<p class="sm">Narasi AI tidak dipakai di laporan.</p><div class="nrh">${TOMBOL('lihat','Terapkan narasi AI ke pratinjau',1)}</div>`:`<p class="nrok">${kr.length?`Narasi AI dipakai di ${X.bab.length-kr.length} dari ${X.bab.length} bab.`:'Narasi AI sudah masuk ke naskah artikel dan laporan.'}</p>${kr.length?`<p class="sm"><span>Masih kalimat bawaan:</span> ${daftarBab(kr)}</p>`:''}<p class="sm">Baca dan ubah seperlunya; AI bisa keliru menafsirkan hasil.</p><div class="nrh">${TOMBOL('lihat','Terapkan narasi AI ke pratinjau',1)}${kr.length?TOMBOL('lengkapi','Lengkapi dengan AI'):''}</div>`;
 if(X)URUT.forEach(k=>{if(D.bab[k]!=null)tandai(k,X)});
 const l=$i('nrlap');if(l)l.textContent=D&&D.pakai!==0&&!basi?'Narasi AI dari Naskah artikel ikut dipakai di laporan ini.':''}
document.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('[data-nrm]');if(!m||sibuk)return;pilih=m.dataset.nrm;try{localStorage.setItem(KUNCI_MODEL,pilih)}catch(_){}
 // draf yang sedang dibuka tetap terbuka: hanya tombolnya yang diperbarui
 document.querySelectorAll('[data-nrm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.nrm===pilih));const u=document.querySelector('.nrm+.nrh [data-nr="susun"]');if(D&&u)u.textContent=pilih?'Tulis ulang':'Tulis ulang dengan model lain'});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-nr]');if(!t||sibuk)return;const k=t.dataset.nr;
 if(k==='susun')jalan();else if(k==='lengkapi')jalan(true);else if(k==='lama'){const x=D;D=LAMA;LAMA=x;simpan();gambar()}else if(k==='hapus'){LAMA=D;D=null;simpan();kabar('');gambar()}
 else if(k==='lihat'){if(D&&D.pakai===0){D.pakai=1;simpan();const c=document.querySelector('.nrpakai');if(c)c.checked=true;segar()}const b=document.querySelector('#rpcard [data-rp="prev"]');if(b)b.click()}
 else if(k==='tetap'){D.sig=sidik(fakta());simpan();segar()}});
let jd=0;
document.addEventListener('input',e=>{const t=e.target;if(!t.classList||!t.classList.contains('nrt')||!D)return;const k=t.name.slice(3);D.bab[k]=t.value;simpan();clearTimeout(jd);jd=setTimeout(()=>{const X=coba(fakta);if(X&&D)tandai(k,X)},500)});
document.addEventListener('change',e=>{const t=e.target;if(t.classList&&t.classList.contains('nrpakai')&&D){D.pakai=t.checked?1:0;simpan();segar()}
 else if(t.id==='nrdata'){D=baca(t.value);LAMA=null;gambar()}});
(function(){const st=document.createElement('style');st.textContent=`#nrbox{margin-top:14px;padding-top:12px;border-top:1px solid var(--bd)}.nrh{display:flex;gap:8px;flex-wrap:wrap}.nrh .btn{min-height:44px}
.nrm{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.nrm>span{flex:0 0 100%}.nrm .btn{min-height:44px}.nrm .btn[aria-pressed="true"]{border-color:var(--c1);box-shadow:inset 0 0 0 1px var(--c1);color:var(--c1);font-weight:700}
#nrst:empty,#nrlap:empty{display:none}.nrg{color:var(--err)}.nrok{margin:12px 0 8px;font-weight:600}.nrf{margin-top:10px}.nrf textarea{width:100%;box-sizing:border-box;font:inherit;line-height:1.5;padding:9px 12px;resize:vertical}.nrw{margin-top:6px}.nrtol li{margin-bottom:8px}#nrbox .ck{min-height:44px;display:flex;align-items:center;gap:8px}
.nrjl{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:12px 0}.nrjl #nrst{flex:1;min-width:0;margin:0;color:var(--tx)}.nrbk{flex:0 0 100%}.nrpc{font-variant-numeric:tabular-nums}
.nrsp{width:20px;height:20px;border-radius:50%;border:2.5px solid var(--bd);border-top-color:var(--c1);animation:hsp 1s linear infinite}
.nrbar{flex:0 0 100%;height:8px;border-radius:4px;background:var(--bd);overflow:hidden}.nrbar i{display:block;height:100%;width:0;border-radius:4px;background:var(--c1);transition:width .4s}.nrtg i{width:30%;animation:nrjln 1.6s ease-in-out infinite alternate}
@keyframes nrjln{to{margin-left:70%}}@media (prefers-reduced-motion:reduce){.nrsp{animation-duration:2.4s}.nrtg i{animation:none}}`;document.head.appendChild(st);
 const st0=$i('rpst');if(st0&&!$i('nrbox'))st0.insertAdjacentHTML('afterend',kartu());
 const p3=$i('p3');let buka=!p3.classList.contains('hid');new MutationObserver(()=>{const b=!p3.classList.contains('hid');if(b&&!buka)segar();buka=b}).observe(p3,{attributes:true,attributeFilter:['class']})})();
window.HidroNarasi={siap,keterangan,fakta,segar,kartu};
})();
