// Uji mesin "cara HEC-HMS" (www/js/hms-mesin.js) terhadap HEC-HMS 4.14 asli.
// Pakai: HMS=/tmp/hms/HEC-HMS-4.14 node tools/hec-hms/uji_mesin.js [kasus...]
//        tambahkan --simpan=AAAA-BB-HH (tanggal uji) untuk memperbarui tools/uji/acuan/hec-hms-4.14.json, lalu salin angkanya ke www/js/uji-hms.js.
// Membuat proyek HEC-HMS per kasus di /tmp/hmsuji, menjalankan semuanya dengan satu skrip Jython (xvfb-run hec-hms.sh -script),
// membaca debit outlet dari DSS, lalu membandingkan Qp, waktu puncak, volume, dan NSE dengan mesin aplikasi.
// HEC-HMS 4.14 Linux: github.com/HydrologicEngineeringCenter/hec-downloads rilis 1.0.47, HEC-HMS-4.14-linux64.tar.gz.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const M=require('../../www/js/hms-mesin.js');
const HMS=process.env.HMS||(require('../uji/folder').TMP+'/hms/HEC-HMS-4.14'),DIR=(require('../uji/folder').TMP+'/hmsuji');
// hujan Way Apu T = 2 tahun (Mononobe + ABM 6 jam, 96,44 mm), sama dengan validasi 2026-12-08
const P2=[7.703860719173264,13.79521272163688,53.074626803856255,9.677018176594615,6.505616792175488,5.6866621087313405];
const kali=(P,f)=>P.map(v=>v*f);
const WA={A:451.26,cn:75,Ia:16.933,imp:0,lag:260.46/60,tp:11.274,Cp:0.6};
// 17 sub-DAS Way Apu + Muskingum: isian kartu Isian HEC-HMS (HidroHms.data()) dari data contoh aplikasi 1.0.87, lag dalam menit
const SW=require('./sub-das-wayapu.json').map(s=>({nm:s.nm,A:s.A,cn:s.cn,Ia:s.Ia,imp:0,tr:'scs',lag:s.lag/60,K:s.K,X:s.X,n:s.n}));
const KASUS={
 scs60:{dt:1,P:P2,subs:[{...WA,tr:'scs',nm:'S'}]},
 scs30:{dt:0.5,P:P2,subs:[{...WA,tr:'scs',nm:'S'}]},
 scs15:{dt:0.25,P:P2,subs:[{...WA,tr:'scs',nm:'S'}]},
 scs10:{dt:1/6,P:P2,subs:[{...WA,tr:'scs',nm:'S'}]},
 scs60_T100:{dt:1,P:kali(P2,2.0),subs:[{...WA,tr:'scs',nm:'S'}]},
 scs60_imp:{dt:1,P:P2,subs:[{...WA,imp:10,tr:'scs',nm:'S'}]},
 sny60:{dt:1,P:P2,subs:[{...WA,tr:'snyder',nm:'N'}]},
 sny30:{dt:0.5,P:P2,subs:[{...WA,tr:'snyder',nm:'N'}]},
 sny15:{dt:0.25,P:P2,subs:[{...WA,tr:'snyder',nm:'N'}]},
 kecil_scs10:{dt:1/6,P:P2,subs:[{nm:'K',A:12.5,cn:82,Ia:11.15,imp:0,tr:'scs',lag:0.7}]},
 kecil_sny15:{dt:0.25,P:P2,subs:[{nm:'K',A:12.5,cn:82,Ia:11.15,imp:0,tr:'snyder',tp:1.6,Cp:0.7}]},
 rec60:{dt:1,P:P2,subs:[{...WA,tr:'scs',nm:'S',B:{m:'rec',Q0:20,k:0.8,r:0.1}}]},
 rec15:{dt:0.25,P:P2,subs:[{...WA,tr:'scs',nm:'S',B:{m:'rec',Q0:20,k:0.8,r:0.1}}]},
 rec60_k5:{dt:1,P:P2,subs:[{...WA,tr:'scs',nm:'S',B:{m:'rec',Q0:20,k:0.5,r:0.3}}]},
 sub60:{dt:1,P:P2,subs:SW},
 sub15:{dt:0.25,P:P2,subs:SW},
 sub60_T100:{dt:1,P:kali(P2,2.0),subs:SW}};
