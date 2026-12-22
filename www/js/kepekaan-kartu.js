// ===== Kartu Kepekaan hidrograf (tab 5, sesudah Cek kewajaran) =====
// Tampilan untuk mesin kepekaan.js. Hanya membaca hasil tab 5 (LAST); isian dan hasil tab 5 tidak diubah.
// Dihitung saat kartu dibuka, sekali untuk tiap hasil tab 5, agar pembukaan pekerjaan tidak melambat. Kelas norc: tidak masuk laporan Word/PDF.
(function(){
'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',hasilTab5=()=>typeof LAST!=='undefined'?LAST:null;
const persen=v=>{if(!isFinite(v))return '-';const a=f(Math.abs(v),1);return (Math.abs(v)<0.05?'':v>0?'+':'−')+a+'%'};
const nama=s=>s.jenis==='dasar'?'Garis dasar':[s.c?`CN ${s.c<0?'−':'+'}10%`:'',s.l?`lag ${s.l<0?'−':'+'}20%`:''].filter(Boolean).join(', ');
// warna = faktor yang diubah, garis putus = nilai diturunkan; kombinasi abu tipis dengan pola garis berbeda
const PUTUS={'-1,-1':'2 4','-1,1':'8 4','1,-1':'8 3 2 3','1,1':''};
const gaya=s=>s.jenis==='dasar'?{c:'tx',sw:3.5,z:2}:s.jenis==='cn'?{c:'c1',dash:s.c<0?'6 4':'',z:1}:s.jenis==='lag'?{c:'c2',dash:s.l<0?'6 4':'',z:1}:{c:'mu',sw:1.1,dash:PUTUS[s.c+','+s.l]};
function grafik(H,L){const Q0=L.Qb||0,atas=Q0+0.005*(Math.max(...H.r.map(x=>x.qp))-Q0);let n=2;H.r.forEach(x=>{let i=x.q.length-1;while(i>n&&x.q[i]<=atas)i--;n=Math.max(n,i+2)});n=Math.min(n,H.r[0].q.length);
 return chart({t:'Kepekaan hidrograf terhadap CN dan lag',k:'kepekaan',mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:[...Array(n).keys()],xp:'Jam ke-',u:' m³/s',cap:'<span>Garis berwarna putus-putus = nilai diturunkan; garis abu tipis = kombinasi.</span>',
  s:H.r.map(x=>Object.assign({type:'line',n:nama(x),y:x.q.slice(0,n),smooth:1,pk:x.jenis==='dasar'?1:0},gaya(x)))})}
function hasil(L,k){const H=L&&HidroKepekaan.hitung(L,k);if(!H)return '<div class="nt mt">Hidrograf tab 5 belum dapat dihitung.</div>';
 const d=H.r[0];if(!(d.vol>0))return '<div class="nt mt">Belum ada limpasan langsung pada hujan rencana ini, jadi kepekaan tidak dapat dinilai.</div>';
 const mn=H.r.reduce((a,x)=>x.qp<a.qp?x:a),mx=H.r.reduce((a,x)=>x.qp>a.qp?x:a),rentang=j=>H.r.filter(x=>x.jenis===j).map(x=>x.dq),cn=rentang('cn'),lag=rentang('lag'),besar=a=>Math.max(...a.map(Math.abs)),peka=besar(cn)>=besar(lag);
 // data-tc: tabel.js tidak memotong tabel ini, kesembilan skenario selalu tampil
 return `<div class="k mt"><div><b>${g(d.qp)} m³/s</b><span>Qp garis dasar</span></div><div><b>${g(mn.qp)} m³/s</b><span>Qp terkecil</span></div><div class="kmx"><b>${g(mx.qp)} m³/s</b><span>Qp terbesar</span></div></div>
 <p class="kpinti"><b>${peka?'Qp lebih peka terhadap CN.':'Qp lebih peka terhadap lag.'}</b> <span class="notr">CN ±10%: Qp ${persen(cn[0])} / ${persen(cn[1])};</span> <span>lag ±20%</span><span class="notr">: Qp ${persen(lag[0])} / ${persen(lag[1])}.</span></p>
 ${H.sama?'':`<div class="w mt">Qp garis dasar tidak sama dengan tab 5 (${g(H.q5)} m³/s). Jangan pakai hasil kartu ini.</div>`}
 ${grafik(H,L)}
 <div class="sc mt" data-tc="1"><table class="kptb"><tr><th style="text-align:left">Skenario</th><th>Qp (m³/s)</th><th>Selisih Qp</th><th>Volume (juta m³)</th><th>Selisih volume</th><th>Jam puncak</th></tr>
 ${H.r.map(x=>`<tr${x.jenis==='dasar'?' class="kpd"':''}><td style="text-align:left">${nama(x)}</td><td>${g(x.qp)}</td><td>${x===d?'-':persen(x.dq)}</td><td>${g(x.vol,2)}</td><td>${x===d?'-':persen(x.dv)}</td><td>${x.tp}</td></tr>`).join('')}</table></div>
 <div class="sm">Volume = volume limpasan langsung (tanpa aliran dasar).</div>
 ${H.potong?`<div class="nt mt">CN dibatasi paling besar ${HidroKepekaan.CN_MAKS}, jadi kenaikan CN sebagian kurang dari 10%.</div>`:''}
 <div class="nt mt"><b>Kualitas analisa: uji kepekaan.</b> <span>Rentang ±10% dan ±20% adalah rentang uji, bukan batas kesalahan.</span> <span>Kesalahan sebenarnya perlu data debit banjir teramati (tab 7).</span> <b>[data perlu dilengkapi]</b></div>
 <details class="nrc"><summary>Cara hitung dan asumsi</summary><div>
 <p>${H.cnMin===H.cnMax?`CN dasar ${g(H.cnMin)}.`:`CN dasar tiap sub-DAS ${g(H.cnMin)} s.d. ${g(H.cnMax)}.`} <span>${L.sd?'Hidrograf dari model sub-DAS dan penelusuran Muskingum, sama dengan tab 5.':'Hidrograf dari DAS utuh, sama dengan tab 5.'}</span></p>
 <p>Lag = waktu respons HSS: tc untuk SCS, tp untuk Snyder, TL untuk ITB, tg untuk Nakayasu. Waktu tempuh di alur sungai antar sub-DAS tidak dikalikan.</p>
 <p>CN dan lag diubah terpisah: perubahan CN tidak ikut mengubah lag. Lag tidak mengubah volume limpasan, hanya bentuk dan puncak hidrograf.</p>
 ${L.isPMF&&!($('iPa')&&$('iPa').value==='2')?'<p>Untuk PMF, CN AMC II diubah dulu lalu dijadikan AMC III.</p>':''}
 <p>Hujan rencana, pola hujan, dan aliran dasar tetap. Parameter lain satu per satu ada di tab 6, Uji sensitivitas debit puncak.</p></div></details>`}
const pilihan=()=>{const it='ITB-'+((hasilTab5()||{}).itV||'1');return[['S','HSS SCS'],['N','HSS Snyder'],['I','HSS '+it],['K','HSS Nakayasu']]};
let digambar=null;// {L,k} yang sedang tampil
const tampak=()=>{const p=$('p2'),b=$('kpbox');return !!(p&&b&&!p.classList.contains('hid')&&!b.classList.contains('min'))};
function segarkan(){const b=$('kpbox'),e=$('kpres'),s=$('kphss');if(!b||!e||!s)return;const L=hasilTab5(),k=s.value;if(digambar&&digambar.L===L&&digambar.k===k)return;
 // kartu tertutup: hasil lama dibuang agar angka usang tidak tampil di kepala kartu; dihitung lagi saat dibuka
 if(!tampak()){if(digambar){digambar=null;e.innerHTML=''}return}
 const it=s.querySelector('option[value="I"]'),nm=pilihan()[2][1];if(it.textContent!==nm)it.textContent=nm;
 digambar={L,k};try{e.innerHTML=hasil(L,k)}catch(err){console.error(err);e.innerHTML='<div class="er mt">Hitungan gagal. Periksa isian.</div>'}}
let tm=0;const nanti=()=>{if(!tm)tm=setTimeout(()=>{tm=0;segarkan()},120)};// tidak diundur oleh pemicu berikutnya
(function pasang(){const p2=$('p2'),o=$('out');if(!p2||!o||$('kpbox'))return;const c=document.createElement('div');c.className='card norc';c.id='kpbox';
 c.innerHTML=`<h2>Kepekaan hidrograf terhadap CN dan lag</h2><span class="tgb">Pembanding</span><div class="sub">Tujuan: melihat perubahan debit banjir bila CN atau lag meleset.</div>
 <details class="nrc" id="kptuju"><summary>Fungsi dan tujuan kartu ini</summary><div><p>Sembilan skenario: garis dasar, CN ±10%, lag ±20%, dan kombinasinya.</p><ul>
 <li>Menunjukkan parameter yang paling menentukan Qp, agar parameter itu diperiksa atau dikalibrasi lebih dulu.</li>
 <li>Memberi rentang Qp dan volume sebagai bahan pertimbangan perencanaan, bukan hanya satu angka.</li>
 <li>Memperlihatkan perubahan bentuk hidrograf dan waktu puncak, misalnya untuk menilai tampungan dan peringatan dini.</li>
 <li>Menjadi bahan penjelasan kepada pemeriksa tentang ketidakpastian CN dan lag.</li></ul>
 <p>Kartu ini tidak menggantikan kalibrasi dan tidak menetapkan debit banjir rencana. Debit rencana tetap dari Hidrograf banjir di tab 5.</p></div></details>
 <div class="g"><div class="fld"><label for="kphss">Metode HSS</label><select id="kphss">${pilihan().map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div></div><div id="kpres"></div>`;
 const h=$('hmsbox');if(h&&h.parentNode)h.before(c);else p2.appendChild(c);
 c.addEventListener('input',e=>e.stopPropagation());// pilihan di kartu ini tidak perlu menghitung ulang tab 5
 c.addEventListener('change',e=>{if(e.target.id==='kphss')nanti()});
 new MutationObserver(nanti).observe(o,{childList:true});
 [p2,c].forEach(x=>new MutationObserver(nanti).observe(x,{attributes:true,attributeFilter:['class']}));nanti()})();
})();
