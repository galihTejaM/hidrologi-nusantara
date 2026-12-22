const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();
 await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 console.log(await pg.evaluate(async()=>{const o={format:'hidro-proyek-v1',exported:'x',project:{name:'Lama',fields:{'#iCN':'66'},order:['kml'],files:{}},data:{kml:[{name:'a.kml',type:'text/xml',last:1,data:btoa('<kml>lama</kml>')}]}};
  const id=await HidroProyek.importP(new File([JSON.stringify(o)],'lama.hidro.json'));const p=await HidroProyek.get(id);return [p.name,p.fields['#iCN'],await (await HidroProyek.fileGet(id+'|kml')).files[0].blob.text()]}));await b.close()})();
