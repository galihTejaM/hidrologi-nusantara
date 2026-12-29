// Galat konsol dan Validasi rumus di 4 bahasa: buka data contoh Way Apu, telusuri semua tab.
//   node tools/audit/cek_bahasa.js            galat halaman, galat konsol, dan benchRun (angka tidak boleh ikut bahasa)
//   node tools/audit/cek_bahasa.js --kamus    ditambah pencarian teks Indonesia yang tersisa di EN/ZH/JA
const {chromium,pencatat,buka,jumlahTab,tab}=require('./bantu'),{cek,info,selesai}=pencatat(),KAMUS=process.argv.includes('--kamus');
// Kata tugas khas Indonesia: bila ada di node teks yang tampil, teks itu belum diterjemahkan.
const KATA='yang|dan|dengan|untuk|tidak|dari|adalah|belum|sudah|pada|atau|dihitung|dipakai|digunakan|karena|lebih|setiap|semua|bila|agar|oleh|sesuai|berdasarkan|pilih|unggah|isikan';
(async()=>{const br=await chromium.launch(),patokan={};
 const periksa=async b=>{const {c,pg,galat}=await buka(br,{bahasa:b}),n=await jumlahTab(pg),sisa=new Map();
  for(let i=0;i<n;i++){await tab(pg,i);if(!KAMUS||b==='id')continue;
   (await pg.evaluate(K=>{const re=new RegExp('(^|[^\\p{L}])('+K+')(?![\\p{L}])','iu'),lewat='script,style,textarea,[contenteditable],.notr,#pjbar .pjn,option,cite,i,em',a=[];
    const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){const p=x.parentElement;if(!p||p.closest(lewat)||!p.getClientRects().length)continue;const t=x.nodeValue.replace(/\S+\.xlsx/g,' ').replace(/\s+/g,' ').trim();if(re.test(t))a.push(t)}return a},KATA)).forEach(t=>sisa.has(t)||sisa.set(t,i+1))}
  const B=await pg.evaluate(()=>benchRun().map(x=>({n:x.grp+' / '+x.nm,ok:x.ok,v:x.v}))),q=await pg.evaluate(()=>[LAST.mS,LAST.mN,LAST.mI,LAST.mK]);patokan[b]={B:B.map(x=>x.v),q};
  cek(`${b}: ${n} tab tanpa galat halaman atau konsol`,!galat.length,[...new Set(galat)],'Tinggi');
  cek(`${b}: Validasi rumus ${B.filter(x=>x.ok).length}/${B.length}`,B.length>0&&B.every(x=>x.ok),B.filter(x=>!x.ok).map(x=>x.n+' = '+x.v),'Kritis');
  if(KAMUS&&b!=='id')cek(`${b}: tidak ada teks Indonesia tersisa di layar (${sisa.size} teks)`,!sisa.size,[...sisa].map(([t,i])=>`tab ${i}: ${t}`),'Sedang');
  await c.close()};
 await Promise.all([periksa('id'),periksa('en')]);await Promise.all([periksa('zh'),periksa('ja')]);
 const beda=['en','zh','ja'].filter(b=>JSON.stringify(patokan[b])!==JSON.stringify(patokan.id));cek('angka hasil sama di 4 bahasa',!beda.length,beda,'Kritis');
 info('Qp SCS/Snyder/ITB/Nakayasu '+patokan.id.q.map(x=>x.toFixed(1)).join(' / ')+' m³/s');
 await br.close();process.exit(selesai())})();