const p2=n=>String(n).padStart(2,'0'),mon=['January','February','March','April','May','June','July','August','September','October','November','December'];
function hmsTime(h){const d=new Date(Date.UTC(2000,0,1)+h*3600e3);return[`${d.getUTCDate()} ${mon[d.getUTCMonth()]} ${d.getUTCFullYear()}`,`${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`]}
function basinTxt(subs){let s=`Basin: B\n     Version: 4.14\n     Filepath Separator: /\n     Unit System: Metric\n     Missing Flow To Zero: No\n     Enable Flow Ratio: No\n     Compute Local Flow At Junctions: No\n     Unregulated Output Required: No\n\n     Enable Sediment Routing: No\nEnd:\n\nJunction: Outlet\n     Canvas X: 0.0\n     Canvas Y: 0.0\nEnd:\n\n`;
 subs.forEach((b,i)=>{const R=b.K>0?'R_'+b.nm:null;
  if(R)s+=`Reach: ${R}\n     Canvas X: ${i}.0\n     Canvas Y: 1.0\n     From Canvas Y: 2.0\n     Downstream: Outlet\n\n     Route: Muskingum\n     Initial Variable: Combined Inflow\n     Muskingum K: ${b.K}\n     Muskingum x: ${b.X}\n     Muskingum Steps: ${b.n}\n     Channel Loss: None\nEnd:\n\n`;
  s+=`Subbasin: ${b.nm}\n     Canvas X: ${i}.0\n     Canvas Y: 2.0\n     Area: ${b.A}\n     Downstream: ${R||'Outlet'}\n\n     Discretization: None\n\n     Canopy: None\n     Allow Simultaneous Precip Et: No\n     Plant Uptake Method: None\n\n     Surface: None\n\n     LossRate: SCS\n     Percent Impervious Area: ${b.imp||0}\n     Curve Number: ${b.cn}\n     Initial Abstraction: ${b.Ia}\n\n`;
  s+=b.tr==='snyder'?`     Transform: Snyder\n     Snyder Method: Standard\n     Snyder Tp: ${b.tp}\n     Snyder Cp: ${b.Cp}\n\n`:`     Transform: SCS\n     Lag: ${(b.lag*60).toFixed(4)}\n     Unitgraph Type: STANDARD\n\n`;
  s+=b.B&&b.B.m==='rec'?`     Baseflow: Recession\n     Recession Factor: ${b.B.k}\n     Initial Baseflow: ${b.B.Q0}\n     Threshold Flow to Peak Ratio: ${b.B.r}\nEnd:\n\n`:`     Baseflow: None\nEnd:\n\n`});return s}
function tulis(nm,K){const d=path.join(DIR,nm);fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});const jam=K.P.length+72,[ed,et]=hmsTime(jam);
 fs.writeFileSync(path.join(d,'u.hms'),`Project: u\n     Version: 4.14\n     Filepath Separator: /\n     DSS File Name: u.dss\n     Time Zone ID: UTC\nEnd:\n\nPrecipitation: Hujan\n     Filename: Hujan.met\nEnd:\n\nBasin: B\n     Filename: B.basin\nEnd:\n\nControl: C\n     FileName: C.control\nEnd:\n\n`);
 fs.writeFileSync(path.join(d,'C.control'),`Control: C\n     Version: 4.14\n     Start Date: 1 January 2000\n     Start Time: 00:00\n     End Date: ${ed}\n     End Time: ${et}\n     Time Interval: ${Math.round(K.dt*60)}\nEnd:\n`);
 fs.writeFileSync(path.join(d,'Hujan.met'),`Meteorology: Hujan\n     Version: 4.14\n     Unit System: Metric\n     Set Missing Data to Default: Yes\n     Precipitation Method: Specified Average\n     Air Temperature Method: None\n     Atmospheric Pressure Method: None\n     Dew Point Method: None\n     Wind Speed Method: None\n     Shortwave Radiation Method: None\n     Longwave Radiation Method: None\n     Snowmelt Method: None\n     Evapotranspiration Method: No Evapotranspiration\n     Use Basin Model: B\nEnd:\n\nPrecip Method Parameters: Specified Average\n     Allow Depth Override: No\nEnd:\n\n`+K.subs.map(s=>`Subbasin: ${s.nm}\n     Gage: P\nEnd:\n\n`).join(''));
 fs.writeFileSync(path.join(d,'u.gage'),`Gage Manager: u\n     Version: 4.14\n     Filepath Separator: /\nEnd: \n\nGage: P\n     Gage: P\n     Gage Type: Precipitation\n     Reference Height Units: Meters\n     Reference Height: 10000\n     Data Source Type: External DSS\n     Filename: hujan.dss\n     Pathname: //U/PRECIP-INC/01JAN2000/1HOUR/APP/\n     Variant: Variant-1\n       Start Time: 1 January 2000, 01:00\n       End Time: ${hmsTime(K.P.length).join(', ')}\n     End Variant: Variant-1\nEnd:\n`);
 fs.writeFileSync(path.join(d,'u.run'),`Run: R\n     DSS File: R.dss\n     Basin: B\n     Precip: Hujan\n     Control: C\n     Save State Type: None\n     Time-Series Output: Save All\nEnd:\n`);
 fs.writeFileSync(path.join(d,'B.basin'),basinTxt(K.subs));return{d,jam}}
