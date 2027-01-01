// Aturan sumber skrip (Content-Security-Policy script-src) untuk website di Firebase Hosting.
// Skrip sebaris (<script> tanpa src) diizinkan lewat sidik SHA-256 isinya, jadi sidik dihitung dari berkas yang benar-benar
// diterbitkan, sesudah semua langkah bangun. Skrip dari luar hanya dari 'self' dan layanan Google yang dipakai Firebase:
// masuk dengan Google (apis.google.com, www.gstatic.com) dan App Check reCAPTCHA (www.google.com/recaptcha/).
// 'wasm-unsafe-eval': mesin genangan/hulu memakai WebAssembly. worker-src blob:: MapLibre membuat worker dari blob.
// Pemakaian:
//   node tools/bangun/csp_skrip.js --tulis hosting firebase.json   (CI, sebelum deploy: tambahkan script-src ke header)
//   node tools/bangun/csp_skrip.js --periksa www                   (uji: tidak ada atribut onclick/onchange/... di HTML)
//   node tools/bangun/csp_skrip.js --cetak www                     (tampilkan aturan yang akan dipasang)
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const LUAR=["https://apis.google.com","https://www.gstatic.com","https://www.google.com/recaptcha/"];
function html(dir){const o=[];(function jalan(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())jalan(p);else if(/\.html?$/i.test(e.name))o.push(p)}})(dir);return o.sort()}
// isi setiap <script> sebaris yang dijalankan peramban (bukan JSON-LD/JSON)
function sebaris(teks){const o=[],re=/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m;while((m=re.exec(teks))){const at=m[1]||'';if(/\bsrc\s*=/i.test(at))continue;const ty=(at.match(/\btype\s*=\s*["']?([^"'\s>]+)/i)||[])[1];if(ty&&!/^(module|text\/javascript|application\/javascript)$/i.test(ty))continue;o.push(m[2])}return o}
const sidik=s=>"'sha256-"+crypto.createHash('sha256').update(s,'utf8').digest('base64')+"'";
function aturan(dir){const S=new Set();for(const f of html(dir))for(const s of sebaris(fs.readFileSync(f,'utf8')))S.add(sidik(s));
 return {n:S.size,isi:`script-src 'self' 'wasm-unsafe-eval' ${[...S].sort().join(' ')} ${LUAR.join(' ')}; worker-src 'self' blob:`}}
function pengendali(dir){const o=[];for(const f of html(dir)){const t=fs.readFileSync(f,'utf8').replace(/<script[\s\S]*?<\/script>/gi,'');const re=/<[a-z][^>]*\son[a-z]+\s*=\s*["']/gi;let m;while((m=re.exec(t)))o.push(path.relative(dir,f)+': '+m[0].slice(0,60))}return o}
const [mode,dir,fj]=process.argv.slice(2);
if(!mode||!dir){console.error('pakai: --tulis <folder> <firebase.json> | --periksa <folder> | --cetak <folder>');process.exit(2)}
if(mode==='--cetak'){console.log(aturan(dir).isi);process.exit(0)}
if(mode==='--periksa'){const p=pengendali(dir);if(p.length){console.error('Atribut pengendali sebaris (diblokir aturan skrip website):\n'+p.join('\n'));process.exit(1)}console.log('tidak ada atribut pengendali sebaris di HTML; '+aturan(dir).n+' skrip sebaris');process.exit(0)}
if(mode==='--tulis'){const p=pengendali(dir);if(p.length){console.error(p.join('\n'));process.exit(1)}
 const J=JSON.parse(fs.readFileSync(fj,'utf8')),a=aturan(dir);let ok=0;
 for(const h of J.hosting.headers||[])for(const k of h.headers||[])if(k.key==='Content-Security-Policy'){k.value=k.value.split(';').map(x=>x.trim()).filter(x=>x&&!/^(script-src|worker-src)\b/.test(x)).concat(a.isi.split('; ')).join('; ');ok++}
 if(!ok){console.error('header Content-Security-Policy tidak ditemukan di '+fj);process.exit(1)}
 fs.writeFileSync(fj,JSON.stringify(J,null,2)+'\n');console.log('script-src dipasang: '+a.n+' sidik skrip sebaris');process.exit(0)}
console.error('mode tidak dikenal: '+mode);process.exit(2)
