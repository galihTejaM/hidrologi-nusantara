// Uji kartu 6.11 Statistik lanjutan (AD, PPCC, L-moment, ML, MGBT), Des 2026.
// Angka acuan dihitung terpisah dengan Python: lmoments3 1.0.8 (L-moment Hosking), scipy 1.18 (ML: gumbel_r, genextreme,
// pearson3, lognorm), A² dan PPCC dari rumus langsung, kuantil ω MGBT dari 400.000 sampel normal numpy. Data: contoh Way Apu.
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_statistik_lanjutan.js
const {chromium}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0,lewat=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,700))}};
const dekat=(a,b,t)=>Math.abs(a-b)<=t;
(async()=>{const br=await chromium.launch();
 const buat=async(lang)=>{const c=await br.newContext({viewport:{width:390,height:844}});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.route('**/tile.openstreetmap.org/**',r=>r.abort());
  await c.addInitScript(l=>{localStorage.setItem('hidro-bahasa',l);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')},lang);
  const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2000);
  const buka=async p=>{await pg.evaluate(p=>document.querySelector(`#nv button[data-i="${p}"]`).click(),p);await sleep(1200)};
  const kartu=async()=>{await pg.evaluate(()=>{const h=document.querySelector('#ujlbox.min>h2');if(h)h.click()});await sleep(400);await pg.evaluate(()=>document.getElementById('ujlbox').scrollIntoView());await pg.waitForFunction(()=>!document.querySelector('#stlbox [data-slwait]'),null,{timeout:90000});await sleep(300)};
  return{pg,err,buka,kartu,c}};
 const {pg,err,buka,kartu}=await buat('id');
 const angka=()=>pg.evaluate(()=>JSON.stringify([R.am,R.gumbel,R.lp3,R.logn,R.p3,R.ln3,gevQs(R.am,KAP),document.getElementById('iM').value,LAST&&LAST.qp]));
 const a0=await angka();

 console.log('1. Letak kartu dan hasil lama');
 await buka(11);await kartu();
 const L=await pg.evaluate(()=>({h:[...document.querySelectorAll('#p11 h2')].map(h=>[(h.querySelector('.stn')||{}).textContent,(h.dataset.k||'').slice(0,30)]),grp:(document.getElementById('stlbox').closest('.grp')||{}).id}));
 const i10=L.h.find(x=>x[1]==='Uji statistik lanjutan');
 cek('kartu 6.11 Uji statistik lanjutan memuat uji lanjutan, Kolmogorov-Smirnov, dan MLE',i10&&i10[0]==='6.11'&&await pg.evaluate(()=>['stlbox','ksbox','mlebox'].every(i=>document.getElementById(i).closest('#ujlbox'))),L.h);
 const M=await pg.evaluate(()=>{const U=HidroSL.get(),j=R.T.indexOf(100),q=(d,e)=>U.rows.find(r=>r.d===d&&r.e===e).q[j];
  return{gum:[q('gum','mom'),R.gumbel[j]],gev:[q('gev','mom'),pq('gev',j)],p3:[q('p3','mom'),R.p3[j]],lp3:[q('lp3','mom'),R.lp3[j]],ln:[q('ln','mom'),R.logn[j]],ln3:[q('ln3','mom'),R.ln3[j]]}});
 cek('baris Momen = kolom tabel hujan rencana 4.4 (selisih < 0,06 mm, pembulatan tabel)',Object.values(M).every(([a,b])=>dekat(a,b,0.06)),M);
 cek('nilai tabel 4.4 Way Apu tetap: Gumbel 205,1; P3 190,7; LP3 206,2; LN 207,8; LN3 191,0; GEV 190,8',dekat(M.gum[1],205.1,1e-9)&&dekat(M.p3[1],190.7,1e-9)&&dekat(M.lp3[1],206.2,1e-9)&&dekat(M.ln[1],207.8,1e-9)&&dekat(M.ln3[1],191.0,1e-9)&&dekat(M.gev[1],190.81,0.01),M);

 console.log('2. Penaksiran L-moment dan ML dibanding pustaka acuan (Python)');
 const P=await pg.evaluate(()=>{const x=R.am,o={};for(const d of ['gum','gev','p3','lp3','ln','ln3'])for(const e of ['lm','ml']){const p=HidroSL.fit(d,e,x);o[d+e]={P:p,q:HidroSL.QF[d](p,0.99)}}o.lm=HidroSL.lmom(x);return o});
 cek('L-moment sampel l1 99,6848, l2 19,3884, τ3 0,13250 (lmoments3)',dekat(P.lm.l1,99.68481,1e-4)&&dekat(P.lm.l2,19.38838,1e-4)&&dekat(P.lm.t3,0.1325008,1e-6),P.lm);
 cek('L-moment R100: Gumbel 212,21; GEV 202,96 (κ 0,05910); P3 201,25 (γ 0,80742); LN3 203,25 (lmoments3)',dekat(P.gumlm.q,212.21,0.01)&&dekat(P.gevlm.q,202.96,0.01)&&dekat(P.gevlm.P.k,0.059102,1e-5)&&dekat(P.p3lm.q,201.25,0.01)&&dekat(P.p3lm.P.g,0.807420,1e-5)&&dekat(P.ln3lm.q,203.25,0.01),P);
 cek('L-moment R100 di log: LP3 211,41; LN 214,10',dekat(P.lp3lm.q,211.41,0.01)&&dekat(P.lnlm.q,214.10,0.01),[P.lp3lm.q,P.lnlm.q]);
 cek('ML Gumbel ξ 84,0953 α 26,8822; GEV κ 0,04366 ξ 84,731 α 27,360 (scipy)',dekat(P.gumml.P.xi,84.09527,1e-3)&&dekat(P.gumml.P.a,26.88221,1e-3)&&dekat(P.gevml.P.k,0.043661,3e-4)&&dekat(P.gevml.P.xi,84.7313,0.01)&&dekat(P.gevml.P.a,27.3596,0.01),[P.gumml.P,P.gevml.P]);
 cek('ML P3 γ 1,3118 σ 36,157; LP3 γ −0,0966 σ 0,33312; LN σ 0,332940; LN3 c 12,907 (scipy)',dekat(P.p3ml.P.g,1.31180,1e-3)&&dekat(P.p3ml.P.s,36.1569,0.01)&&dekat(P.lp3ml.P.g,-0.096555,5e-4)&&dekat(P.lp3ml.P.s,0.333117,1e-5)&&dekat(P.lnml.P.s,0.3329403,1e-6)&&dekat(P.ln3ml.P.c,12.9073,0.01),[P.p3ml.P,P.lp3ml.P,P.lnml.P,P.ln3ml.P]);

 console.log('3. Anderson-Darling, PPCC, bootstrap');
 const B=await pg.evaluate(()=>{const U=HidroSL.get(),r=(d,e)=>U.rows.find(x=>x.d===d&&x.e===e);const g=r('gum','mom'),v=r('gev','lm');
  const ulang=HidroSL.boot('gum','mom',g.P,R.am,{A2:g.A2,r:g.r},20261222);const ulang2=HidroSL.boot('gum','mom',g.P,R.am,{A2:g.A2,r:g.r},20261222);
  // A² manual dari definisi untuk sebaran seragam pada data terurut: F(x) = (x − a)/(b − a)
  const xs=[0.1,0.3,0.35,0.6,0.9],A=HidroSL._ad(x=>x,xs),n=5;let s=0;for(let i=1;i<=n;i++)s+=(2*i-1)*(Math.log(xs[i-1])+Math.log(1-xs[n-i]));
  return{g:[g.A2,g.r,g.pA,g.pR,g.B],v:[v.A2,v.r],u:[ulang.pA,ulang2.pA,ulang.pR,ulang2.pR],A,Am:-n-s/n,nOk:U.nOk,best:U.best&&[U.best.d,U.best.e,U.best.sc],per:Object.fromEntries(Object.entries(U.per).map(([k,x])=>[k,x&&x.e])),all:U.rows.every(x=>x.ok===(x.pA>=0.05&&x.pR>=0.05&&!x.why))}});
 cek('A² = −n − (1/n)Σ(2i−1)[ln F(xᵢ) + ln(1 − F(xₙ₊₁₋ᵢ))] (contoh 5 data)',dekat(B.A,B.Am,1e-12),B);
 cek('Gumbel momen A² 0,2249, r 0,99148; GEV L-moment A² 0,1325, r 0,99429 (Python)',dekat(B.g[0],0.2249,1e-4)&&dekat(B.g[1],0.99148,1e-5)&&dekat(B.v[0],0.1325,1e-4)&&dekat(B.v[1],0.99429,1e-5),B);
 cek('bootstrap 200 sampel, benih tetap → hasil sama bila diulang',B.g[4]===200&&B.u[0]===B.u[1]&&B.u[2]===B.u[3],B);
 cek('layak = p AD ≥ 0,05 dan p PPCC ≥ 0,05 dan parameter sah; Way Apu 18/18 layak',B.all&&B.nOk===18,B);
 cek('per distribusi dipilih A² terkecil (Way Apu: semua L-moment); peringkat keseluruhan Pearson III L-moment',Object.values(B.per).every(e=>e==='lm')&&B.best&&B.best[0]==='p3'&&B.best[1]==='lm',B);

 console.log('4. MGBT (Bulletin 17C)');
 const G=await pg.evaluate(()=>{const W=HidroSL.mgNull(27)[0],q=p=>W[Math.floor(p*(W.length-1))];const M0=HidroSL.mgbt(R.years.map((y,i)=>[y,R.am[i]]));
  const x=R.am.slice();x[4]=8;x[21]=15;x[0]=30;const M1=HidroSL.mgbt(R.years.map((y,i)=>[y,x[i]]));
  const a=Array.from({length:12},(_,i)=>[2000+i,100+i]);a.push([2012,60]);const M2=HidroSL.mgbt(a);
  return{q:[q(0.005),q(0.1),q(0.5)],m0:[M0.m,M0.K,M0.rows[0].w],m1:[M1.m,M1.kout,M1.kin,M1.thr,M1.low.map(p=>p[0])],m2:M2&&M2.m,n9:HidroSL.mgbt(a.slice(0,9))}});
 cek('distribusi nol ω₁ (n = 27): kuantil 0,5%, 10%, 50% = −4,198; −2,968; −2,188 (numpy 400.000)',dekat(G.q[0],-4.198,0.08)&&dekat(G.q[1],-2.968,0.02)&&dekat(G.q[2],-2.188,0.01),G.q);
 cek('Way Apu: tidak ada pencilan bawah, k = 1…13, ω₁ = −2,016',G.m0[0]===0&&G.m0[1]===13&&dekat(G.m0[2],-2.0155,1e-3),G.m0);
 cek('3 data rendah ditanam (8, 15, 30 mm) → 3 pencilan bawah, batas 57,31 mm',G.m1[0]===3&&G.m1[1]===3&&G.m1[3]===57.31,G.m1);
 cek('satu nilai jauh rendah pada data seragam terdeteksi; n < 10 tidak diuji',G.m2===1&&G.n9===null,G);

 console.log('5. Kartu ringkas');
 const K=await pg.evaluate(()=>{const b=document.getElementById('stlbox');if(b.classList.contains('min'))b.querySelector('.ccb').click();const s=b.querySelector('#stlisi>.ok,#stlisi>.w,#stlisi>.nt');
  return{k:b.querySelectorAll('#stlisi>.k>div').length,kal:(s.textContent.match(/[.!?](\s|$)/g)||[]).length,cls:s.className,det:b.querySelectorAll('#stlisi>details').length,open:b.querySelector('#stlisi>details').open,t:s.textContent,hd:(b.querySelector('h2 .cch')||{}).textContent}});
 cek('3 kotak angka, 1 kotak ringkasan ≤ 3 kalimat (hijau), rincian dalam lipatan tertutup',K.k===3&&K.kal<=3&&K.cls==='ok'&&K.det===2&&!K.open,K);
 cek('ringkasan menyebut metode dipakai, kombinasi layak, dan MGBT',/GEV-Max/.test(K.t)&&/18 layak/.test(K.t)&&/MGBT/.test(K.t),K.t);
 await pg.evaluate(()=>{const s=document.getElementById('iM');s.value='lp3';s.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);
 const K2=await pg.evaluate(()=>document.querySelector('#stlbox #stlisi').textContent);
 cek('ganti metode ke Log Pearson III → ringkasan ikut, tanpa hitung ulang',/Log Pearson III/.test(K2.split('lolos')[0])&&/p = 0,93/.test(K2),K2.slice(0,200));
 await pg.evaluate(()=>{const s=document.getElementById('iM');s.value='gevK';s.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);
 cek('GEV kappa specified → keterangan tidak punya padanan',await pg.evaluate(()=>/tidak punya padanan/.test(document.querySelector('#stlbox #stlisi').textContent)));
 await pg.evaluate(()=>{const s=document.getElementById('iM');s.value='gev';s.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);
 cek('hasil lama (hujan rencana, metode, debit) tidak berubah oleh kartu',a0===await angka(),[a0.slice(0,200)]);

 console.log('6. Daftar cek, slide pembaruan');
 await buka(3);await sleep(600);
 const D=await pg.evaluate(()=>{const b=HidroDaftarCek.butir().find(x=>/Statistik lanjutan/.test(x.t));return{b:b&&[b.s,b.v.replace(/<[^>]+>/g,'')],baru:HidroFitur&&HidroFitur.baru?HidroFitur.baru[0]:null}}).catch(e=>({e:String(e)}));
 cek('Daftar cek: butir Statistik lanjutan OK untuk Way Apu',D.b&&D.b[0]==='ok'&&/lolos Anderson-Darling/.test(D.b[1]),D);
 const F=await pg.evaluate(()=>{const H=window.HidroFitur;const b=H&&H.baru.find(x=>x.id==='2026-12-21e');return H&&b?{id:b.id,t:b.items[0].t,m:H.modul.find(m=>m.n==='4').items.join('|')}:null});
 cek('slide pembaruan 2026-12-21e + daftar fitur modul 4',F&&F.id==='2026-12-21e'&&/Statistik lanjutan/.test(F.t)&&/MGBT/.test(F.m),F);

 console.log('7. Laporan Word (jurnal dan laporan lengkap)');
 const J=await pg.evaluate(async()=>{const I=await rpBuild0(),L=await rcIR(),cap=X=>X.filter(b=>b.t==='tbl').map(b=>b.cap),txt=X=>X.filter(b=>b.t==='p').map(b=>b.x).join('\n');
  const t=I.find(b=>b.t==='tbl'&&/Anderson-Darling dan PPCC/.test(b.cap));return{t:t&&[t.rows.length,t.head.length],p:txt(I),refs:I.filter(b=>b.t==='ref').map(b=>b.x).join('\n'),capL:cap(L).filter(c=>/kombinasi|MGBT/.test(c))}});
 cek('jurnal: tabel 18 kombinasi × 8 kolom',J.t&&J.t[0]===18&&J.t[1]===8,J.t);
 cek('jurnal: paragraf AD/PPCC dan MGBT',/diuji dengan Anderson-Darling/.test(J.p)&&/MGBT .*tidak menemukan pencilan bawah/.test(J.p),J.p.slice(-600));
 cek('jurnal: rujukan Stephens, Filliben, Vogel, Stute, Cohn, England (Bulletin 17C)',['Stephens','Filliben','Vogel','Stute','Cohn','Bulletin 17C'].every(k=>J.refs.includes(k)));
 cek('laporan lengkap: tabel kartu 6.11 ikut (kombinasi dan MGBT)',J.capL.length>=2,J.capL);
 cek('menyusun laporan tidak mengubah angka hasil',a0===await angka());

 console.log('8. Excel: lembar Pemeriksaan bagian F');
 const X=await pg.evaluate(async()=>{await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const D=HidroExcel.data(),wb=HidroExcel.build(ExcelJS,D),ws=wb.getWorksheet('Pemeriksaan'),buf=new Uint8Array(await wb.xlsx.writeBuffer());let s='';for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));
  let nf=0,judul=false;ws.eachRow(r=>r.eachCell(c=>{if(c.value&&c.value.formula&&/GAMMADIST|NORMSDIST|CORREL|SUMPRODUCT\(\(2\*/.test(c.value.formula))nf++;if(typeof c.value==='string'&&/^F\. Statistik lanjutan/.test(c.value))judul=true}));return{judul,nf,b64:btoa(s),sl:!!D.cek.sl}});
 cek('bagian F berisi rumus hidup (CDF, A², CORREL)',X.sl&&X.judul&&X.nf>=200,{judul:X.judul,nf:X.nf});
 let soffice=false;try{execFileSync('which',['soffice']);soffice=true}catch(_){}
 if(!soffice){console.log('  (LibreOffice tidak ada: hitung ulang Excel dilewati)');lewat++}
 else{const f=(require('./folder').TMP+'/uji_statistik_lanjutan.xlsx'),od=(require('./folder').TMP+'/uji_sl_lo_')+Date.now();fs.writeFileSync(f,Buffer.from(X.b64,'base64'));execFileSync('soffice',['--headless','--calc','--convert-to','xlsx','--outdir',od,f],{stdio:'ignore',timeout:240000});
  const py=`import openpyxl,json
ws=openpyxl.load_workbook('${od}/uji_statistik_lanjutan.xlsx',data_only=True)['Pemeriksaan']
st=[r for r in range(1,ws.max_row+1) if isinstance(ws.cell(r,1).value,str) and ws.cell(r,1).value.startswith('F. Statistik')][0]
d=[0,0,0];ly=0
for z in range(st+3,st+21):
  a=[ws.cell(z,c).value for c in range(1,15)]
  if not isinstance(a[5],(int,float)):continue
  d=[max(d[0],abs(a[5]-a[6])),max(d[1],abs(a[7]-a[8])),max(d[2],abs(a[11]-a[12]))];ly+=a[13]=='Ya'
m=[r for r in range(st,ws.max_row+1) if ws.cell(r,1).value=='Jumlah pencilan bawah = MAX(keluar, masuk)'][0]
mg=[r for r in range(st,ws.max_row+1) if isinstance(ws.cell(r,1).value,str) and ws.cell(r,1).value.startswith('MGBT:')][0]
w=mg+2
print(json.dumps({'d':d,'ly':ly,'m':ws.cell(m,2).value,'w1':ws.cell(w,5).value}))`;
  const E=JSON.parse(execFileSync('python3',['-c',py]).toString());
  cek('Excel menghitung ulang A², r PPCC, R100 sama dengan aplikasi (A² < 1e-6, r < 1e-5, R < 0,01 mm)',E.d[0]<1e-6&&E.d[1]<1e-5&&E.d[2]<0.01,E);
  cek('Excel: 18 layak, MGBT 0 pencilan, ω₁ = −2,016',E.ly===18&&E.m===0&&dekat(E.w1,-2.0155,1e-3),E)}

 console.log('9. Terjemahan EN/ZH/JA');
 for(const lang of ['en','zh','ja']){const T=await buat(lang);await T.buka(11);await T.kartu();
  const s=await T.pg.evaluate(()=>{const b=document.getElementById('stlbox');if(b.classList.contains('min'))b.querySelector('.ccb').click();b.querySelectorAll('details').forEach(d=>d.open=true);
   const ID=/\b(dan|yang|tidak|dengan|pencilan|metode|sebaran|taksiran|layak|bawah|lolos|kombinasi|dipakai|digunakan|sampel|rumus|Rincian|Distribusi|Penaksiran|Tahun|Hasil|dipilih|Bukan|Momen)\b/i,o=[];
   const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.parentElement.closest('.notr'))continue;const t=n.nodeValue.trim();if(ID.test(t))o.push(t)}return{o,num:document.querySelector('#ujlbox h2 .stn').textContent}});
  cek(lang.toUpperCase()+': kartu 6.11 tanpa sisa teks Indonesia',s.o.length===0&&s.num==='6.11',s);await T.c.close();if(T.err.length)err.push(...T.err)}

 cek('tidak ada galat halaman',err.length===0,err);
 console.log(`\nHasil: ${ok} lolos, ${gagal} gagal${lewat?', '+lewat+' dilewati':''}`);await br.close();process.exit(gagal?1:0)})();
