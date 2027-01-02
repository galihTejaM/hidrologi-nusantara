// Uji unduhan proyek HEC-HMS di kartu 11.4 (proyek-hec-hms.js, tombol #hmspj).
// 1. Tanpa peramban: nama unsur, batas Snyder, basin per kala ulang, hujan di DSS, zip.
// 2. Peramban: zip dari aplikasi berisi parameter kartu 11.4 dan hujan yang sama dengan tab 5; HP 360 px dan laptop, terang dan gelap,
//    Original dan Timbul, 4 bahasa: tidak meluap, tombol sejajar, kontras 4,5:1; Qp Way Apu tetap.
// Pembuktian di HEC-HMS asli terpisah: tools/hec-hms/uji_proyek.js. Tangkapan: UJI_TMP/pt/proyek_hms_*.png. TANPA_LAYAR=1 hanya bagian 1.
const fs=require('fs'),zlib=require('zlib'),sleep=ms=>new Promise(r=>setTimeout(r,ms));const PT=require('./folder').TMP+'/pt/';fs.mkdirSync(PT,{recursive:true});
globalThis.HidroHmsMesin=require('../../www/js/hms-mesin.js');const X=require('../../www/js/proyek-hec-hms.js');
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1200))}};
const urai=b=>{const F={};let p=b.lastIndexOf(Buffer.from([80,75,5,6])),n=b.readUInt16LE(p+10),o=b.readUInt32LE(p+16);while(n--){const m=b.readUInt16LE(o+10),c=b.readUInt32LE(o+16),z=b.readUInt32LE(o+20),l=b.readUInt16LE(o+28),h=b.readUInt32LE(o+42),nm=b.toString('utf8',o+46,o+46+l),d0=h+30+b.readUInt16LE(h+26)+b.readUInt16LE(h+28),d=b.subarray(d0,d0+z),r=m===8?zlib.inflateRawSync(d):d;
 if(zlib.crc32&&zlib.crc32(r)!==c)throw new Error('CRC '+nm);F[nm]=r;o+=46+l+b.readUInt16LE(o+30)+b.readUInt16LE(o+32)}return F};
