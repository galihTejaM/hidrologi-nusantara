// Membuka zip proyek dari kartu 11.4 di HEC-HMS 4.14 asli, menghitung semua Simulation Run, lalu membandingkan
// Qp dan waktu puncak di Titik_Tinjau dengan tabel "Cara HEC-HMS" di BACA-DULU.txt.
// Pakai: HMS=<folder HEC-HMS 4.14> node tools/hec-hms/uji_proyek.js <berkas.zip>   (butuh unzip dan xvfb-run)
const fs=require('fs'),path=require('path'),cp=require('child_process'),zip=path.resolve(process.argv[2]||''),D=path.join(require('../uji/folder').TMP,'uji-proyek-hms','p'+process.pid);
fs.mkdirSync(D,{recursive:true});cp.execFileSync('unzip',['-q',zip,'-d',D]);const P=path.join(D,fs.readdirSync(D)[0]),hms=fs.readdirSync(P).find(f=>f.endsWith('.hms'));
const acu=fs.readFileSync(P+'/BACA-DULU.txt','utf8').split(/\r?\n/).map(l=>l.match(/^(\S+_(?:T[\d_]+|PMF))\s+([\d,]+)\s+(\d+)$/)).filter(Boolean).map(m=>({nm:m[1],qp:+m[2].replace(',','.'),tp:+m[3]}));
fs.writeFileSync(D+'/jalan.py',`from hec.heclib.dss import HecDss
from hms.model import Project
from hms import Hms
import json
P=${JSON.stringify(P)}
p=Project.open(P+'/'+${JSON.stringify(hms)}); H={}
for r in ${JSON.stringify(acu.map(a=>a.nm))}:
    try:
        p.computeRun(r); f=HecDss.open(P+'/'+r+'.dss')
        for q in f.getCatalogedPathnames():
            if '/TITIK_TINJAU/FLOW/' in q.upper(): H[r]=list(f.get(q,True).values)
        f.done()
    except: H[r]=[]
p.close(); open('${D}/hasil.json','w').write(json.dumps(H)); Hms.shutdownEngine()
`);
cp.execSync(`xvfb-run -a ./hec-hms.sh -script ${D}/jalan.py > ${D}/log.txt 2>&1`,{cwd:process.env.HMS,timeout:300000});
const H=JSON.parse(fs.readFileSync(D+'/hasil.json','utf8'));let gagal=0,mx=0,geser=0;
for(const a of acu){const q=H[a.nm]||[];let m=0,t=0;q.forEach((v,i)=>{if(v>m){m=v;t=i}});const d=(a.qp-m)/m*100,ok=q.length&&Math.abs(d)<=1&&Math.abs(t-a.tp)<=1;if(!ok)gagal++;else{mx=Math.max(mx,Math.abs(d));if(t!==a.tp)geser++}
 console.log(ok?'  ✓':'  ✗',a.nm.padEnd(24),'HEC-HMS',m.toFixed(1).padStart(9),'jam',t,'| aplikasi',a.qp.toFixed(1).padStart(9),'jam',a.tp,'|',d.toFixed(2)+'%')}
console.log(`\n${acu.length-gagal} dari ${acu.length} run lulus; selisih Qp terbesar ${mx.toFixed(2)}%; waktu puncak bergeser 1 jam pada ${geser} run`);process.exit(gagal||!acu.length?1:0);
