// Membuat templat berkas hujan HEC-DSS 7 untuk ekspor proyek HEC-HMS (www/js/proyek-hec-hms.js, konstanta TPL).
// Peramban tidak bisa menulis DSS dari nol, jadi HEC-HMS 4.14 asli menulis 16 rekaman hujan jam-jaman (240 jam, angka penanda),
// lalu skrip ini mencari letak angkanya, mengosongkannya, dan menyimpan hanya bagian yang bukan nol.
// Pakai: HMS=<folder HEC-HMS 4.14> node tools/hec-hms/buat_templat_dss.js   (mencetak isi TPL sebagai JSON)
const fs=require('fs'),path=require('path'),cp=require('child_process'),TMP=path.join(require('../uji/folder').TMP,'templat-dss');
const REK=16,JAM=240,ganjal=8;fs.rmSync(TMP,{recursive:true,force:true});fs.mkdirSync(TMP,{recursive:true});
fs.writeFileSync(TMP+'/buat.py',`from hec.heclib.dss import HecDss
from hec.io import TimeSeriesContainer
from hec.heclib.util import HecTime
from hms import Hms
t=HecTime(); t.set('01JAN2000 01:00')
f=HecDss.open('${TMP}/templat.dss')
for j in range(${REK}):
    c=TimeSeriesContainer(); c.fullName='//HIDRO/PRECIP-INC/01JAN2000/1HOUR/K%02d/'%(j+1); c.interval=60
    c.times=[t.value()+60*i for i in range(${JAM})]; c.values=[1000.0*(j+1)+i+0.5 for i in range(${JAM})]
    c.numberValues=${JAM}; c.units='MM'; c.type='PER-CUM'; f.put(c)
f.done()
Hms.shutdownEngine()
`);
cp.execSync(`xvfb-run -a ./hec-hms.sh -script ${TMP}/buat.py > ${TMP}/log.txt 2>&1`,{cwd:process.env.HMS,timeout:120000});
const b=fs.readFileSync(TMP+'/templat.dss'),o=[];
for(let j=1;j<=REK;j++){const h=[];for(let p=0;p+8<=b.length;p+=4)if(b.readFloatLE(p)===1000*j+.5&&b.readFloatLE(p+4)===1000*j+1.5)h.push(p);
 if(h.length!==1)throw new Error('letak rekaman '+j+': '+h);for(let i=0;i<JAM;i++)if(b.readFloatLE(h[0]+4*i)!==1000*j+i+.5)throw new Error('isi rekaman '+j);o.push(h[0]);b.fill(0,h[0],h[0]+4*JAM)}
const A=[];for(let i=0;i<b.length;){if(!b[i]){i++;continue}let e=i,z=0;for(let k=i;k<b.length&&z<ganjal;k++){if(b[k]){e=k;z=0}else z++}const h=Buffer.alloc(6);h.writeUInt32LE(i,0);h.writeUInt16LE(e-i+1,4);A.push(h,b.subarray(i,e+1));i=e+1}
console.log(JSON.stringify({n:b.length,jam:JAM,o,b:Buffer.concat(A).toString('base64')}));
