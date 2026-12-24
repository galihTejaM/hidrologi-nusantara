// ===== Kartu Skenario HSS 1, 2, 3 harian hujan ekstrem (tab 5, sesudah Debit semua kala ulang dan PMF) =====
// Tampilan untuk mesin hujan-berurutan.js. Hanya membaca hasil tab 5 (LAST): debit desain tab 5 tidak berubah.
// Dihitung saat kartu dibuka, sekali untuk tiap hasil tab 5. Kelas norc: belum masuk laporan 11.2.
(function(){
'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',hasilTab5=()=>typeof LAST!=='undefined'?LAST:null,WARNA=['c1','c2','c3'],LUAS_BESAR=50;// km² = 5000 ha
const tanah=()=>HidroBerurutan.fcTanah(typeof CNC!=='undefined'&&CNC?CNC.cmb:null);
// laju resapan minimum: isian pengguna, selain itu dari jenis tanah, selain itu 0
function laju(){const e=$('hdfc'),v=e&&e.value.trim()!==''?+e.value.replace(',','.'):NaN,t=tanah();return{v:isFinite(v)&&v>=0?v:t?t.fc:0,isi:isFinite(v)&&v>=0,t}}
const KURANG={hss:'Hidrograf tab 5 belum dapat dihitung.',pmf:'[data perlu dilengkapi] PMP 48 dan 72 jam belum ada, jadi pilih kala ulang selain PMF di bilah atas.',harian:'[data perlu dilengkapi] Hujan 2 dan 3 hari memerlukan data hujan harian dari tab 1.',
 tahun:'[data perlu dilengkapi] Hujan 2 dan 3 hari memerlukan data hujan harian sedikitnya 10 tahun.',distribusi:'[data perlu dilengkapi] Distribusi yang dipilih tidak dapat dihitung untuk hujan 2 atau 3 hari. Pilih distribusi lain di tab 4.'};
function grafik(H,L){const q0=L.Qb||0,mx=Math.max(...H.r.map(x=>x.qp)),atas=q0+0.005*(mx-q0);let n=2;H.r.forEach(x=>{let i=x.q.length-1;while(i>n&&x.q[i]<=atas)i--;n=Math.max(n,i+2)});
 const isi=q=>{const a=q.slice(0,n);while(a.length<n)a.push(L.QB.m==='rec'?a[a.length-1]*Math.pow(L.QB.k,1/24):q0);return a};
 return chart({t:'Hidrograf hujan 1, 2, dan 3 hari',k:'skenario-harian',mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:[...Array(n).keys()],xp:'Jam ke-',u:' m³/s',xst:n>60?24:undefined,
  s:H.r.map((x,i)=>({type:'line',c:WARNA[i],n:x.n+' hari',y:isi(x.q),smooth:1,sw:2.4,dash:x.n===2?'7 5':'',z:x.n===2?1:0}))})}
const baris=(nm,H,fn)=>`<tr><td>${nm}</td>${H.r.map(x=>`<td>${fn(x)}</td>`).join('')}</tr>`;
function hasil(L,k,F){const H=HidroBerurutan.hitung(L,k,F.v);if(H.kurang)return{h:`<div class="nt mt">${KURANG[H.kurang]}</div>`,n:''};
 const [a,b,c]=H.r,m=H.r.reduce((x,y)=>y.qp>x.qp?y:x),T=f(L.Tk,L.Tk%1?2:0),kali=(x,y)=>y>0?g(x/y,2):'-';
 const inti=m===a?'<b>Hujan 1 hari memberi debit puncak terbesar.</b>':`<b>Hujan ${m.n} hari memberi debit puncak terbesar,</b> <span>${kali(m.qp,a.qp)} kali hujan 1 hari.</span>`;
 const h=`<p class="hdinti">${inti} <span>Volume banjir 3 hari ${kali(c.vol,a.vol)} kali volume 1 hari.</span></p>
 ${H.naik?'':'<div class="w mt">Hujan rencana 2 atau 3 hari lebih kecil dari hujan yang lebih pendek. Periksa distribusi di tab 4.</div>'}
 ${L.Tk>2*H.tahun?`<div class="sm ingat mt">Kala ulang ${T} tahun jauh di luar ${H.tahun} tahun data, jadi angka ini perkiraan.</div>`:''}
 ${L.A<LUAS_BESAR?`<div class="sm ingat mt">Kartu ini untuk DAS lebih dari 5000 ha; luas DAS ini ${f(L.A*100,0)} ha.</div>`:''}
 ${grafik(H,L)}
 <div class="sc mt" data-tc="1"><table class="hdtb"><tr><th><span>Kala ulang ${T} tahun,</span> <span class="notr">${HidroHss.nama(k)}</span></th>${H.r.map(x=>`<th>${x.n} hari</th>`).join('')}</tr>
 ${baris('Hujan (mm)',H,x=>g(x.P))}${baris('Meresap (mm)',H,x=>g(x.P-x.Pe))}${baris('Hujan efektif (mm)',H,x=>g(x.Pe))}<tr class="hdq"><td>Debit puncak (m³/s)</td>${H.r.map(x=>`<td>${g(x.qp)}</td>`).join('')}</tr>${baris('Jam puncak',H,x=>x.tp)}${baris('Volume banjir (juta m³)',H,x=>g(x.vol,2))}</table></div>
 ${lip('hdhari','Hujan dan resapan tiap hari',`<div class="sc" data-tc="1"><table><tr><th>Skenario</th><th>Hari ke-</th><th>Hujan (mm)</th><th>Meresap (mm)</th><th>Meresap (%)</th></tr>${[b,c].map(x=>x.hari.map((d,i)=>`<tr><td>${x.n} hari</td><td>${i+1}</td><td>${g(d.P)}</td><td>${g(d.P-d.Pe)}</td><td>${d.P>0?g((d.P-d.Pe)/d.P*100,0):'-'}</td></tr>`).join('')).join('')}</table></div>
 <div class="sm mt"><span>Pembagian hujan per hari mengikuti kejadian nyata</span> <span>tahun ${b.thn} (2 hari)</span> <span>dan tahun ${c.thn} (3 hari).</span></div>`)}
 ${lip('hdrentang','Rentang dari semua kejadian di data',`<div class="sc" data-tc="1"><table><tr><th>Skenario</th><th>Kejadian</th><th>Debit terkecil (m³/s)</th><th>Debit tengah, dipakai (m³/s)</th><th>Debit terbesar (m³/s)</th></tr>${[b,c].map(x=>`<tr><td>${x.n} hari</td><td>${x.semua.length}</td><td>${g(x.semua[0].qp)}</td><td><b>${g(x.qp)}</b></td><td>${g(x.semua[x.semua.length-1].qp)}</td></tr>`).join('')}</table></div>
 <div class="sm mt">Total hujannya sama; yang berbeda hanya pembagian hujan antarhari pada tiap kejadian.</div>`)}
 ${H.tetap?'<div class="sm mt">Pola PSA 48 atau 72 jam di 5.1 diganti PSA 24 jam per hari di kartu ini, supaya hujan berhari-hari tidak dihitung dua kali.</div>':''}`;
 return{h,n:H.r.map(x=>g(x.qp,0)).join(' / ')+' m³/s'}}
function ketLaju(F){const e=$('hdfcket');if(!e)return;const h=F.t?`<span>Dari jenis tanah:</span> <span class="notr">${Object.keys(F.t.luas).sort().map(k=>`HSG ${k} ${f(F.t.luas[k]/F.t.A*100,1)}%`).join(', ')}</span><span>, rata-rata ${g(F.t.fc,2)} mm/jam. Ini taksiran, belum diuji di lapangan.</span>`
  :'<span>[data perlu dilengkapi]</span> <span>Jenis tanah belum diimpor di tab 3, jadi laju dianggap 0 mm/jam bila kotak ini kosong.</span>';
 if(e.__h!==h){e.__h=h;e.innerHTML=h}const i=$('hdfc'),p=f(F.t?F.t.fc:0,2);if(i&&i.placeholder!==p)i.placeholder=p}
let digambar=null;const tampak=()=>{const b=$('hdbox'),p=b&&b.closest('section');return !!(p&&!p.classList.contains('hid')&&!b.closest('.min'))};
const judul=n=>{const b=$('hdbox');if((b.dataset.nilai||'')===n)return;if(n)b.dataset.nilai=n;else delete b.dataset.nilai;if(typeof ccApply==='function')ccApply(2)};
function segarkan(){const e=$('hdres');if(!e)return;const L=hasilTab5(),k=HidroHss.utama(),F=laju();ketLaju(F);if(digambar&&digambar.L===L&&digambar.k===k&&digambar.v===F.v)return;
 // kartu tertutup: hasil lama dibuang agar angka usang tidak tampil di kepala kartu; dihitung lagi saat dibuka
 if(!tampak()){if(digambar){digambar=null;e.innerHTML='';judul('')}return}
 digambar={L,k,v:F.v};let o;try{o=hasil(L,k,F)}catch(err){console.error(err);o={h:'<div class="er mt">Hitungan gagal. Periksa isian.</div>',n:''}}isiUlang(e,o.h);judul(o.n)}
let tm=0;const nanti=()=>{if(!tm)tm=setTimeout(()=>{tm=0;segarkan()},120)};// tidak diundur oleh pemicu berikutnya
(function pasang(){const o=$('out');if(!o||$('hdbox'))return;const c=document.createElement('div');c.className='card norc';c.id='hdbox';
 c.innerHTML=`<h2>Skenario HSS 1, 2, 3 harian hujan ekstrem</h2><div class="sub kk open">Digunakan untuk menghitung debit banjir rancangan pada Daerah Aliran Sungai (DAS) besar &gt; 5000 ha, di mana hujan ekstrem terjadi selama 24, 48, 72 jam berturut-turut.</div><div id="hdres"></div>
 ${lip('hdfclip','Laju resapan minimum tanah','<div class="g"><div class="fld"><label for="hdfc">Laju resapan minimum <span class="un">(mm/jam)</span></label><input id="hdfc" type="number" step="any" min="0"><small id="hdfcket"></small></div></div>')}
 ${rinci('<b>Cara:</b> hujan terbesar 2 dan 3 hari berturut-turut tiap tahun dihitung dengan distribusi tab 5; tanah makin jenuh dari hari ke hari, tetapi air tetap meresap sebesar laju minimum.','<b>Rujukan:</b> SCS-CN NEH-630 bab 10; laju resapan Musgrave (1955) dalam TR-55.','<b>Catatan:</b> kartu ini pembanding; debit desain di kartu lain tetap memakai hujan 1 hari.')}`;
 o.after(c);c.addEventListener('input',e=>{if(e.target.id==='hdfc')nanti()});
 new MutationObserver(nanti).observe(o,{childList:true});[c.closest('section'),c].forEach(x=>new MutationObserver(nanti).observe(x,{attributes:true,attributeFilter:['class']}));
 if(typeof flowFix==='function')flowFix(2);nanti()})();
})();
