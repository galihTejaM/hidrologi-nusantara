// Uji kartu "Uji dengan HEC-HMS asli" (tab 12, uji-hms.js) dan tabelnya di Lampiran D laporan perhitungan (11.2).
// 1. Tanpa peramban: mesin cara HEC-HMS dihitung ulang pada 17 kasus lalu dibanding hasil HEC-HMS 4.14 asli yang tersimpan
//    (acuan/hec-hms-4.14.json, dibuat tools/hec-hms/uji_mesin.js --simpan), dan angka di kartu sama dengan keduanya.
// 2. Peramban: HP 360 px dan laptop, terang dan gelap, 4 bahasa, laporan, Qp Way Apu tetap.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_hec_hms.js   (GAMBAR=folder menyimpan tangkapan layar; TANPA_LAYAR=1 hanya bagian 1)
const fs=require('fs'),path=require('path'),vm=require('vm');const {KASUS,nse}=require('../hec-hms/uji_mesin.js'),M=require('../../www/js/hms-mesin.js'),A=require('./acuan/hec-hms-4.14.json');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),GB=process.env.GAMBAR;
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
console.log('1. Mesin dan angka kartu terhadap HEC-HMS asli');
const w={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../www/js/uji-hms.js'),'utf8'),{window:w,document:{getElementById:()=>null},f:String});
const U=w.HidroUjiHms,T=U.semua(),BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],[y,m,d]=A.tanggal.split('-').map(Number);
cek('17 kasus yang sama dan urutannya sama di kartu, skrip uji, dan acuan',T.length===17&&T.map(k=>k.key).join()===Object.keys(KASUS).join()&&Object.keys(A.kasus).join()===Object.keys(KASUS).join(),T.map(k=>k.key));
cek('versi dan tanggal kartu = acuan',U.data.versi===A.versi&&U.data.tgl===`${d} ${BLN[m-1]} ${y}`,[U.data.versi,U.data.tgl,A.versi,A.tanggal]);
for(const k of T){const K=KASUS[k.key],h=A.kasus[k.key],r=M.run({dt:K.dt,P:K.P,jam:K.P.length+72,subs:K.subs}),e=nse(h.q,r.q),dq=(r.qp-h.qp)/h.qp*100;
 cek(`${k.key}: mesin lulus (ΔQp ${dq.toFixed(3)}%, NSE ${e.toFixed(6)})`,Math.abs(dq)<=1&&Math.abs(r.tp-h.tp)<=K.dt+1e-4&&e>=0.999,{r:[r.qp,r.tp],h:[h.qp,h.tp]});
 cek(`${k.key}: angka kartu = HEC-HMS tersimpan dan mesin sekarang`,Math.abs(k.qh-h.qp)<=6e-4&&Math.abs(k.qa-r.qp)<=6e-4&&Math.abs(k.th-h.tp)<1e-3&&Math.abs(k.ta-r.tp)<1e-3&&Math.abs(k.dv-(r.vol-h.vol)/h.vol*100)<0.02&&Math.abs(k.nse-Math.floor(e*1e5)/1e5)<1.1e-5,{k,qp:r.qp,tp:r.tp,vol:[r.vol,h.vol],e})}
{const R=U.ringkas();cek('ringkasan kartu benar: 17 lulus, waktu puncak sama, selisih ≤ 0,7%, NSE ≥ 0,9999',R.ok===17&&R.n===17&&R.dt<1e-3&&R.dq<=0.7&&R.nse>=0.9999,R)}
const akhir=()=>{console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)};
if(process.env.TANPA_LAYAR)akhir();
else(async()=>{const {chromium}=require('playwright');console.log('2. Kartu dan laporan');const br=await chromium.launch(),err=[];
 const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},LP={viewport:{width:1366,height:820}};
 const buka=async(o,b,t)=>{const c=await br.newContext(o);await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,t])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-tema',t)},[b,t]);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto('http://127.0.0.1:8790/index.html');
  await Promise.all([p.waitForNavigation({waitUntil:'commit'}),p.waitForFunction(()=>window.HidroProyek&&!document.getElementById('boot'),null,{timeout:90000}).then(()=>p.evaluate(()=>{HidroProyek.create({name:'Uji HEC-HMS asli',meta:{data:'contoh'}})}))]);
  await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&window.HidroProyek&&HidroProyek.current()&&!document.documentElement.classList.contains('restoring')&&!document.getElementById('boot'),null,{timeout:90000});await sleep(1500);
  await p.evaluate(()=>document.querySelector('#nv button[data-i="5"]').click());await sleep(900);
  await p.evaluate(()=>{const b=document.getElementById('ujihmsbox');if(b.classList.contains('min'))b.querySelector('h2').click();b.scrollIntoView()});await sleep(500);return p};
 for(const [nm,o,b,t] of [['HP',HP,'id','cerah'],['HP',HP,'id','gelap'],['HP',HP,'en','cerah'],['HP',HP,'zh','gelap'],['HP',HP,'ja','cerah'],['laptop',LP,'id','cerah'],['laptop',LP,'en','gelap']]){const n=`${nm} ${b} ${t}`,p=await buka(o,b,t);
  const u=await p.evaluate(()=>{const b=document.getElementById('ujihmsbox'),T=b.querySelector('table'),tp=e=>e.checkVisibility();return{lebih:document.documentElement.scrollWidth-document.documentElement.clientWidth,geser:T.parentElement.scrollWidth-T.parentElement.clientWidth,
   kol:[...T.rows[0].cells].filter(tp).length,baris:[...T.rows].filter(r=>r.cells.length>4).length,lulus:b.querySelectorAll('.pbs.l').length,rinci:tp(b.querySelector('details.nrc')),prev:b.previousElementSibling&&b.previousElementSibling.id,
   teks:[...b.querySelectorAll('h2,.sub,.uhr,th,td,.sm,summary')].filter(tp).map(e=>e.innerText).join(' | '),qp:LAST.mS}});
  cek(`${n}: tabel ${o===HP?'empat':'sembilan'} kolom tanpa digeser, 17 kasus`,u.kol===(o===HP?4:9)&&u.lebih<=0&&u.geser<=1&&u.baris===18&&u.lulus===17&&u.rinci===(o===HP),{...u,teks:0});
  cek(`${n}: sesudah kartu Uji acuan; Qp tetap 518,9 m³/s`,u.prev==='benchbox'&&Math.abs(u.qp-518.9367906184626)<1e-6,[u.prev,u.qp]);
  if(b!=='id'){const sisa=u.teks.match(/\b(Kolom|dijalankan|kasus|Selisih|menit|Hujan|Kedap|Lulus|Rincian|asli|aplikasi|Aliran|bawaan|Jam)\b/gi);cek(`${n}: seluruh teks diterjemahkan`,!sisa,sisa)}
  if(o===HP&&b==='id'){await p.evaluate(()=>{document.querySelector('#ujihmsbox details.nrc').open=true});await sleep(200);const l=await p.evaluate(()=>{const e=document.querySelector('#ujihmsbox details.nrc .sc');return[document.documentElement.scrollWidth-document.documentElement.clientWidth,e.scrollWidth-e.clientWidth]});cek(`${n}: rincian tidak meluap`,l[0]<=0&&l[1]<=1,l);await p.evaluate(()=>{document.querySelector('#ujihmsbox details.nrc').open=false})}
  if(GB)await p.locator('#ujihmsbox').screenshot({path:`${GB}/uji_hec_hms_${nm}_${b}_${t}.png`});
  if(nm==='laptop'&&b==='id'){const I=await p.evaluate(async()=>{const I=await rcIR(),i=I.findIndex(x=>x.n==='Lampiran D'),t=I.slice(i).filter(x=>x.t==='tbl');return{cap:t.map(x=>x.cap),n:t[1]&&t[1].rows.length,r:t[1]&&t[1].rows[0],h:t[1]&&t[1].head,src:t[1]&&t[1].src,p:I.slice(i).filter(x=>x.t==='p').map(x=>x.x)}});
   cek('laporan 11.2: Lampiran D memuat tabel HEC-HMS asli, 17 kasus',I.cap.length===2&&/^Tabel D\.2: .*HEC-HMS asli/.test(I.cap[1])&&I.n===17&&I.r[1]==='673,6'&&I.r[2]==='672,0'&&/2 Januari 2027/.test(I.src)&&I.p.some(x=>/17 kasus/.test(x)),I)}
  await p.context().close()}
 cek('tanpa galat halaman',!err.length,err);await br.close();akhir()})();
