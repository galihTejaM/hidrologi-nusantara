// Pagar angka kunci (Tahap A perapian, Des 2026): memotret angka hasil analisa data contoh DAS Way Apu lalu
// mencocokkannya dengan tools/uji/acuan/angka-kunci.json. Gunanya: perapian kode (ganti nama, pecah berkas, muat malas)
// tidak boleh mengubah angka hasil. Bila angka berubah karena perbaikan rumus yang disengaja, perbarui acuan dengan
//   node tools/uji/uji_angka_kunci.js --perbarui
// lalu sebutkan alasannya di pesan commit.
// Siapkan: npm test (menyalakan server sendiri), atau python3 -m http.server 8790 -d www lalu node tools/uji/uji_angka_kunci.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ACUAN=path.join(__dirname,'acuan','angka-kunci.json'),PERBARUI=process.argv.includes('--perbarui');
const URL=(process.env.UJI_URL||'http://127.0.0.1:8790')+'/index.html';
const TOL=1e-9; // relatif; hitungan deterministik, jadi selisih apa pun berarti kode berubah perilaku

// Kondisi yang dipotret: data contoh apa adanya, lalu beberapa ubahan isian di tab 4 dan 5.
const KONDISI=[
 {nama:'bawaan data contoh',isian:{}},
 {nama:'Gumbel, T 100 tahun',isian:{iM:'gumbel',iT:'7'}},
 {nama:'Log Pearson III, CN 85',isian:{iM:'lp3',iCN:'85'}},
 {nama:'tc Bransby-Williams, Td 12 jam',isian:{iTc:'bw',iTd:'12'}},
 {nama:'waktu tunda Snyder dari Ct 1,5',isian:{iTpN:'ct'}},
];

async function potret(pg){return pg.evaluate(()=>{
 const r6=x=>typeof x==='number'?x:x;const L=LAST||{},H=L.sd&&L.lump?L.lump:null;
 const F=['mean','sd','skew','Yn','Sn','gumbel','gumbelS','logn','lognM','lp3','p3','ln3'];
 const o={jumlah_tahun:R.am.length,am:R.am,T:R.T};F.forEach(k=>{if(R[k]!==undefined)o['R.'+k]=R[k]});
 try{o['GEV']=gevQs(R.am,KAP)}catch(e){}
 ['P24','Pe','tc','CN','CNe','Td','TpS','QpS','TbS','tp','tpR','QpN','TpN','TbN','TpI','QpI','TbI','tgK','TpK','QpK','TbK','Ia','Sx','mS','mN','mI','mK','tS','tN','tI','tK','Qb']
  .forEach(k=>{if(typeof L[k]==='number')o['hidrograf.'+k]=L[k]});
 if(H)['mS','mN','mI','mK','tS','tN','tI','tK'].forEach(k=>{if(typeof H[k]==='number')o['lumped.'+k]=H[k]});
 o['model_sub_das']=!!L.sd;o['pe']=L.pe;
 return JSON.parse(JSON.stringify(o))})}

function banding(a,b,awal,hasil){
 if(Array.isArray(b)){if(!Array.isArray(a)||a.length!==b.length){hasil.push([awal,a,b]);return}b.forEach((v,i)=>banding(a[i],v,awal+'['+i+']',hasil));return}
 if(typeof b==='number'){const e=b===0?Math.abs(a):Math.abs(a-b)/Math.abs(b);if(!(typeof a==='number'&&(e<=TOL||(isNaN(a)&&isNaN(b)))))hasil.push([awal,a,b]);return}
 if(b&&typeof b==='object'){if(!a||typeof a!=='object'){hasil.push([awal,a,b]);return}for(const k of Object.keys(b))banding(a[k],b[k],awal?awal+'.'+k:k,hasil);return}
 if(a!==b)hasil.push([awal,a,b])}

(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:412,height:860}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort()); // tanpa internet: peta dasar, cuaca, dll.
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1')});
 const pg=await c.newPage(),err=[];pg.on('pageerror',e=>err.push(e.message));await pg.goto(URL);
 await pg.waitForFunction(()=>typeof R!=='undefined'&&R.am&&R.am.length&&typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2000);
 const semua={},ids=[...new Set(KONDISI.flatMap(k=>Object.keys(k.isian)))];
 const awal=await pg.evaluate(ids=>Object.fromEntries(ids.map(id=>[id,(document.getElementById(id)||{}).value])),ids);
 for(const k of KONDISI){ // tiap kondisi = isian awal data contoh + ubahan kondisi itu saja
  await pg.evaluate(o=>{for(const[id,v]of Object.entries(o)){const e=document.getElementById(id);if(!e)throw new Error('isian #'+id+' tidak ada');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}if(typeof calc==='function')calc()},Object.assign({},awal,k.isian));
  await sleep(1500);semua[k.nama]=await potret(pg)}
 await br.close();
 if(err.length){console.log('  ✗ galat JS:',err.slice(0,3).join(' | '));process.exit(1)}
 if(PERBARUI||!fs.existsSync(ACUAN)){fs.mkdirSync(path.dirname(ACUAN),{recursive:true});
  fs.writeFileSync(ACUAN,JSON.stringify({catatan:'Dibuat oleh tools/uji/uji_angka_kunci.js --perbarui. Jangan diubah tangan.',dibuat:new Date().toISOString().slice(0,10),kondisi:semua},null,1)+'\n');
  console.log('  acuan ditulis:',path.relative(process.cwd(),ACUAN));process.exit(0)}
 const acuan=JSON.parse(fs.readFileSync(ACUAN,'utf8')).kondisi;let ok=0,gagal=0;
 for(const[nama,v]of Object.entries(acuan)){const beda=[];banding(semua[nama]||{},v,'',beda);
  // kunci baru yang belum ada di acuan tidak dianggap gagal; kunci acuan yang hilang dianggap gagal
  if(beda.length){gagal++;console.log('  ✗',nama);beda.slice(0,8).forEach(([k,a,b])=>console.log('      ',k,'sekarang',JSON.stringify(a),'acuan',JSON.stringify(b)));if(beda.length>8)console.log('       … dan',beda.length-8,'lagi')}
  else{ok++;console.log('  ✓',nama,'('+Object.keys(v).length+' besaran sama persis)')}}
 const S=semua['bawaan data contoh'];if(S)console.log('  Way Apu: Qp lumped SCS',(S['lumped.mS']||S['hidrograf.mS']).toFixed(2),'m³/s, gabungan sub-DAS',S['hidrograf.mS'].toFixed(2),'m³/s');
 console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
