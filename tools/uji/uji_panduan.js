// Uji halaman panduan publik (www/panduan/): setiap angka hitungan (span data-n) dicocokkan dengan hasil fungsi aplikasi, lalu tampilannya
// diperiksa di HP 360 px dan laptop, tema terang dan gelap. Butuh server www di 8790 (npm test menyalakannya sendiri).
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const WWW=path.join(__dirname,'..','..','www'),DIR=path.join(WWW,'panduan'),OUT=path.join(require('./folder').TMP,'panduan');fs.mkdirSync(OUT,{recursive:true});
const U=process.env.UJI_URL||'http://127.0.0.1:8790';let ok=0,gagal=0;
const cek=(n,v,i)=>{v?ok++:gagal++;console.log(' ',v?'✓':'✗',n,v||i===undefined?'':JSON.stringify(i).slice(0,600))};
const berkas=fs.readdirSync(DIR).filter(f=>f.endsWith('.html')),isi=Object.fromEntries(berkas.map(f=>[f,fs.readFileSync(path.join(DIR,f),'utf8')]));

// angka acuan dari fungsi aplikasi dengan masukan yang tertulis di halaman
const hitung=()=>{const o={},set=(k,v)=>{const e=document.getElementById(k);if(e.type==='checkbox')e.checked=v;else e.value=v};
 // SCS-CN: DAS hipotetis; hujan rencana 120 mm dimasukkan sebagai hasil Gumbel semua kala ulang, tanpa ARF
 R.gumbel=R.gumbel.map(()=>120);ARF.m='none';
 for(const [k,v] of Object.entries({iA:200,iL:30,iLc:15,iS:0.008,iCN:75,iTd:6,iM:'gumbel',iT:'7',iTc:'kir',iHy:'td',iSH:false,iSS:'tri'}))set(k,v);
 calc();const L=LAST,q=L.lump||L,kum=a=>{let s=0;return a.map(v=>s+=v)},cpe=kum(L.pe);
 o.p1={masuk:[L.P24,arfK(0,100),L.A,L.kA],tc:L.tc,TpS:L.TpS,QpS:L.QpS,TbS:L.TbS,Sx:L.Sx,Ia:L.Ia,ord:L.ord,cum:kum(L.ord),pe:L.pe,cpe,cpeT:cpe[5],koef:cpe[5]/120,uh:L.uhS,q:q.qS,mS:q.mS,tS:q.tS,
  suku:[1,2,3,4,5].map(i=>L.pe[i]*L.uhS[6-i]),spes:q.mS/200,batas:.29*.6*L.tc,vol:q.qS.reduce((a,b)=>a+b,0)*3.6/200,nk:q.mK,bnk:(q.mK/q.mS-1)*100};
 // koreksi bias: 15 pasang hari
 const S=[0,4,12,25,8,0,38,60,16,3,0,21,45,9,2],G=[1,3,10,17,9,0,26,39,14,4,2,13,31,5,1],p={o:S,g:G,t:S.map((_,i)=>i*864e5)},k=ratioOf(p),K=G.map(v=>v*k);
 o.p2={S,G,k,K,raw:met(p),kor:met({...p,g:K}),maksk:Math.max(...K),kurang:(60-Math.max(...K))/60*100};
 // hujan rencana: 20 tahun
 const am=[78,95,112,69,84,130,101,88,73,156,97,81,118,90,76,142,104,86,92,109],T=[2,5,10,20,25,50,100,200],x={am,T};fillQ(x);const lg=am.map(Math.log10),Yt=T.map(t=>-Math.log(-Math.log(1-1/t)));
 const lx={m:HM.mean(lg),s:HM.sd(lg),g:HM.skew(lg)},Kl=T.map(t=>p3K(x.skew,1-1/t)),F=v=>Math.exp(-Math.exp(-(x.Yn+x.Sn*(v-x.mean)/x.sd))),s=[...am].sort((a,b)=>a-b);
 o.p3={...x,lx,skew0:HM.skew(am),Yt,Kg:Yt.map(y=>(y-x.Yn)/x.Sn),K:Kl,logx:Kl.map(v=>lx.m+v*lx.s),dg:Math.max(...s.map((v,i)=>Math.abs(F(v)-(i+1)/21))),dl:ksRows(am,.15).find(r=>r.nm==='Log Pearson III').D,beda:(x.gumbelS[6]/x.lp3[6]-1)*100};
 return JSON.parse(JSON.stringify(o))};

