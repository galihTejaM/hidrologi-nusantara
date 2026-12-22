// Uji kisi prakiraan cuaca per jam 8 kolom (HP 360 px, laptop, gagal per jam → per 3 jam, tema gelap).
// Jalankan: cd www && python3 -m http.server 8784 &  lalu  mkdir -p /tmp/pt && node tools/uji/uji_cuaca_jam.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
for(const [w,h,nm,omFail,dark] of [[360,780,'hp',0,0],[1366,800,'laptop',0,0],[360,780,'hp-3jam',1,0],[360,780,'hp-gelap',0,1]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,permissions:['geolocation'],geolocation:{latitude:-3.2468,longitude:127.0941},colorScheme:dark?'dark':'light',timezoneId:'Asia/Jayapura'});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));let omUrl=null;
 const H=3600e3,now=Date.now(),fmt=t=>new Date(t).toISOString().replace('T',' ').slice(0,19);
 const mk=(i,c,t)=>({utc_datetime:fmt(Math.floor(now/(3*H))*3*H+i*3*H),t,weather:c,hu:78,ws:9.5,tp:c>=60?1.2:0});
 await pg.route('https://api.bmkg.go.id/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({data:[{lokasi:{desa:'Namlea',kecamatan:'Namlea',kotkab:'Buru',provinsi:'Maluku'},cuaca:[[mk(0,1,30),mk(1,3,29),mk(2,61,27)],[mk(3,95,26),mk(4,0,25),mk(5,3,26),mk(6,60,28),mk(7,1,30),mk(8,1,31)]]}]})}));
 await pg.route('https://api.open-meteo.com/**',r=>{omUrl=r.request().url();if(omFail)return r.fulfill({status:500,body:'x'});
  const h0=Math.floor(now/H)*H,time=[],T=[],C=[],P=[],PP=[];for(let i=0;i<25;i++){time.push(new Date(h0+i*H).toISOString().slice(0,16));T.push(25+5*Math.sin(i/4));C.push([0,1,2,3,61,63,80,95][i%8]);P.push(i%8>=4?+(i*0.37).toFixed(1):0);PP.push((i*7)%100)}
  r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({hourly:{time,temperature_2m:T,weather_code:C,precipitation:P,precipitation_probability:PP}})})});
 await pg.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-cuaca','on')});
 await pg.goto('http://127.0.0.1:8784/index.html');await pg.waitForFunction(()=>!document.getElementById('boot'),null,{timeout:30000});
 await pg.waitForFunction(()=>/°C/.test((document.querySelector('.wxc')||{}).textContent||'')&&!/--/.test(document.querySelector('.wxc').textContent),null,{timeout:20000});
 await pg.evaluate(()=>document.querySelector('[data-wx="detail"]').click());await sleep(800);await pg.evaluate(()=>document.documentElement.classList.remove('locked'));await sleep(400);
 const info=await pg.evaluate(()=>{const g=[...document.querySelectorAll('.wx8')];const c=document.querySelector('.wx8>div');return {rows:g.length,cols:g.map(x=>x.children.length),cellW:c&&c.getBoundingClientRect().width,over:[...document.querySelectorAll('.wx8>div')].some(d=>d.scrollWidth>d.clientWidth+1),judul:(document.querySelector('.wxh')||{}).textContent,src:document.querySelector('.wxsrc').innerText}});
 console.log(nm,JSON.stringify(info),'OM:',omUrl,errs);
 console.log(await pg.evaluate(()=>document.documentElement.className+' | '+document.querySelector('#sheet').className));await pg.screenshot({path:(require('./folder').TMP+'/pt/full.png')});const sh=await pg.$('#sheet .shp');await sh.evaluate(e=>{e.style.maxHeight='none';const s=document.createElement('style');s.textContent='body>*:not(#sheet){visibility:hidden!important}';document.head.appendChild(s)});await sleep(300);await sh.screenshot({path:`${require('./folder').TMP}/pt/${nm}.png`});await ctx.close()}
await b.close()})();
