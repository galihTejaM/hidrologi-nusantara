// ===== Halaman muka (landing) sebelum masuk akun, dan latar timelapse di layar masuk =====
// Tampil hanya saat layar masuk dalam mode Masuk/Daftar (#gform di #gbody). Kunci layar, verifikasi email, dan blokir
// tidak memakai halaman muka; latar biru miring di belakang kotak masuk diganti langit 24 jam (langit.js).
// Isi halaman muka ada di shadow DOM (#muka) agar gaya aplikasi dan gaya halaman ini tidak saling menimpa.
// Gaya: css/muka-isi.css (di dalam halaman muka) dan css/muka.css (font, wadah, latar layar masuk).
// Uji otomatis (navigator.webdriver) tidak melihat halaman muka kecuali localStorage hidro-muka-uji=1, agar uji lama tetap bisa mengisi kotak masuk.
(function(){'use strict';
if(!window.HIDRO_FIREBASE)return;   // tanpa akun tidak ada layar masuk
const T=(s,v)=>window.T?window.T(s,v):s;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=window.Capacitor,native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
const lewatiUji=!!navigator.webdriver&&!localStorage.getItem('hidro-muka-uji');
const gerak=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const akar=document.documentElement;

const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const P={
 rain:'<path d="M7 16.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 7.7 4.4 4.4 0 0 0 7 16.5Z"/><path d="M8.5 19.5l-.8 1.5M12.5 19.5l-.8 1.5M16.5 19.5l-.8 1.5"/>',
 chart:'<path d="M4 20V4M4 20h16"/><path d="M7 16l4-5 3 3 5-7"/>',
 wave:'<path d="M3 18c3 0 3-12 6-12s3 9 6 9 3-4 6-4"/><path d="M3 21h18"/>',
 drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
 map:'<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
 doc:'<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5Z"/><path d="M14 3.5v5h5M9 13h6M9 16.5h4"/>',
 team:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 save:'<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.4 4.4 0 0 0 7 18Z"/><path d="m9.5 13 2 2 3.5-3.8"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
 off:'<path d="M5 12.5a7 7 0 0 1 14 0"/><path d="M8.5 12.5a3.5 3.5 0 0 1 7 0"/><circle cx="12" cy="16.5" r="1.4"/>',
 naik:'<path d="M12 19.5v-15M5.5 11l6.5-6.5 6.5 6.5"/>'};
const LOGO='<svg viewBox="0 1.5 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 15a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 6.5a3.5 3.5 0 0 1 .5 7"/><path d="M8.6 16.6l-.6 1.4M12.3 16.2l-.6 1.8M16 16.6l-.6 1.4"/><path d="M4 21.8c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0"/></svg>';

// isi: hanya fitur yang memang ada di aplikasi (README, fitur.js)
const LANGKAH=[['1','Data','Impor hujan GPM IMERG, stasiun hujan, batas DAS, sungai, dan DEM.'],
 ['2','Koreksi bias','Samakan hujan satelit dengan stasiun: rasio, MAE, quantile mapping.'],
 ['3','DAS dan hujan wilayah','Luas, panjang, kemiringan, CN, dan hujan wilayah per sub-DAS.'],
 ['4','Hujan rencana','Uji data, uji kecocokan, dan distribusi Gumbel, LP III, GEV.'],
 ['5','Hidrograf banjir','HSS SCS, Snyder, ITB, dan Nakayasu per sub-DAS.'],
 ['8','Waduk dan debit andalan','Penelusuran waduk, banjir desain, F.J. Mock, NRECA.'],
 ['11','Laporan','Excel dengan rumus aktif, laporan Word dan PDF.']];
const FITUR=[['rain','Hujan satelit yang terkoreksi','Hujan GPM IMERG dibandingkan dengan stasiun, lalu dikoreksi dan diuji validitasnya.',['Rasio, MAE, per interval, quantile mapping','PBIAS, r, dan KGE untuk keputusan pakai data']],
 ['chart','Hujan rencana','Seri hujan maksimum tahunan diuji dulu sebelum dicocokkan ke distribusi.',['Gumbel, Log Normal, Log Pearson III, GEV','Uji Chi-kuadrat dan Kolmogorov-Smirnov','PMP, faktor reduksi luas, dan kurva IDF']],
 ['wave','Hidrograf banjir','Empat HSS, juga per sub-DAS dengan penelusuran Muskingum.',['Pola hujan Mononobe, SCS, Huff, PSA-007','Waktu konsentrasi Kirpich, Kerby, NRCS','Cek kewajaran dan kepekaan parameter']],
 ['map','Peta DAS 2D dan 3D','Batas DAS otomatis dari titik outlet, peta siap cetak, dan genangan 2D.',['Peta A4 dan A3 ke PDF, PNG, SVG','2D keruntuhan bendungan dan banjir di hulu']],
 ['drop','Waduk dan debit andalan','Penelusuran banjir waduk sampai ketersediaan air bulanan.',['Modified Puls, pelimpah, dan pintu','Q80 dan Q90, kurva durasi, prakiraan musim BMKG']],
 ['doc','Laporan siap pakai','Hasil langsung jadi berkas yang bisa diserahkan atau diperiksa ulang.',['Excel dengan rumus aktif','Laporan perhitungan Word dan PDF','Isian untuk HEC-HMS']]];
const NYAMAN=[['save','Tersimpan otomatis','Di HP dan di cloud, bisa dilanjutkan di perangkat lain.'],
 ['off','Tetap jalan tanpa internet','Pustaka dibundel, jadi hitungan tidak butuh sinyal.'],
 ['team','Kerja bersama','Satu Pekerjaan untuk 2–4 orang, dengan giliran edit.'],
 ['globe','Empat bahasa','Indonesia, English, 中文, dan 日本語.'],
 ['eye','Mudah dibaca','Tema cerah atau gelap, dan huruf bisa diperbesar.'],
 ['lock','Aman','Masuk dengan sidik jari, terkunci sendiri saat ditinggal.']];
const HJ=[.18,.32,.62,1,.74,.46,.3,.2,.13,.08,.05,.03];   // bentuk hujan jam-jaman untuk ilustrasi, bukan hasil hitungan

function html(){const t=s=>esc(T(s));
 const kartuAndroid=native?`<p class="lead kecil">${t('Anda sedang memakai aplikasi Android ini. Pembaruan diberitahukan otomatis.')}</p>`
  :`<p class="lead kecil">${t('Berkas APK dari halaman rilis. Bisa dibuka dengan sidik jari dan memberi tahu bila ada versi baru.')}</p><a class="btn blue" id="mkApk" href="#" target="_blank" rel="noopener" hidden>${t('Unduh APK')}</a>`;
 const kartuWeb=native&&/^https:\/\//.test(window.HIDRO_WEB_URL||'')?`<button class="btn blue" type="button" data-gweb="1">${t('Buka versi website')}</button>`
  :!native?`<button class="btn blue" type="button" data-mk="in">${t('Masuk')}</button>`:'';
 return `<link rel="stylesheet" href="css/muka-isi.css">
<div class="mk">
<section class="hero" id="atas">
 <div class="shade" aria-hidden="true"></div>
 <header><div class="nav">
  <a class="brand" href="#" data-ke="atas"><span class="logo">${LOGO}</span>${t('Hidrologi Nusantara')}</a>
  <nav aria-label="${t('Bagian halaman')}"><a href="#" data-ke="alur">${t('Alur kerja')}</a><a href="#" data-ke="fitur">${t('Fitur')}</a><a href="#" data-ke="acuan">${t('Acuan')}</a><a href="#" data-ke="pakai">${t('HP dan laptop')}</a></nav>
  <button class="btn oren" type="button" data-mk="in">${t('Masuk')}</button>
 </div></header>
 <div class="hin">
  <div class="htext">
   <p class="kick hn">${t('Analisa hujan dan banjir untuk DAS di Indonesia')}</p>
   <div class="tenggelam"><h1 id="judul">${t('Dari hujan satelit sampai')} <em>${t('banjir rencana.')}</em></h1></div>
   <p class="lead hn">${t('Hidrologi Nusantara mengolah hujan GPM IMERG menjadi hujan rencana, hidrograf banjir, penelusuran waduk, dan laporan siap pakai. Satu aplikasi untuk HP Android dan laptop.')}</p>
   <div class="cta hn"><button class="btn oren" type="button" data-mk="in">${t('Masuk')}</button><button class="btn garis" type="button" data-mk="up">${t('Buat akun')}</button></div>
  </div>
  <dl class="stats hn">
   <div><dt>${t('Tab analisa')}</dt><dd><span class="angka" data-n="12">12</span> ${t('langkah')}</dd></div>
   <div><dt>${t('Hidrograf satuan')}</dt><dd><span class="angka" data-n="4">4</span> ${t('metode HSS')}</dd></div>
   <div><dt>${t('Bahasa tampilan')}</dt><dd><span class="angka" data-n="4">4</span> ${t('bahasa')}</dd></div>
  </dl>
 </div>
</section>
<section class="band flow" id="alur"><div class="wrap">
 <div class="shead"><h2>${t('Satu alur, dari data sampai laporan')}</h2><p class="lead">${t('Ikuti langkahnya berurutan. Tiap tab memakai hasil tab sebelumnya, jadi angka di kartu lain ikut berubah saat data diperbarui.')}</p></div>
 <div class="rail" aria-hidden="true"><ol>${LANGKAH.map(x=>`<li>${x[0]}<span> ${t(x[1])}</span></li>`).join('')}</ol><div class="trek"><i id="railBar"></i></div></div>
 <ol class="steps">${LANGKAH.map(x=>`<li><b>${x[0]}</b><h3>${t(x[1])}</h3><p>${t(x[2])}</p></li>`).join('')}</ol>
 <p class="note">${t('Mulai dengan Pekerjaan kosong, atau pakai data contoh DAS Way Apu untuk mencoba semua langkah.')}</p>
</div></section>
<section class="band feat" id="fitur"><div class="wrap">
 <div class="shead"><h2>${t('Yang bisa dikerjakan')}</h2><p class="lead">${t('Metode yang biasa dipakai dalam kajian hidrologi bendungan dan sungai, lengkap dengan uji dan cek kewajarannya.')}</p></div>
 <div class="fgrid">${FITUR.map(f=>`<article class="f"><div class="kp"><span class="ic">${ic(P[f[0]])}</span><h3>${t(f[1])}</h3></div><p>${t(f[2])}</p><ul>${f[3].map(x=>`<li>${t(x)}</li>`).join('')}</ul></article>`).join('')}</div>
</div></section>
<section class="band debit"><div class="wrap dgrid">
 <div><h2>${t('Hujan menjadi debit banjir.')}</h2><p class="lead">${t('Hujan rencana dibagi per jam, lalu diubah oleh hidrograf satuan menjadi debit di titik tinjau. Dari situ terbaca debit puncak dan kapan datangnya.')}</p></div>
 <figure class="graf" aria-label="${t('Ilustrasi hujan jam-jaman di atas dan hidrograf banjir di bawahnya')}">
  <svg viewBox="0 0 640 340" aria-hidden="true">
   <g class="sumbu"><path d="M40 20V300H620"/></g>
   <g class="batang">${HJ.map((v,i)=>`<rect x="${52+i*26}" y="20" width="18" height="${(v*110).toFixed(1)}" rx="3" style="transition-delay:${i*60}ms"/>`).join('')}</g>
   <clipPath id="mkKlip"><rect class="tirai" x="40" y="0" width="580" height="340"/></clipPath>
   <g clip-path="url(#mkKlip)"><path class="isi" d="M40 300 C 120 300 160 296 210 250 S 280 96 318 92 S 380 200 440 246 S 560 296 620 298 L620 300 L40 300Z"/><path class="kurva" d="M40 300 C 120 300 160 296 210 250 S 280 96 318 92 S 380 200 440 246 S 560 296 620 298"/></g>
   <g class="puncak"><path d="M318 92V300" stroke-dasharray="3 5"/><circle cx="318" cy="92" r="7"/><text x="332" y="88">${t('Debit puncak')}</text></g>
   <text class="ket" x="44" y="322">${t('Waktu')}</text><text class="ket" x="612" y="44" text-anchor="end">${t('Hujan jam-jaman')}</text>
  </svg>
  <figcaption>${t('Ilustrasi bentuk, bukan hasil hitungan.')}</figcaption>
 </figure>
</div></section>
<section class="band debit laju"><div class="wrap dgrid balik">
 <div><h2>${t('Banjir mengalir, waduk meredam.')}</h2><p class="lead">${t('Gelombang banjir menjalar dari titik tinjau ke waduk. Waduk menampung sebagian air, jadi debit yang keluar lewat pelimpah lebih kecil dan datang lebih lambat.')}</p></div>
 <figure class="graf lajug" aria-label="${t('Ilustrasi gelombang banjir masuk waduk dan keluar lewat pelimpah')}">
  <svg viewBox="0 0 640 400" aria-hidden="true">
   <g class="peta">
    <path class="sungai" d="M40 96 C 110 40 170 150 250 104 S 360 46 430 100"/>
    <path class="sungai hilir" d="M572 104 C 592 108 606 120 628 122"/>
    <path class="danau" d="M424 100 C 432 60 486 50 528 58 C 556 63 566 78 566 104 C 566 132 548 146 512 148 C 470 150 428 138 424 100Z"/>
    <path class="riak" d="M466 120c10-5 20-5 30 0s20 5 30 0"/><path class="riak r2" d="M478 134c8-4 16-4 24 0s16 4 24 0"/>
    <path class="bendung" d="M568 58V150"/>
    <g class="limpah"><path d="M570 98h10M570 104h12M570 110h9"/></g>
    <g class="gel"><circle cx="65" cy="82" r="8.5" style="--i:0"/><circle cx="101" cy="82" r="8.05" style="--i:1"/><circle cx="141" cy="96" r="7.6" style="--i:2"/><circle cx="183" cy="112" r="7.15" style="--i:3"/><circle cx="222" cy="114" r="6.7" style="--i:4"/><circle cx="277" cy="89" r="6.25" style="--i:5"/><circle cx="311" cy="73" r="5.8" style="--i:6"/><circle cx="344" cy="64" r="5.35" style="--i:7"/><circle cx="375" cy="68" r="4.9" style="--i:8"/><circle cx="406" cy="83" r="4.45" style="--i:9"/></g>
    <circle class="titik" cx="40" cy="96" r="7"/>
    <text class="lbl" x="22" y="134">${t('Titik tinjau')}</text>
    <text class="lbl" x="495" y="98" text-anchor="middle">${t('Waduk')}</text>
    <text class="lbl kecil" x="568" y="176" text-anchor="middle">${t('Pelimpah')}</text>
    <text class="lbl kecil" x="596" y="44" text-anchor="end">${t('Muka air')}</text><g class="ukur"><rect class="bingkai" x="604" y="20" width="16" height="64" rx="5"/><rect class="air" x="606" y="22" width="12" height="60" rx="3.5"/></g>
   </g>
   <g class="sumbu"><path d="M40 214V372H620"/></g>
   <clipPath id="mkKlipM"><rect class="tirai" x="40" y="200" width="580" height="180"/></clipPath>
   <clipPath id="mkKlipK"><rect class="tirai t2" x="40" y="200" width="580" height="180"/></clipPath>
   <g clip-path="url(#mkKlipM)"><path class="isi" d="M40 371 C 110 371 150 364 185 312 S 215 236 230 236 S 275 312 320 344 S 440 370 620 371 L620 372 L40 372Z"/><path class="kurva" d="M40 371 C 110 371 150 364 185 312 S 215 236 230 236 S 275 312 320 344 S 440 370 620 371"/></g>
   <g clip-path="url(#mkKlipK)"><path class="kurva keluar" d="M40 371 C 140 371 210 368 260 342 S 310 298 330 298 S 400 328 460 350 S 560 370 620 371"/></g>
   <g class="anot">
    <path class="panah" d="M230 222H322M316 217l7 5-7 5"/><text class="lbl kecil" x="276" y="212" text-anchor="middle">${t('Tertunda')}</text>
    <path class="panah" d="M350 238V290M345 284l5 7 5-7" /><path class="garis" d="M230 236H356M330 298H356"/>
    <text class="lbl kecil" x="362" y="270">${t('Puncak turun')}</text>
   </g>
   <text class="ket" x="44" y="394">${t('Waktu')}</text>
  </svg>
  <ul class="legenda"><li><i class="lm"></i>${t('Masuk waduk')}</li><li><i class="lk"></i>${t('Keluar pelimpah')}</li></ul>
  <figcaption>${t('Ilustrasi bentuk, bukan hasil hitungan.')}</figcaption>
 </figure>
</div></section>
<section class="band std" id="acuan"><div class="wrap sgrid">
 <div><h2>${t('Mengikuti acuan resmi')}</h2><p class="lead">${t('Rumus dan langkah analisa mengikuti standar nasional, dengan pilihan yang hasilnya setara HEC-HMS.')}</p></div>
 <div class="chips">
  <div class="chip"><strong>SNI 2415:2016</strong><span>${t('Tata cara perhitungan debit banjir rencana')}</span></div>
  <div class="chip"><strong>SNI 3432:2020</strong><span>${t('Banjir desain dan tinggi jagaan bendungan')}</span></div>
  <div class="chip"><strong>${t('Modul BTB 2022')}</strong><span>${t('Modul Balai Teknik Bendungan')}</span></div>
  <div class="chip hl"><strong>${t('Setara HEC-HMS')}</strong><span>${t('Pilihan hitungan yang diuji terhadap HEC-HMS 4.14')}</span></div>
 </div>
</div></section>
<section class="band easy"><div class="wrap">
 <div class="shead"><h2>${t('Nyaman dari mahasiswa sampai ahli')}</h2><p class="lead">${t('Tampilan ringkas yang mudah dibaca di layar HP, dengan keterangan panjang dilipat agar tidak memenuhi layar.')}</p></div>
 <div class="egrid">${NYAMAN.map(e=>`<div class="e"><i>${ic(P[e[0]])}</i><div><b>${t(e[1])}</b><span>${e[0]==='globe'?esc(T('Indonesia, English, 中文, dan 日本語.')):t(e[2])}</span></div></div>`).join('')}</div>
</div></section>
<section class="band ways" id="pakai"><div class="wrap">
 <div class="shead"><h2>${t('Pakai di HP atau laptop')}</h2><p class="lead">${t('Satu akun untuk keduanya. Pekerjaan yang dimulai di HP bisa dilanjutkan di laptop.')}</p></div>
 <div class="wgrid">
  <div class="w"><h3>${t('Aplikasi Android')}</h3>${kartuAndroid}</div>
  <div class="w"><h3>${t('Website')}</h3><p class="lead kecil">${t('Langsung di Chrome, di laptop maupun HP, tanpa memasang apa pun. Di layar lebar, menu langkah pindah ke kolom kiri dan tabel muat tanpa digeser.')}</p>${kartuWeb}</div>
 </div>
</div></section>
<section class="band end" id="akhir">
 <div class="malam" aria-hidden="true"></div><div class="bintang" aria-hidden="true"></div>
 <div class="wrap" id="akhirIsi"><h2>${t('Mulai analisa DAS-mu hari ini')}</h2><p class="lead">${t('Buat akun dengan email atau Google, lalu buka Pekerjaan pertamamu.')}</p>
  <div class="cta"><button class="btn pri" type="button" data-mk="up">${t('Buat akun')}</button><button class="btn sec" type="button" data-mk="in">${t('Saya sudah punya akun')}</button></div></div>
</section>
<footer class="band"><div class="wrap">
 <p><b>${t('Hidrologi Nusantara')}</b>: ${t('Analisa Hujan dan Banjir')}.</p>
 <p>${t('Hasil aplikasi adalah alat bantu analisis. Verifikasi dengan data resmi dan penilaian ahli sebelum dipakai untuk desain.')}</p>
 <a class="keatas" href="#" data-ke="atas">${ic(P.naik)}${t('Kembali ke atas')}</a>
</div></footer>
<button class="naik" type="button" id="naik" data-ke="atas" aria-label="${t('Kembali ke atas')}">${ic(P.naik)}</button>
</div>`}

// ---------- membangun halaman muka (sekali, saat pertama dibutuhkan) ----------
let host=null,root=null,pilih=false,heroE=null,siapGerak=false;
function bangun(){host=document.createElement('div');host.id='muka';host.hidden=true;host.setAttribute('role','region');host.setAttribute('aria-label',T('Halaman muka Hidrologi Nusantara'));
 document.body.appendChild(host);root=host.attachShadow({mode:'open'});root.innerHTML=html();heroE=root.getElementById('atas');
 const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
 if(!native&&window.HidroUpdate&&HidroUpdate.apkUrl)HidroUpdate.apkUrl().then(u=>{const a=root.getElementById('mkApk');if(a&&u){a.href=u;a.hidden=false}});
 root.addEventListener('click',e=>{const k=e.target.closest('[data-ke]');if(k){e.preventDefault();const id=k.dataset.ke;
   if(id==='atas')host.scrollTo({top:0,behavior:gerak?'smooth':'auto'});else{const el=root.getElementById(id);if(el)el.scrollIntoView({behavior:gerak?'smooth':'auto'})}return}
  const w=e.target.closest('[data-gweb]');if(w){const url=window.HIDRO_WEB_URL,br=cap&&cap.Plugins&&cap.Plugins.Browser;if(!url)return;try{if(native&&br)br.open({url});else window.open(url,'_blank','noopener')}catch(_){location.href=url}return}
  const b=e.target.closest('[data-mk]');if(b){e.preventDefault();keMasuk(b.dataset.mk==='up')}});
 // gerak: transisi gulir dan animasi huruf (transform/opacity saja, gulir bawaan, dua arah)
 const bar=root.getElementById('railBar'),railLi=qa('.rail li'),alurE=root.getElementById('alur'),judul=root.getElementById('judul'),teksHero=qa('.hn');
 const akhirE=root.getElementById('akhir'),akhirIsi=root.getElementById('akhirIsi'),naik=root.getElementById('naik');let heroSelesai=false,antre=false;
 function pisahKata(el,jeda){const jalan=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();
  c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){f.appendChild(document.createTextNode(w));return}
   const k=document.createElement('span'),d=document.createElement('span');k.className='kata';d.textContent=w;k.appendChild(d);f.appendChild(k)});c.replaceWith(f)}else jalan(c)})};
  jalan(el);el.querySelectorAll('.kata>span').forEach((x,i)=>x.style.transitionDelay=(i*(jeda||70))+'ms')}
 if(gerak){host.classList.add('gerak');pisahKata(judul,80);qa('section h2').forEach(h=>pisahKata(h,60));
  const rv=qa('.shead .lead,.steps li,.note,.fgrid .f,.debit .lead,.graf,.legenda li,.chips .chip,.egrid .e,.wgrid .w,.end .lead,.end .cta,footer p,.keatas');
  rv.forEach(e=>{e.classList.add('rv');const sib=[...e.parentNode.children].filter(x=>x.matches('li,.chip,.e,.w,.f'));const i=sib.indexOf(e);if(i>0)e.style.transitionDelay=(e.matches('.f')?i%3*90:i*70)+'ms'});
  const io=new IntersectionObserver(es=>es.forEach(e=>{const x=e.target;if(e.isIntersecting)x.classList.add('in','tampil');else{x.classList.toggle('dari-atas',e.boundingClientRect.top<0);x.classList.remove('in','tampil')}}),{root:host,rootMargin:'0px 0px -6% 0px'});
  rv.forEach(e=>io.observe(e));qa('section h2').forEach(h=>io.observe(h))}
 function perbarui(){antre=false;const vh=host.clientHeight,y=host.scrollTop;
  const r=alurE.getBoundingClientRect(),q2=Math.min(1,Math.max(0,(vh*.55-r.top)/r.height)),aktif=Math.min(railLi.length-1,Math.floor(q2*railLi.length));
  bar.style.transform=`scaleX(${q2})`;railLi.forEach((l,i)=>l.classList.toggle('on',q2>0&&i<=aktif));
  const ra=akhirE.getBoundingClientRect(),e2=Math.min(1,Math.max(0,(vh-ra.top)/(ra.height+vh*.35)));akhirE.style.setProperty('--malam',e2.toFixed(3));
  naik.classList.toggle('ada',y>heroE.offsetHeight*.9);
  if(!gerak)return;
  akhirIsi.style.transform=`translateY(${((1-e2)*48).toFixed(1)}px)`;
  const hh=heroE.offsetHeight,p=Math.min(1,Math.max(0,y/hh)),kv=heroE.querySelector('.hn-langit');
  if(p<1){if(kv)kv.style.transform=p?`translateY(${p*hh*.28}px) scale(${1+.08*p})`:'';judul.style.transform=p?`translateY(${p*115}%)`:'';
   if(heroSelesai)teksHero.forEach(x=>x.style.opacity=p?Math.max(0,1-p*1.8):'')}}
 host.addEventListener('scroll',()=>{if(!antre){antre=true;requestAnimationFrame(perbarui)}},{passive:true});
 addEventListener('resize',()=>{if(!host.hidden)perbarui()});
 host._buka=()=>{perbarui();if(!gerak||siapGerak)return;siapGerak=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{judul.parentNode.classList.add('tampil');teksHero.forEach((x,i)=>setTimeout(()=>x.classList.add('in'),420+i*140));
   setTimeout(()=>{qa('.angka').forEach(el=>{const n=+el.dataset.n,t0=performance.now();const naikAngka=t=>{const k=Math.min(1,(t-t0)/1100);el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(naikAngka)};el.textContent='0';requestAnimationFrame(naikAngka)})},900);
   setTimeout(()=>{heroSelesai=true},1500)}))};
 const l=q('link');const tampilkan=()=>{host.dataset.siap='1';sinkron()};if(l.sheet)tampilkan();else{l.addEventListener('load',tampilkan);l.addEventListener('error',tampilkan)}}

