// Simpan-pulihkan lintas versi (aturan C6): pekerjaan disimpan di versi lama (www dari git), lalu dibuka di versi sekarang
// pada alamat yang sama. Semua isian tersimpan harus kembali sama dan Qp tidak berubah.
//   node tools/audit/cek_lintas_versi.js [acuan-git]    bawaan: titik cabang dari origin/apk-android, atau commit gabungan sebelumnya
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const {chromium,pencatat,buka,siap,sleep,jumlahTab,isi}=require('./bantu'),{cek,info,selesai}=pencatat(),AKAR=path.join(__dirname,'..','..');
const git=(...a)=>execFileSync('git',a,{cwd:AKAR,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
function acuanLama(){if(process.argv[2])return git('rev-parse','--verify',process.argv[2]+'^{commit}');
 const kini=git('rev-parse','HEAD');let d;try{d=git('merge-base','HEAD','origin/apk-android')}catch(_){return git('rev-parse','HEAD~1')}
 // www sama persis dengan titik cabang berarti tidak ada yang dibandingkan: mundur ke gabungan sebelumnya
 return d===kini||!git('diff','--name-only',d,'--','www')?git('rev-parse',d+'~1'):d}
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.txt':'text/plain','.png':'image/png','.svg':'image/svg+xml'};
// isian yang diubah di versi lama (nilai bukan bawaan)
const UBAH={iCN:'82',iTd:'12',iTc:'bw',iM:'lp3',iT:'5',iCt:'1.8',iCp:'0.7',iKa:'2.4'};
(async()=>{let lama;try{lama=acuanLama()}catch(e){cek('versi lama tersedia di riwayat git (butuh git fetch lengkap)',false,String(e.message));process.exit(selesai())}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lama-'));execFileSync('sh',['-c','git archive "$1" www | tar -x -C "$2"','sh',lama,dir],{cwd:AKAR});
 info('versi lama '+git('log','-1','--format=%h %cs %s',lama));
 const br=await chromium.launch();let pakaiLama=true;
 const {c,pg,galat}=await buka(br,{awal:'',siapkan:c=>c.route('http://127.0.0.1:8790/**',r=>{if(!pakaiLama||/firebase-config\.js/.test(r.request().url()))return r.fallback();
  let p=decodeURIComponent(new (require('url').URL)(r.request().url()).pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(dir,'www',path.normalize(p));
  return fs.existsSync(f)?r.fulfill({contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}):r.fulfill({status:404,body:''})})});
 await pg.evaluate(()=>HidroProyek.create({name:'Audit lintas versi',meta:{data:'contoh'}}));await sleep(1500);await siap(pg);
 const potret=()=>pg.evaluate(async()=>({f:(await HidroProyek.get(HidroProyek.current().id)).fields,q:[LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.P24,LAST.Pe]}));
 const n=await jumlahTab(pg);for(let i=0;i<n;i++){await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await sleep(250)}
 await isi(pg,UBAH,2500);
 // CN satu sub-DAS diketik di versi lama: harus tetap dipakai walau tempat mengisinya pindah ke kartu Nilai CN
 await pg.evaluate(()=>{const e=document.querySelector('#sbbox [data-sb="2"][data-k="CN"]');e.value='88';e.dispatchEvent(new Event('change',{bubbles:true}))});await sleep(1500);await pg.evaluate(()=>HidroProyek.save());await sleep(1000);const A=await potret();
 pakaiLama=false;await pg.reload();await sleep(1500);await siap(pg);for(let i=0;i<n;i++){await pg.evaluate(i=>document.querySelectorAll('#nv button')[i].click(),i);await sleep(250)}
 await sleep(1500);const layar=await pg.evaluate(ids=>Object.fromEntries(ids.map(i=>[i,(document.getElementById(i)||{}).value])),Object.keys(UBAH));
 await pg.evaluate(()=>HidroProyek.save());await sleep(1000);const B=await potret();
 const kunci=Object.keys(A.f),bedaF=kunci.filter(k=>JSON.stringify(A.f[k])!==JSON.stringify(B.f[k])).map(k=>`${k}: ${JSON.stringify(A.f[k])} menjadi ${JSON.stringify(B.f[k])}`);
 cek(`${Object.keys(UBAH).length} isian yang diubah tampil sama di versi baru`,Object.entries(UBAH).every(([k,v])=>String(layar[k])===v),layar);
 cek(`${kunci.length} isian tersimpan sama sesudah dibuka versi baru`,kunci.length>100&&!bedaF.length,bedaF);
 cek('Qp SCS/Snyder/ITB/Nakayasu, hujan rencana, dan hujan efektif sama',A.q.every((x,i)=>Math.abs(x-B.q[i])<=1e-9*Math.abs(x)),{lama:A.q,baru:B.q});
 cek('tidak ada galat',!galat.length,[...new Set(galat)]);await br.close();fs.rmSync(dir,{recursive:true,force:true});process.exit(selesai())})();
