const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage'],headless:'new',protocolTimeout:1800000});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1000);
 await pg.evaluate(()=>{window.__res=null;document.addEventListener('change',async e=>{if(e.target.id!=='tst')return;const t0=performance.now();let st='impor';try{const id=await HidroProyek.importP(e.target.files[0]);const t1=performance.now();st='baca';
   const d=await HidroProyek.fileGet(id+'|dem');const bl=d.files[0].blob;const S=64*1048576,hs=[];for(let o=0;o<bl.size;o+=S){const x=await crypto.subtle.digest('SHA-256',await bl.slice(o,o+S).arrayBuffer());hs.push(new Uint8Array(x)[0])}
   st='ekspor';let out=null;HidroSimpan.save=async o=>{out=o};await HidroProyek.exportP(id);
   window.__res={ok:true,imporDetik:Math.round((t1-t0)/1000),size:bl.size,hs:hs.join(','),kml:await (await HidroProyek.fileGet(id+'|kml')).files[0].blob.text(),eksporUkuran:out.data.size,eksporNama:out.filename}}catch(err){window.__res={err:err.message,st}}});
  const i=document.createElement('input');i.type='file';i.id='tst';document.body.appendChild(i)});
 await (await pg.$('#tst')).uploadFile(process.argv[2]);
 const t0=Date.now();while(!(await pg.evaluate(()=>window.__res))&&Date.now()-t0<1500000)await sleep(3000);
 console.log(JSON.stringify(await pg.evaluate(()=>window.__res)));console.log(errs);await b.close()})();
