// Membangun APK release di komputer sendiri, langkahnya sama dengan .github/workflows/apk.yml, tanpa GitHub Actions.
//   npm run bangun:cek                 memeriksa kelengkapan komputer saja
//   npm run bangun:apk                 membangun APK; hasil di bangun-lokal/
//   npm run bangun:apk -- --build 354  menentukan nomor build sendiri (bila tanpa internet ke website)
// Semua dikerjakan pada salinan di bangun-lokal/kerja, jadi berkas repositori tidak berubah.
// Kunci tanda tangan resmi tidak ada di repo: tunjuk berkasnya lewat KUNCI_APK_BERKAS, atau APK memakai kunci percobaan komputer ini.
// Skrip ini sengaja TIDAK bisa menerbitkan apa pun: tidak ada rilis GitHub, website, atau token.
const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process'),{menyala}=require('./periksa_anti_mod');
const AKAR=path.join(__dirname,'..','..'),KELUAR=path.join(AKAR,'bangun-lokal'),KERJA=path.join(KELUAR,'kerja'),WIN=process.platform==='win32';
const SITUS='https://aplikasi-hidrologi.web.app/version.json';
const XLSX={versi:'0.20.3',url:'https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz',sha256:'8dc73fc3b00203e72d176e85b50938627c7b086e607c682e8d3c22c02bb99fe8'};
const SHA1_KUNCI='2458b74fd98107b7274914d220438b4d81df5afd'; // sidik jari publik kunci resmi, sama dengan di Firebase dan apk.yml
const SDK_API='36',SDK_ALAT='35.0.0',JDK=21,NODE=22; // compileSdk (variables.gradle), build-tools bawaan AGP 8.13, versi di apk.yml

// Versi sama dengan langkah "Tulis nomor versi" di apk.yml: 0.M.x sampai build 899, lalu 1.(M-10).x (build 953 = 1.0.53).
const versi=n=>{const m=Math.floor(n/100)+1;return m>=10?`1.${m-10}.${n%100}`:`0.${m}.${n%100}`};
const berhenti=p=>{console.error('\n✗ '+p);process.exit(1)};
// npm dan gradlew di Windows adalah berkas .cmd/.bat, hanya bisa dijalankan lewat shell.
function jalan(cmd,arg,opsi={}){const r=spawnSync(cmd,arg,{stdio:'inherit',...opsi});if(r.error||r.status!==0)berhenti(`Gagal: ${cmd} ${arg.join(' ')}${r.error?' ('+r.error.message+')':''}`)}
const baca=(cmd,arg,opsi={})=>{const r=spawnSync(cmd,arg,{encoding:'utf8',...opsi});return{ok:!r.error&&r.status===0,teks:(r.stdout||'')+(r.stderr||'')}};

function cariSdk(){const rumah=os.homedir();return[process.env.ANDROID_HOME,process.env.ANDROID_SDK_ROOT,process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,'Android','Sdk'),
 path.join(rumah,'Android','Sdk'),path.join(rumah,'Library','Android','sdk')].filter(Boolean).find(d=>fs.existsSync(path.join(d,'platforms'))||fs.existsSync(path.join(d,'cmdline-tools')))}
const java=()=>process.env.JAVA_HOME?path.join(process.env.JAVA_HOME,'bin',WIN?'java.exe':'java'):'java';