function jalan(nama){const py=['from hec.heclib.dss import HecDss','from hec.io import TimeSeriesContainer','from hec.heclib.util import HecTime','from hms.model import Project','from hms import Hms','import json'];
 nama.forEach(nm=>{const K=KASUS[nm];py.push(`t=HecTime(); t.set('01JAN2000 01:00')`,`c=TimeSeriesContainer(); c.fullName='//U/PRECIP-INC/01JAN2000/1HOUR/APP/'; c.interval=60`,`v=${JSON.stringify(K.P)}`,
  `c.times=[t.value()+60*i for i in range(len(v))]; c.values=v; c.numberValues=len(v); c.units='MM'; c.type='PER-CUM'`,`f=HecDss.open('${DIR}/${nm}/hujan.dss'); f.put(c); f.done()`,
  `p=Project.open('${DIR}/${nm}/u.hms'); p.computeRun('R'); p.close()`,
  `f=HecDss.open('${DIR}/${nm}/R.dss'); o={}`,`for q in f.getCatalogedPathnames():`,`    if '/FLOW/' in q or '/EXCESS-PRECIP/' in q or '/PRECIP-INC/' in q: o[q]=list(f.get(q,True).values)`,`f.done(); open('${DIR}/${nm}/hasil.json','w').write(json.dumps(o))`)});
 py.push('Hms.shutdownEngine()');fs.writeFileSync(path.join(DIR,'jalan.py'),py.join('\n')+'\n');
 cp.execSync(`xvfb-run -a ./hec-hms.sh -script ${DIR}/jalan.py > ${DIR}/log.txt 2>&1`,{cwd:HMS,stdio:'inherit',timeout:600000})}
function nse(o,s){const n=Math.min(o.length,s.length),m=o.slice(0,n).reduce((a,b)=>a+b,0)/n;let a=0,b=0;for(let i=0;i<n;i++){a+=(o[i]-s[i])**2;b+=(o[i]-m)**2}return 1-a/b}
module.exports={KASUS,nse};if(require.main!==module)return;// uji_hec_hms.js memakai kasus yang sama tanpa HEC-HMS
const sw=process.argv.slice(2).filter(a=>!a.startsWith('--')),simpan=(process.argv.find(a=>a.startsWith('--simpan='))||'').slice(9),nama=(sw.length?sw:Object.keys(KASUS)),acuan={};
nama.forEach(nm=>tulis(nm,KASUS[nm]));
if(!process.env.LEWATI_HMS)jalan(nama);
let gagal=0;const tabel=[];
nama.forEach(nm=>{const K=KASUS[nm],f=path.join(DIR,nm,'hasil.json');if(!fs.existsSync(f)){console.log(nm,'TIDAK ADA HASIL');gagal++;return}const J=JSON.parse(fs.readFileSync(f,'utf8'));
 const key=Object.keys(J).find(k=>K.subs.length>1?/\/OUTLET\/FLOW\//i.test(k):new RegExp('/'+K.subs[0].nm+'/FLOW/','i').test(k)&&!/COMBINE|BASEFLOW|DIRECT/i.test(k));
 const H=J[key],r=M.run({dt:K.dt,P:K.P,jam:K.P.length+72,subs:K.subs});let hm=0,ht=0;H.forEach((v,i)=>{if(v>hm){hm=v;ht=i}});let hv=0;H.forEach(v=>hv+=v*K.dt*3600);hv/=1e6;
 const dq=(r.qp-hm)/hm*100,dv=(r.vol-hv)/hv*100,dtp=(r.tp/K.dt-ht),e=nse(H,r.q),ok=Math.abs(dq)<=1&&Math.abs(dtp)<=1&&e>=0.999;if(!ok)gagal++;acuan[nm]={qp:+hm.toFixed(4),tp:+(ht*K.dt).toFixed(4),vol:+hv.toFixed(6),q:H.map(v=>+v.toFixed(3))};
 tabel.push({kasus:nm,dt_min:Math.round(K.dt*60),Qp_HMS:+hm.toFixed(2),Qp_app:+r.qp.toFixed(2),dQp_pct:+dq.toFixed(3),tp_HMS_jam:+(ht*K.dt).toFixed(2),tp_app_jam:+r.tp.toFixed(2),dVol_pct:+dv.toFixed(3),NSE:+e.toFixed(6),hasil:ok?'LULUS':'GAGAL'})});
console.table(tabel);fs.writeFileSync(path.join(DIR,'ringkasan.json'),JSON.stringify(tabel,null,1));
if(simpan&&!gagal&&nama.length===Object.keys(KASUS).length)fs.writeFileSync(path.join(__dirname,'../uji/acuan/hec-hms-4.14.json'),'{"versi":"4.14","tanggal":"'+simpan+'","kasus":{\n'+nama.map(n=>JSON.stringify(n)+':'+JSON.stringify(acuan[n])).join(',\n')+'}}\n');
console.log(gagal?`${gagal} kasus gagal`:'Semua kasus lulus (|ΔQp| ≤ 1%, Δtp ≤ 1 langkah, NSE ≥ 0,999)');process.exit(gagal?1:0);