// rekaman hujan: nilai pertama tiap rekaman, jarak antarrekaman tetap (templat DSS 16 × 240 jam)
const LET=126560,JRK=1336,hujan=(d,j,n)=>[...Array(n)].map((_,i)=>d.readFloatLE(LET+JRK*j+4*i));
const akhir=()=>{console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)};
(async()=>{
 console.log('1. Penyusun berkas');
 const S=(o)=>Object.assign({nm:'A',A:10,cn:75,Ia:16.9,imp:0,lag:2,tp:2,Cp:.6,K:0,X:.2,n:0,B:null},o),P=[1,5,2];
 const s1=[S({nm:'Sub 1',K:2,n:1}),S({nm:'sub: 1',tp:.05}),S({nm:'上游',B:{m:'k',Q0:3}})],s2=s1.map(s=>({...s,cn:88}));
 const r=X.buat({nama:'Dæs "Uji" / 1',model:[{kode:'SubDAS',T:[{T:2,P,S:s1},{T:1.01,P:P.map(v=>v/2),S:s1},{T:'PMF',P:P.map(v=>v*9),S:s2}]}]}),F=r.berkas,nm=F['SubDAS_SCS.basin'].match(/Subbasin: (.+)\r/g).map(x=>x.slice(10,-1));
 cek('nama unsur aman dan unik tanpa membedakan huruf besar',nm.join()==='Sub_1,sub_1_2,Sub_3'&&/^[A-Za-z0-9_-]+$/.test(r.nama),[nm,r.nama]);
 cek('satu basin dipakai bersama, PMF punya sendiri, 6 run',Object.keys(F).filter(k=>/\.basin$/.test(k)).sort().join()==='SubDAS_SCS.basin,SubDAS_SCS_PMF.basin,SubDAS_Snyder.basin,SubDAS_Snyder_PMF.basin'&&r.run.length===6,Object.keys(F));
 cek('Snyder di bawah batas HEC-HMS diganti SCS dan dicatat',r.ganti.join()==='sub_1_2'&&(F['SubDAS_Snyder.basin'].match(/Transform: Snyder/g)||[]).length===2&&F['BACA-DULU.txt'].includes('sub_1_2.'),r.ganti);
 cek('aliran dasar konstan = Recession 1',/Recession Factor: 1\r\n     Initial Baseflow: 3\r/.test(F['SubDAS_SCS.basin']));
 const mc=X.buat({nama:'x',model:[{kode:'SubDAS',T:[{T:2,P,S:s1},{T:5,P,S:s1.map(s=>({...s,K:s.K*.9}))}]}]});cek('alur yang berbeda tiap kala ulang mendapat basin sendiri',!!mc.berkas['SubDAS_SCS_T2.basin']&&!!mc.berkas['SubDAS_SCS_T5.basin']&&!mc.berkas['SubDAS_SCS.basin'],Object.keys(mc.berkas));
 const D=Buffer.from(F['data_hujan.dss']);cek('hujan tertulis di DSS, sisanya nol',D.toString('latin1',0,4)==='ZDSS'&&[P,P.map(v=>v/2),P.map(v=>v*9)].every((p,j)=>hujan(D,j,240).every((v,i)=>v===Math.fround(p[i]||0)))&&hujan(D,3,240).every(v=>v===0));
 cek('nama berkas tidak bentrok di Windows (termasuk DSS yang dibuat HEC-HMS)',(a=>new Set(a).size===a.length)([...Object.keys(F).filter(k=>/\.dss$/.test(k)),r.nama+'.dss',...r.run.map(x=>x+'.dss'),...Object.keys(F).filter(k=>/\.met$/.test(k)).map(k=>k.replace('.met','.dss'))].map(x=>x.toLowerCase())));
 {let e='';try{X.buat({nama:'x',model:[{kode:'DAS_utuh',T:[{T:2,P:Array(241).fill(1),S:[S()]}]}]})}catch(x){e=x.message}cek('hujan lebih panjang dari templat ditolak, tidak dipotong diam-diam',/240 jam/.test(e),e)}
 {const z=urai(Buffer.from(await (await X.zip(r.nama,F)).arrayBuffer()));cek('zip utuh: semua berkas sama isinya',Object.keys(F).every(k=>z[r.nama+'/'+k]&&z[r.nama+'/'+k].equals(Buffer.from(F[k]))))}
 if(process.env.TANPA_LAYAR)return akhir();
 const {chromium}=require('playwright');console.log('2. Kartu 11.4');const br=await chromium.launch(),err=[];
 const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2},LP={viewport:{width:1366,height:820}};
 const buka=async(o,b,t,g)=>{const c=await br.newContext({...o,acceptDownloads:true});await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,t,g])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-tema',t);localStorage.setItem('hidro-gaya',g);sessionStorage.setItem('hidro-contoh','1')},[b,t,g]);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto('http://127.0.0.1:8790/index.html');
  await p.waitForFunction(()=>!document.getElementById('boot')&&typeof LAST!=='undefined'&&LAST&&document.getElementById('hmspj'),null,{timeout:90000});await sleep(1500);
  await p.evaluate(()=>document.querySelector('#nv button[data-i="3"]').click());await sleep(900);
  await p.evaluate(()=>{const b=document.getElementById('hmsbox');if(b.classList.contains('min'))b.querySelector('h2').click();document.getElementById('hms0').open=true;b.scrollIntoView()});await sleep(500);return p};
 const KOMBI=[];for(const [n,o] of [['HP',HP],['laptop',LP]])for(const t of ['cerah','gelap'])for(const g of ['original','timbul'])KOMBI.push([n,o,'id',t,g]);
 KOMBI.push(['HP',HP,'en','cerah','timbul'],['HP',HP,'zh','gelap','original'],['HP',HP,'ja','cerah','original'],['laptop',LP,'en','gelap','timbul']);
 let isi=false;
 for(const [nm,o,b,t,g] of KOMBI){const n=`${nm} ${b} ${t} ${g}`,p=await buka(o,b,t,g);
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.click('#hmspj')]);await sleep(400);
  const u=await p.evaluate(()=>{const k=document.createElement('canvas');k.width=k.height=1;const x=k.getContext('2d',{willReadFrequently:true}),px=c=>{x.clearRect(0,0,1,1);x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},L=c=>{const v=c.slice(0,3).map(a=>{a/=255;return a<=.03928?a/12.92:((a+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   // latar: warna padat terdekat; tombol bergradasi dinilai di tiap warna gradasinya, diambil yang terburuk
   const latar=e=>{const st=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n),gr=/gradient/.test(s.backgroundImage)?(s.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(px):[];if(gr.length&&gr.every(c=>c[3]>.99)){st.push(gr);break}const q=px(s.backgroundColor);st.push([q]);if(q[3]>.99)break}let bg=st.pop();while(st.length){const q=st.pop()[0];bg=bg.map(c=>c.map((v,i)=>i<3?v*(1-q[3])+q[i]*q[3]:1))}return bg};
   const kon=e=>{const f=px(getComputedStyle(e).color);return Math.min(...latar(e).map(q=>{const a=L(f.slice(0,3).map((v,i)=>v*f[3]+q[i]*(1-f[3]))),z=L(q);return(Math.max(a,z)+.05)/(Math.min(a,z)+.05)}))};
   const B=document.getElementById('hmsbox'),T=[...B.querySelectorAll('.mt:has(#hmspj)>.btn')],q=T.map(e=>{const r=e.getBoundingClientRect();return{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),pot:e.scrollWidth>e.clientWidth+1}}),K=[];let nt=0;
   B.querySelectorAll('h2,.sub,.btn,.sm,.sm *,#hms0 *,summary').forEach(e=>{if(!e.checkVisibility()||e.closest('svg'))return;const s=[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.nodeValue).join('').trim();if(!/[\p{L}\p{N}]/u.test(s))return;nt++;const v=kon(e);if(v<4.5)K.push([+v.toFixed(2),s.slice(0,40)])});
   return{q,K,nt,lebih:document.documentElement.scrollWidth-document.documentElement.clientWidth,geser:(e=>e.scrollWidth-e.clientWidth)(document.querySelector('#hms0 .sc')),st:document.getElementById('hmsst').innerText,timbul:document.documentElement.classList.contains('timbul'),teks:[...B.querySelectorAll('h2,.sub,.btn,.mt.norc,#hms0>summary,#hms0 td,#hms0 th,#hms0 .sm,#hmsst')].map(e=>e.innerText).join(' | '),qp:LAST.mS}});
  const [a,c,e]=u.q;cek(`${n}: tiga tombol ${nm==='HP'?'selebar kartu, yang utama di atas':'sebaris'}, teks utuh`,u.q.length===3&&u.q.every(z=>!z.pot&&z.h>=34)&&(nm==='HP'?c.y>a.y&&c.y===e.y&&a.w>=c.w*2&&Math.abs(c.w-e.w)<=2:a.y===c.y&&c.y===e.y),u.q);
  cek(`${n}: kontras ${u.nt} teks ≥ 4,5:1`,u.nt>12&&!u.K.length,u.K);cek(`${n}: tidak meluap, gaya sesuai pilihan`,u.lebih<=0&&u.geser<=1&&u.timbul===(g==='timbul'),[u.lebih,u.geser,u.timbul]);
  cek(`${n}: zip tersimpan, pesan tampil, Qp tetap 518,9`,d.suggestedFilename()==='DAS_Way_Apu_HEC-HMS.zip'&&u.st.includes('DAS_Way_Apu_HEC-HMS.zip')&&Math.abs(u.qp-518.9367906184626)<1e-6,[d.suggestedFilename(),u.st,u.qp]);
  if(b!=='id'){const sisa=u.teks.replace(/BACA-DULU/g,'').match(/\b(Unduh|Salin|laptop:|ekstrak|Bagian|Isi|Semua|Dibagi|Belum|Waduk|Hujan|Tersimpan|Aliran|diganti|utuh)\b/g);cek(`${n}: seluruh teks diterjemahkan`,!sisa||b==='en'&&sisa.every(x=>x==='laptop:'),[sisa,u.teks])}
  await p.locator('#hmsbox').screenshot({path:`${PT}proyek_hms_${nm}_${b}_${t}_${g}.png`});
  if(!isi){isi=true;const fl=await d.path(),z=urai(fs.readFileSync(fl)),N='DAS_Way_Apu/',A=await p.evaluate(()=>{const D=HidroHms.data(),L=LAST;return{sub:D.sub,ord:L.ord,Tk:L.Tk,T:qAll(L).map(q=>q.T),P:qAll(L).map(q=>q.P)}}),bs=z[N+'SubDAS_SCS.basin'].toString(),ang=(k)=>[...bs.matchAll(new RegExp(`^     ${k}: (.+)\\r$`,'gm'))].map(m=>+m[1]),sama=(x,y)=>x.length===y.length&&x.every((v,i)=>Math.abs(v-y[i])<1e-9);
   fs.copyFileSync(fl,PT+'proyek_hms.zip');
   cek('parameter sub-DAS di zip = kartu 11.4',sama(ang('Area'),A.sub.map(s=>s.A))&&sama(ang('Curve Number'),A.sub.map(s=>s.cn))&&sama(ang('Initial Abstraction'),A.sub.map(s=>s.Ia))&&sama(ang('Lag'),A.sub.map(s=>s.lag))&&sama(ang('Muskingum K'),A.sub.filter(s=>s.K>0).map(s=>s.K))&&sama(ang('Muskingum Steps'),A.sub.filter(s=>s.K>0).map(s=>s.n)),{a:ang('Lag'),b:A.sub.map(s=>s.lag)});
   const ds=z[N+'data_hujan.dss'],j=A.T.indexOf(A.Tk),h=hujan(ds,j,A.ord.length);cek('hujan kala ulang terpilih di zip = hyetograf tab 5',h.every((v,i)=>v===Math.fround(A.ord[i])),[h,A.ord]);
   cek('semua kala ulang dan PMF ada, jumlah hujan naik menurut kala ulang',A.T.includes('PMF')&&A.T.every((T,i)=>hujan(ds,i,240).some(v=>v>0)&&(!i||hujan(ds,i,240).reduce((x,y)=>x+y,0)>hujan(ds,i-1,240).reduce((x,y)=>x+y,0)))&&(z[N+'DAS_Way_Apu.run'].toString().match(/^Run: /gm)||[]).length===A.T.length*4,A.T);
   const I=await p.evaluate(async()=>JSON.stringify(await rcIR()));cek('laporan 11.2 memuat isian HEC-HMS tanpa keterangan unduhan',I.includes('Isian HEC-HMS')&&!/BACA-DULU|ekstrak zip|Model DAS/.test(I))}
  await p.context().close()}
 cek('tanpa galat halaman',!err.length,err);await br.close();akhir()})().catch(e=>{console.error(e);process.exit(1)});
