// Menulis nomor versi dari version.json ke <meta name="versi-aplikasi"> di index.html, sehingga halaman yang sudah
// terbuka tahu versi dirinya sendiri (version.json di server selalu yang terbaru, jadi tidak bisa dipakai untuk itu).
//   node tools/bangun/cap_versi.js                     cap www/index.html (sebelum buat_manifest.js)
//   node tools/bangun/cap_versi.js --periksa <folder>  gagal bila index.html dan version.json di folder itu berbeda versi
const fs=require('fs'),path=require('path');
const arg=process.argv.slice(2),periksa=arg[0]==='--periksa',dir=(periksa?arg[1]:arg[0])||path.join(__dirname,'..','..','www');
const v=JSON.parse(fs.readFileSync(path.join(dir,'version.json'),'utf8')),f=path.join(dir,'index.html'),h=fs.readFileSync(f,'utf8');
const RE=/<meta name="versi-aplikasi" content="([^"]*)" data-build="([^"]*)">/,m=RE.exec(h);
if(!m){console.error('meta versi-aplikasi tidak ada di '+f);process.exit(1)}
if(!/^[\w.-]+$/.test(v.version)||!Number.isInteger(+v.build)){console.error('version.json tidak sah: '+JSON.stringify(v));process.exit(1)}
if(periksa){const sama=m[1]===v.version&&+m[2]===+v.build;console.log(`${dir}: halaman ${m[1]} (build ${m[2]}), version.json ${v.version} (build ${v.build}) ${sama?'sama':'BERBEDA'}`);process.exit(sama?0:1)}
fs.writeFileSync(f,h.replace(RE,`<meta name="versi-aplikasi" content="${v.version}" data-build="${+v.build}">`));
console.log('index.html diberi versi '+v.version+' (build '+v.build+')');
