// Pemeriksaan tanpa peramban: sintaks, berkas yang dirujuk index.html, rahasia, kata terlarang, sisa console.log/TODO,
// dan kamus terjemahan (dibangun ulang di folder sementara lalu dibandingkan dengan www/data/i18n-analisa.js).
const fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm'),{execFileSync,spawnSync}=require('child_process');
const {pencatat}=require('./pencatat'),{cek,info,selesai}=pencatat(),AKAR=path.join(__dirname,'..','..');
const baca=f=>fs.readFileSync(path.join(AKAR,f),'utf8'),berkas=execFileSync('git',['ls-files'],{cwd:AKAR,encoding:'utf8',maxBuffer:1e8}).split('\n').filter(Boolean);
const js=berkas.filter(f=>/^www\/js\/.*\.js$/.test(f));
// 1. sintaks
const rusak=[];const coba=(nama,s)=>{try{new vm.Script(s,{filename:nama})}catch(e){rusak.push(nama+': '+e.message)}};
const modul=js.filter(f=>/^\s*(import|export)\s/m.test(baca(f)));js.filter(f=>!modul.includes(f)).forEach(f=>coba(f,baca(f)));
modul.forEach(f=>{const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:baca(f),encoding:'utf8'});if(r.status)rusak.push(f+': '+(r.stderr.match(/\w*Error: .*/)||[''])[0])});
const html=baca('www/index.html');
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m,i)=>coba('index.html skrip '+(i+1),m[1].replace(/<\\\/script>/g,'')));
berkas.filter(f=>/^(tools|server)\/.*\.m?js$/.test(f)).forEach(f=>{const r=spawnSync(process.execPath,['--check',path.join(AKAR,f)],{encoding:'utf8'});if(r.status)rusak.push(f+': '+(r.stderr.match(/\w*Error: .*/)||[''])[0])});
cek(`sintaks ${js.length} berkas www/js, skrip index.html, tools, dan server`,!rusak.length,rusak,'Kritis');
const dirujuk=[...html.matchAll(/(?:src|href)="((?:js|css|data|lib|img)\/[^"?]+)"/g)].map(m=>m[1]),hilang=dirujuk.filter(f=>!fs.existsSync(path.join(AKAR,'www',f)));
cek(`${dirujuk.length} berkas yang dirujuk index.html ada`,!hilang.length,hilang,'Kritis');
// 2. rahasia. Kunci web Firebase di firebase-config.js bersifat publik (AGENTS.md §5), jadi hanya itu yang dikecualikan.
const RAHASIA=[/AIza[0-9A-Za-z_-]{35}/g,/\bgh[pousr]_[A-Za-z0-9]{30,}/g,/\bgithub_pat_\w{30,}/g,/-----BEGIN [A-Z ]*PRIVATE KEY-----/g,/\bsk-[A-Za-z0-9_-]{20,}/g,/\bAKIA[0-9A-Z]{16}\b/g,/\beyJ[\w-]{20,}\.[\w-]{20,}\.[\w-]{10,}/g];
const teks=berkas.filter(f=>/\.(js|mjs|json|html|css|yml|yaml|md|toml|properties|gradle|xml|rules|py|sh|txt|tsv|java|kt|env|plist)$|(^|\/)\.[a-z]+rc$|(^|\/)\.env/.test(f)&&fs.existsSync(path.join(AKAR,f))),bocor=[];
teks.forEach(f=>{const s=baca(f);RAHASIA.forEach((r,i)=>(s.match(r)||[]).forEach(x=>{if(i===0&&f==='www/js/firebase-config.js')return;bocor.push(`${f}: ${x.slice(0,8)}… (${x.length} karakter)`)}))});
cek(`tidak ada rahasia di ${teks.length} berkas teks`,!bocor.length,bocor,'Kritis');
// 3. nama software pembanding pihak lain (aturan C5); AGENTS.md mengutip aturannya, uji_skenario.js memeriksa kata itu tidak tampil
const LARANG=new RegExp('so'+'baie','i'),kena=teks.filter(f=>!['AGENTS.md','tools/uji/uji_skenario.js'].includes(f)&&LARANG.test(baca(f)));
cek('tidak ada nama software pembanding di tampilan atau kode',!kena.length,kena,'Sedang');
// 4. sisa pengembangan (aturan D2)
const sisa=[];js.forEach(f=>baca(f).split('\n').forEach((l,i)=>{const m=l.match(/console\.log\(|\bTODO\b|\bFIXME\b/);if(m)sisa.push(`${f}:${i+1} ${m[0]}`)}));
const resmi=(baca('www/index.html').match(/<link rel="canonical" href="([^"]+)\/">/)||[])[1],tombol=(baca('www/js/firebase-config.js').match(/HIDRO_WEB_URL = "([^"]+)"/)||[])[1];
cek('alamat resmi untuk mesin pencari (canonical) sama dengan HIDRO_WEB_URL',!!resmi&&resmi===tombol,`canonical ${resmi}, HIDRO_WEB_URL ${tombol}`,'Sedang');
const desk=(html.match(/<meta name="description" content="([^"]*)">/)||[])[1]||'';
cek('deskripsi untuk hasil pencarian ada, 70–160 karakter',desk.length>=70&&desk.length<=160,`${desk.length} karakter`,'Sedang');
// robots.txt juga melayani alamat web.app: jangan diblokir, karena Google harus bisa membaca canonical di sana agar yang tampil alamat resmi
const robot=baca('www/robots.txt'),peta=[...baca('www/sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(m=>m[1]);
cek('robots.txt tidak memblokir halaman dan menunjuk sitemap di alamat resmi',!/^[ \t]*Disallow:[ \t]*\S/mi.test(robot)&&robot.includes(`Sitemap: ${resmi}/sitemap.xml`),robot,'Sedang');
const asing=peta.filter(u=>{if(!u.startsWith(resmi+'/'))return true;const p=u.slice(resmi.length+1);return !fs.existsSync(path.join(AKAR,'www',p,p===''||p.endsWith('/')?'index.html':''))});
cek('sitemap.xml memuat halaman utama, hanya alamat resmi, dan semua halamannya ada',peta.includes(resmi+'/')&&!asing.length,asing,'Sedang');
// ikon untuk hasil pencarian Google: persegi, > 48 px, disebut di tiap halaman publik (developers.google.com/search/docs/appearance/favicon-in-search)
const png=f=>{const p=path.join(AKAR,'www',f);if(!fs.existsSync(p))return[0,0];const b=fs.readFileSync(p);return b.toString('latin1',1,4)==='PNG'?[b.readUInt32BE(16),b.readUInt32BE(20)]:[0,0]},[lebarIkon,tinggiIkon]=png('ikon-192.png');
const ico=path.join(AKAR,'www/favicon.ico'),tanpaIkon=peta.map(u=>u.slice(resmi.length+1)).map(p=>'www/'+p+(p===''||p.endsWith('/')?'index.html':'')).filter(f=>!/<link rel="icon"[^>]*href="(\.\.)?\/favicon\.ico"/.test(baca(f))||!/<link rel="icon"[^>]*href="(\.\.)?\/ikon-192\.png"/.test(baca(f)));
cek('ikon website persegi, lebih dari 48 px, dan disebut di semua halaman publik',lebarIkon===192&&tinggiIkon===192&&fs.existsSync(ico)&&fs.readFileSync(ico).readUInt32LE(0)===0x10000&&!tanpaIkon.length,[`ikon-192.png ${lebarIkon}x${tinggiIkon}`,...tanpaIkon],'Sedang');
cek('tidak ada sisa console.log, TODO, atau FIXME di www/js',!sisa.length,sisa,'Rendah');
// 4b. jendela bawaan peramban ("… says"): tidak mengikuti tema, bahasa, dan bentuk aplikasi; pakai HidroDialog (js/dialog-aplikasi.js)
const bawaan=[];js.forEach(f=>baca(f).split('\n').forEach((l,i)=>{const m=l.match(/(?<![\w.$])(?:window\.)?(alert|confirm|prompt)\s*\(/);if(m)bawaan.push(`${f}:${i+1} ${m[1]}`)}));
cek('tidak ada alert, confirm, atau prompt bawaan peramban di www/js',!bawaan.length,bawaan,'Sedang');
// 5. kamus terjemahan
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kamus-'));fs.cpSync(path.join(AKAR,'tools/i18n'),path.join(dir,'tools/i18n'),{recursive:true});fs.mkdirSync(path.join(dir,'www/data'),{recursive:true});
const r=spawnSync(process.execPath,[path.join(dir,'tools/i18n/bangun_kamus.js')],{encoding:'utf8'}),baru=fs.existsSync(path.join(dir,'www/data/i18n-analisa.js'))?fs.readFileSync(path.join(dir,'www/data/i18n-analisa.js'),'utf8'):'';
cek('berkas TSV terjemahan sah (4 kolom, jumlah angka sama)',r.status===0&&!r.stderr.trim(),r.stderr.trim().split('\n'),'Sedang');
cek('kamus i18n-analisa.js sama dengan hasil bangun dari TSV',baru===baca('www/data/i18n-analisa.js'),'jalankan: node tools/i18n/bangun_kamus.js','Sedang');
const K={window:{}};vm.runInNewContext(baru,K);const kosong=Object.entries(K.window.HIDRO_I18N_ANALISA||{}).filter(([,v])=>v.length!==3||v.some(x=>!x)).map(([k])=>k);
cek('setiap kunci kamus analisa punya English, Mandarin, Jepang',!kosong.length,kosong,'Sedang');info(r.stdout.trim());fs.rmSync(dir,{recursive:true,force:true});
// 6. penerbitan (apk.yml): build bergiliran, build lama tidak menimpa versi baru, alat terbit Firebase terkunci versinya
{const y=baca('.github/workflows/apk.yml'),jalur=y.match(/^\s+- name: .*$/gm)||[],ke=n=>jalur.findIndex(l=>l.includes(n));
 const lepas=[...y.matchAll(/firebase-tools@([^\s]+)/g)].map(m=>m[1]).filter(v=>!/^\d+\.\d+\.\d+$/.test(v));
 cek('apk.yml: build satu cabang bergiliran tanpa dibatalkan (concurrency)',/^concurrency:\n\s+group: apk-\$\{\{ github\.ref \}\}\n\s+cancel-in-progress: false/m.test(y),'tambahkan concurrency di tingkat atas','Tinggi');
 const p=ke('Periksa commit ini masih yang terbaru'),r=ke('Terbitkan APK ke repo publik'),w=ke('Terbitkan website');
 cek('apk.yml: commit diperiksa masih terbaru sebelum rilis APK dan website',p>=0&&p<r&&p<w&&(y.match(/if: env\.TERBIT == '1'/g)||[]).length===2,{p,r,w},'Tinggi');
 cek('apk.yml: versi firebase-tools dikunci',!lepas.length,lepas,'Sedang');
 const cs=y.indexOf('csp_skrip.js --tulis hosting firebase.json'),dp=y.indexOf('firebase-tools@16.0.1 deploy --only hosting');
 cek('apk.yml: aturan sumber skrip website dipasang sebelum terbit',cs>=0&&dp>cs,{cs,dp},'Sedang')}
// 7. aturan sumber skrip website: tidak ada atribut onclick/onchange/... (diblokir CSP) di HTML maupun di HTML yang dibuat www/js
{const r=require('child_process').spawnSync('node',['tools/bangun/csp_skrip.js','--periksa','www'],{encoding:'utf8'});
 cek('HTML www tanpa atribut pengendali sebaris (onclick dsb.)',r.status===0,r.stderr.trim().split('\n').slice(0,5),'Sedang');
 const js=[];for(const f of fs.readdirSync('www/js').filter(f=>f.endsWith('.js'))){const t=fs.readFileSync('www/js/'+f,'utf8'),re=/<[a-z][^<>]*\son(click|change|input|load|error|submit|keyup|keydown|focus|blur|mouse[a-z]+)\s*=\s*\\?["']/gi;let m;while((m=re.exec(t)))js.push(f+': '+m[0].slice(0,50))}
 cek('HTML buatan www/js tanpa atribut pengendali sebaris',!js.length,js.slice(0,5),'Sedang');
 const ev=[];for(const f of fs.readdirSync('www/js').filter(f=>f.endsWith('.js'))){const t=fs.readFileSync('www/js/'+f,'utf8');if(/(^|[^.\w])eval\(|new Function\(/.test(t))ev.push(f)}
 cek('www/js tanpa eval atau new Function (diblokir CSP)',!ev.length,ev,'Sedang')}
// 8. peta kode untuk agen: AGENTS.md ringkas (dibaca penuh di tiap tugas), semua berkas www/js dan kartu tercatat, catatan topik dan berkas yang dirujuk ada
{const P=baca('AGENTS.md'),topik=berkas.filter(f=>/^docs\/agen\/.*\.md$/.test(f)),semua=P+topik.map(baca).join('\n'),ada=(s,n)=>new RegExp('(?<![\\w-])'+n.replace(/\./g,'\\.')).test(s);
 const lupa=js.map(f=>path.basename(f)).filter(n=>!ada(semua,n));
 cek(`peta kode: ${js.length} berkas www/js tercatat di AGENTS.md atau docs/agen`,!lupa.length,lupa,'Rendah');
 const bag=P.slice(P.indexOf('### Kartu dan berkasnya'),P.indexOf('### Build, rilis')),salah=[...new Set([...bag.matchAll(/`([\w-]+\.js)`/g)].map(m=>m[1]))].filter(n=>!js.includes('www/js/'+n));
 cek('peta kode: berkas di tabel kartu AGENTS.md ada',bag.length>1000&&!salah.length,salah,'Rendah');
 const FORD=vm.runInNewContext('('+baca('www/js/kartu-ringkas.js').match(/const FORD=(\{[\s\S]*?\});/)[1]+')'),K=Object.values(FORD).flat().filter(t=>!bag.includes(t));
 cek('peta kode: kartu di FORD tercatat di tabel kartu AGENTS.md',!K.length,K,'Rendah');
 const tuju=[...P.matchAll(/\]\((docs\/agen\/[\w.-]+)\)/g)].map(m=>m[1]),putus=[...tuju.filter(f=>!topik.includes(f)),...topik.filter(f=>!tuju.includes(f))];
 cek('peta kode: semua catatan docs/agen ada dan dirujuk AGENTS.md',topik.length>0&&!putus.length,putus,'Rendah');
 const kb=Buffer.byteLength(P)/1024;cek('peta kode: AGENTS.md paling besar 40 KB (catatan per topik ditulis di docs/agen)',kb<=40,kb.toFixed(1)+' KB','Rendah')}
process.exit(selesai());
