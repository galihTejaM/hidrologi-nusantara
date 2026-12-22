// Alat bersama pemeriksaan audit di peramban: membuka aplikasi tanpa akun, pindah tab, dan mengisi isian.
const {chromium}=require('playwright'),{pencatat}=require('./pencatat');
const URL='http://127.0.0.1:8790/index.html',sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Buka aplikasi tanpa Firebase. awal: 'contoh' = data contoh Way Apu, 'kosong' = pekerjaan baru tanpa data.
async function buka(br,{bahasa='id',awal='contoh',opsi={},siapkan}={}){
 const c=await br.newContext({viewport:{width:360,height:780},...opsi});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(([b,a])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');
  if(a==='contoh')sessionStorage.setItem('hidro-contoh','1')},[bahasa,awal]);
 if(siapkan)await siapkan(c);
 const pg=await c.newPage(),galat=[];pg.on('pageerror',e=>galat.push('galat: '+e.message));
 pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR/.test(m.text()))galat.push('konsol: '+m.text())});
 await pg.goto(URL);await siap(pg,awal==='contoh');
 if(awal==='kosong'){await pg.evaluate(()=>HidroProyek.create({name:'Audit pekerjaan kosong',meta:{awal:'kosong'}}));await sleep(1500);await siap(pg,false)}
 return{c,pg,galat}}
async function siap(pg,adaHasil=true){
 await pg.waitForFunction(h=>!document.getElementById('boot')&&!/\b(booting|restoring)\b/.test(document.documentElement.className)&&(!h||(typeof LAST!=='undefined'&&!!LAST)),adaHasil,{timeout:180000});await sleep(1500)}
const jumlahTab=pg=>pg.evaluate(()=>document.querySelectorAll('#nv button').length);
const tab=async(pg,i,jeda=700)=>{await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await sleep(jeda)};
const isi=(pg,o,jeda=1200)=>pg.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);if(!e)throw new Error('tidak ada #'+k);if(e.type==='checkbox')e.checked=v;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}},o).then(()=>sleep(jeda));
module.exports={chromium,URL,sleep,pencatat,buka,siap,jumlahTab,tab,isi};
