// Build APK lokal (tools/bangun/apk_lokal.js) harus tetap sejalan dengan .github/workflows/apk.yml dan tidak bisa menerbitkan apa pun.
// Jalankan: node tools/uji/uji_bangun_lokal.js   (tanpa browser, server, atau internet)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const AKAR=path.join(__dirname,'..','..'),baca=f=>fs.readFileSync(path.join(AKAR,f),'utf8'),L=require('../bangun/apk_lokal');
const yml=baca('.github/workflows/apk.yml'),uji=baca('.github/workflows/uji.yml'),skrip=baca('tools/bangun/apk_lokal.js'),paket=JSON.parse(baca('package.json'));
let ok=0,gagal=0;const cek=(n,b)=>{b?ok++:gagal++;console.log((b?'✓ ':'✗ ')+n)};
cek('nomor versi 1, 99, 100, 276, 354, 899',[[1,'0.1.1'],[99,'0.1.99'],[100,'0.2.0'],[276,'0.3.76'],[354,'0.4.54'],[899,'0.9.99']].every(([n,v])=>L.versi(n)===v));
cek('nomor versi 1.x: 900 = 1.0.0, 953 = 1.0.53, 999 = 1.0.99, 1000 = 1.1.0, 2150 = 1.12.50',[[900,'1.0.0'],[953,'1.0.53'],[999,'1.0.99'],[1000,'1.1.0'],[2150,'1.12.50']].every(([n,v])=>L.versi(n)===v));
// rumus di apk.yml dijalankan dengan bash untuk beberapa nomor build, hasilnya harus sama dengan skrip lokal
{const blok=/(\s+M=\$\(\( BUILD_NO \/ 100 \+ 1 \)\)\n\s+if .*fi)/.exec(yml);let sama=!!blok;
 if(blok)for(const n of [1,354,899,900,953,999,1000,1099,2150]){const v=execFileSync('bash',['-c','BUILD_NO='+n+'\n'+blok[1].replace(/^\s+/gm,'')+'\necho $VER'],{encoding:'utf8'}).trim();if(v!==L.versi(n))sama=false}
 cek('rumus nomor versi di apk.yml sama dengan skrip lokal (dijalankan dengan bash)',sama)}
{const src=baca('www/js/updater.js'),m=/const lebihBaru=(\([^;]*);/.exec(src),lb=m&&eval(m[1]);
 cek('pembaruan dari 0.10.53 ke 1.0.54 tetap terdeteksi (dibandingkan lewat nomor build)',!!lb&&lb({build:954,version:'1.0.54'},{build:953,version:'0.10.53'})&&!lb({build:953,version:'0.10.53'},{build:954,version:'1.0.54'}))}
cek('nomor build tetap = nomor run + 370 (pemeriksa pembaruan memakai build)',yml.includes('BUILD_NO=$(( GITHUB_RUN_NUMBER + 370 ))'));
cek('SheetJS sama dengan apk.yml',yml.includes(L.XLSX.url)&&/^[0-9a-f]{64}$/.test(L.XLSX.sha256));
cek('Node dan JDK sama dengan apk.yml',yml.includes('node-version: '+L.NODE)&&yml.includes('java-version: '+L.JDK));
cek('SDK sama dengan variables.gradle',baca('android/variables.gradle').includes('compileSdkVersion = '+L.SDK_API));
const urut=['npm','cap_versi.js','buat_manifest.js','sync','--periksa','assembleRelease'],ada=t=>{let i=0;return urut.every(x=>(i=t.indexOf(x,i)+1)>0)};
cek('urutan langkah build sama dengan apk.yml',ada(yml)&&ada(skrip.slice(skrip.indexOf('function salin'))));
cek('sidik jari kunci resmi sama dengan apk.yml',yml.includes(L.SHA1_KUNCI));
// Anti-mod: pemeriksaan hanya boleh mati di APK tanpa kunci, dan APK resmi berhenti dibangun bila mati.
const gradle=baca('android/app/build.gradle'),utama=baca('android/app/src/main/java/id/hidrologi/analisa/MainActivity.java'),M=require('../bangun/periksa_anti_mod');
cek('anti-mod: gradle menolak APK resmi tanpa kunci dan sidiknya dari kunci penanda tangan',/if \(apkResmi && !kunciApk\) throw/.test(gradle)&&gradle.includes('toko.getCertificate("androiddebugkey")'));
cek('anti-mod: apk.yml dan skrip lokal memeriksa APK jadi',yml.includes('periksa_anti_mod.js "$A"')&&/APK_RESMI: .*apk-android.*main.*'1' \|\| '0'/.test(yml)&&skrip.includes('!menyala(apk)')&&skrip.includes("APK_RESMI:'0'"));
cek('anti-mod: diperiksa sebelum aplikasi web dimuat',utama.indexOf('PemeriksaKunci.diubah')>0&&utama.indexOf('PemeriksaKunci.diubah')<utama.indexOf('super.load()'));
cek('anti-mod: sidik SHA-256 kunci resmi',/^[0-9a-f]{64}$/.test(M.SHA256_KUNCI));
cek('nomor build dibaca gradle dari BUILD_NO',baca('android/app/build.gradle').includes('System.getenv("BUILD_NO")')&&skrip.includes('BUILD_NO:String(n)'));
cek('kunci tanda tangan tidak ada di repositori',!/\.(keystore|jks|p12)$/im.test(execFileSync('git',['ls-files'],{cwd:AKAR,encoding:'utf8',maxBuffer:1e8})));
cek('skrip lokal tidak memuat perintah terbit atau token',!/gh release|firebase-tools|git push|RILIS_TOKEN|GH_TOKEN|SERVICE_ACCOUNT|analisa-hidrologi-rilis/i.test(skrip));
cek('versi Playwright sama dengan uji.yml',uji.includes(/playwright@[\d.]+/.exec(paket.scripts['uji:pasang'])[0]));
console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0);
