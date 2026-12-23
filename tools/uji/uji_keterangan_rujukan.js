// Uji keterangan kartu: rujukan tab/subbab menunjuk kartu yang benar, penjelasan yang sama tidak berulang,
// tanda "Pembanding", luas DAS di kartu ARF, dan terjemahan EN/ZH/JA. Angka hasil diperiksa uji_angka_kunci.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_keterangan_rujukan.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(bhs,o={})=>{const c=await br.newContext(Object.assign({viewport:{width:1300,height:900}},o));
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},bhs);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd,null,{timeout:90000});await sleep(2500);return pg};
 const baca=pg=>pg.evaluate(()=>{const tx=e=>e?e.textContent.replace(/\s+/g,' '):'',kartu=j=>{const h=[...document.querySelectorAll('main section[id^=p] h2')].find(h=>(h.dataset.k||h.textContent.replace(/^\d+\.\d+\s*/,'')).startsWith(j));return h&&h.closest('.card')};
  const stn=j=>{const k=kartu(j),s=k&&k.querySelector('h2 .stn');return s?s.textContent:''};
  return{no:{met:stn('Pilihan distribusi'),sel:stn('Bobot titik GPM'),kal:stn('Kalibrasi dan validasi'),lap:stn('Laporan hasil perhitungan'),das:stn('Parameter DAS')},
   arf:tx(document.getElementById('arfbox')),a:document.getElementById('iA').value,ci:tx(document.querySelector('#cim').closest('.fld').querySelector('small')),rv:tx(document.querySelector('#rvh').closest('.fld').querySelector('small')),
   da:tx(document.querySelector('#darep').closest('label')),pgm:tx(document.querySelector('#pgm').closest('.fld').querySelector('small')),rc:tx(kartu('Laporan hasil perhitungan').querySelector('.sub')),
   gama:tx(document.getElementById('gOut')),
   sub:['Bobot titik GPM','Hujan wilayah'].map(j=>tx(kartu(j).querySelector('.sub'))),rin:['bobot = luas irisan sub-DAS dengan sel GPM','bobot Wᵢ = Aᵢ ÷ A'].map(t=>tx(document.getElementById('p6')).split(t).length-1),
   tag:['Kepekaan hidrograf','Pembanding software','Skenario otomatis','Pembanding hujan efektif'].map(j=>[...kartu(j).querySelectorAll('.tgb')].map(e=>e.textContent).join()),
   ulang:['p2','p11'].map(i=>(tx(document.getElementById(i)).match(/(hasil utama|tab 5|angka aplikasi|banjir rencana) tidak berubah/gi)||[]).length),
   // rujukan "tab N" di luar tab yang ada
   tab:[...document.querySelectorAll('main section[id^=p]')].flatMap(s=>(tx(s).match(/\(?tab \d+/g)||[])).filter(t=>+t.match(/\d+/)[0]>12)}});
 const [a,en,zh,ja,hp]=await Promise.all([buka('id').then(baca),buka('en').then(baca),buka('zh').then(baca),buka('ja').then(baca),
  buka('id',{viewport:{width:360,height:780},isMobile:true,hasTouch:true}).then(async pg=>{const r={};for(const i of [2,6,11]){await pg.evaluate(i=>document.querySelector(`#nv button[data-i="${i}"]`).click(),i);await sleep(500);r[i]=await pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])}
   r.k=await pg.evaluate(()=>['cerah','gelap'].map(t=>{HidroTema.set(t);const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),L=c=>{const x=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return .2126*x[0]+.7152*x[1]+.0722*x[2]},g=getComputedStyle(document.querySelector('.tgb')),p=L(rgb(g.color)),q=L(rgb(g.backgroundColor));return (Math.max(p,q)+.05)/(Math.min(p,q)+.05)}));return r})]);
 cek('ARF: luas DAS tampil sesuai isian sejak dibuka, rujukan tab 3',a.arf.includes('luas DAS A = '+(+a.a).toFixed(2).replace('.',',')+' km² (tab 3)'),a.arf.match(/luas DAS A.{30}/));
 cek('pilihan distribusi dirujuk ke '+a.no.met+' (selang kepercayaan)',a.no.met==='4.3'&&a.ci==='Diisi di '+a.no.met,[a.ci,a.no]);
 cek('nama kartu lama tidak disebut lagi, juga sesudah kappa diganti',await(await buka('id')).evaluate(async()=>{const k=KAP;setKap(k-.01);setKap(k);await new Promise(r=>setTimeout(r,1500));const t=document.querySelector('main').textContent;return /kappa specified” memakai κ = [-−]?\d,\d+\./.test(t)&&!/Pemilihan metode hujan rencana|Kurva frekuensi dan selang/.test(t)}));
 cek('kalibrasi dirujuk ke tab 7, laporan ke tab 11, laporan lengkap mencakup tab 1–9',a.no.kal.startsWith('7.')&&/di tab 7\. Dipilih di bilah atas tab 5\.$/.test(a.rv)&&a.no.lap.startsWith('11.')&&/\(tab 11\)/.test(a.da)&&/tab 1 sampai 9/.test(a.rc),[a.rv,a.da,a.no]);
 cek('Gama I merujuk kartu Parameter DAS',!/A, L, dan S diambil/.test(a.gama)||a.gama.includes('dari kartu Parameter DAS (tab 3)'),a.gama.slice(0,200));
 cek('3.4 dan 3.5: satu kalimat di kartu, cara menghitung bobot hanya di Rincian',/^Titik GPM berupa grid teratur/.test(a.pgm)&&a.sub.every(t=>(t.match(/\./g)||[]).length===1)&&a.rin.every(n=>n===1),[a.pgm,a.sub,a.rin]);
 cek('empat kartu pembanding bertanda, kalimat berulang hilang',a.tag.every(t=>t==='Pembanding')&&a.ulang.every(n=>n===0),[a.tag,a.ulang]);
 cek('tidak ada rujukan ke tab yang tidak ada',a.tab.length===0,a.tab);
 const sisa=/Pilih cara|Bobot menunjukkan|Titik GPM berupa|Bawaan mengikuti|Distribusi mengikuti|Pembanding|Kala ulang dan pola|Sertakan hasil/;
 [['EN',en],['ZH',zh],['JA',ja]].forEach(([n,x])=>{const t=[x.pgm,x.ci,x.rv,x.da,...x.sub,...x.tag,x.arf];cek(n+': keterangan baru diterjemahkan',!t.some(s=>sisa.test(s)),t.filter(s=>sisa.test(s)).map(s=>s.match(sisa)[0]+' | '+s.slice(0,120)))});
 cek('HP 360 px: halaman tidak melebar; kontras tanda ≥ 4,5:1 terang dan gelap',[2,6,11].every(i=>hp[i][0]<=hp[i][1])&&hp.k.every(v=>v>=4.5),hp);
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
