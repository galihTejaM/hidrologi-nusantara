// Audit satu pintu 4 tingkat (isi tiap tingkat: daftar.js, kapan dijalankan: AGENTS.md §3).
//   npm run audit:1 … audit:4                 tingkat 1 Cepat, 2 Standar, 3 Mendalam, 4 Penuh (tiap tingkat memuat yang di bawahnya)
//   npm run audit:3 -- cek_excel uji_p1       hanya pemeriksaan yang disebut (untuk mengulang yang gagal)
//   npm run audit:pasang                      pasang alat tambahan (axe-core, emulator Firebase) di luar repositori
// Laporan: UJI_TMP/audit/laporan-audit-<tingkat>.md dan .json (bawaan /tmp/audit). UJI_PARALEL = jumlah uji serentak.
// Uji yang gagal diulang sekali sendirian: bila lulus, dicatat "tidak stabil", bukan disembunyikan.
// Kode keluar: 0 bersih, 1 ada temuan, 2 tidak ada temuan tetapi sebagian tidak bisa dijalankan.
const fs=require('fs'),os=require('os'),path=require('path'),net=require('net'),{spawn,spawnSync}=require('child_process');
const AKAR=path.join(__dirname,'..','..'),{TMP}=require('../uji/folder'),{server}=require('../uji/jalankan_uji'),{TINGKAT,MANUAL}=require('./daftar');
const ALAT=process.env.AUDIT_ALAT||path.join(os.tmpdir(),'audit-alat'),KELUAR=path.join(TMP,'audit'),URUT=['Kritis','Tinggi','Sedang','Rendah'];
const PAKET=['axe-core@4.14.1','firebase@12.19.0','@firebase/rules-unit-testing@5.0.2','firebase-tools@14.27.0'];
const NODE_PATH=[path.join(ALAT,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(path.delimiter),ENV={...process.env,NODE_PATH};
const ada=n=>NODE_PATH.split(path.delimiter).some(d=>fs.existsSync(path.join(d,n,'package.json')));

function pasang(){fs.mkdirSync(ALAT,{recursive:true});if(!fs.existsSync(ALAT+'/package.json'))fs.writeFileSync(ALAT+'/package.json','{"private":true}');
 const r=spawnSync('npm',['install','--prefix',ALAT,'--no-audit','--no-fund',...PAKET],{stdio:'inherit'});process.exit(r.status||0)}

// Emulator Firebase (auth 9099, firestore 8080). Bila sudah menyala, dipakai apa adanya.
const terbuka=port=>new Promise(ok=>{const s=net.connect(port,'127.0.0.1');s.once('connect',()=>{s.destroy();ok(true)});s.once('error',()=>ok(false))});
async function emulator(){if(await terbuka(9099)&&await terbuka(8080))return{tutup(){}};
 if(!ada('firebase')||!ada('@firebase/rules-unit-testing')||!ada('firebase-tools'))return{alasan:'paket emulator Firebase belum dipasang (npm run audit:pasang)'};
 if(spawnSync('java',['-version']).status!==0)return{alasan:'Java tidak terpasang, dibutuhkan emulator Firebase'};
 const firebaseBin=NODE_PATH.split(path.delimiter).map(d=>path.join(d,'.bin/firebase')).find(f=>fs.existsSync(f));if(!firebaseBin)return{alasan:'perintah firebase tidak ditemukan (npm run audit:pasang)'};
 const log=fs.openSync(path.join(KELUAR,'emulator.log'),'w');
 const p=spawn(firebaseBin,['emulators:start','--only','firestore,auth','--project','demo-hidro'],{cwd:AKAR,env:ENV,stdio:['ignore',log,log],detached:true});let mati=false;p.on('error',()=>mati=true);p.on('close',()=>mati=true);
 const tutup=()=>{try{process.kill(-p.pid,'SIGINT')}catch(_){}};
 for(let i=0;i<90&&!mati;i++){if(await terbuka(9099)&&await terbuka(8080)){await new Promise(r=>setTimeout(r,2000));return{tutup}}await new Promise(r=>setTimeout(r,1000))}
 tutup();return{alasan:'emulator Firebase gagal menyala, lihat '+path.join(KELUAR,'emulator.log')}}

function jalankan(u){return new Promise(ok=>{const t0=Date.now(),dir=path.join(KELUAR,'kerja',u.n.replace(/[^\w]+/g,'_'));fs.mkdirSync(dir+'/pt',{recursive:true});
 const p=spawn(process.execPath,[path.join(AKAR,'tools',u.p),...(u.a||[])],{cwd:AKAR,env:{...ENV,UJI_TMP:dir},stdio:['ignore','pipe','pipe']});let out='',habis=false;
 const batas=setTimeout(()=>{habis=true;p.kill('SIGKILL')},15*60000);p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
 p.on('close',kode=>{clearTimeout(batas);fs.writeFileSync(path.join(dir,'keluaran.log'),out);const baris=out.split('\n').map(x=>x.trim()).filter(x=>x&&!/^\[agent-proxy\]/.test(x)),temuan=[];
  baris.forEach((b,i)=>{if(!b.startsWith('✗'))return;const m=b.match(/^✗\s*(?:\[(Kritis|Tinggi|Sedang|Rendah)\]\s*)?(.*)/);const bukti=[];for(let j=i+1;j<baris.length&&bukti.length<12&&!/^[✓✗·]|^\d+ lulus|^\d+\. /.test(baris[j]);j++)bukti.push(baris[j].slice(0,300));temuan.push({parah:m[1]||u.parah,teks:m[2].slice(0,400),bukti})});
  const jelek=u.buruk&&u.buruk.test(out),lulus=kode===0&&!temuan.length&&!jelek;
  if(!lulus&&!temuan.length)temuan.push({parah:u.parah,teks:habis?'melewati batas 15 menit':jelek?'keluaran memuat hasil yang tidak boleh ada':`berhenti dengan kode ${kode}`,bukti:jelek?baris.filter(b=>u.buruk.test(b)).slice(0,12):baris.slice(-6).map(x=>x.slice(0,300))});
  const angka=[...out.matchAll(/(\d+) lulus/g)].pop(),butir=angka?+angka[1]:(out.match(/✓/g)||[]).length;
  ok({...u,status:lulus?'LULUS':'GAGAL',detik:Math.round((Date.now()-t0)/1000),butir,temuan,ukuran:u.ukur?u.ukur(out):''})})})}

const lapor=h=>console.log(`${h.status.padEnd(16)} ${h.n}${h.detik?` (${h.detik} dtk)`:''}${h.butir?`, ${h.butir} butir lulus`:''}${h.ukuran?', '+h.ukuran:''}${h.alasan?': '+h.alasan:''}`+(h.temuan||[]).map(t=>`\n    [${t.parah}] ${t.teks.slice(0,200)}`).join(''));
function tulis(T,hasil,menit,sebagian){const kini=new Date(),git=a=>spawnSync('git',a,{cwd:AKAR,encoding:'utf8'}).stdout.trim();
 const L=hasil.filter(h=>h.status==='LULUS'),G=hasil.filter(h=>h.status==='GAGAL'),X=hasil.filter(h=>h.status==='TIDAK DIJALANKAN'),S=hasil.filter(h=>h.status==='TIDAK STABIL');
 const temuan=[...G.flatMap(h=>h.temuan.map(t=>({...t,n:h.n}))),...S.map(h=>({parah:'Rendah',n:h.n,teks:'tidak stabil: gagal saat dijalankan bersama uji lain, lulus saat diulang sendirian',bukti:h.temuan.map(t=>t.teks)}))].sort((a,b)=>URUT.indexOf(a.parah)-URUT.indexOf(b.parah));
 const jml=URUT.map(p=>[p,temuan.filter(t=>t.parah===p).length]),sel=s=>String(s).replace(/\|/g,'\\|');
 const putusan=jml[0][1]||jml[1][1]?'BELUM LAYAK: selesaikan temuan Kritis dan Tinggi dulu.':X.length?'BELUM LENGKAP: tidak ada temuan Kritis atau Tinggi, tetapi sebagian pemeriksaan tidak dijalankan.':temuan.length?'LAYAK DENGAN CATATAN: tidak ada temuan Kritis atau Tinggi.':'LAYAK: tidak ada temuan.';
 const md=[`# Laporan audit tingkat ${T} (${TINGKAT[T].nama})`,'',`Tanggal ${kini.toISOString().slice(0,16).replace('T',' ')} UTC, commit ${git(['log','-1','--format=%h'])}${git(['status','--porcelain'])?' dengan perubahan belum disimpan':''}, ${menit} menit.${sebagian?' Hanya sebagian pemeriksaan yang diminta.':''}`,'',
  `**${putusan}**`,'',`${hasil.length} pemeriksaan: ${L.length} lulus, ${G.length} gagal, ${S.length} tidak stabil, ${X.length} tidak dijalankan. Butir lulus: ${hasil.reduce((a,h)=>a+(h.butir||0),0)}.`,`Temuan: ${jml.map(([p,n])=>`${p} ${n}`).join(', ')}.`,'','## Temuan',''];
 if(!temuan.length)md.push('Tidak ada.');temuan.forEach((t,i)=>{md.push(`${i+1}. **${t.parah}**, ${t.n}: ${t.teks}`);(t.bukti||[]).forEach(b=>md.push('   - `'+b.replace(/`/g,"'")+'`'))});
 if(X.length)md.push('','## Tidak dijalankan','',...X.map(h=>`- ${h.n}: ${h.alasan}`));
 const U=hasil.filter(h=>h.ukuran);if(U.length)md.push('','## Hasil ukur','',...U.map(h=>`- ${h.n}: ${h.ukuran}`));
 if(T===4&&!sebagian)md.push('','## Diperiksa manual oleh pemilik','',...MANUAL.map(m=>'- [ ] '+m));
 md.push('','## Semua pemeriksaan','','| Tingkat | Kelompok | Pemeriksaan | Hasil | Butir lulus | Detik |','|---|---|---|---|---|---|',...hasil.map(h=>`| ${h.t} | ${h.k} | ${sel(h.n)} | ${h.status} | ${h.butir||'-'} | ${h.detik||'-'} |`),'');
 const f=path.join(KELUAR,`laporan-audit-${T}`);fs.writeFileSync(f+'.md',md.join('\n'));fs.writeFileSync(f+'.json',JSON.stringify({tingkat:T,putusan,temuan,hasil:hasil.map(({buruk,ukur,...h})=>h)},null,1));
 console.log(`\nAudit tingkat ${T} (${TINGKAT[T].nama}): ${L.length} dari ${hasil.length} lulus, ${G.length} gagal, ${S.length} tidak stabil, ${X.length} tidak dijalankan, ${menit} menit`);
 console.log('Temuan: '+jml.map(([p,n])=>`${p} ${n}`).join(', '));console.log(putusan);console.log('Laporan: '+f+'.md');return G.length?1:X.length?2:0}

(async()=>{const [t,...pilih]=process.argv.slice(2);if(t==='pasang')return pasang();const T=+t;if(!TINGKAT[T]){console.log('Pakai: npm run audit:1 (sampai audit:4), atau npm run audit:pasang');process.exit(1)}
 fs.rmSync(path.join(KELUAR,'kerja'),{recursive:true,force:true});fs.mkdirSync(KELUAR,{recursive:true});const t0=Date.now();
 let daftar=[];for(let i=1;i<=T;i++)for(const u of TINGKAT[i].isi){if(u.ganti)daftar=daftar.filter(x=>x.n!==u.ganti);daftar.push({...u,t:i})}
 if(pilih.length){const semua=daftar.map(u=>u.n);daftar=daftar.filter(u=>pilih.includes(u.n));if(!daftar.length){console.log('Tidak ada pemeriksaan itu di tingkat '+T+'. Pilihan: '+semua.join(', '));process.exit(1)}}
 const s=await server();if(!s){console.log('Port 8790 sedang dipakai program lain. Tutup dulu, supaya yang diaudit pasti kode di folder ini.');process.exit(1)}
 const emu=daftar.some(u=>u.perlu==='emulator')?await emulator():{};
 const HMS=process.env.HMS||path.join(TMP,'hms/HEC-HMS-4.14'),kurang={emulator:emu.alasan,axe:!ada('axe-core')&&'paket axe-core belum dipasang (npm run audit:pasang)',soffice:spawnSync('soffice',['--version']).status!==0&&'LibreOffice tidak terpasang',worker:!fs.existsSync(path.join(AKAR,'server/asisten-worker/node_modules'))&&'paket server Asisten AI belum dipasang (npm ci di server/asisten-worker)',hms:!fs.existsSync(HMS)&&'HEC-HMS 4.14 tidak terpasang (lihat tools/hec-hms/README.md)'};
 const tunda=(u,h)=>{ulang.push([u,h]);console.log(`GAGAL, diulang nanti ${u.n} (${h.detik} dtk)`)},hasil=new Map(),simpan=(u,h)=>{hasil.set(u.n,h);lapor(h)},jalan=[];
 for(const u of daftar)u.perlu&&kurang[u.perlu]?simpan(u,{...u,status:'TIDAK DIJALANKAN',alasan:kurang[u.perlu],temuan:[]}):jalan.push(u);
 const bersama=jalan.filter(u=>!u.sendiri&&u.perlu!=='emulator'),urut=jalan.filter(u=>u.sendiri||u.perlu==='emulator'),n=+process.env.UJI_PARALEL||Math.max(1,Math.min(3,Math.floor(os.cpus().length*0.75))),ulang=[];
 // uji mandiri berjalan serentak; uji emulator (berbagi satu basis data) dan pengukuran waktu berjalan bergiliran
 await Promise.all([...Array(n)].map(async()=>{for(let u;u=bersama.shift();){const h=await jalankan(u);h.status==='GAGAL'?tunda(u,h):simpan(u,h)}}));
 for(const u of urut){const h=await jalankan(u);h.status==='GAGAL'?tunda(u,h):simpan(u,h)}
 for(const[u,h1]of ulang){const h=await jalankan(u);simpan(u,h.status==='LULUS'?{...h,status:'TIDAK STABIL',temuan:h1.temuan}:h)}
 if(emu.tutup)emu.tutup();if(s)s.close();
 process.exit(tulis(T,daftar.map(u=>hasil.get(u.n)),((Date.now()-t0)/60000).toFixed(1),!!pilih.length))})();
