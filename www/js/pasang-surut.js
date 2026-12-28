// ===== Perkiraan pasang surut di pantai Indonesia (tanpa DOM; dipakai kartu 10.4, Web Worker, dan uji Node) =====
// Tetapan harmonik 10 komponen di www/data/pasut.bin dicocokkan dari ramalan pasang surut NOAA STOFS-2D-Global (tools/pasut-data/bangun_pasut.py).
// Muka air = jumlah f·H·cos(V + u − g): V argumen astronomi (Meeus, 1998), f dan u koreksi nodal 18,6 tahun (Schureman, 1958), g fase Greenwich.
// Nol = muka laut rata-rata. Tidak memuat gelombang badai, angin, gelombang laut, dan kenaikan muka laut.
(function(akar){'use strict';
const D=Math.PI/180;
// bilangan Doodson (waktu bulan, bulan, matahari, perigee bulan) dan tetapan fase; o = komponen yang memberi koreksi nodalnya
const KOMPONEN=[['M2',2,0,0,0,0,'m'],['S2',2,2,-2,0,0,''],['N2',2,-1,0,1,0,'m'],['K2',2,2,0,0,0,'k2'],['K1',1,1,0,0,90,'k1'],['O1',1,-1,0,0,-90,'o1'],['P1',1,1,-2,0,-90,''],['Q1',1,-2,0,1,-90,'o1'],['M4',4,0,0,0,0,'m4'],['MS4',4,2,-2,0,0,'m']];
const NODAL={'':()=>[1,0],m:N=>[1-.037*Math.cos(N),-2.1*Math.sin(N)],m4:N=>[(1-.037*Math.cos(N))**2,-4.2*Math.sin(N)],k2:N=>[1.024+.286*Math.cos(N),-17.7*Math.sin(N)],k1:N=>[1.006+.115*Math.cos(N),-8.9*Math.sin(N)],o1:N=>[1.009+.187*Math.cos(N),10.8*Math.sin(N)]};
// argumen astronomi (derajat) pada waktu ms (UTC)
function astro(ms){const d=(ms-Date.UTC(2000,0,1,12))/864e5,c=d/36525,s=218.3164477+481267.88123421*c,h=280.46646+36000.76983*c;return{t:((d+.5)%1+1)%1*360-s+h,s,h,p:83.3532465+4069.0137287*c,N:125.04452-1934.136261*c}}
// muka laut (m) terhadap rata-ratanya; K = [[amplitudo m, fase derajat], …] menurut urutan KOMPONEN
function ramal(K,ms){const a=astro(ms);let z=0;KOMPONEN.forEach(([,t,s,h,p,g,o],i)=>{const[f,u]=NODAL[o](a.N*D);z+=f*K[i][0]*Math.cos((t*a.t+s*a.s+h*a.h+p*a.p+g+u-K[i][1])*D)});return z}
// isi pasut.bin: 'PSUT', jumlah titik, bujur dan lintang (0,001° dari 94° BT dan 12° LS), amplitudo (mm), fase (256 = 360°)
function baca(b){const v=new DataView(b),J=KOMPONEN.length;if(b.byteLength<8||v.getUint32(0)!==0x50535554)throw new Error('pasut');const n=v.getUint32(4,true);if(b.byteLength!==8+n*(4+3*J))throw new Error('pasut');
 const u=(o,k)=>v.getUint16(o+2*k,true);return{n,lon:Float32Array.from({length:n},(_,i)=>94+u(8,i)/1000),lat:Float32Array.from({length:n},(_,i)=>u(8+2*n,i)/1000-12),K:i=>KOMPONEN.map((_,j)=>[u(8+4*n,i*J+j)/1000,v.getUint8(8+n*(4+2*J)+i*J+j)/256*360])}}
const jarak=(a,b,c,d)=>Math.hypot((a-c)*Math.cos((b+d)/2*D)*111.32,(b-d)*110.57);// km
// titik pantai terdekat: {i, lon, lat, km, K}
function dekat(P,lon,lat){let m=Infinity,k=-1;for(let i=0;i<P.n;i++){const s=jarak(P.lon[i],P.lat[i],lon,lat);if(s<m){m=s;k=i}}return k<0?null:{i:k,lon:P.lon[k],lat:P.lat[k],km:m,K:P.K(k)}}
// titik-titik di dalam kotak bb [barat, selatan, timur, utara] yang dilebarkan l derajat; bentuknya sama dengan hasil baca() supaya bisa dikirim ke Web Worker
function dalam(P,bb,l=.3){const o={n:0,lon:[],lat:[],k:[]};for(let i=0;i<P.n;i++)if(P.lon[i]>=bb[0]-l&&P.lon[i]<=bb[2]+l&&P.lat[i]>=bb[1]-l&&P.lat[i]<=bb[3]+l){o.lon.push(P.lon[i]);o.lat.push(P.lat[i]);o.k.push(P.K(i));o.n++}return o}
// alat ukur pasang surut untuk memeriksa perkiraan: [nama, bujur, lintang, selisih rata-rata kuadrat (cm) setahun terhadap tetapan alat itu]. Alat: UHSLC dalam TICON-4 (Hart-Davis dkk., 2025, CC BY 4.0);
// dihitung ulang di uji_pasang_surut dari tools/uji/acuan/pasut-stasiun.json. Di laut dangkal (Laut Jawa, Selat Malaka, Natuna) selisihnya jauh lebih besar daripada di pantai samudra dan Indonesia timur
const ALAT=[['Sabang',95.33,5.83,7],['Telukdalam',97.82,.56,2],['Sibolga',98.77,1.75,6],['Padang',100.37,-1,5],['Kelang',101.36,3.05,28],['Keling',102.15,2.21,28],['Kukup',103.44,1.32,42],['Tanjong Pagar',103.85,1.26,35],['Sedili',104.11,1.93,21],['Tioman',104.14,2.81,26],['Tanjung Lesung',105.67,-6.48,3],['Jakarta',106.85,-6.12,12],['Cilacap',109.02,-7.75,3],['Sadeng',110.78,-8.5,3],['Prigi',111.73,-8.28,3],['Surabaya',112.72,-7.21,27],['Bintulu',113.07,3.22,13],['Miri',113.97,4.39,7],['Benoa',115.21,-8.74,4],['Lembar',116.07,-8.73,8],['Tawau',117.88,4.23,14],['Waikelo',119.23,-9.4,9],['Bitung',125.19,1.44,6],['Ambon',128.2,-3.7,7],['Saumlaki',131.29,-7.98,4]];
// alat ukur terdekat dalam 300 km: {nama, km, cm}, atau null
function alat(lon,lat){let o=null;for(const[nama,a,b,cm]of ALAT){const km=jarak(a,b,lon,lat);if(km<=300&&(!o||km<o.km))o={nama,km,cm}}return o}
// saat dan nilai tertinggi dan terendah di antara a dan b (ms UTC), dicari tiap 10 menit: [[ms, m], [ms, m]]
function ujung(K,a,b){let t=[a,-Infinity],r=[a,Infinity];for(let m=a;m<=b;m+=6e5){const v=ramal(K,m);if(v>t[1])t=[m,v];if(v<r[1])r=[m,v]}return[t,r]}
const JAUH=25;// km; titik yang lebih jauh dari ini tidak dianggap mewakili muaranya
const API={KOMPONEN,ramal,baca,dekat,dalam,jarak,JAUH,ALAT,alat,ujung};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroPasut=API;
})(typeof self!=='undefined'?self:this);