function periksa(){
 const sdk=cariSdk(),j=baca(java(),['-version']),vj=+((/version "(\d+)/.exec(j.teks)||[])[1]||0),vn=+process.versions.node.split('.')[0];
 const ada=(...p)=>!!sdk&&fs.existsSync(path.join(sdk,...p)),py=baca('python3',['-c','import openpyxl']).ok;let pw=false;try{require.resolve('playwright');pw=true}catch(_){}
 const wajib=[
  [vn>=NODE,`Node.js ${NODE} atau lebih baru`,`terpasang ${process.versions.node}`],
  [vj===JDK,`JDK ${JDK}`,vj?`terpasang versi ${vj}`:'java tidak ditemukan'],
  [!!sdk,'Android SDK',sdk||'tidak ditemukan; pasang Android Studio atau isi ANDROID_HOME'],
  [ada('platforms','android-'+SDK_API),`Android SDK Platform ${SDK_API}`,`platforms;android-${SDK_API}`],
  [ada('build-tools',SDK_ALAT),`Android SDK Build-Tools ${SDK_ALAT}`,`build-tools;${SDK_ALAT}`]];
 const uji=[[pw,'Playwright (untuk npm test)','npm run uji:pasang'],[py,'python3 + openpyxl (untuk npm test)','perintah python3 dengan paket openpyxl']];
 console.log('Untuk membangun APK:');wajib.forEach(([ok,n,k])=>console.log(` ${ok?'✓':'✗'} ${n} — ${k}`));
 console.log('Untuk menjalankan uji:');uji.forEach(([ok,n,k])=>console.log(` ${ok?'✓':'✗'} ${n}${ok?'':' — '+k}`));
 return{siap:wajib.every(w=>w[0]),siapUji:uji.every(u=>u[0]),sdk}}

// Nomor build = versi resmi terakhir di website, sehingga APK lokal bisa dipasang menimpa aplikasi yang ada
// dan APK resmi berikutnya (nomornya lebih besar) tetap terbaca sebagai pembaruan.
async function nomorBuild(){
 const i=process.argv.indexOf('--build');let n;
 if(i>0)n=Number(process.argv[i+1]);
 else try{n=Number((await(await fetch(SITUS,{signal:AbortSignal.timeout(20000)})).json()).build)}catch(e){berhenti('Nomor versi resmi tidak terbaca dari website. Ulangi dengan nomor build terakhir, mis. npm run bangun:apk -- --build 354')}
 if(!Number.isInteger(n)||n<1)berhenti('Nomor build harus bilangan bulat positif.');return n}

async function sheetjs(){
 const dir=path.join(KELUAR,'unduhan'),tgz=path.join(dir,`xlsx-${XLSX.versi}.tgz`),sidik=b=>crypto.createHash('sha256').update(b).digest('hex');fs.mkdirSync(dir,{recursive:true});
 if(!fs.existsSync(tgz)||sidik(fs.readFileSync(tgz))!==XLSX.sha256){
  let b;try{const r=await fetch(XLSX.url,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('HTTP '+r.status);b=Buffer.from(await r.arrayBuffer())}catch(e){berhenti('SheetJS '+XLSX.versi+' gagal diunduh dari cdn.sheetjs.com: '+(e.cause&&e.cause.message||e.message))}
  if(sidik(b)!==XLSX.sha256)berhenti('Isi SheetJS yang diunduh berbeda dari yang diharapkan (sha256 '+sidik(b)+'). Build dihentikan.');
  fs.writeFileSync(tgz,b)}
 const isi=path.join(dir,'xlsx');fs.rmSync(isi,{recursive:true,force:true});fs.mkdirSync(isi);
 jalan('tar',['xzf',`../xlsx-${XLSX.versi}.tgz`],{cwd:isi});
 fs.copyFileSync(path.join(isi,'package','dist','xlsx.full.min.js'),path.join(KERJA,'www','lib','xlsx.full.min.js'));
 fs.copyFileSync(path.join(isi,'package','LICENSE'),path.join(KERJA,'www','lib','xlsx.LICENSE.txt'))}

function salin(){
 fs.mkdirSync(KERJA,{recursive:true});
 for(const d of['www','android',path.join('tools','bangun')]){const ke=path.join(KERJA,d);fs.rmSync(ke,{recursive:true,force:true});
  fs.cpSync(path.join(AKAR,d),ke,{recursive:true,filter:s=>!['build','.gradle','local.properties'].includes(path.basename(s))})}
 for(const f of['package.json','package-lock.json','capacitor.config.json'])fs.copyFileSync(path.join(AKAR,f),path.join(KERJA,f));
 // npm ci hanya diulang bila package-lock.json berubah
 const kunci=crypto.createHash('sha256').update(fs.readFileSync(path.join(KERJA,'package-lock.json'))).digest('hex'),tanda=path.join(KERJA,'node_modules','.kunci-lokal');
 if(!fs.existsSync(tanda)||fs.readFileSync(tanda,'utf8')!==kunci){jalan('npm',['ci','--no-audit','--no-fund'],{cwd:KERJA,shell:WIN});fs.writeFileSync(tanda,kunci)}}

function cekApk(apk,sdk,env){
 const bt=fs.readdirSync(path.join(sdk,'build-tools')).filter(d=>/^\d+(\.\d+)*$/.test(d)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).pop(),alat=path.join(sdk,'build-tools',bt);
 const info=baca(path.join(alat,WIN?'aapt.exe':'aapt'),['dump','badging',apk]);
 if(!info.ok)berhenti('APK tidak terbaca: '+info.teks);
 if(/application-debuggable/.test(info.teks))berhenti('APK masih debuggable.');
 if(!info.teks.includes(`versionCode='${env.BUILD_NO}'`)||!info.teks.includes(`versionName='${env.VER}'`))berhenti('Nomor versi di APK tidak sesuai.');
 const ttd=baca(java(),['-jar',path.join(alat,'lib','apksigner.jar'),'verify','--print-certs',apk]);
 if(!ttd.ok)berhenti('Tanda tangan APK tidak sah: '+ttd.teks);
 const resmi=ttd.teks.includes(SHA1_KUNCI);
 if(env.KUNCI_APK_BERKAS&&!resmi)berhenti('Kunci tanda tangan APK berbeda dari APK sebelumnya, tidak akan bisa menimpa aplikasi yang ada.');
 if(resmi&&!menyala(apk))berhenti('Anti-mod mati: sidik kunci resmi tidak ada di APK.');
 return resmi}

async function bangun(){
 const p=periksa();if(!p.siap)berhenti('Lengkapi yang bertanda ✗ dulu. Panduan: docs/BUILD-LOKAL.md');
 const n=await nomorBuild(),VER=versi(n)+'-lokal',git=baca('git',['rev-parse','--short=7','HEAD'],{cwd:AKAR}),sha=git.ok?git.teks.trim():'lokal';
 console.log(`\nMembangun versi ${VER} (build ${n}, commit ${sha})`);
 salin();await sheetjs();
 fs.writeFileSync(path.join(KERJA,'www','version.json'),JSON.stringify({build:n,version:VER,sha})+'\n');
 const node=(...a)=>jalan(process.execPath,a,{cwd:KERJA});
 node('tools/bangun/cap_versi.js');node('tools/bangun/buat_manifest.js');
 node('node_modules/@capacitor/cli/bin/capacitor','sync','android');
 node('tools/bangun/cap_versi.js','--periksa','android/app/src/main/assets/public');
 const A=path.join(KERJA,'android'),env={...process.env,ANDROID_HOME:p.sdk,BUILD_NO:String(n),VER,APK_RESMI:'0'};
 if(WIN)jalan('.\\gradlew.bat',['assembleRelease','--no-daemon'],{cwd:A,env,shell:true});else jalan('sh',['./gradlew','assembleRelease','--no-daemon'],{cwd:A,env});
 const asal=path.join(A,'app','build','outputs','apk','release','app-release.apk'),resmi=cekApk(asal,p.sdk,env);
 const hasil=path.join(KELUAR,`hidrologi-nusantara-ver${VER}.apk`);fs.copyFileSync(asal,hasil);
 console.log(`\n✓ APK jadi: ${hasil}\n  ${(fs.statSync(hasil).size/1e6).toFixed(1)} MB, release, ${resmi?'tanda tangan sama dengan APK sebelumnya':'tanda tangan percobaan: tidak bisa menimpa aplikasi resmi (isi KUNCI_APK_BERKAS untuk kunci resmi)'}. Tidak diterbitkan ke mana pun.`)}

module.exports={versi,XLSX,SHA1_KUNCI,SDK_API,JDK,NODE};
if(require.main===module){if(process.argv.includes('--cek')){const p=periksa();process.exit(p.siap&&p.siapUji?0:1)}else bangun()}
