const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.evaluateOnNewDocument(()=>sessionStorage.setItem('hidro-contoh','1'));await pg.goto('http://127.0.0.1:8777/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1500);
 const out=await pg.evaluate(()=>{const L=LAST,A=L.A,sum=a=>a.reduce((x,y)=>x+y,0);const want1=A*1e6*0.001; // m3 per 1 mm
  const r={A,Pe:L.Pe,pe:L.pe,P24:L.P24,Qb:L.Qb,dt:'1 jam',tc:L.tc};
  r.uhVol_mm={SCS:sum(L.uhS)*3600/want1,Snyder:sum(L.uhN)*3600/want1,ITB:sum(L.uhI)*3600/want1,Nakayasu:sum(L.uhK)*3600/want1};
  const peSum=sum(L.pe);r.peSum=peSum;r.hgVol_mm={SCS:sum(L.qS.map(q=>q-L.Qb))*3600/want1,Snyder:sum(L.qN.map(q=>q-L.Qb))*3600/want1,ITB:sum(L.qI.map(q=>q-L.Qb))*3600/want1,Nakayasu:sum(L.qK.map(q=>q-L.Qb))*3600/want1};
  r.uhPeak={SCS:[Math.max(...L.uhS),L.QpS,L.TpS],Snyder:[Math.max(...L.uhN),L.QpN,L.TpN,L.QpNe],ITB:[Math.max(...L.uhI),L.QpI,L.TpI],Nak:[Math.max(...L.uhK),L.QpK,L.TpK]};
  r.lenUH={S:L.uhS.length,N:L.uhN.length,I:L.uhI.length,K:L.uhK.length};r.tail={S:L.uhS.slice(-2),N:L.uhN.slice(-2),K:L.uhK.slice(-2)};
  return r});console.log(JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(3):v,1));await b.close()})();
