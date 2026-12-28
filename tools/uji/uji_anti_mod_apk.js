// Anti-mod di APK sungguhan (PemeriksaKunci.java, MainActivity.java) pada emulator atau HP yang tersambung lewat adb.
//   node tools/uji/uji_anti_mod_apk.js <folder>     dijalankan .github/workflows/uji-anti-mod.yml
// Isi folder: resmi.apk, percobaan.apk (tanpa kunci), kunci-lain.apk (isi sama, kunci lain), isi-diubah.apk (isi dan kunci berbeda).
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const D=process.argv[2],HASIL=path.join(process.env.UJI_TMP||'/tmp','anti-mod'),PKT='id.hidrologi.analisa',AKT=PKT+'/.MainActivity';fs.mkdirSync(HASIL,{recursive:true});
const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',maxBuffer:1e8,stdio:['ignore','pipe','pipe']}),sh=c=>adb('shell',c),tidur=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,b,k)=>{b?ok++:gagal++;console.log((b?'✓ ':'✗ ')+n+(k?' — '+k:''))};
const API=+sh('getprop ro.build.version.sdk');
const foto=n=>fs.writeFileSync(path.join(HASIL,`api${API}-${n}.png`),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1e8}));
// Susunan layar; diulang karena uiautomator menolak saat layar masih bergerak.
async function layar(cocok){let x='';for(let i=0;i<20;i++){try{sh('uiautomator dump /sdcard/l.xml');x=sh('cat /sdcard/l.xml')}catch(_){}if(cocok.test(x))return x;await tidur(1500)}return x}
const WEB=/class="android\.webkit\.WebView"/,TOLAK=/unduh_resmi/;
function pasang(n){try{adb('uninstall',PKT)}catch(_){}adb('install',path.join(D,n+'.apk'))}
const buka=()=>{sh('am force-stop '+PKT);return +(/TotalTime: (\d+)/.exec(sh('am start -W -n '+AKT))||[])[1]};
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
(async()=>{
 sh('settings put system screen_off_timeout 1800000');sh('input keyevent 82');
 // Waktu buka diukur bolak-balik (resmi, percobaan, percobaan, resmi) agar pemanasan emulator tidak memberatkan salah satunya.
 const waktu={resmi:[],percobaan:[]};
 for(const n of['resmi','percobaan','percobaan','resmi']){
  pasang(n);buka();const x=await layar(WEB);
  if(waktu[n].length<1){cek(`API ${API} ${n}: aplikasi terbuka`,WEB.test(x)&&!TOLAK.test(x));foto(n)}
  for(let i=0;i<3;i++)buka();
  for(let i=0;i<10;i++){waktu[n].push(buka());await tidur(500)}}
 console.log(`Waktu buka (median 20 kali): dengan pemeriksaan ${median(waktu.resmi)} ms, tanpa pemeriksaan ${median(waktu.percobaan)} ms`);
 cek('waktu buka terukur',Object.values(waktu).flat().every(t=>t>0),JSON.stringify(waktu));
 for(const n of['kunci-lain','isi-diubah']){
  pasang(n);buka();const x=await layar(TOLAK);
  cek(`API ${API} ${n}: ditolak, aplikasi web tidak dimuat`,TOLAK.test(x)&&!WEB.test(x));foto(n)}
 // tetap ditolak sesudah kembali dari latar belakang, dan tombolnya membuka situs resmi
 sh('input keyevent 3');await tidur(1000);sh('am start -n '+AKT);
 const x=await layar(TOLAK);cek('tetap ditolak sesudah dibuka dari latar belakang',TOLAK.test(x)&&!WEB.test(x));
 const [,a,b,c,d]=/unduh_resmi"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(x).map(Number),dp=+/(\d+)\s*$/.exec(sh('wm density'))[1]/160;
 cek('tombol unduh cukup besar (≥ 48 dp)',(d-b)/dp>=48,Math.round((d-b)/dp)+' dp');
 sh('logcat -c');sh(`input tap ${(a+c)>>1} ${(b+d)>>1}`);await tidur(2500);
 cek('tombol membuka situs resmi',/START[^\n]*android\.intent\.action\.VIEW[^\n]*aplikasi-hidrologi/.test(adb('logcat','-d','-b','all')));
 if(API>=33){ // bahasa per aplikasi dan tema gelap hanya bisa diatur lewat adb di Android baru
  for(const [l,t] of[['id','bukan versi resmi'],['en','not the official app'],['zh-CN','不是官方版本'],['ja','公式版ではありません']]){
   sh(`cmd locale set-app-locales ${PKT} --locales ${l}`);buka();cek('bahasa '+l,(await layar(new RegExp(t))).includes(t));foto('ditolak-'+l)}
  sh('cmd uimode night yes');buka();cek('tema gelap',TOLAK.test(await layar(TOLAK)));foto('ditolak-gelap')}
 console.log(`${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
