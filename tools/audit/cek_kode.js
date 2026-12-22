// Audit kode dan keamanan statis (tingkat 4): nama fungsi global ganda, kemungkinan kode mati, ukuran berkas, aturan Firestore, App Check,
// tajuk keamanan Hosting, dan kerentanan paket. Ukuran dan jumlah fungsi global hanya informasi, tidak menggagalkan audit.
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const {pencatat}=require('./pencatat'),{cek,info,selesai}=pencatat(),AKAR=path.join(__dirname,'..','..'),baca=f=>fs.readFileSync(path.join(AKAR,f),'utf8');
const js=fs.readdirSync(path.join(AKAR,'www/js')).filter(f=>f.endsWith('.js')),isi=Object.fromEntries(js.map(f=>[f,baca('www/js/'+f)]));
if(process.argv.includes('--keamanan')){
 const R=baca('firestore.rules').replace(/\/\/.*$/gm,'');
 cek('aturan Firestore tidak membuka akses tanpa syarat',!/allow[^;]*:\s*if\s+true\s*;|allow\s+[\w\s,]+;/.test(R));
 cek('konfigurasi App Check ada di firebase-config.js',/HIDRO_APPCHECK/.test(isi['firebase-config.js']));
 const H=JSON.stringify(JSON.parse(baca('firebase.json')).hosting||{});cek('tajuk nosniff dan Referrer-Policy terpasang di Hosting',/nosniff/.test(H)&&/Referrer-Policy/.test(H));
 const m=baca('android/app/src/main/AndroidManifest.xml');cek('APK: cadangan data mati dan tidak debuggable',/allowBackup="false"/.test(m)&&!/debuggable="true"/.test(m));
 const a=spawnSync('npm',['audit','--omit=dev','--json'],{cwd:AKAR,encoding:'utf8',maxBuffer:1e8});let v,paket=[];try{const j=JSON.parse(a.stdout);v=j.metadata.vulnerabilities;paket=Object.values(j.vulnerabilities).map(p=>`${p.name} (${p.severity}): ${p.via.map(x=>x.title||x).join('; ')}`)}catch(_){}
 cek('npm audit: paket APK tanpa kerentanan tinggi atau kritis',!!v&&!v.high&&!v.critical,v?paket:'npm audit tidak bisa dijalankan','Tinggi');
}else{
 // fungsi tingkat atas pada skrip biasa (bukan modul dan bukan di dalam IIFE) menjadi global
 const F={};for(const f of js){if(/^\s*import\s/m.test(isi[f]))continue;for(const m of isi[f].matchAll(/^(?:async )?function\*? ([\w$]+)/gm))(F[m[1]]=F[m[1]]||[]).push(f)}
 const iife=f=>/^(?:\s*\/\/.*\n|\s*\/\*[\s\S]*?\*\/|\s*\n)*\s*[;!]?\(?\s*(?:function|\(\s*\)\s*=>|\(\s*function|async)/.test(isi[f])&&/^\s*;?\(/m.test(isi[f].replace(/^\s*(\/\/.*)?\n/gm,'').slice(0,40));
 const G=Object.fromEntries(Object.entries(F).map(([n,a])=>[n,a.filter(f=>!iife(f))]).filter(([,a])=>a.length));
 const ganda=Object.entries(G).filter(([,a])=>a.length>1).map(([n,a])=>n+': '+a.join(', '));cek(`${Object.keys(G).length} fungsi global, tidak ada nama ganda`,!ganda.length,ganda,'Tinggi');
 const semua=js.map(f=>isi[f]).join('\n')+baca('www/index.html'),hitung=new Map();for(const m of semua.matchAll(/[\w$]+/g))hitung.set(m[0],(hitung.get(m[0])||0)+1);
 const mati=Object.keys(F).filter(n=>hitung.get(n)===1).map(n=>`${n} (${F[n].join(', ')})`);cek('tidak ada fungsi yang tidak pernah dipanggil',!mati.length,mati,'Rendah');
 info('berkas terbesar: '+js.map(f=>[f,Buffer.byteLength(isi[f])]).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([f,n])=>`${f} ${Math.round(n/1024)} KB`).join(', '));
 info('total www/js '+Math.round(js.reduce((a,f)=>a+Buffer.byteLength(isi[f]),0)/1024)+' KB, '+js.length+' berkas')}
process.exit(selesai());
