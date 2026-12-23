// Uji narasi AI laporan: pemeriksa kalimat (angka, rujukan, tempat), privasi data yang dikirim, draf masuk ke naskah artikel dan laporan,
// draf basi tidak dipakai, simpan-pulihkan, AI tidak tersedia, HP 360 px, laptop, 4 bahasa. Server AI ditiru, tanpa internet.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_narasi.js [folder tangkapan]
const {chromium}=require('playwright'),P=require('../../www/js/narasi-periksa.js'),OUT=process.argv[2]||'';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ok=0,gagal=0;
const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,900))};

console.log('1. Pemeriksa kalimat');
{const o={das:'DAS Contoh 3',fakta:[{k:'hujan_100',l:'hujan rencana kala ulang 100 tahun',v:'1.190,8',u:'mm'},{k:'luas',l:'luas DAS',v:'451,26',u:'km²'},{k:'q100_scs',l:'debit puncak',v:'1.567',u:'m³/s'},{k:'selisih',l:'selisih',v:'10,4',u:'%'}],
  pustaka:{chow:'Chow dkk., 1988',wmo:'World Meteorological Organization, 2009',sni2415:'Badan Standardisasi Nasional, 2016'},pustakaPenuh:{a:'SNI 2415:2016 Tata cara'}};
 const t=s=>P.periksa(P.isi(s,o),o),aman=s=>!t(s).length;
 cek('penanda diisi angka hasil beserta satuannya, satuan ganda dibuang',P.isi('Hujan {hujan_100} mm, luas {LUAS} km², debit {q100_scs} m³/s, selisih {selisih}%.',o)==='Hujan 1.190,8 mm, luas 451,26 km², debit 1.567 m³/s, selisih 10,4%.',P.isi('Hujan {hujan_100} mm, luas {LUAS} km², debit {q100_scs} m³/s, selisih {selisih}%.',o));
 cek('nama DAS diisi di HP dan angkanya tidak dianggap angka asing',P.isi('Di DAS {das} hujan turun.',o)==='Di DAS Contoh 3 hujan turun.'&&aman('Di {das} hujan turun.'));
 {const o2={...o,fakta:[...o.fakta,{k:'stasiun',l:'jumlah',v:'2',b:'stasiun'},{k:'n_sub',l:'jumlah',v:'22',b:'subdas'}]},i=(s,en)=>P.isi(s,{...o2,en}),a=[i('Stasiun hanya tersedia {stasiun}.'),i('Ada {stasiun} stasiun dan {n_sub} sub-DAS.'),i('Aliran melalui {n_sub} menuju titik tinjau.'),i('Data from {stasiun} were used.',true),i('Data from {stasiun} ground stations in {n_sub} sub-basins.',true)];
  cek('benda yang lupa ditulis sesudah jumlah ditambahkan, yang sudah ada tidak digandakan',a.join('|')==='Stasiun hanya tersedia 2 stasiun.|Ada 2 stasiun dan 22 sub-DAS.|Aliran melalui 22 sub-DAS menuju titik tinjau.|Data from 2 stations were used.|Data from 2 ground stations in 22 sub-basins.',a);
  const k=s=>P.susun('### hujan\n'+s,['hujan'],o),b=[k('Seri ini lolos uji [[chow], [wmo]].'),k('Seri ini lolos uji [[chow, wmo]].'),k('Seri ini lolos uji [[chow].'),k('Seri ini lolos uji [[chow], [smith]].')];
  const g=k('Luasnya {luas} di {das}, bagian dari {das}. Nilai {hujan_100} sebesar {hujan_100}.');cek('penanda dipakai sebagai nama besaran ("nilai X sebesar X") ditolak; nama DAS boleh berulang',/^Luasnya/.test(g.bab.hujan)&&!/Nilai/.test(g.bab.hujan)&&g.tolak.length===1&&g.tolak[0].sebab[0].join()==='ganda,1.190,8 mm',g);
  cek('dua kunci dalam satu kurung dibaca; kurung rusak atau kunci asing ditolak, tidak pernah masuk naskah',b.slice(0,2).every(x=>x.bab.hujan==='Seri ini lolos uji (Chow dkk., 1988; World Meteorological Organization, 2009).')&&b.slice(2).every(x=>!x.bab.hujan&&x.tolak.length===1),b)}
 cek('rujukan berurutan digabung',P.isi('Rumus umum dipakai [[chow]][[wmo]].',o)==='Rumus umum dipakai (Chow dkk., 1988; World Meteorological Organization, 2009).');
 cek('kalimat yang benar diterima',aman('Hujan kala ulang 100 tahun sebesar {hujan_100} [[chow]].')&&aman('Angka 1.190,8 mm sesuai SNI 2415:2016.')&&aman('Lengkapi [data perlu dilengkapi].'));
 const T={'angka yang tidak ada di hasil':'Debitnya 1.568 m³/s.','angka dibulatkan sendiri':'Hujan sekitar 1.190 mm.','persentase buatan':'Naik 35%.','angka sebagai kata':'Debitnya dua kali lebih besar.','ratusan':'Hujan mencapai ratusan milimeter.','satuan persen dengan kata':'Selisihnya sekian persen.','kunci rujukan tidak dikenal':'Metode umum [[smith]].','rujukan karangan':'Hal ini terbukti (Susanto, 2019).','rujukan karangan dalam kalimat':'Menurut Wijaya dkk. (2020), hujan meningkat.','tautan':'Lihat https://contoh.id saja.','penanda tidak dikenal':'Nilainya {volume}.','nama tempat':'DAS ini berada di Kabupaten Buru.'};
 for(const k in T)cek('ditolak: '+k,!aman(T[k]),t(T[k]));
 cek('angka gaya Inggris disamakan nilainya',P.baku('201.3')==='201.3'&&P.baku('1.031,2')==='1031.2'&&P.baku('1.567')==='1567'&&P.baku('0,5.')==='0.5');
 const H=P.susun('Baik, berikut narasinya 99.\n### pendahuluan\nKalimat **pertama** aman. Debitnya 777 m³/s. Kalimat ketiga menurut Chow dkk. dipakai umum.\n\n- Paragraf kedua.\n## Kesimpulan\nHujan {hujan_100}. Kalimat terpotong di teng',['pendahuluan','kesimpulan'],o);
 cek('jawaban dibagi per bab; kalimat salah dan terpotong dibuang, sisanya utuh',H.bab.pendahuluan==='Kalimat pertama aman. Kalimat ketiga menurut Chow dkk. dipakai umum.\n\nParagraf kedua.'&&H.bab.kesimpulan==='Hujan 1.190,8 mm.'&&H.tolak.length===2,H);
 {const x=P.susun('**Pendahuluan**\nSatu kalimat.\n2. Hujan rencana:\nDua kalimat.\nKesimpulan\nTiga kalimat.',['pendahuluan','hujan','kesimpulan'],o).bab;cek('judul bab tanpa tanda # tetap dikenali',x.pendahuluan==='Satu kalimat.'&&x.hujan==='Dua kalimat.'&&x.kesimpulan==='Tiga kalimat.',x)}
 {const x=P.susun('### hujan\nHujan turun di {das}. [[chow]][[wmo]] Curahnya {hujan_100}. [[chow]] Luasnya {luas}. [[chow]]',['hujan'],o);cek('rujukan sesudah titik dipindah ke kalimatnya; kalimat berisi hujan atau debit hasil tanpa rujukan',x.bab.hujan==='Hujan turun di DAS Contoh 3 (Chow dkk., 1988; World Meteorological Organization, 2009). Curahnya 1.190,8 mm. Luasnya 451,26 km² (Chow dkk., 1988).',x)}
 {const b=['pendahuluan','hujan','banjir','kesimpulan'],m=t=>{const x=P.kemajuan(t,b);return x.ke+':'+x.persen},t='### pendahuluan\n'+'a'.repeat(338)+'\n### hujan\n'+'b'.repeat(2000)+'\n### banjir\nx\n### kesimpulan\n'+'c'.repeat(3000);let lalu=0,naik=true;for(let i=0;i<=t.length;i+=7){const p=P.kemajuan(t.slice(0,i),b).persen;if(p<lalu)naik=false;lalu=p}
  cek('persentase: 0 sebelum menulis, naik terus, tidak menyentuh 100 sebelum selesai',m('')==='0:0'&&m('Baik, saya mulai')==='0:0'&&m('### pendahuluan\n'+'a'.repeat(338))==='1:13'&&naik&&lalu===99,[m(''),m('### pendahuluan\n'+'a'.repeat(338)),naik,lalu])}
 {const e={...o,en:true},E=s=>P.periksa(P.isi(s,e),e);
  cek('abstract Inggris: angka benar diterima, angka asing, kata bilangan, dan nama tempat ditolak',!E('Rainfall of {hujan_100} over {luas} gave 1,567 m³/s in the {das}.').length&&P.isi('{hujan_100}, {selisih}',e)==='1,190.8 mm, 10.4%'&&['It is 1,568 m³/s.','It is 1.567 m³/s.','It doubled.','It is in Buru Regency.','See (Smith, 2019).'].every(x=>E(x).length),[E('Rainfall of {hujan_100} over {luas} gave 1,567 m³/s in the {das}.')])}
 cek('sitasi dibentuk dari daftar pustaka',P.sitasi('Efron, B., & Tibshirani, R. J. (1993). *An*.')==='Efron dan Tibshirani, 1993'&&P.sitasi('Triatmodjo, B. (2008). *Hidrologi*.')==='Triatmodjo, 2008'&&P.sitasi('Soewarno. (1995). *H*.')==='Soewarno, 1995'&&P.sitasi('Chow, V. T., Maidment, D. R., & Mays, L. W. (1988). *A*.')==='Chow dkk., 1988')}

