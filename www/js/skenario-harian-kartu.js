// ===== Kartu Skenario HSS 1, 2, 3 harian hujan ekstrem (tab 5, sesudah Debit semua kala ulang dan PMF) =====
// Tampilan untuk mesin hujan-berurutan.js. Hanya membaca hasil tab 5 (LAST): debit desain tab 5 tidak berubah.
// Dihitung saat kartu dibuka, sekali untuk tiap hasil tab 5. Kelas norc: tidak masuk laporan, kecuali saat laporan disusun (kartu.lapor).
(function(){
'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',hasilTab5=()=>typeof LAST!=='undefined'?LAST:null,WARNA=['c1','c2','c3'],LUAS_BESAR=50;// km² = 5000 ha
const tanah=()=>HidroBerurutan.fcTanah(typeof CNC!=='undefined'&&CNC?CNC.cmb:null);
// laju resapan minimum: isian pengguna, selain itu dari jenis tanah, selain itu 0
function laju(){const e=$('hdfc'),v=e&&e.value.trim()!==''?+e.value.replace(',','.'):NaN,t=tanah();return{v:isFinite(v)&&v>=0?v:t?t.fc:0,isi:isFinite(v)&&v>=0,t}}
const KURANG={hss:'Hidrograf tab 5 belum dapat dihitung.',harian:'[data perlu dilengkapi] Hujan 2 dan 3 hari memerlukan data hujan harian dari tab 1.',
 tahun:'[data perlu dilengkapi] Hujan 2 dan 3 hari memerlukan data hujan harian sedikitnya 10 tahun.',pmp:'[data perlu dilengkapi] PMP tidak dapat dihitung dari data hujan ini. Pilih kala ulang lain di bilah atas.',distribusi:'[data perlu dilengkapi] Distribusi yang dipilih tidak dapat dihitung untuk hujan 2 atau 3 hari. Pilih distribusi lain di tab 4.'};
const GH=HidroGrafikHarian,ULANG=1000;// banyaknya pengambilan ulang untuk rentang 90%, sama dengan kartu Selang kepercayaan
const grafik=(H,L)=>GH.garis({t:'Hidrograf hujan 1, 2, dan 3 hari',k:'skenario-harian'},L,H.r.map((x,i)=>({q:x.q,c:WARNA[i],n:x.n+' hari',smooth:1,sw:2.4,dash:x.n===2?'7 5':'',z:x.n===2?1:0})));
const baris=(nm,H,fn)=>`<tr><td>${nm}</td>${H.r.map(x=>`<td>${fn(x)}</td>`).join('')}</tr>`;
function hasil(L,k,F){const H=HidroBerurutan.hitung(L,k,F.v);if(H.kurang)return{h:`<div class="nt open mt"><span>${KURANG[H.kurang]}</span> ${H.kurang==='pmp'?'':HidroLokasi.isi(...({hss:['das'],distribusi:['dist','','Pilih di']}[H.kurang]||['impor']))}</div>`,n:''};
 const [a,b,c]=H.r,A=HidroBerurutan.semuaKala(H.B),M=HidroBerurutan.pmf(H.B),AM=M?[...A,M]:A,kering=HidroBerurutan.keringLagi(H.B,b,H.T),U=[b,c].map(x=>[x,HidroBerurutan.urutan(H.B,x,H.T)]),K=HidroBerurutan.kepekaan(H.B,b,a,H.T,ULANG),m=H.r.reduce((x,y)=>y.qp>x.qp?y:x),T=GH.Tt(H.T),TJ=GH.nmT(H.T),kali=(x,y)=>y>0?g(x/y,2):'-';
 const inti=m===a?'<b>Hujan 1 hari memberi debit puncak terbesar.</b>':`<b>Hujan ${m.n} hari memberi debit puncak terbesar,</b> <span>${kali(m.qp,a.qp)} kali hujan 1 hari.</span>`;
 const h=`<p class="hdinti">${inti} <span>Volume banjir 3 hari ${kali(c.vol,a.vol)} kali volume 1 hari.</span></p>
 ${H.naik?'':'<div class="w mt">Hujan rencana 2 atau 3 hari lebih kecil dari hujan yang lebih pendek. Periksa distribusi di tab 4.</div>'}
 ${H.T>2*H.tahun?`<div class="sm ingat mt">Kala ulang ${T} tahun jauh di luar ${H.tahun} tahun data, sehingga angka ini perkiraan.</div>`:''}
 ${L.A<LUAS_BESAR?`<div class="sm ingat mt">Kartu ini untuk DAS lebih dari 5000 ha; luas DAS ini ${f(L.A*100,0)} ha.</div>`:''}
 ${grafik(H,L)}
 <div class="sc mt" data-tc="1"><table class="hdtb"><tr><th><span>${H.T==='PMF'?'PMF':`Kala ulang ${T} tahun`},</span> <span class="notr">${HidroHss.nama(k)}</span></th>${H.r.map(x=>`<th>${x.n} hari</th>`).join('')}</tr>
 ${baris('Hujan (mm)',H,x=>g(x.P))}${baris('Meresap (mm)',H,x=>g(x.P-x.Pe))}${baris('Hujan efektif (mm)',H,x=>g(x.Pe))}<tr class="hdq"><td>Debit puncak (m³/s)</td>${H.r.map(x=>`<td>${g(x.qp)}</td>`).join('')}</tr>${baris('Jam puncak',H,x=>x.tp)}${baris('Volume banjir (juta m³)',H,x=>g(x.vol,2))}</table></div>
 <h3 class="hdh">Debit puncak hujan 24, 48, dan 72 jam, semua kala ulang</h3>
 ${GH.kalaRingkas(AM,H.T)}
 ${[0,1,2].map(j=>`<h3 class="hdh">Hidrograf hujan ${(j+1)*24} jam, semua kala ulang</h3>${GH.kala(A,j,L)}${lip('hdkala'+(j+1),`Rincian hujan ${(j+1)*24} jam, semua kala ulang`,GH.kalaTabel(AM,j,H.T))}`).join('')}
 <div class="sm open mt">Bentuk kurva 48 dan 72 jam dapat berbeda antar kala ulang karena kejadian tengahnya berbeda; tahunnya ada di tabel.</div>
 ${M?`<h3 class="hdh">Hidrograf PMF hujan 24, 48, dan 72 jam</h3>${GH.pmf(M,L)}<div class="nt open mt">PMP 48 dan 72 jam adalah taksiran karena faktor Km dibuat untuk hujan 24 jam. Desain akhir memerlukan PMP resmi [data perlu dilengkapi]. <span>PMP resmi berasal dari kajian instansi berwenang dan belum memiliki kotak isian.</span></div><div class="sm open mt" id="hdarf">${GH.arfPmp(H.B)}</div>${lip('hdpmp','Perhitungan PMP 24, 48, dan 72 jam',GH.pmpTabel(H.B,M))}`:''}
 <h3 class="hdh"><span>Rincian ${TJ}</span></h3>
 ${lip('hdjam','Hujan tiap jam dan hidrograf',GH.simulasi(H,L))}
 ${lip('hdhari','Hujan dan resapan tiap hari',`${GH.resapan(H,kering)}<div class="sc" data-tc="1"><table><tr><th>Skenario</th><th>Hari ke-</th><th>Hujan (mm)</th><th>Meresap (mm)</th><th>Meresap (%)</th></tr>${[...H.r.map(x=>[x.n+' hari',x.hari]),['2 hari, tanah kering lagi',kering]].map(([nm,h])=>h.map((d,i)=>`<tr><td>${nm}</td><td>${i+1}</td><td>${g(d.P)}</td><td>${g(d.P-d.Pe)}</td><td>${d.P>0?g((d.P-d.Pe)/d.P*100,0):'-'}</td></tr>`).join('')).join('')}</table></div>
 <div class="sm open mt"><span>Pembagian hujan per hari mengikuti kejadian nyata</span> <span>tahun ${b.thn} (2 hari)</span> <span>dan tahun ${c.thn} (3 hari).</span> <span>Kelompok "tanah kering lagi" hanya pembanding.</span></div>`)}
 ${lip('hdrentang','Semua kejadian di data',`${GH.kejadian(b,L)}${GH.kejadian(c,L)}<div class="sc" data-tc="1"><table><tr><th>Skenario</th><th>Kejadian</th><th>Debit terkecil (m³/s)</th><th>Debit tengah, digunakan (m³/s)</th><th>Debit terbesar (m³/s)</th></tr>${[b,c].map(x=>`<tr><td>${x.n} hari</td><td>${x.semua.length}</td><td>${g(x.semua[0].qp)}</td><td><b>${g(x.qp)}</b></td><td>${g(x.semua[x.semua.length-1].qp)}</td></tr>`).join('')}</table></div>
 <h3 class="hdh">Debit puncak tiap kejadian</h3>${GH.kejadianTabel(b,c)}<div class="sm mt">Total hujannya sama; yang berbeda hanya pembagian hujan antarhari pada tiap kejadian.</div>`)}
 ${lip('hdurut','Pengaruh urutan hari',`${U.map(([x,u])=>GH.urut(x,u,L)).join('')}${GH.urutTabel(U)}<div class="sm mt">Hujan besar di hari terakhir jatuh pada tanah yang sudah jenuh, sehingga debitnya paling besar.</div>`)}
 ${lip('hdpeka','Parameter yang memengaruhi hujan 2 hari',`${GH.peka(K)}${GH.pekaTabel(K)}<div class="sm mt">Satu parameter diubah tiap kali, yang lain tetap.</div>`)}
 ${H.tetap?'<div class="sm mt">Pola PSA 48 atau 72 jam di 5.1 diganti PSA 24 jam per hari di kartu ini, agar hujan berhari-hari tidak dihitung dua kali.</div>':''}`;
 return{h,n:H.r.map(x=>g(x.qp,0)).join(' / ')+' m³/s'}}
function ketLaju(F){const e=$('hdfcket');if(!e)return;const h=F.t?`<span>Dari jenis tanah:</span> <span class="notr">${Object.keys(F.t.luas).sort().map(k=>`HSG ${k} ${f(F.t.luas[k]/F.t.A*100,1)}%`).join(', ')}</span><span>, rata-rata ${g(F.t.fc,2)} mm/jam. Ini taksiran, belum diuji di lapangan.</span>`
  :'<span>[data perlu dilengkapi]</span> <span>Jenis tanah belum diimpor di tab 3, sehingga laju dianggap 0 mm/jam bila kotak ini kosong.</span> '+HidroLokasi.isi('impor');
 if(e.__h!==h){e.__h=h;e.innerHTML=h}const i=$('hdfc'),p=f(F.t?F.t.fc:0,2);if(i&&i.placeholder!==p)i.placeholder=p}
window.HidroSkenarioHarian={laju};// dipakai ekspor Excel
let digambar=null,lapor=false;const tampak=()=>{if(lapor)return true;const b=$('hdbox'),p=b&&b.closest('section');return !!(p&&!p.classList.contains('hid')&&!b.closest('.min'))};
const judul=n=>{const b=$('hdbox');if((b.dataset.nilai||'')===n)return;if(n)b.dataset.nilai=n;else delete b.dataset.nilai;if(typeof ccApply==='function')ccApply(2)};
function segarkan(){const e=$('hdres');if(!e)return;const L=hasilTab5(),k=HidroHss.utama(),F=laju();ketLaju(F);if(digambar&&digambar.L===L&&digambar.k===k&&digambar.v===F.v)return;
 // kartu tertutup: hasil lama dibuang agar angka usang tidak tampil di kepala kartu; dihitung lagi saat dibuka
 if(!tampak()){if(digambar){digambar=null;e.innerHTML='';judul('')}return}
 digambar={L,k,v:F.v};
 $('hdbox').dataset.fc=`${g(F.v,2)} mm/jam`+(F.isi?' (diisi pengguna)':F.t?' menurut kelompok tanah hidrologi (Musgrave, 1955) seperti dimuat dalam TR-55':' karena jenis tanah belum diimpor [data perlu dilengkapi]');// keterangan untuk laporan
let o;try{o=hasil(L,k,F)}catch(err){console.error(err);o={h:'<div class="er mt">Perhitungan gagal. Periksa isian.</div>',n:''}}isiUlang(e,o.h);judul(o.n)}
let tm=0;const nanti=()=>{if(!tm)tm=setTimeout(()=>{tm=0;segarkan()},120)};// tidak diundur oleh pemicu berikutnya
(function pasang(){const o=$('out');if(!o||$('hdbox'))return;const c=document.createElement('div');c.className='card norc';c.id='hdbox';
 c.innerHTML=`<h2>Skenario HSS 1, 2, 3 harian hujan ekstrem</h2><div class="sub kk open">Digunakan untuk menghitung debit banjir rancangan pada Daerah Aliran Sungai (DAS) besar &gt; 5000 ha, di mana hujan ekstrem terjadi selama 24, 48, 72 jam berturut-turut.</div><div id="hdres"></div>
 ${lip('hdfclip','Laju resapan minimum tanah','<div class="g"><div class="fld"><label for="hdfc">Laju resapan minimum <span class="un">(mm/jam)</span></label><input id="hdfc" type="number" step="any" min="0"><small id="hdfcket"></small></div></div>')}
 ${rinci('<b>Cara:</b> hujan terbesar 2 dan 3 hari berturut-turut tiap tahun dihitung dengan distribusi tab 5; tanah makin jenuh dari hari ke hari, tetapi air tetap meresap sebesar laju minimum.','<b>Rujukan:</b> SCS-CN NEH-630 bab 10; laju resapan Musgrave (1955) dalam TR-55; PMP: Hershfield (1961); rentang 90%: Efron &amp; Tibshirani (1993).','<b>Catatan:</b> kartu ini pembanding; debit desain di kartu lain tetap menggunakan hujan 1 hari.')}`;
 c.lapor=ya=>{lapor=ya;c.classList.toggle('norc',!ya);segarkan()};
 o.after(c);c.addEventListener('input',e=>{if(e.target.id==='hdfc')nanti()});
 new MutationObserver(nanti).observe(o,{childList:true});[c.closest('section'),c].forEach(x=>new MutationObserver(nanti).observe(x,{attributes:true,attributeFilter:['class']}));
 if(typeof flowFix==='function')flowFix(2);nanti()})();
})();
