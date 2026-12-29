// ===== Kartu Kepekaan hidrograf (tab 6) =====
// Tampilan untuk mesin kepekaan.js. Hanya membaca hasil tab 5 (LAST); isian dan hasil tab 5 tidak diubah.
// Dihitung saat kartu dibuka, sekali untuk tiap hasil tab 5, agar pembukaan pekerjaan tidak melambat. Kelas norc: tidak masuk laporan, kecuali saat laporan disusun (kartu.lapor).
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
 const d=H.r[0];if(!(d.vol>0))return '<div class="nt mt">Belum ada limpasan langsung pada hujan rencana ini, sehingga kepekaan tidak dapat dinilai.</div>';
 const mn=H.r.reduce((a,x)=>x.qp<a.qp?x:a),mx=H.r.reduce((a,x)=>x.qp>a.qp?x:a),rentang=j=>H.r.filter(x=>x.jenis===j).map(x=>x.dq),cn=rentang('cn'),lag=rentang('lag'),besar=a=>Math.max(...a.map(Math.abs)),peka=besar(cn)>=besar(lag);
 // data-tc: tabel.js tidak memotong tabel ini, kesembilan skenario selalu tampil
 return `<div class="k mt"><div><b>${g(d.qp)} m³/s</b><span>Qp garis dasar</span></div><div><b>${g(mn.qp)} m³/s</b><span>Qp terkecil</span></div><div class="kmx"><b>${g(mx.qp)} m³/s</b><span>Qp terbesar</span></div></div>
 <p class="kpinti"><b>${peka?'Qp lebih peka terhadap CN.':'Qp lebih peka terhadap lag.'}</b> <span class="notr">CN ±10%: Qp ${persen(cn[0])} / ${persen(cn[1])};</span> <span>lag ±20%</span><span class="notr">: Qp ${persen(lag[0])} / ${persen(lag[1])}.</span></p>
 ${H.sama?'':`<div class="w mt">Qp garis dasar tidak sama dengan tab 5 (${g(H.q5)} m³/s). Jangan gunakan hasil kartu ini.</div>`}
 ${grafik(H,L)}
 <div class="sc mt" data-tc="1"><table class="kptb"><tr><th style="text-align:left">Skenario</th><th>Qp (m³/s)</th><th>Selisih Qp</th><th>Volume (juta m³)</th><th>Selisih volume</th><th>Jam puncak</th></tr>
 ${H.r.map(x=>`<tr${x.jenis==='dasar'?' class="kpd"':''}><td style="text-align:left">${nama(x)}</td><td>${g(x.qp)}</td><td>${x===d?'-':persen(x.dq)}</td><td>${g(x.vol,2)}</td><td>${x===d?'-':persen(x.dv)}</td><td>${x.tp}</td></tr>`).join('')}</table></div>
 ${H.potong?`<div class="nt mt">CN dibatasi paling besar ${HidroKepekaan.CN_MAKS}, sehingga kenaikan CN sebagian kurang dari 10%.</div>`:''}
 ${rinci(`<b>Cara:</b> CN dan lag (waktu respons HSS) diubah terpisah; hujan, pola hujan, dan aliran dasar tetap. ${L.isPMF&&!($('iPa')&&$('iPa').value==='2')?'Untuk PMF, CN AMC II diubah terlebih dahulu lalu dijadikan AMC III.':''}`,'<b>Volume:</b> limpasan langsung tanpa aliran dasar; lag tidak mengubah volume.','<b>Catatan:</b> ±10% dan ±20% adalah rentang uji, bukan batas kesalahan; kesalahan sebenarnya perlu data debit banjir (tab 7).')}`}
// HSS mengikuti kartu Hidrograf banjir; lihat pilihan-hss.js
function isianHss(){const e=$('kphf'),h=HidroHss.kabar('kp','Metode HSS')+'<div class="g">'+HidroHss.fld('kp','kphss','Metode HSS')+'</div>';if(e&&e.__h!==h){e.__h=h;e.innerHTML=h}}
let digambar=null,lapor=false;// {L,k} yang sedang tampil; lapor = laporan sedang disusun
const tampak=()=>{if(lapor)return true;const b=$('kpbox'),p=b&&b.closest('section');return !!(p&&!p.classList.contains('hid')&&!b.closest('.min,details:not([open])'))};
function segarkan(){const b=$('kpbox'),e=$('kpres');if(!b||!e)return;isianHss();const L=hasilTab5(),k=HidroHss.ikut.kp.nilai();if(digambar&&digambar.L===L&&digambar.k===k)return;
 // kartu tertutup: hasil lama dibuang agar angka usang tidak tampil di kepala kartu; dihitung lagi saat dibuka
 if(!tampak()){if(digambar){digambar=null;e.innerHTML=''}return}
 digambar={L,k};try{e.innerHTML=hasil(L,k)}catch(err){console.error(err);e.innerHTML='<div class="er mt">Perhitungan gagal. Periksa isian.</div>'}}
let tm=0;const nanti=()=>{if(!tm)tm=setTimeout(()=>{tm=0;segarkan()},120)};// tidak diundur oleh pemicu berikutnya
(function pasang(){const p2=$('p2'),o=$('out');if(!p2||!o||$('kpbox'))return;const c=document.createElement('div');c.className='card norc';c.id='kpbox';
 c.innerHTML='<h2>Sembilan skenario CN dan lag</h2><div id="kphf"></div><div id="kpres"></div>';
 ($('kpisi')||$('p11')||p2).appendChild(c);
 c.addEventListener('input',e=>e.stopPropagation());// pilihan di kartu ini tidak perlu menghitung ulang tab 5
 c.addEventListener('change',e=>{if(e.target.id==='kphss'){HidroHss.isi('kp',e.target.value);nanti()}});
 c.lapor=ya=>{lapor=ya;c.classList.toggle('norc',!ya);segarkan()};
 new MutationObserver(nanti).observe(o,{childList:true});
 [c.closest('section'),$('kppbox')].forEach(x=>x&&new MutationObserver(nanti).observe(x,{attributes:true,attributeFilter:['class']}));
 {const d=$('kplip');if(d)d.addEventListener('toggle',nanti)}isianHss();nanti()})();
})();