const JAWAB=`### pendahuluan
Banjir rencana di {das} dihitung dari hujan satelit pada {titik_gpm} titik grid [[huff19]]. Penelitian ini memakai data tahun {tahun_awal} sampai {tahun_akhir}. Penduduknya berjumlah 12.345 jiwa.
### koreksi
Hujan satelit lebih kecil daripada stasiun dengan selisih {selisih_gpm} [[gupta]].
### wilayah
Luas DAS adalah {luas} km² dan waktu konsentrasinya {tc}.
### hujan
Distribusi {distribusi} dipakai karena lolos uji kecocokan [[soewarno]].
### banjir
Debit puncak kala ulang 100 tahun menurut HSS SCS sebesar {q100_scs} dan menurut Snyder {q100_snyder} [[snyder]].
### andalan
Debit andalan terkecil sebesar {andalan_terkecil} perlu diperhatikan [[mock]].
### kesimpulan
Distribusi {distribusi} memberi hujan {hujan_100} dan PMP {pmp}. Debitnya {q100_scs}, {q100_snyder}, {q100_itb}, dan {q100_nakayasu}. PMF sebesar {pmf_scs}, {pmf_snyder}, {pmf_itb}, dan {pmf_nakayasu}. Mutu analisis cukup untuk kajian awal (Susanto, 2019).
### abstrak
Banjir rencana {das} dihitung dari hujan satelit [[huff19]]. Hujan 100 tahun sebesar {hujan_100} dan debit puncaknya {q100_scs}.
### abstract
Design floods in the {das} were estimated from satellite rainfall over {n_tahun}. The 100-year design rainfall is {hujan_100} mm and the peak discharge is {q100_scs}. The runoff was twice the baseline. The area covers 77.7 km².
`;
const sse=(t,p='gemini')=>t.match(/[\s\S]{1,60}/g).map(x=>`data: ${JSON.stringify({t:x})}\n\n`).join('')+`data: ${JSON.stringify({selesai:true,model:p==='gemini'?'Gemini 3.8 Flash':'DeepSeek V4.1 Flash',penyedia:p})}\n\n`;
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(o={},bhs='id',meta)=>{const c=await br.newContext({viewport:{width:1300,height:900},...o}),S={req:[],mode:'ok'};
  await c.route(/^https?:\/\/(?!127)/,async r=>{if(!/tiruan\.example/.test(r.request().url()))return r.abort();S.req.push({url:r.request().url(),h:r.request().headers(),b:JSON.parse(r.request().postData()||'{}')});
   if(S.mode==='404')return r.fulfill({status:404,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{}'});if(S.mode==='mati')return r.abort();
   await sleep(S.tunda||0);r.fulfill({contentType:'text/event-stream',headers:{'Access-Control-Allow-Origin':'*'},body:S.mode==='haiku'?'data: '+JSON.stringify({galat:'Asisten sedang tidak bisa dihubungi.',rinci:S.rinci})+'\n\n':S.mode==='galat'?'data: {"proses":"gemini"}\n\ndata: {"detak":1}\n\ndata: {"proses":"hostlinku"}\n\ndata: {"galat":"Asisten sedang tidak bisa dihubungi.","rinci":["gemini: Gemini 429","hostlinku: batas tunggu"]}\n\n':(S.mode==='potong'&&S.req.length%2)||S.mode==='potong2'?sse(JAWAB.split('### kesimpulan')[0].replace(/### pendahuluan[^#]*/,'')):S.mode==='buruk'?sse('### hujan\nNilainya 999 mm.'):sse(JAWAB,S.req[S.req.length-1].b.penyedia==='gemini'||S.req.length<2?'gemini':'hostlinku')})});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route('**/js/asisten-config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.HIDRO_ASISTEN={server:'https://tiruan.example',uji:true};"}));
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t))},bhs);
  const pg=await c.newPage();pg.S=S;pg.on('pageerror',e=>err.push(e.message));
  pg.siap=async()=>{await pg.waitForFunction(k=>typeof LAST!=='undefined'&&(k||LAST)&&window.HidroNarasi&&window.HidroProyek&&!/booting|restoring/.test(document.documentElement.className)&&!document.getElementById('skel'),!!meta,{timeout:120000});await sleep(2500)};
  pg.masuk=()=>pg.evaluate(()=>{window.HidroCloud=Object.assign(window.HidroCloud||{},{user:()=>({getIdToken:async()=>'tok'})})});
  pg.tab11=()=>pg.evaluate(async()=>{tab(3);await jeda(500);const c=document.getElementById('rpcard'),b=c.querySelector(':scope>h2');if(c.classList.contains('tutup')||!document.getElementById('nrbox').checkVisibility())b.click();await jeda(600)});
  pg.susun=async()=>{await pg.evaluate(()=>document.querySelector('#nrbox [data-nr="susun"]').click());await pg.waitForFunction(()=>!document.querySelector('#nrbox [data-nr="susun"]')?.disabled,null,{timeout:30000});await sleep(300)};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.siap();
  if(meta){await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(m=>{HidroProyek.create({name:'Rahasia Pekerjaan X',meta:m})},meta)]);await sleep(1500);await pg.siap()}
  await pg.masuk();return pg};
 const laporan=pg=>pg.evaluate(async()=>{document.querySelectorAll('.card').forEach(c=>{delete c.__st;delete c.__hg});/* penanda sekali-pakai rcIR */const q=LAST.mS,A=await rpBuild(),B=await rcIR(),t=I=>I.filter(b=>['p','li','ref','h1','h2','h2c'].includes(b.t)).map(b=>b.x||'').join('\n');
  return{a:t(A),b:t(B),q0:q,q1:LAST.mS,l1:LAST.lump&&LAST.lump.mS,tab:JSON.stringify([...A,...B].filter(b=>b.t==='tbl').map(b=>[b.head,b.rows])),kes:A.slice(A.findIndex(b=>b.x==='Kesimpulan')).filter(b=>b.t==='p')[0].x,ai:(A[A.findIndex(b=>b.x==='Pernyataan Penggunaan AI')+1]||{}).x,pb:B.filter(b=>b.t==='h2c'&&b.x==='Pembahasan').length}});
 const nilai=pg=>pg.evaluate(()=>document.getElementById('nrdata').value);

 console.log('2. Data contoh Way Apu, laptop');
 {const pg=await buka();const a0=await laporan(pg);await pg.tab11();
  cek('tanpa draf: laporan memakai kalimat pola',/\[Ceritakan mengapa debit banjir/.test(a0.a)&&!a0.pb&&/^\[Bila memakai alat AI/.test(a0.ai));
  cek('satu tombol AI di tab 11; tombol lama tidak ada',await pg.evaluate(()=>[...document.querySelectorAll('#p3 button')].filter(b=>/\bAI\b|Claude/.test(b.textContent)).length===1));
  await pg.susun();const q=pg.S.req[0],kirim=JSON.stringify(q.b),D=JSON.parse(await nilai(pg));
  const nama=await pg.evaluate(()=>[PG.pl&&PG.pl.das,...GSALL.map(s=>s.name),...Object.keys(GPMB||{})].filter(Boolean));
  cek('dikirim ke /narasi dengan token; bab, fakta, dan pustaka saja',/\/narasi$/.test(q.url)&&q.h.authorization==='Bearer tok'&&Object.keys(q.b).sort().join()==='bab,fakta,pustaka'&&q.b.bab.join()==='pendahuluan,koreksi,wilayah,hujan,banjir,andalan,kesimpulan,abstrak,abstract',Object.keys(q.b));
  cek('nama DAS, stasiun, titik, dan koordinat tidak dikirim; muat batas server',!nama.some(n=>kirim.includes(n))&&!/Way Apu|Buru|°/.test(kirim)&&q.b.fakta.length<8000&&q.b.pustaka.length<5000,[nama.filter(n=>kirim.includes(n)),q.b.fakta.length,q.b.pustaka.length]);
  cek('Qp yang dikirim = angka kunci (519 dan 1.567 m³/s)',/\{q2_scs\} = 519 m³\/s/.test(q.b.fakta)&&/\{q100_scs\} = 1\.567 m³\/s/.test(q.b.fakta));
  cek('kalimat dengan angka dan rujukan karangan ditolak, terlihat di draf',D.tolak.length===4&&/twice/.test(D.tolak[2].kal)&&/77\.7/.test(D.tolak[3].kal)&&/12\.345/.test(D.tolak[0].kal)&&/Susanto/.test(D.tolak[1].kal)&&!/12\.345|Susanto/.test(JSON.stringify(D.bab)),D.tolak);
  if(OUT){await pg.evaluate(()=>document.getElementById('nrbox').scrollIntoView());await pg.screenshot({path:OUT+'/laptop.png'})}
  const a1=await laporan(pg);
  cek('naskah artikel: pendahuluan, pembahasan, dan pernyataan AI terisi; satuan m³/dt; rujukan bernomor',/dihitung dari hujan satelit pada 8 titik grid \[\d+\]/.test(a1.a)&&!/\[Ceritakan mengapa/.test(a1.a)&&/menurut HSS SCS sebesar 1\.567 m³\/dt/.test(a1.a)&&/Gemini 3\.8 Flash/.test(a1.ai)&&!/⟦|\{|\[\[/.test(a1.a),a1.ai);
  const ab=await pg.evaluate(async()=>{const x=(await rpBuild()).find(b=>b.t==='abs');return[x.id,x.en]});
  cek('abstrak Indonesia dan Inggris dari AI, tanpa rujukan, format angka sesuai bahasa',/^Banjir rencana DAS Way Apu dihitung dari hujan satelit\. Hujan 100 tahun sebesar 190,8 mm dan debit puncaknya 1\.567 m³\/dt\.$/.test(ab[0])&&/^Design floods in the Way Apu watershed were estimated from satellite rainfall over \d+ years\. The 100-year design rainfall is 190\.8 mm and the peak discharge is 1,567 m³\/s\.$/.test(ab[1]),ab);
  cek('kesimpulan AI yang lengkap menggantikan pola',/^Distribusi GEV-Max memberi hujan 190,8 mm/.test(a1.kes),a1.kes);
  cek('laporan: Pembahasan di 5 bagian, "kegiatan ini", rujukan masuk Lampiran A',a1.pb===5&&/Kegiatan ini memakai data tahun 1998/.test(a1.b)&&/Gupta/.test(a1.b)&&/semua angka berasal dari hasil perhitungan/.test(a1.b),a1.pb);
  cek('semua tabel dan Qp sama dengan sebelum memakai AI (518,9 dan 636,7)',a1.tab===a0.tab&&Math.abs(a1.q1-518.94)<.05&&Math.abs(a1.l1-636.74)<.05&&a1.q0===a1.q1,[a1.q1,a1.l1,a1.tab===a0.tab?'':JSON.parse(a0.tab).map((x,i)=>[JSON.stringify(x),JSON.stringify(JSON.parse(a1.tab)[i])]).filter(x=>x[0]!==x[1]).map(x=>{let i=0;while(x[0][i]===(x[1]||'')[i])i++;return x.map(y=>(y||'').slice(Math.max(0,i-120),i+120))})]);
  await pg.evaluate(async()=>{const e=document.querySelector('[name="nr-kesimpulan"]');e.value='Kesimpulan saya sendiri 888.';e.dispatchEvent(new Event('input',{bubbles:true}));await jeda(800)});
  const a2=await laporan(pg),w=await pg.evaluate(()=>document.querySelector('[name="nr-kesimpulan"]').parentElement.querySelector('.nrw').textContent);
  cek('suntingan pengguna ditandai, bukan dihapus; kesimpulan tidak lengkap ditambahkan sesudah pola',/888/.test(w)&&/Kesimpulan saya sendiri 888\./.test(a2.a)&&/PMP sebesar 739,2 mm/.test(a2.kes),[w,a2.kes]);
  await pg.susun();const D2=JSON.parse(await nilai(pg));cek('tulis ulang meminta model sesudahnya; draf lama bisa dikembalikan',pg.S.req[1].b.sesudah==='gemini'&&/DeepSeek/.test(D2.model)&&await pg.evaluate(()=>{document.querySelector('[data-nr="lama"]').click();return /888/.test(document.querySelector('[name="nr-kesimpulan"]').value)}));
  const isi=async v=>pg.evaluate(async v=>{const e=document.getElementById('iCN');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await jeda(1200);tab(0);await jeda(200);tab(3);await jeda(500);return{b:document.getElementById('nrbasi').textContent,s:!!HidroNarasi.siap(),l:document.getElementById('nrlap').textContent}},v);
  const cn=await pg.evaluate(()=>document.getElementById('iCN').value),b=await isi('82'),k=await isi(cn);
  cek('hasil berubah: draf tidak dipakai dan pengguna diberi tahu; kembali seperti semula: dipakai lagi',/berubah sejak draf/.test(b.b)&&!b.s&&!b.l&&/sudah masuk/.test(k.b)&&!/berubah/.test(k.b)&&k.s&&/ikut dipakai/.test(k.l),[b,k]);
  await isi('82');cek('"Tetap pakai" memakai draf dengan angka lama ditandai',await pg.evaluate(async()=>{document.querySelector('[data-nr="tetap"]').click();await jeda(300);return !!HidroNarasi.siap()&&[...document.querySelectorAll('.nrw')].some(e=>!e.hidden&&/angka di luar hasil/.test(e.textContent))}));
  await isi(cn);cek('dimatikan: laporan kembali ke kalimat pola',await pg.evaluate(()=>{document.querySelector('[data-nr="hapus"]').click();return !HidroNarasi.siap()&&!!document.querySelector('[data-nr="susun"]')}));
  const n0=pg.S.req.length;for(const [m,re] of [['404',/tidak bisa dihubungi/],['mati',/tidak bisa dihubungi/],['galat',/tidak bisa dihubungi/],['buruk',/tidak lolos pemeriksaan/]]){pg.S.mode=m;await pg.susun();const s=await pg.textContent('#nrst');cek('AI gagal ('+m+'): pesan jelas, draf kosong',re.test(s)&&!await nilai(pg),s);if(m==='galat')cek('sebab tiap model ditampilkan',/gemini: Gemini 429; hostlinku: batas tunggu/.test(await pg.textContent('#nrisi')))}
  await pg.evaluate(()=>{HidroCloud.user=()=>null});const n1=pg.S.req.length;await pg.susun();cek('belum masuk akun: tidak ada yang dikirim',pg.S.req.length===n1&&n1>n0&&/Masuk ke akun/.test(await pg.textContent('#nrst')));
  await pg.context().close()}

 console.log('2b. Bab yang kurang dan kala ulang yang ditampilkan');
 {const pg=await buka();await pg.tab11();pg.S.mode='potong';await pg.susun();let D=JSON.parse(await nilai(pg));
  cek('jawaban terpotong: bab yang kurang diminta sekali lagi, lalu digabung',pg.S.req.length===2&&pg.S.req[1].b.bab.join()==='pendahuluan,kesimpulan,abstrak,abstract'&&Object.keys(D.bab).length===9&&/Gemini.* \+ DeepSeek/.test(D.model),[pg.S.req.map(x=>x.b.bab.join()),D.model]);
  pg.S.mode='potong2';await pg.susun();const st=()=>pg.evaluate(()=>[document.getElementById('nrbasi').textContent,HidroNarasi.keterangan((t,v)=>t.replace(/\{(\w)\}/g,(m,k)=>v[k])),!!document.querySelector('[data-nr="lengkapi"]')]);let s=await st();
  cek('tetap kurang: kartu dan pratinjau menyebut jumlah bab, bab bawaan, dan tombol Lengkapi',/dipakai di 5 dari 9 bab\..*Masih kalimat bawaan: Pendahuluan, Kesimpulan, Abstrak/.test(s[0])&&/5 dari 9/.test(s[1])&&s[2],s);
  if(OUT){await pg.evaluate(()=>document.getElementById('nrbox').scrollIntoView({block:'center'}));await pg.screenshot({path:OUT+'/laptop-kurang.png'})}
  const h0=JSON.parse(await nilai(pg)).bab.hujan;pg.S.mode='ok';await pg.evaluate(()=>document.querySelector('[data-nr="lengkapi"]').click());await pg.waitForFunction(()=>/sudah masuk/.test(document.getElementById('nrbasi').textContent),null,{timeout:20000}).catch(()=>{});s=await st();D=JSON.parse(await nilai(pg));
  cek('Lengkapi: hanya bab yang kurang yang ditulis, bab lama tetap',/sudah masuk/.test(s[0])&&/9 dari 9/.test(s[1])&&!s[2]&&D.bab.hujan===h0&&pg.S.req[pg.S.req.length-1].b.bab.length===4,s);
  const an=await pg.evaluate(()=>{const s=DA.mod,q=m=>{DA.mod=m;const v=HidroNarasi.fakta().F.find(x=>x.k==='andalan_terkecil').v,t=document.createElement('div');t.innerHTML=daHtml();const r=[...t.querySelectorAll('tr')].find(r=>/^Debit andalan/.test(r.cells[0].textContent.trim()));return[v,[...r.cells].slice(1,13).map(c=>parseFloat(c.textContent.replace('.','').replace(',','.'))).sort((a,b)=>a-b)[0]]};const o=[q('mock'),q('nreca')];DA.mod=s;return o});
  cek('debit andalan terkecil sama dengan tabel, untuk F.J. Mock dan NRECA',an.every(x=>parseFloat(x[0].replace('.','').replace(',','.'))===x[1])&&an[0][0]!==an[1][0],an);
  const ad=await pg.evaluate(()=>{const e=document.getElementById('iM'),a=e.value;e.value='gumbel';const U=HidroSL.get(),m=HidroSL.IMAP.gumbel,r=U&&m&&U.rows.find(x=>x.d===m[0]&&x.e===m[1]),c=HidroNarasi.fakta().cek;e.value=a;return[!!U,r&&r.ok,c]});
  cek('hasil uji Anderson-Darling dan PPCC ikut diberitahukan ke AI',ad[0]&&ad[1]!=null&&ad[1]===!ad[2].some(x=>/TIDAK lolos uji lanjutan/.test(x)),ad);
  const pb=await pg.evaluate(()=>{const s=[LAST.TpS,LAST.TpN,LAST.TpI,LAST.TpK],q=qAll(LAST).find(x=>x.T===100),k=()=>HidroNarasi.fakta().F.find(x=>x.l==='Penyebab beda debit antar-HSS').v,u=[['TpS',q.S],['TpN',q.N],['TpI',q.I],['TpK',q.K]].sort((a,b)=>b[1]-a[1]);const o=[];u.forEach((x,i)=>LAST[x[0]]=i+1);o.push(k());u.forEach((x,i)=>LAST[x[0]]=9-i);o.push(k());[LAST.TpS,LAST.TpN,LAST.TpI,LAST.TpK]=s;return o});
  cek('sebab beda debit antar-HSS dihitung aplikasi, bukan ditebak AI',/^HSS dengan waktu puncak lebih pendek memberi/.test(pb[0])&&/^BUKAN waktu puncak/.test(pb[1]),pb);
  const v=await pg.evaluate(async()=>{const e=document.getElementById('iT'),o=[...e.options].map(x=>x.value),a=e.value,b=[];for(const x of [...o,a]){e.value=x;e.dispatchEvent(new Event('change',{bubbles:true}));await jeda(400);if(!HidroNarasi.siap())b.push(x)}
   const s=()=>JSON.stringify(HidroNarasi.fakta().F),hy=document.getElementById('iHy'),h0=hy.value,ubah=async(el,x)=>{el.value=x;el.dispatchEvent(new Event('change',{bubbles:true}));await jeda(350)};for(const h of [...hy.options].map(x=>x.value)){await ubah(hy,h);let l=null;for(const x of ['1',o[7],'pmf']){await ubah(e,x);const y=s();if(l!==null&&y!==l)b.push(h+' '+x);l=y}}await ubah(hy,h0);await ubah(e,a);return[o.length,b]});
  cek('mengganti kala ulang yang ditampilkan tidak membuat draf basi, untuk semua pola hujan',v[0]>5&&!v[1].length,v);await pg.context().close()}

 console.log('2c. Model dipilih sendiri');
 {const pg=await buka();await pg.tab11();const st=()=>pg.evaluate(()=>[[...document.querySelectorAll('[data-nrm]')].map(b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join(),document.querySelector('.nrm+.nrh [data-nr="susun"]').textContent]),p=k=>pg.evaluate(k=>document.querySelector(`[data-nrm="${k}"]`).click(),k),b=()=>pg.S.req[pg.S.req.length-1].b;
  const s0=await st();await p('hostlinku');pg.S.mode='galat';await pg.susun();const g=await pg.textContent('#nrst');
  cek('lima pilihan, bawaan Otomatis',s0[0]==='Otomatis*,Gemini,DeepSeek,Gemma,Haiku',s0);
  cek('model pilihan gagal: sebabnya disebut dalam kalimat, draf kosong',/^Jatah gratis DeepSeek sedang habis\./.test(g)&&b().penyedia==='hostlinku'&&!('sesudah' in b())&&!await nilai(pg),g);
  pg.S.mode='ok';await p('gemini');await pg.susun();const D=JSON.parse(await nilai(pg)),s1=await st();cek('model pilihan yang menulis; tombol menjadi Tulis ulang',D.penyedia==='gemini'&&b().penyedia==='gemini'&&s1[1]==='Tulis ulang'&&/Gemini\*/.test(s1[0]),[D.model,s1]);
  await pg.evaluate(()=>{document.getElementById('nrdraf').open=true});await p('workers-ai');cek('memilih model tidak menutup draf dan tidak mengubahnya',await pg.evaluate(()=>document.getElementById('nrdraf').open)&&JSON.stringify(JSON.parse(await nilai(pg)))===JSON.stringify(D));
  await pg.susun();cek('server memakai model lain: ditolak, draf lama tetap',/^Gemma tidak bisa dipakai/.test(await pg.textContent('#nrst'))&&JSON.parse(await nilai(pg)).model===D.model,await pg.textContent('#nrst'));
  const hk={};for(const r of ['Claude kunci kosong','Claude 402 saldo habis','429 rate_limit','529 overloaded','batas tunggu']){pg.S.rinci=['claude: '+r];pg.S.mode='haiku';await p('claude');await pg.susun();hk[r]=await pg.textContent('#nrst')}
  cek('Haiku gagal: sebabnya jelas (kunci, saldo, sibuk)',/belum diaktifkan/.test(hk['Claude kunci kosong'])&&/^Saldo Haiku/.test(hk['Claude 402 saldo habis'])&&['429 rate_limit','529 overloaded','batas tunggu'].every(k=>/^Haiku sedang sibuk/.test(hk[k])),hk);pg.S.mode='ok';await p('workers-ai');
  await pg.reload();await sleep(1000);await pg.siap();await pg.tab11();const s2=await st();await p('');const s3=await st();cek('pilihan diingat di perangkat; Otomatis mengembalikan alur semula',/Gemma\*/.test(s2[0])&&/Otomatis\*/.test(s3[0]),[s2,s3]);await pg.context().close()}

 console.log('3. Simpan-pulihkan, HP 360 px');
 {const pg=await buka({viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},'id',{awal:'contoh'});await pg.tab11();if(OUT){await pg.evaluate(()=>document.getElementById('nrbox').scrollIntoView({block:'center'}));await pg.screenshot({path:OUT+'/hp-tombol.png'})}
  // jawaban mengalir pelan: ikon dan waktu tunggu dulu, lalu persentase yang naik
  await pg.evaluate(J=>{const f=window.fetch;window.fetch=(u,o)=>{if(!/\/narasi$/.test(u))return f(u,o);window.fetch=f;const e=new TextEncoder(),k=J.match(/[\s\S]{1,120}/g);
   return Promise.resolve(new Response(new ReadableStream({async start(c){c.enqueue(e.encode('data: {"proses":"gemini"}\n\n'));await jeda(1500);for(const t of k){c.enqueue(e.encode('data: '+JSON.stringify({t})+'\n\n'));await jeda(250)}c.enqueue(e.encode('data: '+JSON.stringify({selesai:true,model:'Gemini 3.8 Flash',penyedia:'gemini'})+'\n\n'));c.close()}}),{headers:{'Content-Type':'text/event-stream'}}))}},JAWAB);
  await pg.evaluate(()=>document.querySelector('#nrbox [data-nr="susun"]').click());await sleep(1200);
  const L=()=>pg.evaluate(()=>{const e=document.getElementById('nrpr'),r=e.getBoundingClientRect(),p=e.querySelector('.nrpc');return p&&{t:p.textContent,s:document.getElementById('nrst').textContent,ikon:getComputedStyle(e.querySelector('.nrsp')).animationName,bar:e.querySelector('.nrbar').getAttribute('aria-valuenow'),layar:r.top>0&&r.bottom<innerHeight,w:document.documentElement.scrollWidth-innerWidth}});
  const l0=await L(),lp=[];if(OUT)await pg.screenshot({path:OUT+'/hp-baca.png'});for(let i=0;i<40;i++){const x=await L();if(!x)break;if(/%/.test(x.t)){lp.push(parseInt(x.t));if(OUT&&lp.length===8)await pg.screenshot({path:OUT+'/hp-persen.png'})}await sleep(200)}
  cek('saat membaca: ikon berputar dan waktu tunggu, tanpa persentase',l0&&l0.ikon==='hsp'&&/^0:0\d$/.test(l0.t)&&l0.bar===null&&l0.layar&&l0.w<=0&&/membaca/.test(l0.s),l0);
  cek('saat menulis: persentase naik, lalu diganti satu tombol pratinjau',lp.length>4&&lp.every((v,i)=>!i||v>=lp[i-1])&&lp[0]<lp[lp.length-1]&&lp[lp.length-1]<100&&await pg.evaluate(()=>!document.getElementById('nrdraf').open&&!document.querySelector('.nrjl')&&/sudah masuk/.test(document.getElementById('nrbasi').textContent)&&document.querySelector('[data-nr="lihat"]').checkVisibility()),lp);
  if(OUT)await pg.screenshot({path:OUT+'/hp-selesai.png'});
  await pg.evaluate(()=>document.querySelector('[data-nr="lihat"]').click());await pg.waitForSelector('#hpv',{timeout:120000});
  cek('"Terapkan" membuka pratinjau yang memuat narasi AI',/dihitung dari hujan satelit pada 8/.test(await pg.evaluate(async()=>(await rpBuild()).map(b=>b.x||'').join(' ')))&&await pg.evaluate(()=>document.querySelectorAll('#hpv .pvpage').length>5&&/dipakai di 9 dari 9 bab/.test(document.getElementById('hpv').textContent)));
  await pg.click('#hpv [data-pvx]');await sleep(400);
  cek('dimatikan: status jelas; tombol Terapkan menyalakan lagi dan membuka pratinjau',await pg.evaluate(async()=>{const e=document.querySelector('.nrpakai'),g=v=>{e.checked=v;e.dispatchEvent(new Event('change',{bubbles:true}));return document.getElementById('nrbasi').textContent};return /tidak dipakai/.test(g(false))&&(document.querySelector('[data-nr="lihat"]').click(),e.checked)&&/sudah masuk/.test(document.getElementById('nrbasi').textContent)}));await pg.waitForSelector('#hpv',{timeout:60000});await pg.click('#hpv [data-pvx]');await sleep(400);
  pg.S.tunda=700;await pg.susun();cek('nama Pekerjaan tidak dikirim',!/Rahasia/.test(JSON.stringify(pg.S.req[0].b)));const v=await nilai(pg);
  for(const t of ['cerah','gelap']){const u=await pg.evaluate(async t=>{HidroTema.set(t);document.querySelectorAll('#nrbox details').forEach(d=>{d.open=true});await jeda(500);const rgb=s=>s.match(/[\d.]+/g).map((v,i)=>/^color\(/.test(s)&&i<3?v*255:+v),lum=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},bg=e=>{for(;e;e=e.parentElement){const q=rgb(getComputedStyle(e).backgroundColor);if(q.length===3||q[3]>=.99)return q}return document.documentElement.classList.contains('gelap')?[0,0,0]:[255,255,255]};
    return{w:document.documentElement.scrollWidth-innerWidth,kecil:[...document.querySelectorAll('#nrbox button,#nrbox summary,#nrbox .ck')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().height<40).map(e=>e.textContent),k:[...document.querySelectorAll('#nrbox button,#nrbox summary,#nrbox .sm,#nrbox label,#nrbox li,#nrbox .w,#nrbox textarea')].filter(e=>e.checkVisibility()&&e.textContent.trim()&&!e.classList.contains('pri')).map(e=>{const a=lum(rgb(getComputedStyle(e).color)),b=lum(bg(e));return[+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2),e.className||e.tagName]}).filter(x=>x[0]<4.5)}},t);
   cek(`HP tema ${t}: tidak melebar, tombol ≥ 40 px, kontras ≥ 4,5:1`,u.w<=0&&!u.kecil.length&&!u.k.length,u);if(OUT){await pg.evaluate(()=>document.getElementById('nrisi').scrollIntoView());await sleep(300);await pg.screenshot({path:`${OUT}/hp-draf-${t}.png`})}}
  await pg.evaluate(async()=>{const e=document.querySelector('[name="nr-hujan"]');e.value+=' Tambahan pengguna.';e.dispatchEvent(new Event('input',{bubbles:true}));await jeda(600);await HidroProyek.save()});
  const kunci=await pg.evaluate(()=>Object.keys(HidroProyek.snapshot()).filter(k=>/^#nr|nr-/.test(k)));
  await pg.reload();await sleep(1000);await pg.siap();const D=JSON.parse(await nilai(pg)||'{}');
  cek('draf dan suntingan pulih setelah pekerjaan dibuka lagi, tetap dipakai',/Tambahan pengguna\./.test(D.bab&&D.bab.hujan)&&await pg.evaluate(()=>!!HidroNarasi.siap()&&/Tambahan/.test(document.querySelector('[name="nr-hujan"]').value)),D);
  cek('tidak ada isian draf yang tersimpan dobel',kunci.join()==="#nrdata",kunci);await pg.context().close()}
 {const pg=await buka({viewport:{width:360,height:780},isMobile:true,hasTouch:true},'id',{awal:'kosong'});await pg.tab11();await pg.susun();cek('pekerjaan kosong: diminta impor hujan, tidak ada yang dikirim',!pg.S.req.length&&/Impor data hujan/.test(await pg.textContent('#nrst')));await pg.context().close()}

 console.log('4. Bahasa');
 for(const b of ['en','zh','ja']){const pg=await buka({},b);await pg.tab11();await pg.susun();await pg.evaluate(async()=>{const e=document.querySelector('[name="nr-hujan"]');e.value+=' Nilai 777.';e.dispatchEvent(new Event('input',{bubbles:true}));await jeda(900)});
  const t=await pg.evaluate(()=>{const c=document.getElementById('nrbox').cloneNode(true);c.querySelectorAll('.notr,textarea').forEach(e=>e.remove());return c.textContent+' '+document.getElementById('nrlap').textContent}),D=JSON.parse(await nilai(pg));
  const m=t.match(/.{0,20}(?<![\p{L}])(yang|dan|dengan|untuk|dari|tidak|dipakai|hujan|draf|pakai|angka|kalimat|kesimpulan|kalibrasi|tulis)(?![\p{L}]).{0,20}/iu);
  cek(b.toUpperCase()+': tampilan diterjemahkan, narasi tetap Indonesia dengan angka Indonesia',!m&&/190,8 mm/.test(D.bab.kesimpulan),m&&m[0]);await pg.context().close()}
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
