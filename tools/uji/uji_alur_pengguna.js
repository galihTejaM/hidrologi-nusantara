const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{console.log('DIALOG',d.message());d.accept()});
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));
 let taps=0,scrolls=0;const tap=async sel=>{const h=await pg.$(sel);if(!h)throw new Error('tidak ada '+sel);const y=await h.evaluate(e=>{const r=e.getBoundingClientRect();return r.top});if(y<60||y>760){scrolls++;await h.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(200)}taps++;await h.tap();await sleep(500)};
 await pg.goto('http://127.0.0.1:8775/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(800);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/a0.png')});
 await tap('.fab');await pg.type('#np-nama','DAS Uji Lansia');await tap('#np-prov');await pg.select('#np-prov','Maluku');await pg.screenshot({path:(require('./folder').TMP+'/pt/a1.png')});
 await Promise.all([pg.waitForNavigation(),tap('#np-ok')]);await sleep(4000);
 const st=async l=>console.log(l,'| ketuk',taps,'gulir',scrolls,'|',await pg.evaluate(()=>{const s=document.getElementById('pjst');return s?s.textContent:''}));
 await st('proyek dibuat');
 // impor GPM dan KML
 const up=async(id,f)=>{const el=await pg.$('#'+id);const y=await el.evaluate(e=>e.getBoundingClientRect().top);if(y<60||y>760)scrolls++;taps++;await el.uploadFile(f);await el.evaluate(e=>e.dispatchEvent(new Event('change',{bubbles:true})));await sleep(2500)};
 await up('fl',(require('./folder').TMP+'/pt/gpm_uji.csv'));await up('kml',(require('./folder').TMP+'/pt/das_uji.kml'));await st('impor selesai');
 console.log('status impor:',await pg.evaluate(()=>[...document.querySelectorAll('.hubr')].map(r=>r.className.replace('hubr','').trim()+':'+(r.querySelector('b')||{}).textContent).join(' | ')));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/a2.png')});
 // ikuti tombol Lanjut sampai langkah 5
 for(let k=0;k<4;k++){await pg.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await tap('#fakhir .fnx');await sleep(1500);console.log('  di langkah',await pg.evaluate(()=>(document.querySelector('.flow .fhd b')||{}).textContent))}
 await tap('#iCN');await pg.evaluate(()=>{const e=document.getElementById('iCN');e.select()});await pg.keyboard.type('82');await sleep(1500);await st('CN diisi');
 const res=await pg.evaluate(()=>({Qp:LAST&&[LAST.mS,LAST.mN,LAST.mI].map(v=>+v.toFixed(2))}));console.log('hasil',JSON.stringify(res));
 // di mana hasil Qp terlihat? jarak gulir dari atas
 console.log('posisi kartu hasil (px dari atas):',await pg.evaluate(()=>{const k=document.querySelector('#p2 .k');return k?Math.round(k.getBoundingClientRect().top+scrollY):null}),'tinggi halaman',await pg.evaluate(()=>document.documentElement.scrollHeight));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/a3.png')});
 console.log('errors',errs);await b.close()})();
