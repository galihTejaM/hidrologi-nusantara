// Uji kartu ikut berubah: isian satu tab mengubah semua kartu yang memakainya, tanpa menunggu tab dibuka atau pekerjaan dimuat ulang.
// Cara: ubah isian, catat isi kartu, paksa semua kartu digambar ulang, lalu isinya harus sama. Angka tab 9 juga diperiksa dengan hitungan terpisah
// (debit F.J. Mock sebanding dengan luas DAS; peluang Weibull m/(n+1) dengan interpolasi dihitung di berkas ini).
const {chromium}=require('playwright');const {TMP}=require('./folder');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b)),ang=s=>+String(s).replace(/\./g,'').replace(',','.');
const andal=(Q,p)=>{const s=[...Q].sort((a,b)=>b-a),m=p*(s.length+1),i=Math.floor(m);return s[i-1]+(s[i]-s[i-1])*(m-i)};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(contoh,w=1300)=>{const c=await br.newContext({viewport:{width:w,height:w<500?780:900}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(ct=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(ct)sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=700)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(o,t=1300)=>{for(const id in o){const e=document.getElementById(id);if(e.type==='checkbox')e.checked=o[id];else e.value=o[id];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}await diam(t)};
   // tunggu sampai isi kartu tidak berubah lagi selama 700 ms (gambar ulang ditunda sebentar), paling lama 15 detik
   window.diam=async(min=300)=>{let akhir=performance.now();const m=new MutationObserver(()=>{akhir=performance.now()});['out','p0','p1','p6','p7','p10'].forEach(id=>{const e=document.getElementById(id);if(e)m.observe(e,{childList:true,subtree:true})});const t0=akhir;
    while(performance.now()-t0<15000&&(performance.now()-akhir<700||performance.now()-t0<min))await jeda(100);m.disconnect()};
   // isi kartu: teks tanpa tombol dan keterangan ringkas, ditambah nilai isian
   window.isi=(p,nm)=>{const b=rpCardEl(p,nm);if(!b)return null;const c=b.cloneNode(true);c.querySelectorAll('.leaflet-container,.cch,.stn,button').forEach(e=>e.remove());return c.textContent.replace(/\s+/g,' ')+'|'+[...b.querySelectorAll('input,select')].map(e=>e.type==='checkbox'?e.checked:e.value).join(',')};
   window.KARTU=[[6,'Tabel bobot titik GPM'],[6,'Bobot dan hujan wilayah'],[7,'Plotting'],[10,'Evapotranspirasi'],[10,'Debit bulanan'],[1,'Uji kecocokan distribusi'],[1,'Faktor reduksi luas'],[1,'MLE untuk GEV']];
   window.segar=async()=>{const a=KARTU.map(k=>isi(...k));refreshAll();pgRender();daRender();arfIkut();ujiIkut();await diam(900);const b=KARTU.map(k=>isi(...k));return KARTU.map((k,i)=>{if(a[i]===b[i]&&a[i])return'';const x=a[i]||'',y=b[i]||'';let j=0;while(j<x.length&&x[j]===y[j])j++;return k[1]+': '+x.slice(Math.max(0,j-40),j+40)+' → '+y.slice(Math.max(0,j-10),j+40)}).filter(Boolean)};
   window.tab9=()=>{const t=[...rpCardEl(10,'Debit bulanan').querySelectorAll('tr')].find(r=>/Debit andalan Q/.test(r.textContent));return{q80:t.lastElementChild.textContent,Q:daQ().map(r=>r.Q),sub:rpCardEl(10,'Debit bulanan').querySelector('.sub').textContent,A:LAST&&LAST.A}}},contoh);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=sd=>pg.waitForFunction(sd=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||!window.HidroProyek||c.contains('booting')||c.contains('restoring')||document.getElementById('skel')||sd&&(!LAST||!LAST.sd);if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>1500},sd,{timeout:90000,polling:100});
  await pg.goto('http://127.0.0.1:8790/index.html');return pg};

 const tab9=(async()=>{const pg=await buka(true);await pg.siap(true);const a=await pg.evaluate(()=>tab9());
  cek('contoh Way Apu: Q80 tahunan 1,65 m³/s = peluang Weibull hitungan terpisah',a.q80==='1,65'&&Math.abs(andal(a.Q,.8)-1.65)<.005,a.q80);
  const b=await pg.evaluate(async()=>{await ubah({iA:'225'});return tab9()});
  cek('luas DAS 451,26 → 225 km²: debit tab 9 ikut, sebanding dengan luas',b.A===225&&b.sub.includes('A = 225,00')&&Math.abs(ang(b.q80)-andal(a.Q,.8)*225/451.26)<.006&&rel(b.Q[7],a.Q[7]*225/451.26)<1e-9,[b.q80,b.sub]);
  const c=await pg.evaluate(async()=>{await ubah({yr0:'2010'});return{...tab9(),basi:await segar()}});
  cek('rentang tahun mulai 2010: tab 9 memakai 15 tahun, Q80 2,07 m³/s',c.Q.length===180&&c.sub.includes('2010–2024')&&c.q80==='2,07'&&Math.abs(andal(c.Q,.8)-2.07)<.005,[c.q80,c.Q.length]);
  cek('rentang tahun: bobot hujan wilayah (tab 3) dan peta tab 10 ikut',!c.basi.length,c.basi);
  const k=await pg.evaluate(async()=>{const o={};for(const m of ['mock','nreca']){await ubah({damod:m});document.querySelector('#nv button[data-i="10"]').click();const t=tab9();for(let i=0;i<50&&!((document.querySelector('.sbxg')||{}).textContent||'').includes('Q80 '+t.q80);i++)await jeda(100);o[m]=[t.q80,(document.querySelector('.sbxg')||{}).textContent]}return o});
  cek('kapsul Q80 di kepala tab 9 = tabel, untuk Mock maupun NRECA',Object.values(k).every(([q,s])=>s&&s.includes(`Q80 ${q} m³/s`))&&k.mock[0]!==k.nreca[0],k);
  await pg.context().close()})();

 const koreksi=(async()=>{const pg=await buka(true);await pg.siap(true);
  const a=await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="4"]').click();await jeda(900);await ubah({bcuse:true});return{t:isi(6,'Tabel bobot titik GPM'),d:tab9().sub,qp:LAST.mS,basi:await segar()}});
  cek('koreksi bias dipakai: tab 3, tab 9, dan peta memakai hujan terkoreksi',/GPM terkoreksi/.test(a.t)&&/terkoreksi/.test(a.d)&&!a.basi.length,[a.basi,a.d]);
  const b=await pg.evaluate(async()=>{await ubah({bcuse:false});return{t:isi(6,'Tabel bobot titik GPM'),q:tab9().q80,qp:LAST.mS,basi:await segar()}});
  cek('koreksi bias dilepas: semua kembali, Qp 518,9 m³/s',/GPM belum terkoreksi/.test(b.t)&&b.q==='1,65'&&Math.abs(b.qp-518.94)<.05&&!b.basi.length,b);await pg.context().close()})();

 const distribusi=(async()=>{const pg=await buka(true);await pg.siap(true);
  const a=await pg.evaluate(async()=>{const d=()=>rpCardEl(1,'Uji kecocokan distribusi'),o={};d().querySelector('details').open=true;await ubah({mrM:'gumbel'});o.gum=d().querySelector('.gsel').textContent;o.buka=d().querySelector('details').open;o.cc=d().className;o.arf=isi(1,'Faktor reduksi luas');o.basi=await segar();
   await ubah({mrM:'gevK'});const m0=isi(1,'MLE untuk GEV'),g0=isi(1,'Uji kecocokan distribusi');await ubah({kap:'0.05'});o.kap=[m0!==isi(1,'MLE untuk GEV'),g0!==isi(1,'Uji kecocokan distribusi'),/κ tetap = 0,0500/.test(isi(1,'MLE untuk GEV'))];o.basi2=await segar();o.no=[...document.querySelectorAll('#p1 h2 .stn')].map(e=>e.textContent);o.mr=d().nextElementSibling.id;return o});
  cek('distribusi Gumbel dipilih di 4.5: tanda "terpilih" di uji kecocokan dan kartu ARF ikut',/^Gumbel terpilih/.test(a.gum)&&/R24 \(Gumbel, mm\)/.test(a.arf)&&!a.basi.length,[a.basi,a.gum]);
  cek('lipatan yang terbuka tetap terbuka, kartu tetap bisa diringkas, urutan dan nomor kartu tetap',a.buka&&/\bcc\b/.test(a.cc)&&a.mr==='mrbox'&&a.no.every((n,i)=>n==='4.'+(i+1)),[a.buka,a.cc,a.mr,a.no]);
  cek('kappa 0,05: uji kecocokan dan MLE ikut',a.kap.every(Boolean)&&!a.basi2.length,[a.kap,a.basi2]);await pg.context().close()})();

 const batas=(async()=>{const pg=await buka(true,360);await pg.siap(true);
  const a=await pg.evaluate(async()=>{const s=()=>document.querySelector('.sdmod').textContent,o={a:s()};await ubah({iA:'430'});o.b=s();o.sd=!!LAST.sd;await ubah({iA:'451.26'});o.c=s();return o});
  cek('3.3: luas DAS beda lebih dari 2% dari jumlah sub-DAS dijelaskan dengan kedua luasnya',/model sub-DAS/.test(a.a)&&!a.sd&&/430,00 km²/.test(a.b)&&/451,26 km²/.test(a.b)&&!/belum dibagi/.test(a.b)&&/model sub-DAS/.test(a.c)&&!/berbeda/.test(a.c),a);
  const t=await pg.evaluate(async()=>{const s=()=>document.querySelector('#iTd~small').textContent,o={a:s()};await ubah({iTd:'24'});o.q24=LAST.mS;o.s24=s();await ubah({iTd:'72'});o.q72=LAST.mS;o.s72=s();o.isian=$('#iTd').value;o.bilah=document.getElementById('qbi').textContent;document.querySelector('#nv button[data-i="2"]').click();await jeda(900);const c=$('#iTd').closest('.cc');if(c&&c.classList.contains('min'))c.querySelector('h2').click();await jeda(300);$('#iTd').scrollIntoView({block:'center'});await jeda(300);o.w=document.documentElement.scrollWidth;o.h=document.querySelector('#iTd~small').getBoundingClientRect().height;return o});
  await pg.screenshot({path:TMP+'/uji-segar-hp.png'});
  const u=await pg.evaluate(async()=>{const s=()=>document.querySelector('#iTd~small').textContent,o={};await ubah({iHy:'psa72'});o.tetap=s();await ubah({iHy:'td',iTd:'6'});o.akhir=s();o.q=LAST.mS;return o});
  cek('durasi 72 jam: isian tidak diubah, keterangan menyebut hitungan memakai 24 jam',t.a==='1–24 jam'&&t.s24===t.a&&t.isian==='72'&&t.q72===t.q24&&/Isian 72 jam dihitung sebagai 24 jam/.test(t.s72)&&/durasi 24 jam/.test(t.bilah),t);
  cek('HP 360 px: keterangan tampil tanpa geser samping',t.w<=361&&t.h>20,[t.w,t.h]);
  cek('pola berdurasi tetap (PSA-007 72 jam) tanpa keterangan; durasi 6 jam kembali 518,9 m³/s',u.tetap==='1–24 jam'&&u.akhir==='1–24 jam'&&Math.abs(u.q-518.94)<.05,u);
  await pg.context().close()})();

 const kosong=(async()=>{const pg=await buka(false,360);await pg.waitForFunction(()=>window.HidroProyek&&typeof HidroProyek.create==='function',null,{timeout:60000});
  await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji kosong',meta:{awal:'kosong'}})})]);await pg.waitForTimeout(800);await pg.siap(false);
  const o=await pg.evaluate(async()=>{await ubah({iA:'120',iL:'18',iLc:'8',iS:'0.02',iCN:'80',dalat:'-2.5'});const k=rpCardEl(10,'Debit bulanan');return{A:LAST&&LAST.A,s:k?k.querySelector('.sub').textContent:document.getElementById('p10').textContent.trim().slice(0,80)}});
  cek('pekerjaan kosong: luas dan lintang yang diisi langsung dipakai tab 9',o.A===120&&(/A = 120,00/.test(o.s)||/belum cukup/.test(o.s)),o);await pg.context().close()})();
 await Promise.all([tab9,koreksi,distribusi,batas,kosong].map(x=>x.catch(e=>cek('uji berjalan sampai selesai',false,e.message))));
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
