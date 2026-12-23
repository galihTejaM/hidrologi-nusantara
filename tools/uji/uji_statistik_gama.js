// HSS Gama I, dan pastikan subtab Lilliefors/AIC/BIC/RMSE (dulu 4.7) sudah dihapus atas permintaan pengguna (Des 2026).
// HSS Gama I contoh hitungan Repository UB (BAB IV): A 239,185; L 25; S 0,003; SF 0,564; SN 0,623; JN 64; D 0,752; WF 1,194; RUA 0,58
// → TR 2,053 jam, QP 9,307 m³/s. Tanpa Firebase. Siapkan: npx http-server www -p 8790 -s
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info))}};
const dekat=(a,b,tol)=>Math.abs(a-b)<=tol*Math.max(1,Math.abs(b));
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length,null,{timeout:60000});
 console.log('1. Subtab Lilliefors/AIC/BIC/RMSE sudah dihapus (Des 2026)');
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="1"]').click());await sleep(1500);
 const hp=await pg.evaluate(()=>({kartu:!!document.getElementById('lfcard'),fn:['LFK','lfHitung','gofIcHtml','gofIC'].filter(n=>typeof window[n]!=='undefined'||(()=>{try{return eval('typeof '+n)!=='undefined'}catch(_){return false}})()),aic:gof(R.am).out.some(r=>'aic' in r),judul:[...document.querySelectorAll('#p1 h2')].some(h=>/Lilliefors/.test(h.textContent))}));
 cek('kartu, judul, dan kode Lilliefors/AIC tidak ada lagi',!hp.kartu&&!hp.fn.length&&!hp.aic&&!hp.judul,hp);
 console.log('2. HSS Gama I');
 const g=await pg.evaluate(()=>{const H=HidroGama.hitung({A:239.185,L:25,S:0.003,SF:0.564,SN:0.623,JN:64,D:0.752,RUA:0.58,SIM:1.194*0.58,norm:false});return{TR:H.TR,QP:H.QP,TB:H.TB,K:H.K}});
 cek('TR = 2,053 jam (contoh hitungan acuan)',dekat(g.TR,2.053,0.001),g);cek('QP = 9,307 m³/s (contoh hitungan acuan)',dekat(g.QP,9.307,0.001),g);
 const tbRef=27.4132*Math.pow(g.TR,0.1457)*Math.pow(0.003,-0.0986)*Math.pow(0.623,0.7344)*Math.pow(0.58,0.2574),kRef=0.5617*Math.pow(239.185,0.1798)*Math.pow(0.003,-0.1446)*Math.pow(0.564,-1.0897)*Math.pow(0.752,0.0452);
 cek('TB dan K sesuai rumus Sri Harto',dekat(g.TB,tbRef,1e-9)&&dekat(g.K,kRef,1e-9),[g.TB,tbRef,g.K,kRef]);
 const v=await pg.evaluate(()=>{const H=HidroGama.hitung({A:239.185,L:25,S:0.003,SF:0.564,SN:0.623,JN:64,D:0.752,RUA:0.58,SIM:0.6925,norm:true});return H.uh.reduce((a,q)=>a+q,0)*3.6/239.185});
 cek('volume hidrograf satuan disesuaikan tepat 1 mm',dekat(v,1,1e-9),v);
 await pg.evaluate(()=>document.querySelector('#nv button[data-i="11"]').click());await sleep(800);
 cek('kartu Gama I tampil di tab 6 Analisis lanjutan',await pg.evaluate(()=>!!document.getElementById('gamabox')&&document.getElementById('gamabox').offsetParent!==null));
 await pg.evaluate(()=>{const h=document.getElementById('gamabox').closest('.cc').querySelector('h2');if(h.parentNode.classList.contains('min'))h.click()});await sleep(500); // HP: teringkas bawaan
 await pg.click('#gIsi');await sleep(800);
 const isi=await pg.evaluate(()=>({SF:+gSF.value,SN:+gSN.value,JN:+gJN.value,D:+gD.value,m:gMsg.textContent}));
 cek('SF, SN, JN, D terisi dari jaringan sungai bawaan',isi.SF>0&&isi.SF<1&&isi.SN>0&&isi.SN<1&&isi.JN>=1&&isi.D>0,isi);
 await pg.fill('#gWF','1');await pg.fill('#gRUA','0.5');await sleep(1200);
 const t=await pg.evaluate(()=>{const rs=[...document.querySelectorAll('#gOut table tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent));return{n:rs.length,r100:rs.find(r=>r[0]==='100'),pmf:rs.find(r=>r[0]==='PMF')}});
 const qn=s=>+String(s).replace(/\./g,'').replace(',','.');
 cek('tabel Qp Gama I per kala ulang + PMF',t.n>=5&&t.r100&&qn(t.r100[2])>0&&t.pmf&&qn(t.pmf[2])>qn(t.r100[2]),t);
 cek('Qp Gama I T100 sewajarnya sebanding HSS lain (0,2–5×)',t.r100&&[4,5,6,7].some(i=>{const r=qn(t.r100[2])/qn(t.r100[i]);return r>0.2&&r<5}),t.r100);
 await pg.reload();await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am,null,{timeout:60000});await sleep(3000);
 cek('tanpa galat halaman',err.length===0,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
