// Membuat www/asset-manifest.json: daftar SHA-256 semua aset aplikasi, dipakai layar pemuatan
// untuk memeriksa apakah ada berkas yang rusak. Jalankan: node tools/bangun/buat_manifest.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');
// robots.txt, sitemap.xml, ikon website, panduan/, dan syarat/ hanya untuk mesin pencari dan pembaca website, tidak dipakai aplikasi, jadi tidak ikut dipindai.
// lib/maplibre (globe 3D, ±1 MB) dilewati: dimuat malas hanya saat globe dibuka, agar pemindaian saat buka aplikasi tidak bertambah lama.
const root=process.argv[2]||path.join(__dirname,'..','..','www'),skip=new Set(['asset-manifest.json','version.json','robots.txt','sitemap.xml','favicon.ico','ikon-192.png','apple-touch-icon.png']);
const out=[];(function walk(d){for(const f of fs.readdirSync(d).sort()){const p=path.join(d,f),r=path.relative(root,p).split(path.sep).join('/');
 if(fs.statSync(p).isDirectory())walk(p);else if(!skip.has(r)&&!/^(lib\/maplibre|panduan|syarat)\//.test(r)){const b=fs.readFileSync(p);out.push({f:r,n:b.length,h:crypto.createHash('sha256').update(b).digest('hex')})}}})(root);
// build dari version.json yang sama dengan meta versi-aplikasi di index.html (cap_versi.js), supaya layar pembuka bisa menolak daftar dari build lain
let build=0;try{build=+JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')).build||0}catch(_){}
fs.writeFileSync(path.join(root,'asset-manifest.json'),JSON.stringify({dibuat:new Date().toISOString(),build,berkas:out}));
console.log(out.length+' berkas, '+(out.reduce((a,x)=>a+x.n,0)/1e6).toFixed(2)+' MB');
