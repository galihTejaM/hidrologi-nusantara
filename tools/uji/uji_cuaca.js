const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const ctx=b.defaultBrowserContext();await ctx.overridePermissions('http://127.0.0.1:8784',['geolocation']);
 const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.setGeolocation({latitude:-3.2468,longitude:127.0941}); // Namlea, Pulau Buru
 let asked=null;const now=Date.now();const H=3600e3;const fmt=t=>new Date(t).toISOString().replace('T',' ').slice(0,19);
 const mk=(i,c,t)=>({utc_datetime:fmt(Math.floor(now/(3*H))*3*H+i*3*H),local_datetime:'',t,weather:c,weather_desc:'',hu:78+i,ws:9.5,tp:c>=60?1.2:0});
 await pg.setRequestInterception(true);pg.on('request',r=>{const u=r.url();
  if(u.startsWith('https://api.bmkg.go.id/')){asked=u;r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({lokasi:{},data:[{lokasi:{desa:'Namlea',kecamatan:'Namlea',kotkab:'Buru',provinsi:'Maluku'},cuaca:[[mk(0,1,30),mk(1,3,29),mk(2,61,27)],[mk(3,95,26),mk(4,0,25)]]}]})})}
  else r.continue()});
 await pg.evaluateOnNewDocument(()=>localStorage.setItem('hidro-bahasa','id'));await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1200);
 await pg.screenshot({path:(require('./folder').TMP+'/pt/wx_0.png'),clip:{x:0,y:0,width:390,height:200}});
 await pg.evaluate(()=>document.querySelector('[data-wx="tanya"]').click());await sleep(600);await pg.screenshot({path:(require('./folder').TMP+'/pt/wx_izin.png')});
 const t0=Date.now();await pg.evaluate(()=>document.querySelector('[data-wx="izin"]').click());await pg.waitForFunction(()=>/°C/.test((document.querySelector('.wxc')||{}).textContent||'')&&!/--/.test(document.querySelector('.wxc').textContent),{timeout:20000});
 console.log('waktu',Date.now()-t0,'ms; BMKG url:',asked);console.log('chip:',await pg.$eval('.wxc',e=>e.textContent+' | '+e.getAttribute('aria-label')));
 await pg.screenshot({path:(require('./folder').TMP+'/pt/wx_1.png'),clip:{x:0,y:0,width:390,height:200}});
 await pg.evaluate(()=>document.querySelector('[data-wx="detail"]').click());await sleep(600);await pg.screenshot({path:(require('./folder').TMP+'/pt/wx_rinci.png')});
 // uji desa terdekat beberapa kota
 for(const [n,la,lo] of [['Monas Jakarta',-6.1754,106.8272],['Malang (UB)',-7.9525,112.6146],['Jayapura',-2.5337,140.7181],['Laut lepas',-10,95]])console.log(n,await pg.evaluate((a,b)=>HidroCuaca._desaDekat(a,b),la,lo));
 await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);await pg.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));await sleep(300);await pg.screenshot({path:(require('./folder').TMP+'/pt/wx_dark.png'),clip:{x:0,y:0,width:390,height:200}});
 console.log('asked akhir',asked,await pg.evaluate(()=>JSON.parse(localStorage.getItem('hidro-cuaca-data')).src));console.log(errs);await b.close()})();