(async()=>{const br=await chromium.launch();
 {const c=await br.newContext();await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
  await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
  const pg=await c.newPage();await pg.goto(U+'/index.html');await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await pg.waitForTimeout(1500);
  const A=await pg.evaluate(hitung);await c.close();
  cek('masukan contoh SCS-CN dipakai aplikasi (120 mm, tanpa ARF, 200 km², α Nakayasu 2)',JSON.stringify(A.p1.masuk)==='[120,1,200,2]',A.p1.masuk);
  cek('debit puncak contoh pada jam ke-6',A.p1.tS===6,A.p1.tS);
  for(const [f,h] of Object.entries(isi)){const m=[...h.matchAll(/data-n="([^"]+)">([^<]+)</g)];if(f==='index.html')continue;
   const beda=m.filter(([,k,t])=>{const v=k.split('.').reduce((a,b)=>a==null?a:a[b],A),des=(t.split(',')[1]||'').length,x=+t.replace(/\./g,'').replace(',','.').replace('−','-');return typeof v!=='number'||!(Math.abs(v-x)<=.5*10**-des+1e-9)}).map(x=>x.slice(1));
   cek(`${f}: ${m.length} angka hitungan sama dengan aplikasi`,m.length>=30&&!beda.length,beda)}
  const sel=(h,j)=>{const t=h.slice(h.indexOf(j)),b=t.slice(0,t.indexOf('</table>'));return [...b.matchAll(/<td>(\d+)<\/td>/g)].map(x=>+x[1])};
  const h2=isi['koreksi-bias-gpm-imerg.html'],h3=isi['hujan-rencana-gumbel-log-pearson-iii.html'];
  cek('data 15 hari dan 20 tahun di halaman sama dengan yang diuji',JSON.stringify(sel(h2,'Contoh 15 hari'))===JSON.stringify(A.p2.S.flatMap((v,i)=>[v,A.p2.G[i]]))&&JSON.stringify([...sel(h3,'<caption>Hujan harian maksimum, tahun ke-1 '),...sel(h3,'<caption>Hujan harian maksimum, tahun ke-11')])===JSON.stringify(A.p3.am))}
 // isi untuk mesin pencari
 const peta=fs.readFileSync(path.join(WWW,'sitemap.xml'),'utf8');
 for(const [f,h] of Object.entries(isi)){const url=(h.match(/rel="canonical" href="([^"]+)"/)||[])[1]||'',d=(h.match(/name="description" content="([^"]+)"/)||[])[1]||'',t=(h.match(/<title>([^<]+)/)||[])[1]||'';
  let ld=null;try{ld=JSON.parse(h.match(/ld\+json">([\s\S]*?)<\/script>/)[1])}catch(e){}
  cek(`${f}: judul ≤ 65, deskripsi 70–160 karakter, satu h1, data terstruktur sah, canonical ada di sitemap`,t.length<=65&&d.length>=70&&d.length<=160&&(h.match(/<h1/g)||[]).length===1&&!!ld&&url.endsWith('/panduan/'+(f==='index.html'?'':f))&&peta.includes(`<loc>${url}</loc>`),{t:t.length,d:d.length,url});
  const putus=[...h.matchAll(/href="(?!https?:|#)([^"]+)"/g)].map(m=>m[1]).filter(u=>{const p=path.join(DIR,u);return !fs.existsSync(p)||(fs.statSync(p).isDirectory()&&!fs.existsSync(path.join(p,'index.html')))}),jangkar=[...h.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]).filter(i=>!h.includes(`id="${i}"`));
  cek(`${f}: tautan dan jangkar tidak putus, tanpa kata "gratis"`,!putus.length&&!jangkar.length&&!/gratis/i.test(h),{putus,jangkar})}
 // tampilan
 let giliran=Promise.resolve();
 for(const [n,w,hh,sentuh] of [['hp',360,800,true],['laptop',1366,768,false]])for(const tema of ['light','dark'])await Promise.all(berkas.map(async f=>{
  const c=await br.newContext({viewport:{width:w,height:hh},hasTouch:sentuh,colorScheme:tema}),pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));pg.on('requestfailed',r=>err.push(r.url()));
  await pg.goto(`${U}/panduan/${f}`);await pg.evaluate(()=>document.fonts.ready);
  const u=await pg.evaluate(()=>{const lum=c=>{const a=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]},rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
    const latar=e=>{for(;e;e=e.parentElement){const b=rgb(getComputedStyle(e).backgroundColor);if(b.length===3||b[3]===1)return b}return[255,255,255]};let min=99,di='';
    document.querySelectorAll('body *').forEach(e=>{if(![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())||!e.getClientRects().length||e.closest('title'))return;const s=getComputedStyle(e),t=rgb(e instanceof SVGElement?s.fill:s.color).slice(0,3),a=lum(t),b=lum(latar(e).slice(0,3)),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<min){min=k;di=e.textContent.slice(0,40)}});
    const kecil=[...document.querySelectorAll('header a,.tb,.isi a,.lain a,.kartu a,summary')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent.slice(0,30));
    return{geser:document.documentElement.scrollWidth-innerWidth,min,di,kecil}});
  cek(`${f} ${n} ${tema}: tanpa geser samping, kontras ≥ 4,5 (${u.min.toFixed(1)}), sasaran sentuh ≥ 44 px, tanpa galat`,u.geser<=0&&u.min>=4.5&&!u.kecil.length&&!err.length,{...u,err});
  // halaman panjang difoto bergantian: beberapa foto penuh sekaligus bisa ditolak peramban di mesin tanpa kartu grafis
  await (giliran=giliran.then(()=>pg.screenshot({path:path.join(OUT,`${f.replace('.html','')}-${n}-${tema}.png`),fullPage:true})));await c.close()}));
 // bagian "Panduan perhitungan" di halaman muka: efek muncul saat digulir sama dengan kartu Cakupan analisis, dan tetap terbaca bila gerak dikurangi
 for(const [n,w,hh,tema,diam] of [['HP',360,800,'gelap'],['HP',360,800,'cerah'],['laptop',1366,768,'gelap'],['laptop',1366,768,'cerah'],['HP gerak dikurangi',360,800,'cerah',1]]){
  const c=await br.newContext({viewport:{width:w,height:hh},hasTouch:w<500,colorScheme:tema==='gelap'?'dark':'light',reducedMotion:diam?'reduce':'no-preference'}),pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));
  await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());
  await c.addInitScript(()=>{for(const [k,v] of [['hidro-bahasa','id'],['hidro-kenal','1'],['hidro-kenal-baru','9999'],['hidro-muka-uji','1']])localStorage.setItem(k,v)});
  await pg.goto(U+'/index.html');await pg.waitForFunction(()=>{const m=document.getElementById('muka');return m&&!m.hidden&&m.shadowRoot},null,{timeout:20000});await pg.waitForTimeout(1500);
  const lihat=()=>pg.evaluate(()=>{const r=document.getElementById('muka').shadowRoot,g=e=>{const s=getComputedStyle(e);return[+s.opacity,s.transform,s.transitionDuration,s.transitionDelay]};return{li:[...r.querySelectorAll('.plist li')].map(g),f:g(r.querySelector('.fgrid .f')),a:getComputedStyle(r.querySelector('.plist a')).transitionDuration}});
  const ke=async s=>{await pg.evaluate(s=>{const m=document.getElementById('muka');s?m.shadowRoot.querySelector(s).scrollIntoView({block:'center',behavior:'instant'}):m.scrollTop=0},s);await pg.waitForTimeout(1300)};
  const awal=await lihat();await ke('.plist');const tampil=await lihat();await pg.screenshot({path:path.join(OUT,`muka-${n.replace(/ /g,'-')}-${tema}.png`)});await ke('');const lagi=await lihat(),semua=(x,o)=>x.li.length===3&&x.li.every(v=>v[0]===o);
  cek(`halaman muka ${n} ${tema}: `+(diam?'panduan langsung terlihat tanpa gerak':'panduan muncul berurutan saat digulir, seperti kartu Cakupan analisis, dan berulang'),
   !err.length&&semua(tampil,1)&&(diam?semua(awal,1)&&parseFloat(awal.a)===0:semua(awal,0)&&semua(lagi,0)&&awal.li[0][2]===awal.f[2]&&awal.li[0][1]===awal.f[1]&&awal.li.map(v=>parseFloat(v[3])).join()==='0,0.07,0.14'&&awal.a==='0.2s'),{awal,tampil,lagi,err});await c.close()}
 await br.close();console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