// ---------- layar masuk: tombol kembali ke halaman muka (di luar kotak masuk; kotak tidak diubah) ----------
function tombolKembali(){const g=document.getElementById('gate');if(!g)return null;let b=document.getElementById('gkembali');
 if(!b){b=document.createElement('button');b.type='button';b.id='gkembali';b.className='gkembali';b.innerHTML=`<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 10h-13M9 4.5 3.5 10 9 15.5"/></svg><span>${esc(T('Halaman muka'))}</span>`;
  b.addEventListener('click',()=>{pilih=false;sinkron();if(host)host.scrollTop=0});g.prepend(b)}return b}

function keMasuk(daftar){pilih=true;const sel=daftar?'#gate [data-g="up"]':'#gate [data-g="in"]',tb=document.querySelector(sel);
 if(tb&&tb.getAttribute('aria-selected')!=='true')tb.click();sinkron();const em=document.getElementById(daftar?'gnm':'gem');if(em&&!native)setTimeout(()=>{try{em.focus({preventScroll:true})}catch(_){}},60)}

// ---------- menyelaraskan halaman muka, layar masuk, dan letak langit ----------
let antreS=false;
function sinkron(){antreS=false;const g=document.getElementById('gate');if(!g)return;
 const kunci=akar.classList.contains('locked'),form=!!document.querySelector('#gbody #gform');
 if(!kunci){pilih=false;if(host)host.hidden=true;return}
 g.classList.add('hn-latar');
 const muka=form&&!pilih&&!lewatiUji;
 if(muka&&!host)bangun();
 const kb=form&&!lewatiUji?tombolKembali():document.getElementById('gkembali');if(kb)kb.hidden=!(form&&!lewatiUji);
 if(host){const t=akar.getAttribute('data-theme');if(t)host.setAttribute('data-theme',t);else host.removeAttribute('data-theme')}
 if(muka&&host&&host.dataset.siap){const baru=host.hidden;host.hidden=false;if(window.HNLangit)HNLangit.pasang(heroE);if(baru&&host._buka)host._buka()}
 else{if(host)host.hidden=true;if(window.HNLangit)HNLangit.pasang(g)}}
const minta=()=>{if(!antreS){antreS=true;requestAnimationFrame(sinkron)}};
function mulai(){const g=document.getElementById('gbody');
 new MutationObserver(minta).observe(akar,{attributes:true,attributeFilter:['class','data-theme']});
 if(g)new MutationObserver(minta).observe(g,{childList:true});sinkron()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mulai);else mulai();
})();
