// Uji perkiraan debit musim dari prediksi musim BMKG (www/js/musim.js).
// Data ZOM, periode musim dari ZOM, saran ZOM dari lokasi DAS (Way Apu dan DAS uji di Semarang),
// hitung ulang tahun analog dan rentang debit secara independen dari daQ(), cara skala, simpan/pulih isian.
// Siapkan: npx http-server www -p 8790   (atau python3 -m http.server 8790 --directory www)   lalu: node tools/uji/uji_musim.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,l,info='')=>{l?ok++:gagal++;console.log(' ',l?'✓':'✗',n,l?'':info)};
const med=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});await sleep(1500);
 for(let i=0;i<9;i++){await pg.evaluate(i=>{const b=document.querySelectorAll('#nv button')[i];if(b)b.click()},i);await sleep(700)}
 await pg.evaluate(()=>{const b=[...document.querySelectorAll('#nv button')].find(b=>/andalan/i.test(b.textContent));b.click()});
 await pg.waitForFunction(()=>window.HidroMusim&&HidroMusim._uji.SAR(),null,{timeout:30000});await sleep(500);

 console.log('Data ZOM (buku BMKG Pemutakhiran PMH 2026/2027)');
 const D=await pg.evaluate(async()=>{await HidroMusim.muat();const B=HidroMusim._uji.BYK(),a=Object.values(B),s={};a.forEach(z=>{const k=z.sifat||z.sifat1;s[k]=(s[k]||0)+1});return{n:a.length,s,m4:B.MALUKU_04}});
 cek('699 ZOM',D.n===699,D.n);cek('sifat AN 165 / N 486 / BN 48 (sama dengan buku)',D.s.AN===165&&D.s.N===486&&D.s.BN===48,JSON.stringify(D.s));
 cek('MALUKU_04: DES III, AN, puncak FEB, 25 dasarian',D.m4.awal==='DES III'&&D.m4.sifat==='AN'&&D.m4.puncak==='FEB'&&D.m4.pjg==='25',JSON.stringify(D.m4));

 console.log('Periode musim dari ZOM');
 const J=await pg.evaluate(()=>{const B=HidroMusim._uji.BYK(),j=k=>HidroMusim.jendela(B[k]);return{m4:j('MALUKU_04'),m2:j('MALUKU_02'),m10:j('MALUKU_10'),a4:j('ACEH_04'),a7:j('ACEH_07')}});
 cek('DES III, 25 dasarian → Des 2026, 9 bulan',J.m4.s===11&&J.m4.y===2026&&J.m4.L===9,JSON.stringify(J.m4));
 cek('zona satu musim → Sep 2026, 6 bulan',J.m2.s===8&&J.m2.y===2026&&J.m2.L===6,JSON.stringify(J.m2));
 cek('MAR III, 22 dasarian → Mar 2027, 8 bulan',J.m10.s===2&&J.m10.y===2027&&J.m10.L===8,JSON.stringify(J.m10));
 cek('SUDAH MH, 17 dasarian → Nov 2026, 6 bulan',J.a4.s===10&&J.a4.y===2026&&J.a4.L===6,JSON.stringify(J.a4));
 cek('SEP I, 30 dasarian → Sep 2026, 10 bulan',J.a7.s===8&&J.a7.y===2026&&J.a7.L===10,JSON.stringify(J.a7));

 console.log('Saran ZOM dari lokasi DAS');
 const S1=await pg.evaluate(()=>({k:HidroMusim._uji.SAR().map(z=>z.k),m:HidroMusim._uji.SARmsg()}));
 cek('DAS Way Apu → Kabupaten Buru',/Kabupaten Buru/.test(S1.m),S1.m);
 cek('saran memuat MALUKU_01–06 (Pulau Buru) dan tidak ada ZOM provinsi lain',['MALUKU_01','MALUKU_02','MALUKU_03','MALUKU_04','MALUKU_05','MALUKU_06'].every(k=>S1.k.includes(k))&&S1.k.every(k=>k.startsWith('MALUKU_')),S1.k.join(','));
 const S2=await pg.evaluate(async()=>{const simpan=PG.polys;PG.polys=[{name:'uji',on:true,rings:[[[110.38,-7.02],[110.46,-7.02],[110.46,-6.96],[110.38,-6.96],[110.38,-7.02]]]}];
  try{await HidroMusim.saran();return{k:HidroMusim._uji.SAR().map(z=>z.k+' '+z.daerah),m:HidroMusim._uji.SARmsg()}}finally{PG.polys=simpan;await HidroMusim.saran()}});
 cek('DAS uji di Semarang → Kota Semarang',/Kota Semarang/.test(S2.m),S2.m);
 cek('saran Semarang: ZOM JATENG yang menyebut Semarang',S2.k.length>0&&S2.k.every(k=>k.startsWith('JATENG_'))&&/Semarang/i.test(S2.k[0]),S2.k.slice(0,4).join(' | '));

 console.log('Hitung tahun analog (diulang independen dari daQ)');
 for(const [nama,z] of [['MALUKU_04 (AN) 100 %',[{k:'MALUKU_04',w:100}]],['MALUKU_05 (BN) 100 %',[{k:'MALUKU_05',w:100}]],['MALUKU_04 60 % + MALUKU_05 40 %',[{k:'MALUKU_04',w:60},{k:'MALUKU_05',w:40}]],['MALUKU_02 (N, satu musim)',[{k:'MALUKU_02',w:100}]]]){
  const o=await pg.evaluate(z=>{HidroMusim._set(JSON.stringify({z}));const R=HidroMusim.hitung();return{R:{lo:R.lo,hi:R.hi,p:R.p,cara:R.cara,an:R.an.map(m=>m.y),lo3:R.lo3,mid3:R.mid3,hi3:R.hi3,Qn:R.Qn,Qd:R.Qd,q:R.q},M:daQ().map(r=>({y:r.y,mo:r.mo,P:r.P,Q:r.Q}))}},z);
  const R=o.R,p=R.p,ix={};o.M.forEach(r=>ix[r.y*12+r.mo]=r);const ys=[...new Set(o.M.map(r=>r.y))],ms=[];
  for(const y of ys){const rs=[];for(let j=0;j<p.L;j++){const r=ix[y*12+p.s+j];if(r)rs.push(r)}if(rs.length===p.L)ms.push({y,P:rs.reduce((s,r)=>s+r.P,0),Q:rs.map(r=>r.Q)})}
  const Pn=ms.reduce((s,m)=>s+m.P,0)/ms.length,B={AN:[1.15,1e9],N:[0.85,1.15],BN:[0,0.85]},bw=z.reduce((s,x)=>s+x.w,0);
  const zz=await pg.evaluate(z=>z.map(x=>{const b=HidroMusim._uji.BYK()[x.k];return b.sifat||b.sifat1}),z);
  const lo=z.reduce((s,x,i)=>s+x.w/bw*B[zz[i]][0],0),hi=z.reduce((s,x,i)=>s+x.w/bw*B[zz[i]][1],0);
  const an=ms.filter(m=>m.P/Pn>=lo-1e-9&&m.P/Pn<=hi+1e-9);
  console.log(' ',nama,'→',`${['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][p.s]} ${p.y}, ${p.L} bln; rentang ${lo.toFixed(3)}–${hi>1e8?'∞':hi.toFixed(3)}; analog ${an.length}/${ms.length}: ${an.map(m=>m.y).join(' ')}`);
  cek('rentang hujan musim Σw·batas',Math.abs(R.lo-lo)<1e-9&&(!isFinite(R.hi)?hi>1e8:Math.abs(R.hi-hi)<1e-9),`app ${R.lo}–${R.hi}`);
  cek('daftar tahun analog sama',an.map(m=>m.y).join()===R.an.join(),`app ${R.an.join()}`);
  if(an.length>=2){const e=Math.max(...R.mid3.map((v,j)=>Math.abs(v-med(an.map(m=>m.Q[j])))),...R.lo3.map((v,j)=>Math.abs(v-Math.min(...an.map(m=>m.Q[j])))),...R.hi3.map((v,j)=>Math.abs(v-Math.max(...an.map(m=>m.Q[j])))));
   cek('debit terendah/tengah/tertinggi per bulan (beda maks. m³/s)',e<1e-9,e)}
  const eN=Math.max(...R.Qn.map((v,j)=>Math.abs(v-ms.reduce((s,m)=>s+m.Q[j],0)/ms.length)));cek('rata-rata semua tahun per bulan',eN<1e-9,eN);
  cek('urutan terendah ≤ tengah ≤ tertinggi',R.mid3.every((v,j)=>R.lo3[j]<=v+1e-12&&v<=R.hi3[j]+1e-12))}

 console.log('Cara skala (tahun analog < 2)');
 const K=await pg.evaluate(()=>{const S=HidroMusim._uji.SIFAT,a=S.AN.lo;S.AN.lo=1.5;try{HidroMusim._set(JSON.stringify({z:[{k:'MALUKU_04',w:100}]}));const q0=daQ().map(r=>r.Q),R=HidroMusim.hitung(),q1=daQ().map(r=>r.Q);
  return{cara:R.cara,fk:R.fk,an:R.an.length,lo3:R.lo3,mid3:R.mid3,hi3:R.hi3,Qn:R.Qn,sama:q0.every((v,i)=>v===q1[i]),sk:window.daSkala}}finally{S.AN.lo=a}});
 cek('memakai cara skala',K.cara==='skala'&&K.an<2,JSON.stringify({cara:K.cara,an:K.an}));
 cek('faktor skala 1,5 / tengah / maks. rasio data',K.fk&&Math.abs(K.fk[0]-1.5)<1e-9&&K.fk[2]>=1.65-1e-9,JSON.stringify(K.fk));
 cek('debit naik bersama faktor hujan (rata-rata 12 bulan)',K.lo3.reduce((a,b)=>a+b)<=K.mid3.reduce((a,b)=>a+b)&&K.mid3.reduce((a,b)=>a+b)<=K.hi3.reduce((a,b)=>a+b));
 cek('skala hujan dilepas setelah dihitung (debit biasa tidak berubah)',K.sama&&K.sk==null);

 console.log('Tampilan, simpan dan pulih isian');
 await pg.evaluate(()=>{HidroMusim._set('{"z":[]}');daRender()});await sleep(400);
 await pg.evaluate(()=>{const h=document.querySelector('#msbox.min>h2,.cc.min:has(#msbox)>h2');if(h)h.click()});await sleep(500); // HP: kartu ini teringkas bawaan
 await pg.click('#msbox [data-mstambah="MALUKU_04"]');await sleep(600);
 const V=await pg.evaluate(()=>({h:document.getElementById('msset').value,snap:HidroProyek.snapshot()['#msset'],t:document.getElementById('msbox').textContent}));
 cek('tombol + menambah ZOM, bobot 100 %',JSON.parse(V.h).z[0].k==='MALUKU_04'&&JSON.parse(V.h).z[0].w===100,V.h);
 cek('isian ikut tersimpan di pekerjaan (#msset)',V.snap===V.h,V.snap);
 cek('hasil tampil: tabel debit dan tahun serupa',/tahun serupa/.test(V.t)&&/Rata-rata semua tahun/.test(V.t));
 await pg.fill('#msbox [name=msq]','lhokseumawe');await sleep(300);
 cek('kotak cari menemukan ACEH_03 (Kota Lhokseumawe)',await pg.evaluate(()=>!!document.querySelector('#mscari [data-mstambah="ACEH_03"]')));
 await pg.evaluate(()=>{const e=document.querySelector('#msbox [name=msl]');e.value='6';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(400);
 cek('ubah lama musim → 6 bulan tersimpan',await pg.evaluate(()=>JSON.parse(document.getElementById('msset').value).L===6));
 await pg.evaluate(()=>{const e=document.getElementById('msset');e.value='{"z":[{"k":"MALUKU_05","w":100}],"s":null,"y":null,"L":null}';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(400);
 cek('pulih dari isian tersimpan',await pg.evaluate(()=>HidroMusim.MS.z[0].k==='MALUKU_05'&&/MALUKU_05/.test(document.getElementById('msbox').innerText)));
 await pg.evaluate(()=>{const e=document.getElementById('msset');e.value='{"z":[{"k":"<img src=x onerror=alert(1)>","w":1}]}';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(300);
 cek('kode ZOM tidak dikenal diabaikan (tanpa HTML liar)',await pg.evaluate(()=>!document.querySelector('#msbox img')));
 await pg.evaluate(()=>document.getElementById('msbox').scrollIntoView());await sleep(300);
 if(process.argv[2])await pg.screenshot({path:process.argv[2]});
 cek('tanpa galat JS',!errs.length,errs.join(' | '));
 console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
