// Ukur waktu MEMBUKA PEKERJAAN besar (layar "Sedang memproses data.") di HP tiruan 412×860, CPU diperlambat N×:
// CSV GPM harian 17 titik 2000–2024 + KML 17 sub-DAS + 16 isian diubah di berbagai tab, lalu muat ulang.
// Mencetak waktu buka dan memeriksa angka hasil (R, LAST, Qp semua kala ulang) dan semua isian sama sebelum/sesudah buka.
// ACUAN=berkas.json membandingkan dengan hasil versi lain (mis. kode lama lewat git stash), termasuk daftar id kartu.
// BANYAK=1 mengubah hampir semua isian angka; PETA=800 meniru petak peta dari internet dengan jeda ±800 ms.
// PROF=1 mencetak profil CPU. Siapkan: npx http-server www -p 8790 -s   lalu: node tools/ukur/ukur_buka_pekerjaan.js [lambat=4] [keluaran.json]
const D=(require('../uji/folder').TMP+'/ukur-buka');require('fs').mkdirSync(D,{recursive:true});
(()=>{const fs=require('fs');if(fs.existsSync(D+'/gpm17.csv'))return;
let s=12345;const r=()=>(s=(s*16807)%2147483647)/2147483647;
const N=17;let out='Tanggal,'+Array.from({length:N},(_,i)=>'GPM '+(i+1)).join(',')+'\n';
for(let d=new Date(Date.UTC(2000,0,1));d<=new Date(Date.UTC(2024,11,31));d.setUTCDate(d.getUTCDate()+1)){const row=[];for(let i=0;i<N;i++){const u=r();row.push(u<0.45?'0.0':(-Math.log(r())*12*(1+i/40)).toFixed(1))}out+=d.toISOString().slice(0,10)+','+row.join(',')+'\n'}
fs.writeFileSync(D+'/gpm17.csv',out);
// KML: DAS + 17 sub-DAS (grid) + sungai, around Buru
let k='<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>';
const x0=126.3,y0=-3.5,w=0.06;const poly=(n,a,b,c,d)=>`<Placemark><name>${n}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${a},${b} ${c},${b} ${c},${d} ${a},${d} ${a},${b}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`;
for(let i=0;i<N;i++){const cx=i%6,cy=Math.floor(i/6);k+=poly('Sub-DAS '+(i+1),(x0+cx*w).toFixed(3),(y0+cy*w).toFixed(3),(x0+(cx+1)*w).toFixed(3),(y0+(cy+1)*w).toFixed(3))}
k+=`<Placemark><name>Sungai Utama</name><LineString><coordinates>${x0+0.01},${y0+0.01},20 ${x0+0.35},${y0+0.17},600</coordinates></LineString></Placemark></Document></kml>`;
fs.writeFileSync(D+'/das17.kml',k)
})();
const {chromium}=require('playwright');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RATE=+(process.argv[2]||4),OUT=process.argv[3]||D+'/hasil.json';const WWW=process.env.WWW||require('path').join(__dirname,'..','..','www');const PORT=process.env.PORT||8790;
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860},isMobile:true,hasTouch:true});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 // PETA=ms: petak peta luar dijawab gambar kosong sesudah jeda acak, seperti saat ada internet
 if(process.env.PETA){const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');await c.route(u=>u.hostname!=='127.0.0.1',async r=>{await sleep(+process.env.PETA*(.3+Math.random()));r.fulfill({status:200,contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:png}).catch(()=>{})})}
 await c.route('**/js/project.js',r=>{let s=fs.readFileSync(WWW+'/js/project.js','utf8');const M=(t)=>`(window.__m=window.__m||[]).push([${t},performance.now()]);`;
  s=s.replace("async function restore(p){","async function restore(p){"+M("'mulai'"));
  s=s.replace(/(finally\{restoring=false;)/,"$1"+M("'selesai'"));
  s=s.replace("el.dispatchEvent(new Event('change',{bubbles:true}));await idle(600)}","el.dispatchEvent(new Event('change',{bubbles:true}));await idle(600);"+M("'berkas '+id")+"}");
  s=s.replace("tabs.forEach(b=>b.click());goal();await idle(200);\n  const want","tabs.forEach(b=>b.click());goal();await idle(200);"+M("'klik semua tab'")+"\n  const want");
  s=s.replace(/(gambar\(\);await idle\(200\);)(const jejak|if\(!n\)break)/,"$1"+M("'putaran '+pass+' isian='+n")+"$2");
  r.fulfill({contentType:'application/javascript',body:s})});
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');
  window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true})});
 const pg=await c.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept().catch(()=>{}));
 const tenang=()=>pg.waitForFunction(()=>!document.documentElement.classList.contains('restoring')&&!document.getElementById('skel'),null,{timeout:600000,polling:100});
 await pg.goto(`http://127.0.0.1:${PORT}/index.html`,{waitUntil:'load'});await pg.waitForFunction(()=>window.HidroProyek&&HidroProyek.create,null,{timeout:60000});
 await Promise.all([pg.waitForNavigation({timeout:60000}),pg.evaluate(()=>HidroProyek.create({name:'Uji 17 sub-DAS'}))]);
 await tenang();await sleep(1500);
 await pg.setInputFiles('#fl',D+'/gpm17.csv');await sleep(5000);await pg.setInputFiles('#kml',D+'/das17.kml');await sleep(5000);
 // ubah ±12 isian di berbagai tab
 const ub=await pg.evaluate(async banyak=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const log=[];
  const tabs=[...document.querySelectorAll('#nv button')];
  const ganti=(id,fn)=>{const e=document.getElementById(id);if(!e)return log.push(id+':-');const v0=e.value;fn(e);if(e.value===v0)return log.push(id+':=');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));log.push(id+':'+v0+'→'+e.value)};
  const opsi=k=>e=>{const o=[...e.options].map(x=>x.value);e.value=o[Math.min(k,o.length-1)]};
  for(const [t,id,fn] of [[2,'iA',e=>e.value='250'],[2,'iL',e=>e.value='25'],[2,'iS',e=>e.value='0.012'],[2,'iLc',e=>e.value='11'],[1,'bcmeth',opsi(1)],[1,'bcmode',opsi(1)],[3,'iCN',e=>e.value='78'],[3,'iK',e=>e.value='0.85'],[2,'pgm',opsi(1)],[3,'mrM',opsi(1)],[3,'pmpm',opsi(1)],[3,'arfm',opsi(1)],[4,'iQbM',opsi(1)],[4,'sbm',opsi(1)],[0,'yr0',opsi(2)]]){
   tabs[t]&&tabs[t].click();await sl(300);ganti(id,fn);await sl(1500)}
  // BANYAK=1: hampir semua isian angka ikut diubah, seperti pekerjaan yang sudah lama diisi
  if(banyak)for(const b of tabs){b.click();await sl(600);const K=new Set([...document.querySelectorAll('main input[id],main select[id]')].filter(e=>e.closest('section:not(.hid)')&&!/^(checkbox|radio|file|hidden)$/.test(e.type)).map(e=>e.id));
   for(const id of K){const e=document.getElementById(id);if(!e||e.disabled||/^(iA|iL|iS|iLc|iCN|yr\d|demmax)$/.test(id))continue;
    if(e.tagName==='SELECT'){if(e.options.length>1&&!/^(ph|iHy|iM$|iT)/.test(id))ganti(id,opsi(1));await sl(150);continue}
    const x=parseFloat(String(e.value).replace(',','.'));if(!(x>0))continue;const st=+e.step||0;ganti(id,q=>q.value=st?+(x+st).toFixed(6):+(x*1.03).toPrecision(4));await sl(150)}}
  tabs[0].click();await sl(1500);await HidroProyek.save();return log},!!process.env.BANYAK);
 console.log('isian diubah:',ub.join(' | '));
 const sidik=()=>pg.evaluate(()=>{try{window.HidroLancar&&HidroLancar.flush()}catch(_){}const r=x=>Array.isArray(x)?x.map(v=>+(+v).toFixed(6)):x;
  const L=typeof LAST!=='undefined'&&LAST?{mS:LAST.mS,mN:LAST.mN,mI:LAST.mI,mK:LAST.mK,P24:LAST.P24,A:LAST.A,CN:LAST.CN,Tk:LAST.Tk}:null;
  const isian=HidroProyek.snapshot();let Q=null;try{Q=LAST&&qAll(LAST).map(q=>[q.T,q.S,q.N,q.I,q.K,q.P])}catch(_){}const ids=[...document.querySelectorAll('main [id]')].map(e=>e.id).filter(x=>!/^(lf|leaflet|ch\d|chart|c\d)/.test(x)).sort();return{ids,Q,R:{am:r(R.am),years:R.years,gumbel:r(R.gumbel),lp3:r(R.lp3),logn:r(R.logn),mean:R.mean,sd:R.sd,nd:R.nd},LAST:L,isian}});
 const A=await sidik();
 const cdp=await c.newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
 if(process.env.PROF){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start')}
 const t0=Date.now();await pg.reload({waitUntil:'load',timeout:300000});await tenang();const total=Date.now()-t0;
 const r=await pg.evaluate(()=>({m:window.__m,lt:window.__lt}));
 if(process.env.PROF){const {profile}=await cdp.send('Profiler.stop');const byId=new Map(profile.nodes.map(n=>[n.id,n]));const cnt={};profile.samples.forEach((id,i)=>cnt[id]=(cnt[id]||0)+(profile.timeDeltas[i]||0));const par={};profile.nodes.forEach(n=>(n.children||[]).forEach(ch=>par[ch]=n.id));const inc={},self={};const key=f=>(f.functionName||'(anon)')+' '+f.url.split('/').pop()+':'+(f.lineNumber+1);for(const n of profile.nodes){const v=cnt[n.id]||0;if(!v)continue;self[key(n.callFrame)]=(self[key(n.callFrame)]||0)+v;const seen=new Set();let x=n.id;while(x){const k=key(byId.get(x).callFrame);if(!seen.has(k)){inc[k]=(inc[k]||0)+v;seen.add(k)}x=par[x]}}const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>(v/1e6).toFixed(2).padStart(7)+' '+k).join('\n');console.log('SELF\n'+top(self,15)+'\nINKL\n'+top(inc,60))}await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await sleep(3000);
 const B=await sidik();
 const beda=[];for(const k of Object.keys(A.isian))if(String(A.isian[k])!==String(B.isian[k]))beda.push(k+': '+A.isian[k]+' ≠ '+B.isian[k]);
 const sama=JSON.stringify(A.R)===JSON.stringify(B.R)&&JSON.stringify(A.LAST)===JSON.stringify(B.LAST)&&JSON.stringify(A.Q)===JSON.stringify(B.Q);
 if(process.env.ACUAN){const C=JSON.parse(fs.readFileSync(process.env.ACUAN));const ks=['R','LAST','Q','isian','ids'];const ia=new Set(C.ids),ib=new Set(B.ids);console.log('id hilang:',[...ia].filter(x=>!ib.has(x)).slice(0,15),'id baru:',[...ib].filter(x=>!ia.has(x)).slice(0,15));console.log('SAMA DENGAN ACUAN (kode lama):',ks.map(k=>k+'='+(JSON.stringify(C[k])===JSON.stringify(B[k]))).join(' '))}
 let pv=0;for(const [k,t] of r.m){console.log(('  '+(t/1000).toFixed(1)).padStart(7),'dtk  +'+((t-pv)/1000).toFixed(1),k);pv=t}
 console.log(`lambat ${RATE}x  buka total ${(total/1000).toFixed(1)} dtk  (restore mulai ${(r.m[0][1]/1000).toFixed(1)}, selesai ${(r.m.at(-1)[1]/1000).toFixed(1)})  tugas panjang ${(r.lt.reduce((a,b)=>a+b[1],0)/1000).toFixed(1)} dtk`);
 console.log('angka hasil sama sebelum/sesudah buka:',sama,' isian beda:',beda.length,beda.slice(0,8));console.log('LAST',JSON.stringify(B.LAST),await pg.evaluate(()=>(document.getElementById('out')||{}).textContent.slice(0,200)));
 fs.writeFileSync(OUT,JSON.stringify(B));console.log('galat',errs.slice(0,5));await br.close()})();
